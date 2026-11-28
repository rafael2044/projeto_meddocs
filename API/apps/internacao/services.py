import math
import random
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, PermissionDenied, ValidationError

from apps.accounts.models import Especialidade, Profissional, Setor, Usuario
from apps.assistencial.models import Atendimento, CID, Exame, Paciente, Procedimento
from apps.estoque.models import (
    CategoriaProduto,
    Estoque,
    Medicamento,
    PedidoEstoque,
    Produto,
    SaldoEstoque,
    StatusPedido,
    TipoDosagem,
)
from apps.estoque.services import PedidoEstoqueService, ProdutoEstoqueHelper
from apps.internacao.models import (
    AcompanhanteInternacao,
    BolsaSangue,
    CondicaoAlta,
    Enfermaria,
    Hemocomponente,
    Inalador,
    Internacao,
    ItemTipoPrescricao,
    Leito,
    Monitorizacao,
    MovimentacaoBolsaSangue,
    OpcaoInternacao,
    PedidoBolsaSangue,
    PedidoBolsaSangueItem,
    Prescricao,
    PrescricaoItem,
    PrescricaoStatus,
    PrescricaoTipo,
    StatusBolsa,
    StatusInternacao,
    StatusLeitoPadrao,
    StatusPedidoBolsa,
    StatusTratamentoAntimicrobiano,
    TipoDietaMedica,
    TipoMovimentacaoBolsa,
    TipoSanguineo,
    TransferenciaLeito,
    TratamentoAntimicrobiano,
    VisitanteInternacao,
    ensure_default_leito_catalogs,
)


class ConflictError(APIException):
    status_code = 409
    default_detail = "Conflito de estado na operação."
    default_code = "conflict"


class UnprocessableEntityError(APIException):
    status_code = 422
    default_detail = "Entidade não processável."
    default_code = "unprocessable_entity"


# ==========================================
# Serviço de Internação, Transferência e Alta
# ==========================================

