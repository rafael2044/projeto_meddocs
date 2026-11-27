from django.contrib.auth.backends import BaseBackend
from apps.accounts.models import Usuario
from apps.core.utils import normalize_cpf, normalize_email


class CpfOrEmailBackend(BaseBackend):
    """
    Autentica um usuário pelo identificador informado (CPF com/sem máscara ou E-mail).
    Respeita o limite de 72 bytes para senhas compatíveis com bcrypt.
    """

    def authenticate(self, request, username=None, password=None, identificador=None, **kwargs):
        raw_identifier = (identificador or username or "").strip()
        if not raw_identifier or not password or len(password.encode()) > 72:
            return None

        try:
            if "@" in raw_identifier:
                user = Usuario.objects.select_related("role").get(email=normalize_email(raw_identifier))
            else:
                user = Usuario.objects.select_related("role").get(cpf=normalize_cpf(raw_identifier))
        except (Usuario.DoesNotExist, ValueError):
            return None

        if not user.ativo:
            return None

        if user.check_password(password):
            return user
        return None

    def get_user(self, user_id):
        try:
            return Usuario.objects.select_related("role").get(pk=user_id, ativo=True)
        except Usuario.DoesNotExist:
            return None
