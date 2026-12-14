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
    medico.invalidate_permissions_cache()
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


@pytest.mark.django_db
def test_privilege_escalation_protections(api_client, setup_roles_and_users):
    admin = setup_roles_and_users["admin"]
    medico = setup_roles_and_users["medico"]
    admin_role = setup_roles_and_users["admin_role"]
    medico_role = setup_roles_and_users["medico_role"]
    perms = setup_roles_and_users["permissions"]

    p_role_atualizar, _ = Permission.objects.get_or_create(
        nome="role:atualizar", defaults={"descricao": "Atualizar cargos"}
    )
    p_role_gerenciar_perms, _ = Permission.objects.get_or_create(
        nome="role:gerenciar_permissoes", defaults={"descricao": "Gerenciar permissões de cargos"}
    )
    p_role_excluir, _ = Permission.objects.get_or_create(
        nome="role:excluir", defaults={"descricao": "Excluir cargos"}
    )
    p_user_gerenciar_perms, _ = Permission.objects.get_or_create(
        nome="usuario:gerenciar_permissoes", defaults={"descricao": "Gerenciar permissões de usuários"}
    )
    p_user_excluir, _ = Permission.objects.get_or_create(
        nome="usuario:excluir", defaults={"descricao": "Excluir usuários"}
    )

    recep_role = Role.objects.create(nome="RECEPCIONISTA", descricao="Recepção")
    gerente_role = Role.objects.create(nome="GERENTE", descricao="Gerente")
    gerente_role.permissoes.add(
        perms["usuario:ler"],
        perms["usuario:criar"],
        perms["usuario:atualizar"],
        p_user_excluir,
        perms["role:ler"],
        p_role_atualizar,
        p_role_gerenciar_perms,
        p_role_excluir,
        p_user_gerenciar_perms,
    )
    gerente = Usuario.objects.create_user(
        cpf="99988877766",
        email="gerente@meddocs.com",
        nome="Gerente Unidade",
        password="GerentePassword123",
        role=gerente_role,
    )

    api_client.force_authenticate(user=gerente)

    # 1. Não-admin não pode criar usuário com cargo ADMINISTRADOR
    resp_create_admin = api_client.post(
        "/api/v1/usuarios/",
        {
            "nome": "Fake Admin",
            "cpf": "12312312399",
            "email": "fakeadmin@meddocs.com",
            "role_id": admin_role.id,
            "password": "Password123",
        },
        format="json",
    )
    assert resp_create_admin.status_code == 403

    # 2. Não-admin não pode promover a si mesmo nem outro usuário para ADMINISTRADOR
    resp_self_role = api_client.patch(
        f"/api/v1/usuarios/{gerente.id}/",
        {"role_id": admin_role.id},
        format="json",
    )
    assert resp_self_role.status_code == 403

    resp_other_admin_role = api_client.patch(
        f"/api/v1/usuarios/{medico.id}/",
        {"role_id": admin_role.id},
        format="json",
    )
    assert resp_other_admin_role.status_code == 403

    # 3. Não-admin não pode alterar conta de administrador nem excluí-la
    assert api_client.patch(f"/api/v1/usuarios/{admin.id}/", {"nome": "Hack"}, format="json").status_code == 403
    assert api_client.delete(f"/api/v1/usuarios/{admin.id}/").status_code == 403

    # 4. Não-admin não pode alterar CPF/e-mail nem desativar/excluir a si mesmo
    assert api_client.patch(f"/api/v1/usuarios/{medico.id}/", {"email": "novo@meddocs.com"}, format="json").status_code == 403
    assert api_client.patch(f"/api/v1/usuarios/{gerente.id}/", {"ativo": False}, format="json").status_code == 400
    assert api_client.delete(f"/api/v1/usuarios/{gerente.id}/").status_code == 400

    # 5. PATCH genérico não altera senha (campo ignorado) e trocar cargo sobe token_version
    tv_antes = medico.token_version
    resp_ok_edit = api_client.patch(
        f"/api/v1/usuarios/{medico.id}/",
        {"role_id": recep_role.id, "password": "HackPassword999"},
        format="json",
    )
    assert resp_ok_edit.status_code == 200
    medico.refresh_from_db()
    assert medico.role_id == recep_role.id
    assert medico.check_password("MedicoPassword123")
    assert medico.token_version == tv_antes + 1

    # 6. Cargo ADMINISTRADOR não pode ser renomeado, excluído ou clonado por nome
    assert api_client.patch(f"/api/v1/roles/{admin_role.id}/", {"nome": "ADMIN2"}, format="json").status_code == 403
    assert api_client.patch(f"/api/v1/roles/{recep_role.id}/", {"nome": "administrador"}, format="json").status_code == 403
    assert api_client.delete(f"/api/v1/roles/{admin_role.id}/").status_code == 403

    # 7. Não-admin não pode conceder permissões que não possui (em cargo ou usuário) nem alterar as próprias
    assert (
        api_client.put(
            f"/api/v1/roles/{recep_role.id}/permissoes/",
            {"permissoes_ids": [perms["configuracao:atualizar"].id]},
            format="json",
        ).status_code
        == 403
    )
    assert (
        api_client.put(
            f"/api/v1/usuarios/{gerente.id}/permissoes/",
            {"permissoes_ids": [perms["usuario:ler"].id]},
            format="json",
        ).status_code
        == 403
    )
    assert (
        api_client.put(
            f"/api/v1/usuarios/{medico.id}/permissoes/",
            {"permissoes_ids": [perms["auditoria:ler"].id]},
            format="json",
        ).status_code
        == 403
    )

    # Mas pode conceder a outro usuário uma permissão que o próprio gerente já possui
    assert (
        api_client.put(
            f"/api/v1/usuarios/{medico.id}/permissoes/",
            {"permissoes_ids": [perms["usuario:ler"].id]},
            format="json",
        ).status_code
        == 200
    )

    # Admin consegue conceder qualquer permissão e restaurar o cargo normalmente
    api_client.force_authenticate(user=admin)
    assert (
        api_client.put(
            f"/api/v1/usuarios/{medico.id}/permissoes/",
            {"permissoes_ids": [perms["auditoria:ler"].id]},
            format="json",
        ).status_code
        == 200
    )
    assert (
        api_client.patch(
            f"/api/v1/usuarios/{medico.id}/",
            {"role_id": medico_role.id},
            format="json",
        ).status_code
        == 200
    )


