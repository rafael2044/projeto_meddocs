import pytest

from apps.accounts.models import Permission, Role, Usuario
from apps.assistencial.models import Agendamento, Atendimento, FichaExame, FilaSenha
from apps.assistencial.test_checkin_abertura_ficha import abertura, admin_client
from apps.core.models import Configuracao


def senha_chamada(tipo="ATENDIMENTO"):
    return FilaSenha.objects.create(codigo="A001", tipo=tipo, tipo_senha="NORMAL", status="CHAMADA")


@pytest.mark.parametrize("tipo,rota,tipo_senha", [("CONSULTA", "atendimentos", "ATENDIMENTO"), ("EXAME", "fichas-exames", "EXAME")])
def test_chamada_selecao_chegada_e_abertura_preservam_senha_e_agendamento(abertura, tipo, rota, tipo_senha):
    client, agendar, dados, agora = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "true"})
    agenda = agendar(tipo)
    senha = senha_chamada(tipo_senha)
    resultado = client.get("/api/v1/agendamentos/para-senha/", {"senha_id": senha.pk, "data": agora.date().isoformat()})
    assert resultado.status_code == 200, resultado.data
    assert resultado.data["total"] == 1 and resultado.data["checkin_obrigatorio"] is True
    agenda.refresh_from_db()
    assert agenda.status == "AGENDADO"
    url = f"/api/v1/agendamentos/{agenda.pk}/confirmar-para-senha/"
    assert client.post(url, {"senha_id": senha.pk}, format="json").status_code == 409
    resposta = client.post(url, {"senha_id": senha.pk, "registrar_chegada": True}, format="json")
    assert resposta.status_code == 200, resposta.data
    assert resposta.data["status"] == "EM_ANDAMENTO"
    senha.refresh_from_db()
    assert senha.status == "CHAMADA" and senha.atendimento_id is None and senha.ficha_exame_id is None
    ficha = client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk, "senha_id": senha.pk}, format="json")
    assert ficha.status_code == 201, ficha.data
    assert ficha.data["agendamento_id"] == agenda.pk and ficha.data["senha_id"] == senha.pk
    agenda.refresh_from_db(); senha.refresh_from_db()
    assert agenda.status == "REALIZADO" and senha.status == "ATENDIDA"
    assert (senha.ficha_exame_id if tipo == "EXAME" else senha.atendimento_id) == ficha.data["id"]
    assert client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk, "senha_id": senha.pk}, format="json").status_code == 409


def test_checkin_opcional_confirmacao_nao_modifica_agendamento(abertura):
    client, agendar, _, _ = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "false"})
    agenda = agendar()
    senha = senha_chamada()
    anterior = agenda.atualizado_em
    resposta = client.post(f"/api/v1/agendamentos/{agenda.pk}/confirmar-para-senha/", {"senha_id": senha.pk}, format="json")
    assert resposta.status_code == 200
    agenda.refresh_from_db()
    assert agenda.status == "AGENDADO" and agenda.atualizado_em == anterior
    assert not Atendimento.objects.exists() and not FichaExame.objects.exists()


def test_busca_filtra_tipo_data_paciente_provisorio_cpf_e_prontuario(abertura):
    client, agendar, _, agora = abertura
    cadastrado = agendar()
    provisorio = agendar()
    provisorio.paciente = None; provisorio.nome_paciente = "Paciente provisório"; provisorio.cpf_paciente = "12345678901"
    provisorio.save()
    agendar("EXAME")
    for estado in ("CANCELADO", "FALTOU", "REALIZADO"):
        agendar(estado=estado)
    senha = senha_chamada()
    url = "/api/v1/agendamentos/para-senha/"
    filtros = {"senha_id": senha.pk, "data": agora.date().isoformat()}
    assert client.get(url, filtros).data["total"] == 2
    for tipo, busca, esperado in (("nome", "provisório", provisorio.pk), ("cpf", "123.456.789-01", provisorio.pk), ("cpf", "333.444.555-66", cadastrado.pk), ("prontuario", "1000001", cadastrado.pk)):
        resposta = client.get(url, {**filtros, "tipo_busca": tipo, "busca": busca})
        assert resposta.status_code == 200, resposta.data
        assert [item["id"] for item in resposta.data["dados"]] == [esperado]
    assert client.get(url, {**filtros, "data": "2000-01-01"}).data["total"] == 0
    resposta = client.get(url, {**filtros, "limit": 1})
    assert resposta.data["total"] == 2 and len(resposta.data["dados"]) == 1
    assert client.get(url, {**filtros, "tipo_busca": "cpf", "busca": "invalido"}).status_code == 400


