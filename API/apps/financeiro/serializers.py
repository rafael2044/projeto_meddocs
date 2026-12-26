from datetime import date
from decimal import Decimal
from rest_framework import serializers

from apps.accounts.models import Profissional, Setor
from apps.assistencial.models import TipoAgendamento
from apps.estoque.models import Fornecedor
from apps.financeiro.models import (
    ApuracaoContratoProfissional,
    BeneficiarioFinanceiro,
    Boleto,
    CategoriaDespesa,
    ContaPagar,
    ContaPagarRateio,
    ContratoProfissional,
    ExecucaoRecorrenciasFinanceiras,
    FaturamentoAtendimento,
    FaturamentoAtendimentoItem,
    NotaFiscal,
    PagamentoContaPagar,
    RecorrenciaContaPagar,
    StatusBoleto,
    StatusContaPagar,
    StatusNotaFiscal,
    TipoBeneficiario,
    TipoMaterialNota,
)


class RelatorioAgendamentosParametrosSerializer(serializers.Serializer):
    data_inicio = serializers.DateField()
    data_fim = serializers.DateField()
    profissional_id = serializers.IntegerField(min_value=1, required=False)
    especialidade_id = serializers.IntegerField(min_value=1, required=False)
    tipo = serializers.ChoiceField(choices=TipoAgendamento.choices, required=False)

    def validate(self, attrs):
        if attrs["data_inicio"] > attrs["data_fim"]:
            raise serializers.ValidationError("A data inicial não pode ser maior que a data final.")
        return attrs


def _primeiro_dia_da_competencia(value: date | None) -> date | None:
    return value.replace(day=1) if value else None


def _normalizar_cpf_cnpj(value: str | None, label: str = "CPF/CNPJ") -> str | None:
    if not value:
        return None
    digits = "".join(filter(str.isdigit, str(value)))
    if len(digits) not in (11, 14):
        raise serializers.ValidationError(f"O {label} deve conter 11 ou 14 dígitos.")
    return digits


# ==========================================
# Cadastros Auxiliares e Beneficiários
# ==========================================

class CadastroAuxiliarSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=100)
    ativo = serializers.BooleanField(default=True, required=False)

    class Meta:
        model = CategoriaDespesa
        fields = ["id", "nome", "ativo"]
        read_only_fields = ["id"]


class CentroCustoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=100)
    ativo = serializers.BooleanField(default=True, required=False)

    class Meta:
        model = Setor
        fields = ["id", "nome", "ativo"]
        read_only_fields = ["id"]


class TipoMaterialNotaSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=100)
    ativo = serializers.BooleanField(default=True, required=False)

    class Meta:
        model = TipoMaterialNota
        fields = ["id", "nome", "ativo"]
        read_only_fields = ["id"]


class BeneficiarioFinanceiroSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=255)
    documento = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    tipo = serializers.ChoiceField(
        choices=[
            ("FUNCIONARIO", "FUNCIONARIO"),
            ("ORGAO_PUBLICO", "ORGAO_PUBLICO"),
            ("PRESTADOR", "PRESTADOR"),
            ("CONCESSIONARIA", "CONCESSIONARIA"),
            ("OUTRO", "OUTRO"),
        ],
        default="OUTRO",
        required=False,
    )
    ativo = serializers.BooleanField(default=True, required=False)

    class Meta:
        model = BeneficiarioFinanceiro
        fields = [
            "id",
            "nome",
            "documento",
            "tipo",
            "telefone",
            "email",
            "observacoes",
            "ativo",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_documento(self, value):
        return _normalizar_cpf_cnpj(value, "CPF/CNPJ")


class FornecedorResumoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fornecedor
        fields = ["id", "razao_social"]


class ProfissionalFinanceiroSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profissional
        fields = ["id", "nome", "cpf"]


class NotaFiscalResumoSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotaFiscal
        fields = ["id", "numero", "serie"]


# ==========================================
# Documentos Financeiros: Nota Fiscal e Boleto
# ==========================================

class BoletoListagemSerializer(serializers.ModelSerializer):
    nota_fiscal_id = serializers.IntegerField(read_only=True, allow_null=True)
    fornecedor_id = serializers.IntegerField(read_only=True, allow_null=True)
    beneficiario_id = serializers.IntegerField(read_only=True, allow_null=True)
    fornecedor = FornecedorResumoSerializer(read_only=True)
    beneficiario = BeneficiarioFinanceiroSerializer(read_only=True)
    nota_fiscal = NotaFiscalResumoSerializer(read_only=True)

    class Meta:
        model = Boleto
        fields = [
            "id",
            "nota_fiscal_id",
            "fornecedor_id",
            "beneficiario_id",
            "numero_documento",
            "nosso_numero",
            "linha_digitavel",
            "codigo_barras",
            "beneficiario_nome",
            "beneficiario_cnpj_cpf",
            "data_emissao",
            "data_vencimento",
            "valor",
            "status",
            "data_pagamento",
            "valor_pago",
            "juros",
            "multa",
            "desconto",
            "observacoes",
            "fornecedor",
            "beneficiario",
            "nota_fiscal",
            "anexo_nome_original",
            "comprovante_nome_original",
            "criado_em",
        ]


class BoletoWriteSerializer(serializers.Serializer):
    nota_fiscal_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    fornecedor_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    beneficiario_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    numero_documento = serializers.CharField(max_length=80, required=False)
    nosso_numero = serializers.CharField(max_length=80, required=False, allow_null=True, allow_blank=True)
    linha_digitavel = serializers.CharField(max_length=60, required=False, allow_null=True, allow_blank=True)
    codigo_barras = serializers.CharField(max_length=60, required=False, allow_null=True, allow_blank=True)
    beneficiario_nome = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    beneficiario_cnpj_cpf = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    data_emissao = serializers.DateField(required=False, allow_null=True)
    data_vencimento = serializers.DateField(required=False)
    valor = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.01"), required=False)
    status = serializers.ChoiceField(choices=StatusBoleto.choices, default=StatusBoleto.PENDENTE, required=False)
    data_pagamento = serializers.DateField(required=False, allow_null=True)
    valor_pago = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), required=False, allow_null=True)
    juros = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    multa = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    desconto = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    observacoes = serializers.CharField(required=False, allow_null=True, allow_blank=True)

    # Geração automática de conta a pagar
    gerar_conta_pagar = serializers.BooleanField(default=False, required=False)
    categoria_despesa_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    centro_custo_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    competencia = serializers.DateField(required=False, allow_null=True)

    def validate_beneficiario_cnpj_cpf(self, value):
        return _normalizar_cpf_cnpj(value, "CPF/CNPJ do beneficiário")

    def validate_competencia(self, value):
        return _primeiro_dia_da_competencia(value)

    def validate(self, attrs):
        if not self.partial:
            if not attrs.get("numero_documento"):
                raise serializers.ValidationError({"numero_documento": "Número do documento é obrigatório."})
            if not attrs.get("data_vencimento"):
                raise serializers.ValidationError({"data_vencimento": "Data de vencimento é obrigatória."})
            if attrs.get("valor") is None:
                raise serializers.ValidationError({"valor": "Valor é obrigatório."})
            if not attrs.get("beneficiario_id") and not (attrs.get("beneficiario_nome") or "").strip():
                raise serializers.ValidationError("Informe um beneficiário cadastrado ou o nome do beneficiário avulso.")
            if attrs.get("gerar_conta_pagar"):
                if not attrs.get("categoria_despesa_id") or not attrs.get("centro_custo_id") or not attrs.get("competencia"):
                    raise serializers.ValidationError(
                        "Para gerar a conta a pagar, informe categoria, centro de custo e competência."
                    )
        return attrs


