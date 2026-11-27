import pytest
from cryptography.fernet import Fernet
from rest_framework.test import APIClient

from apps.accounts.models import Permission, Role, Usuario
from apps.core.middleware import set_audit_context
from apps.core.models import Configuracao, LogAuditoria, TipoAcaoAuditoria


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def setup_roles_and_users(db):
    p_user_ler = Permission.objects.create(nome="usuario:ler", descricao="Ler usuários")
    p_user_criar = Permission.objects.create(nome="usuario:criar", descricao="Criar usuários")
    p_user_atualizar = Permission.objects.create(nome="usuario:atualizar", descricao="Atualizar usuários")
    p_user_senha = Permission.objects.create(nome="usuario:alterar_senha", descricao="Alterar senha")
    p_role_ler = Permission.objects.create(nome="role:ler", descricao="Ler roles")
    p_config_ler = Permission.objects.create(nome="configuracao:ler", descricao="Ler configurações")
    p_config_atualizar = Permission.objects.create(nome="configuracao:atualizar", descricao="Atualizar configurações")
    p_auditoria_ler = Permission.objects.create(nome="auditoria:ler", descricao="Ler auditoria")

    admin_role = Role.objects.create(nome="ADMINISTRADOR", descricao="Administrador")
    medico_role = Role.objects.create(nome="MEDICO", descricao="Médico")
    medico_role.permissoes.add(p_user_ler, p_user_senha)

    admin_user = Usuario.objects.create_user(
        cpf="11122233344",
        email="admin@meddocs.com",
        nome="Admin MedDocs",
        password="AdminPassword123",
        role=admin_role,
    )
    medico_user = Usuario.objects.create_user(
        cpf="55566677788",
        email="medico@meddocs.com",
        nome="Dr. João Silva",
        password="MedicoPassword123",
        role=medico_role,
    )
    return {
        "admin": admin_user,
        "medico": medico_user,
        "admin_role": admin_role,
        "medico_role": medico_role,
        "permissions": {
            "usuario:ler": p_user_ler,
            "usuario:criar": p_user_criar,
            "usuario:atualizar": p_user_atualizar,
            "role:ler": p_role_ler,
            "configuracao:ler": p_config_ler,
            "configuracao:atualizar": p_config_atualizar,
            "auditoria:ler": p_auditoria_ler,
        },
    }


@pytest.mark.django_db
def test_login_by_cpf_and_email_and_refresh(api_client, setup_roles_and_users):
    # Login via CPF com pontuação
    resp_cpf = api_client.post(
        "/api/v1/auth/token/",
        {"identificador": "555.666.777-88", "password": "MedicoPassword123"},
        format="json",
    )
    assert resp_cpf.status_code == 200
    assert "access" in resp_cpf.data
    assert "refresh" in resp_cpf.data
    assert resp_cpf.data["user"]["email"] == "medico@meddocs.com"
    assert "usuario:ler" in resp_cpf.data["permissions"]

    # Login via Email
    resp_email = api_client.post(
        "/api/v1/auth/token/",
        {"username": "MEDICO@meddocs.com", "password": "MedicoPassword123"},
        format="json",
    )
    assert resp_email.status_code == 200

    # Refresh token
    refresh_token = resp_email.data["refresh"]
    resp_refresh = api_client.post(
        "/api/v1/auth/token/refresh/",
        {"refresh": refresh_token},
        format="json",
    )
    assert resp_refresh.status_code == 200
    assert "access" in resp_refresh.data


@pytest.mark.django_db
def test_permissions_and_rbac(api_client, setup_roles_and_users):
    medico = setup_roles_and_users["medico"]
    admin = setup_roles_and_users["admin"]

    # Médico tem usuario:ler, mas NÃO tem role:ler
    api_client.force_authenticate(user=medico)
    resp_users = api_client.get("/api/v1/usuarios/")
    assert resp_users.status_code == 200
    assert resp_users.data["total"] == 2
    assert len(resp_users.data["dados"]) == 2

    resp_roles = api_client.get("/api/v1/roles/")
    assert resp_roles.status_code == 403

    # Concedendo permissão direta ao médico
    medico.permissoes_diretas.add(setup_roles_and_users["permissions"]["role:ler"])
    resp_roles_after = api_client.get("/api/v1/roles/")
    assert resp_roles_after.status_code == 200

    # Admin tem acesso irrestrito
    api_client.force_authenticate(user=admin)
    resp_admin_roles = api_client.get("/api/v1/roles/")
    assert resp_admin_roles.status_code == 200


