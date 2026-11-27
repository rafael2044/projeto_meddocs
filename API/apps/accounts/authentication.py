from drf_spectacular.extensions import OpenApiAuthenticationExtension
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed, InvalidToken
from apps.core.middleware import get_client_ip, set_audit_context


class MedDocsJWTAuthentication(JWTAuthentication):
    """
    Extensão do SimpleJWT que:
    1. Garante que o usuário está ativo e possui um cargo atribuído.
    2. Valida o token_version (claim 'tv') para invalidação imediata ao trocar/resetar senha.
    3. Atualiza o contexto de auditoria (usuário + IP) após autenticar via header Authorization.
    """

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            user, validated_token = result
            set_audit_context(usuario_id=user.id, ip_address=get_client_ip(request))
        return result

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if not user.ativo or (not user.role_id and not user.is_superuser):
            raise AuthenticationFailed("Usuário não encontrado, inativo ou sem cargo atribuído.", code="user_inactive")

        token_tv = validated_token.get("tv")
        if token_tv is not None and token_tv != user.token_version:
            raise InvalidToken("Sessão inválida ou expirada.")

        return user


class MedDocsJWTAuthenticationScheme(OpenApiAuthenticationExtension):
    target_class = "apps.accounts.authentication.MedDocsJWTAuthentication"
    name = "jwtAuth"

    def get_security_definition(self, auto_schema):
        return {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
        }
