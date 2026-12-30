from datetime import datetime, timedelta, timezone as tz
from importlib import import_module
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest
from django.db import connection
from django.utils import timezone

from apps.accounts.models import Conselho, Profissional
from apps.core.models import LogAuditoria
from apps.internacao.models import Monitorizacao, Prescricao
from apps.internacao.serializers import calcular_info_prescricao_internacao
from apps.internacao.services import ConflictError, PrescricaoService
from apps.internacao.test_escala_maddox import contexto
from apps.internacao.test_permissoes_altas import permitir
from apps.internacao.vigencia_prescricao import prescricao_vigente, situacao_prescricao


@pytest.fixture
def ambiente(contexto, monkeypatch):
    client, usuario, role, internacoes, _ = contexto
    permitir(usuario, role, "prescricao:ler", "prescricao:criar")
    conselho = Conselho.objects.create(nome="Conselho teste", sigla="CT")
    usuario.profissional = Profissional.objects.create(nome="Prescritor", cpf="12345678909", registro_conselho="123", conselho=conselho, tipo_de_profissional="MEDICO")
    usuario.save(update_fields=["profissional"])
    agora = datetime(2026, 12, 20, 12, tzinfo=tz.utc)
    monkeypatch.setattr(timezone, "now", lambda: agora)
    monitor = Monitorizacao.objects.create(nome="Observação teste")
    dados = {"internacao_id": internacoes[0].pk, "itens": [{"item_tipo": "MONITORIZACAO", "monitorizacao_id": monitor.pk, "item_nome": monitor.nome, "detalhes_json": {}}]}

    def registro(tipo="ATUAL", inicio=None, fim=None, status="ATIVA", origem=None, internacao=None):
        return Prescricao.objects.create(internacao=internacao or internacoes[0], profissional=usuario.profissional,
            tipo=tipo, status=status, vigencia_inicio=inicio or agora - timedelta(hours=1),
            vigencia_fim=fim or agora + timedelta(hours=19), prescricao_origem=origem)

    return client, usuario, internacoes[0], agora, dados, registro


def test_novo_periodo_vence_anterior_sem_substituir(ambiente):
    _, usuario, _, agora, dados, registro = ambiente
    anterior = registro(inicio=agora - timedelta(days=1), fim=agora - timedelta(hours=2))
    nova = PrescricaoService.criar_prescricao(dados, usuario)
    anterior.refresh_from_db()
    assert anterior.status == "EXPIRADA"
    assert nova.prescricao_origem_id is None and nova.versao == 1
    assert nova.itens.count() == 1


@pytest.mark.parametrize("tipo_anterior", ["ATUAL", "FUTURA"])
def test_substitui_apenas_principal_com_vigencia_sobreposta(ambiente, tipo_anterior):
    _, usuario, _, agora, dados, registro = ambiente
    anterior = registro(tipo=tipo_anterior)
    extra = registro(tipo="EXTRA")
    futura = registro(tipo="FUTURA", inicio=agora + timedelta(days=2), fim=agora + timedelta(days=3))
    nova = PrescricaoService.criar_prescricao(dados, usuario)
    anterior.refresh_from_db(); extra.refresh_from_db(); futura.refresh_from_db()
    assert anterior.status == "SUBSTITUIDA"
    assert nova.prescricao_origem_id == anterior.pk and nova.versao == 2
    assert extra.status == futura.status == "ATIVA"


def test_datas_diferentes_ainda_podem_pertencer_ao_mesmo_periodo(ambiente, monkeypatch):
    _, usuario, _, agora, dados, registro = ambiente
    anterior = registro(inicio=agora - timedelta(days=1), fim=agora + timedelta(hours=2))
    monkeypatch.setattr(PrescricaoService, "calcular_vigencia", lambda *args: (agora, agora + timedelta(hours=2)))
    nova = PrescricaoService.criar_prescricao(dados, usuario)
    anterior.refresh_from_db()
    assert anterior.vigencia_inicio.date() != nova.vigencia_inicio.date()
    assert anterior.status == "SUBSTITUIDA" and nova.prescricao_origem_id == anterior.pk


def test_extras_sao_complementares_e_nao_substituem_umas_as_outras(ambiente):
    _, usuario, _, _, dados, registro = ambiente
    principal = registro()
    extras = [PrescricaoService.criar_prescricao({**dados, "tipo": "EXTRA"}, usuario) for _ in range(2)]
    principal.refresh_from_db()
    assert principal.status == "ATIVA"
    assert all(Prescricao.objects.get(pk=p.pk).status == "ATIVA" and p.prescricao_origem_id is None for p in extras)


