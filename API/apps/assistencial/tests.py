from decimal import Decimal
import pytest
from rest_framework.test import APIClient

from apps.accounts.models import Conselho, Especialidade, Permission, Profissional, Role, RolePermission, Usuario
from apps.assistencial.models import (
    CID, Agendamento, Atendimento, Exame, FichaExame, Guiche, Notificacao, Paciente, Pacote, ProcedenciaAtendimento, Procedimento,
    StatusAtendimento, StatusFichaExame, TipoExame,
)


@pytest.fixture
def admin_client(db):
    admin_role = Role.objects.create(nome="ADMINISTRADOR", descricao="Administrador")
    admin_user = Usuario.objects.create_user(
        cpf="11122233344",
        email="admin@meddocs.com",
        nome="Admin MedDocs",
        password="AdminPassword123",
        role=admin_role,
    )
    client = APIClient()
    client.force_authenticate(user=admin_user)
    return client


@pytest.mark.django_db
def test_agendamento_sem_cadastro_vinculo_novo_existente_e_fichas_avulsas(admin_client):
    conselho = Conselho.objects.create(nome="CRM", sigla="CRM")
    especialidade = Especialidade.objects.create(nome="Clínica Médica")
    profissional = Profissional.objects.create(
        nome="Médico", cpf="55566677788", registro_conselho="12345",
        tipo_de_profissional="MEDICO", nivel_profissional="SUPERIOR", conselho=conselho,
    )
    tipo_exame = TipoExame.objects.create(nome="Imagem")
    exame = Exame.objects.create(nome="Ultrassom", tipo_exame=tipo_exame)
    dados_paciente = {
        "nome": "Paciente Existente", "cpf": "66677788899", "data_nascimento": "1990-01-01",
        "raca_cor": "Parda", "religiao": "Católica", "sexo": "F", "nome_mae": "Maria",
    }
    existente = Paciente.objects.create(numero_prontuario="1234567", **dados_paciente)
    hora = 9
    for tipo in ["CONSULTA", "EXAME"]:
        for novo in [False, True]:
            hora += 1
            dados_agendamento = {
                "profissional_id": profissional.id, "especialidade_id": especialidade.id,
                "data_hora": f"2026-12-16T{hora:02d}:00:00-03:00", "tipo": tipo,
                "nome_paciente": "Paciente sem cadastro", "telefone_paciente": "11999999999",
                "cpf_paciente": "12345678901",
            }
            dados_ficha = {
                "profissional_id": profissional.id, "especialidade_id": especialidade.id,
                "procedencia": "MEIOS_PROPRIOS",
            }
            rota = "atendimentos" if tipo == "CONSULTA" else "fichas-exames"
            if tipo == "EXAME":
                dados_agendamento.update(tipo_exame_id=tipo_exame.id, exame_id=exame.id)
                dados_ficha.update(tipo_exame_id=tipo_exame.id, exame_id=exame.id)
            quantidade_antes = Paciente.objects.count()
            resposta = admin_client.post("/api/v1/agendamentos/", dados_agendamento, format="json")
            assert resposta.status_code == 201, resposta.data
            assert resposta.data["paciente"] is None
            assert resposta.data["paciente_id"] is None
            assert resposta.data["nome_paciente"] == "Paciente sem cadastro"
            assert Paciente.objects.count() == quantidade_antes
            agenda_id = resposta.data["id"]
            agenda_url = f"/api/v1/agendamentos/{agenda_id}/"
            assert admin_client.get("/api/v1/agendamentos/", {"paciente_cpf": "123.456.789-01"}).data["total"] >= 1
            assert admin_client.patch(agenda_url, {"status": "EM_ANDAMENTO"}, format="json").status_code == 200

            # Uma ficha agendada não pode ser criada antes de existir o vínculo correto.
            tentativa = admin_client.post(
                f"/api/v1/{rota}/", {**dados_ficha, "paciente_id": existente.id, "agendamento_id": agenda_id}, format="json",
            )
            assert tentativa.status_code == 400
            if novo:
                cadastro = {**dados_paciente, "cpf": f"123456789{hora:02d}", "nome": f"Paciente Novo {hora}"}
                resposta = admin_client.post(f"{agenda_url}cadastrar-paciente/", cadastro, format="json")
                assert resposta.status_code == 201, resposta.data
                paciente_id = resposta.data["paciente_id"]
                assert Paciente.objects.count() == quantidade_antes + 1
                # Repetir o cadastro não cria outro paciente nem substitui o vínculo.
                assert admin_client.post(f"{agenda_url}cadastrar-paciente/", cadastro, format="json").status_code == 409
                assert Paciente.objects.count() == quantidade_antes + 1
            else:
                paciente_id = existente.id
                resposta = admin_client.post(f"{agenda_url}vincular-paciente/", {"paciente_id": paciente_id}, format="json")
                assert resposta.status_code == 200
                assert Paciente.objects.count() == quantidade_antes
            agenda = Agendamento.objects.get(pk=agenda_id)
            assert agenda.paciente_id == paciente_id
            assert resposta.data["paciente"]["id"] == paciente_id
            abertura = admin_client.post(
                f"/api/v1/{rota}/", {**dados_ficha, "paciente_id": paciente_id, "agendamento_id": agenda_id}, format="json",
            )
            assert abertura.status_code == 201, abertura.data
            agenda.refresh_from_db()
            assert agenda.status == "REALIZADO"
            assert abertura.data["agendamento_id"] == agenda_id
            assert admin_client.post(f"{agenda_url}vincular-paciente/", {"paciente_id": paciente_id}, format="json").status_code == 409

        # O vínculo com agendamento permanece opcional para ambas as fichas.
        avulsa = admin_client.post(f"/api/v1/{rota}/", {**dados_ficha, "paciente_id": existente.id}, format="json")
        assert avulsa.status_code == 201, avulsa.data
        assert avulsa.data["agendamento_id"] is None


