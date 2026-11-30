from decimal import Decimal
from django.conf import settings
from django.db import models
from django.db.models import Sum

from apps.core.models import AuditableModelMixin


class Estoque(AuditableModelMixin, models.Model):
    nome = models.CharField(max_length=100, unique=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "estoques"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class ModalidadeCadastro(models.TextChoices):
    FARMACIA = "FARMACIA", "FARMACIA"
    NUTRICAO = "NUTRICAO", "NUTRICAO"


class CategoriaProduto(models.Model):
    nome = models.CharField(max_length=100, unique=True, db_index=True)
    sigla = models.CharField(max_length=30)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    rastreia_lote_validade = models.BooleanField(default=True)
    is_antimicrobiano = models.BooleanField(default=False)
    is_psicotropico = models.BooleanField(default=False)
    exige_cadastro_completo = models.BooleanField(default=False)
    ativo = models.BooleanField(default=True)

    categoria_pai = models.ForeignKey(
        "self",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="categoria_pai_id",
        related_name="subcategorias",
    )
    almoxarifado_padrao = models.ForeignKey(
        Estoque,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="almoxarifado_padrao_id",
        related_name="categorias_padrao",
    )

    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "categorias_produto"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class UnidadeMedida(models.Model):
    nome = models.CharField(max_length=50)
    sigla = models.CharField(max_length=10, unique=True, db_index=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "unidades_medida"
        ordering = ["nome"]

    def __str__(self):
        return f"{self.sigla} ({self.nome})"


class FormaFarmaceutica(models.Model):
    nome = models.CharField(max_length=100, unique=True)
    permite_reconstituicao = models.BooleanField(default=False)
    ativo = models.BooleanField(default=True)

    class Meta:
        db_table = "formas_farmaceuticas"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class GrupoFarmacologico(models.Model):
    nome = models.CharField(max_length=100, unique=True, db_index=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "grupos_farmacologicos"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class PrincipioAtivo(models.Model):
    nome = models.CharField(max_length=150, unique=True, db_index=True)
    classe_terapeutica = models.CharField(max_length=150, null=True, blank=True, db_index=True)
    descricao = models.TextField(null=True, blank=True)
    status = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "principios_ativos"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class TipoDosagem(models.Model):
    nome = models.CharField(max_length=100, unique=True, db_index=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "tipos_dosagem"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class ClassificacaoBalanco(models.TextChoices):
    GANHO = "GANHO", "GANHO"
    PERDA = "PERDA", "PERDA"
    AMBOS = "AMBOS", "AMBOS"


class ViaAdministracao(models.Model):
    nome = models.CharField(max_length=200, unique=True, db_index=True)
    habilita_diluicao = models.BooleanField(default=False)
    aplica_balanco = models.BooleanField(default=False)
    classificacao_balanco = models.CharField(
        max_length=10,
        choices=ClassificacaoBalanco.choices,
        null=True,
        blank=True,
    )
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "vias_administracao"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class Fornecedor(models.Model):
    razao_social = models.CharField(max_length=255, unique=True)
    nome_fantasia = models.CharField(max_length=255, db_index=True, null=True, blank=True)
    cnpj = models.CharField(max_length=14, unique=True, db_index=True)
    telefone = models.CharField(max_length=20, null=True, blank=True)
    email = models.CharField(max_length=100, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "fornecedores"
        ordering = ["razao_social"]

    def __str__(self):
        return self.razao_social


class StatusCadastro(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    COMPLETO = "COMPLETO", "COMPLETO"


class Produto(AuditableModelMixin, models.Model):
    nome = models.CharField(max_length=150)
    codigo_procedimento_sus = models.CharField(max_length=20, null=True, blank=True)
    codigo_barras = models.CharField(max_length=50, null=True, blank=True)
    unidade = models.ForeignKey(
        UnidadeMedida,
        on_delete=models.PROTECT,
        db_column="unidade_id",
        related_name="produtos_unidade",
    )
    unidade_dispensacao_rel = models.ForeignKey(
        UnidadeMedida,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="unidade_dispensacao_id",
        related_name="produtos_dispensacao",
    )
    fator_conversao = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("1.0"))
    valor_unitario = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0.0"))
    is_alto_custo = models.BooleanField(default=False)
    status_cadastro = models.CharField(
        max_length=20,
        choices=StatusCadastro.choices,
        default=StatusCadastro.COMPLETO,
    )
    gerenciado_por = models.CharField(
        max_length=20,
        choices=ModalidadeCadastro.choices,
        null=True,
        blank=True,
    )
    ativo = models.BooleanField(default=True)
    categoria = models.ForeignKey(
        CategoriaProduto,
        on_delete=models.PROTECT,
        db_column="categoria_id",
        related_name="produtos",
    )
    estoque_padrao = models.ForeignKey(
        Estoque,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="estoque_padrao_id",
        related_name="produtos",
    )
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "produtos"
        ordering = ["nome", "id"]

    def __str__(self):
        return self.nome

    def iter_cadeia_categorias(self):
        visitadas = set()
        atual = self.categoria
        while atual is not None and atual.id not in visitadas:
            visitadas.add(atual.id)
            yield atual
            atual = atual.categoria_pai

    def _categoria_acumula_flag(self, atributo: str) -> bool:
        for cat in self.iter_cadeia_categorias():
            if getattr(cat, atributo, False):
                return True
        return False

    @property
    def is_antimicrobiano(self) -> bool:
        return self._categoria_acumula_flag("is_antimicrobiano")

    @property
    def is_psicotropico(self) -> bool:
        return self._categoria_acumula_flag("is_psicotropico")

    @property
    def rastreia_lote_validade(self) -> bool:
        return self._categoria_acumula_flag("rastreia_lote_validade")

    @property
    def estoque_atual(self) -> Decimal:
        total = self.saldos.aggregate(t=Sum("quantidade"))["t"]
        return total or Decimal("0.0")

    @property
    def unidade_dispensacao(self):
        return self.unidade_dispensacao_rel

    @property
    def unidade_nome(self) -> str:
        return self.unidade.sigla if self.unidade_id else ""

    @property
    def unidade_dispensacao_nome(self) -> str:
        if self.unidade_dispensacao_rel_id:
            return self.unidade_dispensacao_rel.sigla
        return self.unidade.sigla if self.unidade_id else ""

    @property
    def valor_dispensacao(self) -> Decimal:
        fator = self.fator_conversao if self.fator_conversao and self.fator_conversao > 0 else Decimal("1.0")
        return self.valor_unitario / fator


class ProdutoDosagem(models.Model):
    produto = models.ForeignKey(
        Produto,
        on_delete=models.CASCADE,
        db_column="produto_id",
        related_name="dosagens_produto",
    )
    tipo_dosagem = models.ForeignKey(
        TipoDosagem,
        on_delete=models.PROTECT,
        db_column="tipo_dosagem_id",
    )
    fator_conversao = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("1.0"))

    class Meta:
        db_table = "produtos_dosagens"


class ProdutoViaAdministracao(models.Model):
    produto = models.ForeignKey(
        Produto,
        on_delete=models.CASCADE,
        db_column="produto_id",
        related_name="vias_produto",
    )
    via_administracao = models.ForeignKey(
        ViaAdministracao,
        on_delete=models.PROTECT,
        db_column="via_administracao_id",
    )

    class Meta:
        db_table = "produtos_vias_administracao"


class Medicamento(models.Model):
    produto = models.OneToOneField(
        Produto,
        on_delete=models.CASCADE,
        db_column="produto_id",
        related_name="medicamento",
    )
    permite_diluicao = models.BooleanField(default=False)
    is_solucao_base = models.BooleanField(default=False)
    is_diluente = models.BooleanField(default=False)
    sigla = models.CharField(max_length=30, null=True, blank=True)
    codigo_barras = models.CharField(max_length=50, null=True, blank=True)
    material_referencia = models.CharField(max_length=150, null=True, blank=True)
    descricao_etiqueta = models.CharField(max_length=150, null=True, blank=True)
    nome = models.CharField(max_length=150, null=True, blank=True)
    fabricante = models.CharField(max_length=150, null=True, blank=True)
    grupo_terapeutico = models.ForeignKey(
        GrupoFarmacologico,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="grupo_terapeutico_id",
    )
    apresentacao = models.CharField(max_length=100, null=True, blank=True)
    concentracao = models.CharField(max_length=100, null=True, blank=True)
    etiqueta_frasco = models.CharField(max_length=100, null=True, blank=True)
    etiqueta_seringa = models.CharField(max_length=100, null=True, blank=True)
    tipo_apresentacao = models.CharField(max_length=50, null=True, blank=True)
    forma_farmaceutica_ref = models.ForeignKey(
        FormaFarmaceutica,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="forma_farmaceutica_id",
    )
    exige_reconstituicao = models.BooleanField(default=False)
    volume_reconstituicao = models.DecimalField(max_digits=12, decimal_places=4, null=True, blank=True)
    concentracao_resultante_reconstituicao = models.CharField(max_length=100, null=True, blank=True)
    solvente_reconstituicao = models.ForeignKey(
        "self",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="solvente_reconstituicao_id",
        related_name="reconstituintes",
    )
    potencia = models.CharField(max_length=100, null=True, blank=True)
    composicao = models.TextField(null=True, blank=True)
    descricao = models.TextField(null=True, blank=True)
    is_alta_vigilancia = models.BooleanField(default=False)
    is_dupla_checagem = models.BooleanField(default=False)
    is_refrigerado = models.BooleanField(default=False)
    is_fotossensivel = models.BooleanField(default=False)
    is_padronizado = models.BooleanField(default=False)
    permite_dose_fracionada = models.BooleanField(default=False)
    gera_dispensacao = models.BooleanField(default=True)
    permite_prescricao_ambulatorial = models.BooleanField(default=False, db_index=True)
    dose_maxima_mg_kg = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    validade_dias = models.IntegerField(null=True, blank=True)
    condicoes_armazenamento = models.TextField(null=True, blank=True)
    avisos_clinicos = models.TextField(null=True, blank=True)
    detalhes_json = models.JSONField(null=True, blank=True)

    principios_ativos = models.ManyToManyField(
        PrincipioAtivo,
        through="MedicamentoPrincipioAtivo",
        related_name="medicamentos",
        blank=True,
    )
    diluentes = models.ManyToManyField(
        "self",
        through="MedicamentoDiluente",
        symmetrical=False,
        related_name="diluido_por",
        blank=True,
    )

    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "medicamentos"
        ordering = ["id"]

    @property
    def forma_farmaceutica(self) -> str | None:
        return self.forma_farmaceutica_ref.nome if self.forma_farmaceutica_ref_id else None


class MedicamentoDiluente(models.Model):
    medicamento = models.ForeignKey(
        Medicamento,
        on_delete=models.CASCADE,
        db_column="medicamento_id",
        related_name="vinculos_diluentes",
    )
    diluente = models.ForeignKey(
        Medicamento,
        on_delete=models.PROTECT,
        db_column="diluente_id",
        related_name="usado_como_diluente_em",
    )

    class Meta:
        db_table = "medicamentos_diluentes"
        constraints = [
            models.UniqueConstraint(fields=["medicamento", "diluente"], name="uq_medicamento_diluente"),
        ]


class MedicamentoPrincipioAtivo(models.Model):
    medicamento = models.ForeignKey(
        Medicamento,
        on_delete=models.CASCADE,
        db_column="medicamento_id",
    )
    principio_ativo = models.ForeignKey(
        PrincipioAtivo,
        on_delete=models.CASCADE,
        db_column="principio_ativo_id",
    )
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "medicamento_principios_ativos"
        constraints = [
            models.UniqueConstraint(fields=["medicamento", "principio_ativo"], name="uq_med_principio_ativo"),
        ]


class MedicamentoDosagem(models.Model):
    medicamento = models.ForeignKey(
        Medicamento,
        on_delete=models.CASCADE,
        db_column="medicamento_id",
        related_name="dosagens",
    )
    tipo_dosagem = models.ForeignKey(
        TipoDosagem,
        on_delete=models.PROTECT,
        db_column="tipo_dosagem_id",
    )
    fator_conversao = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("1.0"))

    class Meta:
        db_table = "medicamento_dosagens"


class MedicamentoViaAdministracao(models.Model):
    medicamento = models.ForeignKey(
        Medicamento,
        on_delete=models.CASCADE,
        db_column="medicamento_id",
        related_name="vias_administracao",
    )
    via_administracao = models.ForeignKey(
        ViaAdministracao,
        on_delete=models.PROTECT,
        db_column="via_administracao_id",
    )

    class Meta:
        db_table = "medicamento_vias_administracao"


class Lote(AuditableModelMixin, models.Model):
    produto = models.ForeignKey(
        Produto,
        on_delete=models.CASCADE,
        db_column="produto_id",
        related_name="lotes",
    )
    numero_lote = models.CharField(max_length=50, db_index=True)
    data_validade = models.DateField(db_index=True)
    data_fabricacao = models.DateField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "lotes"
        ordering = ["data_validade", "id"]

    def __str__(self):
        return f"{self.numero_lote} ({self.data_validade})"


class SaldoEstoque(AuditableModelMixin, models.Model):
    estoque = models.ForeignKey(
        Estoque,
        on_delete=models.CASCADE,
        db_column="estoque_id",
        related_name="saldos",
    )
    produto = models.ForeignKey(
        Produto,
        on_delete=models.CASCADE,
        db_column="produto_id",
        related_name="saldos",
    )
    lote = models.ForeignKey(
        Lote,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="lote_id",
        related_name="saldos",
    )
    quantidade = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0.0"))
    custo_medio = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0.0"))
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "saldos_estoque"
        ordering = ["estoque_id", "produto_id", "id"]


class TipoMovimentacao(models.TextChoices):
    ENTRADA = "ENTRADA", "ENTRADA"
    SAIDA = "SAIDA", "SAIDA"
    DEVOLUCAO = "DEVOLUCAO", "DEVOLUCAO"
    TRANSFERENCIA = "TRANSFERENCIA", "TRANSFERENCIA"
    PERDA = "PERDA", "PERDA"


class MovimentacaoEstoque(AuditableModelMixin, models.Model):
    tipo = models.CharField(max_length=20, choices=TipoMovimentacao.choices)
    data_movimentacao = models.DateTimeField()
    numero_nota_fiscal = models.CharField(max_length=100, null=True, blank=True)
    codigo_pedido = models.CharField(max_length=50, db_index=True, null=True, blank=True)

    setor = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="setor_id",
        related_name="movimentacoes",
    )
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="usuario_id",
        related_name="movimentacoes_estoque",
    )
    fornecedor = models.ForeignKey(
        Fornecedor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="fornecedor_id",
        related_name="movimentacoes",
    )
    nota_fiscal_id = models.IntegerField(null=True, blank=True, db_index=True)
    internacao_id = models.IntegerField(null=True, blank=True, db_index=True)
    atendimento = models.ForeignKey(
        "assistencial.Atendimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="atendimento_id",
        related_name="movimentacoes_estoque",
    )
    prescricao_id = models.IntegerField(null=True, blank=True, db_index=True)
    observacao = models.TextField(null=True, blank=True)

    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "movimentacoes_estoque"
        ordering = ["-data_movimentacao", "-id"]


class MovimentacaoEstoqueItem(AuditableModelMixin, models.Model):
    pedido_item = models.ForeignKey(
        "estoque.PedidoEstoqueItem",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="pedido_item_id",
        related_name="movimentacao_itens",
    )
    movimentacao = models.ForeignKey(
        MovimentacaoEstoque,
        on_delete=models.CASCADE,
        db_column="movimentacao_id",
        related_name="itens",
    )
    produto = models.ForeignKey(
        Produto,
        on_delete=models.PROTECT,
        db_column="produto_id",
        related_name="movimentacoes",
    )
    tipo_dosagem = models.ForeignKey(
        TipoDosagem,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="tipo_dosagem_id",
    )
    dose_solicitada = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    lote = models.ForeignKey(
        Lote,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="lote_id",
    )
    quantidade = models.DecimalField(max_digits=18, decimal_places=6)
    valor_unitario = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0.0"), null=True, blank=True)
    valor_total = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0.0"), null=True, blank=True)

    estoque_origem = models.ForeignKey(
        Estoque,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="estoque_origem_id",
        related_name="itens_saida",
    )
    estoque_destino = models.ForeignKey(
        Estoque,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="estoque_destino_id",
        related_name="itens_entrada",
    )
    movimentacao_origem_item = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="movimentacao_origem_id",
        related_name="devolucoes",
    )

    class Meta:
        db_table = "movimentacoes_estoque_itens"
        ordering = ["id"]