@pytest.mark.parametrize("situacao", ["ausente", "vencida", "extra", "futura", "cancelada"])
def test_extra_exige_principal_realmente_vigente(ambiente, situacao):
    _, usuario, _, agora, dados, registro = ambiente
    if situacao == "vencida": registro(inicio=agora - timedelta(days=1), fim=agora)
    if situacao == "extra": registro(tipo="EXTRA")
    if situacao == "futura": registro(tipo="FUTURA", inicio=agora + timedelta(hours=1))
    if situacao == "cancelada": registro(status="CANCELADA")
    total = Prescricao.objects.count()
    with pytest.raises(ConflictError):
        PrescricaoService.criar_prescricao({**dados, "tipo": "EXTRA"}, usuario)
    assert Prescricao.objects.count() == total


def test_futura_nao_substitui_periodo_atual(ambiente):
    _, usuario, _, _, dados, registro = ambiente
    principal = registro()
    nova = PrescricaoService.criar_prescricao({**dados, "tipo": "FUTURA"}, usuario)
    principal.refresh_from_db()
    assert principal.status == "ATIVA" and nova.prescricao_origem_id is None


def test_endpoint_ativa_e_resumo_ignoram_extras_futuras_e_vencidas(ambiente):
    client, _, internacao, agora, _, registro = ambiente
    principal = registro()
    registro(tipo="EXTRA")
    registro(tipo="FUTURA", inicio=agora + timedelta(hours=20), fim=agora + timedelta(days=2))
    registro(inicio=agora - timedelta(days=1), fim=agora)
    url = f"/api/v1/prescricoes/internacao/{internacao.pk}/ativa/"
    resposta = client.get(url)
    assert resposta.status_code == 200, resposta.data
    assert resposta.data["id"] == principal.pk and resposta.data["vigente"] is True
    assert resposta.data["situacao"] == "ATIVA"
    info = calcular_info_prescricao_internacao(internacao)
    assert info["tem_prescricao_valida"] is True and info["ultima_prescricao_id"] == principal.pk
    principal.status = "CANCELADA"; principal.save()
    assert client.get(url).status_code == 404
    assert calcular_info_prescricao_internacao(internacao)["tem_prescricao_valida"] is False


@pytest.mark.parametrize("status,inicio,fim,esperado,vigente", [
    ("ATIVA", -1, 1, "ATIVA", True), ("ATIVA", -1, 0, "EXPIRADA", False),
    ("ATIVA", 1, 2, "PROGRAMADA", False), ("CANCELADA", -1, 1, "CANCELADA", False),
    ("SUBSTITUIDA", -2, -1, "SUBSTITUIDA", False),
])
def test_classificacao_temporal(status, inicio, fim, esperado, vigente):
    agora = timezone.now()
    p = SimpleNamespace(status=status, vigencia_inicio=agora + timedelta(hours=inicio), vigencia_fim=agora + timedelta(hours=fim))
    assert situacao_prescricao(p, agora) == esperado
    assert prescricao_vigente(p, agora) is vigente


@pytest.mark.parametrize("hora_utc,dia_fim", [(0, 20), (9, 20), (10, 21)])
def test_corte_usa_data_local_e_fim_exclusivo(hora_utc, dia_fim):
    with timezone.override(ZoneInfo("America/Sao_Paulo")):
        ref = datetime(2026, 12, 20, hora_utc, 0, tzinfo=tz.utc)
        inicio, fim = PrescricaoService.calcular_vigencia("ATUAL", ref)
        assert inicio == ref and fim.day == dia_fim and fim.hour == 7
        assert fim.tzinfo == ZoneInfo("America/Sao_Paulo")
        futuro_inicio, futuro_fim = PrescricaoService.calcular_vigencia("FUTURA", ref)
        assert futuro_inicio == fim and futuro_fim - futuro_inicio == timedelta(days=1)


