from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email as django_validate_email
from rest_framework import serializers
from apps.core.models import Configuracao, LogAuditoria


class AuditoriaUsuarioSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    nome = serializers.CharField()


class LogAuditoriaSerializer(serializers.ModelSerializer):
    usuario = AuditoriaUsuarioSerializer(read_only=True)

    class Meta:
        model = LogAuditoria
        fields = [
            "id",
            "entidade",
            "entidade_id",
            "acao",
            "usuario_id",
            "usuario",
            "dados_antes",
            "dados_depois",
            "campos_alterados",
            "ip_address",
            "cargo_id",
            "cargo_nome",
            "criado_em",
        ]


class ConfiguracaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Configuracao
        fields = ["id", "chave", "valor", "descricao", "atualizado_em"]
        read_only_fields = ["id", "chave", "atualizado_em"]


class ConfiguracaoUpdateSerializer(serializers.ModelSerializer):
    valor = serializers.CharField(max_length=500, allow_blank=True)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = Configuracao
        fields = ["valor", "descricao"]

    def validate_valor(self, valor):
        if self.instance and self.instance.chave == "checkin_obrigatorio":
            valor = valor.strip().lower()
            if valor not in {"true", "false"}:
                raise serializers.ValidationError("Informe true ou false para a exigência de check-in.")
        return valor


class ConfiguracaoImpressaoSerializer(serializers.Serializer):
    prescricao_orientacao = serializers.ChoiceField(choices=["portrait", "landscape"])


class CabecalhoDocumentoUpdateSerializer(serializers.Serializer):
    nome_instituicao = serializers.CharField(max_length=255)
    imagem_esquerda = serializers.ImageField(required=False)
    imagem_direita = serializers.ImageField(required=False)
    remover_imagem_esquerda = serializers.BooleanField(default=False)
    remover_imagem_direita = serializers.BooleanField(default=False)

    def validate(self, attrs):
        for lado in ("esquerda", "direita"):
            campo = f"imagem_{lado}"
            imagem = attrs.get(campo)
            if imagem is None:
                continue
            if attrs[f"remover_{campo}"]:
                raise serializers.ValidationError({campo: "Envie uma imagem ou selecione remover, não ambos."})
            if imagem.size > 2 * 1024 * 1024:
                raise serializers.ValidationError({campo: "A imagem deve ter até 2 MB."})
            if imagem.image.format not in {"PNG", "JPEG", "WEBP"}:
                raise serializers.ValidationError({campo: "Use uma imagem PNG, JPEG ou WebP."})
            largura, altura = imagem.image.size
            if largura * altura > 16_000_000:
                raise serializers.ValidationError({campo: "A imagem deve ter no máximo 16 milhões de pixels."})
        return attrs


class RegrasFuncionamentoSerializer(serializers.Serializer):
    HORA_ABERTURA = serializers.IntegerField(min_value=0, max_value=23, default=lambda: settings.HORA_ABERTURA)
    HORA_FECHAMENTO = serializers.IntegerField(min_value=1, max_value=24, default=lambda: settings.HORA_FECHAMENTO)
    PRESCRICAO_VALIDADE_HORAS = serializers.IntegerField(
        min_value=1, max_value=8760, default=lambda: settings.PRESCRICAO_VALIDADE_HORAS
    )
    PRESCRICAO_HORA_EXPIRACAO = serializers.IntegerField(
        min_value=0,
        max_value=23,
        allow_null=True,
        required=False,
        default=lambda: settings.PRESCRICAO_HORA_EXPIRACAO,
    )
    FINANCEIRO_TIMEZONE = serializers.CharField(max_length=80, default=lambda: settings.FINANCEIRO_TIMEZONE)
    RECORRENCIAS_AUTOMATICAS_ATIVAS = serializers.BooleanField(
        default=lambda: settings.RECORRENCIAS_AUTOMATICAS_ATIVAS
    )
    RECORRENCIAS_AUTOMATICAS_HORA = serializers.IntegerField(
        min_value=0, max_value=23, default=lambda: settings.RECORRENCIAS_AUTOMATICAS_HORA
    )
    DOCUMENT_UPLOAD_MAX_MB = serializers.IntegerField(
        min_value=1, max_value=100, default=lambda: settings.DOCUMENT_UPLOAD_MAX_MB
    )

    def validate_FINANCEIRO_TIMEZONE(self, value):
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise serializers.ValidationError("Fuso horário inválido.") from exc
        return value

    def validate(self, attrs):
        abertura = attrs.get("HORA_ABERTURA", settings.HORA_ABERTURA)
        fechamento = attrs.get("HORA_FECHAMENTO", settings.HORA_FECHAMENTO)
        if fechamento <= abertura:
            raise serializers.ValidationError(
                {"HORA_FECHAMENTO": "O fechamento deve ser posterior à abertura."}
            )
        return attrs


