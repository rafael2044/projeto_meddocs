from rest_framework.permissions import BasePermission


class HasMedDocsPermission(BasePermission):
    """
    Verifica se o usuário autenticado possui a permissão exigida pela View/Action,
    ou se possui o cargo ADMINISTRADOR / is_superuser.
    Também bloqueia acesso a endpoints comuns enquanto password_change_required=True.
    """

    required_permission: str | None = None
    allow_password_change_pending: bool = False

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not getattr(user, "ativo", False):
            return False

        allow_pending = self.allow_password_change_pending or getattr(
            view, "allow_password_change_pending", False
        )
        if getattr(user, "password_change_required", False) and not allow_pending:
            self.message = "Troca de senha obrigatória antes de acessar este recurso."
            return False

        perm = self.required_permission or getattr(view, "required_permission", None)
        if not perm:
            return True

        if user.has_meddocs_permission(perm):
            return True

        self.message = f"Permissão insuficiente. Requer: {perm}"
        return False


def require_permission(permission_name: str, *, allow_pending_password: bool = False):
    """
    Helper equivalente ao Depends(PermissionChecker("permissao:acao")) do FastAPI.
    Retorna uma subclasse de HasMedDocsPermission pronta para permission_classes.
    """

    class _DynamicMedDocsPermission(HasMedDocsPermission):
        required_permission = permission_name
        allow_password_change_pending = allow_pending_password

    _DynamicMedDocsPermission.__name__ = f"RequirePermission_{permission_name.replace(':', '_')}"
    return _DynamicMedDocsPermission


def require_any_permission(*permission_names: str, allow_pending_password: bool = False):
    """
    Permite acesso quando o usuário possui ao menos uma das permissões informadas
    (ou é ADMINISTRADOR / superuser).
    """

    class _AnyMedDocsPermission(HasMedDocsPermission):
        required_permissions = permission_names
        allow_password_change_pending = allow_pending_password

        def has_permission(self, request, view):
            user = request.user
            if not user or not user.is_authenticated or not getattr(user, "ativo", False):
                return False

            allow_pending = self.allow_password_change_pending or getattr(
                view, "allow_password_change_pending", False
            )
            if getattr(user, "password_change_required", False) and not allow_pending:
                self.message = "Troca de senha obrigatória antes de acessar este recurso."
                return False

            for perm in self.required_permissions:
                if user.has_meddocs_permission(perm):
                    return True

            self.message = f"Permissão insuficiente. Requer uma de: {', '.join(self.required_permissions)}"
            return False

    _AnyMedDocsPermission.__name__ = "RequireAnyPermission"
    return _AnyMedDocsPermission