PREFIXO_DISPENSACAO = "PRESC-"


class TipoPedidoEstoque(models.TextChoices):
    SETOR = "SETOR", "SETOR"
    ENTRE_ESTOQUES = "ENTRE_ESTOQUES", "ENTRE_ESTOQUES"
    PRESCRICAO = "PRESCRICAO", "PRESCRICAO"


class StatusPedido(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    VALIDADO = "VALIDADO", "VALIDADO"
    PARCIALMENTE_ATENDIDO = "PARCIALMENTE_ATENDIDO", "PARCIALMENTE_ATENDIDO"
    ATENDIDO = "ATENDIDO", "ATENDIDO"
    CANCELADO = "CANCELADO", "CANCELADO"


class StatusItemPedido(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    ATENDIDO = "ATENDIDO", "ATENDIDO"
    CANCELADO = "CANCELADO", "CANCELADO"


class PedidoEstoque(AuditableModelMixin, models.Model):
    codigo_pedido = models.CharField(max_length=50, unique=True, db_index=True)
    tipo_pedido = models.CharField(
        max_length=20,
        choices=TipoPedidoEstoque.choices,
        default=TipoPedidoEstoque.SETOR,
        db_index=True,
    )
    status = models.CharField(
        max_length=30,
        choices=StatusPedido.choices,
        default=StatusPedido.PENDENTE,
    )
    setor = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="setor_id",
        related_name="pedidos_estoque",
    )
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        db_column="usuario_id",
        related_name="pedidos_estoque",
    )
    estoque_origem = models.ForeignKey(
        Estoque,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="estoque_origem_id",
        related_name="pedidos_origem",
    )
    estoque_destino = models.ForeignKey(
        Estoque,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="estoque_destino_id",
        related_name="pedidos_destino",
    )
    internacao_id = models.IntegerField(null=True, blank=True, db_index=True)
    atendimento = models.ForeignKey(
        "assistencial.Atendimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="atendimento_id",
        related_name="pedidos_estoque",
    )
    prescricao_id = models.IntegerField(null=True, blank=True, db_index=True)
    observacao = models.CharField(max_length=255, null=True, blank=True)
    validado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="validado_por_id",
        related_name="pedidos_estoque_validados",
    )
    validado_em = models.DateTimeField(null=True, blank=True)
    observacao_farmaceutica = models.TextField(null=True, blank=True)

    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "pedidos_estoque"
        ordering = ["-criado_em", "-id"]


