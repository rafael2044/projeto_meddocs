from decimal import Decimal
import pytest
from rest_framework.test import APIClient

from apps.accounts.models import Conselho, Especialidade, Profissional, Role, Usuario
from apps.assistencial.models import CID, Exame, Guiche, Paciente, Pacote, Procedimento, TipoExame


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

    # 5. Abre atendimento consumindo sessão do pacote e vinculando senha e agendamento
    resp_at = admin_client.post(
        "/api/v1/atendimentos/",
        {
            "agendamento_id": agendamento_id,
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
