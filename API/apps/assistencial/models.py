from decimal import Decimal
from django.conf import settings
from django.db import models


class CID(models.Model):
    codigo = models.CharField(max_length=10, unique=True, db_index=True)
    descricao = models.CharField(max_length=255)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "cids"
        ordering = ["codigo"]

    def __str__(self):
        return f"{self.codigo} - {self.descricao}"


class TipoExame(models.Model):
    nome = models.CharField(max_length=255, unique=True, db_index=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "tipos_exames"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class Exame(models.Model):
    nome = models.CharField(max_length=255, unique=True, db_index=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    tipo_exame = models.ForeignKey(
        TipoExame,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="tipo_exame_id",
        related_name="exames",
    )
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "exames"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class ModeloLaudo(models.Model):
    nome = models.CharField(max_length=255)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    tipo_exame = models.ForeignKey(
        TipoExame,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="tipo_exame_id",
        related_name="modelos_laudos",
    )
    ativo = models.BooleanField(default=True)
    conteudo = models.TextField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "modelos_laudos"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class Procedimento(models.Model):
    codigo = models.CharField(max_length=20, unique=True, db_index=True)
    nome = models.CharField(max_length=255)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    valor = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "procedimentos"
        ordering = ["nome"]

    def __str__(self):
        return f"{self.codigo} - {self.nome}"


class Pacote(models.Model):
    nome = models.CharField(max_length=255)
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.PROTECT,
        db_column="especialidade_id",
        related_name="pacotes",
    )
    quant_sessoes = models.IntegerField()
    valor_sessao = models.DecimalField(max_digits=18, decimal_places=6)
    valor_base = models.DecimalField(max_digits=18, decimal_places=6)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "pacotes"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class Paciente(models.Model):
    numero_prontuario = models.CharField(max_length=20, unique=True, db_index=True)
    nome = models.CharField(max_length=100)
    cpf = models.CharField(max_length=11, unique=True, db_index=True)
    data_nascimento = models.DateField()
    raca_cor = models.CharField(max_length=30)
    religiao = models.CharField(max_length=30)
    sexo = models.CharField(max_length=1)
    nome_mae = models.CharField(max_length=100)
    nome_pai = models.CharField(max_length=100, null=True, blank=True)
    telefone = models.CharField(max_length=20, null=True, blank=True)
    email = models.CharField(max_length=100, null=True, blank=True)
    cartao_sus = models.CharField(max_length=15, unique=True, db_index=True, null=True, blank=True)
    endereco = models.CharField(max_length=255, null=True, blank=True)
    numero = models.CharField(max_length=20, null=True, blank=True)
    bairro = models.CharField(max_length=100, null=True, blank=True)
    cidade = models.CharField(max_length=100, null=True, blank=True)
    uf = models.CharField(max_length=2, null=True, blank=True)
    cep = models.CharField(max_length=8, null=True, blank=True)
    nega_alergias = models.BooleanField(default=False)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "pacientes"
        ordering = ["nome", "id"]

    def __str__(self):
        return f"{self.nome} ({self.numero_prontuario})"


class Prontuario(models.Model):
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "prontuarios"


class PacotePaciente(models.Model):
    pacote = models.ForeignKey(
        Pacote,
        on_delete=models.PROTECT,
        db_column="pacote_id",
        related_name="pacotes_vinculados",
    )
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.PROTECT,
        db_column="paciente_id",
        related_name="pacotes_paciente",
    )
    desconto = models.DecimalField(max_digits=18, decimal_places=6, default=Decimal("0.0"))
    valor_final = models.DecimalField(max_digits=18, decimal_places=6)
    sessoes_totais = models.IntegerField()
    sessoes_restantes = models.IntegerField()
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "pacotes_pacientes"
        ordering = ["criado_em", "-ativo"]


