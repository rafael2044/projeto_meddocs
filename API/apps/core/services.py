import json
import base64
from io import BytesIO
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from urllib.parse import quote

import httpx
from django.conf import settings
from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.core.models import CabecalhoDocumento, Configuracao
from apps.core.utils import decrypt_secret, encrypt_secret

logger = logging.getLogger(__name__)


class CabecalhoDocumentoService:
    @staticmethod
    def obter():
        config = CabecalhoDocumento.objects.filter(pk=1).first()
        nome = config.nome_instituicao if config else ""
        if not nome:
            nome = get_config_valor("clinica_nome_fantasia") or get_config_valor("clinica_razao_social")
        return {
            "nome_instituicao": nome,
            "imagem_esquerda": config.imagem_esquerda if config else "",
            "imagem_direita": config.imagem_direita if config else "",
        }

    @staticmethod
    def preparar_imagem(arquivo):
        from PIL import Image, ImageOps

        arquivo.seek(0)
        with Image.open(arquivo) as original:
            imagem = ImageOps.exif_transpose(original).convert("RGBA")
            imagem.thumbnail((1024, 256), Image.Resampling.LANCZOS)
            buffer = BytesIO()
            imagem.save(buffer, format="PNG", optimize=True)
        return "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")

    @classmethod
    @transaction.atomic
    def atualizar(cls, dados):
        valores = {"nome_instituicao": dados["nome_instituicao"]}
        for lado in ("esquerda", "direita"):
            campo = f"imagem_{lado}"
            if dados.get(f"remover_{campo}"):
                valores[campo] = ""
            elif dados.get(campo) is not None:
                valores[campo] = cls.preparar_imagem(dados[campo])
        CabecalhoDocumento.objects.update_or_create(pk=1, defaults=valores)
        return cls.obter()


CAMPOS_CLINICA = {
    "razao_social": "Razão social da clínica",
    "nome_fantasia": "Nome fantasia da clínica",
    "cnpj": "CNPJ da clínica",
    "tipo_estabelecimento": "Tipo de estabelecimento da unidade",
    "tipo_gestao": "Tipo de gestão da unidade",
    "inscricao_estadual": "Inscrição estadual da clínica",
    "inscricao_municipal": "Inscrição municipal da clínica",
    "cnes": "Código CNES da clínica",
    "cep": "CEP da clínica",
    "logradouro": "Logradouro da clínica",
    "numero": "Número do endereço da clínica",
    "complemento": "Complemento do endereço da clínica",
    "bairro": "Bairro da clínica",
    "cidade": "Cidade da clínica",
    "uf": "UF da clínica",
    "telefone": "Telefone da clínica",
    "email": "Email da clínica",
}

CAMPOS_NOTIFICACAO = {
    "email": {
        "email_enabled": "false",
        "email_host": "",
        "email_port": "587",
        "email_username": "",
        "email_from": "",
        "email_from_name": "CBI MedDocs",
    },
    "whatsapp": {
        "whatsapp_enabled": "false",
        "whatsapp_instance": "",
    },
}

CHAVES_SECRETAS = {
    "email": "email_password_encrypted",
    "whatsapp": "whatsapp_apikey_encrypted",
}

REGRAS_CHAVE_PREFIXO = "regra_"


def get_config_valor(chave: str, padrao: str = "") -> str:
    cfg = Configuracao.objects.filter(chave=chave).first()
    return cfg.valor if cfg is not None else padrao


def checkin_obrigatorio() -> bool:
    return get_config_valor("checkin_obrigatorio", "true").strip().lower() != "false"


def ler_credencial(canal: str) -> str:
    token = get_config_valor(CHAVES_SECRETAS[canal], "")
    return decrypt_secret(token) if token else ""


