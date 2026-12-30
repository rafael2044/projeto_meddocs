from datetime import datetime
from decimal import Decimal
from django.db import models
from django.db.models import Q
from django.utils import timezone


# ==========================================
# Enums e Constantes de Internação
# ==========================================

class StatusLeitoPadrao(models.IntegerChoices):
    LIVRE = 1, "LIVRE"
    OCUPADO = 2, "OCUPADO"
    EM_MANUTENCAO = 3, "EM_MANUTENCAO"


class TipoLeitoPadrao(models.IntegerChoices):
    ENFERMARIA = 1, "ENFERMARIA"
    UTI = 2, "UTI"
    ISOLAMENTO = 3, "ISOLAMENTO"
    APARTAMENTO = 4, "APARTAMENTO"
    BERCARIO = 5, "BERCARIO"
    OBSERVACAO = 6, "OBSERVAÇÃO"


class StatusInternacao(models.TextChoices):
    ATIVA = "ATIVA", "ATIVA"
    ALTA = "ALTA", "ALTA"
    TRANSFERIDA = "TRANSFERIDA", "TRANSFERIDA"
    OBITO = "OBITO", "OBITO"
    EVASAO = "EVASAO", "EVASAO"


class StatusLaudoAih(models.TextChoices):
    SOLICITADA = "SOLICITADA", "SOLICITADA"
    INTERNADA = "INTERNADA", "INTERNADA"
    CANCELADA = "CANCELADA", "CANCELADA"


class CondicaoAlta(models.TextChoices):
    CURADO = "CURADO", "CURADO"
    MELHORADO = "MELHORADO", "MELHORADO"
    INALTERADO = "INALTERADO", "INALTERADO"
    A_PEDIDO = "A_PEDIDO", "A_PEDIDO"
    TRANSFERIDO = "TRANSFERIDO", "TRANSFERIDO"
    OBITO = "OBITO", "OBITO"


class TipoItemBalanco(models.TextChoices):
    GANHO = "GANHO", "GANHO"
    PERDA = "PERDA", "PERDA"
    AMBOS = "AMBOS", "AMBOS"


class TipoRegistroBalanco(models.TextChoices):
    GANHO = "GANHO", "GANHO"
    PERDA = "PERDA", "PERDA"


class TipoEvolucao(models.TextChoices):
    MEDICA = "MEDICA", "MEDICA"
    ENFERMAGEM = "ENFERMAGEM", "ENFERMAGEM"
    FISIOTERAPIA = "FISIOTERAPIA", "FISIOTERAPIA"
    NUTRICAO = "NUTRICAO", "NUTRICAO"
    PSICOLOGIA = "PSICOLOGIA", "PSICOLOGIA"
    SERVICO_SOCIAL = "SERVICO_SOCIAL", "SERVICO_SOCIAL"
    FONOAUDIOLOGIA = "FONOAUDIOLOGIA", "FONOAUDIOLOGIA"
    FARMACIA = "FARMACIA", "FARMACIA"
    OUTRO = "OUTRO", "OUTRO"


class PrescricaoTipo(models.TextChoices):
    ATUAL = "ATUAL", "ATUAL"
    EXTRA = "EXTRA", "EXTRA"
    FUTURA = "FUTURA", "FUTURA"
    AMBULATORIAL = "AMBULATORIAL", "AMBULATORIAL"


class PrescricaoStatus(models.TextChoices):
    RASCUNHO = "RASCUNHO", "RASCUNHO"
    ATIVA = "ATIVA", "ATIVA"
    SUBSTITUIDA = "SUBSTITUIDA", "SUBSTITUIDA"
    SUSPENSA = "SUSPENSA", "SUSPENSA"
    CANCELADA = "CANCELADA", "CANCELADA"
    EXPIRADA = "EXPIRADA", "EXPIRADA"
    ENCERRADA = "ENCERRADA", "ENCERRADA"