def test_migracao_corrige_so_casos_comprovados_e_e_idempotente(ambiente):
    _, _, internacao, agora, _, registro = ambiente
    anterior = registro(status="SUBSTITUIDA", inicio=agora - timedelta(days=2), fim=agora - timedelta(days=1))
    sucessora = registro(origem=anterior)
    sobreposta = registro(status="SUBSTITUIDA", inicio=agora - timedelta(days=2), fim=agora - timedelta(hours=1))
    registro(origem=sobreposta, inicio=agora - timedelta(hours=2))
    sem_prova = registro(status="SUBSTITUIDA", inicio=agora - timedelta(days=2), fim=agora - timedelta(days=1))
    vencida = registro(inicio=agora - timedelta(days=2), fim=agora - timedelta(days=1))
    sem_inicio = registro(inicio=agora - timedelta(days=2), fim=agora - timedelta(days=1))
    Prescricao.objects.filter(pk=sem_inicio.pk).update(vigencia_inicio=None)
    migracao = import_module("apps.internacao.migrations.0021_corrigir_vigencias_prescricao")
    # Historical models avoid runtime signal behavior, matching the migration executor.
    from django.db.migrations.loader import MigrationLoader
    historico = MigrationLoader(connection).project_state([("internacao", "0021_corrigir_vigencias_prescricao")]).apps
    schema = SimpleNamespace(connection=connection)
    migracao.corrigir_historico(historico, schema)
    estados = dict(Prescricao.objects.values_list("id", "status"))
    assert estados[anterior.pk] == estados[vencida.pk] == "EXPIRADA"
    assert estados[sobreposta.pk] == estados[sem_prova.pk] == "SUBSTITUIDA"
    assert estados[sem_inicio.pk] == "ATIVA"
    sucessora.refresh_from_db()
    assert sucessora.prescricao_origem_id == anterior.pk and sucessora.versao == 1
    logs = LogAuditoria.objects.filter(dados_depois___origem_correcao="0021_corrigir_vigencias_prescricao")
    assert logs.count() == 2
    migracao.corrigir_historico(historico, schema)
    assert logs.count() == 2


@pytest.mark.parametrize("rota", ["internacao", "listagem"])
def test_filtro_periodo_inclui_dia_completo_local_antes_da_paginacao(ambiente, rota):
    client, _, internacao, _, _, registro = ambiente
    instantes = ["2026-12-19T23:59:59.999999-03:00", "2026-12-20T00:00:00-03:00",
                 "2026-12-20T12:00:00-03:00", "2026-12-20T23:59:59.999999-03:00", "2026-12-21T00:00:00-03:00"]
    ids = []
    for instante in instantes:
        p = registro()
        Prescricao.objects.filter(pk=p.pk).update(criado_em=datetime.fromisoformat(instante))
        ids.append(p.pk)
    # O filtro é da criação, não da vigência e não do tipo/status.
    Prescricao.objects.filter(pk=ids[2]).update(tipo="EXTRA", status="CANCELADA")
    from apps.internacao.models import Internacao
    outra = registro(internacao=Internacao.objects.exclude(pk=internacao.pk).first())
    Prescricao.objects.filter(pk=outra.pk).update(criado_em=datetime.fromisoformat(instantes[2]))
    url = f"/api/v1/prescricoes/internacao/{internacao.pk}/" if rota == "internacao" else "/api/v1/prescricoes/"
    params = {"internacao_id": internacao.pk, "data_inicio": "2026-12-20", "data_fim": "2026-12-20", "limit": 2}
    resposta = client.get(url, params)
    assert resposta.status_code == 200, resposta.data
    assert resposta.data["total"] == 3 and resposta.data["total_paginas"] == 2
    assert [p["id"] for p in resposta.data["dados"]] == [ids[3], ids[2]]
    assert [p["id"] for p in client.get(url, {**params, "skip": 2}).data["dados"]] == [ids[1]]
    assert client.get(url, {**params, "data_inicio": "2026-12-01", "data_fim": "2026-12-02"}).data["total"] == 0


@pytest.mark.parametrize("params,total", [
    ({"data_inicio": "2026-12-20"}, 2),
    ({"data_fim": "2026-12-20"}, 2),
    ({"data_inicio": "", "data_fim": ""}, 3),
    ({"data_inicio": "2026-12-20T12:00:00Z", "data_fim": "2026-12-20T09:00:00-03:00"}, 1),
])
def test_filtro_aceita_limite_independente_vazio_e_timestamp_legado(ambiente, params, total):
    client, _, internacao, agora, _, registro = ambiente
    for delta in (-1, 0, 1):
        p = registro()
        Prescricao.objects.filter(pk=p.pk).update(criado_em=agora + timedelta(days=delta))
    resposta = client.get(f"/api/v1/prescricoes/internacao/{internacao.pk}/", params)
    assert resposta.status_code == 200, resposta.data
    assert resposta.data["total"] == total


@pytest.mark.parametrize("params,campo", [
    ({"data_inicio": "inválida"}, "data_inicio"),
    ({"data_fim": "2026-02-30"}, "data_fim"),
    ({"data_fim": "9999-12-31"}, "data_fim"),
    ({"data_inicio": "2026-12-21", "data_fim": "2026-12-20"}, "data_fim"),
    ({"data_inicio": "2026-12-21T04:00:00Z", "data_fim": "2026-12-20"}, "data_fim"),
])
def test_filtro_rejeita_datas_invalidas_e_periodo_invertido(ambiente, params, campo):
    client, _, internacao, _, _, _ = ambiente
    resposta = client.get(f"/api/v1/prescricoes/internacao/{internacao.pk}/", params)
    assert resposta.status_code == 400 and campo in resposta.data