class NotaFiscalListagemSerializer(serializers.ModelSerializer):
    fornecedor_id = serializers.IntegerField(read_only=True, allow_null=True)
    tipo_material_id = serializers.IntegerField(read_only=True, allow_null=True)
    fornecedor = FornecedorResumoSerializer(read_only=True)
    tipo_material = TipoMaterialNotaSerializer(read_only=True)
    quantidade_boletos = serializers.IntegerField(read_only=True)

    class Meta:
        model = NotaFiscal
        fields = [
            "id",
            "numero",
            "serie",
            "chave_acesso",
            "modelo",
            "fornecedor_id",
            "emitente_nome",
            "emitente_cnpj_cpf",
            "destinatario_nome",
            "destinatario_cnpj_cpf",
            "tipo_material_id",
            "data_emissao",
            "data_entrada",
            "valor_produtos",
            "valor_frete",
            "valor_desconto",
            "valor_impostos",
            "valor_total",
            "status",
            "observacoes",
            "fornecedor",
            "tipo_material",
            "quantidade_boletos",
            "anexo_nome_original",
            "criado_em",
        ]


class NotaFiscalDetalheSerializer(NotaFiscalListagemSerializer):
    boletos = BoletoListagemSerializer(many=True, read_only=True)

    class Meta(NotaFiscalListagemSerializer.Meta):
        fields = NotaFiscalListagemSerializer.Meta.fields + ["boletos"]


class NotaFiscalWriteSerializer(serializers.Serializer):
    numero = serializers.CharField(max_length=30, required=False)
    serie = serializers.CharField(max_length=10, required=False, allow_null=True, allow_blank=True)
    chave_acesso = serializers.CharField(max_length=60, required=False, allow_null=True, allow_blank=True)
    modelo = serializers.CharField(max_length=10, required=False, allow_null=True, allow_blank=True)
    fornecedor_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    emitente_nome = serializers.CharField(max_length=255, required=False)
    emitente_cnpj_cpf = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    destinatario_nome = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    destinatario_cnpj_cpf = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    tipo_material_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    data_emissao = serializers.DateField(required=False)
    data_entrada = serializers.DateField(required=False, allow_null=True)
    valor_produtos = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    valor_frete = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    valor_desconto = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    valor_impostos = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    valor_total = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.01"), required=False)
    status = serializers.ChoiceField(choices=StatusNotaFiscal.choices, default=StatusNotaFiscal.PENDENTE, required=False)
    observacoes = serializers.CharField(required=False, allow_null=True, allow_blank=True)

    def validate_chave_acesso(self, value):
        if not value:
            return None
        digits = "".join(filter(str.isdigit, str(value)))
        if len(digits) != 44:
            raise serializers.ValidationError("A chave de acesso deve conter 44 dígitos.")
        return digits

    def validate_emitente_cnpj_cpf(self, value):
        return _normalizar_cpf_cnpj(value, "CPF/CNPJ do emitente")

    def validate_destinatario_cnpj_cpf(self, value):
        return _normalizar_cpf_cnpj(value, "CPF/CNPJ do destinatário")

    def validate(self, attrs):
        if not self.partial:
            for req in ("numero", "emitente_nome", "data_emissao", "valor_total"):
                if not attrs.get(req):
                    raise serializers.ValidationError({req: "Campo obrigatório."})
        return attrs


# ==========================================
# Contas a Pagar, Rateios, Pagamentos, Recorrências e Contratos
# ==========================================

class RateioContaCreateSerializer(serializers.Serializer):
    centro_custo_id = serializers.IntegerField(min_value=1)
    percentual = serializers.DecimalField(max_digits=7, decimal_places=4, min_value=Decimal("0.0001"), max_value=Decimal("100"))


class RateioContaOutSerializer(serializers.ModelSerializer):
    centro_custo_id = serializers.IntegerField(read_only=True)
    centro_custo = CentroCustoSerializer(read_only=True)

    class Meta:
        model = ContaPagarRateio
        fields = ["id", "centro_custo_id", "percentual", "valor", "centro_custo"]