class StatusDispensacaoPrescricao(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    DISPENSADA = "DISPENSADA", "DISPENSADA"
    NAO_APLICAVEL = "NAO_APLICAVEL", "NAO_APLICAVEL"


class ItemTipoPrescricao(models.TextChoices):
    MEDICACAO = "MEDICACAO", "MEDICACAO"
    SORO = "SORO", "SORO"
    DIETA = "DIETA", "DIETA"
    DIETA_ENTERAL = "DIETA_ENTERAL", "DIETA_ENTERAL"
    EXAME = "EXAME", "EXAME"
    PROCEDIMENTO = "PROCEDIMENTO", "PROCEDIMENTO"
    INTER_CONSULTA = "INTER_CONSULTA", "INTER_CONSULTA"
    MONITORIZACAO = "MONITORIZACAO", "MONITORIZACAO"
    INALACAO = "INALACAO", "INALACAO"
    HEMOTERAPIA = "HEMOTERAPIA", "HEMOTERAPIA"


class StatusTratamentoAntimicrobiano(models.TextChoices):
    ATIVO = "ATIVO", "ATIVO"
    SUSPENSO = "SUSPENSO", "SUSPENSO"
    CONCLUIDO = "CONCLUIDO", "CONCLUIDO"


class PrioridadeInterConsulta(models.TextChoices):
    ROTINA = "ROTINA", "ROTINA"
    URGENTE = "URGENTE", "URGENTE"
    EMERGENCIA = "EMERGENCIA", "EMERGENCIA"


class StatusInterConsulta(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    EM_ATENDIMENTO = "EM_ATENDIMENTO", "EM_ATENDIMENTO"
    RESPONDIDA = "RESPONDIDA", "RESPONDIDA"
    CANCELADA = "CANCELADA", "CANCELADA"


class TipoSanguineo(models.TextChoices):
    A_POS = "A+", "A+"
    A_NEG = "A-", "A-"
    B_POS = "B+", "B+"
    B_NEG = "B-", "B-"
    AB_POS = "AB+", "AB+"
    AB_NEG = "AB-", "AB-"
    O_POS = "O+", "O+"
    O_NEG = "O-", "O-"


class StatusBolsa(models.TextChoices):
    DISPONIVEL = "DISPONIVEL", "DISPONIVEL"
    RESERVADA = "RESERVADA", "RESERVADA"
    LIBERADA = "LIBERADA", "LIBERADA"
    DESCARTADA = "DESCARTADA", "DESCARTADA"
    VENCIDA = "VENCIDA", "VENCIDA"


class StatusPedidoBolsa(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    PARCIAL = "PARCIAL", "PARCIAL"
    ATENDIDO = "ATENDIDO", "ATENDIDO"
    CANCELADO = "CANCELADO", "CANCELADO"


class TipoMovimentacaoBolsa(models.TextChoices):
    ENTRADA = "ENTRADA", "ENTRADA"
    RESERVA = "RESERVA", "RESERVA"
    LIBERACAO = "LIBERACAO", "LIBERACAO"
    DESCARTE = "DESCARTE", "DESCARTE"
    DEVOLUCAO = "DEVOLUCAO", "DEVOLUCAO"


class UnidadeTempo(models.TextChoices):
    HORAS = "Horas", "Horas"
    DIAS = "Dias", "Dias"
    MESES = "Meses", "Meses"
    ANOS = "Anos", "Anos"


class TipoHemocomponente(models.TextChoices):
    CONCENTRADO_HEMACIAS = "Concentrado de Hemácias (CH)", "Concentrado de Hemácias (CH)"
    PLASMA_FRESCO_CONGELADO = "Plasma Fresco Congelado (PFC)", "Plasma Fresco Congelado (PFC)"
    CONCENTRADO_PLAQUETAS = "Concentrado de Plaquetas (CP)", "Concentrado de Plaquetas (CP)"
    CRIOPRECIPITADO = "Crioprecipitado (CRIO)", "Crioprecipitado (CRIO)"


# ==========================================
# Catálogos de Leito, Quartos e Leitos
# ==========================================


class TipoLeito(models.Model):
    descricao = models.CharField(max_length=120, unique=True)
    status = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "tipos_leito"


class StatusLeito(models.Model):
    descricao = models.CharField(max_length=120, unique=True)
    bloqueia_leito = models.BooleanField(default=False)
    status = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "status_leito"


class AtributoLeito(models.Model):
    nome = models.CharField(max_length=120, unique=True)
    descricao = models.TextField(null=True, blank=True)
    status = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "atributos_leito"


class Quarto(models.Model):
    nome = models.CharField(max_length=120)
    is_isolamento = models.BooleanField(default=False)
    setor = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.RESTRICT,
        db_column="setor_id",
        related_name="quartos",
    )

    class Meta:
        db_table = "quartos"
        constraints = [
            models.UniqueConstraint(
                fields=["setor", "nome"],
                name="uq_quartos_setor_nome",
            )
        ]


class Leito(models.Model):
    numero = models.CharField(max_length=100)
    setor = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.RESTRICT,
        db_column="setor_id",
        related_name="leitos",
    )
    tipo = models.ForeignKey(
        TipoLeito,
        on_delete=models.RESTRICT,
        db_column="tipo_id",
        related_name="leitos",
        default=int(TipoLeitoPadrao.ENFERMARIA),
    )
    status = models.ForeignKey(
        StatusLeito,
        on_delete=models.RESTRICT,
        db_column="status_id",
        related_name="leitos",
        default=int(StatusLeitoPadrao.LIVRE),
    )
    quarto = models.ForeignKey(
        Quarto,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="quarto_id",
        related_name="leitos",
    )
    atributo_leito = models.ForeignKey(
        AtributoLeito,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="atributo_leito_id",
        related_name="leitos",
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "leitos"

    @property
    def disponivel(self) -> bool:
        if self.status_id and hasattr(self, "status") and self.status is not None:
            return not self.status.bloqueia_leito
        return self.status_id == int(StatusLeitoPadrao.LIVRE)

    @property
    def tipo_legado(self) -> str:
        try:
            return TipoLeitoPadrao(self.tipo_id).label
        except ValueError:
            return self.tipo.descricao if self.tipo_id else TipoLeitoPadrao.ENFERMARIA.label

    @property
    def status_legado(self) -> str:
        try:
            return StatusLeitoPadrao(self.status_id).label
        except ValueError:
            return (
                StatusLeitoPadrao.EM_MANUTENCAO.label
                if not self.disponivel
                else StatusLeitoPadrao.LIVRE.label
            )


def ensure_default_leito_catalogs():
    """Garante que os catálogos padrão de TipoLeito (1..6) e StatusLeito (1..3) existam."""
    default_tipos = [
        (1, "ENFERMARIA"),
        (2, "UTI"),
        (3, "ISOLAMENTO"),
        (4, "APARTAMENTO"),
        (5, "BERCARIO"),
        (6, "OBSERVAÇÃO"),
    ]
    for tid, desc in default_tipos:
        TipoLeito.objects.get_or_create(id=tid, defaults={"descricao": desc, "status": True})

    default_status = [
        (1, "LIVRE", False),
        (2, "OCUPADO", True),
        (3, "EM_MANUTENCAO", True),
    ]
    for sid, desc, bloqueia in default_status:
        StatusLeito.objects.get_or_create(
            id=sid,
            defaults={"descricao": desc, "bloqueia_leito": bloqueia, "status": True},
        )


# ==========================================
# Internação, Transferências, Acompanhantes e Visitantes
# ==========================================

class OpcaoInternacao(models.Model):
    tipo = models.CharField(max_length=30, db_index=True)
    nome = models.CharField(max_length=150)
    ativo = models.BooleanField(default=True)

    class Meta:
        db_table = "opcoes_internacao"
        constraints = [
            models.UniqueConstraint(
                fields=["tipo", "nome"],
                name="uq_opcoes_internacao_tipo_nome",
            )
        ]


class CondicaoAltaOpcao(models.Model):
    nome = models.CharField(max_length=150, unique=True)
    codigo = models.CharField(max_length=40, null=True, blank=True, db_index=True)
    gera_obito = models.BooleanField(default=False)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "condicoes_alta"
        ordering = ["nome"]

    def __str__(self) -> str:
        return self.nome


DEFAULT_CONDICOES_ALTA = [
    ("Alta Curado", "CURADO", False),
    ("Alta Melhorado", "MELHORADO", False),
    ("Alta Inalterado", "INALTERADO", False),
    ("Alta com Piora", "PIORA", False),
    ("Alta a Pedido", "A_PEDIDO", False),
    ("Transferência para Outro Estabelecimento", "TRANSFERIDO", False),
    ("Evasão", "EVASAO", False),
    ("Óbito", "OBITO", True),
]


def ensure_default_condicoes_alta():
    if CondicaoAltaOpcao.objects.exists():
        return
    for nome, codigo, gera_obito in DEFAULT_CONDICOES_ALTA:
        CondicaoAltaOpcao.objects.get_or_create(
            nome=nome,
            defaults={"codigo": codigo, "gera_obito": gera_obito, "ativo": True},
        )


class LaudoAih(models.Model):
    paciente = models.ForeignKey(
        "assistencial.Paciente",
        on_delete=models.CASCADE,
        db_column="paciente_id",
        related_name="laudos_aih",
    )
    atendimento = models.OneToOneField(
        "assistencial.Atendimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="atendimento_id",
        related_name="laudo_aih",
    )
    medico_solicitante = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.RESTRICT,
        db_column="medico_solicitante_id",
        related_name="laudos_aih_solicitados",
    )
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="especialidade_id",
        related_name="laudos_aih",
    )
    cid_principal = models.ForeignKey(
        "assistencial.CID",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="cid_principal_id",
        related_name="+",
    )
    cid_secundario = models.ForeignKey(
        "assistencial.CID",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="cid_secundario_id",
        related_name="+",
    )
    cid_causas_associadas = models.ForeignKey(
        "assistencial.CID",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="cid_causas_associadas_id",
        related_name="+",
    )
    procedimento = models.ForeignKey(
        "assistencial.Procedimento",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="procedimento_id",
        related_name="+",
    )
    carater = models.ForeignKey(
        OpcaoInternacao,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="carater_id",
        related_name="+",
    )
    clinica = models.ForeignKey(
        OpcaoInternacao,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="clinica_id",
        related_name="+",
    )
    setor_sugerido = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="setor_sugerido_id",
        related_name="laudos_aih_sugeridos",
    )
    sinais_sintomas = models.TextField()
    condicoes_justificam = models.TextField()
    resultados_provas = models.TextField(null=True, blank=True)
    mesmo_estabelecimento_executante = models.BooleanField(default=True)
    status = models.CharField(
        max_length=20,
        choices=StatusLaudoAih.choices,
        default=StatusLaudoAih.SOLICITADA,
        db_index=True,
    )
    motivo_cancelamento = models.TextField(null=True, blank=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "laudos_aih"
        ordering = ["-criado_em", "-id"]


class Internacao(models.Model):
    num_ficha = models.IntegerField(unique=True, db_index=True)
    paciente = models.ForeignKey(
        "assistencial.Paciente",
        on_delete=models.CASCADE,
        db_column="paciente_id",
        related_name="internacoes",
    )
    setor = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.RESTRICT,
        db_column="setor_id",
        related_name="internacoes",
    )
    leito = models.ForeignKey(
        Leito,
        on_delete=models.CASCADE,
        db_column="leito_id",
        related_name="internacoes",
    )
    atendimento = models.ForeignKey(
        "assistencial.Atendimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="atendimento_id",
        related_name="internacoes",
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="profissional_id",
        related_name="internacoes",
    )
    data_internacao = models.DateTimeField(default=timezone.now)
    laudo_aih = models.OneToOneField(
        LaudoAih,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="laudo_aih_id",
        related_name="internacao",
    )
    procedimento = models.ForeignKey(
        "assistencial.Procedimento",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="procedimento_id",
        related_name="+",
    )
    procedencia = models.ForeignKey(
        OpcaoInternacao,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="procedencia_id",
        related_name="+",
    )
    cid_principal = models.ForeignKey(
        "assistencial.CID",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="cid_principal_id",
        related_name="+",
    )
    carater = models.ForeignKey(
        OpcaoInternacao,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="carater_id",
        related_name="+",
    )
    medico = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="medico_id",
        related_name="internacoes_medico",
    )
    clinica = models.ForeignKey(
        OpcaoInternacao,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="clinica_id",
        related_name="+",
    )
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="especialidade_id",
        related_name="+",
    )
    setor_origem = models.TextField(null=True, blank=True)
    estabelecimento_solicitante = models.TextField(null=True, blank=True)
    motivo_internacao = models.TextField(null=True, blank=True)
    data_alta_medica = models.DateTimeField(null=True, blank=True)
    data_alta = models.DateTimeField(null=True, blank=True)
    cid_alta = models.ForeignKey(
        "assistencial.CID",
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="cid_alta_id",
        related_name="+",
    )
    diagnostico_alta = models.TextField(null=True, blank=True)
    resumo_alta = models.TextField(null=True, blank=True)
    orientacoes_alta = models.TextField(null=True, blank=True)
    condicao_alta_opcao = models.ForeignKey(
        CondicaoAltaOpcao,
        on_delete=models.RESTRICT,
        null=True,
        blank=True,
        db_column="condicao_alta_opcao_id",
        related_name="internacoes",
    )
    condicao_alta = models.CharField(
        max_length=150,
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=20,
        choices=StatusInternacao.choices,
        default=StatusInternacao.ATIVA,
    )
    motivo_cancelamento_alta = models.TextField(null=True, blank=True)
    alta_cancelada_em = models.DateTimeField(null=True, blank=True)
    alta_cancelada_por = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="alta_cancelada_por_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "internacoes"

    @property
    def quant_dias(self) -> int:
        fim = self.data_alta or timezone.now()
        inicio = self.data_internacao
        if not inicio:
            return 1
        delta = fim.date() - inicio.date()
        return max(1, delta.days + 1)

    @property
    def acompanhante(self):
        if hasattr(self, "_prefetched_objects_cache") and "acompanhantes" in self._prefetched_objects_cache:
            ativos = [a for a in self.acompanhantes.all() if a.ativo]
            return ativos[0] if ativos else None
        return self.acompanhantes.filter(ativo=True).select_related("vinculo").first()