@pytest.mark.django_db
def test_agendamento_sem_cadastro_validacao_permissoes_e_rollback(admin_client, monkeypatch):
    from rest_framework.exceptions import ValidationError

    especialidade = Especialidade.objects.create(nome="Clínica Médica")
    conselho = Conselho.objects.create(nome="CRM", sigla="CRM")
    profissional = Profissional.objects.create(
        nome="Médico", cpf="55566677788", registro_conselho="12345", conselho=conselho,
        tipo_de_profissional="MEDICO", nivel_profissional="SUPERIOR",
    )
    base = {"profissional_id": profissional.id, "especialidade_id": especialidade.id, "data_hora": "2026-12-16T10:00:00-03:00"}
    assert admin_client.post("/api/v1/agendamentos/", base, format="json").status_code == 400
    resposta = admin_client.post("/api/v1/agendamentos/", {**base, "nome_paciente": "Maria sem cadastro"}, format="json")
    assert resposta.status_code == 201
    agenda_id = resposta.data["id"]
    url = f"/api/v1/agendamentos/{agenda_id}/cadastrar-paciente/"
    cadastro = {
        "nome": "Maria Paciente", "cpf": "66677788899", "data_nascimento": "1990-01-01",
        "raca_cor": "Parda", "religiao": "Católica", "sexo": "F", "nome_mae": "Maria",
    }
    usuario = Usuario.objects.create(nome="Sem autorização", cpf="77788899900", role=Role.objects.create(nome="LEITOR"), ativo=True)
    cliente = APIClient()
    cliente.force_authenticate(user=usuario)
    assert cliente.post(url, cadastro, format="json").status_code == 403
    assert cliente.post(f"/api/v1/agendamentos/{agenda_id}/vincular-paciente/", {"paciente_id": 1}, format="json").status_code == 403
    assert admin_client.post(url, {**cadastro, "cpf": "123"}, format="json").status_code == 400
    assert Paciente.objects.count() == 0

    salvar = Agendamento.save
    def falhar_vinculo(self, *args, **kwargs):
        if self.pk == agenda_id and self.paciente_id:
            raise ValidationError({"detail": "Falha simulada ao vincular."})
        return salvar(self, *args, **kwargs)
    monkeypatch.setattr(Agendamento, "save", falhar_vinculo)
    assert admin_client.post(url, cadastro, format="json").status_code == 400
    assert Paciente.objects.count() == 0
    assert Agendamento.objects.get(pk=agenda_id).paciente_id is None
    monkeypatch.setattr(Agendamento, "save", salvar)
    for estado in ["CANCELADO", "REALIZADO", "FALTOU"]:
        Agendamento.objects.filter(pk=agenda_id).update(status=estado)
        assert admin_client.post(url, cadastro, format="json").status_code == 409
    assert Paciente.objects.count() == 0