class InternacaoService:
    @staticmethod
    def _gerar_num_ficha() -> int:
        ultimo = Internacao.objects.order_by("-num_ficha").values_list("num_ficha", flat=True).first()
        return (ultimo + 1) if ultimo else 1000

    @staticmethod
    def validar_opcao_internacao(opcao_id: int | None, tipo_esperado: str, obrigatorio: bool = True) -> OpcaoInternacao | None:
        if not opcao_id:
            if obrigatorio:
                raise UnprocessableEntityError(f"Campo {tipo_esperado} é obrigatório.")
            return None
        opcao = OpcaoInternacao.objects.filter(id=opcao_id, tipo=tipo_esperado, ativo=True).first()
        if not opcao:
            raise UnprocessableEntityError(f"Opção de {tipo_esperado} inválida ou inativa.")
        return opcao

    @classmethod
    def criar_internacao(cls, dados: dict) -> Internacao:
        ensure_default_leito_catalogs()
        with transaction.atomic():
            paciente = Paciente.objects.select_for_update().filter(id=dados["paciente_id"]).first()
            if not paciente:
                raise NotFound("Paciente não encontrado.")

            if Internacao.objects.filter(paciente_id=paciente.id, status=StatusInternacao.ATIVA).exists():
                raise ValidationError({"detail": "O paciente já possui uma internação ativa."})

            enfermaria = Enfermaria.objects.filter(id=dados["enfermaria_id"], ativo=True).first()
            if not enfermaria:
                raise NotFound("Enfermaria não encontrada ou inativa.")

            leito = Leito.objects.select_for_update().select_related("status").filter(id=dados["leito_id"]).first()
            if not leito:
                raise NotFound("Leito não encontrado.")
            if leito.enfermaria_id != enfermaria.id:
                raise ValidationError({"detail": "O leito selecionado não pertence à enfermaria informada."})
            if not leito.disponivel:
                raise ValidationError({"detail": "O leito selecionado não está disponível."})

            procedencia = cls.validar_opcao_internacao(dados.get("procedencia_id"), "procedencia")
            carater = cls.validar_opcao_internacao(dados.get("carater_id"), "carater")
            clinica = cls.validar_opcao_internacao(dados.get("clinica_id"), "clinica")

            medico = Profissional.objects.filter(id=dados["medico_id"]).first()
            if not medico:
                raise UnprocessableEntityError("Médico responsável inválido ou inativo.")

            especialidade = Especialidade.objects.filter(id=dados["especialidade_id"], ativo=True).first()
            if not especialidade:
                raise UnprocessableEntityError("Especialidade inválida ou inativa.")

            procedimento_id = dados.get("procedimento_id")
            if procedimento_id and not Procedimento.objects.filter(id=procedimento_id, ativo=True).exists():
                raise UnprocessableEntityError("Procedimento inválido ou inativo.")

            cid_id = dados.get("cid_principal_id")
            if cid_id and not CID.objects.filter(id=cid_id).exists():
                raise UnprocessableEntityError("CID principal inválido ou inativo.")

            acomp_data = dados.get("acompanhante")
            vinculo_acomp = None
            if acomp_data:
                vinculo_acomp = cls.validar_opcao_internacao(acomp_data.get("vinculo_id"), "vinculo")

            internacao = Internacao.objects.create(
                num_ficha=cls._gerar_num_ficha(),
                paciente_id=paciente.id,
                enfermaria_id=enfermaria.id,
                leito_id=leito.id,
                atendimento_id=dados.get("atendimento_id"),
                profissional_id=dados.get("profissional_id") or medico.id,
                data_internacao=dados.get("data_internacao") or timezone.now(),
                laudo_aih=dados.get("laudo_aih", False),
                procedimento_id=procedimento_id,
                procedencia=procedencia,
                cid_principal_id=cid_id,
                carater=carater,
                medico=medico,
                clinica=clinica,
                especialidade=especialidade,
                setor_origem=dados.get("setor_origem"),
                estabelecimento_solicitante=dados.get("estabelecimento_solicitante"),
                motivo_internacao=dados.get("motivo_internacao"),
                status=StatusInternacao.ATIVA,
            )

            leito.status_id = int(StatusLeitoPadrao.OCUPADO)
            leito.save(update_fields=["status_id", "atualizado_em"])

            if acomp_data and vinculo_acomp:
                AcompanhanteInternacao.objects.create(
                    internacao=internacao,
                    nome=acomp_data["nome"],
                    cpf=acomp_data["cpf"],
                    vinculo=vinculo_acomp,
                    telefone=acomp_data["telefone"],
                    ativo=True,
                )

            return internacao

    @classmethod
    def transferir_leito(cls, internacao_id: int, dados: dict) -> TransferenciaLeito:
        ensure_default_leito_catalogs()
        with transaction.atomic():
            internacao = Internacao.objects.select_for_update().filter(id=internacao_id).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA:
                raise ValidationError({"detail": "Apenas internações ativas podem ter transferência de leito."})

            leito_origem_id = dados.get("leito_origem_id") or internacao.leito_id
            enfermaria_origem_id = dados.get("enfermaria_origem_id") or internacao.enfermaria_id
            leito_destino_id = dados["leito_destino_id"]
            enfermaria_destino_id = dados["enfermaria_destino_id"]

            if leito_origem_id == leito_destino_id:
                raise ValidationError({"detail": "O leito de destino deve ser diferente do leito de origem."})

            leito_origem = Leito.objects.select_for_update().filter(id=leito_origem_id).first()
            leito_destino = Leito.objects.select_for_update().select_related("status").filter(id=leito_destino_id).first()
            if not leito_destino:
                raise NotFound("Leito de destino não encontrado.")
            if leito_destino.enfermaria_id != enfermaria_destino_id:
                raise ValidationError({"detail": "O leito de destino não pertence à enfermaria de destino."})
            if not leito_destino.disponivel:
                raise ValidationError({"detail": "O leito de destino não está disponível."})

            if leito_origem:
                leito_origem.status_id = int(StatusLeitoPadrao.LIVRE)
                leito_origem.save(update_fields=["status_id", "atualizado_em"])

            leito_destino.status_id = int(StatusLeitoPadrao.OCUPADO)
            leito_destino.save(update_fields=["status_id", "atualizado_em"])

            internacao.enfermaria_id = enfermaria_destino_id
            internacao.leito_id = leito_destino_id
            internacao.save(update_fields=["enfermaria_id", "leito_id", "atualizado_em"])

            transferencia = TransferenciaLeito.objects.create(
                internacao=internacao,
                enfermaria_origem_id=enfermaria_origem_id,
                leito_origem_id=leito_origem_id,
                enfermaria_destino_id=enfermaria_destino_id,
                leito_destino_id=leito_destino_id,
                motivo=dados.get("motivo"),
            )
            return transferencia

    @classmethod
    def realizar_alta(cls, internacao_id: int, dados: dict) -> Internacao:
        ensure_default_leito_catalogs()
        with transaction.atomic():
            internacao = Internacao.objects.select_for_update().filter(id=internacao_id).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA:
                raise ValidationError({"detail": "Internação já encerrada."})

            condicao = dados.get("condicao_alta") or CondicaoAlta.MELHORADO
            novo_status = dados.get("status")
            if not novo_status or novo_status == StatusInternacao.ATIVA:
                if condicao == CondicaoAlta.OBITO:
                    novo_status = StatusInternacao.OBITO
                elif condicao == CondicaoAlta.TRANSFERIDO:
                    novo_status = StatusInternacao.TRANSFERIDA
                else:
                    novo_status = StatusInternacao.ALTA

            internacao.status = novo_status
            internacao.condicao_alta = condicao
            internacao.data_alta = dados.get("data_alta") or timezone.now()
            if "diagnostico_alta" in dados:
                internacao.diagnostico_alta = dados["diagnostico_alta"]
            if "resumo_alta" in dados:
                internacao.resumo_alta = dados["resumo_alta"]
            if "orientacoes_alta" in dados:
                internacao.orientacoes_alta = dados["orientacoes_alta"]
            internacao.save()

            leito = Leito.objects.select_for_update().filter(id=internacao.leito_id).first()
            if leito:
                leito.status_id = int(StatusLeitoPadrao.LIVRE)
                leito.save(update_fields=["status_id", "atualizado_em"])

            agora = timezone.now()
            internacao.acompanhantes.filter(ativo=True).update(ativo=False, data_saida=agora)
            internacao.visitantes.filter(ativo=True).update(ativo=False, data_saida=agora)

            return internacao


# ==========================================
# Serviço de Acompanhantes e Visitantes
# ==========================================