class RegistroAlta(models.Model):
    class Tipo(models.TextChoices):
        MEDICA = "MEDICA", "Alta médica"
        HOSPITALAR = "HOSPITALAR", "Alta hospitalar"

    internacao = models.ForeignKey(Internacao, on_delete=models.PROTECT, related_name="registros_altas")
    tipo = models.CharField(max_length=12, choices=Tipo.choices)
    data_efetiva = models.DateTimeField(null=True, blank=True)
    registrado_em = models.DateTimeField(default=timezone.now, null=True, blank=True)
    registrado_por = models.ForeignKey("accounts.Usuario", on_delete=models.PROTECT, null=True, blank=True, related_name="altas_registradas")
    responsavel_nome = models.CharField(max_length=150, blank=True, default="")
    cargo_id = models.IntegerField(null=True, blank=True)
    cargo_nome = models.CharField(max_length=50, blank=True, default="")
    legado = models.BooleanField(default=False)
    cid_codigo = models.CharField(max_length=10, blank=True, default="")
    diagnostico = models.TextField(blank=True, default="")
    resumo = models.TextField(blank=True, default="")
    orientacoes = models.TextField(blank=True, default="")
    condicao = models.CharField(max_length=150, blank=True, default="")
    cancelado_em = models.DateTimeField(null=True, blank=True)
    cancelado_por = models.ForeignKey("accounts.Usuario", on_delete=models.PROTECT, null=True, blank=True, related_name="altas_canceladas")
    cancelado_por_nome = models.CharField(max_length=150, blank=True, default="")
    cancelamento_cargo_id = models.IntegerField(null=True, blank=True)
    cancelamento_cargo_nome = models.CharField(max_length=50, blank=True, default="")
    motivo_cancelamento = models.TextField(blank=True, default="")

    class Meta:
        db_table = "registros_altas"
        ordering = ["-id"]
        constraints = [
            models.UniqueConstraint(fields=["internacao", "tipo"], condition=models.Q(cancelado_em__isnull=True), name="uq_alta_vigente_internacao_tipo"),
            models.CheckConstraint(condition=models.Q(legado=True) | models.Q(data_efetiva__isnull=False, registrado_em__isnull=False, registrado_por__isnull=False), name="ck_alta_autoria_ou_legado"),
        ]