class Guiche(models.Model):
    nome = models.CharField(max_length=50, unique=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "guiches"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class TipoSalaAtendimento(models.TextChoices):
    CONSULTORIO = "CONSULTORIO", "CONSULTORIO"
    TRIAGEM = "TRIAGEM", "TRIAGEM"
    EXAME = "EXAME", "EXAME"


class SalaAtendimento(models.Model):
    nome = models.CharField(max_length=80, unique=True)
    tipo = models.CharField(
        max_length=20,
        choices=TipoSalaAtendimento.choices,
        default=TipoSalaAtendimento.CONSULTORIO,
    )
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "salas_atendimento"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class TipoSenha(models.TextChoices):
    ATENDIMENTO = "ATENDIMENTO", "ATENDIMENTO"
    EXAME = "EXAME", "EXAME"


class TipoSenhaPrioridade(models.TextChoices):
    NORMAL = "NORMAL", "NORMAL"
    PREFERENCIAL = "PREFERENCIAL", "PREFERENCIAL"


class StatusSenha(models.TextChoices):
    AGUARDANDO = "AGUARDANDO", "AGUARDANDO"
    CHAMADA = "CHAMADA", "CHAMADA"
    ATENDIDA = "ATENDIDA", "ATENDIDA"
    CANCELADA = "CANCELADA", "CANCELADA"


class FilaSenha(models.Model):
    codigo = models.CharField(max_length=10)
    tipo = models.CharField(max_length=20, choices=TipoSenha.choices)
    tipo_senha = models.CharField(max_length=20, choices=TipoSenhaPrioridade.choices)
    status = models.CharField(max_length=20, choices=StatusSenha.choices, default=StatusSenha.AGUARDANDO)
    local = models.CharField(max_length=50, null=True, blank=True)
    guiche = models.ForeignKey(
        Guiche,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="guiche_id",
        related_name="senhas",
    )
    chamada_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="chamada_por_id",
        related_name="senhas_chamadas",
    )
    chamada_em = models.DateTimeField(null=True, blank=True)
    atendimento = models.ForeignKey(
        "assistencial.Atendimento",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="atendimento_id",
        related_name="senhas_vinculadas",
    )
    ficha_exame = models.ForeignKey(
        "assistencial.FichaExame",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="ficha_exame_id",
        related_name="senhas_vinculadas",
    )
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "fila_senhas"
        ordering = ["criado_em", "id"]

    def __str__(self):
        return f"{self.codigo} ({self.status})"


class StatusAgendamento(models.TextChoices):
    AGENDADO = "AGENDADO", "AGENDADO"
    EM_ANDAMENTO = "EM_ANDAMENTO", "EM_ANDAMENTO"
    CANCELADO = "CANCELADO", "CANCELADO"
    REALIZADO = "REALIZADO", "REALIZADO"
    FALTOU = "FALTOU", "FALTOU"


class TipoAgendamento(models.TextChoices):
    CONSULTA = "CONSULTA", "CONSULTA"
    EXAME = "EXAME", "EXAME"


class Agendamento(models.Model):
    nome_paciente = models.CharField(max_length=100, blank=True, default="")
    telefone_paciente = models.CharField(max_length=20, blank=True, default="")
    cpf_paciente = models.CharField(max_length=11, blank=True, default="")
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="paciente_id",
        related_name="agendamentos",
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.PROTECT,
        db_column="profissional_id",
        related_name="agendamentos",
    )
    data_hora = models.DateTimeField()
    status = models.CharField(
        max_length=20,
        choices=StatusAgendamento.choices,
        default=StatusAgendamento.AGENDADO,
    )
    tipo = models.CharField(
        max_length=20,
        choices=TipoAgendamento.choices,
        default=TipoAgendamento.CONSULTA,
    )
    observacoes = models.CharField(max_length=255, null=True, blank=True)
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.PROTECT,
        db_column="especialidade_id",
        related_name="agendamentos",
    )
    tipo_exame = models.ForeignKey(
        TipoExame,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="tipo_exame_id",
        related_name="agendamentos",
    )
    exame = models.ForeignKey(
        Exame,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="exame_id",
        related_name="agendamentos",
    )
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "agendamentos"
        ordering = ["-data_hora", "-id"]


class StatusAtendimento(models.TextChoices):
    CANCELADA = "CANCELADA", "CANCELADA"
    AGUARDANDO = "AGUARDANDO", "AGUARDANDO"
    AGUARDANDO_TRIAGEM = "AGUARDANDO_TRIAGEM", "AGUARDANDO_TRIAGEM"
    EM_TRIAGEM = "EM_TRIAGEM", "EM_TRIAGEM"
    TRIAGEM_FINALIZADA = "TRIAGEM_FINALIZADA", "TRIAGEM_FINALIZADA"
    AGUARDANDO_ATENDIMENTO = "AGUARDANDO_ATENDIMENTO", "AGUARDANDO_ATENDIMENTO"
    EM_ATENDIMENTO = "EM_ATENDIMENTO", "EM_ATENDIMENTO"
    AGUARDANDO_REAVALIACAO = "AGUARDANDO_REAVALIACAO", "AGUARDANDO_REAVALIACAO"
    EM_REAVALIACAO = "EM_REAVALIACAO", "EM_REAVALIACAO"
    FATURAMENTO_PENDENTE = "FATURAMENTO_PENDENTE", "FATURAMENTO_PENDENTE"
    FATURAMENTO_FINALIZADO = "FATURAMENTO_FINALIZADO", "FATURAMENTO_FINALIZADO"
    ATENDIMENTO_FINALIZADO = "ATENDIMENTO_FINALIZADO", "ATENDIMENTO_FINALIZADO"