class RegrasFuncionamentoService:
    DEFAULTS = lambda: {
        "HORA_ABERTURA": settings.HORA_ABERTURA,
        "HORA_FECHAMENTO": settings.HORA_FECHAMENTO,
        "PRESCRICAO_VALIDADE_HORAS": settings.PRESCRICAO_VALIDADE_HORAS,
        "PRESCRICAO_HORA_EXPIRACAO": settings.PRESCRICAO_HORA_EXPIRACAO,
        "FINANCEIRO_TIMEZONE": settings.FINANCEIRO_TIMEZONE,
        "RECORRENCIAS_AUTOMATICAS_ATIVAS": settings.RECORRENCIAS_AUTOMATICAS_ATIVAS,
        "RECORRENCIAS_AUTOMATICAS_HORA": settings.RECORRENCIAS_AUTOMATICAS_HORA,
        "DOCUMENT_UPLOAD_MAX_MB": settings.DOCUMENT_UPLOAD_MAX_MB,
    }

    @classmethod
    def obter(cls) -> dict:
        defaults = cls.DEFAULTS()
        chaves = [f"{REGRAS_CHAVE_PREFIXO}{k}" for k in defaults]
        existentes = {
            c.chave.removeprefix(REGRAS_CHAVE_PREFIXO): c.valor
            for c in Configuracao.objects.filter(chave__in=chaves)
        }
        resultado = {}
        for k, padrao in defaults.items():
            if k not in existentes:
                resultado[k] = padrao
            else:
                try:
                    resultado[k] = json.loads(existentes[k])
                except Exception:
                    resultado[k] = padrao
        return resultado

    @classmethod
    @transaction.atomic
    def atualizar(cls, validated_data: dict) -> dict:
        for campo, valor in validated_data.items():
            chave = f"{REGRAS_CHAVE_PREFIXO}{campo}"
            Configuracao.objects.update_or_create(
                chave=chave,
                defaults={
                    "valor": json.dumps(valor),
                    "descricao": f"Regra de funcionamento: {campo}",
                },
            )
        return cls.obter()


class ConfiguracaoClinicaService:
    PREFIXO = "clinica_"

    @classmethod
    def obter(cls) -> dict:
        chaves = [f"{cls.PREFIXO}{c}" for c in CAMPOS_CLINICA]
        existentes = {
            c.chave.removeprefix(cls.PREFIXO): c.valor
            for c in Configuracao.objects.filter(chave__in=chaves)
        }
        return {campo: existentes.get(campo, "") for campo in CAMPOS_CLINICA}

    @classmethod
    @transaction.atomic
    def atualizar(cls, validated_data: dict, raw_keys: set[str]) -> dict:
        for campo, descricao in CAMPOS_CLINICA.items():
            if campo in {"tipo_estabelecimento", "tipo_gestao"} and campo not in raw_keys:
                continue
            chave = f"{cls.PREFIXO}{campo}"
            valor = str(validated_data.get(campo, "") or "").strip()
            Configuracao.objects.update_or_create(
                chave=chave,
                defaults={"valor": valor, "descricao": descricao},
            )
        return cls.obter()


class ConfiguracaoNotificacaoService:
    @classmethod
    def obter(cls, canal: str) -> dict:
        if canal not in CAMPOS_NOTIFICACAO:
            raise ValidationError("Canal de notificação inválido.")
        return {
            "valores": {
                chave: get_config_valor(chave, padrao)
                for chave, padrao in CAMPOS_NOTIFICACAO[canal].items()
            },
            "credencial_configurada": bool(get_config_valor(CHAVES_SECRETAS[canal], "")),
        }

    @classmethod
    @transaction.atomic
    def salvar(cls, canal: str, valores_input: dict, credencial: str | None) -> dict:
        if canal not in CAMPOS_NOTIFICACAO:
            raise ValidationError("Canal de notificação inválido.")
        valores = {k: str(v).strip() for k, v in (valores_input or {}).items()}
        if not valores.keys() <= CAMPOS_NOTIFICACAO[canal].keys():
            raise ValidationError({"valores": "Configuração inválida para este canal."})

        habilitado = valores.get(f"{canal}_enabled")
        if habilitado is not None and habilitado not in {"true", "false"}:
            raise ValidationError({"valores": "O status da integração é inválido."})

        porta = valores.get("email_port")
        if porta is not None and (not porta.isascii() or not porta.isdecimal() or not 1 <= int(porta) <= 65535):
            raise ValidationError({"email_port": "Informe uma porta SMTP entre 1 e 65535."})

        if credencial is not None:
            segredo_bytes = credencial.encode()
            if len(segredo_bytes) > 256:
                raise ValidationError({"credencial": "A credencial deve ter no máximo 256 bytes."})
            valores[CHAVES_SECRETAS[canal]] = encrypt_secret(credencial) if credencial else ""

        for chave, valor in sorted(valores.items()):
            Configuracao.objects.update_or_create(chave=chave, defaults={"valor": valor})

        return cls.obter(canal)