class AcompanhanteService:
    @staticmethod
    def registrar_acompanhante(internacao_id: int, dados: dict) -> AcompanhanteInternacao:
        with transaction.atomic():
            internacao = Internacao.objects.select_for_update().filter(id=internacao_id).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA:
                raise ConflictError("Internação encerrada não permite registrar acompanhante.")

            vinculo = InternacaoService.validar_opcao_internacao(dados["vinculo_id"], "vinculo")
            agora = timezone.now()
            motivo_troca = (dados.get("motivo_troca") or "").strip() or None

            ativo_atual = internacao.acompanhantes.select_for_update().filter(ativo=True).first()
            if ativo_atual:
                if not motivo_troca:
                    raise UnprocessableEntityError("Informe o motivo da troca do acompanhante.")
                ativo_atual.ativo = False
                ativo_atual.data_saida = agora
                ativo_atual.save(update_fields=["ativo", "data_saida"])

            novo = AcompanhanteInternacao.objects.create(
                internacao=internacao,
                nome=dados["nome"],
                cpf=dados["cpf"],
                vinculo=vinculo,
                telefone=dados["telefone"],
                motivo_troca=motivo_troca,
                data_entrada=agora,
                ativo=True,
            )
            return novo

    @staticmethod
    def registrar_visitante(internacao_id: int, dados: dict) -> VisitanteInternacao:
        with transaction.atomic():
            internacao = Internacao.objects.select_for_update().filter(id=internacao_id).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA:
                raise ConflictError("Internação encerrada não permite registrar visitante.")

            vinculo = InternacaoService.validar_opcao_internacao(dados["vinculo_id"], "vinculo")
            agora = timezone.now()
            expira_em = agora + timedelta(hours=1)

            visitante = VisitanteInternacao.objects.create(
                internacao=internacao,
                nome=dados["nome"],
                cpf=dados["cpf"],
                vinculo=vinculo,
                telefone=dados["telefone"],
                motivo_troca=(dados.get("motivo_troca") or "").strip() or None,
                data_entrada=agora,
                expira_em=expira_em,
                ativo=True,
            )
            return visitante

    @staticmethod
    def registrar_saida_visitante(visitante_id: int) -> VisitanteInternacao:
        with transaction.atomic():
            visitante = VisitanteInternacao.objects.select_for_update().select_related("vinculo").filter(id=visitante_id).first()
            if not visitante:
                raise NotFound("Visitante não encontrado.")
            if not visitante.ativo:
                raise ConflictError("Saída do visitante já foi registrada.")
            visitante.ativo = False
            visitante.data_saida = timezone.now()
            visitante.save(update_fields=["ativo", "data_saida"])
            return visitante


# ==========================================
# Serviço de Prescrição e Antimicrobianos
# ==========================================

class TratamentoAntimicrobianoService:
    @staticmethod
    def _extrair_dia_inicial(item_inicial: PrescricaoItem | None) -> int:
        if not item_inicial:
            return 1
        detalhes = item_inicial.detalhes_json or {}
        inicia_dia = detalhes.get("inicia_dia")
        if inicia_dia is not None and str(inicia_dia).isdigit():
            return max(1, int(inicia_dia))
        if item_inicial.dia_tratamento and item_inicial.dia_tratamento > 0:
            return int(item_inicial.dia_tratamento)
        return 1

    @classmethod
    def _mapear_dias_iniciais(cls, tratamento_ids: list[int]) -> dict[int, int]:
        if not tratamento_ids:
            return {}
        mapa: dict[int, int] = {}
        itens = (
            PrescricaoItem.objects.filter(tratamento_id__in=tratamento_ids)
            .only("id", "tratamento_id", "dia_tratamento", "detalhes_json")
            .order_by("tratamento_id", "id")
        )
        for item in itens:
            if item.tratamento_id not in mapa:
                mapa[item.tratamento_id] = cls._extrair_dia_inicial(item)
        return mapa

    @staticmethod
    def calcular_data_expiracao(tratamento: TratamentoAntimicrobiano, dia_inicial: int = 1) -> date:
        """
        Retorna a primeira data em que o tratamento já está expirado.
        Exemplo: data_inicio=01/11, dia_inicial=1, duracao_prevista_dias=7 ->
        dias válidos 01/11 a 07/11; expira em 08/11 (01/11 + 7 dias).
        Se dia_inicial=3 e duracao_prevista_dias=7 -> restam 5 dias (D3..D7);
        expira em 06/11 (01/11 + 5 dias).
        """
        duracao = max(1, int(tratamento.duracao_prevista_dias or 1))
        dia_ini = max(1, int(dia_inicial or 1))
        dias_restantes = max(1, duracao - (dia_ini - 1))
        return tratamento.data_inicio + timedelta(days=dias_restantes)

    @classmethod
    def esta_vencido(
        cls,
        tratamento: TratamentoAntimicrobiano,
        referencia: date | None = None,
        dia_inicial: int | None = None,
    ) -> bool:
        hoje = referencia or timezone.localdate()
        if dia_inicial is None:
            item_inicial = (
                PrescricaoItem.objects.filter(tratamento_id=tratamento.id)
                .only("id", "tratamento_id", "dia_tratamento", "detalhes_json")
                .order_by("id")
                .first()
            )
            dia_inicial = cls._extrair_dia_inicial(item_inicial)
        return hoje >= cls.calcular_data_expiracao(tratamento, dia_inicial=dia_inicial)

    @classmethod
    def suspender_vencidos(
        cls,
        internacao_id: int | None = None,
        tratamento_id: int | None = None,
        referencia: date | None = None,
    ) -> int:
        hoje = referencia or timezone.localdate()
        qs = TratamentoAntimicrobiano.objects.filter(
            status=StatusTratamentoAntimicrobiano.ATIVO,
            suspenso_em__isnull=True,
        )
        if internacao_id is not None:
            qs = qs.filter(internacao_id=internacao_id)
        if tratamento_id is not None:
            qs = qs.filter(id=tratamento_id)

        ativos = list(qs.only("id", "data_inicio", "duracao_prevista_dias"))
        if not ativos:
            return 0

        dias_iniciais = cls._mapear_dias_iniciais([t.id for t in ativos])
        agora = timezone.now()
        para_suspender: list[TratamentoAntimicrobiano] = []

        for trat in ativos:
            dia_ini = dias_iniciais.get(trat.id, 1)
            if hoje >= cls.calcular_data_expiracao(trat, dia_inicial=dia_ini):
                trat.status = StatusTratamentoAntimicrobiano.SUSPENSO
                trat.suspenso_em = agora
                trat.suspenso_por_usuario_id = None
                trat.motivo_suspensao = (
                    f"Suspensão automática: prazo previsto de tratamento ({trat.duracao_prevista_dias} dias) encerrado."
                )
                trat.atualizado_em = agora
                para_suspender.append(trat)

        if para_suspender:
            TratamentoAntimicrobiano.objects.bulk_update(
                para_suspender,
                [
                    "status",
                    "suspenso_em",
                    "suspenso_por_usuario_id",
                    "motivo_suspensao",
                    "atualizado_em",
                ],
            )
        return len(para_suspender)