class PagamentoCreateSerializer(serializers.Serializer):
    data_pagamento = serializers.DateField()
    valor = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.01"))
    forma_pagamento = serializers.CharField(max_length=30)
    conta_bancaria = serializers.CharField(max_length=100, required=False, allow_null=True, allow_blank=True)
    numero_transacao = serializers.CharField(max_length=100, required=False, allow_null=True, allow_blank=True)
    observacoes = serializers.CharField(required=False, allow_null=True, allow_blank=True)


class CorrecaoPagamentoCreateSerializer(PagamentoCreateSerializer):
    motivo = serializers.CharField(min_length=3, max_length=500)


class EstornoPagamentoCreateSerializer(serializers.Serializer):
    motivo = serializers.CharField(min_length=3, max_length=500)


class PagamentoOutSerializer(serializers.ModelSerializer):
    estornado_por_usuario_id = serializers.IntegerField(read_only=True, allow_null=True)
    pagamento_origem_id = serializers.IntegerField(read_only=True, allow_null=True)

    class Meta:
        model = PagamentoContaPagar
        fields = [
            "id",
            "data_pagamento",
            "valor",
            "forma_pagamento",
            "conta_bancaria",
            "numero_transacao",
            "observacoes",
            "comprovante_nome_original",
            "estornado",
            "estornado_em",
            "estornado_por_usuario_id",
            "motivo_estorno",
            "pagamento_origem_id",
            "criado_em",
        ]


class ContaPagarOutSerializer(serializers.ModelSerializer):
    fornecedor_id = serializers.IntegerField(read_only=True, allow_null=True)
    profissional_id = serializers.IntegerField(read_only=True, allow_null=True)
    beneficiario_id = serializers.IntegerField(read_only=True, allow_null=True)
    categoria_id = serializers.IntegerField(read_only=True)
    centro_custo_id = serializers.IntegerField(read_only=True)
    nota_fiscal_id = serializers.IntegerField(read_only=True, allow_null=True)
    boleto_id = serializers.IntegerField(read_only=True, allow_null=True)
    recorrencia_id = serializers.IntegerField(read_only=True, allow_null=True)
    valor_pago = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    saldo_aberto = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    categoria = CadastroAuxiliarSerializer(read_only=True)
    centro_custo = CentroCustoSerializer(read_only=True)
    profissional = ProfissionalFinanceiroSerializer(read_only=True)
    beneficiario = BeneficiarioFinanceiroSerializer(read_only=True)
    pagamentos = PagamentoOutSerializer(many=True, read_only=True)
    rateios = RateioContaOutSerializer(many=True, read_only=True)

    class Meta:
        model = ContaPagar
        fields = [
            "id",
            "descricao",
            "tipo_beneficiario",
            "fornecedor_id",
            "profissional_id",
            "beneficiario_id",
            "beneficiario_nome",
            "beneficiario_documento",
            "categoria_id",
            "centro_custo_id",
            "nota_fiscal_id",
            "boleto_id",
            "numero_documento",
            "competencia",
            "data_emissao",
            "data_vencimento",
            "valor_original",
            "desconto",
            "juros",
            "multa",
            "valor_liquido",
            "valor_pago",
            "saldo_aberto",
            "status",
            "observacoes",
            "serie_id",
            "parcela_numero",
            "total_parcelas",
            "recorrencia_id",
            "categoria",
            "centro_custo",
            "profissional",
            "beneficiario",
            "pagamentos",
            "rateios",
            "criado_em",
        ]