@pytest.mark.django_db
def test_notificacao_agendamento_sem_paciente_usa_contato_da_reserva(monkeypatch):
    from apps.assistencial.services import NotificacaoAgendamentoService
    from apps.core.services import WhatsAppService
    from django.utils import timezone

    especialidade = Especialidade.objects.create(nome="Clínica Médica")
    conselho = Conselho.objects.create(nome="CRM", sigla="CRM")
    profissional = Profissional.objects.create(nome="Médico", cpf="55566677788", registro_conselho="12345", conselho=conselho)
    agenda = Agendamento.objects.create(
        profissional=profissional, especialidade=especialidade, data_hora=timezone.now(),
        nome_paciente="Maria sem cadastro", telefone_paciente="11999999999",
    )
    envios = []
    monkeypatch.setattr(NotificacaoAgendamentoService, "is_whatsapp_enabled", staticmethod(lambda: True))
    monkeypatch.setattr(NotificacaoAgendamentoService, "is_email_enabled", staticmethod(lambda: False))
    def enviar(telefone, mensagem):
        envios.append((telefone, mensagem))
        return True, None
    monkeypatch.setattr(WhatsAppService, "enviar", staticmethod(enviar))
    NotificacaoAgendamentoService.enviar_confirmacao(agenda)
    NotificacaoAgendamentoService.enviar_cancelamento(agenda)
    assert len(envios) == 2
    assert all(telefone == agenda.telefone_paciente and agenda.nome_paciente in mensagem for telefone, mensagem in envios)
    assert Notificacao.objects.filter(agendamento=agenda, paciente__isnull=True, status="ENVIADA").count() == 2


@pytest.mark.django_db
def test_busca_pacientes_por_nome_cpf_e_prontuario_com_paginacao(admin_client):
    base = {
        "data_nascimento": "1990-01-01", "raca_cor": "Parda", "religiao": "Católica",
        "sexo": "F", "nome_mae": "Maria",
    }
    primeiro = Paciente.objects.create(
        **base, nome="Joana Silva", cpf="12345678901", numero_prontuario="0012345",
    )
    segundo = Paciente.objects.create(
        **base, nome="Maria Silva", cpf="99988877766", numero_prontuario="0098765",
    )
    Paciente.objects.create(
        **base, nome="Ana Santos", cpf="11122233344", numero_prontuario="0054321",
    )
    for parametros, ids in [
        ({"nome": "silva"}, [primeiro.id, segundo.id]),
        ({"cpf": "123.456.789-01"}, [primeiro.id]),
        ({"cpf": "99988877766"}, [segundo.id]),
        ({"numero_prontuario": "0012345"}, [primeiro.id]),
        ({"numero_prontuario": "00123"}, [primeiro.id]),
        ({"numero_prontuario": "0000000"}, []),
        ({"nome": "silva", "limit": 1, "skip": 1}, [segundo.id]),
    ]:
        resposta = admin_client.get("/api/v1/pacientes/", parametros)
        assert resposta.status_code == 200
        assert [paciente["id"] for paciente in resposta.data["dados"]] == ids
        if "skip" in parametros:
            assert resposta.data["total"] == 2
            assert resposta.data["pagina_atual"] == 2
            assert resposta.data["total_paginas"] == 2