class TransferenciaLeito(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="transferencias",
    )
    setor_origem = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.RESTRICT,
        db_column="setor_origem_id",
        related_name="+",
    )
    leito_origem = models.ForeignKey(
        Leito,
        on_delete=models.CASCADE,
        db_column="leito_origem_id",
        related_name="+",
    )
    setor_destino = models.ForeignKey(
        "accounts.Setor",
        on_delete=models.RESTRICT,
        db_column="setor_destino_id",
        related_name="+",
    )
    leito_destino = models.ForeignKey(
        Leito,
        on_delete=models.CASCADE,
        db_column="leito_destino_id",
        related_name="+",
    )
    motivo = models.TextField(null=True, blank=True)
    data_transferencia = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "transferencias_leito"


class AcompanhanteInternacao(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="acompanhantes",
        db_index=True,
    )
    nome = models.CharField(max_length=150)
    cpf = models.CharField(max_length=14)
    vinculo = models.ForeignKey(
        OpcaoInternacao,
        on_delete=models.RESTRICT,
        db_column="vinculo_id",
        related_name="+",
    )
    telefone = models.CharField(max_length=20)
    motivo_troca = models.TextField(null=True, blank=True)
    data_entrada = models.DateTimeField(default=timezone.now)
    data_saida = models.DateTimeField(null=True, blank=True)
    ativo = models.BooleanField(default=True)

    class Meta:
        db_table = "acompanhantes_internacao"


class VisitanteInternacao(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="visitantes",
        db_index=True,
    )
    nome = models.CharField(max_length=150)
    cpf = models.CharField(max_length=14)
    vinculo = models.ForeignKey(
        OpcaoInternacao,
        on_delete=models.RESTRICT,
        db_column="vinculo_id",
        related_name="+",
    )
    telefone = models.CharField(max_length=20)
    motivo_troca = models.TextField(null=True, blank=True)
    data_entrada = models.DateTimeField(default=timezone.now)
    data_saida = models.DateTimeField(null=True, blank=True)
    ativo = models.BooleanField(default=True)
    expira_em = models.DateTimeField()

    class Meta:
        db_table = "visitantes_internacao"


# ==========================================
# Sinais Vitais, Balanço Hídrico, Escalas e Evolução
# ==========================================

class SinalVital(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="sinais_vitais",
        db_index=True,
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.RESTRICT,
        db_column="profissional_id",
        related_name="+",
        db_index=True,
    )
    data_registro = models.DateField()
    hora_registro = models.TimeField()
    temperatura = models.DecimalField(max_digits=5, decimal_places=2)
    frequencia_cardiaca = models.IntegerField()
    pas = models.IntegerField()
    pad = models.IntegerField()
    pam = models.DecimalField(max_digits=6, decimal_places=2)
    frequencia_respiratoria = models.IntegerField()
    saturacao_o2 = models.IntegerField()
    glicemia = models.IntegerField()
    escala_dor = models.IntegerField()
    observacoes = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "sinais_vitais"


