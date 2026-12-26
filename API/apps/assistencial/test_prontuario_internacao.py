from datetime import date, time

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import Conselho, Especialidade, Profissional, Role, Setor, Usuario
from apps.assistencial.models import Paciente
from apps.internacao.models import (
    Evolucao, InterConsulta, Internacao, Leito, PedidoBolsaSangue,
    Prescricao, SinalVital, StatusLeito, TipoLeito,
)


@pytest.fixture
def historico(db):
    role = Role.objects.create(nome="ADMINISTRADOR")
    usuario = Usuario.objects.create(nome="Administrador", cpf="11122233344", role=role)
    client = APIClient()
    client.force_authenticate(usuario)
    conselho = Conselho.objects.create(nome="Medicina", sigla="CRM")
    profissional = Profissional.objects.create(
        nome="Profissional", cpf="55566677788", conselho=conselho,
        registro_conselho="123", tipo_de_profissional="MEDICO", nivel_profissional="SUPERIOR",
    )
    especialidade = Especialidade.objects.create(nome="Clínica")
    setor = Setor.objects.create(nome="Enfermaria")
    tipo, _ = TipoLeito.objects.get_or_create(pk=1, defaults={"descricao": "Enfermaria"})
    status, _ = StatusLeito.objects.get_or_create(pk=1, defaults={"descricao": "Livre"})
    leito = Leito.objects.create(numero="01", setor=setor, tipo=tipo, status=status)
    pacientes = [Paciente.objects.create(
        numero_prontuario=str(i), nome=f"Paciente {i}", cpf=f"1234567890{i}",
        data_nascimento="1990-01-01", raca_cor="Parda", religiao="Católica", sexo="F", nome_mae="Maria",
    ) for i in (1, 2)]
    internacoes = [Internacao.objects.create(
        num_ficha=i + 100, paciente=pacientes[0 if i < 2 else 1], setor=setor, leito=leito,
    ) for i in range(3)]
    registros = []
    for i, internacao in enumerate(internacoes):
        registros.append({
            "prescricoes": Prescricao.objects.create(internacao=internacao, profissional=profissional),
            "evolucoes": Evolucao.objects.create(internacao=internacao, profissional=profissional, descricao_livre=f"Evolução {i}"),
            "interconsultas": InterConsulta.objects.create(internacao=internacao, profissional_solicitante=profissional, especialidade_solicitada=especialidade, motivo="Avaliação"),
            "sinais_vitais": SinalVital.objects.create(internacao=internacao, profissional=profissional, data_registro=date.today(), hora_registro=time(10), temperatura=36, frequencia_cardiaca=80, pas=120, pad=80, pam=93, frequencia_respiratoria=16, saturacao_o2=98, glicemia=90, escala_dor=0),
            "hemoterapia": PedidoBolsaSangue.objects.create(internacao=internacao, usuario=usuario, codigo_pedido=f"SANG-{i}", tipo_sanguineo_paciente="O+"),
        })
    return client, pacientes, internacoes, registros


@pytest.mark.parametrize("tipo", ["prescricoes", "evolucoes", "interconsultas", "sinais_vitais", "hemoterapia"])
def test_registros_exigem_selecao_e_isolam_internacoes(historico, tipo):
    client, pacientes, internacoes, registros = historico
    url = f"/api/v1/prontuario/{pacientes[0].id}/{tipo}"
    assert client.get(url).data["total"] == 0
    for indice in (0, 1):
        response = client.get(url, {"internacao_id": internacoes[indice].id, "limit": 1})
        assert response.status_code == 200
        assert response.data["total"] == 1
        assert [item["id"] for item in response.data["dados"]] == [registros[indice][tipo].id]
        assert client.get(url, {"internacao_id": internacoes[indice].id, "skip": 1}).data["dados"] == []
    assert client.get(url, {"internacao_id": internacoes[2].id}).status_code == 404
    assert client.get(url, {"internacao_id": "inválido"}).status_code == 400


def test_resumo_conta_somente_internacao_selecionada_e_mantem_historico(historico):
    client, pacientes, internacoes, _ = historico
    url = f"/api/v1/prontuario/{pacientes[0].id}"
    sem_selecao = {aba["id"]: aba["total"] for aba in client.get(url).data["abas"]}
    assert sem_selecao["internacoes"] == 2
    assert sem_selecao["evolucoes"] == 0
    selecionado = {aba["id"]: aba["total"] for aba in client.get(url, {"internacao_id": internacoes[0].id}).data["abas"]}
    assert selecionado["evolucoes"] == selecionado["prescricoes"] == selecionado["hemoterapia"] == 1
    assert selecionado["internacoes"] == 2
    assert client.get(url, {"internacao_id": internacoes[2].id}).status_code == 404
    assert client.get(url + "/internacoes").data["total"] == 2


def test_selecao_nao_contorna_permissao_do_registro(historico):
    client, pacientes, internacoes, _ = historico
    from apps.accounts.models import Permission
    role = Role.objects.create(nome="CONSULTA_PRONTUARIO")
    permission, _ = Permission.objects.get_or_create(nome="paciente:ler")
    role.permissoes.add(permission)
    usuario = Usuario.objects.create(nome="Consulta", cpf="99988877766", role=role)
    client.force_authenticate(usuario)
    url = f"/api/v1/prontuario/{pacientes[0].id}"
    assert client.get(url + "/evolucoes", {"internacao_id": internacoes[0].id}).status_code == 403
    assert client.get(url, {"internacao_id": internacoes[0].id}).data["abas"] == []


