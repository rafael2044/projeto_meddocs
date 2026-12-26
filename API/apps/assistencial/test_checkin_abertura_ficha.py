from datetime import timedelta
from importlib import import_module
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.db import connection
from django.utils import timezone

from apps.accounts.models import Conselho, Especialidade, Permission, Profissional, Role, Usuario
from apps.assistencial.models import Agendamento, Atendimento, Exame, FichaExame, Paciente, TipoExame
from apps.assistencial.tests import admin_client
from apps.core.models import Configuracao


@pytest.fixture
def abertura(admin_client):
    conselho = Conselho.objects.create(nome="Conselho Checkin", sigla="CRM")
    profissional = Profissional.objects.create(nome="Médico Checkin", cpf="22233344455", registro_conselho="123", conselho=conselho)
    especialidade = Especialidade.objects.create(nome="Especialidade Checkin")
    paciente = Paciente.objects.create(numero_prontuario="1000001", nome="Paciente Checkin", cpf="33344455566", data_nascimento="1990-01-01", sexo="F", nome_mae="Maria", raca_cor="Parda", religiao="Católica")
    tipo_exame = TipoExame.objects.create(nome="Tipo Checkin")
    exame = Exame.objects.create(nome="Exame Checkin", tipo_exame=tipo_exame)
    agora = timezone.localtime().replace(hour=10, minute=0, second=0, microsecond=0)

    def agendar(tipo="CONSULTA", estado="AGENDADO", quando=None):
        return Agendamento.objects.create(paciente=paciente, profissional=profissional, especialidade=especialidade, tipo=tipo, status=estado, data_hora=quando or agora, tipo_exame=tipo_exame if tipo == "EXAME" else None, exame=exame if tipo == "EXAME" else None)

    dados = {"paciente_id": paciente.pk, "profissional_id": profissional.pk, "especialidade_id": especialidade.pk, "procedencia": "MEIOS_PROPRIOS", "modalidade": "SUS", "tipo_exame_id": tipo_exame.pk, "exame_id": exame.pk}
    return admin_client, agendar, dados, agora


@pytest.mark.parametrize("tipo,rota", [("CONSULTA", "atendimentos"), ("EXAME", "fichas-exames")])
def test_checkin_padrao_bloqueia_abertura_direta_e_aceita_chegada(abertura, tipo, rota):
    client, agendar, dados, _ = abertura
    Configuracao.objects.filter(chave="checkin_obrigatorio").delete()
    agenda = agendar(tipo)
    resposta = client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk}, format="json")
    assert resposta.status_code == 409, resposta.data
    agenda.refresh_from_db()
    assert agenda.status == "AGENDADO"
    agenda.status = "EM_ANDAMENTO"
    agenda.save(update_fields=["status"])
    resposta = client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk}, format="json")
    assert resposta.status_code == 201, resposta.data
    agenda.refresh_from_db()
    assert agenda.status == "REALIZADO"


@pytest.mark.parametrize("tipo,rota", [("CONSULTA", "atendimentos"), ("EXAME", "fichas-exames")])
def test_sem_exigencia_abre_agendado_avulso_e_impede_duplicidade(abertura, tipo, rota):
    client, agendar, dados, _ = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "false"})
    agenda = agendar(tipo)
    corpo = {**dados, "agendamento_id": agenda.pk}
    assert client.post(f"/api/v1/{rota}/", corpo, format="json").status_code == 201
    assert client.post(f"/api/v1/{rota}/", corpo, format="json").status_code == 409
    Configuracao.objects.filter(chave="checkin_obrigatorio").update(valor="true")
    assert client.post(f"/api/v1/{rota}/", dados, format="json").status_code == 201