class ItemBalancoHidrico(models.Model):
    descricao = models.CharField(max_length=200, unique=True)
    tipo = models.CharField(
        max_length=10,
        choices=TipoItemBalanco.choices,
        db_index=True,
    )
    status = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "itens_balanco_hidrico"


class RegistroBalancoHidrico(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="registros_balanco_hidrico",
        db_index=True,
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.RESTRICT,
        db_column="profissional_id",
        related_name="+",
        db_index=True,
    )
    tipo_registro = models.CharField(
        max_length=10,
        choices=TipoRegistroBalanco.choices,
    )
    data_registro = models.DateField()
    hora_registro = models.TimeField()
    item = models.ForeignKey(
        ItemBalancoHidrico,
        on_delete=models.RESTRICT,
        db_column="item_id",
        related_name="+",
        db_index=True,
    )
    via = models.ForeignKey(
        "estoque.ViaAdministracao",
        on_delete=models.RESTRICT,
        db_column="via_id",
        related_name="+",
        db_index=True,
    )
    volume_ml = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    peso_g = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    ocorrencias = models.IntegerField(null=True, blank=True)
    observacoes = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "registros_balanco_hidrico"


NAO_TESTAVEL = 99

LIMITES_GLASGOW = {
    "abertura_ocular": (1, 4),
    "resposta_verbal": (1, 5),
    "resposta_motora": (1, 6),
    "reatividade_pupilar": (0, 2),
}

LIMITES_BRADEN = {
    "percepcao_sensorial": (1, 4),
    "umidade": (1, 4),
    "atividade": (1, 4),
    "mobilidade": (1, 4),
    "nutricao": (1, 4),
    "friccao_cisalhamento": (1, 3),
}


def calcular_pontos_news(
    frequencia_respiratoria: int,
    frequencia_cardiaca: int,
    pressao_sistolica: int,
    temperatura: Decimal,
    nivel_consciencia: int,
) -> dict[str, int]:
    if frequencia_respiratoria <= 8 or frequencia_respiratoria >= 25:
        pontos_fr = 3
    elif 21 <= frequencia_respiratoria <= 24:
        pontos_fr = 2
    elif 9 <= frequencia_respiratoria <= 11:
        pontos_fr = 1
    else:
        pontos_fr = 0

    if frequencia_cardiaca <= 40 or frequencia_cardiaca >= 131:
        pontos_fc = 3
    elif 111 <= frequencia_cardiaca <= 130:
        pontos_fc = 2
    elif 41 <= frequencia_cardiaca <= 50 or 91 <= frequencia_cardiaca <= 110:
        pontos_fc = 1
    else:
        pontos_fc = 0

    if pressao_sistolica <= 90 or pressao_sistolica >= 220:
        pontos_pas = 3
    elif 91 <= pressao_sistolica <= 100:
        pontos_pas = 2
    elif 101 <= pressao_sistolica <= 110:
        pontos_pas = 1
    else:
        pontos_pas = 0

    temp = Decimal(str(temperatura))
    if temp <= Decimal("35.0"):
        pontos_temperatura = 3
    elif temp >= Decimal("39.1"):
        pontos_temperatura = 2
    elif Decimal("35.1") <= temp <= Decimal("36.0") or Decimal("38.1") <= temp <= Decimal("39.0"):
        pontos_temperatura = 1
    else:
        pontos_temperatura = 0

    return {
        "frequencia_respiratoria": pontos_fr,
        "frequencia_cardiaca": pontos_fc,
        "pressao_sistolica": pontos_pas,
        "temperatura": pontos_temperatura,
        "nivel_consciencia": 0 if nivel_consciencia == 0 else 3,
    }


class EscalaGlasgow(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="escalas_glasgow",
        db_index=True,
    )
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="usuario_id",
        related_name="+",
        db_index=True,
    )
    data_hora_registro = models.DateTimeField(default=timezone.now)
    abertura_ocular = models.IntegerField()
    resposta_verbal = models.IntegerField()
    resposta_motora = models.IntegerField()
    reatividade_pupilar = models.IntegerField()

    class Meta:
        db_table = "escalas_glasgow"

    @property
    def score_total(self) -> int | str:
        valores = (
            self.abertura_ocular,
            self.resposta_verbal,
            self.resposta_motora,
            self.reatividade_pupilar,
        )
        if NAO_TESTAVEL in valores:
            return "NT"
        return (
            self.abertura_ocular
            + self.resposta_verbal
            + self.resposta_motora
            - self.reatividade_pupilar
        )


class EscalaMaddox(models.Model):
    GRAUS = [
        (0, "Sítio de inserção íntegro / sem sinais de flebite"),
        (1, "Possível início de flebite — considerar apenas 1 sinal: dor ou rubor"),
        (2, "Início da flebite — considerar 2 sinais: dor, rubor, edema"),
        (3, "Flebite em evolução — considerar: dor, rubor, edema e cordão venoso palpável"),
        (4, "Início de tromboflebite — considerar: dor, rubor, edema, cordão venoso e extensão maior que 15 cm"),
        (5, "Tromboflebite em evolução — considerar: dor, rubor, edema, cordão venoso e presença de pus ou exsudato"),
    ]
    internacao = models.ForeignKey(Internacao, on_delete=models.CASCADE, related_name="escalas_maddox")
    usuario = models.ForeignKey("accounts.Usuario", on_delete=models.RESTRICT, related_name="+")
    data_hora_registro = models.DateTimeField(default=timezone.now)
    grau = models.PositiveSmallIntegerField(choices=GRAUS)

    class Meta:
        db_table = "escalas_maddox"
        constraints = [models.CheckConstraint(condition=models.Q(grau__gte=0, grau__lte=5), name="escala_maddox_grau_0_5")]

    @property
    def score_total(self):
        return self.grau

    @property
    def descricao(self):
        return self.get_grau_display()


