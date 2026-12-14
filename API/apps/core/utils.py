import re
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email as django_validate_email
from rest_framework.exceptions import APIException


class ServiceUnavailableError(APIException):
    status_code = 503
    default_detail = "Chave de criptografia não configurada corretamente no servidor."
    default_code = "service_unavailable"


def get_cipher() -> Fernet:
    key = getattr(settings, "ENCRYPTION_KEY", "") or ""
    try:
        return Fernet(key.encode())
    except (ValueError, TypeError) as exc:
        raise ServiceUnavailableError(
            "Chave de criptografia (ENCRYPTION_KEY) não configurada corretamente no servidor."
        ) from exc


def encrypt_secret(plaintext: str) -> str:
    if not plaintext:
        return ""
    return get_cipher().encrypt(plaintext.encode()).decode()


def decrypt_secret(encrypted: str) -> str:
    if not encrypted:
        return ""
    try:
        return get_cipher().decrypt(encrypted.encode()).decode()
    except (InvalidToken, UnicodeError) as exc:
        raise ServiceUnavailableError(
            "Não foi possível descriptografar a credencial armazenada. Verifique ENCRYPTION_KEY."
        ) from exc


def normalize_cpf(value: str) -> str:
    if not isinstance(value, str) or re.search(r"[^0-9.\-\s]", value):
        raise ValueError("CPF deve conter 11 dígitos.")
    digits = re.sub(r"[^0-9]", "", value)
    if len(digits) != 11:
        raise ValueError("CPF deve conter 11 dígitos.")
    return digits


def normalize_email(value: str) -> str:
    if not isinstance(value, str):
        raise ValueError("E-mail inválido.")
    cleaned = value.strip().lower()
    try:
        django_validate_email(cleaned)
    except DjangoValidationError as exc:
        raise ValueError("E-mail inválido.") from exc
    return cleaned


def normalize_name(value: str) -> str:
    if not isinstance(value, str) or not 2 <= len(value.strip()) <= 150:
        raise ValueError("Informe um nome com 2 a 150 caracteres.")
    return value.strip()


def apply_ordering(queryset, request, allowed_fields: dict[str, str] | set[str] | list[str]):
    raw = (request.query_params.get("ordering") or "").strip()
    if not raw:
        return queryset
    desc = raw.startswith("-")
    field = raw[1:] if desc else raw
    if isinstance(allowed_fields, dict):
        mapped = allowed_fields.get(field)
        if not mapped:
            return queryset
        target = f"-{mapped}" if desc else mapped
    else:
        if field not in allowed_fields:
            return queryset
        target = f"-{field}" if desc else field
    return queryset.order_by(target, "id")