@pytest.mark.django_db
def test_paciente_endereco_estruturado_opcional_edicao_e_limpeza(admin_client):
    resposta = admin_client.post(
        "/api/v1/pacientes/",
        {
            "nome": "Paciente Endereço", "cpf": "88899900011", "data_nascimento": "1990-01-01",
            "raca_cor": "Parda", "religiao": "Católica", "sexo": "F", "nome_mae": "Maria",
        },
        format="json",
    )
    assert resposta.status_code == 201
    url = f"/api/v1/pacientes/{resposta.data['id']}/"
    campos = ["endereco", "numero", "bairro", "cidade", "uf", "cep"]
    assert all(resposta.data[campo] is None for campo in campos)

    endereco = {
        "endereco": "Rua das Flores", "numero": "S/N", "bairro": "Centro",
        "cidade": "São Paulo", "uf": "sp", "cep": "01001-000",
    }
    resposta = admin_client.patch(url, endereco, format="json")
    assert resposta.status_code == 200
    esperado = {**endereco, "uf": "SP", "cep": "01001000"}
    paciente = Paciente.objects.get(pk=resposta.data["id"])
    consulta = admin_client.get(url)
    for campo, valor in esperado.items():
        assert getattr(paciente, campo) == valor
        assert consulta.data[campo] == valor

    for dados in [{"cep": "12345"}, {"cep": "abcdefgh"}, {"uf": "XX"}]:
        assert admin_client.patch(url, dados, format="json").status_code == 400

    # Deve ser possível remover os dados previamente preenchidos na edição.
    resposta = admin_client.patch(url, {campo: "" for campo in campos}, format="json")
    assert resposta.status_code == 200
    paciente.refresh_from_db()
    assert all(getattr(paciente, campo) == "" for campo in campos)
    resposta = admin_client.patch(url, {campo: None for campo in campos}, format="json")
    assert resposta.status_code == 200

    # O texto completo dos cadastros antigos é preservado sem tentar inferir suas partes.
    legado = "Av. Brasil, 123, Centro, São Paulo - SP, 01001-000"
    paciente.endereco = legado
    paciente.save(update_fields=["endereco"])
    resposta = admin_client.patch(url, {"telefone": "11999999999"}, format="json")
    assert resposta.status_code == 200
    assert resposta.data["endereco"] == legado
    assert all(resposta.data[campo] is None for campo in campos if campo != "endereco")