@pytest.mark.django_db
def test_permission_ativo_kill_switch_and_readonly_catalog(api_client, setup_roles_and_users):
    admin = setup_roles_and_users["admin"]
    medico = setup_roles_and_users["medico"]
    p_user_ler = setup_roles_and_users["permissions"]["usuario:ler"]

    api_client.force_authenticate(user=admin)

    # POST e DELETE não são permitidos em /api/v1/permissoes/
    assert (
        api_client.post(
            "/api/v1/permissoes/",
            {"nome": "fake:perm", "descricao": "Teste"},
            format="json",
        ).status_code
        == 405
    )
    assert api_client.delete(f"/api/v1/permissoes/{p_user_ler.id}/").status_code == 405

    # PATCH altera apenas ativo (nome e descricao são somente leitura)
    resp_disable = api_client.patch(
        f"/api/v1/permissoes/{p_user_ler.id}/",
        {"ativo": False, "nome": "alterado:hack", "descricao": "Desc alterada"},
        format="json",
    )
    assert resp_disable.status_code == 200
    assert resp_disable.data["ativo"] is False
    assert resp_disable.data["nome"] == "usuario:ler"
    assert resp_disable.data["descricao"] == "Ler usuários"

    # Médico perde imediatamente o acesso à rota, mas admin continua acessando
    medico.invalidate_permissions_cache()
    api_client.force_authenticate(user=medico)
    assert api_client.get("/api/v1/usuarios/").status_code == 403

    api_client.force_authenticate(user=admin)
    assert api_client.get("/api/v1/usuarios/").status_code == 200

    # Reativar restaura o acesso do médico sem precisar re-vincular ao cargo
    resp_enable = api_client.patch(
        f"/api/v1/permissoes/{p_user_ler.id}/",
        {"ativo": True},
        format="json",
    )
    assert resp_enable.status_code == 200
    assert resp_enable.data["ativo"] is True

    medico.invalidate_permissions_cache()
    api_client.force_authenticate(user=medico)
    assert api_client.get("/api/v1/usuarios/").status_code == 200