class EmailService:
    @staticmethod
    def enviar(destinatario: str, assunto: str, corpo_html: str) -> tuple[bool, str]:
        try:
            enabled = get_config_valor("email_enabled", "false")
            if enabled.lower() != "true":
                return False, "Email não está habilitado."

            host = get_config_valor("email_host", "")
            port = int(get_config_valor("email_port", "587") or 587)
            username = get_config_valor("email_username", "")
            from_email = get_config_valor("email_from", "")
            from_name = get_config_valor("email_from_name", "CBI MedDocs")
            password = ler_credencial("email")

            if not all([host, username, password, from_email]):
                return False, "Configurações de email incompletas."

            msg = MIMEMultipart("alternative")
            msg["From"] = f"{from_name} <{from_email}>"
            msg["To"] = destinatario
            msg["Subject"] = assunto
            msg.attach(MIMEText(corpo_html, "html", "utf-8"))

            with smtplib.SMTP(host, port, timeout=15) as server:
                server.starttls()
                server.login(username, password)
                server.send_message(msg)

            return True, ""
        except Exception as erro:
            logger.warning("Falha no envio SMTP (%s)", type(erro).__name__)
            return False, "Falha no envio SMTP. Confira as configurações e as credenciais da unidade."

    @classmethod
    def testar_email(cls, email_destino: str) -> tuple[bool, str]:
        assunto = "Teste de Configuração - CBI MedDocs"
        corpo_html = """
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden;">
                <div style="background-color: #10b981; padding: 24px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 24px;">CBI MedDocs</h1>
                </div>
                <div style="padding: 32px 24px; text-align: center;">
                    <p style="color: #334155; font-size: 16px;">Configuração de email funcionando!</p>
                </div>
            </div>
        </body>
        </html>
        """
        return cls.enviar(email_destino, assunto, corpo_html)


class WhatsAppService:
    @staticmethod
    def _format_phone(phone: str) -> str:
        phone_limpo = "".join(c for c in phone if c.isdigit())
        if not phone_limpo.startswith("55"):
            phone_limpo = f"55{phone_limpo}"
        return phone_limpo

    @classmethod
    def enviar(cls, phone: str, mensagem: str) -> tuple[bool, str]:
        try:
            enabled = get_config_valor("whatsapp_enabled", "false")
            if enabled.lower() != "true":
                return False, "WhatsApp não está habilitado."

            api_url = settings.EVOLUTION_API_URL.rstrip("/")
            api_key = ler_credencial("whatsapp")
            instance = get_config_valor("whatsapp_instance", "")

            if not all([api_url, api_key, instance]):
                return False, "Credenciais da Evolution API não configuradas."

            number = cls._format_phone(phone)
            url = f"{api_url}/message/sendText/{quote(instance, safe='')}"
            headers = {"apikey": api_key, "Content-Type": "application/json"}
            payload = {"number": number, "text": mensagem}

            with httpx.Client(timeout=30.0) as client:
                response = client.post(url, json=payload, headers=headers)

            if response.status_code in (200, 201):
                return True, ""
            return False, f"Evolution API retornou HTTP {response.status_code}. Confira a instância e a chave da unidade."
        except httpx.TimeoutException:
            return False, "Timeout ao conectar com Evolution API."
        except Exception as erro:
            logger.warning("Falha no envio de WhatsApp (%s)", type(erro).__name__)
            return False, "Falha no envio de WhatsApp. Confira as configurações da unidade."

    @classmethod
    def testar_whatsapp(cls, phone: str) -> tuple[bool, str]:
        mensagem = (
            "CBI MedDocs - Teste de Configuração\n\n"
            "Se você recebeu esta mensagem, a integração com Evolution API está funcionando corretamente!"
        )
        return cls.enviar(phone, mensagem)