@pytest.mark.django_db
def test_cancelamento_fichas_regras_filas_historico_e_bloqueio_de_reabertura(admin_client):
    conselho = Conselho.objects.create(nome="CRM", sigla="CRM")
    especialidade = Especialidade.objects.create(nome="Clínica Médica")
    profissional = Profissional.objects.create(
        nome="Médico", cpf="55566677788", registro_conselho="12345",
        tipo_de_profissional="MEDICO", nivel_profissional="SUPERIOR", conselho=conselho,
    )
    paciente = Paciente.objects.create(
        numero_prontuario="7654321", nome="Paciente", cpf="66677788899", data_nascimento="1990-01-01",
        raca_cor="Parda", religiao="Não informada", sexo="F", nome_mae="Maria",
    )
    atendimento = Atendimento.objects.create(
        num_ficha=100, paciente=paciente, profissional=profissional, especialidade=especialidade,
        procedencia="RESIDENCIA", anamnese="Histórico preservado",
    )
    tipo = TipoExame.objects.create(nome="Imagem")
    exame = Exame.objects.create(nome="Ultrassom", tipo_exame=tipo)
    ficha_exame = FichaExame.objects.create(
        num_ficha=100, paciente=paciente, profissional=profissional, especialidade=especialidade,
        tipo_exame=tipo, exame=exame, observacoes="Observação preservada",
    )
    casos = [
        (atendimento, "atendimentos", StatusAtendimento.values,
         {"ATENDIMENTO_FINALIZADO", "FATURAMENTO_PENDENTE", "FATURAMENTO_FINALIZADO", "CANCELADA"},
         ["AGUARDANDO_TRIAGEM,EM_TRIAGEM", "AGUARDANDO_ATENDIMENTO,EM_ATENDIMENTO,AGUARDANDO_REAVALIACAO"],
         "EM_TRIAGEM"),
        (ficha_exame, "fichas-exames", StatusFichaExame.values,
         {"FINALIZADA", "CANCELADA"}, ["ABERTA,EM_ANDAMENTO,LAUDO_EMITIDO"], "EM_ANDAMENTO"),
    ]
    for ficha, rota, estados, bloqueados, filas, estado_inicial in casos:
        url = f"/api/v1/{rota}/{ficha.id}/"
        for estado in estados:
            ficha.status = estado
            ficha.save(update_fields=["status"])
            resposta = admin_client.patch(f"{url}cancelar/", {}, format="json")
            ficha.refresh_from_db()
            if estado in bloqueados:
                assert resposta.status_code == 409
                assert ficha.status == estado
            else:
                assert resposta.status_code == 200
                assert resposta.data["status"] == "CANCELADA"
                assert ficha.status == "CANCELADA"

        ficha.status = "CANCELADA"
        ficha.save(update_fields=["status"])
        for filtro in filas:
            resposta = admin_client.get(f"/api/v1/{rota}/", {"status": filtro})
            assert resposta.status_code == 200
            assert resposta.data["total"] == 0
        resposta = admin_client.get(f"/api/v1/{rota}/", {"status": "CANCELADA", "num_ficha": 100})
        assert resposta.status_code == 200
        assert resposta.data["total"] == 1
        assert admin_client.get(url).data["status"] == "CANCELADA"
        for sufixo in ["", "status/"]:
            resposta = admin_client.patch(f"{url}{sufixo}", {"status": estado_inicial}, format="json")
            assert resposta.status_code == 409
        ficha.status = estado_inicial
        ficha.save(update_fields=["status"])
        assert admin_client.patch(url, {"status": "CANCELADA"}, format="json").status_code == 400

    atendimento.refresh_from_db()
    ficha_exame.refresh_from_db()
    assert atendimento.anamnese == "Histórico preservado"
    assert ficha_exame.observacoes == "Observação preservada"

    # Um leitor não pode cancelar. A recepção usa as permissões existentes de abertura de ficha.
    cargo = Role.objects.create(nome="RECEPCAO_TESTE")
    usuario = Usuario.objects.create(cpf="77788899900", nome="Recepção", role=cargo, ativo=True)
    cliente = APIClient()
    cliente.force_authenticate(user=usuario)
    for ficha, rota, *_ in casos:
        assert cliente.patch(f"/api/v1/{rota}/{ficha.id}/cancelar/").status_code == 403
    for nome in ["atendimento:criar", "ficha_exame:criar"]:
        permissao, _ = Permission.objects.get_or_create(nome=nome)
        RolePermission.objects.create(role=cargo, permission=permissao)
    usuario.invalidate_permissions_cache()
    for ficha, rota, *_ in casos:
        assert cliente.patch(f"/api/v1/{rota}/{ficha.id}/cancelar/").status_code == 200


@pytest.mark.django_db
def test_abertura_atendimento_exige_procedencia_e_persiste_opcoes(admin_client):
    conselho = Conselho.objects.create(nome="CRM", sigla="CRM")
    especialidade = Especialidade.objects.create(nome="Clínica Médica")
    profissional = Profissional.objects.create(
        nome="Médico", cpf="55566677788", registro_conselho="12345",
        tipo_de_profissional="MEDICO", nivel_profissional="SUPERIOR", conselho=conselho,
    )
    paciente = Paciente.objects.create(
        nome="Paciente", cpf="66677788899", data_nascimento="1990-01-01",
        raca_cor="Parda", religiao="Não informada", sexo="F", nome_mae="Maria",
    )
    payload = {
        "paciente_id": paciente.id, "profissional_id": profissional.id,
        "especialidade_id": especialidade.id,
    }
    for modalidade in ["PARTICULAR", "CONVENIO", "SUS", "PACOTE"]:
        for procedencia in [None, "", "INVALIDA"]:
            dados = {**payload, "modalidade": modalidade, "procedencia": procedencia}
            resposta = admin_client.post("/api/v1/atendimentos/", dados, format="json")
            assert resposta.status_code == 400
            assert "procedencia" in resposta.data
        resposta = admin_client.post(
            "/api/v1/atendimentos/", {**payload, "modalidade": modalidade}, format="json",
        )
        assert resposta.status_code == 400
        assert "procedencia" in resposta.data
    assert not Atendimento.objects.exists()

    for procedencia in ProcedenciaAtendimento.values:
        resposta = admin_client.post(
            "/api/v1/atendimentos/", {**payload, "procedencia": procedencia}, format="json",
        )
        assert resposta.status_code == 201
        atendimento = Atendimento.objects.get(pk=resposta.data["id"])
        assert atendimento.procedencia == procedencia
        detalhe = admin_client.get(f"/api/v1/atendimentos/{atendimento.id}/")
        assert detalhe.data["procedencia"] == procedencia