class EscalaBraden(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="escalas_braden",
        db_index=True,
    )
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="usuario_id",
        related_name="+",
        db_index=True,
    )
    data_hora_registro = models.DateTimeField(default=timezone.now)
    percepcao_sensorial = models.IntegerField()
    umidade = models.IntegerField()
    atividade = models.IntegerField()
    mobilidade = models.IntegerField()
    nutricao = models.IntegerField()
    friccao_cisalhamento = models.IntegerField()

    class Meta:
        db_table = "escalas_braden"

    @property
    def score_total(self) -> int | str:
        valores = (
            self.percepcao_sensorial,
            self.umidade,
            self.atividade,
            self.mobilidade,
            self.nutricao,
            self.friccao_cisalhamento,
        )
        return "NT" if NAO_TESTAVEL in valores else sum(valores)


class EscalaNews(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="escalas_news",
        db_index=True,
    )
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="usuario_id",
        related_name="+",
        db_index=True,
    )
    data_hora_registro = models.DateTimeField(default=timezone.now)
    frequencia_respiratoria = models.IntegerField()
    frequencia_cardiaca = models.IntegerField()
    pressao_sistolica = models.IntegerField()
    temperatura = models.DecimalField(max_digits=5, decimal_places=1)
    nivel_consciencia = models.IntegerField()

    class Meta:
        db_table = "escalas_news"

    @property
    def pontos_parciais(self) -> dict[str, int]:
        return calcular_pontos_news(
            self.frequencia_respiratoria,
            self.frequencia_cardiaca,
            self.pressao_sistolica,
            self.temperatura,
            self.nivel_consciencia,
        )

    @property
    def score_total(self) -> int:
        return sum(self.pontos_parciais.values())


class EscalaFugulin(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="escalas_fugulin",
        db_index=True,
    )
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.RESTRICT,
        db_column="usuario_id",
        related_name="+",
        db_index=True,
    )
    data_hora_registro = models.DateTimeField(default=timezone.now)
    estado_mental = models.IntegerField()
    oxigenacao = models.IntegerField()
    sinais_vitais = models.IntegerField()
    motilidade = models.IntegerField()
    deambulacao = models.IntegerField()
    alimentacao = models.IntegerField()
    cuidado_corporal = models.IntegerField()
    eliminacoes = models.IntegerField()
    terapeutica = models.IntegerField()
    integridade_cutanea = models.IntegerField()
    curativo = models.IntegerField()
    tempo_curativo = models.IntegerField()

    class Meta:
        db_table = "escalas_fugulin"

    @property
    def score_total(self) -> int:
        return (
            self.estado_mental
            + self.oxigenacao
            + self.sinais_vitais
            + self.motilidade
            + self.deambulacao
            + self.alimentacao
            + self.cuidado_corporal
            + self.eliminacoes
            + self.terapeutica
            + self.integridade_cutanea
            + self.curativo
            + self.tempo_curativo
        )

    @property
    def classificacao(self) -> str:
        score = self.score_total
        if score <= 17:
            return "Cuidados Mínimos"
        if score <= 22:
            return "Cuidados Intermediários"
        if score <= 28:
            return "Alta Dependência"
        if score <= 34:
            return "Cuidados Semi-Intensivos"
        return "Cuidados Intensivos"


class ModeloEvolucao(models.Model):
    nome = models.CharField(max_length=255)
    conselho = models.ForeignKey(
        "accounts.Conselho",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="conselho_id",
        related_name="modelos_evolucao",
    )
    tipo = models.CharField(
        max_length=30,
        choices=TipoEvolucao.choices,
        default=TipoEvolucao.MEDICA,
    )
    conteudo = models.TextField()
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "modelos_evolucao"


class Evolucao(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="evolucoes",
        db_index=True,
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.CASCADE,
        db_column="profissional_id",
        related_name="evolucoes",
        db_index=True,
    )
    tipo = models.CharField(
        max_length=30,
        choices=TipoEvolucao.choices,
        default=TipoEvolucao.MEDICA,
    )
    subjetivo = models.TextField(null=True, blank=True)
    objetivo = models.TextField(null=True, blank=True)
    avaliacao = models.TextField(null=True, blank=True)
    plano = models.TextField(null=True, blank=True)
    descricao_livre = models.TextField(null=True, blank=True)
    data_evolucao = models.DateTimeField(default=timezone.now)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "evolucoes"


# ==========================================
# Nutrição (Dietas), Inaladores, Monitorizações
# ==========================================

class Dieta(models.Model):
    produto = models.OneToOneField(
        "estoque.Produto",
        on_delete=models.CASCADE,
        primary_key=True,
        db_column="produto_id",
        related_name="dieta",
    )
    tipo = models.CharField(max_length=10, default="ORAL")
    descricao = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "dietas"

    @property
    def nome(self) -> str:
        return self.produto.nome

    @property
    def ativo(self) -> bool:
        return self.produto.ativo

    @property
    def criado_em(self) -> datetime:
        return self.produto.criado_em

    @property
    def atualizado_em(self) -> datetime | None:
        return self.produto.atualizado_em


