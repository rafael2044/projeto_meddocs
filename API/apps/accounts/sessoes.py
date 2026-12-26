from django.core.exceptions import ValidationError
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.tokens import RefreshToken
from apps.accounts.models import SessaoUsuario


def ativar_cargo(user, sessao):
    user._cargo_ativo = sessao.cargo_ativo
    user._sessao_ativa = sessao
    user.invalidate_permissions_cache()


def validar_sessao(user, token, bloquear=False):
    if not token:
        raise InvalidToken("Sessão inválida.")
    if token.get("tv") != user.token_version:
        raise InvalidToken("Sessão inválida ou expirada.")
    try:
        qs = SessaoUsuario.objects.select_related("cargo_ativo").prefetch_related("cargo_ativo__permissoes")
        if bloquear:
            qs = qs.select_for_update(of=("self",))
        sessao = qs.get(pk=token.get("sid"), usuario=user, revogada=False)
    except (SessaoUsuario.DoesNotExist, ValueError, ValidationError):
        raise InvalidToken("Entre novamente para iniciar uma sessão válida.")
    if token.get("sv") != sessao.versao or not user.possui_cargo(sessao.cargo_ativo_id):
        raise InvalidToken("Cargo da sessão alterado ou não vinculado ao usuário.")
    ativar_cargo(user, sessao)
    return sessao


def gerar_tokens(user, sessao):
    ativar_cargo(user, sessao)
    refresh = RefreshToken.for_user(user)
    refresh["sub"] = str(user.pk)
    refresh["nome"] = user.nome
    refresh["tv"] = user.token_version
    refresh["sid"] = str(sessao.pk)
    refresh["sv"] = sessao.versao
    refresh["role_id"] = sessao.cargo_ativo_id
    refresh["role_nome"] = sessao.cargo_ativo.nome if sessao.cargo_ativo else None
    return refresh


def dados_sessao(user):
    cargo = getattr(user, "_cargo_ativo", user.role)
    return {
        "token_type": "bearer",
        "requires_password_change": user.password_change_required,
        "permissions": [] if user.password_change_required else user.todas_permissoes,
        "user": {
            "id": user.pk, "nome": user.nome, "cpf": user.cpf, "email": user.email,
            "role_id": cargo.pk if cargo else None, "role_nome": cargo.nome if cargo else None,
            "role_principal_id": user.role_id,
            "roles": list(user.cargos_vinculados.values("id", "nome")),
        },
    }


def resposta_tokens(user, refresh):
    access = str(refresh.access_token)
    return {**dados_sessao(user), "access": access, "access_token": access, "refresh": str(refresh)}
