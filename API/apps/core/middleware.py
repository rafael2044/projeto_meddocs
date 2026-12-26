from contextvars import ContextVar
from typing import Optional

_audit_user_id: ContextVar[Optional[int]] = ContextVar("audit_user_id", default=None)
_audit_role: ContextVar[tuple] = ContextVar("audit_role", default=(None, None))
_audit_ip_address: ContextVar[Optional[str]] = ContextVar("audit_ip_address", default=None)


def set_audit_context(usuario_id: Optional[int], ip_address: Optional[str] = None, cargo_id=None, cargo_nome=None):
    _audit_role.set((cargo_id, cargo_nome))
    _audit_user_id.set(usuario_id)
    _audit_ip_address.set(ip_address)


def clear_audit_context():
    _audit_role.set((None, None))
    _audit_user_id.set(None)
    _audit_ip_address.set(None)


def get_audit_context() -> tuple[Optional[int], Optional[str]]:
    return _audit_user_id.get(), _audit_ip_address.get()


def get_audit_role():
    return _audit_role.get()


def get_client_ip(request) -> Optional[str]:
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


class SecurityHeadersAndAuditContextMiddleware:
    """
    1. Aplica os mesmos cabeçalhos de segurança HTTP que existiam no FastAPI.
    2. Gerencia o ciclo de vida do contexto de auditoria (usuário e IP da requisição).
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        ip_address = get_client_ip(request)
        user = getattr(request, "user", None)
        user_id = user.id if user and getattr(user, "is_authenticated", False) else None
        set_audit_context(usuario_id=user_id, ip_address=ip_address)

        try:
            response = self.get_response(request)
        finally:
            clear_audit_context()

        response["X-Content-Type-Options"] = "nosniff"
        response["X-Frame-Options"] = "DENY"
        response["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response["X-XSS-Protection"] = "1; mode=block"

        csp = "default-src 'self'; frame-ancestors 'none';"
        if request.path.startswith(("/docs", "/redoc")):
            csp += (
                " script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net;"
                " style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net;"
                " img-src 'self' data: https://cdn.jsdelivr.net;"
            )
        response["Content-Security-Policy"] = csp
        response["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response