class ModalidadeAtendimento(models.TextChoices):
    PARTICULAR = "PARTICULAR", "PARTICULAR"
    CONVENIO = "CONVENIO", "CONVENIO"
    SUS = "SUS", "SUS"
    PACOTE = "PACOTE", "PACOTE"


class ProcedenciaAtendimento(models.TextChoices):
    CORPO_BOMBEIRO = "CORPO_BOMBEIRO", "Corpo de Bombeiro"
    DEFESA_CIVIL = "DEFESA_CIVIL", "Defesa Civil"
    MEIOS_PROPRIOS = "MEIOS_PROPRIOS", "Meios próprios"
    POLICIA = "POLICIA", "Polícia"
    RESGATE = "RESGATE", "Resgate"
    RESIDENCIA = "RESIDENCIA", "Residência"


class DesfechoAtendimento(models.TextChoices):
    ALTA_MELHORADA = "ALTA_MELHORADA", "ALTA_MELHORADA"
    REAVALIACAO = "REAVALIACAO", "REAVALIACAO"
    INTERNACAO = "INTERNACAO", "INTERNACAO"


class Atendimento(models.Model):
    # Registros anteriores à inclusão do campo permanecem sem procedência informada.
    procedencia = models.CharField(max_length=20, choices=ProcedenciaAtendimento.choices, null=True)
    num_ficha = models.IntegerField(unique=True, db_index=True)
    agendamento = models.OneToOneField(
        Agendamento,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="agendamento_id",
        related_name="atendimento",
    )
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.PROTECT,
        db_column="paciente_id",
        related_name="atendimentos",
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.PROTECT,
        db_column="profissional_id",
        related_name="atendimentos",
    )
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.PROTECT,
        db_column="especialidade_id",
        related_name="atendimentos",
    )
    cid = models.ForeignKey(
        CID,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="cid_id",
        related_name="atendimentos",
    )
    pacote_paciente = models.ForeignKey(
        PacotePaciente,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="pacote_paciente_id",
        related_name="atendimentos",
    )
    modalidade = models.CharField(
        max_length=20,
        choices=ModalidadeAtendimento.choices,
        default=ModalidadeAtendimento.PARTICULAR,
    )

    # Atendimento Médico
    anamnese = models.TextField(null=True, blank=True)
    conduta = models.TextField(null=True, blank=True)
    data_inicio = models.DateTimeField(null=True, blank=True)
    data_termino = models.DateTimeField(null=True, blank=True)
    desfecho = models.CharField(
        max_length=30,
        choices=DesfechoAtendimento.choices,
        null=True,
        blank=True,
    )

    # Atendimento Triagem
    tipo_triagem = models.CharField(max_length=20, default="AMBULATORIAL", db_index=True)
    queixa_principal = models.TextField(null=True, blank=True)
    fluxograma_triagem = models.CharField(max_length=150, null=True, blank=True)
    pressao_arterial = models.CharField(max_length=15, null=True, blank=True)
    pressao_sistolica = models.IntegerField(null=True, blank=True)
    pressao_diastolica = models.IntegerField(null=True, blank=True)
    pam = models.FloatField(null=True, blank=True)
    frequencia_card = models.IntegerField(null=True, blank=True)
    frequencia_respiratoria = models.IntegerField(null=True, blank=True)
    saturacao_oxigenio = models.FloatField(null=True, blank=True)
    temperatura = models.FloatField(null=True, blank=True)
    peso = models.FloatField(null=True, blank=True)
    altura = models.FloatField(null=True, blank=True)
    glicemia = models.IntegerField(null=True, blank=True)
    escala_de_dor = models.FloatField(null=True, blank=True)
    glasgow_ocular = models.IntegerField(null=True, blank=True)
    glasgow_verbal = models.IntegerField(null=True, blank=True)
    glasgow_motora = models.IntegerField(null=True, blank=True)
    glasgow_total = models.IntegerField(null=True, blank=True)
    classificacao_risco = models.CharField(max_length=25, null=True, blank=True, db_index=True)
    prioridade_legal = models.CharField(max_length=30, null=True, blank=True)
    dados_obstetricos = models.JSONField(null=True, blank=True)
    data_inicio_triagem = models.DateTimeField(null=True, blank=True)
    data_termino_triagem = models.DateTimeField(null=True, blank=True)

    # Geral / Financeiro
    valor = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True, default=Decimal("0"))
    status = models.CharField(
        max_length=35,
        choices=StatusAtendimento.choices,
        default=StatusAtendimento.AGUARDANDO_TRIAGEM,
    )
    senha = models.ForeignKey(
        FilaSenha,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="senha_id",
        related_name="atendimentos_diretos",
    )

    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "atendimentos"
        ordering = ["-criado_em", "-id"]

    @property
    def procedimentos(self):
        return [
            {
                "id": v.procedimento.id,
                "nome": v.procedimento.nome,
                "descricao": v.procedimento.descricao,
                "observacoes": v.observacoes,
            }
            for v in self.procedimentos_vinculados.select_related("procedimento").all()
        ]

    @property
    def exames(self):
        return [
            {
                "id": v.exame.id,
                "nome": v.exame.nome,
                "observacoes": v.observacoes,
            }
            for v in self.exames_vinculados.select_related("exame").all()
        ]

    @property
    def produtos(self):
        return [
            {
                "registro_id": v.id,
                "id": v.produto.id,
                "nome": v.produto.nome,
                "dosagem": v.dosagem,
                "tipo_dosagem": v.tipo_dosagem,
                "tipo_dosagem_id": v.tipo_dosagem_id,
                "via": v.via,
                "frequencia": v.frequencia,
                "se_necessario": v.se_necessario,
                "observacoes": v.observacoes,
                "prescricao_id": v.prescricao_id,
                "prescricao_status": v.prescricao.dispensacao_status if v.prescricao_id else None,
                "criado_em": v.criado_em,
            }
            for v in self.produtos_vinculados.select_related("produto", "prescricao").order_by("id")
        ]


