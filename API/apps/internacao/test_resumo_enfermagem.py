from datetime import datetime, timedelta

import pytest
from django.utils import timezone

from apps.accounts.models import Conselho, Profissional
from apps.estoque.models import ViaAdministracao
from apps.internacao.models import EscalaMaddox, Evolucao, ItemBalancoHidrico, RegistroBalancoHidrico, SinalVital
from apps.internacao.test_escala_maddox import contexto
from apps.internacao.test_permissoes_altas import permitir


@pytest.fixture
def resumo(contexto, monkeypatch):
    client, usuario, role, internacoes, _ = contexto
    agora = timezone.make_aware(datetime(2026, 12, 18, 12))
    monkeypatch.setattr("apps.internacao.resumo_enfermagem.timezone.now", lambda: agora)
    conselho = Conselho.objects.create(nome="Enfermagem Resumo", sigla="COREN")
    profissional = Profissional.objects.create(nome="Profissional Resumo", cpf="33344455566", registro_conselho="123", conselho=conselho)
    url = f"/api/v1/internacoes/{internacoes[0].pk}/resumo-enfermagem/"
    return client, usuario, role, internacoes, profissional, agora, url


def test_sem_permissao_nao_expoe_resumo_e_secoes_negadas_sao_omitidas(resumo):
    client, usuario, role, internacoes, _, agora, url = resumo
    permitir(usuario, role, "resumo_enfermagem:pagina", "internacao:ler", "sinal_vital:ler", "escala_maddox:pagina")
    assert client.get(url).status_code == 403
    permitir(usuario, role, "resumo_enfermagem:pagina", "escala_maddox:pagina", "escala_maddox:ler")
    EscalaMaddox.objects.create(internacao=internacoes[0], usuario=usuario, grau=0, data_hora_registro=agora)
    resposta = client.get(url)
    assert resposta.status_code == 200, resposta.data
    dados = resposta.data
    assert dados["acessos"]["escalas"] == ["maddox"]
    assert dados["escalas"]["maddox"]["score_total"] == 0
    for campo in ("sinais_vitais", "balanco_hidrico", "evolucao_enfermagem"):
        assert campo not in dados
    assert client.get("/api/v1/internacoes/999999/resumo-enfermagem/").status_code == 404


def test_retorna_ultima_avaliacao_por_data_e_nao_id_sem_misturar_internacoes(resumo):
    client, usuario, role, internacoes, profissional, agora, url = resumo
    permitir(usuario, role, "resumo_enfermagem:pagina", "sinal_vital:pagina", "sinal_vital:ler", "evolucao:ler", "escala_maddox:pagina", "escala_maddox:ler")

    def sinal(instante, internacao):
        local = timezone.localtime(instante)
        return SinalVital.objects.create(internacao=internacao, profissional=profissional, data_registro=local.date(), hora_registro=local.time(), temperatura="36.5", frequencia_cardiaca=80, pas=120, pad=80, pam="93.33", frequencia_respiratoria=18, saturacao_o2=98, glicemia=90, escala_dor=0)

    ultimo = sinal(agora - timedelta(minutes=5), internacoes[0])
    sinal(agora - timedelta(hours=2), internacoes[0])
    sinal(agora + timedelta(minutes=5), internacoes[0])
    sinal(agora, internacoes[1])
    enfermagem = Evolucao.objects.create(internacao=internacoes[0], profissional=profissional, tipo="ENFERMAGEM", descricao_livre="Última enfermagem", data_evolucao=agora - timedelta(minutes=2))
    Evolucao.objects.create(internacao=internacoes[0], profissional=profissional, tipo="MEDICA", descricao_livre="Não deve aparecer", data_evolucao=agora)
    Evolucao.objects.create(internacao=internacoes[1], profissional=profissional, tipo="ENFERMAGEM", descricao_livre="Outra internação", data_evolucao=agora)
    escala = EscalaMaddox.objects.create(internacao=internacoes[0], usuario=usuario, grau=2, data_hora_registro=agora - timedelta(minutes=1))
    EscalaMaddox.objects.create(internacao=internacoes[0], usuario=usuario, grau=4, data_hora_registro=agora - timedelta(days=1))
    EscalaMaddox.objects.create(internacao=internacoes[1], usuario=usuario, grau=5, data_hora_registro=agora)
    dados = client.get(url, {"internacao_id": internacoes[1].pk}).data
    assert dados["internacao_id"] == internacoes[0].pk
    assert dados["sinais_vitais"]["id"] == ultimo.pk
    assert dados["sinais_vitais"]["escala_dor"] == 0
    assert dados["evolucao_enfermagem"]["id"] == enfermagem.pk
    assert dados["escalas"]["maddox"]["id"] == escala.pk
    assert dados["escalas"]["maddox"]["usuario"]["nome"] == usuario.nome