@pytest.mark.django_db
def test_user_permission_deny_overrides_role_and_cache(api_client, setup_roles_and_users, django_assert_num_queries):
    admin = setup_roles_and_users["admin"]
    medico = setup_roles_and_users["medico"]
    p_user_ler = setup_roles_and_users["permissions"]["usuario:ler"]
    p_role_ler = setup_roles_and_users["permissions"]["role:ler"]

    # Admin revoga usuario:ler (herdada do cargo MEDICO) e concede role:ler (direta)
    api_client.force_authenticate(user=admin)
    resp_put = api_client.put(
        f"/api/v1/usuarios/{medico.id}/permissoes/",
        {"permissoes_ids": [p_role_ler.id], "permissoes_negadas_ids": [p_user_ler.id]},
        format="json",
    )
    assert resp_put.status_code == 200

    # Verifica resposta do usuário com permissoes_diretas e permissoes_negadas
    resp_detail = api_client.get(f"/api/v1/usuarios/{medico.id}/")
    assert resp_detail.status_code == 200
    assert [p["nome"] for p in resp_detail.data["permissoes_diretas"]] == ["role:ler"]
    assert [p["nome"] for p in resp_detail.data["permissoes_negadas"]] == ["usuario:ler"]
    assert "role:ler" in resp_detail.data["todas_permissoes"]
    assert "usuario:ler" not in resp_detail.data["todas_permissoes"]

    # Médico perde usuario:ler mas ganha role:ler
    medico.invalidate_permissions_cache()
    api_client.force_authenticate(user=medico)
    assert api_client.get("/api/v1/usuarios/").status_code == 403
    assert api_client.get("/api/v1/roles/").status_code == 200

    # Cache por instância: após popular todas_permissoes, múltiplas checagens fazem 0 queries
    _ = medico.todas_permissoes
    with django_assert_num_queries(0):
        assert medico.has_meddocs_permission("role:ler") is True
        assert medico.has_meddocs_permission("usuario:ler") is False
        assert medico.has_meddocs_permission("auditoria:ler") is False

    # Removendo o DENY restaura a permissão herdada do cargo
    api_client.force_authenticate(user=admin)
    resp_clear = api_client.put(
        f"/api/v1/usuarios/{medico.id}/permissoes/",
        {"permissoes_ids": [], "permissoes_negadas_ids": []},
        format="json",
    )
    assert resp_clear.status_code == 200
    medico.invalidate_permissions_cache()
    api_client.force_authenticate(user=medico)
    assert api_client.get("/api/v1/usuarios/").status_code == 200


@pytest.mark.django_db
def test_usuarios_ordering_by_cargo_and_nome(api_client, setup_roles_and_users):
    admin = setup_roles_and_users["admin"]
    api_client.force_authenticate(user=admin)

    resp_asc = api_client.get("/api/v1/usuarios/?ordering=role__nome")
    assert resp_asc.status_code == 200
    cargos_asc = [u["role"]["nome"] for u in resp_asc.data["dados"]]
    assert cargos_asc == ["ADMINISTRADOR", "MEDICO"]

    resp_desc = api_client.get("/api/v1/usuarios/?ordering=-role__nome")
    assert resp_desc.status_code == 200
    cargos_desc = [u["role"]["nome"] for u in resp_desc.data["dados"]]
    assert cargos_desc == ["MEDICO", "ADMINISTRADOR"]

    resp_nome_desc = api_client.get("/api/v1/usuarios/?ordering=-nome")
    assert resp_nome_desc.status_code == 200
    nomes_desc = [u["nome"] for u in resp_nome_desc.data["dados"]]
    assert nomes_desc == sorted(nomes_desc, reverse=True)