class AtendimentoExame(models.Model):
    atendimento = models.ForeignKey(
        Atendimento,
        on_delete=models.CASCADE,
        db_column="atendimento_id",
        related_name="exames_vinculados",
    )
    exame = models.ForeignKey(
        Exame,
        on_delete=models.CASCADE,
        db_column="exame_id",
        related_name="atendimentos_vinculados",
    )
    observacoes = models.CharField(max_length=500, null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "atendimento_exame"
        constraints = [
            models.UniqueConstraint(fields=["atendimento", "exame"], name="uq_atendimento_exame"),
        ]


class AtendimentoProcedimento(models.Model):
    atendimento = models.ForeignKey(
        Atendimento,
        on_delete=models.CASCADE,
        db_column="atendimento_id",
        related_name="procedimentos_vinculados",
    )
    procedimento = models.ForeignKey(
        Procedimento,
        on_delete=models.CASCADE,
        db_column="procedimento_id",
        related_name="atendimentos_vinculados",
    )
    observacoes = models.CharField(max_length=500, null=True, blank=True)

    class Meta:
        db_table = "atendimento_procedimento"
        constraints = [
            models.UniqueConstraint(fields=["atendimento", "procedimento"], name="uq_atendimento_procedimento"),
        ]


class AtendimentoProduto(models.Model):
    atendimento = models.ForeignKey(
        Atendimento,
        on_delete=models.CASCADE,
        db_column="atendimento_id",
        related_name="produtos_vinculados",
    )
    produto = models.ForeignKey(
        "estoque.Produto",
        on_delete=models.CASCADE,
        db_column="produto_id",
        related_name="atendimentos_vinculados",
    )
    dosagem = models.CharField(max_length=100)
    tipo_dosagem = models.CharField(max_length=50)
    tipo_dosagem_id = models.IntegerField(null=True, blank=True)
    via = models.CharField(max_length=50)
    frequencia = models.CharField(max_length=100, null=True, blank=True)
    se_necessario = models.BooleanField(default=False)
    observacoes = models.CharField(max_length=500, null=True, blank=True)
    prescricao = models.ForeignKey(
        "internacao.Prescricao",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="prescricao_id",
        related_name="atendimento_produtos",
        db_index=True,
    )
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "atendimento_produto"


class StatusFichaExame(models.TextChoices):
    ABERTA = "ABERTA", "ABERTA"
    EM_ANDAMENTO = "EM_ANDAMENTO", "EM_ANDAMENTO"
    LAUDO_EMITIDO = "LAUDO_EMITIDO", "LAUDO_EMITIDO"
    FINALIZADA = "FINALIZADA", "FINALIZADA"
    CANCELADA = "CANCELADA", "CANCELADA"


class ModalidadeExame(models.TextChoices):
    PARTICULAR = "PARTICULAR", "PARTICULAR"
    SUS = "SUS", "SUS"
    CONVENIO = "CONVENIO", "CONVENIO"


class FichaExame(models.Model):
    num_ficha = models.IntegerField(unique=True, db_index=True)
    agendamento = models.OneToOneField(
        Agendamento,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="agendamento_id",
        related_name="ficha_exame",
    )
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.PROTECT,
        db_column="paciente_id",
        related_name="fichas_exames",
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.PROTECT,
        db_column="profissional_id",
        related_name="fichas_exames",
    )
    especialidade = models.ForeignKey(
        "accounts.Especialidade",
        on_delete=models.PROTECT,
        db_column="especialidade_id",
        related_name="fichas_exames",
    )
    tipo_exame = models.ForeignKey(
        TipoExame,
        on_delete=models.PROTECT,
        db_column="tipo_exame_id",
        related_name="fichas_exames",
    )
    exame = models.ForeignKey(
        Exame,
        on_delete=models.PROTECT,
        db_column="exame_id",
        related_name="fichas_exames",
    )
    status = models.CharField(
        max_length=20,
        choices=StatusFichaExame.choices,
        default=StatusFichaExame.ABERTA,
    )
    modalidade = models.CharField(
        max_length=20,
        choices=ModalidadeExame.choices,
        default=ModalidadeExame.PARTICULAR,
    )
    valor = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True, default=Decimal("0"))
    senha = models.ForeignKey(
        FilaSenha,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="senha_id",
        related_name="fichas_exames_diretas",
    )
    observacoes = models.TextField(null=True, blank=True)
    indicacao_clinica = models.TextField(null=True, blank=True)
    data_abertura = models.DateTimeField(auto_now_add=True)
    data_inicio_exame = models.DateTimeField(null=True, blank=True)
    data_finalizacao = models.DateTimeField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "fichas_exames"
        ordering = ["-criado_em", "-id"]


