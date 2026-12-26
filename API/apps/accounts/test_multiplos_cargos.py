from datetime import timedelta

import pytest
from django.conf import settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Permission, Role, SessaoUsuario, UserPermission, Usuario
from apps.core.models import LogAuditoria


@pytest.fixture
def contexto(db):
    from django.core.cache import cache
    cache.clear()
    a = Role.objects.create(nome="RECEPCAO_TESTE")
    b = Role.objects.create(nome="GESTAO_TESTE")
    admin = Role.objects.create(nome="ADMINISTRADOR")
    for nome, cargo in [("usuario:ler", a), ("usuario:atualizar", a), ("usuario:criar", a), ("role:ler", b)]:
        perm, _ = Permission.objects.get_or_create(nome=nome)
        cargo.permissoes.add(perm)
    usuario = Usuario.objects.create_user(nome="Usuário teste", cpf="11122233344", email="teste@example.com", password="Password123", role=a)
    usuario.roles.set([a, b])
    administrador = Usuario.objects.create_user(nome="Administrador", cpf="55566677788", email="admin@example.com", password="Password123", role=admin)
    yield usuario, administrador, a, b, admin
    cache.clear()


def login(usuario):
    client = APIClient()
    response = client.post("/api/v1/auth/token/", {"identificador": usuario.cpf, "password": "Password123"}, format="json")
    assert response.status_code == 200, response.data
    client.credentials(HTTP_AUTHORIZATION="Bearer " + response.data["access_token"])
    return client, response


def trocar(client, cargo):
    response = client.post("/api/v1/auth/trocar-cargo/", {"role_id": cargo.pk}, format="json")
    assert response.status_code == 200, response.data
    client.credentials(HTTP_AUTHORIZATION="Bearer " + response.data["access_token"])
    return response


def test_troca_isola_permissoes_invalida_tokens_antigos_e_preserva_principal(contexto):
    usuario, _, a, b, _ = contexto
    UserPermission.objects.create(usuario=usuario, permission=Permission.objects.get(nome="role:ler"))
    client, inicio = login(usuario)
    assert inicio.data["user"]["role_id"] == a.pk
    assert {cargo["id"] for cargo in inicio.data["user"]["roles"]} == {a.pk, b.pk}
    assert "role:ler" not in inicio.data["permissions"]
    assert client.get("/api/v1/usuarios/").status_code == 200
    assert client.get("/api/v1/roles/").status_code == 403
    resultado = trocar(client, b)
    assert resultado.data["permissions"] == ["role:ler"]
    assert resultado.data["user"]["role_id"] == b.pk
    assert resultado.data["user"]["role_principal_id"] == a.pk
    assert client.get("/api/v1/roles/").status_code == 200
    assert client.get("/api/v1/usuarios/").status_code == 403
    usuario.refresh_from_db()
    assert usuario.role_id == a.pk
    velho = APIClient()
    velho.credentials(HTTP_AUTHORIZATION="Bearer " + inicio.data["access_token"])
    assert velho.get("/api/v1/auth/session/").status_code == 401
    assert velho.post("/api/v1/auth/token/refresh/", {"refresh": inicio.data["refresh"]}, format="json").status_code == 401
    log = LogAuditoria.objects.get(entidade="sessao_cargo")
    assert log.usuario_id == usuario.pk and log.cargo_id == b.pk
    assert log.dados_antes["cargo_id"] == a.pk


def test_refresh_cookie_preserva_cargo_ativo_e_logout_revoga_acesso(contexto):
    usuario, _, _, b, _ = contexto
    client, _ = login(usuario)
    troca = trocar(client, b)
    refresh = client.post("/api/v1/auth/token/refresh/", {}, format="json")
    assert refresh.status_code == 200, refresh.data
    assert refresh.data["user"]["role_id"] == b.pk
    assert refresh.data["permissions"] == ["role:ler"]
    cookie = refresh.cookies[settings.REFRESH_COOKIE_NAME]
    assert cookie["httponly"] and cookie["path"] == "/api/v1/auth/"
    client.credentials(HTTP_AUTHORIZATION="Bearer " + refresh.data["access_token"])
    assert client.get("/api/v1/auth/session/").data["user"]["role_id"] == b.pk
    assert client.post("/api/v1/auth/token/blacklist/", {}).status_code == 200
    assert client.get("/api/v1/auth/session/").status_code == 401