@pytest.mark.parametrize("tipo,rota", [("CONSULTA", "atendimentos"), ("EXAME", "fichas-exames")])
def test_revalida_configuracao_ao_salvar_e_reverte_status_em_falha(abertura, tipo, rota):
    client, agendar, dados, _ = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "false"})
    agenda = agendar(tipo)
    assert client.get("/api/v1/agendamentos/para-abertura-ficha/").data["total"] == 1
    Configuracao.objects.filter(chave="checkin_obrigatorio").update(valor="true")
    assert client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk}, format="json").status_code == 409
    Configuracao.objects.filter(chave="checkin_obrigatorio").update(valor="false")
    assert client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk, "senha_id": 999999}, format="json").status_code == 404
    agenda.refresh_from_db()
    assert agenda.status == "AGENDADO"
    assert not Atendimento.objects.exists() and not FichaExame.objects.exists()


@pytest.mark.parametrize("obrigatorio", [True, False])
def test_lista_filtra_status_data_e_fichas_existentes_sem_permissao_de_configuracao(abertura, obrigatorio):
    client, agendar, dados, agora = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": str(obrigatorio).lower()})
    agendado = agendar()
    chegada = agendar("EXAME", "EM_ANDAMENTO")
    for estado in ("CANCELADO", "FALTOU", "REALIZADO"):
        agendar(estado=estado)
    agendar(quando=agora + timedelta(days=1))
    # Mesmo um agendamento inconsistente/legado não pode listar uma ficha já aberta.
    for tipo, rota in (("CONSULTA", "atendimentos"), ("EXAME", "fichas-exames")):
        com_ficha = agendar(tipo, "EM_ANDAMENTO")
        resposta = client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": com_ficha.pk}, format="json")
        assert resposta.status_code == 201, resposta.data
        Agendamento.objects.filter(pk=com_ficha.pk).update(status="EM_ANDAMENTO")
    cargo = Role.objects.create(nome="RECEPCAO_CHECKIN")
    permissao, _ = Permission.objects.get_or_create(nome="agendamento:ler")
    cargo.permissoes.add(permissao)
    usuario = Usuario.objects.create(nome="Recepção", cpf="44455566677", role=cargo)
    client.force_authenticate(usuario)
    resposta = client.get("/api/v1/agendamentos/para-abertura-ficha/", {"data": agora.date().isoformat()})
    assert resposta.status_code == 200, resposta.data
    assert resposta.data["checkin_obrigatorio"] is obrigatorio
    assert {item["id"] for item in resposta.data["dados"]} == ({chegada.pk} if obrigatorio else {agendado.pk, chegada.pk})
    agendado.refresh_from_db()
    assert agendado.status == "AGENDADO"


@pytest.mark.parametrize("tipo,rota", [("CONSULTA", "atendimentos"), ("EXAME", "fichas-exames")])
@pytest.mark.parametrize("estado", ["CANCELADO", "FALTOU", "REALIZADO"])
def test_estado_encerrado_nunca_pode_abrir_ficha(abertura, tipo, rota, estado):
    client, agendar, dados, _ = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "false"})
    agenda = agendar(tipo, estado)
    assert client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk}, format="json").status_code == 409


def test_configuracao_exige_permissao_valida_booleano_e_migracao_preserva_valor(abertura):
    client, _, _, _ = abertura
    migracao = import_module("apps.core.migrations.0004_configuracao_checkin_obrigatorio")
    Configuracao.objects.filter(chave="checkin_obrigatorio").delete()
    migracao.cadastrar_configuracao(apps, SimpleNamespace(connection=connection))
    assert Configuracao.objects.get(chave="checkin_obrigatorio").valor == "true"
    url = "/api/v1/configuracoes/checkin_obrigatorio"
    assert client.patch(url, {"valor": "false"}, format="json").status_code == 200
    migracao.cadastrar_configuracao(apps, SimpleNamespace(connection=connection))
    assert Configuracao.objects.get(chave="checkin_obrigatorio").valor == "false"
    assert client.patch(url, {"valor": "talvez"}, format="json").status_code == 400
    cargo = Role.objects.create(nome="SEM_CONFIG_CHECKIN")
    usuario = Usuario.objects.create(nome="Sem configuração", cpf="55566677788", role=cargo)
    client.force_authenticate(usuario)
    assert client.patch(url, {"valor": "true"}, format="json").status_code == 403
    assert Configuracao.objects.get(chave="checkin_obrigatorio").valor == "false"