class LaudoExame(models.Model):
    ficha_exame = models.ForeignKey(
        FichaExame,
        on_delete=models.CASCADE,
        db_column="ficha_exame_id",
        related_name="laudos",
    )
    profissional = models.ForeignKey(
        "accounts.Profissional",
        on_delete=models.PROTECT,
        db_column="profissional_id",
        related_name="laudos_exames",
    )
    conteudo = models.TextField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "laudos_exames"
        ordering = ["-criado_em", "-id"]


class StatusNotificacao(models.TextChoices):
    PENDENTE = "PENDENTE", "PENDENTE"
    ENVIADA = "ENVIADA", "ENVIADA"
    FALHOU = "FALHOU", "FALHOU"


class TipoNotificacao(models.TextChoices):
    CONFIRMACAO = "CONFIRMACAO", "CONFIRMACAO"
    CANCELAMENTO = "CANCELAMENTO", "CANCELAMENTO"
    LEMBRETE = "LEMBRETE", "LEMBRETE"


class Notificacao(models.Model):
    agendamento = models.ForeignKey(
        Agendamento,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="agendamento_id",
        related_name="notificacoes",
    )
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        db_column="paciente_id",
        related_name="notificacoes",
    )
    tipo = models.CharField(max_length=20, choices=TipoNotificacao.choices)
    status = models.CharField(max_length=20, choices=StatusNotificacao.choices, default=StatusNotificacao.PENDENTE)
    email_destino = models.CharField(max_length=255)
    assunto = models.CharField(max_length=500)
    conteudo = models.TextField()
    erro = models.TextField(null=True, blank=True)
    tentativas = models.IntegerField(default=0)
    enviado_em = models.DateTimeField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "notificacoes"
        ordering = ["-criado_em", "-id"]


# ==========================================
# Histórico de Saúde Persistente do Paciente
# ==========================================

