from drf_spectacular.extensions import OpenApiAuthenticationExtension
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed, InvalidToken
from rest_framework_simplejwt.settings import api_settings
from apps.accounts.sessoes import validar_sessao
from apps.core.middleware import get_client_ip, set_audit_context


class MedDocsJWTAuthentication(JWTAuthentication):
    """
    Extensão do SimpleJWT que:
    1. Carrega o usuário com prefetch de cargo e permissões (evita queries repetidas na requisição).
    2. Garante que o usuário está ativo e possui um cargo atribuído.
    3. Valida o token_version (claim 'tv') para invalidação imediata ao trocar/resetar senha.
    4. Atualiza o contexto de auditoria (usuário + IP) após autenticar via header Authorization.
    """

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            user, validated_token = result
            set_audit_context(usuario_id=user.id, ip_address=get_client_ip(request), cargo_id=user._cargo_ativo.pk if user._cargo_ativo else None, cargo_nome=user._cargo_ativo.nome if user._cargo_ativo else None)
        return result

    def get_user(self, validated_token):
        try:
            user_id = validated_token[api_settings.USER_ID_CLAIM]
        except KeyError:
            raise InvalidToken("Token não contém identificador de usuário válido.")

        try:
            user = (
                self.user_model.objects.select_related("role")
                .prefetch_related("role__permissoes", "vinculos_permissoes__permission")
                .get(**{api_settings.USER_ID_FIELD: user_id})
            )
        except self.user_model.DoesNotExist:
            raise AuthenticationFailed("Usuário não encontrado.", code="user_not_found")

        if not user.ativo or (not user.role_id and not user.is_superuser):
            raise AuthenticationFailed("Usuário não encontrado, inativo ou sem cargo atribuído.", code="user_inactive")

        token_tv = validated_token.get("tv")
        if token_tv is not None and token_tv != user.token_version:
            raise InvalidToken("Sessão inválida ou expirada.")

        validar_sessao(user, validated_token)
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