def test_balanco_intervalo_exato_de_24h_e_unidades_separadas(resumo):
    client, usuario, role, internacoes, profissional, agora, url = resumo
    permitir(usuario, role, "resumo_enfermagem:pagina", "balanco_hidrico:pagina", "balanco_hidrico:ler")
    item = ItemBalancoHidrico.objects.create(descricao="Item resumo", tipo="AMBOS")
    via = ViaAdministracao.objects.create(nome="Via resumo")

    def registrar(instante, tipo="GANHO", volume="100", peso=None, internacao=None):
        local = timezone.localtime(instante)
        return RegistroBalancoHidrico.objects.create(internacao=internacao or internacoes[0], profissional=profissional, tipo_registro=tipo, data_registro=local.date(), hora_registro=local.time(), item=item, via=via, volume_ml=volume, peso_g=peso, ocorrencias=1)

    registrar(agora - timedelta(hours=24))
    ultimo = registrar(agora, tipo="PERDA", volume="20")
    registrar(agora - timedelta(hours=1), volume=None, peso="50")
    registrar(agora - timedelta(hours=2), volume=None)
    registrar(agora - timedelta(hours=24, microseconds=1), volume="999")
    registrar(agora + timedelta(microseconds=1), volume="999")
    registrar(agora, volume="999", internacao=internacoes[1])
    dados = client.get(url).data["balanco_hidrico"]
    assert dados["quantidade_registros"] == 4
    assert dados["ganhos_ml"] == "100.00" and dados["perdas_ml"] == "20.00" and dados["saldo_ml"] == "80.00"
    assert dados["ganhos_g"] == "50.00" and dados["saldo_g"] == "50.00"
    assert dados["registros_com_volume"] == 2 and dados["registros_com_peso"] == 1
    assert dados["registros_sem_medida"] == 1
    assert dados["ultimo_registro"]["id"] == ultimo.pk
    assert dados["inicio"] == agora - timedelta(hours=24) and dados["fim"] == agora


def test_ausencia_de_registros_e_consulta_sem_efeitos_de_escrita(resumo):
    client, usuario, role, _, _, _, url = resumo
    permitir(usuario, role, "resumo_enfermagem:pagina", "sinal_vital:pagina", "sinal_vital:ler", "balanco_hidrico:pagina", "balanco_hidrico:ler", "evolucao:ler", "escala_maddox:pagina", "escala_maddox:ler", "internacao:ler")
    dados = client.get(url).data
    assert dados["sinais_vitais"] is None and dados["evolucao_enfermagem"] is None
    assert dados["escalas"]["maddox"] is None
    assert dados["balanco_hidrico"]["quantidade_registros"] == 0
    assert client.post(url, {}, format="json").status_code == 405
    assert not SinalVital.objects.exists() and not RegistroBalancoHidrico.objects.exists()


def test_acesso_exige_permissao_do_menu_e_leitura_do_cargo_ativo(resumo):
    from apps.accounts.models import Role

    client, usuario, role, _, _, _, url = resumo
    permitir(usuario, role, "sinal_vital:pagina", "sinal_vital:ler")
    assert client.get(url).status_code == 403
    permitir(usuario, role, "resumo_enfermagem:pagina")
    assert client.get(url).status_code == 403
    permitir(usuario, role, "resumo_enfermagem:pagina", "sinal_vital:pagina", "sinal_vital:ler")
    assert client.get(url).status_code == 200
    outro = Role.objects.create(nome="CARGO_SEM_RESUMO")
    outro.permissoes.set(role.permissoes.exclude(nome="resumo_enfermagem:pagina"))
    usuario.roles.add(outro)
    usuario._cargo_ativo = outro
    usuario.invalidate_permissions_cache()
    assert client.get(url).status_code == 403


def test_migracao_cadastra_permissao_sem_conceder_acesso_a_cargos_operacionais(resumo):
    from importlib import import_module
    from types import SimpleNamespace
    from django.apps import apps
    from django.db import connection
    from apps.accounts.models import Permission, Role
    from apps.core.management.commands.seed_initial_data import DEFAULT_PERMISSIONS

    _, _, cargo, _, _, _, _ = resumo
    admin = Role.objects.create(nome="ADMINISTRADOR")
    superadmin = Role.objects.create(nome="SUPERADMIN")
    migracao = import_module("apps.accounts.migrations.0010_permissao_resumo_enfermagem")
    for _ in range(2):
        migracao.cadastrar_permissao(apps, SimpleNamespace(connection=connection))
    permissao = Permission.objects.get(nome="resumo_enfermagem:pagina", ativo=True)
    assert (permissao.nome, permissao.descricao) in DEFAULT_PERMISSIONS
    assert admin.permissoes.filter(pk=permissao.pk).exists()
    assert superadmin.permissoes.filter(pk=permissao.pk).exists()
    assert not cargo.permissoes.filter(pk=permissao.pk).exists()