class ContaPagarWriteSerializer(serializers.Serializer):
    descricao = serializers.CharField(max_length=255, required=False)
    tipo_beneficiario = serializers.ChoiceField(choices=TipoBeneficiario.choices, default=TipoBeneficiario.OUTRO, required=False)
    fornecedor_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    profissional_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    beneficiario_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    beneficiario_nome = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    beneficiario_documento = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    categoria_id = serializers.IntegerField(min_value=1, required=False)
    centro_custo_id = serializers.IntegerField(min_value=1, required=False)
    nota_fiscal_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    boleto_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    numero_documento = serializers.CharField(max_length=80, required=False, allow_null=True, allow_blank=True)
    competencia = serializers.DateField(required=False)
    data_emissao = serializers.DateField(required=False, allow_null=True)
    data_vencimento = serializers.DateField(required=False)
    valor_original = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.01"), required=False)
    desconto = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    juros = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    multa = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"), required=False)
    status = serializers.ChoiceField(choices=StatusContaPagar.choices, default=StatusContaPagar.PENDENTE, required=False)
    observacoes = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    rateios = RateioContaCreateSerializer(many=True, required=False)
    quantidade_parcelas = serializers.IntegerField(default=1, min_value=1, max_value=120, required=False)
    intervalo_meses = serializers.IntegerField(default=1, min_value=1, max_value=24, required=False)

    def validate_competencia(self, value):
        return _primeiro_dia_da_competencia(value)

    def validate(self, attrs):
        rateios = attrs.get("rateios")
        if rateios:
            centros = [r["centro_custo_id"] for r in rateios]
            if len(set(centros)) != len(centros):
                raise serializers.ValidationError("Um centro de custo não pode aparecer duas vezes no rateio.")
            if sum((r["percentual"] for r in rateios), Decimal("0")) != Decimal("100"):
                raise serializers.ValidationError("A soma dos percentuais do rateio deve ser 100%.")
        return attrs


class RecorrenciaWriteSerializer(serializers.Serializer):
    descricao = serializers.CharField(max_length=255, required=False)
    tipo_beneficiario = serializers.ChoiceField(choices=TipoBeneficiario.choices, default=TipoBeneficiario.OUTRO, required=False)
    fornecedor_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    profissional_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    beneficiario_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    beneficiario_nome = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    beneficiario_documento = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    categoria_id = serializers.IntegerField(min_value=1, required=False)
    centro_custo_id = serializers.IntegerField(min_value=1, required=False)
    valor = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.01"), required=False)
    data_inicio = serializers.DateField(required=False)
    data_fim = serializers.DateField(required=False, allow_null=True)
    periodicidade_meses = serializers.IntegerField(default=1, min_value=1, max_value=24, required=False)
    dia_vencimento = serializers.IntegerField(default=10, min_value=1, max_value=31, required=False)
    reativar_canceladas_automaticamente = serializers.BooleanField(default=False, required=False)
    ativo = serializers.BooleanField(default=True, required=False)
    observacoes = serializers.CharField(required=False, allow_null=True, allow_blank=True)

    def validate_data_inicio(self, value):
        return _primeiro_dia_da_competencia(value)

    def validate_data_fim(self, value):
        return _primeiro_dia_da_competencia(value)


class RecorrenciaOutSerializer(serializers.ModelSerializer):
    fornecedor_id = serializers.IntegerField(read_only=True, allow_null=True)
    profissional_id = serializers.IntegerField(read_only=True, allow_null=True)
    beneficiario_id = serializers.IntegerField(read_only=True, allow_null=True)
    categoria_id = serializers.IntegerField(read_only=True)
    centro_custo_id = serializers.IntegerField(read_only=True)
    categoria = CadastroAuxiliarSerializer(read_only=True)
    centro_custo = CentroCustoSerializer(read_only=True)
    profissional = ProfissionalFinanceiroSerializer(read_only=True)
    beneficiario = BeneficiarioFinanceiroSerializer(read_only=True)

    class Meta:
        model = RecorrenciaContaPagar
        fields = [
            "id",
            "descricao",
            "tipo_beneficiario",
            "fornecedor_id",
            "profissional_id",
            "beneficiario_id",
            "beneficiario_nome",
            "beneficiario_documento",
            "categoria_id",
            "centro_custo_id",
            "valor",
            "data_inicio",
            "data_fim",
            "proxima_competencia",
            "periodicidade_meses",
            "dia_vencimento",
            "reativar_canceladas_automaticamente",
            "ativo",
            "observacoes",
            "categoria",
            "centro_custo",
            "profissional",
            "beneficiario",
            "criado_em",
        ]


class ExecucaoRecorrenciasOutSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExecucaoRecorrenciasFinanceiras
        fields = [
            "id",
            "data_referencia",
            "status",
            "contas_geradas",
            "contas_reativadas",
            "quantidade_alertas",
            "quantidade_falhas",
            "detalhes",
            "iniciado_em",
            "finalizado_em",
        ]


class ContratoProfissionalWriteSerializer(serializers.Serializer):
    profissional_id = serializers.IntegerField(min_value=1, required=False)
    data_inicio = serializers.DateField(required=False)
    data_fim = serializers.DateField(required=False, allow_null=True)
    valor_por_consulta = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.01"), required=False)
    incluir_procedimentos = serializers.BooleanField(default=False, required=False)
    categoria_id = serializers.IntegerField(min_value=1, required=False)
    centro_custo_id = serializers.IntegerField(min_value=1, required=False)
    dia_vencimento = serializers.IntegerField(default=10, min_value=1, max_value=31, required=False)
    meses_apos_competencia = serializers.IntegerField(default=1, min_value=0, max_value=12, required=False)
    ativo = serializers.BooleanField(default=True, required=False)
    observacoes = serializers.CharField(required=False, allow_null=True, allow_blank=True)


class ContratoProfissionalOutSerializer(serializers.ModelSerializer):
    profissional_id = serializers.IntegerField(read_only=True)
    categoria_id = serializers.IntegerField(read_only=True)
    centro_custo_id = serializers.IntegerField(read_only=True)
    profissional = ProfissionalFinanceiroSerializer(read_only=True)
    categoria = CadastroAuxiliarSerializer(read_only=True)
    centro_custo = CentroCustoSerializer(read_only=True)

    class Meta:
        model = ContratoProfissional
        fields = [
            "id",
            "profissional_id",
            "data_inicio",
            "data_fim",
            "valor_por_consulta",
            "incluir_procedimentos",
            "categoria_id",
            "centro_custo_id",
            "dia_vencimento",
            "meses_apos_competencia",
            "ativo",
            "observacoes",
            "profissional",
            "categoria",
            "centro_custo",
            "criado_em",
        ]


class ApuracaoContratoOutSerializer(serializers.ModelSerializer):
    contrato_id = serializers.IntegerField(read_only=True)
    conta_pagar_id = serializers.IntegerField(read_only=True)
    status_conta = serializers.CharField(read_only=True)

    class Meta:
        model = ApuracaoContratoProfissional
        fields = [
            "id",
            "contrato_id",
            "competencia",
            "periodo_inicio",
            "periodo_fim",
            "quantidade_consultas",
            "quantidade_procedimentos",
            "valor_unitario",
            "valor_procedimentos",
            "valor_bruto",
            "descontos",
            "acrescimos",
            "valor_liquido",
            "conta_pagar_id",
            "status_conta",
            "criado_em",
        ]


# ==========================================
# Faturamento de Atendimentos
# ==========================================

class FaturamentoItemInputSerializer(serializers.Serializer):
    procedimento_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    profissional_id = serializers.IntegerField(required=False, allow_null=True, min_value=1)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    quantidade = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"), default=Decimal("1.00"))
    valor_unitario = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.00"), default=Decimal("0.00"))
    observacoes = serializers.CharField(max_length=2000, required=False, allow_null=True, allow_blank=True)

    def validate(self, attrs):
        if attrs.get("procedimento_id") is None and not (attrs.get("descricao") or "").strip():
            raise serializers.ValidationError("Informe a descrição do procedimento adicional.")
        return attrs


class FinalizarFaturamentoSerializer(serializers.Serializer):
    competencia = serializers.DateField()
    observacoes = serializers.CharField(max_length=4000, required=False, allow_null=True, allow_blank=True)
    itens = FaturamentoItemInputSerializer(many=True, default=list)


class ValorProcedimentoInputSerializer(serializers.Serializer):
    valor = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.00"))