@pytest.mark.django_db
def test_profissional_with_inline_user_creation_and_restrictions(admin_client):
    role_med = Role.objects.create(nome="MEDICO", descricao="Médico")
    crm = Conselho.objects.create(nome="Conselho Regional de Medicina", sigla="CRM")
    coren = Conselho.objects.create(nome="Conselho Regional de Enfermagem", sigla="COREN")
    cardio = Especialidade.objects.create(nome="Cardiologia", descricao="Cardiologia Clínica")

    # Técnico não-médico não pode ter especialidades
    resp_invalid = admin_client.post(
        "/api/v1/profissionais/",
        {
            "nome": "Técnico Enfermagem",
            "registro_conselho": "12345-TE",
            "cpf": "99988877766",
            "tipo_de_profissional": "NAO_MEDICO",
            "nivel_profissional": "TECNICO",
            "conselho_id": coren.id,
            "especialidade_ids": [cardio.id],
        },
        format="json",
    )
    assert resp_invalid.status_code == 400

    # Médico com criação inline de usuário de acesso
    resp_prof = admin_client.post(
        "/api/v1/profissionais/",
        {
            "nome": "Dra. Ana Costa",
            "registro_conselho": "CRM-54321",
            "cpf": "22233344455",
            "email": "ana.costa@meddocs.com",
            "tipo_de_profissional": "MEDICO",
            "nivel_profissional": "SUPERIOR",
            "conselho_id": crm.id,
            "especialidade_ids": [cardio.id],
            "usuario": {
                "role_id": role_med.id,
                "password": "TempPassword123",
            },
        },
        format="json",
    )
    assert resp_prof.status_code == 201
    prof_id = resp_prof.data["id"]
    assert len(resp_prof.data["especialidades"]) == 1
    assert resp_prof.data["especialidades"][0]["nome"] == "Cardiologia"

    # Verifica que o usuário foi criado com password_change_required=True e vinculado ao profissional
    user_criado = Usuario.objects.get(email="ana.costa@meddocs.com")
    assert user_criado.profissional_id == prof_id
    assert user_criado.password_change_required is True

    # Busca por CPF
    resp_cpf = admin_client.get("/api/v1/profissionais/cpf/222.333.444-55/")
    assert resp_cpf.status_code == 200
    assert resp_cpf.data["id"] == prof_id