@pytest.mark.django_db
def test_password_reset_and_first_access_flow(api_client, setup_roles_and_users):
    admin = setup_roles_and_users["admin"]
    medico = setup_roles_and_users["medico"]

    # Admin reseta a senha do médico
    api_client.force_authenticate(user=admin)
    resp_reset = api_client.post(
        f"/api/v1/usuarios/{medico.id}/resetar-senha/",
        {"senha": "TempPassword999"},
        format="json",
    )
    assert resp_reset.status_code == 204

    medico.refresh_from_db()
    assert medico.password_change_required is True

    # Médico faz login com a senha temporária
    api_client.force_authenticate(user=None)
    resp_login = api_client.post(
        "/api/v1/auth/token/",
        {"identificador": medico.cpf, "password": "TempPassword999"},
        format="json",
    )
    assert resp_login.status_code == 200
    assert resp_login.data["requires_password_change"] is True
    assert resp_login.data["permissions"] == []

    access_token = resp_login.data["access"]
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

    # Enquanto password_change_required=True, não pode acessar rotas normais
    resp_blocked = api_client.get("/api/v1/usuarios/")
    assert resp_blocked.status_code == 403

    # Mas pode acessar /api/v1/auth/definir-senha
    resp_define = api_client.post(
        "/api/v1/auth/definir-senha",
        {"senha": "NovaSenhaDefinitiva123"},
        format="json",
    )
    assert resp_define.status_code == 200

    # O token antigo é invalidado porque token_version subiu
    resp_old_token = api_client.get("/api/v1/auth/session")
    assert resp_old_token.status_code == 401


@pytest.mark.django_db
def test_configuracao_clinica_and_notificacoes(api_client, setup_roles_and_users, settings):
    settings.ENCRYPTION_KEY = Fernet.generate_key().decode()
    admin = setup_roles_and_users["admin"]
    api_client.force_authenticate(user=admin)

    # Regras de funcionamento
    resp_regras = api_client.put(
        "/api/v1/configuracoes/clinica/regras-funcionamento",
        {
            "HORA_ABERTURA": 7,
            "HORA_FECHAMENTO": 19,
            "PRESCRICAO_VALIDADE_HORAS": 24,
            "PRESCRICAO_HORA_EXPIRACAO": 7,
            "FINANCEIRO_TIMEZONE": "America/Sao_Paulo",
            "RECORRENCIAS_AUTOMATICAS_ATIVAS": True,
            "RECORRENCIAS_AUTOMATICAS_HORA": 4,
            "DOCUMENT_UPLOAD_MAX_MB": 20,
        },
        format="json",
    )
    assert resp_regras.status_code == 200
    assert resp_regras.data["HORA_ABERTURA"] == 7

    # Dados da clínica
    resp_clinica = api_client.put(
        "/api/v1/configuracoes/clinica/dados",
        {
            "razao_social": "Hospital São Lucas LTDA",
            "nome_fantasia": "Hospital São Lucas",
            "cnpj": "12.345.678/0001-99",
            "tipo_estabelecimento": "Hospital",
            "tipo_gestao": "Privado",
            "uf": "sp",
        },
        format="json",
    )
    assert resp_clinica.status_code == 200
    assert resp_clinica.data["cnpj"] == "12345678000199"
    assert resp_clinica.data["uf"] == "SP"

    # Notificações com credencial criptografada
    resp_notif = api_client.put(
        "/api/v1/configuracoes/notificacoes/email",
        {
            "valores": {
                "email_enabled": "true",
                "email_host": "smtp.meddocs.com",
                "email_port": "587",
            },
            "credencial": "segredo-smtp-123",
        },
        format="json",
    )
    assert resp_notif.status_code == 200
    assert resp_notif.data["credencial_configurada"] is True
    assert resp_notif.data["valores"]["email_host"] == "smtp.meddocs.com"

    # A chave secreta nunca aparece na listagem geral de configurações
    resp_list = api_client.get("/api/v1/configuracoes/")
    chaves_listadas = {c["chave"] for c in resp_list.data}
    assert "email_password_encrypted" not in chaves_listadas