class TipoTriagem(models.TextChoices):
    AMBULATORIAL = "AMBULATORIAL", "Ambulatorial"
    EMERGENCIA = "EMERGENCIA", "Emergência"
    OBSTETRICA = "OBSTETRICA", "Obstétrica"


class ClassificacaoRisco(models.TextChoices):
    EMERGENCIA = "EMERGENCIA", "Emergência"
    MUITO_URGENTE = "MUITO_URGENTE", "Muito Urgente"
    URGENTE = "URGENTE", "Urgente"
    POUCO_URGENTE = "POUCO_URGENTE", "Pouco Urgente"
    NAO_URGENTE = "NAO_URGENTE", "Não Urgente"
    FLUXO_BRANCO = "FLUXO_BRANCO", "Fluxo Branco"


class PrioridadeLegal(models.TextChoices):
    NENHUMA = "NENHUMA", "Sem prioridade"
    IDOSO_80 = "IDOSO_80", "Idoso ≥ 80 anos"
    IDOSO_60 = "IDOSO_60", "Idoso ≥ 60 anos"
    AUTISMO = "AUTISMO", "Pessoa com TEA"
    PCD = "PCD", "Pessoa com Deficiência"
    CRIANCA_COLO = "CRIANCA_COLO", "Criança de Colo"
    GESTANTE_LACTANTE = "GESTANTE_LACTANTE", "Gestante e Lactante"


class CategoriaAlergia(models.TextChoices):
    MEDICAMENTO = "MEDICAMENTO", "Medicamento"
    ALIMENTO = "ALIMENTO", "Alimento"
    MATERIAL = "MATERIAL", "Material"
    AMBIENTAL = "AMBIENTAL", "Ambiental"


class GravidadeAlergia(models.TextChoices):
    LEVE = "LEVE", "Leve"
    MODERADA = "MODERADA", "Moderada"
    GRAVE = "GRAVE", "Grave"


class TipoHistoricoSaude(models.TextChoices):
    CONDICAO_PRE_EXISTENTE = "CONDICAO_PRE_EXISTENTE", "Condições Pré-existentes"
    ANTECEDENTE_FAMILIAR = "ANTECEDENTE_FAMILIAR", "Antecedentes Familiares"
    VULNERABILIDADE = "VULNERABILIDADE", "Vulnerabilidades"
    VACINA = "VACINA", "Vacinas"


class PacienteAlergia(models.Model):
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.CASCADE,
        db_column="paciente_id",
        related_name="alergias",
    )
    categoria = models.CharField(
        max_length=20,
        choices=CategoriaAlergia.choices,
        default=CategoriaAlergia.MEDICAMENTO,
    )
    principio_ativo = models.ForeignKey(
        "estoque.PrincipioAtivo",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="principio_ativo_id",
        related_name="+",
    )
    descricao = models.CharField(max_length=255)
    gravidade = models.CharField(
        max_length=20,
        choices=GravidadeAlergia.choices,
        default=GravidadeAlergia.LEVE,
    )
    reacao = models.TextField(null=True, blank=True)
    observacoes = models.TextField(null=True, blank=True)
    ativo = models.BooleanField(default=True, db_index=True)
    criado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="criado_por_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "pacientes_alergias"
        ordering = ["-criado_em", "-id"]


class PacienteMedicamentoUso(models.Model):
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.CASCADE,
        db_column="paciente_id",
        related_name="medicamentos_uso",
    )
    nome = models.CharField(max_length=255)
    dose = models.CharField(max_length=50, null=True, blank=True)
    unidade = models.CharField(max_length=50, null=True, blank=True)
    via = models.CharField(max_length=80, null=True, blank=True)
    intervalo = models.CharField(max_length=100, null=True, blank=True)
    ativo = models.BooleanField(default=True, db_index=True)
    criado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="criado_por_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "pacientes_medicamentos_uso"
        ordering = ["-criado_em", "-id"]


class PacienteHistoricoSaude(models.Model):
    paciente = models.ForeignKey(
        Paciente,
        on_delete=models.CASCADE,
        db_column="paciente_id",
        related_name="historicos_saude",
    )
    tipo = models.CharField(
        max_length=35,
        choices=TipoHistoricoSaude.choices,
        db_index=True,
    )
    itens = models.JSONField(default=list, blank=True)
    outros = models.TextField(null=True, blank=True)
    criado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="criado_por_id",
        related_name="+",
    )
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "pacientes_historicos_saude"
        ordering = ["-criado_em", "-id"]
