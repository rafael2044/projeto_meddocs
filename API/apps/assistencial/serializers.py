import re
import secrets
from datetime import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from django.db import IntegrityError, transaction
from django.db.models import Max
from rest_framework import serializers
from django.utils import timezone

from apps.accounts.models import Especialidade, Profissional
from apps.accounts.serializers import EspecialidadeSerializer, ProfissionalResponseSerializer
from apps.assistencial.models import (
    CID,
    Agendamento,
    Atendimento,
    AtendimentoExame,
    AtendimentoProcedimento,
    AtendimentoProduto,
    CategoriaAlergia,
    ClassificacaoRisco,
    DesfechoAtendimento,
    Exame,
    FichaExame,
    FilaSenha,
    GravidadeAlergia,
    Guiche,
    LaudoExame,
    ModalidadeAtendimento,
    ModalidadeExame,
    ModeloLaudo,
    Paciente,
    PacienteAlergia,
    PacienteHistoricoSaude,
    PacienteMedicamentoUso,
    Pacote,
    PacotePaciente,
    PrioridadeLegal,
    Procedimento,
    ProcedenciaAtendimento,
    SalaAtendimento,
    StatusAgendamento,
    StatusAtendimento,
    StatusFichaExame,
    StatusSenha,
    TipoAgendamento,
    TipoExame,
    TipoHistoricoSaude,
    TipoSenha,
    TipoSenhaPrioridade,
    TipoTriagem,
)
from apps.core.services import RegrasFuncionamentoService, get_config_valor
from apps.core.utils import normalize_cpf

BR_TZ = ZoneInfo("America/Sao_Paulo")


def gerar_num_ficha_unico(model_cls) -> int:
    for _ in range(15):
        candidato = secrets.randbelow(999999999 - 100000 + 1) + 100000
        if not model_cls.objects.filter(num_ficha=candidato).exists():
            return candidato
    raise serializers.ValidationError("Não foi possível gerar um número de ficha único.")


def gerar_numero_prontuario_lcg(seed: int) -> str:
    m = 9000000
    a = 4914061
    c = 1000003
    resultado = (seed * a + c) % m
    return str(resultado + 1000000)


