from datetime import datetime

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Conselho, Especialidade, Permission, Profissional, Role, Usuario
from apps.assistencial.models import Agendamento, Paciente


@pytest.fixture
def contexto_relatorio_agendamentos(db):
    role = Role.objects.create(nome="RELATORIOS_TESTE")
    permissao, _ = Permission.objects.get_or_create(nome="relatorio:atendimento")
    role.permissoes.add(permissao)
    usuario = Usuario.objects.create(nome="Relatórios", cpf="12312312312", role=role, ativo=True)
    client = APIClient()
    client.force_authenticate(user=usuario)
    conselho = Conselho.objects.create(nome="CRM", sigla="CRM")
    profissionais = [
        Profissional.objects.create(nome=nome, cpf=cpf, registro_conselho=str(indice), conselho=conselho)
        for indice, (nome, cpf) in enumerate([("Dra. Ana", "11122233344"), ("Dr. José", "22233344455")])
    ]
    especialidades = [Especialidade.objects.create(nome=nome) for nome in ["Clínica Médica", "Cardiologia"]]
    paciente = Paciente.objects.create(
        nome="Nome do Cadastro", cpf="33344455566", numero_prontuario="0012345",
        data_nascimento="1990-01-01", nome_mae="Maria", raca_cor="Parda", religiao="Católica", sexo="F",
    )
    especificacoes = [
        ("2026-12-14T03:00:00+00:00", 0, 0, "CONSULTA", paciente, "Nome antigo", "AGENDADO"),
        ("2026-12-14T15:00:00+00:00", 0, 0, "EXAME", None, "Paciente Sem Cadastro", "CANCELADO"),
        ("2026-12-14T16:00:00+00:00", 1, 0, "CONSULTA", None, "Outro Profissional", "REALIZADO"),
        ("2026-12-15T02:59:59+00:00", 0, 1, "EXAME", None, "Fim do Dia", "EM_ANDAMENTO"),
        ("2026-12-14T02:59:59+00:00", 0, 0, "CONSULTA", None, "Dia Anterior", "AGENDADO"),
        ("2026-12-15T03:00:00+00:00", 0, 0, "EXAME", None, "Dia Seguinte", "AGENDADO"),
    ]
    agendamentos = [
        Agendamento.objects.create(
            data_hora=datetime.fromisoformat(data), profissional=profissionais[prof], especialidade=especialidades[esp],
            tipo=tipo, paciente=paciente_item, nome_paciente=nome, status=status,
        )
        for data, prof, esp, tipo, paciente_item, nome, status in especificacoes
    ]
    return client, usuario, profissionais, especialidades, agendamentos


@pytest.mark.django_db
def test_relatorio_agendamentos_periodo_inclusivo_fuso_e_filtros_combinados(contexto_relatorio_agendamentos):
    client, _, profissionais, especialidades, agendamentos = contexto_relatorio_agendamentos
    periodo = {"data_inicio": "2026-12-14", "data_fim": "2026-12-14"}
    filtros_e_indices = [
        ({}, [0, 1, 2, 3]),
        ({"profissional_id": profissionais[0].id}, [0, 1, 3]),
        ({"especialidade_id": especialidades[0].id}, [0, 1, 2]),
        ({"tipo": "EXAME"}, [1, 3]),
        ({"tipo": "CONSULTA"}, [0, 2]),
        ({"profissional_id": profissionais[0].id, "especialidade_id": especialidades[0].id, "tipo": "EXAME"}, [1]),
    ]
    with timezone.override("America/Sao_Paulo"):
        for filtros, indices in filtros_e_indices:
            resposta = client.get("/api/v1/relatorios/agendamentos/", {**periodo, **filtros})
            assert resposta.status_code == 200
            assert [item["id"] for item in resposta.data["agendamentos"]] == [agendamentos[indice].id for indice in indices]
            assert resposta.data["total_agendamentos"] == len(indices)
            assert resposta.data["periodo"] == {"inicio": "2026-12-14", "fim": "2026-12-14"}
            assert resposta.data["fuso_horario"] == "America/Sao_Paulo"
        geral = client.get("/api/v1/relatorios/agendamentos/", periodo).data
        assert geral["agendamentos"][0]["nome_paciente"] == "Nome do Cadastro"
        assert geral["agendamentos"][1]["nome_paciente"] == "Paciente Sem Cadastro"
        assert geral["agendamentos"][1]["status"] == "CANCELADO"
        assert geral["agendamentos"][0]["especialidade"] == "Clínica Médica"
        assert geral["agendamentos"][0]["profissional"] == "Dra. Ana"
        assert resposta.data["filtros"] == {"profissional": "Dra. Ana", "especialidade": "Clínica Médica", "tipo": "EXAME"}


@pytest.mark.django_db
def test_relatorio_agendamentos_completo_sem_limite_de_paginacao_e_periodo_vazio(contexto_relatorio_agendamentos):
    client, _, profissionais, especialidades, _ = contexto_relatorio_agendamentos
    Agendamento.objects.bulk_create([
        Agendamento(
            data_hora=datetime.fromisoformat("2026-12-14T17:00:00+00:00"), nome_paciente=f"Reserva {indice}",
            profissional=profissionais[0], especialidade=especialidades[0], tipo="CONSULTA",
        ) for indice in range(110)
    ])
    with timezone.override("America/Sao_Paulo"):
        resposta = client.get("/api/v1/relatorios/agendamentos/", {"data_inicio": "2026-12-14", "data_fim": "2026-12-14"})
        assert resposta.status_code == 200
        assert resposta.data["total_agendamentos"] == 114
        assert len(resposta.data["agendamentos"]) == 114
        vazio = client.get("/api/v1/relatorios/agendamentos/", {"data_inicio": "2026-01-01", "data_fim": "2026-01-02"})
        assert vazio.status_code == 200
        assert vazio.data["agendamentos"] == []
        assert vazio.data["total_agendamentos"] == 0


@pytest.mark.django_db
def test_relatorio_agendamentos_valida_parametros_e_permissao(contexto_relatorio_agendamentos):
    client, usuario, *_ = contexto_relatorio_agendamentos
    periodo = {"data_inicio": "2026-12-14", "data_fim": "2026-12-14"}
    for filtros in [
        {}, {"data_inicio": "2026-12-14"}, {**periodo, "data_inicio": "invalida"},
        {**periodo, "data_inicio": "2026-12-15"}, {**periodo, "tipo": "INVALIDO"},
        {**periodo, "profissional_id": "abc"}, {**periodo, "especialidade_id": "0"},
    ]:
        assert client.get("/api/v1/relatorios/agendamentos/", filtros).status_code == 400
    assert APIClient().get("/api/v1/relatorios/agendamentos/", periodo).status_code == 401
    usuario.role.permissoes.clear()
    usuario.invalidate_permissions_cache()
    assert client.get("/api/v1/relatorios/agendamentos/", periodo).status_code == 403