class TipoDietaMedica(models.Model):
    nome = models.CharField(max_length=150, unique=True)
    descricao = models.TextField(null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "tipos_dieta_medica"


class Inalador(models.Model):
    class Modalidade(models.TextChoices):
        OXIGENOTERAPIA = "OXIGENOTERAPIA", "Oxigenoterapia — O₂"
        NEBULIZACAO = "NEBULIZACAO", "Nebulização com medicamentos"

    nome = models.CharField(max_length=255)
    modalidade = models.CharField(max_length=20, choices=Modalidade.choices, default=Modalidade.OXIGENOTERAPIA)
    descricao = models.TextField(null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "inaladores"


class Monitorizacao(models.Model):
    nome = models.CharField(max_length=255)
    descricao = models.TextField(null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "monitorizacoes"


# ==========================================
# Banco de Sangue
# ==========================================

class Hemocomponente(models.Model):
    codigo = models.CharField(max_length=50, unique=True, db_index=True)
    descricao = models.CharField(max_length=200)
    unidade_validade = models.CharField(max_length=20, choices=UnidadeTempo.choices)
    valor_validade = models.IntegerField()
    temperatura = models.CharField(max_length=100)
    tipo_hemocomponente = models.CharField(max_length=100, choices=TipoHemocomponente.choices)
    ativo = models.BooleanField(default=True)

    class Meta:
        db_table = "hemocomponentes"

    @property
    def nome(self) -> str:
        return self.descricao


class BolsaSangue(models.Model):
    codigo_externo = models.CharField(max_length=50, unique=True, db_index=True)
    tipo_sanguineo = models.CharField(max_length=10, choices=TipoSanguineo.choices)
    hemocomponente = models.ForeignKey(
        Hemocomponente,
        on_delete=models.CASCADE,
        db_column="hemocomponente_id",
        related_name="bolsas",
    )
    volume_ml = models.IntegerField()
    data_coleta = models.DateTimeField(null=True, blank=True)
    data_validade = models.DateTimeField()
    status = models.CharField(
        max_length=20,
        choices=StatusBolsa.choices,
        default=StatusBolsa.DISPONIVEL,
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "bolsas_sangue"


class MovimentacaoBolsaSangue(models.Model):
    bolsa = models.ForeignKey(
        BolsaSangue,
        on_delete=models.CASCADE,
        db_column="bolsa_id",
        related_name="movimentacoes",
    )
    tipo_movimentacao = models.CharField(
        max_length=20,
        choices=TipoMovimentacaoBolsa.choices,
    )
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.CASCADE,
        db_column="usuario_id",
        related_name="+",
    )
    observacao = models.TextField(null=True, blank=True)
    data_movimentacao = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "movimentacoes_bolsas_sangue"


class PedidoBolsaSangue(models.Model):
    codigo_pedido = models.CharField(max_length=30, unique=True, db_index=True)
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="pedidos_bolsas",
    )
    prescricao = models.ForeignKey(
        "internacao.Prescricao",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="prescricao_id",
        related_name="pedidos_bolsas",
    )
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.CASCADE,
        db_column="usuario_id",
        related_name="+",
    )
    tipo_sanguineo_paciente = models.CharField(max_length=10, choices=TipoSanguineo.choices)
    status = models.CharField(
        max_length=20,
        choices=StatusPedidoBolsa.choices,
        default=StatusPedidoBolsa.PENDENTE,
    )
    observacao = models.TextField(null=True, blank=True)
    data_pedido = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "pedidos_bolsas_sangue"


class PedidoBolsaSangueItem(models.Model):
    pedido = models.ForeignKey(
        PedidoBolsaSangue,
        on_delete=models.CASCADE,
        db_column="pedido_id",
        related_name="itens",
    )
    hemocomponente = models.ForeignKey(
        Hemocomponente,
        on_delete=models.CASCADE,
        db_column="hemocomponente_id",
        related_name="+",
    )
    quantidade_solicitada = models.IntegerField(default=1)
    quantidade_atendida = models.IntegerField(default=0)
    status = models.CharField(
        max_length=20,
        choices=StatusPedidoBolsa.choices,
        default=StatusPedidoBolsa.PENDENTE,
    )

    class Meta:
        db_table = "pedidos_bolsas_sangue_itens"


# ==========================================
# Modelos de Prescrição, Prescrições e Antimicrobianos
# ==========================================

class ModeloPrescricao(models.Model):
    nome = models.CharField(max_length=255)
    descricao = models.TextField(null=True, blank=True)
    orientacoes_gerais = models.TextField(null=True, blank=True)
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="usuario_id",
        related_name="modelos_prescricao",
    )
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "modelos_prescricoes"


class ModeloPrescricaoItem(models.Model):
    modelo = models.ForeignKey(
        ModeloPrescricao,
        on_delete=models.CASCADE,
        db_column="modelo_id",
        related_name="itens",
    )
    item_tipo = models.CharField(max_length=30, choices=ItemTipoPrescricao.choices)
    ordem = models.IntegerField(default=0)
    produto = models.ForeignKey(
        "estoque.Produto",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="produto_id",
        related_name="+",
    )
    exame = models.ForeignKey(
        "assistencial.Exame",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="exame_id",
        related_name="+",
    )
    procedimento = models.ForeignKey(
        "assistencial.Procedimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="procedimento_id",
        related_name="+",
    )
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="especialidade_id",
        related_name="+",
    )
    monitorizacao = models.ForeignKey(
        Monitorizacao,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="monitorizacao_id",
        related_name="+",
    )
    inalador = models.ForeignKey(
        Inalador,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="inalador_id",
        related_name="+",
    )
    hemocomponente = models.ForeignKey(
        Hemocomponente,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="hemocomponente_id",
        related_name="+",
    )
    item_nome = models.CharField(max_length=255)
    horario_inicio = models.CharField(max_length=10, null=True, blank=True)
    detalhes_json = models.JSONField(null=True, blank=True)
    criado_em = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "modelos_prescricoes_itens"