class ConfiguracaoClinicaSerializer(serializers.Serializer):
    ESTABELECIMENTO_CHOICES = [
        "",
        "Hospital",
        "Clínica",
        "UPA",
        "Pronto Socorro",
        "Laboratório",
        "Centro Especializado",
        "Outros",
    ]
    GESTAO_CHOICES = ["", "Municipal", "Estadual", "Federal", "Privado"]

    tipo_estabelecimento = serializers.ChoiceField(choices=ESTABELECIMENTO_CHOICES, default="", required=False)
    tipo_gestao = serializers.ChoiceField(choices=GESTAO_CHOICES, default="", required=False)
    razao_social = serializers.CharField(min_length=2, max_length=255)
    nome_fantasia = serializers.CharField(max_length=255, default="", allow_blank=True, required=False)
    cnpj = serializers.CharField(max_length=25)
    inscricao_estadual = serializers.CharField(max_length=30, default="", allow_blank=True, required=False)
    inscricao_municipal = serializers.CharField(max_length=30, default="", allow_blank=True, required=False)
    cnes = serializers.CharField(max_length=20, default="", allow_blank=True, required=False)
    cep = serializers.CharField(max_length=15, default="", allow_blank=True, required=False)
    logradouro = serializers.CharField(max_length=255, default="", allow_blank=True, required=False)
    numero = serializers.CharField(max_length=20, default="", allow_blank=True, required=False)
    complemento = serializers.CharField(max_length=100, default="", allow_blank=True, required=False)
    bairro = serializers.CharField(max_length=100, default="", allow_blank=True, required=False)
    cidade = serializers.CharField(max_length=100, default="", allow_blank=True, required=False)
    uf = serializers.CharField(max_length=2, default="", allow_blank=True, required=False)
    telefone = serializers.CharField(max_length=20, default="", allow_blank=True, required=False)
    email = serializers.CharField(max_length=255, default="", allow_blank=True, required=False)

    def validate_cnpj(self, value):
        digits = "".join(filter(str.isdigit, str(value or "")))
        if len(digits) != 14:
            raise serializers.ValidationError("O CNPJ da clínica deve conter 14 dígitos.")
        return digits

    def validate_cep(self, value):
        digits = "".join(filter(str.isdigit, str(value or "")))
        if digits and len(digits) != 8:
            raise serializers.ValidationError("O CEP deve conter 8 dígitos.")
        return digits

    def validate_uf(self, value):
        return str(value or "").strip().upper()

    def validate_email(self, value):
        cleaned = str(value or "").strip()
        if cleaned:
            try:
                django_validate_email(cleaned)
            except DjangoValidationError as exc:
                raise serializers.ValidationError("E-mail inválido.") from exc
        return cleaned


class ConfiguracaoNotificacaoUpdateSerializer(serializers.Serializer):
    valores = serializers.DictField(
        child=serializers.CharField(max_length=500, allow_blank=True),
        default=dict,
    )
    credencial = serializers.CharField(required=False, allow_null=True, allow_blank=True)


class TestarEmailSerializer(serializers.Serializer):
    email_destino = serializers.EmailField(max_length=255)


class TestarWhatsAppSerializer(serializers.Serializer):
    phone = serializers.CharField(min_length=10, max_length=20)