def test_sessoes_em_dispositivos_distintos_nao_interferem(contexto):
    usuario, _, a, b, _ = contexto
    primeiro, _ = login(usuario)
    segundo, _ = login(usuario)
    trocar(primeiro, b)
    assert primeiro.get("/api/v1/auth/session/").data["user"]["role_id"] == b.pk
    assert segundo.get("/api/v1/auth/session/").data["user"]["role_id"] == a.pk
    assert segundo.post("/api/v1/auth/token/refresh/", {}).data["user"]["role_id"] == a.pk
    assert SessaoUsuario.objects.filter(usuario=usuario).count() == 2


def test_cargo_sem_vinculo_campo_invalido_e_troca_de_senha_pendente(contexto):
    usuario, _, _, _, admin = contexto
    client, inicio = login(usuario)
    assert client.post("/api/v1/auth/trocar-cargo/", {"role_id": admin.pk}, format="json").status_code == 403
    assert client.post("/api/v1/auth/trocar-cargo/", {"role_id": "abc"}, format="json").status_code == 400
    assert client.post("/api/v1/auth/trocar-cargo/", {}, format="json").status_code == 400
    usuario.password_change_required = True
    usuario.save(update_fields=["password_change_required"])
    assert client.post("/api/v1/auth/trocar-cargo/", {"role_id": usuario.role_id}, format="json").status_code == 403


def test_remover_vinculo_e_alterar_versao_revogam_tokens(contexto):
    usuario, _, _, b, _ = contexto
    client, _ = login(usuario)
    trocar(client, b)
    usuario.roles.remove(b)
    assert client.get("/api/v1/auth/session/").status_code == 401
    assert client.post("/api/v1/auth/token/refresh/", {}).status_code == 401
    outro, _ = login(usuario)
    usuario.token_version += 1
    usuario.save(update_fields=["token_version"])
    assert outro.post("/api/v1/auth/token/refresh/", {}).status_code == 401


def test_superusuario_nao_mantem_privilegios_ao_selecionar_cargo_comum(contexto):
    usuario, _, _, b, admin = contexto
    usuario.is_superuser = True
    usuario.roles.add(admin)
    usuario.save(update_fields=["is_superuser"])
    client, _ = login(usuario)
    assert client.get("/api/v1/roles/").status_code == 403
    trocar(client, admin)
    assert client.get("/api/v1/roles/").status_code == 200
    trocar(client, b)
    assert client.get("/api/v1/usuarios/").status_code == 403


def test_negacao_direta_continua_restringindo_o_cargo_ativo(contexto):
    usuario, _, _, _, _ = contexto
    UserPermission.objects.create(usuario=usuario, permission=Permission.objects.get(nome="usuario:ler"), efeito="DENY")
    client, resposta = login(usuario)
    assert "usuario:ler" not in resposta.data["permissions"]
    assert client.get("/api/v1/usuarios/").status_code == 403


def test_cadastro_multiplos_cargos_e_alteracao_dos_vinculos(contexto):
    usuario, administrador, a, b, _ = contexto
    client, _ = login(administrador)
    payload = {"nome": "Novo usuário", "cpf": "99988877766", "email": "novo@example.com", "password": "Password123", "role_id": a.pk, "roles_ids": [a.pk, b.pk]}
    response = client.post("/api/v1/usuarios/", payload, format="json")
    assert response.status_code == 201, response.data
    assert {r["id"] for r in response.data["roles"]} == {a.pk, b.pk}
    invalido = client.post("/api/v1/usuarios/", {**payload, "cpf": "11133355577", "email": "invalido@example.com", "roles_ids": [b.pk]}, format="json")
    assert invalido.status_code == 400 and "role_id" in invalido.data
    sessao, _ = login(usuario)
    atualizado = client.patch(f"/api/v1/usuarios/{usuario.pk}/", {"role_id": b.pk, "roles_ids": [b.pk]}, format="json")
    assert atualizado.status_code == 200, atualizado.data
    assert atualizado.data["role_id"] == b.pk
    assert sessao.get("/api/v1/auth/session/").status_code == 401