class PrescricaoService:
    HORA_CORTE = time(7, 0, 0)

    @classmethod
    def calcular_vigencia(cls, tipo: str, referencia: datetime | None = None) -> tuple[datetime, datetime]:
        agora = referencia or timezone.now()
        data_ref = agora.date()
        corte_hoje = timezone.make_aware(datetime.combine(data_ref, cls.HORA_CORTE)) if timezone.is_naive(datetime.combine(data_ref, cls.HORA_CORTE)) else datetime.combine(data_ref, cls.HORA_CORTE)
        if agora < corte_hoje:
            fim_atual = corte_hoje
        else:
            fim_atual = corte_hoje + timedelta(days=1)

        if tipo in (PrescricaoTipo.ATUAL, PrescricaoTipo.EXTRA):
            return agora, fim_atual
        else:
            return fim_atual, fim_atual + timedelta(days=1)

    @staticmethod
    def _calcular_multiplicador_frequencia(detalhes: dict) -> int:
        detalhes = detalhes or {}
        tipo = detalhes.get("frequencia_tipo") or detalhes.get("frequenciaTipo")
        valor = detalhes.get("frequencia_valor") or detalhes.get("frequenciaValor")

        if not tipo:
            return 1

        tipo = str(tipo).upper().strip()
        if valor is None and tipo != "CONTINUA":
            return 1

        try:
            if tipo in ("DE", "INTERVALO_HORAS", "HORAS", "A_CADA_X_HORAS"):
                horas_validade = getattr(settings, "PRESCRICAO_VALIDADE_HORAS", None) or 24
                v_float = float(str(valor).replace(",", "."))
                if v_float <= 0:
                    return 1
                return math.ceil(horas_validade / v_float)

            if tipo in ("VEZES", "VEZES_DIA", "X_AO_DIA"):
                vezes = int(float(str(valor).replace(",", ".")))
                return max(1, vezes)

            if tipo in ("AS", "HORARIOS"):
                horarios = [h for h in str(valor).split(",") if h.strip()]
                return max(1, len(horarios))

            if tipo == "CONTINUA":
                return 1

            return 1
        except Exception:
            return 1

    @classmethod
    def _calcular_quantidade_estoque(cls, produto: Produto, detalhes: dict | None) -> dict:
        res = {
            "quantidade_dispensacao": Decimal("1.0"),
            "tipo_dosagem_id": None,
            "dose_solicitada": None,
        }
        if not detalhes:
            return res

        dose_quantidade = (
            detalhes.get("dose_quantidade")
            or detalhes.get("doseQuantidade")
            or detalhes.get("DoseQuantidade")
            or detalhes.get("quantidade")
            or detalhes.get("quantidade_exame")
        )
        tipo_dosagem_id = detalhes.get("tipo_dosagem_id")

        try:
            dose_unitaria = Decimal(str(dose_quantidade).replace(",", ".")) if dose_quantidade else Decimal("1.0")
            if dose_unitaria <= 0:
                dose_unitaria = Decimal("1.0")
        except Exception:
            dose_unitaria = Decimal("1.0")

        res["dose_solicitada"] = dose_unitaria

        multiplicador = cls._calcular_multiplicador_frequencia(detalhes)
        quantidade_total_ciclo = dose_unitaria * Decimal(str(multiplicador))

        if not tipo_dosagem_id:
            res["quantidade_dispensacao"] = quantidade_total_ciclo
            return res

        res["tipo_dosagem_id"] = int(tipo_dosagem_id)
        res["quantidade_dispensacao"] = ProdutoEstoqueHelper.calcular_quantidade_dispensacao(
            produto, quantidade_total_ciclo, int(tipo_dosagem_id)
        )
        return res

    @staticmethod
    def _obter_estoque_origem_produto(produto: Produto) -> int | None:
        if produto.estoque_padrao_id:
            return produto.estoque_padrao_id

        regras = ProdutoEstoqueHelper.regras_categoria_produto(produto)
        if regras.get("almoxarifado_padrao_id"):
            return regras["almoxarifado_padrao_id"]

        saldo = (
            SaldoEstoque.objects.filter(produto_id=produto.id, quantidade__gt=0)
            .order_by("-quantidade")
            .first()
        )
        if saldo:
            return saldo.estoque_id

        est_padrao = Estoque.objects.filter(ativo=True).first()
        return est_padrao.id if est_padrao else None

    @staticmethod
    def _obter_setor_por_internacao(internacao: Internacao) -> int | None:
        if internacao.enfermaria and internacao.enfermaria.setor_id:
            return internacao.enfermaria.setor_id
        nome_enf = internacao.enfermaria.nome if internacao.enfermaria else None
        if not nome_enf:
            return None
        setor = Setor.objects.filter(nome__iexact=nome_enf, ativo=True).first()
        return setor.id if setor else None

    @classmethod
    def _adicionar_item_estoque(
        cls,
        itens_por_estoque: dict[int, list[dict]],
        produto: Produto,
        quantidade: Decimal,
        tipo_dosagem_id: int | None = None,
        dose_solicitada: Decimal | None = None,
        *,
        tratamento_id: int | None = None,
        diluente_de_item_id: int | None = None,
        diluente_de_nome: str | None = None,
    ):
        estoque_origem_id = cls._obter_estoque_origem_produto(produto)
        if not estoque_origem_id:
            return
        itens_por_estoque.setdefault(estoque_origem_id, []).append(
            {
                "produto_id": produto.id,
                "quantidade_solicitada": quantidade,
                "tipo_dosagem_id": tipo_dosagem_id,
                "dose_solicitada": dose_solicitada,
                "tratamento_id": tratamento_id,
                "diluente_de_item_id": diluente_de_item_id,
                "diluente_de_nome": diluente_de_nome,
            }
        )

    @classmethod
    def criar_prescricao(cls, dados: dict, usuario: Usuario) -> Prescricao:
        if not usuario.profissional_id:
            raise ValidationError({"detail": "Apenas usuários vinculados a um profissional podem criar prescrições."})

        TratamentoAntimicrobianoService.suspender_vencidos(internacao_id=dados["internacao_id"])

        with transaction.atomic():
            internacao = Internacao.objects.select_for_update().filter(id=dados["internacao_id"]).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA:
                raise ValidationError({"detail": "Não é possível prescrever para uma internação encerrada."})

            tipo = dados.get("tipo") or PrescricaoTipo.ATUAL
            agora = timezone.now()
            vig_inicio, vig_fim = cls.calcular_vigencia(tipo, agora)

            prescricao_origem = None
            versao = 1
            if tipo != PrescricaoTipo.EXTRA:
                anteriores = list(
                    Prescricao.objects.select_for_update().filter(
                        internacao_id=internacao.id,
                        tipo=tipo,
                        status=PrescricaoStatus.ATIVA,
                    )
                )
                prescricao_origem = anteriores[0] if anteriores else None
                versao = (prescricao_origem.versao + 1) if prescricao_origem else 1
                for ant in anteriores:
                    ant.status = PrescricaoStatus.SUBSTITUIDA
                    ant.save(update_fields=["status", "atualizado_em"])

            prescricao = Prescricao.objects.create(
                internacao=internacao,
                profissional_id=usuario.profissional_id,
                tipo=tipo,
                status=PrescricaoStatus.ATIVA,
                vigencia_inicio=vig_inicio,
                vigencia_fim=vig_fim,
                assinada_em=agora,
                prescricao_origem=prescricao_origem,
                versao=versao,
                orientacoes_gerais=dados.get("orientacoes_gerais"),
            )

            medicamentos_por_estoque: dict[int, list[dict]] = {}
            materiais_por_estoque: dict[int, list[dict]] = {}
            itens_sangue_para_pedido: list[dict] = []

            for idx, item_data in enumerate(dados["itens"]):
                item_tipo = item_data["item_tipo"]
                detalhes = dict(item_data.get("detalhes_json") or {})
                produto_id = item_data.get("produto_id")
                produto = None
                tratamento_obj = None
                dia_tratamento = item_data.get("dia_tratamento")
                continuacao_atb = False

                if item_tipo == ItemTipoPrescricao.DIETA:
                    tipo_dieta_id = detalhes.get("tipo_dieta_id")
                    if not TipoDietaMedica.objects.filter(id=tipo_dieta_id, ativo=True).exists():
                        raise UnprocessableEntityError("Tipo de dieta médica inválido ou inativo.")

                if produto_id:
                    produto = (
                        Produto.objects.select_related(
                            "categoria",
                            "unidade",
                            "unidade_dispensacao_rel",
                            "medicamento__solvente_reconstituicao__produto",
                        )
                        .prefetch_related(
                            "medicamento__dosagens__tipo_dosagem",
                            "medicamento__solvente_reconstituicao__dosagens__tipo_dosagem",
                        )
                        .filter(id=produto_id, ativo=True)
                        .first()
                    )
                    if not produto:
                        raise NotFound(f"Produto ID {produto_id} não encontrado ou inativo.")
                    cat_flags = ProdutoEstoqueHelper.regras_categoria_produto(produto)
                    is_atb = cat_flags.get("is_antimicrobiano", False)
                    is_psico = cat_flags.get("is_psicotropico", False)
                    detalhes["is_antimicrobiano"] = is_atb
                    detalhes["is_psicotropico"] = is_psico

                    if is_psico and item_tipo == ItemTipoPrescricao.MEDICACAO:
                        if not detalhes.get("receituario_psicotropico_confirmado"):
                            raise UnprocessableEntityError(
                                f"O medicamento psicotrópico '{produto.nome}' exige confirmação de receituário especial."
                            )

                    # Antimicrobiano
                    if is_atb and item_tipo == ItemTipoPrescricao.MEDICACAO:
                        tratamento_id_req = item_data.get("tratamento_id")
                        if tratamento_id_req:
                            tratamento_obj = TratamentoAntimicrobiano.objects.select_for_update().filter(
                                id=tratamento_id_req,
                                internacao_id=internacao.id,
                                produto_id=produto.id,
                            ).first()
                            if not tratamento_obj:
                                raise NotFound("Tratamento antimicrobiano informado não encontrado para esta internação.")
                            if tratamento_obj.status != StatusTratamentoAntimicrobiano.ATIVO:
                                raise ConflictError("Tratamento antimicrobiano não está ativo.")
                            if TratamentoAntimicrobianoService.esta_vencido(
                                tratamento_obj, referencia=vig_inicio.date()
                            ):
                                agora = timezone.now()
                                tratamento_obj.status = StatusTratamentoAntimicrobiano.SUSPENSO
                                tratamento_obj.suspenso_em = agora
                                tratamento_obj.suspenso_por_usuario_id = None
                                tratamento_obj.motivo_suspensao = (
                                    f"Suspensão automática: prazo previsto de tratamento ({tratamento_obj.duracao_prevista_dias} dias) encerrado."
                                )
                                tratamento_obj.save(
                                    update_fields=[
                                        "status",
                                        "suspenso_em",
                                        "suspenso_por_usuario_id",
                                        "motivo_suspensao",
                                        "atualizado_em",
                                    ]
                                )
                                raise ConflictError(
                                    "Tratamento antimicrobiano encerrado automaticamente: prazo previsto concluído."
                                )
                            continuacao_atb = True
                            novo_dia = dia_tratamento or (tratamento_obj.dia_atual + 1)
                            dia_tratamento = novo_dia
                            tratamento_obj.dia_atual = novo_dia
                            tratamento_obj.save(update_fields=["dia_atual", "atualizado_em"])
                        else:
                            duracao = detalhes.get("duracao_tratamento_dias")
                            if not duracao and detalhes.get("total_dias") and str(detalhes["total_dias"]).isdigit():
                                duracao = int(detalhes["total_dias"])
                            duracao = int(duracao or 7)
                            dia_ini = 1
                            if detalhes.get("inicia_dia") and str(detalhes["inicia_dia"]).isdigit():
                                dia_ini = max(1, int(detalhes["inicia_dia"]))
                            tratamento_obj = TratamentoAntimicrobiano.objects.create(
                                internacao=internacao,
                                produto=produto,
                                prescricao_inicio=prescricao,
                                data_inicio=vig_inicio.date(),
                                duracao_prevista_dias=duracao,
                                dia_atual=dia_ini,
                                status=StatusTratamentoAntimicrobiano.ATIVO,
                            )
                            dia_tratamento = dia_ini

                    # Reconstituição automática se o medicamento exige
                    if item_tipo == ItemTipoPrescricao.MEDICACAO and hasattr(produto, "medicamento"):
                        med: Medicamento = produto.medicamento
                        if med.exige_reconstituicao and med.solvente_reconstituicao_id:
                            solv_med = med.solvente_reconstituicao
                            detalhes["reconstituicao"] = {
                                "solvente_id": solv_med.produto_id if solv_med else med.solvente_reconstituicao_id,
                                "solvente_medicamento_id": med.solvente_reconstituicao_id,
                                "solvente_nome": (solv_med.nome or solv_med.produto.nome) if solv_med else None,
                                "volume": str(med.volume_reconstituicao) if med.volume_reconstituicao is not None else None,
                                "concentracao_resultante": med.concentracao_resultante_reconstituicao,
                            }

                presc_item = PrescricaoItem.objects.create(
                    prescricao=prescricao,
                    item_tipo=item_tipo,
                    ordem=item_data.get("ordem", idx),
                    tratamento=tratamento_obj,
                    dia_tratamento=dia_tratamento,
                    continuacao_antimicrobiano=continuacao_atb,
                    produto_id=produto_id,
                    exame_id=item_data.get("exame_id"),
                    procedimento_id=item_data.get("procedimento_id"),
                    especialidade_id=item_data.get("especialidade_id"),
                    monitorizacao_id=item_data.get("monitorizacao_id"),
                    inalador_id=item_data.get("inalador_id"),
                    hemocomponente_id=item_data.get("hemocomponente_id"),
                    item_nome=item_data["item_nome"],
                    horario_inicio=item_data.get("horario_inicio"),
                    detalhes_json=detalhes,
                )

                # Coleta de itens de estoque para geração automática do PedidoEstoque (PRESC-... / PED-...)
                if item_tipo == ItemTipoPrescricao.HEMOTERAPIA and item_data.get("hemocomponente_id"):
                    try:
                        qtd_hemo = max(1, int(Decimal(str(detalhes.get("quantidade") or "1"))))
                    except Exception:
                        qtd_hemo = 1
                    tipo_sang = detalhes.get("tipo_sanguineo") or detalhes.get("tipoSanguineo") or TipoSanguineo.O_POS
                    if tipo_sang not in TipoSanguineo.values:
                        tipo_sang = TipoSanguineo.O_POS
                    itens_sangue_para_pedido.append(
                        {
                            "hemocomponente_id": item_data["hemocomponente_id"],
                            "quantidade_solicitada": qtd_hemo,
                            "tipo_sanguineo": tipo_sang,
                        }
                    )
                    continue

                if item_tipo == ItemTipoPrescricao.INALACAO:
                    drogas = detalhes.get("drogas_selecionadas_inalacao") or detalhes.get("drogasSelecionadasInalacao") or []
                    if isinstance(drogas, list) and drogas:
                        mult_inal = cls._calcular_multiplicador_frequencia(detalhes)
                        for droga in drogas:
                            if not isinstance(droga, dict):
                                continue
                            p_id = droga.get("produto_id") or droga.get("id")
                            if not p_id:
                                continue
                            droga_prod = (
                                Produto.objects.select_related("categoria", "unidade", "unidade_dispensacao_rel", "medicamento")
                                .prefetch_related("medicamento__dosagens__tipo_dosagem")
                                .filter(id=int(p_id), ativo=True)
                                .first()
                            )
                            if not droga_prod:
                                continue
                            dose_val = (
                                droga.get("dosagem")
                                or droga.get("dose_quantidade")
                                or droga.get("doseQuantidade")
                                or droga.get("quantidade")
                                or "1"
                            )
                            try:
                                dose_unit = Decimal(str(dose_val).replace(",", "."))
                            except Exception:
                                dose_unit = Decimal("1.0")
                            td_id = droga.get("tipo_dosagem_id")
                            qtd_ciclo = dose_unit * Decimal(str(mult_inal))
                            if td_id:
                                qtd_disp = ProdutoEstoqueHelper.calcular_quantidade_dispensacao(
                                    droga_prod, qtd_ciclo, int(td_id)
                                )
                            else:
                                qtd_disp = qtd_ciclo
                            cls._adicionar_item_estoque(
                                medicamentos_por_estoque,
                                droga_prod,
                                qtd_disp,
                                int(td_id) if td_id else None,
                                dose_unit,
                            )
                    continue

                if produto is not None:
                    calc = cls._calcular_quantidade_estoque(produto, detalhes)
                    dispensar = item_tipo in (ItemTipoPrescricao.MEDICACAO, ItemTipoPrescricao.SORO)
                    destino = medicamentos_por_estoque if dispensar else materiais_por_estoque

                    med_obj = getattr(produto, "medicamento", None) if item_tipo == ItemTipoPrescricao.MEDICACAO else None
                    exige_reconst = med_obj is not None and med_obj.exige_reconstituicao and med_obj.solvente_reconstituicao_id is not None
                    qtd_principal = calc["quantidade_dispensacao"]
                    if exige_reconst and qtd_principal > 0:
                        qtd_principal = Decimal(math.ceil(qtd_principal))

                    cls._adicionar_item_estoque(
                        destino,
                        produto,
                        qtd_principal,
                        calc["tipo_dosagem_id"],
                        calc["dose_solicitada"],
                        tratamento_id=tratamento_obj.id if tratamento_obj else None,
                    )

                    # Solvente de reconstituição automático
                    if exige_reconst and med_obj and med_obj.solvente_reconstituicao and med_obj.volume_reconstituicao:
                        solv = med_obj.solvente_reconstituicao
                        vol_total = med_obj.volume_reconstituicao * qtd_principal
                        dosagens_ml = [
                            d for d in solv.dosagens.all()
                            if d.tipo_dosagem and d.tipo_dosagem.ativo
                            and d.tipo_dosagem.nome.strip().casefold() == "ml"
                            and d.fator_conversao > 0
                        ]
                        if len(dosagens_ml) == 1:
                            qtd_solv = Decimal(math.ceil(vol_total / dosagens_ml[0].fator_conversao))
                            td_solv_id = dosagens_ml[0].tipo_dosagem_id
                        else:
                            qtd_solv = Decimal(math.ceil(vol_total))
                            td_solv_id = None
                        cls._adicionar_item_estoque(
                            destino,
                            solv.produto,
                            qtd_solv,
                            td_solv_id,
                            vol_total,
                            diluente_de_item_id=presc_item.id,
                            diluente_de_nome=presc_item.item_nome or produto.nome,
                        )

                    # Diluente configurado na medicação
                    diluicao_cfg = detalhes.get("diluicao_configurada")
                    if item_tipo == ItemTipoPrescricao.MEDICACAO and isinstance(diluicao_cfg, dict) and diluicao_cfg.get("produto_id"):
                        dil_prod = (
                            Produto.objects.select_related("categoria", "unidade", "unidade_dispensacao_rel", "medicamento")
                            .prefetch_related("medicamento__dosagens__tipo_dosagem")
                            .filter(id=int(diluicao_cfg["produto_id"]), ativo=True)
                            .first()
                        )
                        if dil_prod:
                            vol_dil = Decimal(str(diluicao_cfg.get("volume") or "1").replace(",", "."))
                            mult_dil = cls._calcular_multiplicador_frequencia(detalhes)
                            td_dil = diluicao_cfg.get("tipo_dosagem_id")
                            qtd_dil_ciclo = vol_dil * Decimal(str(mult_dil))
                            qtd_dil = (
                                ProdutoEstoqueHelper.calcular_quantidade_dispensacao(dil_prod, qtd_dil_ciclo, int(td_dil))
                                if td_dil
                                else qtd_dil_ciclo
                            )
                            cls._adicionar_item_estoque(
                                medicamentos_por_estoque,
                                dil_prod,
                                qtd_dil,
                                int(td_dil) if td_dil else None,
                                vol_dil,
                                diluente_de_item_id=presc_item.id,
                                diluente_de_nome=presc_item.item_nome or produto.nome,
                            )

                    # Componentes da solução no Soro
                    if item_tipo == ItemTipoPrescricao.SORO:
                        for comp in detalhes.get("componentes_solucao") or []:
                            if isinstance(comp, dict) and comp.get("produto_id"):
                                comp_prod = (
                                    Produto.objects.select_related("categoria", "unidade", "unidade_dispensacao_rel", "medicamento")
                                    .prefetch_related("medicamento__dosagens__tipo_dosagem")
                                    .filter(id=int(comp["produto_id"]), ativo=True)
                                    .first()
                                )
                                if comp_prod:
                                    comp_calc = cls._calcular_quantidade_estoque(
                                        comp_prod,
                                        {
                                            "dose_quantidade": comp.get("dose_quantidade"),
                                            "tipo_dosagem_id": comp.get("tipo_dosagem_id"),
                                            "frequencia_tipo": detalhes.get("frequencia_tipo") or detalhes.get("frequenciaTipo"),
                                            "frequencia_valor": detalhes.get("frequencia_valor") or detalhes.get("frequenciaValor"),
                                        },
                                    )
                                    cls._adicionar_item_estoque(
                                        medicamentos_por_estoque,
                                        comp_prod,
                                        comp_calc["quantidade_dispensacao"],
                                        comp_calc["tipo_dosagem_id"],
                                        comp_calc["dose_solicitada"],
                                    )

            # Gera PedidoEstoque agrupado por estoque de origem (PRESC-... para medicamentos/soros/inalação, PED-... para materiais)
            setor_id = cls._obter_setor_por_internacao(internacao)
            for dispensacao_flag, itens_por_estoque in (
                (True, medicamentos_por_estoque),
                (False, materiais_por_estoque),
            ):
                for estoque_origem_id, itens_estoque in itens_por_estoque.items():
                    PedidoEstoqueService.criar_pedido(
                        data={
                            "estoque_origem_id": estoque_origem_id,
                            "setor_id": setor_id,
                            "internacao_id": internacao.id,
                            "prescricao_id": prescricao.id,
                            "observacao": f"Gerado automaticamente pela Prescrição #{prescricao.id} da Internação #{internacao.id}",
                            "itens": itens_estoque,
                        },
                        usuario_id=usuario.id,
                        dispensacao=dispensacao_flag,
                    )

            # Gera PedidoBolsaSangue para itens de hemoterapia
            if itens_sangue_para_pedido:
                tipo_sang_pac = itens_sangue_para_pedido[0]["tipo_sanguineo"]
                codigo_ped = f"SANG-{timezone.now().strftime('%Y%m%d')}-{random.randint(1000, 9999)}"
                pedido_sangue = PedidoBolsaSangue.objects.create(
                    codigo_pedido=codigo_ped,
                    internacao=internacao,
                    prescricao=prescricao,
                    usuario=usuario,
                    tipo_sanguineo_paciente=tipo_sang_pac,
                    status=StatusPedidoBolsa.PENDENTE,
                    observacao=f"Gerado automaticamente pela Prescrição #{prescricao.id}",
                )
                for h_it in itens_sangue_para_pedido:
                    PedidoBolsaSangueItem.objects.create(
                        pedido=pedido_sangue,
                        hemocomponente_id=h_it["hemocomponente_id"],
                        quantidade_solicitada=h_it["quantidade_solicitada"],
                        quantidade_atendida=0,
                        status=StatusPedidoBolsa.PENDENTE,
                    )

            return prescricao

    @classmethod
    def cancelar_prescricao(cls, prescricao_id: int, motivo: str, usuario: Usuario) -> Prescricao:
        with transaction.atomic():
            prescricao = Prescricao.objects.select_for_update().filter(id=prescricao_id).first()
            if not prescricao:
                raise NotFound("Prescrição não encontrada.")
            if prescricao.status == PrescricaoStatus.CANCELADA:
                raise ValidationError({"detail": "Prescrição já está cancelada."})

            prescricao.status = PrescricaoStatus.CANCELADA
            prescricao.cancelada_em = timezone.now()
            prescricao.motivo_cancelamento = motivo
            prescricao.save(update_fields=["status", "cancelada_em", "motivo_cancelamento", "atualizado_em"])

            PedidoEstoque.objects.filter(
                prescricao_id=prescricao.id,
                status=StatusPedido.PENDENTE,
            ).update(status=StatusPedido.CANCELADO, atualizado_em=timezone.now())

            PedidoBolsaSangue.objects.filter(
                prescricao_id=prescricao.id,
                status=StatusPedidoBolsa.PENDENTE,
            ).update(status=StatusPedidoBolsa.CANCELADO)

            return prescricao
