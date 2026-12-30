from datetime import date, datetime
from decimal import Decimal
from django.db.models import Sum
from rest_framework import serializers

from apps.estoque.models import (
    CategoriaProduto,
    ClassificacaoBalanco,
    Estoque,
    FormaFarmaceutica,
    Fornecedor,
    GrupoFarmacologico,
    Lote,
    Medicamento,
    MedicamentoDosagem,
    MedicamentoViaAdministracao,
    ModalidadeCadastro,
    MovimentacaoEstoque,
    MovimentacaoEstoqueItem,
    PedidoEstoque,
    PedidoEstoqueItem,
    PrincipioAtivo,
    Produto,
    SaldoEstoque,
    StatusCadastro,
    StatusItemPedido,
    StatusPedido,
    TipoDosagem,
    TipoEntradaMaterial,
    TipoMovimentacao,
    TipoPedidoEstoque,
    UnidadeMedida,
    ViaAdministracao,
)


class EstoqueSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=100)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = Estoque
        fields = ["id", "nome", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = Estoque.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este almoxarifado já está cadastrado no sistema.")
        return cleaned


class EstoqueResumoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Estoque
        fields = ["id", "nome"]


class CategoriaProdutoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=100)
    sigla = serializers.CharField(min_length=1, max_length=30)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    categoria_pai_id = serializers.PrimaryKeyRelatedField(
        queryset=CategoriaProduto.objects.all(),
        source="categoria_pai",
        required=False,
        allow_null=True,
        error_messages={"does_not_exist": "Categoria pai não encontrada."},
    )
    almoxarifado_padrao_id = serializers.PrimaryKeyRelatedField(
        queryset=Estoque.objects.all(),
        source="almoxarifado_padrao",
        required=False,
        allow_null=True,
    )

    class Meta:
        model = CategoriaProduto
        fields = [
            "id",
            "nome",
            "sigla",
            "descricao",
            "categoria_pai_id",
            "almoxarifado_padrao_id",
            "rastreia_lote_validade",
            "is_antimicrobiano",
            "is_psicotropico",
            "exige_cadastro_completo",
            "ativo",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = CategoriaProduto.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Esta Categoria de Produto já está cadastrada no sistema.")
        return cleaned

    def validate(self, attrs):
        if self.instance and "categoria_pai" in attrs:
            nova_pai = attrs["categoria_pai"]
            if nova_pai is not None:
                if nova_pai.id == self.instance.id:
                    raise serializers.ValidationError(
                        {"categoria_pai_id": "A categoria pai não pode ser a própria categoria."}
                    )
                # Verifica ciclo nos descendentes
                todas = CategoriaProduto.objects.all()
                filhos_por_pai: dict[int, list[int]] = {}
                for cat in todas:
                    if cat.categoria_pai_id:
                        filhos_por_pai.setdefault(cat.categoria_pai_id, []).append(cat.id)
                visitadas = set()
                pendentes = [self.instance.id]
                while pendentes:
                    atual = pendentes.pop()
                    for filho_id in filhos_por_pai.get(atual, []):
                        if filho_id == nova_pai.id:
                            raise serializers.ValidationError(
                                {
                                    "categoria_pai_id": (
                                        "A categoria pai não pode ser uma subcategoria da própria categoria."
                                    )
                                }
                            )
                        if filho_id not in visitadas:
                            visitadas.add(filho_id)
                            pendentes.append(filho_id)
        return attrs


class CategoriaProdutoResumoSerializer(serializers.ModelSerializer):
    categoria_pai_id = serializers.IntegerField(source="categoria_pai.id", read_only=True, allow_null=True)

    class Meta:
        model = CategoriaProduto
        fields = ["id", "nome", "sigla", "categoria_pai_id", "exige_cadastro_completo"]


class UnidadeMedidaSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=50)
    sigla = serializers.CharField(min_length=1, max_length=10)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = UnidadeMedida
        fields = ["id", "nome", "sigla", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_sigla(self, value):
        cleaned = value.strip()
        qs = UnidadeMedida.objects.filter(sigla__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Esta sigla de unidade de medida já está cadastrada.")
        return cleaned


class UnidadeMedidaResumoSerializer(serializers.ModelSerializer):
    class Meta:
        model = UnidadeMedida
        fields = ["id", "nome", "sigla"]


class FormaFarmaceuticaSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=100)

    class Meta:
        model = FormaFarmaceutica
        fields = ["id", "nome", "permite_reconstituicao", "ativo"]
        read_only_fields = ["id"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = FormaFarmaceutica.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Esta forma farmacêutica já está cadastrada.")
        return cleaned


class GrupoFarmacologicoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=100)

    class Meta:
        model = GrupoFarmacologico
        fields = ["id", "nome", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = GrupoFarmacologico.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este grupo farmacológico já está cadastrado.")
        return cleaned


class PrincipioAtivoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=150)
    classe_terapeutica = serializers.CharField(max_length=150, required=False, allow_null=True, allow_blank=True)
    descricao = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    status = serializers.BooleanField(required=False, default=True)
    ativo = serializers.BooleanField(source="status", read_only=True)

    class Meta:
        model = PrincipioAtivo
        fields = [
            "id",
            "nome",
            "classe_terapeutica",
            "descricao",
            "status",
            "ativo",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = ["id", "ativo", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = PrincipioAtivo.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este princípio ativo já está cadastrado.")
        return cleaned

    def validate_classe_terapeutica(self, value):
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    def validate_descricao(self, value):
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class TipoDosagemSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=100)

    class Meta:
        model = TipoDosagem
        fields = ["id", "nome", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = TipoDosagem.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este tipo de dosagem já está cadastrado.")
        return cleaned


class ViaAdministracaoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=200)
    classificacao_balanco = serializers.ChoiceField(
        choices=ClassificacaoBalanco.choices,
        required=False,
        allow_null=True,
    )

    class Meta:
        model = ViaAdministracao
        fields = [
            "id",
            "nome",
            "ativo",
            "habilita_diluicao",
            "aplica_balanco",
            "classificacao_balanco",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = ViaAdministracao.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Esta via de administração já está cadastrada.")
        return cleaned

    def validate(self, attrs):
        aplica = attrs.get("aplica_balanco", self.instance.aplica_balanco if self.instance else False)
        classif = attrs.get(
            "classificacao_balanco",
            self.instance.classificacao_balanco if self.instance else None,
        )
        if not aplica:
            attrs["classificacao_balanco"] = None
        elif not classif:
            raise serializers.ValidationError(
                {"classificacao_balanco": "Informe a classificação no balanço hídrico (GANHO, PERDA ou AMBOS)."}
            )
        return attrs


class FornecedorSerializer(serializers.ModelSerializer):
    razao_social = serializers.CharField(min_length=2, max_length=255)
    cnpj = serializers.CharField(max_length=20)

    class Meta:
        model = Fornecedor
        fields = [
            "id",
            "razao_social",
            "nome_fantasia",
            "cnpj",
            "telefone",
            "email",
            "ativo",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_razao_social(self, value):
        cleaned = value.strip()
        qs = Fornecedor.objects.filter(razao_social__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Esta razão social já está cadastrada.")
        return cleaned

    def validate_cnpj(self, value):
        digits = "".join(filter(str.isdigit, str(value or "")))
        if len(digits) != 14:
            raise serializers.ValidationError("O CNPJ deve conter 14 dígitos.")
        qs = Fornecedor.objects.filter(cnpj=digits)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este CNPJ já está cadastrado.")
        return digits


class ProdutoResponseSerializer(serializers.ModelSerializer):
    unidade_id = serializers.IntegerField(source="unidade.id", read_only=True)
    categoria_id = serializers.IntegerField(source="categoria.id", read_only=True)
    estoque_padrao_id = serializers.IntegerField(source="estoque_padrao.id", read_only=True, allow_null=True)

    unidade = UnidadeMedidaResumoSerializer(read_only=True)
    unidade_nome = serializers.CharField(read_only=True)
    categoria = CategoriaProdutoSerializer(read_only=True)
    estoque_padrao = EstoqueSerializer(read_only=True)

    is_antimicrobiano = serializers.BooleanField(read_only=True)
    is_psicotropico = serializers.BooleanField(read_only=True)
    estoque_atual = serializers.DecimalField(max_digits=18, decimal_places=6, read_only=True)

    class Meta:
        model = Produto
        fields = [
            "id",
            "nome",
            "unidade_id",
            "valor_unitario",
            "categoria_id",
            "codigo_procedimento_sus",
            "codigo_barras",
            "is_alto_custo",
            "gerenciado_por",
            "estoque_padrao_id",
            "ativo",
            "status_cadastro",
            "is_antimicrobiano",
            "is_psicotropico",
            "estoque_atual",
            "unidade",
            "unidade_nome",
            "categoria",
            "estoque_padrao",
            "criado_em",
            "atualizado_em",
        ]


class ProdutoWriteSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=150)
    unidade_id = serializers.PrimaryKeyRelatedField(
        queryset=UnidadeMedida.objects.all(),
        source="unidade",
        error_messages={"does_not_exist": "Unidade de medida não encontrada."},
    )
    categoria_id = serializers.PrimaryKeyRelatedField(
        queryset=CategoriaProduto.objects.all(),
        source="categoria",
        error_messages={"does_not_exist": "Categoria de produto não encontrada."},
    )
    estoque_padrao_id = serializers.PrimaryKeyRelatedField(
        queryset=Estoque.objects.all(),
        source="estoque_padrao",
        required=False,
        allow_null=True,
        error_messages={"does_not_exist": "Almoxarifado padrão informado não encontrado."},
    )
    valor_unitario = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0.000001"))

    class Meta:
        model = Produto
        fields = [
            "nome",
            "unidade_id",
            "valor_unitario",
            "categoria_id",
            "codigo_procedimento_sus",
            "codigo_barras",
            "is_alto_custo",
            "gerenciado_por",
            "estoque_padrao_id",
            "ativo",
        ]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = Produto.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este produto já está cadastrado no sistema.")
        return cleaned

    def _exige_cadastro_completo(self, categoria: CategoriaProduto) -> bool:
        visitadas = set()
        atual = categoria
        while atual is not None and atual.id not in visitadas:
            visitadas.add(atual.id)
            if atual.exige_cadastro_completo:
                return True
            atual = atual.categoria_pai
        return False

    def create(self, validated_data):
        categoria = validated_data["categoria"]
        gerenciado_por = validated_data.get("gerenciado_por")
        exige = gerenciado_por == ModalidadeCadastro.NUTRICAO or self._exige_cadastro_completo(categoria)
        validated_data["status_cadastro"] = StatusCadastro.PENDENTE if exige else StatusCadastro.COMPLETO
        return Produto.objects.create(**validated_data)

    def update(self, instance: Produto, validated_data):
        for attr, val in validated_data.items():
            setattr(instance, attr, val)

        exige = self._exige_cadastro_completo(instance.categoria)
        if instance.gerenciado_por == ModalidadeCadastro.NUTRICAO:
            has_dieta = hasattr(instance, "dieta") and instance.dieta is not None
            instance.status_cadastro = StatusCadastro.COMPLETO if has_dieta else StatusCadastro.PENDENTE
        elif exige:
            has_med = hasattr(instance, "medicamento") and instance.medicamento is not None
            if not has_med:
                instance.status_cadastro = StatusCadastro.PENDENTE
        else:
            instance.status_cadastro = StatusCadastro.COMPLETO

        instance.save()
        return instance


class ProdutoMedicamentoResumoSerializer(serializers.ModelSerializer):
    is_antimicrobiano = serializers.BooleanField(read_only=True)
    is_psicotropico = serializers.BooleanField(read_only=True)

    class Meta:
        model = Produto
        fields = ["id", "nome", "is_antimicrobiano", "is_psicotropico"]


class MedicamentoDosagemResponseSerializer(serializers.ModelSerializer):
    medicamento_id = serializers.IntegerField(source="medicamento.id", read_only=True)
    tipo_dosagem_id = serializers.IntegerField(source="tipo_dosagem.id", read_only=True)
    tipo_dosagem = TipoDosagemSerializer(read_only=True)

    class Meta:
        model = MedicamentoDosagem
        fields = ["id", "medicamento_id", "tipo_dosagem_id", "fator_conversao", "tipo_dosagem"]


class MedicamentoViaAdministracaoResponseSerializer(serializers.ModelSerializer):
    medicamento_id = serializers.IntegerField(source="medicamento.id", read_only=True)
    via_administracao_id = serializers.IntegerField(source="via_administracao.id", read_only=True)
    via_administracao = ViaAdministracaoSerializer(read_only=True)

    class Meta:
        model = MedicamentoViaAdministracao
        fields = ["id", "medicamento_id", "via_administracao_id", "via_administracao"]


class DiluenteResponseSerializer(serializers.ModelSerializer):
    produto_id = serializers.IntegerField(source="produto.id", read_only=True)
    produto = ProdutoMedicamentoResumoSerializer(read_only=True)
    dosagens = MedicamentoDosagemResponseSerializer(many=True, read_only=True)

    class Meta:
        model = Medicamento
        fields = ["id", "produto_id", "is_diluente", "nome", "produto", "dosagens"]


class MedicamentoResponseSerializer(serializers.ModelSerializer):
    produto_id = serializers.IntegerField(source="produto.id", read_only=True)
    grupo_terapeutico_id = serializers.IntegerField(source="grupo_terapeutico.id", read_only=True, allow_null=True)
    forma_farmaceutica_id = serializers.IntegerField(
        source="forma_farmaceutica_ref.id", read_only=True, allow_null=True
    )
    solvente_reconstituicao_id = serializers.IntegerField(
        source="solvente_reconstituicao.id", read_only=True, allow_null=True
    )
    forma_farmaceutica = serializers.CharField(read_only=True, allow_null=True)
    solvente_reconstituicao = DiluenteResponseSerializer(read_only=True)
    diluentes = DiluenteResponseSerializer(many=True, read_only=True)
    produto = ProdutoMedicamentoResumoSerializer(read_only=True)
    grupo_terapeutico = GrupoFarmacologicoSerializer(read_only=True)
    principios_ativos = PrincipioAtivoSerializer(many=True, read_only=True)
    dosagens = MedicamentoDosagemResponseSerializer(many=True, read_only=True)
    vias_administracao = MedicamentoViaAdministracaoResponseSerializer(many=True, read_only=True)

    class Meta:
        model = Medicamento
        fields = [
            "id",
            "produto_id",
            "permite_diluicao",
            "is_solucao_base",
            "is_diluente",
            "sigla",
            "codigo_barras",
            "material_referencia",
            "descricao_etiqueta",
            "nome",
            "fabricante",
            "grupo_terapeutico_id",
            "apresentacao",
            "concentracao",
            "etiqueta_frasco",
            "etiqueta_seringa",
            "tipo_apresentacao",
            "forma_farmaceutica_id",
            "forma_farmaceutica",
            "exige_reconstituicao",
            "volume_reconstituicao",
            "concentracao_resultante_reconstituicao",
            "solvente_reconstituicao_id",
            "solvente_reconstituicao",
            "potencia",
            "composicao",
            "descricao",
            "is_alta_vigilancia",
            "is_dupla_checagem",
            "is_refrigerado",
            "is_fotossensivel",
            "is_padronizado",
            "permite_dose_fracionada",
            "gera_dispensacao",
            "permite_prescricao_ambulatorial",
            "dose_maxima_mg_kg",
            "validade_dias",
            "condicoes_armazenamento",
            "avisos_clinicos",
            "detalhes_json",
            "diluentes",
            "produto",
            "grupo_terapeutico",
            "principios_ativos",
            "dosagens",
            "vias_administracao",
            "criado_em",
            "atualizado_em",
        ]


class MedicamentoDosagemInputSerializer(serializers.Serializer):
    tipo_dosagem_id = serializers.IntegerField()
    fator_conversao = serializers.DecimalField(
        max_digits=18,
        decimal_places=6,
        min_value=Decimal("0.000001"),
        required=False,
        default=Decimal("1.0"),
    )


class MedicamentoViaInputSerializer(serializers.Serializer):
    via_administracao_id = serializers.IntegerField()


class LoteSerializer(serializers.ModelSerializer):
    produto_id = serializers.IntegerField(source="produto.id", read_only=True)

    class Meta:
        model = Lote
        fields = ["id", "produto_id", "numero_lote", "data_validade", "data_fabricacao", "criado_em"]


class SaldoEstoqueSerializer(serializers.ModelSerializer):
    estoque_id = serializers.IntegerField(source="estoque.id", read_only=True)
    produto_id = serializers.IntegerField(source="produto.id", read_only=True)
    lote_id = serializers.IntegerField(source="lote.id", read_only=True, allow_null=True)
    estoque = EstoqueResumoSerializer(read_only=True)
    produto = serializers.SerializerMethodField()
    lote = LoteSerializer(read_only=True)

    class Meta:
        model = SaldoEstoque
        fields = [
            "id",
            "estoque_id",
            "produto_id",
            "lote_id",
            "quantidade",
            "custo_medio",
            "atualizado_em",
            "estoque",
            "produto",
            "lote",
        ]

    def get_produto(self, obj):
        if not obj.produto_id:
            return None
        return {
            "id": obj.produto.id,
            "nome": obj.produto.nome,
            "unidade": UnidadeMedidaResumoSerializer(obj.produto.unidade).data if obj.produto.unidade_id else None,
        }


class LoteInfoInputSerializer(serializers.Serializer):
    numero_lote = serializers.CharField(max_length=50)
    data_validade = serializers.DateField()
    data_fabricacao = serializers.DateField(required=False, allow_null=True)


class MovimentacaoEstoqueItemInputSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    produto_id = serializers.IntegerField(min_value=1)
    quantidade = serializers.DecimalField(
        max_digits=18, decimal_places=6, min_value=Decimal("0"), required=False, default=Decimal("0")
    )
    valor_unitario = serializers.DecimalField(
        max_digits=18, decimal_places=6, min_value=Decimal("0"), required=False, allow_null=True
    )
    lote_id = serializers.IntegerField(required=False, allow_null=True)
    estoque_origem_id = serializers.IntegerField(required=False, allow_null=True)
    estoque_destino_id = serializers.IntegerField(required=False, allow_null=True)
    movimentacao_origem_id = serializers.IntegerField(required=False, allow_null=True)
    tipo_dosagem_id = serializers.IntegerField(required=False, allow_null=True)
    dose_solicitada = serializers.DecimalField(
        max_digits=18, decimal_places=6, required=False, allow_null=True
    )
    lote_info = LoteInfoInputSerializer(required=False, allow_null=True)
    unidade_entrada_id = serializers.IntegerField(required=False, allow_null=True)
    quantidade_embalagem = serializers.DecimalField(
        max_digits=18, decimal_places=6, min_value=Decimal("0.000001"), required=False, allow_null=True
    )
    fator_conversao_entrada = serializers.DecimalField(
        max_digits=18, decimal_places=6, min_value=Decimal("0.000001"), required=False, allow_null=True
    )


class MovimentacaoEstoqueCreateSerializer(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=TipoMovimentacao.choices)
    tipo_entrada = serializers.ChoiceField(choices=TipoEntradaMaterial.choices, required=False, allow_null=True)
    setor_id = serializers.IntegerField(required=False, allow_null=True)
    data_movimentacao = serializers.DateTimeField(required=False, allow_null=True)
    numero_nota_fiscal = serializers.CharField(max_length=100, required=False, allow_null=True, allow_blank=True)
    fornecedor_id = serializers.IntegerField(required=False, allow_null=True)
    nota_fiscal_id = serializers.IntegerField(required=False, allow_null=True)
    codigo_pedido = serializers.CharField(max_length=50, required=False, allow_null=True, allow_blank=True)
    internacao_id = serializers.IntegerField(required=False, allow_null=True)
    atendimento_id = serializers.IntegerField(required=False, allow_null=True)
    prescricao_id = serializers.IntegerField(required=False, allow_null=True)
    observacao = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    itens = MovimentacaoEstoqueItemInputSerializer(many=True)


class MovimentacaoEstoqueUpdateSerializer(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=TipoMovimentacao.choices, required=False)
    tipo_entrada = serializers.ChoiceField(choices=TipoEntradaMaterial.choices, required=False, allow_null=True)
    setor_id = serializers.IntegerField(required=False, allow_null=True)
    data_movimentacao = serializers.DateTimeField(required=False, allow_null=True)
    numero_nota_fiscal = serializers.CharField(max_length=100, required=False, allow_null=True, allow_blank=True)
    fornecedor_id = serializers.IntegerField(required=False, allow_null=True)
    nota_fiscal_id = serializers.IntegerField(required=False, allow_null=True)
    codigo_pedido = serializers.CharField(max_length=50, required=False, allow_null=True, allow_blank=True)
    internacao_id = serializers.IntegerField(required=False, allow_null=True)
    atendimento_id = serializers.IntegerField(required=False, allow_null=True)
    observacao = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    itens = MovimentacaoEstoqueItemInputSerializer(many=True, required=False, allow_null=True)


class DevolucaoItemInputSerializer(serializers.Serializer):
    movimentacao_origem_id = serializers.IntegerField(min_value=1)
    quantidade = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0.000001"))


class DevolucaoCreateSerializer(serializers.Serializer):
    itens = DevolucaoItemInputSerializer(many=True)
    observacao = serializers.CharField(required=False, allow_null=True, allow_blank=True, max_length=500)


class MovimentacaoEstoqueItemDetalheSerializer(serializers.ModelSerializer):
    editavel = serializers.SerializerMethodField()
    motivo_bloqueio_edicao = serializers.SerializerMethodField()
    movimentacao_id = serializers.IntegerField(source="movimentacao.id", read_only=True)
    produto_id = serializers.IntegerField(source="produto.id", read_only=True)
    lote_id = serializers.IntegerField(source="lote.id", read_only=True, allow_null=True)
    estoque_origem_id = serializers.IntegerField(source="estoque_origem.id", read_only=True, allow_null=True)
    estoque_destino_id = serializers.IntegerField(source="estoque_destino.id", read_only=True, allow_null=True)
    tipo_dosagem_id = serializers.IntegerField(source="tipo_dosagem.id", read_only=True, allow_null=True)
    unidade_entrada_id = serializers.IntegerField(source="unidade_entrada.id", read_only=True, allow_null=True)

    produto = serializers.SerializerMethodField()
    lote = LoteSerializer(read_only=True)
    estoque_origem = EstoqueResumoSerializer(read_only=True)
    estoque_destino = EstoqueResumoSerializer(read_only=True)
    tipo_dosagem = serializers.SerializerMethodField()
    unidade_entrada = UnidadeMedidaResumoSerializer(read_only=True)

    class Meta:
        model = MovimentacaoEstoqueItem
        fields = [
            "id",
            "editavel",
            "motivo_bloqueio_edicao",
            "movimentacao_id",
            "produto_id",
            "quantidade",
            "lote_id",
            "estoque_origem_id",
            "estoque_destino_id",
            "tipo_dosagem_id",
            "dose_solicitada",
            "valor_unitario",
            "valor_total",
            "unidade_entrada_id",
            "unidade_entrada",
            "quantidade_embalagem",
            "fator_conversao_entrada",
            "produto",
            "lote",
            "estoque_origem",
            "estoque_destino",
            "tipo_dosagem",
        ]

    def get_produto(self, obj):
        if not obj.produto_id:
            return None
        p = obj.produto
        return {
            "id": p.id,
            "nome": p.nome,
            "unidade": UnidadeMedidaResumoSerializer(p.unidade).data if p.unidade_id else None,
        }

    def get_editavel(self, obj):
        motivos = self.context.get("bloqueios_edicao")
        return obj.pk not in motivos if motivos is not None else None

    def get_motivo_bloqueio_edicao(self, obj):
        return (self.context.get("bloqueios_edicao") or {}).get(obj.pk)

    def get_tipo_dosagem(self, obj):
        if not obj.tipo_dosagem_id:
            return None
        return {"id": obj.tipo_dosagem.id, "nome": obj.tipo_dosagem.nome}


class MovimentacaoEstoqueDetalheSerializer(serializers.ModelSerializer):
    setor_id = serializers.IntegerField(source="setor.id", read_only=True, allow_null=True)
    fornecedor_id = serializers.IntegerField(source="fornecedor.id", read_only=True, allow_null=True)
    atendimento_id = serializers.IntegerField(source="atendimento.id", read_only=True, allow_null=True)
    usuario_id = serializers.IntegerField(source="usuario.id", read_only=True, allow_null=True)

    itens = MovimentacaoEstoqueItemDetalheSerializer(many=True, read_only=True)
    setor = serializers.SerializerMethodField()
    usuario = serializers.SerializerMethodField()
    fornecedor = serializers.SerializerMethodField()
    atendimento = serializers.SerializerMethodField()

    class Meta:
        model = MovimentacaoEstoque
        fields = [
            "id",
            "tipo",
            "tipo_entrada",
            "setor_id",
            "data_movimentacao",
            "numero_nota_fiscal",
            "fornecedor_id",
            "nota_fiscal_id",
            "codigo_pedido",
            "internacao_id",
            "atendimento_id",
            "prescricao_id",
            "observacao",
            "usuario_id",
            "criado_em",
            "atualizado_em",
            "itens",
            "setor",
            "usuario",
            "fornecedor",
            "atendimento",
        ]

    def get_setor(self, obj):
        return {"id": obj.setor.id, "nome": obj.setor.nome} if obj.setor_id else None

    def get_usuario(self, obj):
        return {"id": obj.usuario.id, "nome": obj.usuario.nome} if obj.usuario_id else None

    def get_fornecedor(self, obj):
        return {"id": obj.fornecedor.id, "razao_social": obj.fornecedor.razao_social} if obj.fornecedor_id else None

    def get_atendimento(self, obj):
        if not obj.atendimento_id:
            return None
        a = obj.atendimento
        return {
            "id": a.id,
            "num_ficha": a.num_ficha,
            "paciente": (
                {"id": a.paciente.id, "nome": a.paciente.nome, "numero_prontuario": a.paciente.numero_prontuario}
                if a.paciente_id
                else None
            ),
        }


class PedidoEstoqueItemCreateSerializer(serializers.Serializer):
    diluente_de_item_id = serializers.IntegerField(required=False, allow_null=True)
    diluente_de_nome = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    tratamento_id = serializers.IntegerField(required=False, allow_null=True)
    produto_id = serializers.IntegerField(min_value=1)
    quantidade_solicitada = serializers.DecimalField(
        max_digits=18, decimal_places=6, min_value=Decimal("0"), required=False, default=Decimal("0")
    )
    lote_id = serializers.IntegerField(required=False, allow_null=True)
    tipo_dosagem_id = serializers.IntegerField(required=False, allow_null=True)
    dose_solicitada = serializers.DecimalField(max_digits=18, decimal_places=6, required=False, allow_null=True)


class PedidoEstoqueCreateSerializer(serializers.Serializer):
    tipo_pedido = serializers.ChoiceField(choices=TipoPedidoEstoque.choices, required=False, allow_null=True)
    setor_id = serializers.IntegerField(required=False, allow_null=True)
    estoque_origem_id = serializers.IntegerField(required=False, allow_null=True)
    estoque_destino_id = serializers.IntegerField(required=False, allow_null=True)
    internacao_id = serializers.IntegerField(required=False, allow_null=True)
    atendimento_id = serializers.IntegerField(required=False, allow_null=True)
    prescricao_id = serializers.IntegerField(required=False, allow_null=True)
    observacao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    itens = PedidoEstoqueItemCreateSerializer(many=True)


class PedidoEstoqueItemUpdateSerializer(serializers.Serializer):
    quantidade_atendida = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0"))
    lote_id = serializers.IntegerField(required=False, allow_null=True)
    status = serializers.ChoiceField(choices=StatusItemPedido.choices, default=StatusItemPedido.ATENDIDO)


class PedidoEstoqueFinalizarItemSerializer(serializers.Serializer):
    item_id = serializers.IntegerField(min_value=1)
    quantidade_atendida = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0"))
    lote_id = serializers.IntegerField(required=False, allow_null=True)
    estoque_origem_id = serializers.IntegerField(required=False, allow_null=True)


class PedidoEstoqueFinalizarSerializer(serializers.Serializer):
    itens = PedidoEstoqueFinalizarItemSerializer(many=True, required=False, allow_null=True)


class PedidoEstoqueItemDetalheSerializer(serializers.ModelSerializer):
    pedido_id = serializers.IntegerField(source="pedido.id", read_only=True)
    produto_id = serializers.IntegerField(source="produto.id", read_only=True)
    lote_id = serializers.IntegerField(source="lote.id", read_only=True, allow_null=True)
    tipo_dosagem_id = serializers.IntegerField(source="tipo_dosagem.id", read_only=True, allow_null=True)
    tratamento_suspenso = serializers.SerializerMethodField()
    tratamento_periodo_encerrado = serializers.SerializerMethodField()

    produto = serializers.SerializerMethodField()
    lote = LoteSerializer(read_only=True)
    tipo_dosagem = serializers.SerializerMethodField()
    tratamento_dia = serializers.SerializerMethodField()
    tratamento_duracao = serializers.SerializerMethodField()
    quantidade_devolvida = serializers.SerializerMethodField()

    class Meta:
        model = PedidoEstoqueItem
        fields = [
            "id",
            "pedido_id",
            "produto_id",
            "diluente_de_item_id",
            "diluente_de_nome",
            "tratamento_id",
            "tratamento_dia",
            "tratamento_duracao",
            "tratamento_suspenso",
            "tratamento_periodo_encerrado",
            "quantidade_solicitada",
            "quantidade_liberada",
            "quantidade_atendida",
            "quantidade_devolvida",
            "lote_id",
            "tipo_dosagem_id",
            "dose_solicitada",
            "status",
            "produto",
            "lote",
            "tipo_dosagem",
        ]

    def get_tratamento_dia(self, obj):
        trat = self._get_tratamento(obj)
        if not trat:
            return None
        return min(trat.dia_atual, trat.duracao_prevista_dias)

    def get_tratamento_duracao(self, obj):
        trat = self._get_tratamento(obj)
        return trat.duracao_prevista_dias if trat else None

    def get_quantidade_devolvida(self, obj):
        from django.db.models import Q

        filtro_origem = Q(movimentacao_origem_item__pedido_item_id=obj.id)
        if obj.pedido_id and obj.pedido and obj.pedido.codigo_pedido:
            q_fallback = Q(
                movimentacao_origem_item__pedido_item_id__isnull=True,
                movimentacao_origem_item__movimentacao__codigo_pedido=obj.pedido.codigo_pedido,
                produto_id=obj.produto_id,
            )
            if obj.lote_id:
                q_fallback &= Q(lote_id=obj.lote_id)
            filtro_origem |= q_fallback

        total = (
            MovimentacaoEstoqueItem.objects.filter(
                filtro_origem,
                movimentacao__tipo=TipoMovimentacao.DEVOLUCAO,
            ).aggregate(total=Sum("quantidade"))["total"]
            or Decimal("0")
        )
        return float(total)

    def _get_tratamento(self, obj):
        if not obj.tratamento_id:
            return None
        cache_attr = "_tratamento_cache"
        if not hasattr(obj, cache_attr):
            from apps.internacao.models import TratamentoAntimicrobiano
            from apps.internacao.services import TratamentoAntimicrobianoService
            TratamentoAntimicrobianoService.suspender_vencidos(tratamento_id=obj.tratamento_id)
            setattr(obj, cache_attr, TratamentoAntimicrobiano.objects.filter(id=obj.tratamento_id).first())
        return getattr(obj, cache_attr)

    def get_tratamento_suspenso(self, obj):
        trat = self._get_tratamento(obj)
        if not trat:
            return False
        from apps.internacao.models import StatusTratamentoAntimicrobiano
        return trat.status == StatusTratamentoAntimicrobiano.SUSPENSO or trat.suspenso_em is not None

    def get_tratamento_periodo_encerrado(self, obj):
        trat = self._get_tratamento(obj)
        if not trat:
            return False
        from django.utils import timezone
        from apps.internacao.models import Prescricao, PrescricaoStatus, StatusInternacao, StatusTratamentoAntimicrobiano
        if trat.status == StatusTratamentoAntimicrobiano.CONCLUIDO:
            return True
        if obj.pedido and obj.pedido.prescricao_id:
            presc = Prescricao.objects.select_related("internacao").filter(id=obj.pedido.prescricao_id).first()
            if not presc:
                return True
            if presc.status != PrescricaoStatus.ATIVA:
                return True
            if presc.vigencia_fim and presc.vigencia_fim <= timezone.now():
                return True
            if presc.internacao and presc.internacao.status != StatusInternacao.ATIVA:
                return True
        return False

    def get_produto(self, obj):
        if not obj.produto_id:
            return None
        p = obj.produto
        from apps.estoque.services import ProdutoEstoqueHelper
        regras = ProdutoEstoqueHelper.regras_categoria_produto(p)
        return {
            "id": p.id,
            "nome": p.nome,
            "is_antimicrobiano": bool(regras.get("is_antimicrobiano", False) or p.is_antimicrobiano),
            "is_psicotropico": bool(regras.get("is_psicotropico", False) or p.is_psicotropico),
            "unidade": UnidadeMedidaResumoSerializer(p.unidade).data if p.unidade_id else None,
            "categoria": CategoriaProdutoResumoSerializer(p.categoria).data if p.categoria_id else None,
            "valor_unitario": p.valor_unitario,
        }

    def get_tipo_dosagem(self, obj):
        return {"id": obj.tipo_dosagem.id, "nome": obj.tipo_dosagem.nome} if obj.tipo_dosagem_id else None


class PedidoEstoqueItemValidarFarmaciaSerializer(serializers.Serializer):
    item_id = serializers.IntegerField()
    quantidade_liberada = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0"))


class PedidoEstoqueValidarFarmaciaSerializer(serializers.Serializer):
    itens = PedidoEstoqueItemValidarFarmaciaSerializer(many=True)
    observacao_farmaceutica = serializers.CharField(required=False, allow_null=True, allow_blank=True)


class PedidoEstoqueDetalheSerializer(serializers.ModelSerializer):
    setor_id = serializers.IntegerField(source="setor.id", read_only=True, allow_null=True)
    estoque_origem_id = serializers.IntegerField(source="estoque_origem.id", read_only=True, allow_null=True)
    estoque_destino_id = serializers.IntegerField(source="estoque_destino.id", read_only=True, allow_null=True)
    atendimento_id = serializers.IntegerField(source="atendimento.id", read_only=True, allow_null=True)
    usuario_id = serializers.IntegerField(source="usuario.id", read_only=True)
    validado_por_id = serializers.IntegerField(source="validado_por.id", read_only=True, allow_null=True)

    itens = PedidoEstoqueItemDetalheSerializer(many=True, read_only=True)
    setor = serializers.SerializerMethodField()
    usuario = serializers.SerializerMethodField()
    validado_por = serializers.SerializerMethodField()
    estoque_origem = EstoqueResumoSerializer(read_only=True)
    estoque_destino = EstoqueResumoSerializer(read_only=True)
    internacao = serializers.SerializerMethodField()
    atendimento = serializers.SerializerMethodField()
    prescricao = serializers.SerializerMethodField()
    posologias = serializers.SerializerMethodField()

    class Meta:
        model = PedidoEstoque
        fields = [
            "id",
            "codigo_pedido",
            "tipo_pedido",
            "status",
            "setor_id",
            "estoque_origem_id",
            "estoque_destino_id",
            "internacao_id",
            "atendimento_id",
            "prescricao_id",
            "observacao",
            "observacao_farmaceutica",
            "usuario_id",
            "validado_por_id",
            "validado_em",
            "criado_em",
            "atualizado_em",
            "itens",
            "setor",
            "usuario",
            "validado_por",
            "estoque_origem",
            "estoque_destino",
            "internacao",
            "atendimento",
            "prescricao",
            "posologias",
        ]

    def get_setor(self, obj):
        return {"id": obj.setor.id, "nome": obj.setor.nome} if obj.setor_id else None

    def get_usuario(self, obj):
        return {"id": obj.usuario.id, "nome": obj.usuario.nome} if obj.usuario_id else None

    def get_validado_por(self, obj):
        return {"id": obj.validado_por.id, "nome": obj.validado_por.nome} if obj.validado_por_id else None

    def get_internacao(self, obj):
        if not obj.internacao_id:
            return None
        from apps.internacao.models import Internacao
        intn = (
            Internacao.objects.select_related("paciente", "leito", "setor")
            .filter(id=obj.internacao_id)
            .first()
        )
        if not intn:
            return None
        return {
            "id": intn.id,
            "num_ficha": intn.num_ficha,
            "paciente": (
                {
                    "id": intn.paciente.id,
                    "nome": intn.paciente.nome,
                    "numero_prontuario": intn.paciente.numero_prontuario,
                }
                if intn.paciente_id
                else None
            ),
            "leito": {"id": intn.leito.id, "numero": intn.leito.numero} if intn.leito_id else None,
            "setor": {"id": intn.setor.id, "nome": intn.setor.nome} if intn.setor_id else None,
        }

    def get_prescricao(self, obj):
        if not obj.prescricao_id:
            return None
        from apps.internacao.models import Prescricao
        presc = Prescricao.objects.select_related("profissional").filter(id=obj.prescricao_id).first()
        if not presc:
            return None
        return {
            "id": presc.id,
            "profissional": (
                {"id": presc.profissional.id, "nome": presc.profissional.nome}
                if presc.profissional_id
                else None
            ),
        }

    def get_atendimento(self, obj):
        if not obj.atendimento_id:
            return None
        a = obj.atendimento
        return {
            "id": a.id,
            "num_ficha": a.num_ficha,
            "paciente": (
                {"id": a.paciente.id, "nome": a.paciente.nome, "numero_prontuario": a.paciente.numero_prontuario}
                if a.paciente_id
                else None
            ),
        }

    def get_posologias(self, obj):
        if hasattr(obj, "_posologias"):
            return obj._posologias
        if not obj.prescricao_id:
            return []

        from apps.internacao.models import ItemTipoPrescricao, PrescricaoItem

        produtos = {str(item.produto_id): item.produto for item in obj.itens.select_related("produto").all() if item.produto_id}
        if not produtos:
            return []

        itens = (
            PrescricaoItem.objects.filter(
                prescricao_id=obj.prescricao_id,
                item_tipo__in=[
                    ItemTipoPrescricao.MEDICACAO,
                    ItemTipoPrescricao.SORO,
                    ItemTipoPrescricao.INALACAO,
                    ItemTipoPrescricao.DIETA,
                    ItemTipoPrescricao.DIETA_ENTERAL,
                ],
            )
            .order_by("ordem", "id")
        )
        posologias = []
        for item in itens:
            detalhes = item.detalhes_json or {}
            if item.item_tipo == ItemTipoPrescricao.INALACAO:
                drogas = detalhes.get("drogas_selecionadas_inalacao") or detalhes.get("drogasSelecionadasInalacao") or []
                doses = [
                    (droga.get("produto_id") or droga.get("id"), droga.get("dosagem"), droga.get("tipo_dosagem"))
                    for droga in drogas
                    if isinstance(droga, dict)
                ]
            else:
                doses = [
                    (
                        item.produto_id,
                        detalhes.get("dose_quantidade") or detalhes.get("doseQuantidade") or detalhes.get("dose"),
                        detalhes.get("dose_unidade") or detalhes.get("doseUnidade"),
                    )
                ]
                if item.item_tipo == ItemTipoPrescricao.SORO:
                    for comp in detalhes.get("componentes_solucao") or []:
                        if isinstance(comp, dict):
                            doses.append((comp.get("produto_id"), comp.get("dose_quantidade"), comp.get("dose_unidade")))

            for produto_id, dosagem, tipo_dosagem in doses:
                produto = produtos.get(str(produto_id))
                if produto is None:
                    continue
                posologias.append(
                    {
                        "produto_id": produto.id,
                        "produto_nome": produto.nome,
                        "dosagem": str(dosagem) if dosagem is not None else None,
                        "tipo_dosagem": tipo_dosagem,
                        "via": detalhes.get("via_administracao") or detalhes.get("via"),
                        "frequencia": detalhes.get("frequencia_original") or detalhes.get("frequencia"),
                        "se_necessario": bool(
                            detalhes.get("se_necessario")
                            or detalhes.get("a_criterio_medico")
                            or "ACM" in str(detalhes.get("frequencia_original") or detalhes.get("frequencia") or "").upper()
                            or "CRITERIO" in str(detalhes.get("frequencia_original") or detalhes.get("frequencia") or "").upper()
                            or "CRITÉRIO" in str(detalhes.get("frequencia_original") or detalhes.get("frequencia") or "").upper()
                        ),
                        "observacoes": detalhes.get("orientacao") or detalhes.get("orientacao_original"),
                    }
                )
        return posologias