def test_nao_admin_nao_pode_acrescentar_cargo_administrativo_nem_alterar_proprios_cargos(contexto):
    usuario, administrador, a, b, admin = contexto
    client, _ = login(usuario)
    assert client.patch(f"/api/v1/usuarios/{usuario.pk}/", {"roles_ids": [a.pk]}, format="json").status_code == 403
    assert client.put(f"/api/v1/usuarios/{usuario.pk}/", {"roles_ids": [a.pk]}, format="json").status_code == 403
    outro = Usuario.objects.create_user(nome="Outro", cpf="44455566677", email="outro@example.com", password="Password123", role=a)
    assert client.patch(f"/api/v1/usuarios/{outro.pk}/", {"roles_ids": [a.pk, b.pk]}, format="json").status_code == 403
    assert client.patch(f"/api/v1/usuarios/{outro.pk}/", {"roles_ids": [a.pk, admin.pk]}, format="json").status_code == 403
    # Cargo administrativo adicional também protege a conta de alterações por não administradores.
    outro.roles.add(admin)
    assert client.patch(f"/api/v1/usuarios/{outro.pk}/", {"nome": "Alterado"}, format="json").status_code == 403


def test_cadastro_profissional_respeita_permissao_de_usuario_e_cargos(contexto):
    from apps.accounts.models import Conselho

    usuario, _, a, b, admin = contexto
    perm, _ = Permission.objects.get_or_create(nome="profissional:criar")
    a.permissoes.add(perm)
    conselho = Conselho.objects.create(nome="Conselho de teste", sigla="CRM")
    payload = {"nome": "Profissional Teste", "cpf": "33344455566", "email": "prof@example.com", "registro_conselho": "123", "conselho_id": conselho.pk, "tipo_de_profissional": "MEDICO", "nivel_profissional": "SUPERIOR", "usuario": {"role_id": admin.pk, "password": "Password123"}}
    client, _ = login(usuario)
    assert client.post("/api/v1/profissionais/", payload, format="json").status_code == 403
    payload["usuario"]["role_id"] = b.pk
    assert client.post("/api/v1/profissionais/", payload, format="json").status_code == 403
    assert not Usuario.objects.filter(cpf=payload["cpf"]).exists()
    payload["usuario"]["role_id"] = a.pk
    resposta = client.post("/api/v1/profissionais/", payload, format="json")
    assert resposta.status_code == 201, resposta.data
    criado = Usuario.objects.get(cpf=payload["cpf"])
    assert criado.roles.filter(pk=a.pk).exists() and criado.role_id == a.pk
    a.permissoes.remove(Permission.objects.get(nome="usuario:criar"))
    payload.update(cpf="66677788899", email="outroprof@example.com")
    assert client.post("/api/v1/profissionais/", payload, format="json").status_code == 403


def test_itens_balanco_usam_cargo_ativo_sem_bypass_de_superusuario(contexto):
    from apps.internacao.models import ItemBalancoHidrico

    usuario, _, a, b, _ = contexto
    usuario.is_superuser = True
    usuario.save(update_fields=["is_superuser"])
    perm, _ = Permission.objects.get_or_create(nome="balanco_hidrico:ler")
    a.permissoes.add(perm)
    ativo = ItemBalancoHidrico.objects.create(descricao="Entrada teste", tipo="GANHO")
    ItemBalancoHidrico.objects.create(descricao="Inativo", tipo="GANHO", status=False)
    client, _ = login(usuario)
    resposta = client.get("/api/v1/itens-balanco/")
    assert resposta.status_code == 200, resposta.data
    assert [item["id"] for item in resposta.data] == [ativo.pk]
    assert client.get("/api/v1/itens-balanco/", {"ativo": "false"}).status_code == 403
    trocar(client, b)
    assert client.get("/api/v1/itens-balanco/").status_code == 403
