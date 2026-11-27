from decimal import Decimal
from django.db import models
from django.utils import timezone


# ==========================================
# Enums Financeiros
# ==========================================

class StatusNotaFiscal(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    RECEBIDA = "RECEBIDA", "RECEBIDA"
    PAGA = "PAGA", "PAGA"
    CANCELADA = "CANCELADA", "CANCELADA"


class StatusBoleto(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    PAGO = "PAGO", "PAGO"
    VENCIDO = "VENCIDO", "VENCIDO"
    CANCELADO = "CANCELADO", "CANCELADO"


class StatusContaPagar(models.TextChoices):
    RASCUNHO = "RASCUNHO", "RASCUNHO"
    PENDENTE = "PENDENTE", "PENDENTE"
    PARCIALMENTE_PAGA = "PARCIALMENTE_PAGA", "PARCIALMENTE_PAGA"
    PAGA = "PAGA", "PAGA"
    CANCELADA = "CANCELADA", "CANCELADA"


class TipoBeneficiario(models.TextChoices):
    FORNECEDOR = "FORNECEDOR", "FORNECEDOR"
    PROFISSIONAL = "PROFISSIONAL", "PROFISSIONAL"
    FUNCIONARIO = "FUNCIONARIO", "FUNCIONARIO"
    ORGAO_PUBLICO = "ORGAO_PUBLICO", "ORGAO_PUBLICO"
    OUTRO = "OUTRO", "OUTRO"


# ==========================================
# Cadastros Auxiliares e Beneficiários
# ==========================================

class TipoMaterialNota(models.Model):
    nome = models.CharField(max_length=100, unique=True)
    ativo = models.BooleanField(default=True)

    class Meta:
        db_table = "tipos_material_nota"
        ordering = ["nome"]


class CategoriaDespesa(models.Model):
    nome = models.CharField(max_length=100, unique=True)
    ativo = models.BooleanField(default=True)

    class Meta:
        db_table = "categorias_despesa"
        ordering = ["nome"]


class CentroCusto(models.Model):
    nome = models.CharField(max_length=100, unique=True)
    ativo = models.BooleanField(default=True)

    class Meta:
        db_table = "centros_custo"
        ordering = ["nome"]


class BeneficiarioFinanceiro(models.Model):
    nome = models.CharField(max_length=255, db_index=True)
    documento = models.CharField(max_length=20, null=True, blank=True, db_index=True)
    tipo = models.CharField(max_length=30, default="OUTRO", db_index=True)
    telefone = models.CharField(max_length=20, null=True, blank=True)
    email = models.CharField(max_length=255, null=True, blank=True)
    observacoes = models.TextField(null=True, blank=True)
    ativo = models.BooleanField(default=True, db_index=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "beneficiarios_financeiros"
        ordering = ["nome"]


# ==========================================
# Documentos Financeiros: Nota Fiscal e Boleto
# ==========================================

class NotaFiscal(models.Model):
    numero = models.CharField(max_length=30, db_index=True)
    serie = models.CharField(max_length=10, null=True, blank=True)
    chave_acesso = models.CharField(max_length=44, unique=True, null=True, blank=True, db_index=True)
    modelo = models.CharField(max_length=10, null=True, blank=True)
    fornecedor = models.ForeignKey(
        "estoque.Fornecedor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="fornecedor_id",
        related_name="notas_fiscais",
        db_index=True,
    )
    emitente_nome = models.CharField(max_length=255)
    emitente_cnpj_cpf = models.CharField(max_length=14, null=True, blank=True, db_index=True)
    destinatario_nome = models.CharField(max_length=255, null=True, blank=True)
    destinatario_cnpj_cpf = models.CharField(max_length=14, null=True, blank=True)
    tipo_material_texto = models.CharField(max_length=100, null=True, blank=True, db_column="tipo_material")
    tipo_material = models.ForeignKey(
        TipoMaterialNota,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="tipo_material_id",
        related_name="notas_fiscais",
        db_index=True,
    )
    data_emissao = models.DateField(db_index=True)
    data_entrada = models.DateField(null=True, blank=True)
    valor_produtos = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_frete = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_desconto = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_impostos = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_total = models.DecimalField(max_digits=14, decimal_places=2)
    status = models.CharField(
        max_length=20,
        choices=StatusNotaFiscal.choices,
        default=StatusNotaFiscal.PENDENTE,
        db_index=True,
    )
    observacoes = models.TextField(null=True, blank=True)
    anexo_nome_original = models.CharField(max_length=255, null=True, blank=True)
    anexo_nome_armazenado = models.CharField(max_length=255, unique=True, null=True, blank=True)
    anexo_mime_type = models.CharField(max_length=100, null=True, blank=True)
    anexo_tamanho = models.IntegerField(null=True, blank=True)
    criado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="criado_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "notas_fiscais"

    @property
    def quantidade_boletos(self) -> int:
        if hasattr(self, "_prefetched_objects_cache") and "boletos" in self._prefetched_objects_cache:
            return len(self.boletos.all())
        return self.boletos.count()


class Boleto(models.Model):
    nota_fiscal = models.ForeignKey(
        NotaFiscal,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="nota_fiscal_id",
        related_name="boletos",
        db_index=True,
    )
    fornecedor = models.ForeignKey(
        "estoque.Fornecedor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="fornecedor_id",
        related_name="boletos",
        db_index=True,
    )
    beneficiario = models.ForeignKey(
        BeneficiarioFinanceiro,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="beneficiario_id",
        related_name="boletos",
        db_index=True,
    )
    numero_documento = models.CharField(max_length=80, db_index=True)
    nosso_numero = models.CharField(max_length=80, null=True, blank=True, db_index=True)
    linha_digitavel = models.CharField(max_length=60, null=True, blank=True, db_index=True)
    codigo_barras = models.CharField(max_length=60, null=True, blank=True)
    beneficiario_nome = models.CharField(max_length=255)
    beneficiario_cnpj_cpf = models.CharField(max_length=14, null=True, blank=True)
    data_emissao = models.DateField(null=True, blank=True)
    data_vencimento = models.DateField(db_index=True)
    valor = models.DecimalField(max_digits=14, decimal_places=2)
    status = models.CharField(
        max_length=20,
        choices=StatusBoleto.choices,
        default=StatusBoleto.PENDENTE,
        db_index=True,
    )
    data_pagamento = models.DateField(null=True, blank=True)
    valor_pago = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    juros = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    multa = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    desconto = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    observacoes = models.TextField(null=True, blank=True)
    anexo_nome_original = models.CharField(max_length=255, null=True, blank=True)
    anexo_nome_armazenado = models.CharField(max_length=255, unique=True, null=True, blank=True)
    anexo_mime_type = models.CharField(max_length=100, null=True, blank=True)
    anexo_tamanho = models.IntegerField(null=True, blank=True)
    comprovante_nome_original = models.CharField(max_length=255, null=True, blank=True)
    comprovante_nome_armazenado = models.CharField(max_length=255, unique=True, null=True, blank=True)
    comprovante_mime_type = models.CharField(max_length=100, null=True, blank=True)
    comprovante_tamanho = models.IntegerField(null=True, blank=True)
    criado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="criado_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "boletos"


# ==========================================
# Contas a Pagar, Rateios, Pagamentos, Recorrências e Contratos
# ==========================================

class RecorrenciaContaPagar(models.Model):
    descricao = models.CharField(max_length=255)
    tipo_beneficiario = models.CharField(
        max_length=30,
        choices=TipoBeneficiario.choices,
        default=TipoBeneficiario.OUTRO,
    )
    fornecedor = models.ForeignKey(
        "estoque.Fornecedor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="fornecedor_id",
        related_name="+",
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="profissional_id",
        related_name="+",
    )
    beneficiario = models.ForeignKey(
        BeneficiarioFinanceiro,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="beneficiario_id",
        related_name="+",
        db_index=True,
    )
    beneficiario_nome = models.CharField(max_length=255, null=True, blank=True)
    beneficiario_documento = models.CharField(max_length=20, null=True, blank=True)
    categoria = models.ForeignKey(
        CategoriaDespesa,
        on_delete=models.RESTRICT,
        db_column="categoria_id",
        related_name="+",
    )
    centro_custo = models.ForeignKey(
        CentroCusto,
        on_delete=models.RESTRICT,
        db_column="centro_custo_id",
        related_name="+",
    )
    valor = models.DecimalField(max_digits=14, decimal_places=2)
    data_inicio = models.DateField()
    data_fim = models.DateField(null=True, blank=True)
    proxima_competencia = models.DateField(db_index=True)
    periodicidade_meses = models.IntegerField(default=1)
    dia_vencimento = models.IntegerField()
    ativo = models.BooleanField(default=True, db_index=True)
    reativar_canceladas_automaticamente = models.BooleanField(default=False)
    observacoes = models.TextField(null=True, blank=True)
    criado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="criado_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "recorrencias_conta_pagar"


class ContaPagar(models.Model):
    descricao = models.CharField(max_length=255, db_index=True)
    fornecedor = models.ForeignKey(
        "estoque.Fornecedor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="fornecedor_id",
        related_name="contas_pagar",
        db_index=True,
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="profissional_id",
        related_name="contas_pagar",
        db_index=True,
    )
    beneficiario = models.ForeignKey(
        BeneficiarioFinanceiro,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="beneficiario_id",
        related_name="contas_pagar",
        db_index=True,
    )
    tipo_beneficiario = models.CharField(
        max_length=30,
        choices=TipoBeneficiario.choices,
        default=TipoBeneficiario.OUTRO,
        db_index=True,
    )
    beneficiario_nome = models.CharField(max_length=255, null=True, blank=True)
    beneficiario_documento = models.CharField(max_length=20, null=True, blank=True)
    categoria = models.ForeignKey(
        CategoriaDespesa,
        on_delete=models.RESTRICT,
        db_column="categoria_id",
        related_name="contas_pagar",
        db_index=True,
    )
    centro_custo = models.ForeignKey(
        CentroCusto,
        on_delete=models.RESTRICT,
        db_column="centro_custo_id",
        related_name="contas_pagar",
        db_index=True,
    )
    nota_fiscal = models.ForeignKey(
        NotaFiscal,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="nota_fiscal_id",
        related_name="contas_pagar",
        db_index=True,
    )
    boleto = models.OneToOneField(
        Boleto,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="boleto_id",
        related_name="conta_pagar",
        db_index=True,
    )
    numero_documento = models.CharField(max_length=80, null=True, blank=True)
    competencia = models.DateField(db_index=True)
    data_emissao = models.DateField(null=True, blank=True)
    data_vencimento = models.DateField(db_index=True)
    valor_original = models.DecimalField(max_digits=14, decimal_places=2)
    desconto = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    juros = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    multa = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_liquido = models.DecimalField(max_digits=14, decimal_places=2)
    status = models.CharField(
        max_length=30,
        choices=StatusContaPagar.choices,
        default=StatusContaPagar.PENDENTE,
        db_index=True,
    )
    observacoes = models.TextField(null=True, blank=True)
    serie_id = models.CharField(max_length=36, null=True, blank=True, db_index=True)
    parcela_numero = models.IntegerField(null=True, blank=True)
    total_parcelas = models.IntegerField(null=True, blank=True)
    recorrencia = models.ForeignKey(
        RecorrenciaContaPagar,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="recorrencia_id",
        related_name="contas",
        db_index=True,
    )
    criado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="criado_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "contas_pagar"
        constraints = [
            models.UniqueConstraint(
                fields=["recorrencia", "competencia"],
                name="uq_conta_recorrencia_competencia",
            )
        ]

    @property
    def valor_pago(self) -> Decimal:
        pagamentos = (
            list(self.pagamentos.all())
            if hasattr(self, "_prefetched_objects_cache") and "pagamentos" in self._prefetched_objects_cache
            else list(self.pagamentos.filter(estornado=False))
        )
        return sum((p.valor for p in pagamentos if not p.estornado), Decimal("0.00"))

    @property
    def saldo_aberto(self) -> Decimal:
        return max(self.valor_liquido - self.valor_pago, Decimal("0.00"))


class ContaPagarRateio(models.Model):
    conta = models.ForeignKey(
        ContaPagar,
        on_delete=models.CASCADE,
        db_column="conta_pagar_id",
        related_name="rateios",
        db_index=True,
    )
    centro_custo = models.ForeignKey(
        CentroCusto,
        on_delete=models.RESTRICT,
        db_column="centro_custo_id",
        related_name="+",
        db_index=True,
    )
    percentual = models.DecimalField(max_digits=7, decimal_places=4)
    valor = models.DecimalField(max_digits=14, decimal_places=2)

    class Meta:
        db_table = "contas_pagar_rateios"
        constraints = [
            models.UniqueConstraint(
                fields=["conta", "centro_custo"],
                name="uq_conta_rateio_centro",
            )
        ]


class PagamentoContaPagar(models.Model):
    conta = models.ForeignKey(
        ContaPagar,
        on_delete=models.CASCADE,
        db_column="conta_pagar_id",
        related_name="pagamentos",
        db_index=True,
    )
    data_pagamento = models.DateField(db_index=True)
    valor = models.DecimalField(max_digits=14, decimal_places=2)
    forma_pagamento = models.CharField(max_length=30)
    conta_bancaria = models.CharField(max_length=100, null=True, blank=True)
    numero_transacao = models.CharField(max_length=100, null=True, blank=True)
    observacoes = models.TextField(null=True, blank=True)
    comprovante_nome_original = models.CharField(max_length=255, null=True, blank=True)
    comprovante_nome_armazenado = models.CharField(max_length=255, unique=True, null=True, blank=True)
    comprovante_mime_type = models.CharField(max_length=100, null=True, blank=True)
    comprovante_tamanho = models.IntegerField(null=True, blank=True)
    estornado = models.BooleanField(default=False, db_index=True)
    estornado_em = models.DateTimeField(null=True, blank=True)
    estornado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="estornado_por_usuario_id",
        related_name="+",
    )
    motivo_estorno = models.TextField(null=True, blank=True)
    pagamento_origem = models.OneToOneField(
        "self",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="pagamento_origem_id",
        related_name="pagamento_correcao",
    )
    criado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="criado_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "pagamentos_conta_pagar"


class ExecucaoRecorrenciasFinanceiras(models.Model):
    data_referencia = models.DateField(unique=True, db_index=True)
    status = models.CharField(max_length=30, default="EXECUTANDO", db_index=True)
    contas_geradas = models.IntegerField(default=0)
    contas_reativadas = models.IntegerField(default=0)
    quantidade_alertas = models.IntegerField(default=0)
    quantidade_falhas = models.IntegerField(default=0)
    detalhes = models.TextField(null=True, blank=True)
    iniciado_em = models.DateTimeField(default=timezone.now)
    finalizado_em = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "execucoes_recorrencias_financeiras"


class ContratoProfissional(models.Model):
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.RESTRICT,
        db_column="profissional_id",
        related_name="contratos_financeiros",
        db_index=True,
    )
    data_inicio = models.DateField()
    data_fim = models.DateField(null=True, blank=True)
    valor_por_consulta = models.DecimalField(max_digits=14, decimal_places=2)
    incluir_procedimentos = models.BooleanField(default=False)
    categoria = models.ForeignKey(
        CategoriaDespesa,
        on_delete=models.RESTRICT,
        db_column="categoria_id",
        related_name="+",
    )
    centro_custo = models.ForeignKey(
        CentroCusto,
        on_delete=models.RESTRICT,
        db_column="centro_custo_id",
        related_name="+",
    )
    dia_vencimento = models.IntegerField(default=10)
    meses_apos_competencia = models.IntegerField(default=1)
    ativo = models.BooleanField(default=True, db_index=True)
    observacoes = models.TextField(null=True, blank=True)
    criado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="criado_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "contratos_profissionais"


class ApuracaoContratoProfissional(models.Model):
    contrato = models.ForeignKey(
        ContratoProfissional,
        on_delete=models.CASCADE,
        db_column="contrato_id",
        related_name="apuracoes",
        db_index=True,
    )
    competencia = models.DateField(db_index=True)
    periodo_inicio = models.DateField()
    periodo_fim = models.DateField()
    quantidade_consultas = models.IntegerField()
    quantidade_procedimentos = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    valor_unitario = models.DecimalField(max_digits=14, decimal_places=2)
    valor_procedimentos = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_bruto = models.DecimalField(max_digits=14, decimal_places=2)
    descontos = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    acrescimos = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_liquido = models.DecimalField(max_digits=14, decimal_places=2)
    conta_pagar = models.OneToOneField(
        ContaPagar,
        on_delete=models.RESTRICT,
        db_column="conta_pagar_id",
        related_name="apuracao_contrato",
    )
    criado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="criado_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "apuracoes_contratos_profissionais"
        constraints = [
            models.UniqueConstraint(
                fields=["contrato", "competencia"],
                name="uq_apuracao_contrato_competencia",
            )
        ]

    @property
    def status_conta(self) -> str:
        return self.conta_pagar.status if self.conta_pagar_id else StatusContaPagar.PENDENTE


# ==========================================
# Faturamento de Atendimentos
# ==========================================

class FaturamentoAtendimento(models.Model):
    atendimento = models.OneToOneField(
        "assistencial.Atendimento",
        on_delete=models.RESTRICT,
        db_column="atendimento_id",
        related_name="faturamento",
        db_index=True,
    )
    competencia = models.DateField(db_index=True)
    valor_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    observacoes = models.TextField(null=True, blank=True)
    fechado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="fechado_por_usuario_id",
        related_name="+",
    )
    fechado_em = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "faturamentos_atendimentos"


class FaturamentoAtendimentoItem(models.Model):
    faturamento = models.ForeignKey(
        FaturamentoAtendimento,
        on_delete=models.CASCADE,
        db_column="faturamento_id",
        related_name="itens",
        db_index=True,
    )
    procedimento = models.ForeignKey(
        "assistencial.Procedimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="procedimento_id",
        related_name="+",
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="profissional_id",
        related_name="+",
        db_index=True,
    )
    codigo_procedimento = models.CharField(max_length=20, null=True, blank=True)
    descricao = models.CharField(max_length=255)
    quantidade = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("1.00"))
    valor_unitario = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    valor_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    origem = models.CharField(max_length=20)
    observacoes = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "faturamentos_atendimentos_itens"
