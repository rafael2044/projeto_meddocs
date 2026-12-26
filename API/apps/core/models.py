import enum
from datetime import date, datetime
from decimal import Decimal
from django.conf import settings
from django.db import models
from apps.core.middleware import get_audit_context, get_audit_role


ENTIDADES_AUDITAVEIS = {
    "sessao_cargo",
    "estoques",
    "produtos",
    "lotes",
    "saldos_estoque",
    "movimentacoes_estoque",
    "movimentacoes_estoque_itens",
    "pedidos_estoque",
    "pedidos_estoque_itens",
}


class TipoAcaoAuditoria(models.TextChoices):
    CREATE = "CREATE", "CREATE"
    UPDATE = "UPDATE", "UPDATE"
    DELETE = "DELETE", "DELETE"


class LogAuditoria(models.Model):
    cargo_id = models.IntegerField(null=True, blank=True)
    cargo_nome = models.CharField(max_length=50, null=True, blank=True)
    entidade = models.CharField(max_length=100, db_index=True)
    entidade_id = models.IntegerField(db_index=True)
    acao = models.CharField(max_length=10, choices=TipoAcaoAuditoria.choices)
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="usuario_id",
        related_name="logs_auditoria",
    )
    dados_antes = models.JSONField(null=True, blank=True)
    dados_depois = models.JSONField(null=True, blank=True)
    campos_alterados = models.JSONField(null=True, blank=True)
    ip_address = models.CharField(max_length=45, null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "logs_auditoria"
        ordering = ["-criado_em", "-id"]

    def save(self, *args, **kwargs):
        if self._state.adding and self.cargo_id is None:
            self.cargo_id, self.cargo_nome = get_audit_role()
        return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.acao} {self.entidade}#{self.entidade_id}"


class CabecalhoDocumento(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1, editable=False)
    nome_instituicao = models.CharField(max_length=255, blank=True, default="")
    imagem_esquerda = models.TextField(blank=True, default="")
    imagem_direita = models.TextField(blank=True, default="")
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "cabecalho_documento"


class Configuracao(models.Model):
    chave = models.CharField(max_length=100, unique=True, db_index=True)
    valor = models.CharField(max_length=500, default="", blank=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "configuracoes"
        ordering = ["chave"]

    def __str__(self):
        return f"{self.chave}={self.valor}"


def serialize_audit_value(value):
    if value is None:
        return None
    if isinstance(value, (str, int, float, bool)):
        return value
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, enum.Enum):
        return value.value
    if isinstance(value, list):
        return [serialize_audit_value(v) for v in value]
    return str(value)


def model_to_audit_dict(instance: models.Model) -> dict:
    data = {}
    for field in instance._meta.concrete_fields:
        attr_name = field.attname
        data[attr_name] = serialize_audit_value(getattr(instance, attr_name))
    return data


class AuditableModelMixin(models.Model):
    """
    Mixin para models cujas tabelas estão em ENTIDADES_AUDITAVEIS.
    Registra automaticamente CREATE, UPDATE e DELETE em LogAuditoria,
    preservando o comportamento do SQLAlchemy audit_listener.
    """

    class Meta:
        abstract = True

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._initial_audit_state = model_to_audit_dict(self) if self.pk else {}

    def save(self, *args, **kwargs):
        is_create = self._state.adding or self.pk is None
        dados_antes = {} if is_create else dict(self._initial_audit_state)

        super().save(*args, **kwargs)

        table_name = self._meta.db_table
        if table_name not in ENTIDADES_AUDITAVEIS or self.pk is None:
            self._initial_audit_state = model_to_audit_dict(self)
            return

        dados_depois = model_to_audit_dict(self)
        usuario_id, ip_address = get_audit_context()

        if is_create:
            LogAuditoria.objects.create(
                entidade=table_name,
                entidade_id=self.pk,
                acao=TipoAcaoAuditoria.CREATE,
                usuario_id=usuario_id,
                dados_antes=None,
                dados_depois=dados_depois,
                campos_alterados=list(dados_depois.keys()),
                cargo_id=get_audit_role()[0], cargo_nome=get_audit_role()[1],
                ip_address=ip_address,
            )
        else:
            campos_alterados = [
                k for k in dados_depois if k in dados_antes and dados_antes[k] != dados_depois[k]
            ]
            if campos_alterados:
                LogAuditoria.objects.create(
                    entidade=table_name,
                    entidade_id=self.pk,
                    acao=TipoAcaoAuditoria.UPDATE,
                    usuario_id=usuario_id,
                    dados_antes={k: dados_antes[k] for k in campos_alterados},
                    dados_depois={k: dados_depois[k] for k in campos_alterados},
                    campos_alterados=campos_alterados,
                    cargo_id=get_audit_role()[0], cargo_nome=get_audit_role()[1],
                    ip_address=ip_address,
                )

        self._initial_audit_state = dados_depois

    def delete(self, *args, **kwargs):
        table_name = self._meta.db_table
        pk = self.pk
        dados_antes = model_to_audit_dict(self) if pk else {}
        usuario_id, ip_address = get_audit_context()

        result = super().delete(*args, **kwargs)

        if table_name in ENTIDADES_AUDITAVEIS and pk is not None:
            LogAuditoria.objects.create(
                entidade=table_name,
                entidade_id=pk,
                acao=TipoAcaoAuditoria.DELETE,
                usuario_id=usuario_id,
                dados_antes=dados_antes,
                dados_depois=None,
                campos_alterados=list(dados_antes.keys()),
                cargo_id=get_audit_role()[0], cargo_nome=get_audit_role()[1],
                ip_address=ip_address,
            )
        return result
