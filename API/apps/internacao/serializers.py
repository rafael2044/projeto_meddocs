import re
from datetime import datetime, time, timedelta
from decimal import Decimal
from django.utils import timezone
from rest_framework import serializers

from apps.accounts.models import Conselho, Especialidade, Profissional, Setor, Usuario, normalize_cpf
from apps.accounts.serializers import (
    ConselhoSerializer,
    EspecialidadeSerializer,
    ProfissionalResponseSerializer as ProfissionalSerializer,
    SetorSerializer,
    UsuarioResponseSerializer as UsuarioSerializer,
)
from apps.assistencial.models import Atendimento, CID, Exame, Paciente, Procedimento
from apps.assistencial.serializers import AtendimentoResponseSerializer, CIDSerializer, PacienteSerializer
from .vigencia_prescricao import TIPOS_PRINCIPAIS, prescricao_vigente, situacao_prescricao
from apps.estoque.models import ModalidadeCadastro, Produto, ViaAdministracao
from apps.internacao.models import (
    LIMITES_BRADEN,
    LIMITES_GLASGOW,
    NAO_TESTAVEL,
    AcompanhanteInternacao,
    AtributoLeito,
    BolsaSangue,
    CondicaoAlta,
    CondicaoAltaOpcao,
    Dieta,
    EscalaBraden,
    EscalaMaddox,
    EscalaFugulin,
    EscalaGlasgow,
    EscalaNews,
    Evolucao,
    Hemocomponente,
    Inalador,
    InterConsulta,
    Internacao,
    RegistroAlta,
    ItemBalancoHidrico,
    ItemTipoPrescricao,
    LaudoAih,
    Leito,
    ModeloEvolucao,
    ModeloPrescricao,
    ModeloPrescricaoItem,
    Monitorizacao,
    MovimentacaoBolsaSangue,
    OpcaoInternacao,
    PedidoBolsaSangue,
    PedidoBolsaSangueItem,
    Prescricao,
    PrescricaoItem,
    PrescricaoStatus,
    PrescricaoTipo,
    PrioridadeInterConsulta,
    Quarto,
    RegistroBalancoHidrico,
    SinalVital,
    StatusBolsa,
    StatusInterConsulta,
    StatusInternacao,
    StatusLaudoAih,
    StatusLeito,
    StatusLeitoPadrao,
    StatusPedidoBolsa,
    StatusTratamentoAntimicrobiano,
    TipoDietaMedica,
    TipoEvolucao,
    TipoHemocomponente,
    TipoItemBalanco,
    TipoLeito,
    TipoLeitoPadrao,
    TipoMovimentacaoBolsa,
    TipoRegistroBalanco,
    TipoSanguineo,
    TransferenciaLeito,
    TratamentoAntimicrobiano,
    UnidadeTempo,
    VisitanteInternacao,
    ensure_default_leito_catalogs,
)


# ==========================================
# Catálogos de Leito, Quartos e Leitos
# ==========================================


class TipoLeitoSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoLeito
        fields = ["id", "descricao", "status", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_descricao(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Descrição é obrigatória.")
        return val


class StatusLeitoSerializer(serializers.ModelSerializer):
    class Meta:
        model = StatusLeito
        fields = ["id", "descricao", "bloqueia_leito", "status", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_descricao(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Descrição é obrigatória.")
        return val


class AtributoLeitoSerializer(serializers.ModelSerializer):
    class Meta:
        model = AtributoLeito
        fields = ["id", "nome", "descricao", "status", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Nome é obrigatório.")
        return val


class QuartoSerializer(serializers.ModelSerializer):
    setor_id = serializers.IntegerField()
    setor = serializers.SerializerMethodField()

    class Meta:
        model = Quarto
        fields = ["id", "nome", "is_isolamento", "setor_id", "setor"]
        read_only_fields = ["id", "setor"]

    def get_setor(self, obj: Quarto):
        if obj.setor_id and obj.setor:
            return {"id": obj.setor_id, "nome": obj.setor.nome}
        return None

    def validate_nome(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Nome é obrigatório.")
        return val

    def validate_setor_id(self, value: int) -> int:
        setor = Setor.objects.filter(pk=value, ativo=True).first()
        if not setor:
            raise serializers.ValidationError("Setor não encontrado ou inativo.")
        if not setor.possui_leitos:
            raise serializers.ValidationError("O setor selecionado não está configurado como unidade de internação (possui leitos).")
        return value


def _normalizar_tipo_leito_id(valor):
    if isinstance(valor, str):
        nome = "OBSERVACAO" if valor in ("OBSERVACAO", "OBSERVAÇÃO") else valor
        if nome in TipoLeitoPadrao.__members__:
            return int(TipoLeitoPadrao[nome])
        if valor.isdigit():
            return int(valor)
    return valor


def _normalizar_status_leito_id(valor):
    if isinstance(valor, str):
        if valor in StatusLeitoPadrao.__members__:
            return int(StatusLeitoPadrao[valor])
        if valor.isdigit():
            return int(valor)
    return valor


class LeitoResponseSerializer(serializers.ModelSerializer):
    setor_id = serializers.IntegerField(read_only=True)
    tipo_id = serializers.IntegerField(read_only=True)
    status_id = serializers.IntegerField(read_only=True)
    quarto_id = serializers.IntegerField(read_only=True, allow_null=True)
    atributo_leito_id = serializers.IntegerField(read_only=True, allow_null=True)
    tipo = serializers.CharField(source="tipo_legado", read_only=True)
    status = serializers.CharField(source="status_legado", read_only=True)
    tipo_leito = TipoLeitoSerializer(source="tipo", read_only=True)
    status_leito = StatusLeitoSerializer(source="status", read_only=True)
    quarto = QuartoSerializer(read_only=True)
    atributo_leito = AtributoLeitoSerializer(read_only=True)
    disponivel = serializers.BooleanField(read_only=True)
    setor = SetorSerializer(read_only=True)

    class Meta:
        model = Leito
        fields = [
            "id",
            "numero",
            "setor_id",
            "tipo_id",
            "status_id",
            "quarto_id",
            "atributo_leito_id",
            "tipo",
            "status",
            "tipo_leito",
            "status_leito",
            "quarto",
            "atributo_leito",
            "disponivel",
            "setor",
            "criado_em",
            "atualizado_em",
        ]


class LeitoWriteSerializer(serializers.ModelSerializer):
    numero = serializers.CharField(max_length=100)
    setor_id = serializers.IntegerField()
    tipo_id = serializers.IntegerField(required=False)
    status_id = serializers.IntegerField(required=False)
    quarto_id = serializers.IntegerField(required=False, allow_null=True)
    atributo_leito_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = Leito
        fields = [
            "id",
            "numero",
            "setor_id",
            "tipo_id",
            "status_id",
            "quarto_id",
            "atributo_leito_id",
        ]

    def validate(self, attrs):
        setor_id = attrs.get("setor_id", self.instance.setor_id if self.instance else None)
        if setor_id is not None:
            setor = Setor.objects.filter(pk=setor_id, ativo=True).first()
            if not setor:
                raise serializers.ValidationError({"setor_id": "Setor não encontrado ou inativo."})
            if not setor.possui_leitos:
                raise serializers.ValidationError(
                    {"setor_id": "O setor selecionado não está configurado para possuir leitos."}
                )
            mudou_setor = self.instance is None or self.instance.setor_id != setor.id
            if mudou_setor and setor.capacidade_leitos > 0:
                qtd_atual = Leito.objects.filter(setor_id=setor.id).count()
                if qtd_atual >= setor.capacidade_leitos:
                    raise serializers.ValidationError(
                        {
                            "setor_id": (
                                f"O setor '{setor.nome}' atingiu sua capacidade máxima de "
                                f"{setor.capacidade_leitos} leito(s)."
                            )
                        }
                    )

        quarto_id = attrs.get("quarto_id", self.instance.quarto_id if self.instance else None)
        if quarto_id is not None and setor_id is not None:
            quarto = Quarto.objects.filter(pk=quarto_id).first()
            if not quarto:
                raise serializers.ValidationError({"quarto_id": "Quarto/Enfermaria não encontrado."})
            if quarto.setor_id != setor_id:
                raise serializers.ValidationError(
                    {"quarto_id": "O quarto/enfermaria selecionado não pertence ao setor informado."}
                )

        return attrs

    def to_internal_value(self, data):
        ensure_default_leito_catalogs()
        mutable = dict(data) if isinstance(data, dict) else data.copy()
        if "tipo" in mutable and "tipo_id" not in mutable:
            mutable["tipo_id"] = _normalizar_tipo_leito_id(mutable.get("tipo"))
        elif "tipo_id" in mutable:
            mutable["tipo_id"] = _normalizar_tipo_leito_id(mutable.get("tipo_id"))
        elif self.instance is None:
            mutable["tipo_id"] = int(TipoLeitoPadrao.ENFERMARIA)

        if "status" in mutable and "status_id" not in mutable:
            mutable["status_id"] = _normalizar_status_leito_id(mutable.get("status"))
        elif "status_id" in mutable:
            mutable["status_id"] = _normalizar_status_leito_id(mutable.get("status_id"))
        elif self.instance is None:
            mutable["status_id"] = int(StatusLeitoPadrao.LIVRE)

        return super().to_internal_value(mutable)


# ==========================================
# Internação, Acompanhantes e Visitantes
# ==========================================

class ReferenciaNomeSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    nome = serializers.CharField()


class OpcaoInternacaoSerializer(serializers.ModelSerializer):
    ativo = serializers.BooleanField(default=True, required=False)

    class Meta:
        model = OpcaoInternacao
        fields = ["id", "nome", "ativo"]
        read_only_fields = ["id"]

    def validate_nome(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Nome é obrigatório.")
        return val


class AcompanhanteInputSerializer(serializers.Serializer):
    nome = serializers.CharField(max_length=150)
    cpf = serializers.CharField()
    vinculo_id = serializers.IntegerField(min_value=1)
    telefone = serializers.CharField()
    motivo_troca = serializers.CharField(max_length=1000, required=False, allow_null=True, allow_blank=True)

    def validate_nome(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Nome é obrigatório.")
        return val

    def validate_cpf(self, value: str) -> str:
        try:
            return normalize_cpf(value)
        except ValueError as e:
            raise serializers.ValidationError(str(e))

    def validate_telefone(self, value: str) -> str:
        if not re.fullmatch(r"[0-9().+ -]+", value or ""):
            raise serializers.ValidationError("Use apenas dígitos e sinais de formatação.")
        digitos = re.sub(r"[^0-9]", "", value)
        if not 10 <= len(digitos) <= 15:
            raise serializers.ValidationError("Telefone inválido.")
        return digitos


class AcompanhanteResponseSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    vinculo_id = serializers.IntegerField(read_only=True)
    vinculo = ReferenciaNomeSerializer(read_only=True)

    class Meta:
        model = AcompanhanteInternacao
        fields = [
            "id",
            "internacao_id",
            "nome",
            "cpf",
            "vinculo_id",
            "telefone",
            "data_entrada",
            "data_saida",
            "ativo",
            "motivo_troca",
            "vinculo",
        ]


class VisitanteResponseSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    vinculo_id = serializers.IntegerField(read_only=True)
    vinculo = ReferenciaNomeSerializer(read_only=True)

    class Meta:
        model = VisitanteInternacao
        fields = [
            "id",
            "internacao_id",
            "nome",
            "cpf",
            "vinculo_id",
            "telefone",
            "data_entrada",
            "data_saida",
            "ativo",
            "motivo_troca",
            "vinculo",
            "expira_em",
        ]


class PacienteListagemSerializer(serializers.ModelSerializer):
    possui_alergias = serializers.SerializerMethodField()
    alergias_ativas = serializers.SerializerMethodField()

    class Meta:
        model = Paciente
        fields = ["id", "nome", "numero_prontuario", "cpf", "nega_alergias", "possui_alergias", "alergias_ativas"]

    def _alergias_ativas(self, obj):
        cache_attr = "_alergias_ativas_cache"
        if not hasattr(obj, cache_attr):
            if hasattr(obj, "_prefetched_objects_cache") and "alergias" in obj._prefetched_objects_cache:
                itens = [a for a in obj.alergias.all() if a.ativo]
            else:
                itens = list(obj.alergias.filter(ativo=True))
            setattr(obj, cache_attr, itens)
        return getattr(obj, cache_attr)

    def get_possui_alergias(self, obj):
        return len(self._alergias_ativas(obj)) > 0

    def get_alergias_ativas(self, obj):
        return [
            {
                "id": a.id,
                "categoria": a.categoria,
                "principio_ativo_id": a.principio_ativo_id,
                "descricao": a.descricao,
                "gravidade": a.gravidade,
                "reacao": a.reacao,
            }
            for a in self._alergias_ativas(obj)
        ]


class SetorListagemSerializer(serializers.ModelSerializer):
    class Meta:
        model = Setor
        fields = ["id", "nome"]


class LeitoListagemSerializer(serializers.ModelSerializer):
    class Meta:
        model = Leito
        fields = ["id", "numero"]


class TransferenciaLeitoListagemSerializer(serializers.ModelSerializer):
    setor_origem = SetorListagemSerializer(read_only=True)
    leito_origem = LeitoListagemSerializer(read_only=True)
    setor_destino = SetorListagemSerializer(read_only=True)
    leito_destino = LeitoListagemSerializer(read_only=True)

    class Meta:
        model = TransferenciaLeito
        fields = [
            "id",
            "data_transferencia",
            "setor_origem",
            "leito_origem",
            "setor_destino",
            "leito_destino",
        ]


class TransferenciaLeitoResponseSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    setor_origem_id = serializers.IntegerField(read_only=True)
    leito_origem_id = serializers.IntegerField(read_only=True)
    setor_destino_id = serializers.IntegerField(read_only=True)
    leito_destino_id = serializers.IntegerField(read_only=True)
    setor_origem = SetorSerializer(read_only=True)
    leito_origem = LeitoResponseSerializer(read_only=True)
    setor_destino = SetorSerializer(read_only=True)
    leito_destino = LeitoResponseSerializer(read_only=True)

    class Meta:
        model = TransferenciaLeito
        fields = [
            "id",
            "internacao_id",
            "setor_origem_id",
            "leito_origem_id",
            "setor_destino_id",
            "leito_destino_id",
            "motivo",
            "data_transferencia",
            "setor_origem",
            "leito_origem",
            "setor_destino",
            "leito_destino",
        ]


class TransferenciaLeitoCreateSerializer(serializers.Serializer):
    internacao_id = serializers.IntegerField()
    setor_origem_id = serializers.IntegerField()
    leito_origem_id = serializers.IntegerField()
    setor_destino_id = serializers.IntegerField()
    leito_destino_id = serializers.IntegerField()
    motivo = serializers.CharField(required=False, allow_null=True, allow_blank=True)




def calcular_info_prescricao_internacao(internacao: Internacao) -> dict:
    prescricoes = (
        list(internacao.prescricoes.all())
        if hasattr(internacao, "_prefetched_objects_cache") and "prescricoes" in internacao._prefetched_objects_cache
        else list(internacao.prescricoes.order_by("-criado_em").all())
    )
    if not prescricoes:
        return {
            "status_prescricao": "NAO_EXISTE",
            "tem_prescricao_valida": False,
            "data_ultima_prescricao": None,
            "ultima_prescricao_id": None,
        }
    prescricoes_ordenadas = sorted(
        prescricoes,
        key=lambda p: p.criado_em or timezone.now(),
        reverse=True,
    )
    agora = timezone.now()
    principais = [p for p in prescricoes_ordenadas if p.tipo in TIPOS_PRINCIPAIS]
    vigentes = [p for p in principais if prescricao_vigente(p, agora)]
    ultima = (vigentes or principais or prescricoes_ordenadas)[0]
    tem_valida = bool(vigentes)
    return {
        "status_prescricao": "VALIDA" if tem_valida else "VENCIDA",
        "tem_prescricao_valida": tem_valida,
        "data_ultima_prescricao": ultima.criado_em,
        "ultima_prescricao_id": ultima.id,
    }


class ProcedimentoResumoSerializer(serializers.Serializer):
    id = serializers.IntegerField(read_only=True)
    codigo = serializers.CharField(read_only=True)
    nome = serializers.CharField(read_only=True)


class LaudoAihResponseSerializer(serializers.ModelSerializer):
    paciente_id = serializers.IntegerField(read_only=True)
    atendimento_id = serializers.IntegerField(read_only=True, allow_null=True)
    medico_solicitante_id = serializers.IntegerField(read_only=True)
    especialidade_id = serializers.IntegerField(read_only=True, allow_null=True)
    cid_principal_id = serializers.IntegerField(read_only=True, allow_null=True)
    cid_secundario_id = serializers.IntegerField(read_only=True, allow_null=True)
    cid_causas_associadas_id = serializers.IntegerField(read_only=True, allow_null=True)
    procedimento_id = serializers.IntegerField(read_only=True, allow_null=True)
    carater_id = serializers.IntegerField(read_only=True, allow_null=True)
    clinica_id = serializers.IntegerField(read_only=True, allow_null=True)
    setor_sugerido_id = serializers.IntegerField(read_only=True, allow_null=True)
    internacao_id = serializers.SerializerMethodField()

    paciente = PacienteSerializer(read_only=True)
    medico_solicitante = ProfissionalSerializer(read_only=True)
    especialidade = EspecialidadeSerializer(read_only=True)
    cid_principal = CIDSerializer(read_only=True)
    cid_secundario = CIDSerializer(read_only=True)
    cid_causas_associadas = CIDSerializer(read_only=True)
    procedimento = ProcedimentoResumoSerializer(read_only=True)
    carater = ReferenciaNomeSerializer(read_only=True)
    clinica = ReferenciaNomeSerializer(read_only=True)
    setor_sugerido = SetorListagemSerializer(read_only=True)
    estabelecimento = serializers.SerializerMethodField()

    class Meta:
        model = LaudoAih
        fields = [
            "id",
            "paciente_id",
            "atendimento_id",
            "internacao_id",
            "medico_solicitante_id",
            "especialidade_id",
            "cid_principal_id",
            "cid_secundario_id",
            "cid_causas_associadas_id",
            "procedimento_id",
            "carater_id",
            "clinica_id",
            "setor_sugerido_id",
            "sinais_sintomas",
            "condicoes_justificam",
            "resultados_provas",
            "mesmo_estabelecimento_executante",
            "status",
            "motivo_cancelamento",
            "paciente",
            "medico_solicitante",
            "especialidade",
            "cid_principal",
            "cid_secundario",
            "cid_causas_associadas",
            "procedimento",
            "carater",
            "clinica",
            "setor_sugerido",
            "estabelecimento",
            "criado_em",
            "atualizado_em",
        ]

    def get_internacao_id(self, obj):
        try:
            return obj.internacao.id if obj.internacao else None
        except Exception:
            return None

    def get_estabelecimento(self, obj):
        from apps.core.services import ConfiguracaoClinicaService

        dados = ConfiguracaoClinicaService.obter()
        nome = (dados.get("nome_fantasia") or dados.get("razao_social") or "").strip()
        cnes = (dados.get("cnes") or "").strip()
        return {"nome": nome, "cnes": cnes}


class LaudoAihCreateSerializer(serializers.Serializer):
    paciente_id = serializers.IntegerField(required=False, allow_null=True)
    atendimento_id = serializers.IntegerField(required=False, allow_null=True)
    internacao_id = serializers.IntegerField(required=False, allow_null=True)
    medico_solicitante_id = serializers.IntegerField(required=False, allow_null=True)
    especialidade_id = serializers.IntegerField(required=False, allow_null=True)
    cid_principal_id = serializers.IntegerField(required=False, allow_null=True)
    cid_secundario_id = serializers.IntegerField(required=False, allow_null=True)
    cid_causas_associadas_id = serializers.IntegerField(required=False, allow_null=True)
    procedimento_id = serializers.IntegerField(required=False, allow_null=True)
    carater_id = serializers.IntegerField(required=False, allow_null=True)
    clinica_id = serializers.IntegerField(required=False, allow_null=True)
    setor_sugerido_id = serializers.IntegerField(required=False, allow_null=True)
    sinais_sintomas = serializers.CharField(allow_blank=False, trim_whitespace=True)
    condicoes_justificam = serializers.CharField(allow_blank=False, trim_whitespace=True)
    resultados_provas = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    mesmo_estabelecimento_executante = serializers.BooleanField(required=False, default=True)


class LaudoAihCancelarSerializer(serializers.Serializer):
    motivo_cancelamento = serializers.CharField(allow_blank=False, trim_whitespace=True, max_length=2000)


class CondicaoAltaOpcaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = CondicaoAltaOpcao
        fields = ["id", "nome", "codigo", "gera_obito", "ativo"]
        read_only_fields = ["id"]

    def validate_nome(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Nome é obrigatório.")
        return val


def pode_ler_resumo_alta(request):
    return request.user.has_meddocs_permission("alta_medica:pagina") and request.user.has_meddocs_permission("alta_medica:ler")


class RegistroAltaSerializer(serializers.ModelSerializer):
    class Meta:
        model = RegistroAlta
        fields = [
            "id", "internacao_id", "tipo", "data_efetiva", "registrado_em", "registrado_por_id",
            "responsavel_nome", "cargo_id", "cargo_nome", "legado", "cid_codigo", "diagnostico",
            "resumo", "orientacoes", "condicao", "cancelado_em", "cancelado_por_id", "cancelado_por_nome",
            "cancelamento_cargo_id", "cancelamento_cargo_nome", "motivo_cancelamento",
        ]
        read_only_fields = fields


class LeituraResumoAltaMixin:
    def to_representation(self, instance):
        dados = super().to_representation(instance)
        request = self.context.get("request")
        if request and not pode_ler_resumo_alta(request):
            for campo in ("diagnostico_alta", "resumo_alta", "orientacoes_alta"):
                if campo in dados:
                    dados[campo] = None
        return dados


class InternacaoListagemSerializer(LeituraResumoAltaMixin, serializers.ModelSerializer):
    paciente_id = serializers.IntegerField(read_only=True)
    laudo_aih_id = serializers.IntegerField(read_only=True, allow_null=True)
    condicao_alta_opcao_id = serializers.IntegerField(read_only=True, allow_null=True)
    cid_alta_id = serializers.IntegerField(read_only=True, allow_null=True)
    quant_dias = serializers.IntegerField(read_only=True)
    paciente = PacienteListagemSerializer(read_only=True)
    setor = SetorListagemSerializer(read_only=True)
    leito = LeitoListagemSerializer(read_only=True)
    condicao_alta_opcao = CondicaoAltaOpcaoSerializer(read_only=True)
    cid_alta = CIDSerializer(read_only=True)
    transferencias = TransferenciaLeitoListagemSerializer(many=True, read_only=True)
    status_prescricao = serializers.SerializerMethodField()
    tem_prescricao_valida = serializers.SerializerMethodField()
    data_ultima_prescricao = serializers.SerializerMethodField()

    class Meta:
        model = Internacao
        fields = [
            "id",
            "num_ficha",
            "paciente_id",
            "laudo_aih_id",
            "data_internacao",
            "data_alta_medica",
            "data_alta",
            "quant_dias",
            "status",
            "condicao_alta",
            "condicao_alta_opcao_id",
            "condicao_alta_opcao",
            "cid_alta_id",
            "cid_alta",
            "diagnostico_alta",
            "resumo_alta",
            "orientacoes_alta",
            "paciente",
            "setor",
            "leito",
            "transferencias",
            "status_prescricao",
            "tem_prescricao_valida",
            "data_ultima_prescricao",
        ]

    def _info(self, obj):
        cache_attr = "_prescricao_info_cache"
        if not hasattr(obj, cache_attr):
            setattr(obj, cache_attr, calcular_info_prescricao_internacao(obj))
        return getattr(obj, cache_attr)

    def get_status_prescricao(self, obj):
        return self._info(obj)["status_prescricao"]

    def get_tem_prescricao_valida(self, obj):
        return self._info(obj)["tem_prescricao_valida"]

    def get_data_ultima_prescricao(self, obj):
        return self._info(obj)["data_ultima_prescricao"]


class InternacaoResponseSerializer(LeituraResumoAltaMixin, serializers.ModelSerializer):
    paciente_id = serializers.IntegerField(read_only=True)
    setor_id = serializers.IntegerField(read_only=True)
    leito_id = serializers.IntegerField(read_only=True)
    atendimento_id = serializers.IntegerField(read_only=True, allow_null=True)
    profissional_id = serializers.IntegerField(read_only=True, allow_null=True)
    laudo_aih_id = serializers.IntegerField(read_only=True, allow_null=True)
    procedimento_id = serializers.IntegerField(read_only=True, allow_null=True)
    procedencia_id = serializers.IntegerField(read_only=True, allow_null=True)
    cid_principal_id = serializers.IntegerField(read_only=True, allow_null=True)
    carater_id = serializers.IntegerField(read_only=True, allow_null=True)
    medico_id = serializers.IntegerField(read_only=True, allow_null=True)
    clinica_id = serializers.IntegerField(read_only=True, allow_null=True)
    especialidade_id = serializers.IntegerField(read_only=True, allow_null=True)
    condicao_alta_opcao_id = serializers.IntegerField(read_only=True, allow_null=True)
    cid_alta_id = serializers.IntegerField(read_only=True, allow_null=True)
    quant_dias = serializers.IntegerField(read_only=True)

    acompanhante = AcompanhanteResponseSerializer(read_only=True)
    procedimento = ReferenciaNomeSerializer(read_only=True)
    procedencia = ReferenciaNomeSerializer(read_only=True)
    cid_principal = CIDSerializer(read_only=True)
    cid_alta = CIDSerializer(read_only=True)
    condicao_alta_opcao = CondicaoAltaOpcaoSerializer(read_only=True)
    carater = ReferenciaNomeSerializer(read_only=True)
    medico = ReferenciaNomeSerializer(read_only=True)
    clinica = ReferenciaNomeSerializer(read_only=True)
    especialidade = ReferenciaNomeSerializer(read_only=True)

    paciente = PacienteSerializer(read_only=True)
    setor = SetorSerializer(read_only=True)
    leito = LeitoResponseSerializer(read_only=True)
    profissional = ProfissionalSerializer(read_only=True)
    atendimento = AtendimentoResponseSerializer(read_only=True)
    laudo_aih = LaudoAihResponseSerializer(read_only=True)
    transferencias = TransferenciaLeitoResponseSerializer(many=True, read_only=True)

    status_prescricao = serializers.SerializerMethodField()
    tem_prescricao_valida = serializers.SerializerMethodField()
    data_ultima_prescricao = serializers.SerializerMethodField()
    ultima_prescricao_id = serializers.SerializerMethodField()

    class Meta:
        model = Internacao
        fields = [
            "id",
            "num_ficha",
            "paciente_id",
            "setor_id",
            "leito_id",
            "atendimento_id",
            "profissional_id",
            "laudo_aih_id",
            "laudo_aih",
            "procedimento_id",
            "procedencia_id",
            "cid_principal_id",
            "cid_alta_id",
            "cid_alta",
            "carater_id",
            "medico_id",
            "clinica_id",
            "especialidade_id",
            "setor_origem",
            "estabelecimento_solicitante",
            "motivo_internacao",
            "data_internacao",
            "data_alta_medica",
            "data_alta",
            "quant_dias",
            "condicao_alta",
            "condicao_alta_opcao_id",
            "condicao_alta_opcao",
            "status",
            "diagnostico_alta",
            "resumo_alta",
            "orientacoes_alta",
            "motivo_cancelamento_alta",
            "alta_cancelada_em",
            "acompanhante",
            "procedimento",
            "procedencia",
            "cid_principal",
            "carater",
            "medico",
            "clinica",
            "especialidade",
            "paciente",
            "setor",
            "leito",
            "profissional",
            "atendimento",
            "transferencias",
            "status_prescricao",
            "tem_prescricao_valida",
            "data_ultima_prescricao",
            "ultima_prescricao_id",
            "criado_em",
            "atualizado_em",
        ]

    def _info(self, obj):
        cache_attr = "_prescricao_info_cache"
        if not hasattr(obj, cache_attr):
            setattr(obj, cache_attr, calcular_info_prescricao_internacao(obj))
        return getattr(obj, cache_attr)

    def get_status_prescricao(self, obj):
        return self._info(obj)["status_prescricao"]

    def get_tem_prescricao_valida(self, obj):
        return self._info(obj)["tem_prescricao_valida"]

    def get_data_ultima_prescricao(self, obj):
        return self._info(obj)["data_ultima_prescricao"]

    def get_ultima_prescricao_id(self, obj):
        return self._info(obj)["ultima_prescricao_id"]


class InternacaoCreateSerializer(serializers.Serializer):
    data_internacao = serializers.DateTimeField(required=False)
    laudo_aih_id = serializers.IntegerField(required=False, allow_null=True)
    procedimento_id = serializers.IntegerField(required=False, allow_null=True)
    procedencia_id = serializers.IntegerField()
    cid_principal_id = serializers.IntegerField(required=False, allow_null=True)
    carater_id = serializers.IntegerField()
    medico_id = serializers.IntegerField()
    clinica_id = serializers.IntegerField()
    especialidade_id = serializers.IntegerField()
    setor_origem = serializers.CharField(required=False, allow_null=True, allow_blank=True, max_length=2000)
    estabelecimento_solicitante = serializers.CharField(required=False, allow_null=True, allow_blank=True, max_length=2000)
    motivo_internacao = serializers.CharField(required=False, allow_null=True, allow_blank=True, max_length=2000)
    acompanhante = AcompanhanteInputSerializer(required=False, allow_null=True)
    paciente_id = serializers.IntegerField()
    setor_id = serializers.IntegerField()
    leito_id = serializers.IntegerField()
    atendimento_id = serializers.IntegerField(required=False, allow_null=True)
    profissional_id = serializers.IntegerField(required=False, allow_null=True)


class InternacaoUpdateSerializer(serializers.Serializer):
    leito_id = serializers.IntegerField(required=False, allow_null=True)
    setor_id = serializers.IntegerField(required=False, allow_null=True)
    data_alta_medica = serializers.DateTimeField(required=False, allow_null=True)
    data_alta = serializers.DateTimeField(required=False, allow_null=True)
    data_internacao = serializers.DateTimeField(required=False, allow_null=True)
    status = serializers.ChoiceField(choices=StatusInternacao.choices, required=False, allow_null=True)
    cid_alta_id = serializers.IntegerField(required=False, allow_null=True)
    diagnostico_alta = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    resumo_alta = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    orientacoes_alta = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    condicao_alta_opcao_id = serializers.IntegerField(required=False, allow_null=True)
    condicao_alta = serializers.CharField(required=False, allow_null=True, allow_blank=True, max_length=150)


class AltaHospitalarSerializer(serializers.Serializer):
    data_alta = serializers.DateTimeField(required=True)


class CancelarAltaHospitalarSerializer(serializers.Serializer):
    motivo = serializers.CharField(allow_blank=False, trim_whitespace=True, max_length=2000)


class CancelarAltaMedicaSerializer(CancelarAltaHospitalarSerializer):
    pass


# ==========================================
# Sinais Vitais, Balanço Hídrico, Escalas e Evolução
# ==========================================

class SinalVitalSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    profissional_id = serializers.IntegerField(read_only=True)
    profissional = ReferenciaNomeSerializer(read_only=True)
    pam = serializers.DecimalField(max_digits=6, decimal_places=2, read_only=True)
    saturacao_o2 = serializers.IntegerField(min_value=0, max_value=100)
    escala_dor = serializers.IntegerField(min_value=0, max_value=10)
    temperatura = serializers.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("0"))
    frequencia_cardiaca = serializers.IntegerField(min_value=0)
    pas = serializers.IntegerField(min_value=0)
    pad = serializers.IntegerField(min_value=0)
    frequencia_respiratoria = serializers.IntegerField(min_value=0)
    glicemia = serializers.IntegerField(min_value=0)

    class Meta:
        model = SinalVital
        fields = [
            "id",
            "internacao_id",
            "profissional_id",
            "profissional",
            "data_registro",
            "hora_registro",
            "temperatura",
            "frequencia_cardiaca",
            "pas",
            "pad",
            "pam",
            "frequencia_respiratoria",
            "saturacao_o2",
            "glicemia",
            "escala_dor",
            "observacoes",
        ]
        read_only_fields = ["id", "internacao_id", "profissional_id", "profissional", "pam"]


class ItemBalancoHidricoSerializer(serializers.ModelSerializer):
    classificacao = serializers.ChoiceField(source="tipo", choices=TipoItemBalanco.choices)
    ativo = serializers.BooleanField(source="status", default=True, required=False)

    class Meta:
        model = ItemBalancoHidrico
        fields = ["id", "descricao", "classificacao", "ativo"]
        read_only_fields = ["id"]

    def to_internal_value(self, data):
        if isinstance(data, dict):
            mutable = dict(data)
            if "classificacao" not in mutable and "tipo" in mutable:
                mutable["classificacao"] = mutable["tipo"]
            if "ativo" not in mutable and "status" in mutable:
                mutable["ativo"] = mutable["status"]
            data = mutable
        return super().to_internal_value(data)

    def validate_descricao(self, value: str) -> str:
        val = (value or "").strip()
        if not val:
            raise serializers.ValidationError("Descrição é obrigatória.")
        return val


class ItemRegistroBalancoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ItemBalancoHidrico
        fields = ["id", "descricao"]


class ViaRegistroBalancoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ViaAdministracao
        fields = ["id", "nome"]


class RegistroBalancoHidricoSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    profissional_id = serializers.IntegerField(read_only=True)
    item_id = serializers.IntegerField()
    via_id = serializers.IntegerField()
    profissional = ReferenciaNomeSerializer(read_only=True)
    item = ItemRegistroBalancoSerializer(read_only=True)
    via = ViaRegistroBalancoSerializer(read_only=True)

    class Meta:
        model = RegistroBalancoHidrico
        fields = [
            "id",
            "internacao_id",
            "profissional_id",
            "profissional",
            "tipo_registro",
            "data_registro",
            "hora_registro",
            "item_id",
            "via_id",
            "item",
            "via",
            "volume_ml",
            "peso_g",
            "ocorrencias",
            "observacoes",
        ]
        read_only_fields = ["id", "internacao_id", "profissional_id", "profissional", "item", "via"]


def _validar_pontuacoes_escala(attrs: dict, limites: dict[str, tuple[int, int]]):
    for campo, (minimo, maximo) in limites.items():
        valor = attrs.get(campo)
        if valor is not None and valor != NAO_TESTAVEL and not (minimo <= valor <= maximo):
            raise serializers.ValidationError(
                {campo: f"A pontuação deve estar entre {minimo} e {maximo}, ou ser 99 (NT)."}
            )
    return attrs


class EscalaGlasgowSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    usuario_id = serializers.IntegerField(read_only=True)
    usuario = ReferenciaNomeSerializer(read_only=True)
    score_total = serializers.SerializerMethodField()

    class Meta:
        model = EscalaGlasgow
        fields = [
            "id",
            "internacao_id",
            "usuario_id",
            "usuario",
            "data_hora_registro",
            "abertura_ocular",
            "resposta_verbal",
            "resposta_motora",
            "reatividade_pupilar",
            "score_total",
        ]
        read_only_fields = ["id", "internacao_id", "usuario_id", "usuario", "data_hora_registro", "score_total"]

    def validate(self, attrs):
        return _validar_pontuacoes_escala(attrs, LIMITES_GLASGOW)

    def get_score_total(self, obj):
        return obj.score_total


class EscalaMaddoxSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    usuario_id = serializers.IntegerField(read_only=True)
    usuario = ReferenciaNomeSerializer(read_only=True)
    grau = serializers.IntegerField(min_value=0, max_value=5)
    data_hora_registro = serializers.DateTimeField(required=True)
    score_total = serializers.IntegerField(read_only=True)
    descricao = serializers.CharField(read_only=True)

    class Meta:
        model = EscalaMaddox
        fields = ["id", "internacao_id", "usuario_id", "usuario", "data_hora_registro", "grau", "score_total", "descricao"]
        read_only_fields = ["id", "internacao_id", "usuario_id", "usuario", "score_total", "descricao"]

    def validate_data_hora_registro(self, valor):
        if valor > timezone.now():
            raise serializers.ValidationError("O registro não pode ter data e hora futuras.")
        internacao = self.context.get("internacao")
        if internacao and timezone.localdate(valor) < timezone.localdate(internacao.data_internacao):
            raise serializers.ValidationError("A data do registro não pode ser anterior à data de internação.")
        return valor


class EscalaBradenSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    usuario_id = serializers.IntegerField(read_only=True)
    usuario = ReferenciaNomeSerializer(read_only=True)
    score_total = serializers.SerializerMethodField()

    class Meta:
        model = EscalaBraden
        fields = [
            "id",
            "internacao_id",
            "usuario_id",
            "usuario",
            "data_hora_registro",
            "percepcao_sensorial",
            "umidade",
            "atividade",
            "mobilidade",
            "nutricao",
            "friccao_cisalhamento",
            "score_total",
        ]
        read_only_fields = ["id", "internacao_id", "usuario_id", "usuario", "data_hora_registro", "score_total"]

    def validate(self, attrs):
        return _validar_pontuacoes_escala(attrs, LIMITES_BRADEN)

    def get_score_total(self, obj):
        return obj.score_total


class EscalaNewsSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    usuario_id = serializers.IntegerField(read_only=True)
    usuario = ReferenciaNomeSerializer(read_only=True)
    score_total = serializers.IntegerField(read_only=True)
    pontos_parciais = serializers.DictField(read_only=True)
    frequencia_respiratoria = serializers.IntegerField(min_value=0)
    frequencia_cardiaca = serializers.IntegerField(min_value=0)
    pressao_sistolica = serializers.IntegerField(min_value=0)
    temperatura = serializers.DecimalField(max_digits=5, decimal_places=1, min_value=Decimal("0"))
    nivel_consciencia = serializers.IntegerField(min_value=0, max_value=3)

    class Meta:
        model = EscalaNews
        fields = [
            "id",
            "internacao_id",
            "usuario_id",
            "usuario",
            "data_hora_registro",
            "frequencia_respiratoria",
            "frequencia_cardiaca",
            "pressao_sistolica",
            "temperatura",
            "nivel_consciencia",
            "score_total",
            "pontos_parciais",
        ]
        read_only_fields = [
            "id",
            "internacao_id",
            "usuario_id",
            "usuario",
            "data_hora_registro",
            "score_total",
            "pontos_parciais",
        ]


class EscalaFugulinSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    usuario_id = serializers.IntegerField(read_only=True)
    usuario = ReferenciaNomeSerializer(read_only=True)
    data_hora_registro = serializers.DateTimeField(required=False)
    score_total = serializers.IntegerField(read_only=True)
    classificacao = serializers.CharField(read_only=True)

    estado_mental = serializers.IntegerField(min_value=1, max_value=4)
    oxigenacao = serializers.IntegerField(min_value=1, max_value=4)
    sinais_vitais = serializers.IntegerField(min_value=1, max_value=4)
    motilidade = serializers.IntegerField(min_value=1, max_value=4)
    deambulacao = serializers.IntegerField(min_value=1, max_value=4)
    alimentacao = serializers.IntegerField(min_value=1, max_value=4)
    cuidado_corporal = serializers.IntegerField(min_value=1, max_value=4)
    eliminacoes = serializers.IntegerField(min_value=1, max_value=4)
    terapeutica = serializers.IntegerField(min_value=1, max_value=4)
    integridade_cutanea = serializers.IntegerField(min_value=1, max_value=4)
    curativo = serializers.IntegerField(min_value=1, max_value=4)
    tempo_curativo = serializers.IntegerField(min_value=1, max_value=4)

    class Meta:
        model = EscalaFugulin
        fields = [
            "id",
            "internacao_id",
            "usuario_id",
            "usuario",
            "data_hora_registro",
            "estado_mental",
            "oxigenacao",
            "sinais_vitais",
            "motilidade",
            "deambulacao",
            "alimentacao",
            "cuidado_corporal",
            "eliminacoes",
            "terapeutica",
            "integridade_cutanea",
            "curativo",
            "tempo_curativo",
            "score_total",
            "classificacao",
        ]
        read_only_fields = [
            "id",
            "internacao_id",
            "usuario_id",
            "usuario",
            "score_total",
            "classificacao",
        ]


class ModeloEvolucaoSerializer(serializers.ModelSerializer):
    titulo = serializers.CharField(source="nome", max_length=255)
    conselho_id = serializers.IntegerField(required=False, allow_null=True)
    conselho = ConselhoSerializer(read_only=True)

    class Meta:
        model = ModeloEvolucao
        fields = ["id", "titulo", "nome", "conselho_id", "conselho", "tipo", "conteudo", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "nome", "conselho", "criado_em", "atualizado_em"]

    def to_internal_value(self, data):
        if isinstance(data, dict):
            mutable = dict(data)
            if "titulo" not in mutable and "nome" in mutable:
                mutable["titulo"] = mutable["nome"]
            data = mutable
        return super().to_internal_value(data)


class EvolucaoSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    profissional_id = serializers.IntegerField(read_only=True)
    profissional = ProfissionalSerializer(read_only=True)
    descricao = serializers.CharField(source="descricao_livre", required=False, allow_null=True, allow_blank=True)
    data_registro = serializers.DateTimeField(source="data_evolucao", required=False)

    class Meta:
        model = Evolucao
        fields = [
            "id",
            "internacao_id",
            "profissional_id",
            "tipo",
            "subjetivo",
            "objetivo",
            "avaliacao",
            "plano",
            "descricao",
            "descricao_livre",
            "data_registro",
            "data_evolucao",
            "criado_em",
            "atualizado_em",
            "profissional",
        ]
        read_only_fields = ["id", "internacao_id", "profissional_id", "descricao_livre", "data_evolucao", "criado_em", "atualizado_em", "profissional"]

    def to_internal_value(self, data):
        if isinstance(data, dict):
            mutable = dict(data)
            if "descricao" not in mutable and "descricao_livre" in mutable:
                mutable["descricao"] = mutable["descricao_livre"]
            if "data_registro" not in mutable and "data_evolucao" in mutable:
                mutable["data_registro"] = mutable["data_evolucao"]
            data = mutable
        return super().to_internal_value(data)


# ==========================================
# Nutrição (Dietas), Inaladores e Monitorizações
# ==========================================

class DietaResponseSerializer(serializers.Serializer):
    id = serializers.IntegerField(source="produto_id")
    produto_id = serializers.IntegerField()
    nome = serializers.CharField()
    descricao = serializers.CharField(allow_null=True, required=False)
    unidade = serializers.SerializerMethodField()
    ativo = serializers.BooleanField()
    status_cadastro = serializers.SerializerMethodField()
    dieta = serializers.SerializerMethodField()
    criado_em = serializers.DateTimeField()
    atualizado_em = serializers.DateTimeField(allow_null=True)

    def get_unidade(self, obj):
        prod = obj.produto if isinstance(obj, Dieta) else obj
        return prod.unidade_nome or ""

    def get_status_cadastro(self, obj):
        prod = obj.produto if isinstance(obj, Dieta) else obj
        return prod.status_cadastro

    def get_dieta(self, obj):
        dieta_obj = obj if isinstance(obj, Dieta) else getattr(obj, "dieta", None)
        if not dieta_obj:
            return None
        return {"tipo": dieta_obj.tipo}


class DietaWriteSerializer(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=["ORAL", "ENTERAL"], required=False)
    nome = serializers.CharField(max_length=200, required=False)
    descricao = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    ativo = serializers.BooleanField(required=False, default=True)


class TipoDietaMedicaSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoDietaMedica
        fields = ["id", "nome", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]


class InaladorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Inalador
        fields = ["id", "nome", "modalidade", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]


class MonitorizacaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Monitorizacao
        fields = ["id", "nome", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]


# ==========================================
# Banco de Sangue
# ==========================================

class HemocomponenteSerializer(serializers.ModelSerializer):
    valor_validade = serializers.IntegerField(min_value=1)

    class Meta:
        model = Hemocomponente
        fields = [
            "id",
            "codigo",
            "descricao",
            "unidade_validade",
            "valor_validade",
            "temperatura",
            "tipo_hemocomponente",
            "ativo",
        ]
        read_only_fields = ["id"]


class MovimentacaoBolsaResponseSerializer(serializers.ModelSerializer):
    bolsa_id = serializers.IntegerField(read_only=True)
    usuario_id = serializers.IntegerField(read_only=True)
    usuario = UsuarioSerializer(read_only=True)

    class Meta:
        model = MovimentacaoBolsaSangue
        fields = ["id", "bolsa_id", "usuario_id", "tipo_movimentacao", "observacao", "data_movimentacao", "usuario"]


class BolsaSangueSerializer(serializers.ModelSerializer):
    hemocomponente_id = serializers.PrimaryKeyRelatedField(
        source="hemocomponente",
        queryset=Hemocomponente.objects.all(),
    )
    hemocomponente = HemocomponenteSerializer(read_only=True)
    movimentacoes = MovimentacaoBolsaResponseSerializer(many=True, read_only=True)

    class Meta:
        model = BolsaSangue
        fields = [
            "id",
            "codigo_externo",
            "tipo_sanguineo",
            "hemocomponente_id",
            "volume_ml",
            "data_coleta",
            "data_validade",
            "status",
            "criado_em",
            "atualizado_em",
            "hemocomponente",
            "movimentacoes",
        ]
        read_only_fields = ["id", "criado_em", "atualizado_em", "hemocomponente", "movimentacoes"]


class PedidoBolsaItemCreateSerializer(serializers.Serializer):
    hemocomponente_id = serializers.IntegerField()
    quantidade_solicitada = serializers.IntegerField(default=1, min_value=1)


class PedidoBolsaItemResponseSerializer(serializers.ModelSerializer):
    pedido_id = serializers.IntegerField(read_only=True)
    hemocomponente_id = serializers.IntegerField(read_only=True)
    hemocomponente = HemocomponenteSerializer(read_only=True)

    class Meta:
        model = PedidoBolsaSangueItem
        fields = [
            "id",
            "pedido_id",
            "hemocomponente_id",
            "quantidade_solicitada",
            "quantidade_atendida",
            "status",
            "hemocomponente",
        ]


class PedidoBolsaCreateSerializer(serializers.Serializer):
    internacao_id = serializers.IntegerField()
    tipo_sanguineo_paciente = serializers.ChoiceField(choices=TipoSanguineo.choices)
    observacao = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    prescricao_id = serializers.IntegerField(required=False, allow_null=True)
    usuario_id = serializers.IntegerField(required=False, allow_null=True)
    itens = PedidoBolsaItemCreateSerializer(many=True)


class PedidoBolsaResponseSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    prescricao_id = serializers.IntegerField(read_only=True, allow_null=True)
    usuario_id = serializers.IntegerField(read_only=True)
    itens = PedidoBolsaItemResponseSerializer(many=True, read_only=True)
    internacao = InternacaoResponseSerializer(read_only=True)
    usuario = UsuarioSerializer(read_only=True)

    class Meta:
        model = PedidoBolsaSangue
        fields = [
            "id",
            "codigo_pedido",
            "internacao_id",
            "tipo_sanguineo_paciente",
            "observacao",
            "status",
            "prescricao_id",
            "usuario_id",
            "data_pedido",
            "itens",
            "internacao",
            "usuario",
        ]


class AtendimentoPedidoBolsaItemSerializer(serializers.Serializer):
    item_id = serializers.IntegerField()
    bolsa_ids = serializers.ListField(child=serializers.IntegerField(), allow_empty=False)


class AtendimentoPedidoBolsaSerializer(serializers.Serializer):
    pedido_id = serializers.IntegerField(required=False)
    itens = AtendimentoPedidoBolsaItemSerializer(many=True)
    observacao = serializers.CharField(required=False, allow_null=True, allow_blank=True)


# ==========================================
# Modelos de Prescrição, Prescrições e Antimicrobianos
# ==========================================

class ModeloPrescricaoItemSerializer(serializers.ModelSerializer):
    modelo_id = serializers.IntegerField(read_only=True)
    modelo_prescricao_id = serializers.IntegerField(source="modelo_id", read_only=True)
    produto_id = serializers.IntegerField(required=False, allow_null=True)
    exame_id = serializers.IntegerField(required=False, allow_null=True)
    procedimento_id = serializers.IntegerField(required=False, allow_null=True)
    especialidade_id = serializers.IntegerField(required=False, allow_null=True)
    monitorizacao_id = serializers.IntegerField(required=False, allow_null=True)
    inalador_id = serializers.IntegerField(required=False, allow_null=True)
    hemocomponente_id = serializers.IntegerField(required=False, allow_null=True)
    principios_ativos_ids = serializers.SerializerMethodField()

    class Meta:
        model = ModeloPrescricaoItem
        fields = [
            "id",
            "modelo_id",
            "modelo_prescricao_id",
            "item_tipo",
            "ordem",
            "produto_id",
            "exame_id",
            "procedimento_id",
            "especialidade_id",
            "monitorizacao_id",
            "inalador_id",
            "hemocomponente_id",
            "item_nome",
            "horario_inicio",
            "detalhes_json",
            "principios_ativos_ids",
            "criado_em",
        ]

    def get_principios_ativos_ids(self, obj):
        if not obj.produto_id:
            return []
        from apps.estoque.models import MedicamentoPrincipioAtivo

        return list(
            MedicamentoPrincipioAtivo.objects.filter(medicamento__produto_id=obj.produto_id).values_list(
                "principio_ativo_id", flat=True
            )
        )
        read_only_fields = ["id", "modelo_id", "modelo_prescricao_id", "criado_em"]


class ModeloPrescricaoSerializer(serializers.ModelSerializer):
    usuario_id = serializers.IntegerField(read_only=True)
    itens = ModeloPrescricaoItemSerializer(many=True, required=False)
    total_itens = serializers.SerializerMethodField()

    class Meta:
        model = ModeloPrescricao
        fields = [
            "id",
            "nome",
            "usuario_id",
            "descricao",
            "orientacoes_gerais",
            "ativo",
            "total_itens",
            "criado_em",
            "atualizado_em",
            "itens",
        ]
        read_only_fields = ["id", "usuario_id", "total_itens", "criado_em", "atualizado_em"]

    def get_total_itens(self, obj: ModeloPrescricao) -> int:
        return obj.itens.count()

    def create(self, validated_data):
        itens_data = validated_data.pop("itens", [])
        modelo = ModeloPrescricao.objects.create(**validated_data)
        for idx, item in enumerate(itens_data):
            if "ordem" not in item:
                item["ordem"] = idx
            ModeloPrescricaoItem.objects.create(modelo=modelo, **item)
        return modelo

    def update(self, instance, validated_data):
        itens_data = validated_data.pop("itens", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if itens_data is not None:
            instance.itens.all().delete()
            for idx, item in enumerate(itens_data):
                if "ordem" not in item:
                    item["ordem"] = idx
                ModeloPrescricaoItem.objects.create(modelo=instance, **item)
        return instance


class TratamentoAntimicrobianoSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    produto_id = serializers.IntegerField(read_only=True)
    prescricao_inicio_id = serializers.IntegerField(read_only=True, allow_null=True)
    suspenso_por_usuario_id = serializers.IntegerField(read_only=True, allow_null=True)
    produto_nome = serializers.CharField(source="produto.nome", read_only=True)

    class Meta:
        model = TratamentoAntimicrobiano
        fields = [
            "id",
            "internacao_id",
            "produto_id",
            "produto_nome",
            "prescricao_inicio_id",
            "data_inicio",
            "duracao_prevista_dias",
            "dia_atual",
            "status",
            "motivo_suspensao",
            "suspenso_em",
            "suspenso_por_usuario_id",
            "criado_em",
            "atualizado_em",
        ]


class PrescricaoItemWriteSerializer(serializers.Serializer):
    tratamento_id = serializers.IntegerField(required=False, allow_null=True)
    dia_tratamento = serializers.IntegerField(required=False, allow_null=True, min_value=2)
    item_tipo = serializers.ChoiceField(choices=ItemTipoPrescricao.choices)
    ordem = serializers.IntegerField(default=0, min_value=0)
    produto_id = serializers.IntegerField(required=False, allow_null=True)
    exame_id = serializers.IntegerField(required=False, allow_null=True)
    procedimento_id = serializers.IntegerField(required=False, allow_null=True)
    especialidade_id = serializers.IntegerField(required=False, allow_null=True)
    monitorizacao_id = serializers.IntegerField(required=False, allow_null=True)
    inalador_id = serializers.IntegerField(required=False, allow_null=True)
    hemocomponente_id = serializers.IntegerField(required=False, allow_null=True)
    item_nome = serializers.CharField(max_length=255)
    horario_inicio = serializers.CharField(max_length=10, required=False, allow_null=True, allow_blank=True)
    detalhes_json = serializers.DictField(required=False, allow_null=True)

    def validate(self, attrs):
        item_tipo = attrs.get("item_tipo")
        if item_tipo == ItemTipoPrescricao.INTER_CONSULTA:
            raise serializers.ValidationError("Solicite a interconsulta diretamente na internação.")
        if item_tipo == ItemTipoPrescricao.DIETA_ENTERAL:
            raise serializers.ValidationError("Selecione Dieta Enteral no catálogo de tipos de dieta.")
        if item_tipo == ItemTipoPrescricao.DIETA:
            det = attrs.get("detalhes_json") or {}
            if not isinstance(det, dict) or not det.get("tipo_dieta_id"):
                raise serializers.ValidationError("Selecione um tipo de dieta para a indicação médica.")

        campo_por_tipo = {
            ItemTipoPrescricao.MEDICACAO: "produto_id",
            ItemTipoPrescricao.SORO: "produto_id",
            ItemTipoPrescricao.EXAME: "exame_id",
            ItemTipoPrescricao.PROCEDIMENTO: "procedimento_id",
            ItemTipoPrescricao.INTER_CONSULTA: "especialidade_id",
            ItemTipoPrescricao.MONITORIZACAO: "monitorizacao_id",
            ItemTipoPrescricao.INALACAO: "inalador_id",
            ItemTipoPrescricao.HEMOTERAPIA: "hemocomponente_id",
        }
        campo_esperado = campo_por_tipo.get(item_tipo)
        if campo_esperado and not attrs.get(campo_esperado):
            raise serializers.ValidationError(f"{campo_esperado} é obrigatório para itens do tipo {item_tipo}")

        campos_fk = {
            "produto_id",
            "exame_id",
            "procedimento_id",
            "especialidade_id",
            "monitorizacao_id",
            "inalador_id",
            "hemocomponente_id",
        }
        incompativeis = [
            c for c in campos_fk if c != campo_esperado and attrs.get(c) is not None
        ]
        if incompativeis:
            raise serializers.ValidationError(
                f"Item {item_tipo} contém vínculos incompatíveis: {', '.join(sorted(incompativeis))}"
            )
        if item_tipo == ItemTipoPrescricao.INALACAO:
            from .terapia_inalatoria import validar_terapia
            attrs["detalhes_json"] = validar_terapia(attrs["inalador_id"], attrs.get("detalhes_json"))
        return attrs


class PrescricaoCreateSerializer(serializers.Serializer):
    internacao_id = serializers.IntegerField()
    tipo = serializers.ChoiceField(choices=PrescricaoTipo.choices, default=PrescricaoTipo.ATUAL)
    orientacoes_gerais = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    itens = PrescricaoItemWriteSerializer(many=True, allow_empty=False)


class PrescricaoUpdateSerializer(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=PrescricaoTipo.choices, required=False)
    orientacoes_gerais = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    itens = PrescricaoItemWriteSerializer(many=True, required=False, allow_empty=False)


class PrescricaoItemResponseSerializer(serializers.ModelSerializer):
    prescricao_id = serializers.IntegerField(read_only=True)
    tratamento_id = serializers.IntegerField(read_only=True, allow_null=True)
    produto_id = serializers.IntegerField(read_only=True, allow_null=True)
    exame_id = serializers.IntegerField(read_only=True, allow_null=True)
    procedimento_id = serializers.IntegerField(read_only=True, allow_null=True)
    especialidade_id = serializers.IntegerField(read_only=True, allow_null=True)
    monitorizacao_id = serializers.IntegerField(read_only=True, allow_null=True)
    inalador_id = serializers.IntegerField(read_only=True, allow_null=True)
    hemocomponente_id = serializers.IntegerField(read_only=True, allow_null=True)
    cancelado_por_usuario_id = serializers.IntegerField(read_only=True, allow_null=True)
    cancelado_por_nome = serializers.SerializerMethodField()

    produto = ReferenciaNomeSerializer(read_only=True)
    exame = ReferenciaNomeSerializer(read_only=True)
    procedimento = ReferenciaNomeSerializer(read_only=True)
    especialidade = ReferenciaNomeSerializer(read_only=True)
    monitorizacao = ReferenciaNomeSerializer(read_only=True)
    inalador = ReferenciaNomeSerializer(read_only=True)
    hemocomponente = ReferenciaNomeSerializer(read_only=True)
    principios_ativos_ids = serializers.SerializerMethodField()

    class Meta:
        model = PrescricaoItem
        fields = [
            "id",
            "prescricao_id",
            "tratamento_id",
            "dia_tratamento",
            "continuacao_antimicrobiano",
            "item_tipo",
            "ordem",
            "produto_id",
            "exame_id",
            "procedimento_id",
            "especialidade_id",
            "monitorizacao_id",
            "inalador_id",
            "hemocomponente_id",
            "item_nome",
            "horario_inicio",
            "detalhes_json",
            "cancelado",
            "cancelado_em",
            "cancelado_por_usuario_id",
            "cancelado_por_nome",
            "motivo_cancelamento",
            "produto",
            "exame",
            "procedimento",
            "especialidade",
            "monitorizacao",
            "inalador",
            "hemocomponente",
            "principios_ativos_ids",
        ]

    def get_principios_ativos_ids(self, obj):
        if not obj.produto_id:
            return []
        from apps.estoque.models import MedicamentoPrincipioAtivo

        return list(
            MedicamentoPrincipioAtivo.objects.filter(medicamento__produto_id=obj.produto_id).values_list(
                "principio_ativo_id", flat=True
            )
        )

    def get_cancelado_por_nome(self, obj):
        u = getattr(obj, "cancelado_por_usuario", None)
        if not u:
            return None
        return getattr(u, "nome", None) or getattr(u, "username", None) or getattr(u, "email", None)


class PrescricaoPeriodoSerializer(serializers.Serializer):
    data_inicio = serializers.CharField(required=False, allow_blank=True)
    data_fim = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        limites = {}
        fim_exclusivo = False
        for campo in ("data_inicio", "data_fim"):
            valor = attrs.get(campo)
            if not valor:
                continue
            try:
                if re.fullmatch(r"\d{4}-\d{2}-\d{2}", valor):
                    dia = serializers.DateField().run_validation(valor)
                    if campo == "data_fim":
                        dia += timedelta(days=1)
                        fim_exclusivo = True
                    limites[campo] = timezone.make_aware(datetime.combine(dia, time.min))
                else:
                    limites[campo] = serializers.DateTimeField().run_validation(valor)
            except (serializers.ValidationError, OverflowError) as erro:
                raise serializers.ValidationError({campo: getattr(erro, "detail", "Data fora do intervalo válido.")})
        inicio, fim = limites.get("data_inicio"), limites.get("data_fim")
        if inicio and fim and (inicio > fim or (fim_exclusivo and inicio == fim)):
            raise serializers.ValidationError({"data_fim": "A data final deve ser igual ou posterior à data inicial."})
        limites["fim_exclusivo"] = fim_exclusivo
        return limites


class PrescricaoResponseSerializer(serializers.ModelSerializer):
    situacao = serializers.SerializerMethodField()
    vigente = serializers.SerializerMethodField()

    def get_situacao(self, obj):
        return situacao_prescricao(obj)

    def get_vigente(self, obj):
        return prescricao_vigente(obj)

    internacao_id = serializers.IntegerField(read_only=True, allow_null=True)
    atendimento_id = serializers.IntegerField(read_only=True, allow_null=True)
    profissional_id = serializers.IntegerField(read_only=True)
    prescricao_origem_id = serializers.IntegerField(read_only=True, allow_null=True)
    profissional = ProfissionalSerializer(read_only=True)
    internacao = InternacaoListagemSerializer(read_only=True)
    itens = PrescricaoItemResponseSerializer(many=True, read_only=True)

    class Meta:
        model = Prescricao
        fields = [
            "id",
            "internacao_id",
            "atendimento_id",
            "profissional_id",
            "tipo",
            "status",
            "situacao",
            "vigente",
            "vigencia_inicio",
            "vigencia_fim",
            "assinada_em",
            "cancelada_em",
            "motivo_cancelamento",
            "prescricao_origem_id",
            "versao",
            "orientacoes_gerais",
            "criado_em",
            "atualizado_em",
            "profissional",
            "internacao",
            "itens",
        ]


# ==========================================
# Inter-Consulta
# ==========================================

class InterConsultaResponseSerializer(serializers.ModelSerializer):
    internacao_id = serializers.IntegerField(read_only=True)
    especialidade_solicitada_id = serializers.IntegerField(read_only=True)
    profissional_solicitante_id = serializers.IntegerField(read_only=True)
    profissional_respondente_id = serializers.IntegerField(read_only=True, allow_null=True)

    especialidade_solicitada = EspecialidadeSerializer(read_only=True)
    profissional_solicitante = ProfissionalSerializer(read_only=True)
    profissional_respondente = ProfissionalSerializer(read_only=True)
    internacao = InternacaoListagemSerializer(read_only=True)

    class Meta:
        model = InterConsulta
        fields = [
            "id",
            "internacao_id",
            "especialidade_solicitada_id",
            "profissional_solicitante_id",
            "profissional_respondente_id",
            "prioridade",
            "motivo",
            "hipotese_diagnostica",
            "parecer",
            "conduta_sugerida",
            "status",
            "data_solicitacao",
            "data_resposta",
            "criado_em",
            "atualizado_em",
            "especialidade_solicitada",
            "profissional_solicitante",
            "profissional_respondente",
            "internacao",
        ]