@pytest.mark.django_db
def test_fluxo_completo_ambulatorial_fila_agendamento_atendimento_prontuario(admin_client):
    crm = Conselho.objects.create(nome="CRM", sigla="CRM")
    esp = Especialidade.objects.create(nome="Clínica Médica", descricao="Clínica Geral")
    prof = Profissional.objects.create(
        nome="Dr. Carlos Mendes",
        registro_conselho="99887",
        cpf="33344455566",
        tipo_de_profissional="MEDICO",
        nivel_profissional="SUPERIOR",
        conselho=crm,
    )
    cid = CID.objects.create(codigo="J00", descricao="Nasofaringite aguda")
    proc = Procedimento.objects.create(codigo="PROC01", nome="Nebulização", valor=Decimal("50.00"))
    tipo_ex = TipoExame.objects.create(nome="Laboratorial")
    exame = Exame.objects.create(nome="Hemograma Completo", tipo_exame=tipo_ex)

    # 1. Cadastra paciente (gera numero_prontuario LCG automaticamente)
    resp_pac = admin_client.post(
        "/api/v1/pacientes/",
        {
            "nome": "Maria Oliveira",
            "cpf": "44455566677",
            "data_nascimento": "1990-05-15",
            "raca_cor": "Parda",
            "religiao": "Católica",
            "sexo": "F",
            "nome_mae": "Joana Oliveira",
            "telefone": "11988887777",
        },
        format="json",
    )
    assert resp_pac.status_code == 201
    paciente_id = resp_pac.data["id"]
    assert len(resp_pac.data["numero_prontuario"]) == 7

    # 2. Cria pacote e vincula ao paciente
    pacote = Pacote.objects.create(
        nome="Pacote 5 Consultas",
        especialidade=esp,
        quant_sessoes=5,
        valor_sessao=Decimal("100.00"),
        valor_base=Decimal("500.00"),
    )
    resp_pp = admin_client.post(
        "/api/v1/pacotes-pacientes/",
        {"pacote_id": pacote.id, "paciente_id": paciente_id, "desconto": "50.00"},
        format="json",
    )
    assert resp_pp.status_code == 200
    pp_id = resp_pp.data["id"]
    assert Decimal(resp_pp.data["valor_final"]) == Decimal("450.00")
    assert resp_pp.data["sessoes_restantes"] == 5

    # 3. Gera senha na fila e chama no guichê
    guiche = Guiche.objects.create(nome="Guichê 01", ativo=True)
    resp_senha = admin_client.post(
        "/api/v1/filas-senhas/",
        {"tipo": "ATENDIMENTO", "tipo_senha": "NORMAL"},
        format="json",
    )
    assert resp_senha.status_code == 201
    senha_id = resp_senha.data["id"]
    assert resp_senha.data["codigo"] == "A-001"

    resp_chamar = admin_client.patch(
        f"/api/v1/filas-senhas/{senha_id}/chamar/",
        {"guiche_id": guiche.id},
        format="json",
    )
    assert resp_chamar.status_code == 200
    assert resp_chamar.data["status"] == "CHAMADA"

    # 4. Cria agendamento dentro do horário de funcionamento (8h às 18h)
    resp_ag = admin_client.post(
        "/api/v1/agendamentos/",
        {
            "paciente_id": paciente_id,
            "profissional_id": prof.id,
            "especialidade_id": esp.id,
            "data_hora": "2026-11-25T10:30:00",
            "tipo": "CONSULTA",
        },
        format="json",
    )
    assert resp_ag.status_code == 201
    agendamento_id = resp_ag.data["id"]

    # Conflito de horário para o mesmo profissional deve falhar
    resp_ag_conflito = admin_client.post(
        "/api/v1/agendamentos/",
        {
            "paciente_id": paciente_id,
            "profissional_id": prof.id,
            "especialidade_id": esp.id,
            "data_hora": "2026-11-25T10:30:00",
            "tipo": "CONSULTA",
        },
        format="json",
    )
    assert resp_ag_conflito.status_code == 400

    # O fluxo padrão exige registrar a chegada antes de abrir a ficha agendada.
    resp_checkin = admin_client.patch(
        f"/api/v1/agendamentos/{agendamento_id}/status/",
        {"status": "EM_ANDAMENTO"},
        format="json",
    )
    assert resp_checkin.status_code == 200

    # 5. Abre atendimento consumindo sessão do pacote e vinculando senha e agendamento
    resp_at = admin_client.post(
        "/api/v1/atendimentos/",
        {
            "agendamento_id": agendamento_id,
            "procedencia": "MEIOS_PROPRIOS",
            "paciente_id": paciente_id,
            "profissional_id": prof.id,
            "pacote_paciente_id": pp_id,
            "senha_id": senha_id,
        },
        format="json",
    )
    assert resp_at.status_code == 201
    atendimento_id = resp_at.data["id"]
    assert resp_at.data["modalidade"] == "PACOTE"
    assert resp_at.data["procedencia"] == "MEIOS_PROPRIOS"

    # Verifica desconto de sessão no pacote
    resp_ativos = admin_client.get(f"/api/v1/pacientes/{paciente_id}/pacotes-ativos/")
    assert resp_ativos.status_code == 200
    assert resp_ativos.data[0]["sessoes_restantes"] == 4

    # 6. Atualiza atendimento com triagem, CID, exames, procedimentos e finaliza
    resp_upd = admin_client.patch(
        f"/api/v1/atendimentos/{atendimento_id}/",
        {
            "cid_id": cid.id,
            "anamnese": "Paciente com coriza e tosse.",
            "conduta": "Hidratação e nebulização.",
            "desfecho": "ALTA_MELHORADA",
            "status": "ATENDIMENTO_FINALIZADO",
            "exames": [{"exame_id": exame.id, "observacoes": "Urgente"}],
            "procedimentos": [{"procedimento_id": proc.id, "observacoes": "Realizado em sala"}],
        },
        format="json",
    )
    assert resp_upd.status_code == 200
    assert resp_upd.data["status"] == "ATENDIMENTO_FINALIZADO"
    assert resp_upd.data["data_termino"] is not None
    assert len(resp_upd.data["exames"]) == 1
    assert len(resp_upd.data["procedimentos"]) == 1

    # Ficha encerrada não pode ter status alterado fora do faturamento (409 Conflict)
    resp_conflict = admin_client.patch(
        f"/api/v1/atendimentos/{atendimento_id}/status/",
        {"status": "EM_ATENDIMENTO"},
        format="json",
    )
    assert resp_conflict.status_code == 409

    # 7. Consulta prontuário do paciente
    resp_pront = admin_client.get(f"/api/v1/prontuario/{paciente_id}/atendimentos")
    assert resp_pront.status_code == 200
    assert resp_pront.data["total"] == 1
    assert resp_pront.data["dados"][0]["id"] == atendimento_id