def test_permissoes_de_busca_e_registro_de_chegada_sao_independentes(abertura):
    client, agendar, _, _ = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "true"})
    agenda = agendar(); senha = senha_chamada()
    cargo = Role.objects.create(nome="BUSCA_SENHA")
    usuario = Usuario.objects.create(nome="Recepção", cpf="44455566677", role=cargo)
    client.force_authenticate(usuario)
    assert client.get("/api/v1/agendamentos/para-senha/", {"senha_id": senha.pk}).status_code == 403
    permissao, _ = Permission.objects.get_or_create(nome="agendamento:ler")
    cargo.permissoes.add(permissao); usuario.invalidate_permissions_cache()
    assert client.get("/api/v1/agendamentos/para-senha/", {"senha_id": senha.pk}).status_code == 200
    url = f"/api/v1/agendamentos/{agenda.pk}/confirmar-para-senha/"
    assert client.post(url, {"senha_id": senha.pk, "registrar_chegada": True}, format="json").status_code == 403
    agenda.refresh_from_db()
    assert agenda.status == "AGENDADO"
    Configuracao.objects.filter(chave="checkin_obrigatorio").update(valor="false")
    assert client.post(url, {"senha_id": senha.pk}, format="json").status_code == 200


@pytest.mark.parametrize("tipo,rota,errada", [("CONSULTA", "atendimentos", "EXAME"), ("EXAME", "fichas-exames", "ATENDIMENTO")])
def test_senha_incompativel_nao_registra_chegada_nem_abre_ficha(abertura, tipo, rota, errada):
    client, agendar, dados, _ = abertura
    agenda = agendar(tipo); senha = senha_chamada(errada)
    url = f"/api/v1/agendamentos/{agenda.pk}/confirmar-para-senha/"
    assert client.post(url, {"senha_id": senha.pk, "registrar_chegada": True}, format="json").status_code == 400
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "false"})
    assert client.post(f"/api/v1/{rota}/", {**dados, "agendamento_id": agenda.pk, "senha_id": senha.pk}, format="json").status_code == 400
    agenda.refresh_from_db(); senha.refresh_from_db()
    assert agenda.status == "AGENDADO" and senha.status == "CHAMADA"
    assert not Atendimento.objects.exists() and not FichaExame.objects.exists()


@pytest.mark.parametrize("estado", ["CANCELADO", "FALTOU", "REALIZADO"])
def test_agendamento_encerrado_nao_pode_ser_confirmado(abertura, estado):
    client, agendar, _, _ = abertura
    agenda = agendar(estado=estado); senha = senha_chamada()
    assert client.post(f"/api/v1/agendamentos/{agenda.pk}/confirmar-para-senha/", {"senha_id": senha.pk, "registrar_chegada": True}, format="json").status_code == 409


def test_cadastro_posterior_mantem_agendamento_e_senha(abertura):
    client, agendar, dados, _ = abertura
    agenda = agendar(); agenda.paciente = None; agenda.nome_paciente = "Novo paciente"; agenda.save()
    senha = senha_chamada()
    assert client.post(f"/api/v1/agendamentos/{agenda.pk}/confirmar-para-senha/", {"senha_id": senha.pk, "registrar_chegada": True}, format="json").status_code == 200
    paciente = client.post(f"/api/v1/agendamentos/{agenda.pk}/cadastrar-paciente/", {"nome": "Novo paciente", "cpf": "99988877766", "data_nascimento": "1990-01-01", "sexo": "F", "nome_mae": "Maria", "raca_cor": "Parda", "religiao": "Católica"}, format="json")
    assert paciente.status_code == 201, paciente.data
    resposta = client.post("/api/v1/atendimentos/", {**dados, "paciente_id": paciente.data["paciente_id"], "agendamento_id": agenda.pk, "senha_id": senha.pk}, format="json")
    assert resposta.status_code == 201, resposta.data
    agenda.refresh_from_db(); senha.refresh_from_db()
    assert agenda.paciente_id == paciente.data["paciente_id"] and senha.atendimento_id == resposta.data["id"]


def test_senha_consumida_mesmo_com_status_inconsistente_nao_pode_ser_reutilizada(abertura):
    client, agendar, dados, _ = abertura
    Configuracao.objects.update_or_create(chave="checkin_obrigatorio", defaults={"valor": "false"})
    senha = senha_chamada(); primeira = agendar()
    assert client.post("/api/v1/atendimentos/", {**dados, "agendamento_id": primeira.pk, "senha_id": senha.pk}, format="json").status_code == 201
    FilaSenha.objects.filter(pk=senha.pk).update(status="CHAMADA", atendimento_id=None)
    outra = agendar()
    assert client.get("/api/v1/agendamentos/para-senha/", {"senha_id": senha.pk}).status_code == 409
    assert client.post(f"/api/v1/agendamentos/{outra.pk}/confirmar-para-senha/", {"senha_id": senha.pk}, format="json").status_code == 409