def test_prescricoes_filtram_medico_por_flag_especialidades_e_periodo(historico):
    from datetime import datetime
    from zoneinfo import ZoneInfo
    from apps.accounts.models import ProfissionalEspecialidade

    client, pacientes, internacoes, registros = historico
    medico = registros[0]["prescricoes"].profissional
    especialidade = Especialidade.objects.first()
    outra = Especialidade.objects.create(nome="Cardiologia")
    ProfissionalEspecialidade.objects.create(profissional=medico, especialidade=especialidade)
    ProfissionalEspecialidade.objects.create(profissional=medico, especialidade=outra)
    conselho = Conselho.objects.create(nome="Enfermagem", sigla="COREN")
    enfermeiro = Profissional.objects.create(nome="Enfermeiro", cpf="22233344455", conselho=conselho, tipo_de_profissional="NAO_MEDICO", registro_conselho="100")
    ProfissionalEspecialidade.objects.create(profissional=enfermeiro, especialidade=especialidade)
    Prescricao.objects.create(internacao=internacoes[0], profissional=enfermeiro)
    instante = datetime(2026, 12, 10, 23, 59, tzinfo=ZoneInfo("America/Sao_Paulo"))
    Prescricao.objects.filter(pk=registros[0]["prescricoes"].id).update(criado_em=instante)
    url = f"/api/v1/prontuario/{pacientes[0].id}/prescricoes"
    params = {"internacao_id": internacoes[0].id, "profissional_id": medico.id, "especialidade_id": especialidade.id, "data_inicio": "2026-12-10", "data_fim": "2026-12-10", "ordering": "especialidade"}
    response = client.get(url, params)
    assert response.status_code == 200, response.data
    assert response.data["total"] == 1
    assert set(response.data["dados"][0]["especialidades"]) == {especialidade.nome, outra.nome}
    params["profissional_id"] = enfermeiro.id
    assert client.get(url, params).data["total"] == 0
    params.pop("profissional_id")
    params["especialidade_id"] = outra.id
    assert client.get(url, params).data["total"] == 1
    params["data_fim"] = "2026-12-09"
    assert client.get(url, params).status_code == 400
    opcoes = client.get(f"/api/v1/prontuario/{pacientes[0].id}").data["filtros"]
    assert [item["id"] for item in opcoes["medicos"]] == [medico.id]


def test_evolucoes_filtram_tipo_conselho_ficha_e_ordenam_antes_da_paginacao(historico):
    client, pacientes, internacoes, registros = historico
    profissional = registros[0]["evolucoes"].profissional
    segunda = Evolucao.objects.create(internacao=internacoes[0], profissional=profissional, tipo="ENFERMAGEM", descricao_livre="A evolução")
    url = f"/api/v1/prontuario/{pacientes[0].id}/evolucoes"
    params = {"internacao_id": internacoes[0].id, "conselho_id": profissional.conselho_id, "ficha": internacoes[0].num_ficha, "ordering": "descricao", "limit": 1}
    response = client.get(url, params)
    assert response.status_code == 200, response.data
    assert response.data["total"] == 2
    assert response.data["dados"][0]["id"] == segunda.id
    params["skip"] = 1
    assert client.get(url, params).data["dados"][0]["id"] == registros[0]["evolucoes"].id
    params.pop("skip")
    params["ordering"] = "-descricao"
    assert client.get(url, params).data["dados"][0]["id"] == registros[0]["evolucoes"].id
    params["tipo_evolucao"] = "ENFERMAGEM"
    assert client.get(url, params).data["total"] == 1
    params["categoria_profissional"] = "NAO_MEDICO"
    assert client.get(url, params).data["total"] == 0
    params["categoria_profissional"] = "MEDICO"
    assert client.get(url, params).data["total"] == 1
    params["ficha"] = internacoes[1].num_ficha
    assert client.get(url, params).data["total"] == 0


@pytest.mark.parametrize("parametros", [
    {"data_inicio": "data inválida"}, {"data_inicio": "2026-12-20", "data_fim": "2026-12-01"},
    {"ordering": "profissional__cpf"}, {"profissional_id": "abc"}, {"tipo_evolucao": "INVALIDO"},
])
def test_filtros_invalidos_retorna_400(historico, parametros):
    client, pacientes, internacoes, _ = historico
    response = client.get(f"/api/v1/prontuario/{pacientes[0].id}/evolucoes", {"internacao_id": internacoes[0].id, **parametros})
    assert response.status_code == 400


@pytest.mark.parametrize("tipo", ["atendimentos", "exames", "agendamentos", "internacoes", "prescricoes", "evolucoes", "interconsultas", "sinais_vitais", "hemoterapia", "pacotes"])
def test_todas_colunas_de_ordenacao_resolvem_no_banco(historico, tipo):
    from apps.assistencial.models import Atendimento, FichaExame, Agendamento, PacotePaciente
    from apps.assistencial.prontuario_filtros import CONFIG, filtrar_ordenar_prontuario

    modelos = {"atendimentos": Atendimento, "exames": FichaExame, "agendamentos": Agendamento, "internacoes": Internacao, "prescricoes": Prescricao, "evolucoes": Evolucao, "interconsultas": InterConsulta, "sinais_vitais": SinalVital, "hemoterapia": PedidoBolsaSangue, "pacotes": PacotePaciente}
    config = CONFIG[tipo]
    campos = ["data", *config["ordem"]]
    if config.get("ficha"):
        campos.append("ficha")
    if config.get("profissional"):
        campos.append("profissional")
    for campo in campos:
        for prefixo in ("", "-"):
            list(filtrar_ordenar_prontuario(modelos[tipo].objects.all(), tipo, {"ordering": prefixo + campo})[:2])