class CIDSerializer(serializers.ModelSerializer):
    codigo = serializers.CharField(max_length=10)
    descricao = serializers.CharField(min_length=3, max_length=255)

    class Meta:
        model = CID
        fields = ["id", "codigo", "descricao", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_codigo(self, value):
        cleaned = value.strip().upper()
        qs = CID.objects.filter(codigo__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este código CID já está cadastrado.")
        return cleaned


class TipoExameSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=255)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = TipoExame
        fields = ["id", "nome", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = TipoExame.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este tipo de exame já está cadastrado.")
        return cleaned


class ExameSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=255)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    tipo_exame_id = serializers.PrimaryKeyRelatedField(
        queryset=TipoExame.objects.all(),
        source="tipo_exame",
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Exame
        fields = ["id", "nome", "descricao", "ativo", "tipo_exame_id", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = Exame.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este exame já está cadastrado.")
        return cleaned


class ModeloLaudoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=255)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    tipo_exame_id = serializers.PrimaryKeyRelatedField(
        queryset=TipoExame.objects.all(),
        source="tipo_exame",
        required=False,
        allow_null=True,
    )

    class Meta:
        model = ModeloLaudo
        fields = ["id", "nome", "descricao", "tipo_exame_id", "ativo", "conteudo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]


class ProcedimentoSerializer(serializers.ModelSerializer):
    codigo = serializers.CharField(min_length=3, max_length=20)
    nome = serializers.CharField(min_length=3, max_length=255)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    valor = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0"), default=Decimal("0"))

    class Meta:
        model = Procedimento
        fields = ["id", "codigo", "nome", "descricao", "ativo", "valor", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_codigo(self, value):
        cleaned = value.strip()
        qs = Procedimento.objects.filter(codigo__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este código de procedimento já está cadastrado.")
        return cleaned


class PacoteSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=3, max_length=100)
    especialidade_id = serializers.PrimaryKeyRelatedField(
        queryset=Especialidade.objects.all(),
        source="especialidade",
    )
    especialidade = EspecialidadeSerializer(read_only=True)
    quant_sessoes = serializers.IntegerField(min_value=1, max_value=100)
    valor_sessao = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0"))
    valor_base = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0"))

    class Meta:
        model = Pacote
        fields = [
            "id",
            "nome",
            "especialidade_id",
            "especialidade",
            "quant_sessoes",
            "valor_sessao",
            "valor_base",
            "ativo",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = ["id", "especialidade", "criado_em", "atualizado_em"]


def _obter_internacao_ativa_paciente(obj):
    cache_attr = "_internacao_ativa_cache"
    if hasattr(obj, cache_attr):
        return getattr(obj, cache_attr)

    prefetched = getattr(obj, "_internacoes_ativas", None)
    if prefetched is not None:
        intn = prefetched[0] if prefetched else None
    else:
        from apps.internacao.models import Internacao, StatusInternacao

        intn = (
            Internacao.objects.select_related("setor", "leito")
            .filter(paciente_id=obj.id, status=StatusInternacao.ATIVA)
            .order_by("-data_internacao", "-id")
            .first()
        )
    setattr(obj, cache_attr, intn)
    return intn


def _serializar_internacao_ativa(intn):
    if not intn:
        return None
    return {
        "id": intn.id,
        "num_ficha": intn.num_ficha,
        "setor": intn.setor.nome if intn.setor_id else None,
        "leito": intn.leito.numero if intn.leito_id else None,
        "data_internacao": intn.data_internacao,
    }


class PacienteSerializer(serializers.ModelSerializer):
    cep = serializers.CharField(required=False, allow_null=True, allow_blank=True, max_length=9)
    numero_prontuario = serializers.CharField(read_only=True)
    nome = serializers.CharField(min_length=3, max_length=100)
    cpf = serializers.CharField()
    sexo = serializers.ChoiceField(choices=["M", "F"])
    possui_alergias = serializers.SerializerMethodField()
    alergias_ativas = serializers.SerializerMethodField()
    esta_internado = serializers.SerializerMethodField()
    internacao_ativa = serializers.SerializerMethodField()

    class Meta:
        model = Paciente
        fields = [
            "id",
            "numero_prontuario",
            "nome",
            "cpf",
            "data_nascimento",
            "raca_cor",
            "religiao",
            "sexo",
            "nome_mae",
            "nome_pai",
            "telefone",
            "email",
            "cartao_sus",
            "endereco",
            "numero",
            "bairro",
            "cidade",
            "uf",
            "cep",
            "nega_alergias",
            "possui_alergias",
            "alergias_ativas",
            "esta_internado",
            "internacao_ativa",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = [
            "id",
            "numero_prontuario",
            "possui_alergias",
            "alergias_ativas",
            "esta_internado",
            "internacao_ativa",
            "criado_em",
            "atualizado_em",
        ]

    def get_esta_internado(self, obj):
        return _obter_internacao_ativa_paciente(obj) is not None

    def get_internacao_ativa(self, obj):
        return _serializar_internacao_ativa(_obter_internacao_ativa_paciente(obj))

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

    def validate_uf(self, value):
        if not value:
            return value
        value = value.upper()
        if value not in {
            "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
            "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
        }:
            raise serializers.ValidationError("Informe uma UF válida.")
        return value

    def validate_cep(self, value):
        if not value:
            return value
        if not re.fullmatch(r"[0-9]{5}-?[0-9]{3}", value):
            raise serializers.ValidationError("O CEP deve conter 8 dígitos.")
        return value.replace("-", "")

    def validate_cpf(self, value):
        try:
            cpf = normalize_cpf(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc
        qs = Paciente.objects.filter(cpf=cpf)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este CPF já está cadastrado no sistema.")
        return cpf

    def validate_cartao_sus(self, value):
        if not value:
            return None
        digits = "".join(filter(str.isdigit, str(value)))
        if len(digits) != 15:
            raise serializers.ValidationError("O Cartão SUS deve conter 15 dígitos.")
        qs = Paciente.objects.filter(cartao_sus=digits)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este Cartão SUS já está cadastrado no sistema.")
        return digits

    def create(self, validated_data):
        for tentativa in range(10):
            max_id = Paciente.objects.aggregate(m=Max("id"))["m"] or 0
            seed = max_id + tentativa + 1
            candidato = gerar_numero_prontuario_lcg(seed)
            if Paciente.objects.filter(numero_prontuario=candidato).exists():
                candidato = gerar_numero_prontuario_lcg(seed + 7919)
                if Paciente.objects.filter(numero_prontuario=candidato).exists():
                    continue
            validated_data["numero_prontuario"] = candidato
            try:
                with transaction.atomic():
                    return Paciente.objects.create(**validated_data)
            except IntegrityError:
                continue
        raise serializers.ValidationError("Não foi possível gerar um número de prontuário único.")


class PacienteListagemSerializer(serializers.ModelSerializer):
    esta_internado = serializers.SerializerMethodField()
    internacao_ativa = serializers.SerializerMethodField()

    class Meta:
        model = Paciente
        fields = [
            "id",
            "numero_prontuario",
            "nome",
            "cpf",
            "cartao_sus",
            "data_nascimento",
            "telefone",
            "esta_internado",
            "internacao_ativa",
        ]

    def get_esta_internado(self, obj):
        return _obter_internacao_ativa_paciente(obj) is not None

    def get_internacao_ativa(self, obj):
        return _serializar_internacao_ativa(_obter_internacao_ativa_paciente(obj))


class PacoteSimplesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pacote
        fields = ["id", "nome"]


class PacoteAtivoPacienteSerializer(serializers.ModelSerializer):
    pacote_id = serializers.IntegerField(source="pacote.id", read_only=True)
    pacote = PacoteSimplesSerializer(read_only=True)

    class Meta:
        model = PacotePaciente
        fields = ["id", "pacote_id", "sessoes_restantes", "pacote"]


class PacienteDetalhePacoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Paciente
        fields = ["id", "nome", "cpf", "numero_prontuario"]


class PacoteDetalheSerializer(serializers.ModelSerializer):
    especialidade_id = serializers.IntegerField(source="especialidade.id", read_only=True)

    class Meta:
        model = Pacote
        fields = ["id", "nome", "especialidade_id", "quant_sessoes", "valor_sessao", "valor_base", "ativo"]


class AtendimentoResumoPacoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Atendimento
        fields = ["id", "num_ficha", "data_inicio", "data_termino", "status", "modalidade", "valor"]


class PacotePacienteSerializer(serializers.ModelSerializer):
    pacote_id = serializers.PrimaryKeyRelatedField(
        queryset=Pacote.objects.all(),
        source="pacote",
        error_messages={"does_not_exist": "Pacote não encontrado."},
    )
    paciente_id = serializers.PrimaryKeyRelatedField(
        queryset=Paciente.objects.all(),
        source="paciente",
        error_messages={"does_not_exist": "Paciente não encontrado."},
    )
    desconto = serializers.DecimalField(
        max_digits=18,
        decimal_places=6,
        min_value=Decimal("0"),
        max_value=Decimal("1000000"),
        default=Decimal("0"),
    )
    pacote = PacoteDetalheSerializer(read_only=True)
    paciente = PacienteDetalhePacoteSerializer(read_only=True)
    atendimentos = AtendimentoResumoPacoteSerializer(many=True, read_only=True)

    class Meta:
        model = PacotePaciente
        fields = [
            "id",
            "pacote_id",
            "paciente_id",
            "desconto",
            "valor_final",
            "sessoes_totais",
            "sessoes_restantes",
            "ativo",
            "criado_em",
            "atualizado_em",
            "pacote",
            "paciente",
            "atendimentos",
        ]
        read_only_fields = [
            "id",
            "valor_final",
            "sessoes_totais",
            "sessoes_restantes",
            "criado_em",
            "atualizado_em",
            "pacote",
            "paciente",
            "atendimentos",
        ]

    def validate(self, attrs):
        pacote = attrs.get("pacote")
        if self.instance is None and pacote and not pacote.ativo:
            raise serializers.ValidationError({"pacote_id": "Pacote inativo."})
        return attrs

    def create(self, validated_data):
        pacote: Pacote = validated_data["pacote"]
        desconto = validated_data.get("desconto") or Decimal("0")
        validated_data["valor_final"] = max(pacote.valor_base - desconto, Decimal("0"))
        validated_data["sessoes_totais"] = pacote.quant_sessoes
        validated_data["sessoes_restantes"] = pacote.quant_sessoes
        return PacotePaciente.objects.create(**validated_data)


class PacotePacienteUpdateSerializer(serializers.ModelSerializer):
    pacote_id = serializers.PrimaryKeyRelatedField(queryset=Pacote.objects.all(), source="pacote", required=False)
    paciente_id = serializers.PrimaryKeyRelatedField(queryset=Paciente.objects.all(), source="paciente", required=False)

    class Meta:
        model = PacotePaciente
        fields = [
            "pacote_id",
            "paciente_id",
            "desconto",
            "valor_final",
            "sessoes_totais",
            "sessoes_restantes",
            "ativo",
        ]


class GuicheSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=50)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = Guiche
        fields = ["id", "nome", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = Guiche.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Já existe um guichê com este nome.")
        return cleaned


class GuicheSimplesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Guiche
        fields = ["id", "nome"]


class SalaAtendimentoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=1, max_length=80)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = SalaAtendimento
        fields = ["id", "nome", "tipo", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = SalaAtendimento.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Já existe uma sala/consultório cadastrado com este nome.")
        return cleaned


class FilaSenhaCreateSerializer(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=TipoSenha.choices)
    tipo_senha = serializers.ChoiceField(choices=TipoSenhaPrioridade.choices)


class FilaSenhaChamarSerializer(serializers.Serializer):
    guiche_id = serializers.IntegerField()


class FilaSenhaResponseSerializer(serializers.ModelSerializer):
    guiche_id = serializers.IntegerField(source="guiche.id", read_only=True, allow_null=True)
    chamada_por_id = serializers.IntegerField(source="chamada_por.id", read_only=True, allow_null=True)
    atendimento_id = serializers.IntegerField(source="atendimento.id", read_only=True, allow_null=True)
    ficha_exame_id = serializers.IntegerField(source="ficha_exame.id", read_only=True, allow_null=True)
    guiche = GuicheSimplesSerializer(read_only=True)

    class Meta:
        model = FilaSenha
        fields = [
            "id",
            "codigo",
            "tipo",
            "tipo_senha",
            "status",
            "local",
            "guiche_id",
            "chamada_por_id",
            "chamada_em",
            "atendimento_id",
            "ficha_exame_id",
            "criado_em",
            "atualizado_em",
            "guiche",
        ]


class TipoExameSimplesSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoExame
        fields = ["id", "nome"]


class ExameSimplesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exame
        fields = ["id", "nome"]


class BuscaAgendamentosSenhaSerializer(serializers.Serializer):
    senha_id = serializers.IntegerField(min_value=1)
    data = serializers.DateField(required=False, default=timezone.localdate)
    tipo_busca = serializers.ChoiceField(choices=["nome", "cpf", "prontuario"], default="nome")
    busca = serializers.CharField(required=False, allow_blank=True, max_length=100, trim_whitespace=True)


class ConfirmarAgendamentoSenhaSerializer(serializers.Serializer):
    senha_id = serializers.IntegerField(min_value=1)
    registrar_chegada = serializers.BooleanField(default=False)


class AgendamentoSerializer(serializers.ModelSerializer):
    cpf_paciente = serializers.CharField(required=False, allow_blank=True, max_length=14)
    paciente_id = serializers.PrimaryKeyRelatedField(
        queryset=Paciente.objects.all(),
        source="paciente",
        required=False,
        allow_null=True,
        error_messages={"does_not_exist": "Paciente não encontrado."},
    )
    profissional_id = serializers.PrimaryKeyRelatedField(
        queryset=Profissional.objects.all(),
        source="profissional",
        error_messages={"does_not_exist": "Profissional não encontrado."},
    )
    especialidade_id = serializers.PrimaryKeyRelatedField(
        queryset=Especialidade.objects.all(),
        source="especialidade",
        error_messages={"does_not_exist": "Especialidade não encontrada."},
    )
    tipo_exame_id = serializers.PrimaryKeyRelatedField(
        queryset=TipoExame.objects.all(),
        source="tipo_exame",
        required=False,
        allow_null=True,
    )
    exame_id = serializers.PrimaryKeyRelatedField(
        queryset=Exame.objects.all(),
        source="exame",
        required=False,
        allow_null=True,
    )

    paciente = PacienteSerializer(read_only=True)
    profissional = ProfissionalResponseSerializer(read_only=True)
    especialidade = EspecialidadeSerializer(read_only=True)
    tipo_exame = TipoExameSimplesSerializer(read_only=True)
    exame = ExameSimplesSerializer(read_only=True)

    class Meta:
        model = Agendamento
        fields = [
            "id",
            "paciente_id",
            "nome_paciente",
            "telefone_paciente",
            "cpf_paciente",
            "profissional_id",
            "especialidade_id",
            "data_hora",
            "observacoes",
            "tipo",
            "tipo_exame_id",
            "exame_id",
            "status",
            "paciente",
            "profissional",
            "especialidade",
            "tipo_exame",
            "exame",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = [
            "id",
            "status",
            "paciente",
            "profissional",
            "especialidade",
            "tipo_exame",
            "exame",
            "criado_em",
            "atualizado_em",
        ]

    def validate(self, attrs):
        if not attrs.get("paciente") and len((attrs.get("nome_paciente") or "").strip()) < 3:
            raise serializers.ValidationError({"nome_paciente": "Informe o nome do paciente sem cadastro (mínimo 3 caracteres)."})
        tipo = attrs.get("tipo", TipoAgendamento.CONSULTA)
        if tipo == TipoAgendamento.EXAME:
            if not attrs.get("tipo_exame") or not attrs.get("exame"):
                raise serializers.ValidationError(
                    "Para agendamento de exame, o tipo de exame e o exame são obrigatórios."
                )

        data_hora: datetime = attrs["data_hora"].replace(second=0, microsecond=0)
        attrs["data_hora"] = data_hora

        regras = RegrasFuncionamentoService.obter()
        hora_abertura = regras["HORA_ABERTURA"]
        hora_fechamento = regras["HORA_FECHAMENTO"]
        hora_local = data_hora.astimezone(BR_TZ).hour if data_hora.tzinfo else data_hora.hour

        if not (hora_abertura <= hora_local < hora_fechamento):
            raise serializers.ValidationError(
                f"O horário de funcionamento da clínica é das {hora_abertura}h às {hora_fechamento}h."
            )

        profissional = attrs["profissional"]
        conflito = (
            Agendamento.objects.filter(profissional=profissional, data_hora=data_hora)
            .exclude(status=StatusAgendamento.CANCELADO)
            .exists()
        )
        if conflito:
            raise serializers.ValidationError("O Profissional já possui um agendamento neste horário.")

        return attrs

    def validate_cpf_paciente(self, value):
        if not value:
            return ""
        try:
            return normalize_cpf(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc


class AgendamentoUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Agendamento
        fields = ["status", "observacoes"]


class ExameSolicitadoInputSerializer(serializers.Serializer):
    exame_id = serializers.IntegerField()
    observacoes = serializers.CharField(max_length=500, required=False, allow_null=True, allow_blank=True)


class ProdutoPrescritoInputSerializer(serializers.Serializer):
    registro_id = serializers.IntegerField(required=False, allow_null=True)
    produto_id = serializers.IntegerField()
    dosagem = serializers.CharField(min_length=1, max_length=100)
    tipo_dosagem = serializers.CharField(min_length=1, max_length=50)
    tipo_dosagem_id = serializers.IntegerField(required=False, allow_null=True)
    via = serializers.CharField(min_length=1, max_length=50)
    frequencia = serializers.CharField(max_length=100, required=False, allow_null=True, allow_blank=True)
    se_necessario = serializers.BooleanField(required=False, default=False)
    observacoes = serializers.CharField(max_length=500, required=False, allow_null=True, allow_blank=True)
    prescricao_id = serializers.IntegerField(required=False, allow_null=True)


class ProcedimentoRealizadoInputSerializer(serializers.Serializer):
    procedimento_id = serializers.IntegerField()
    observacoes = serializers.CharField(max_length=500, required=False, allow_null=True, allow_blank=True)


class AtendimentoResponseSerializer(serializers.ModelSerializer):
    agendamento_id = serializers.IntegerField(source="agendamento.id", read_only=True, allow_null=True)
    paciente_id = serializers.IntegerField(source="paciente.id", read_only=True)
    profissional_id = serializers.IntegerField(source="profissional.id", read_only=True)
    especialidade_id = serializers.IntegerField(source="especialidade.id", read_only=True, allow_null=True)
    cid_id = serializers.IntegerField(source="cid.id", read_only=True, allow_null=True)
    pacote_paciente_id = serializers.IntegerField(source="pacote_paciente.id", read_only=True, allow_null=True)
    senha_id = serializers.IntegerField(source="senha.id", read_only=True, allow_null=True)

    cid = CIDSerializer(read_only=True)
    exames = serializers.ListField(read_only=True)
    produtos = serializers.ListField(read_only=True)
    procedimentos = serializers.ListField(read_only=True)
    paciente = PacienteSerializer(read_only=True)
    profissional = ProfissionalResponseSerializer(read_only=True)
    especialidade = EspecialidadeSerializer(read_only=True)
    agendamento = AgendamentoSerializer(read_only=True)
    senha = FilaSenhaResponseSerializer(read_only=True)
    laudo_aih = serializers.SerializerMethodField()

    def get_laudo_aih(self, obj):
        try:
            laudo = obj.laudo_aih
        except Exception:
            return None
        if not laudo:
            return None
        return {
            "id": laudo.id,
            "paciente_id": laudo.paciente_id,
            "atendimento_id": laudo.atendimento_id,
            "medico_solicitante_id": laudo.medico_solicitante_id,
            "especialidade_id": laudo.especialidade_id,
            "cid_principal_id": laudo.cid_principal_id,
            "cid_secundario_id": laudo.cid_secundario_id,
            "cid_causas_associadas_id": laudo.cid_causas_associadas_id,
            "procedimento_id": laudo.procedimento_id,
            "carater_id": laudo.carater_id,
            "clinica_id": laudo.clinica_id,
            "setor_sugerido_id": laudo.setor_sugerido_id,
            "sinais_sintomas": laudo.sinais_sintomas,
            "condicoes_justificam": laudo.condicoes_justificam,
            "resultados_provas": laudo.resultados_provas,
            "mesmo_estabelecimento_executante": laudo.mesmo_estabelecimento_executante,
            "status": laudo.status,
            "motivo_cancelamento": laudo.motivo_cancelamento,
            "cid_principal": {"id": laudo.cid_principal.id, "codigo": laudo.cid_principal.codigo, "descricao": laudo.cid_principal.descricao} if laudo.cid_principal_id else None,
            "cid_secundario": {"id": laudo.cid_secundario.id, "codigo": laudo.cid_secundario.codigo, "descricao": laudo.cid_secundario.descricao} if laudo.cid_secundario_id else None,
            "cid_causas_associadas": {"id": laudo.cid_causas_associadas.id, "codigo": laudo.cid_causas_associadas.codigo, "descricao": laudo.cid_causas_associadas.descricao} if laudo.cid_causas_associadas_id else None,
            "procedimento": {"id": laudo.procedimento.id, "codigo": laudo.procedimento.codigo, "nome": laudo.procedimento.nome} if laudo.procedimento_id else None,
            "carater": {"id": laudo.carater.id, "nome": laudo.carater.nome} if laudo.carater_id else None,
            "clinica": {"id": laudo.clinica.id, "nome": laudo.clinica.nome} if laudo.clinica_id else None,
            "setor_sugerido": {"id": laudo.setor_sugerido.id, "nome": laudo.setor_sugerido.nome} if laudo.setor_sugerido_id else None,
            "criado_em": laudo.criado_em,
            "atualizado_em": laudo.atualizado_em,
        }

    class Meta:
        model = Atendimento
        fields = [
            "id",
            "num_ficha",
            "agendamento_id",
            "profissional_id",
            "paciente_id",
            "especialidade_id",
            "cid_id",
            "pacote_paciente_id",
            "modalidade",
            "procedencia",
            "data_inicio",
            "data_termino",
            "anamnese",
            "conduta",
            "desfecho",
            "data_inicio_triagem",
            "data_termino_triagem",
            "tipo_triagem",
            "queixa_principal",
            "fluxograma_triagem",
            "pressao_arterial",
            "pressao_sistolica",
            "pressao_diastolica",
            "pam",
            "frequencia_card",
            "frequencia_respiratoria",
            "saturacao_oxigenio",
            "temperatura",
            "peso",
            "altura",
            "glicemia",
            "escala_de_dor",
            "glasgow_ocular",
            "glasgow_verbal",
            "glasgow_motora",
            "glasgow_total",
            "classificacao_risco",
            "prioridade_legal",
            "dados_obstetricos",
            "status",
            "valor",
            "laudo_aih",
            "senha_id",
            "cid",
            "exames",
            "produtos",
            "procedimentos",
            "paciente",
            "profissional",
            "especialidade",
            "agendamento",
            "senha",
            "criado_em",
            "atualizado_em",
        ]


class AtendimentoCreateSerializer(serializers.Serializer):
    procedencia = serializers.ChoiceField(choices=ProcedenciaAtendimento.choices)
    agendamento_id = serializers.IntegerField(required=False, allow_null=True)
    paciente_id = serializers.IntegerField()
    profissional_id = serializers.IntegerField()
    especialidade_id = serializers.IntegerField(required=False, allow_null=True)
    modalidade = serializers.ChoiceField(
        choices=ModalidadeAtendimento.choices,
        default=ModalidadeAtendimento.PARTICULAR,
    )
    valor = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0"), default=Decimal("0"))
    pacote_paciente_id = serializers.IntegerField(required=False, allow_null=True)
    senha_id = serializers.IntegerField(required=False, allow_null=True)


class AtendimentoUpdateSerializer(serializers.Serializer):
    pacote_paciente_id = serializers.IntegerField(required=False, allow_null=True)
    modalidade = serializers.ChoiceField(choices=ModalidadeAtendimento.choices, required=False)
    cid_id = serializers.IntegerField(required=False, allow_null=True)
    data_inicio_triagem = serializers.DateTimeField(required=False, allow_null=True)
    data_termino_triagem = serializers.DateTimeField(required=False, allow_null=True)
    data_inicio = serializers.DateTimeField(required=False, allow_null=True)
    data_termino = serializers.DateTimeField(required=False, allow_null=True)
    anamnese = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    conduta = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    desfecho = serializers.ChoiceField(choices=DesfechoAtendimento.choices, required=False, allow_null=True)
    tipo_triagem = serializers.ChoiceField(choices=TipoTriagem.choices, required=False, allow_null=True)
    queixa_principal = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    fluxograma_triagem = serializers.CharField(max_length=150, required=False, allow_null=True, allow_blank=True)
    pressao_arterial = serializers.CharField(max_length=15, required=False, allow_null=True, allow_blank=True)
    pressao_sistolica = serializers.IntegerField(min_value=30, max_value=350, required=False, allow_null=True)
    pressao_diastolica = serializers.IntegerField(min_value=20, max_value=250, required=False, allow_null=True)
    pam = serializers.FloatField(min_value=0, max_value=300, required=False, allow_null=True)
    frequencia_card = serializers.IntegerField(min_value=0, max_value=300, required=False, allow_null=True)
    frequencia_respiratoria = serializers.IntegerField(min_value=0, max_value=100, required=False, allow_null=True)
    saturacao_oxigenio = serializers.FloatField(min_value=0, max_value=100, required=False, allow_null=True)
    temperatura = serializers.FloatField(min_value=0, max_value=45, required=False, allow_null=True)
    peso = serializers.FloatField(min_value=0, max_value=500, required=False, allow_null=True)
    altura = serializers.FloatField(min_value=0, max_value=300, required=False, allow_null=True)
    glicemia = serializers.IntegerField(min_value=0, max_value=2000, required=False, allow_null=True)
    escala_de_dor = serializers.FloatField(min_value=0, max_value=10, required=False, allow_null=True)
    glasgow_ocular = serializers.IntegerField(min_value=1, max_value=4, required=False, allow_null=True)
    glasgow_verbal = serializers.IntegerField(min_value=1, max_value=5, required=False, allow_null=True)
    glasgow_motora = serializers.IntegerField(min_value=1, max_value=6, required=False, allow_null=True)
    glasgow_total = serializers.IntegerField(min_value=3, max_value=15, required=False, allow_null=True)
    classificacao_risco = serializers.ChoiceField(choices=ClassificacaoRisco.choices, required=False, allow_null=True)
    prioridade_legal = serializers.ChoiceField(choices=PrioridadeLegal.choices, required=False, allow_null=True)
    dados_obstetricos = serializers.DictField(required=False, allow_null=True)
    valor = serializers.DecimalField(max_digits=18, decimal_places=6, min_value=Decimal("0"), required=False, allow_null=True)
    status = serializers.ChoiceField(choices=StatusAtendimento.choices, required=False, allow_null=True)
    exames = ExameSolicitadoInputSerializer(many=True, required=False, allow_null=True)
    produtos = ProdutoPrescritoInputSerializer(many=True, required=False, allow_null=True)
    procedimentos = ProcedimentoRealizadoInputSerializer(many=True, required=False, allow_null=True)


class LaudoExameSerializer(serializers.ModelSerializer):
    ficha_exame_id = serializers.IntegerField(source="ficha_exame.id", read_only=True)
    profissional_id = serializers.PrimaryKeyRelatedField(
        queryset=Profissional.objects.all(),
        source="profissional",
    )
    profissional = ProfissionalResponseSerializer(read_only=True)

    class Meta:
        model = LaudoExame
        fields = ["id", "ficha_exame_id", "profissional_id", "conteudo", "profissional", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "ficha_exame_id", "profissional", "criado_em", "atualizado_em"]


class PacienteAlergiaSerializer(serializers.ModelSerializer):
    paciente_id = serializers.IntegerField(read_only=True)
    principio_ativo_id = serializers.IntegerField(read_only=True, allow_null=True)
    principio_ativo_nome = serializers.SerializerMethodField()
    criado_por_nome = serializers.SerializerMethodField()

    class Meta:
        model = PacienteAlergia
        fields = [
            "id",
            "paciente_id",
            "categoria",
            "principio_ativo_id",
            "principio_ativo_nome",
            "descricao",
            "gravidade",
            "reacao",
            "observacoes",
            "ativo",
            "criado_por_nome",
            "criado_em",
            "atualizado_em",
        ]

    def get_principio_ativo_nome(self, obj):
        return obj.principio_ativo.nome if obj.principio_ativo_id else None

    def get_criado_por_nome(self, obj):
        u = getattr(obj, "criado_por", None)
        return getattr(u, "nome", None) or getattr(u, "username", None) if u else None


class PacienteMedicamentoUsoSerializer(serializers.ModelSerializer):
    paciente_id = serializers.IntegerField(read_only=True)
    criado_por_nome = serializers.SerializerMethodField()

    class Meta:
        model = PacienteMedicamentoUso
        fields = [
            "id",
            "paciente_id",
            "nome",
            "dose",
            "unidade",
            "via",
            "intervalo",
            "ativo",
            "criado_por_nome",
            "criado_em",
            "atualizado_em",
        ]

    def get_criado_por_nome(self, obj):
        u = getattr(obj, "criado_por", None)
        return getattr(u, "nome", None) or getattr(u, "username", None) if u else None


class PacienteHistoricoSaudeSerializer(serializers.ModelSerializer):
    paciente_id = serializers.IntegerField(read_only=True)
    criado_por_nome = serializers.SerializerMethodField()

    class Meta:
        model = PacienteHistoricoSaude
        fields = [
            "id",
            "paciente_id",
            "tipo",
            "itens",
            "outros",
            "criado_por_nome",
            "criado_em",
        ]

    def get_criado_por_nome(self, obj):
        u = getattr(obj, "criado_por", None)
        return getattr(u, "nome", None) or getattr(u, "username", None) if u else None


class FichaExameResponseSerializer(serializers.ModelSerializer):
    agendamento_id = serializers.IntegerField(source="agendamento.id", read_only=True, allow_null=True)
    paciente_id = serializers.IntegerField(source="paciente.id", read_only=True)
    profissional_id = serializers.IntegerField(source="profissional.id", read_only=True)
    especialidade_id = serializers.IntegerField(source="especialidade.id", read_only=True, allow_null=True)
    tipo_exame_id = serializers.IntegerField(source="tipo_exame.id", read_only=True)
    exame_id = serializers.IntegerField(source="exame.id", read_only=True)
    senha_id = serializers.IntegerField(source="senha.id", read_only=True, allow_null=True)

    paciente = PacienteSerializer(read_only=True)
    profissional = ProfissionalResponseSerializer(read_only=True)
    especialidade = EspecialidadeSerializer(read_only=True)
    agendamento = AgendamentoSerializer(read_only=True)
    tipo_exame = TipoExameSerializer(read_only=True)
    exame = ExameSerializer(read_only=True)
    senha = FilaSenhaResponseSerializer(read_only=True)
    laudos = LaudoExameSerializer(many=True, read_only=True)

    class Meta:
        model = FichaExame
        fields = [
            "id",
            "num_ficha",
            "agendamento_id",
            "paciente_id",
            "profissional_id",
            "especialidade_id",
            "tipo_exame_id",
            "exame_id",
            "status",
            "modalidade",
            "valor",
            "observacoes",
            "indicacao_clinica",
            "senha_id",
            "data_abertura",
            "data_inicio_exame",
            "data_finalizacao",
            "paciente",
            "profissional",
            "especialidade",
            "agendamento",
            "tipo_exame",
            "exame",
            "senha",
            "laudos",
            "criado_em",
            "atualizado_em",
        ]


class FichaExameCreateSerializer(serializers.Serializer):
    agendamento_id = serializers.IntegerField(required=False, allow_null=True)
    paciente_id = serializers.IntegerField()
    profissional_id = serializers.IntegerField()
    especialidade_id = serializers.IntegerField(required=False, allow_null=True)
    tipo_exame_id = serializers.IntegerField()
    exame_id = serializers.IntegerField()
    observacoes = serializers.CharField(max_length=2000, required=False, allow_null=True, allow_blank=True)
    indicacao_clinica = serializers.CharField(max_length=2000, required=False, allow_null=True, allow_blank=True)
    modalidade = serializers.ChoiceField(choices=ModalidadeExame.choices, default=ModalidadeExame.PARTICULAR)
    valor = serializers.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0"))
    senha_id = serializers.IntegerField(required=False, allow_null=True)


class FichaExameUpdateSerializer(serializers.Serializer):
    tipo_exame_id = serializers.IntegerField(required=False)
    exame_id = serializers.IntegerField(required=False)
    status = serializers.ChoiceField(choices=StatusFichaExame.choices, required=False)
    observacoes = serializers.CharField(max_length=2000, required=False, allow_null=True, allow_blank=True)
    indicacao_clinica = serializers.CharField(max_length=2000, required=False, allow_null=True, allow_blank=True)
    data_inicio_exame = serializers.DateTimeField(required=False, allow_null=True)
    data_finalizacao = serializers.DateTimeField(required=False, allow_null=True)