class PedidoEstoqueItem(AuditableModelMixin, models.Model):
    diluente_de_item_id = models.IntegerField(null=True, blank=True, db_index=True)
    diluente_de_nome = models.CharField(max_length=255, null=True, blank=True)
    tratamento_id = models.IntegerField(null=True, blank=True, db_index=True)

    pedido = models.ForeignKey(
        PedidoEstoque,
        on_delete=models.CASCADE,
        db_column="pedido_id",
        related_name="itens",
    )
    produto = models.ForeignKey(
        Produto,
        on_delete=models.PROTECT,
        db_column="produto_id",
        related_name="pedidos_itens",
    )
    tipo_dosagem = models.ForeignKey(
        TipoDosagem,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="tipo_dosagem_id",
    )
    dose_solicitada = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    quantidade_solicitada = models.DecimalField(max_digits=18, decimal_places=6)
    quantidade_liberada = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    quantidade_atendida = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0.0"))
    lote = models.ForeignKey(
        Lote,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="lote_id",
    )
    status = models.CharField(
        max_length=20,
        choices=StatusItemPedido.choices,
        default=StatusItemPedido.PENDENTE,
    )

    class Meta:
        db_table = "pedidos_estoque_itens"
        ordering = ["id"]

    @property
    def tratamento_suspenso(self) -> bool:
        return False

    @property
    def tratamento_periodo_encerrado(self) -> bool:
        return getattr(self, "_tratamento_periodo_encerrado", False)

    @tratamento_periodo_encerrado.setter
    def tratamento_periodo_encerrado(self, value: bool):
        self._tratamento_periodo_encerrado = bool(value)