class Prescricao(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        db_column="internacao_id",
        related_name="prescricoes",
        db_index=True,
    )
    atendimento = models.ForeignKey(
        "assistencial.Atendimento",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        db_column="atendimento_id",
        related_name="prescricoes",
        db_index=True,
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.CASCADE,
        db_column="profissional_id",
        related_name="prescricoes",
        db_index=True,
    )
    tipo = models.CharField(
        max_length=20,
        choices=PrescricaoTipo.choices,
        default=PrescricaoTipo.ATUAL,
    )
    status = models.CharField(
        max_length=20,
        choices=PrescricaoStatus.choices,
        default=PrescricaoStatus.ATIVA,
        db_index=True,
    )
    vigencia_inicio = models.DateTimeField(null=True, blank=True, db_index=True)
    vigencia_fim = models.DateTimeField(null=True, blank=True, db_index=True)
    assinada_em = models.DateTimeField(null=True, blank=True)
    cancelada_em = models.DateTimeField(null=True, blank=True)
    motivo_cancelamento = models.TextField(null=True, blank=True)
    prescricao_origem = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="prescricao_origem_id",
        related_name="+",
    )
    versao = models.IntegerField(default=1)
    orientacoes_gerais = models.TextField(null=True, blank=True)
    dispensacao_status = models.CharField(
        max_length=20,
        choices=StatusDispensacaoPrescricao.choices,
        default=StatusDispensacaoPrescricao.PENDENTE,
        db_index=True,
    )
    dispensada_em = models.DateTimeField(null=True, blank=True)
    dispensada_por = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="dispensada_por_id",
        related_name="prescricoes_dispensadas",
    )
    observacao_dispensacao = models.TextField(null=True, blank=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "prescricoes"
        constraints = [
            models.CheckConstraint(
                condition=(
                    (Q(internacao__isnull=False) & Q(atendimento__isnull=True))
                    | (Q(internacao__isnull=True) & Q(atendimento__isnull=False))
                ),
                name="ck_prescricao_origem_unica",
            ),
        ]


class TratamentoAntimicrobiano(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="tratamentos_antimicrobianos",
        db_index=True,
    )
    produto = models.ForeignKey(
        "estoque.Produto",
        on_delete=models.RESTRICT,
        db_column="produto_id",
        related_name="+",
        db_index=True,
    )
    prescricao_inicio = models.ForeignKey(
        Prescricao,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="prescricao_inicio_id",
        related_name="+",
    )
    data_inicio = models.DateField()
    duracao_prevista_dias = models.IntegerField()
    dia_atual = models.IntegerField(default=1)
    status = models.CharField(
        max_length=20,
        choices=StatusTratamentoAntimicrobiano.choices,
        default=StatusTratamentoAntimicrobiano.ATIVO,
        db_index=True,
    )
    motivo_suspensao = models.TextField(null=True, blank=True)
    suspenso_em = models.DateTimeField(null=True, blank=True)
    suspenso_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="suspenso_por_usuario_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "tratamentos_antimicrobianos"


class PrescricaoItem(models.Model):
    prescricao = models.ForeignKey(
        Prescricao,
        on_delete=models.CASCADE,
        db_column="prescricao_id",
        related_name="itens",
        db_index=True,
    )
    item_tipo = models.CharField(max_length=30, choices=ItemTipoPrescricao.choices)
    ordem = models.IntegerField(default=0)
    tratamento = models.ForeignKey(
        TratamentoAntimicrobiano,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="tratamento_id",
        related_name="itens_prescricao",
        db_index=True,
    )
    dia_tratamento = models.IntegerField(null=True, blank=True)
    continuacao_antimicrobiano = models.BooleanField(default=False)
    produto = models.ForeignKey(
        "estoque.Produto",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="produto_id",
        related_name="+",
    )
    exame = models.ForeignKey(
        "assistencial.Exame",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="exame_id",
        related_name="+",
    )
    procedimento = models.ForeignKey(
        "assistencial.Procedimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="procedimento_id",
        related_name="+",
    )
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="especialidade_id",
        related_name="+",
    )
    monitorizacao = models.ForeignKey(
        Monitorizacao,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="monitorizacao_id",
        related_name="+",
    )
    inalador = models.ForeignKey(
        Inalador,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="inalador_id",
        related_name="+",
    )
    hemocomponente = models.ForeignKey(
        Hemocomponente,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="hemocomponente_id",
        related_name="+",
    )
    item_nome = models.CharField(max_length=255)
    horario_inicio = models.CharField(max_length=10, null=True, blank=True)
    detalhes_json = models.JSONField(null=True, blank=True)
    cancelado = models.BooleanField(default=False, db_index=True)
    cancelado_em = models.DateTimeField(null=True, blank=True)
    cancelado_por_usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="cancelado_por_usuario_id",
        related_name="+",
    )
    motivo_cancelamento = models.TextField(null=True, blank=True)
    criado_em = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "prescricoes_itens"


# ==========================================
# Inter-Consulta
# ==========================================

class InterConsulta(models.Model):
    internacao = models.ForeignKey(
        Internacao,
        on_delete=models.CASCADE,
        db_column="internacao_id",
        related_name="inter_consultas",
        db_index=True,
    )
    prescricao = models.ForeignKey(
        Prescricao,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="prescricao_id",
        related_name="inter_consultas",
        db_index=True,
    )
    especialidade_solicitada = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.CASCADE,
        db_column="especialidade_solicitada_id",
        related_name="inter_consultas",
        db_index=True,
    )
    profissional_solicitante = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.CASCADE,
        db_column="profissional_solicitante_id",
        related_name="inter_consultas_solicitadas",
        db_index=True,
    )
    profissional_respondente = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="profissional_respondente_id",
        related_name="inter_consultas_respondidas",
        db_index=True,
    )
    prioridade = models.CharField(
        max_length=20,
        choices=PrioridadeInterConsulta.choices,
        default=PrioridadeInterConsulta.ROTINA,
    )
    motivo = models.TextField()
    hipotese_diagnostica = models.TextField(null=True, blank=True)
    parecer = models.TextField(null=True, blank=True)
    conduta_sugerida = models.TextField(null=True, blank=True)
    status = models.CharField(
        max_length=30,
        choices=StatusInterConsulta.choices,
        default=StatusInterConsulta.PENDENTE,
    )
    data_solicitacao = models.DateTimeField(default=timezone.now)
    data_resposta = models.DateTimeField(null=True, blank=True)
    criado_em = models.DateTimeField(default=timezone.now)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "inter_consultas"