@pytest.mark.django_db
def test_ficha_exame_e_emissao_de_laudo(admin_client):
    crm = Conselho.objects.create(nome="CRM", sigla="CRM")
    esp = Especialidade.objects.create(nome="Radiologia")
    prof = Profissional.objects.create(
        nome="Dr. Roberto Raio",
        registro_conselho="77665",
        cpf="77788899900",
        tipo_de_profissional="MEDICO",
        nivel_profissional="SUPERIOR",
        conselho=crm,
    )
    tipo_ex = TipoExame.objects.create(nome="Imagem")
    exame = Exame.objects.create(nome="Raio-X de Tórax", tipo_exame=tipo_ex)
    pac = Paciente.objects.create(
        numero_prontuario="1234567",
        nome="José Santos",
        cpf="88899900011",
        data_nascimento="1980-01-01",
        raca_cor="Branca",
        religiao="Nenhuma",
        sexo="M",
        nome_mae="Ana Santos",
    )

    # Cria ficha de exame
    resp_ficha = admin_client.post(
        "/api/v1/fichas-exames/",
        {
            "paciente_id": pac.id,
            "profissional_id": prof.id,
            "especialidade_id": esp.id,
            "tipo_exame_id": tipo_ex.id,
            "exame_id": exame.id,
            "modalidade": "PARTICULAR",
            "valor": "120.00",
        },
        format="json",
    )
    assert resp_ficha.status_code == 201
    ficha_id = resp_ficha.data["id"]
    assert resp_ficha.data["status"] == "ABERTA"

    # Emite laudo -> muda status da ficha para LAUDO_EMITIDO
    resp_laudo = admin_client.post(
        f"/api/v1/fichas-exames/{ficha_id}/laudos/",
        {"profissional_id": prof.id, "conteudo": "Tórax sem alterações radiológicas."},
        format="json",
    )
    assert resp_laudo.status_code == 201
    laudo_id = resp_laudo.data["id"]

    resp_ficha_get = admin_client.get(f"/api/v1/fichas-exames/{ficha_id}/")
    assert resp_ficha_get.data["status"] == "LAUDO_EMITIDO"
    assert len(resp_ficha_get.data["laudos"]) == 1

    # Deleta laudo -> volta status da ficha para EM_ANDAMENTO
    resp_del = admin_client.delete(f"/api/v1/fichas-exames/laudos/{laudo_id}")
    assert resp_del.status_code == 204
    resp_ficha_after = admin_client.get(f"/api/v1/fichas-exames/{ficha_id}/")
    assert resp_ficha_after.data["status"] == "EM_ANDAMENTO"
