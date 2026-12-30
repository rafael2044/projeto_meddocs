import math
import random
import re
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, PermissionDenied, ValidationError

from apps.accounts.models import Especialidade, Profissional, Setor, Usuario
from apps.assistencial.models import Atendimento, CID, Exame, Paciente, PacienteAlergia, Procedimento
from apps.estoque.models import (
    CategoriaProduto,
    Estoque,
    Medicamento,
    MedicamentoPrincipioAtivo,
    PedidoEstoque,
    Produto,
    SaldoEstoque,
    StatusPedido,
    TipoDosagem,
)
from apps.estoque.services import PedidoEstoqueService, ProdutoEstoqueHelper
from apps.internacao.vigencia_prescricao import TIPOS_PRINCIPAIS
from apps.internacao.terapia_inalatoria import componentes_inalacao, validar_terapia
from apps.internacao.models import (
    AcompanhanteInternacao,
    BolsaSangue,
    CondicaoAlta,
    CondicaoAltaOpcao,
    Hemocomponente,
    Inalador,
    InterConsulta,
    Internacao,
    RegistroAlta,
    ItemTipoPrescricao,
    LaudoAih,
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
    PrioridadeInterConsulta,
    StatusBolsa,
    StatusDispensacaoPrescricao,
    StatusInterConsulta,
    StatusInternacao,
    StatusLaudoAih,
    StatusLeitoPadrao,
    StatusPedidoBolsa,
    StatusTratamentoAntimicrobiano,
    TipoDietaMedica,
    TipoMovimentacaoBolsa,
    TipoSanguineo,
    TransferenciaLeito,
    TratamentoAntimicrobiano,
    VisitanteInternacao,
    ensure_default_condicoes_alta,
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

            setor = Setor.objects.filter(id=dados["setor_id"], ativo=True, possui_leitos=True).first()
            if not setor:
                raise NotFound("Setor de internação não encontrado, inativo ou sem permissão para leitos.")

            leito = Leito.objects.select_for_update().select_related("status").filter(id=dados["leito_id"]).first()
            if not leito:
                raise NotFound("Leito não encontrado.")
            if leito.setor_id != setor.id:
                raise ValidationError({"detail": "O leito selecionado não pertence ao setor informado."})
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

            laudo_aih = None
            laudo_aih_id = dados.get("laudo_aih_id")
            if laudo_aih_id:
                laudo_aih = LaudoAih.objects.select_for_update().filter(id=laudo_aih_id).first()
                if not laudo_aih:
                    raise NotFound("Solicitação / Laudo AIH não encontrado.")
                if laudo_aih.paciente_id != paciente.id:
                    raise ValidationError({"detail": "O Laudo AIH informado pertence a outro paciente."})
                if laudo_aih.status != StatusLaudoAih.SOLICITADA:
                    raise ConflictError("Esta solicitação de internação já foi concluída ou cancelada.")
                if Internacao.objects.filter(laudo_aih_id=laudo_aih.id).exists():
                    raise ConflictError("Este Laudo AIH já está vinculado a uma internação.")

            atendimento_id = dados.get("atendimento_id") or (laudo_aih.atendimento_id if laudo_aih else None)

            internacao = Internacao.objects.create(
                num_ficha=cls._gerar_num_ficha(),
                paciente_id=paciente.id,
                setor_id=setor.id,
                leito_id=leito.id,
                atendimento_id=atendimento_id,
                profissional_id=dados.get("profissional_id") or medico.id,
                data_internacao=dados.get("data_internacao") or timezone.now(),
                laudo_aih=laudo_aih,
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

            if laudo_aih:
                laudo_aih.status = StatusLaudoAih.INTERNADA
                laudo_aih.save(update_fields=["status", "atualizado_em"])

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
            setor_origem_id = dados.get("setor_origem_id") or internacao.setor_id
            leito_destino_id = dados["leito_destino_id"]
            setor_destino_id = dados["setor_destino_id"]

            if leito_origem_id == leito_destino_id:
                raise ValidationError({"detail": "O leito de destino deve ser diferente do leito de origem."})

            leito_origem = Leito.objects.select_for_update().filter(id=leito_origem_id).first()
            leito_destino = Leito.objects.select_for_update().select_related("status").filter(id=leito_destino_id).first()
            if not leito_destino:
                raise NotFound("Leito de destino não encontrado.")
            if leito_destino.setor_id != setor_destino_id:
                raise ValidationError({"detail": "O leito de destino não pertence ao setor de destino."})
            if not leito_destino.disponivel:
                raise ValidationError({"detail": "O leito de destino não está disponível."})

            if leito_origem:
                leito_origem.status_id = int(StatusLeitoPadrao.LIVRE)
                leito_origem.save(update_fields=["status_id", "atualizado_em"])

            leito_destino.status_id = int(StatusLeitoPadrao.OCUPADO)
            leito_destino.save(update_fields=["status_id", "atualizado_em"])

            internacao.setor_id = setor_destino_id
            internacao.leito_id = leito_destino_id
            internacao.save(update_fields=["setor_id", "leito_id", "atualizado_em"])

            transferencia = TransferenciaLeito.objects.create(
                internacao=internacao,
                setor_origem_id=setor_origem_id,
                leito_origem_id=leito_origem_id,
                setor_destino_id=setor_destino_id,
                leito_destino_id=leito_destino_id,
                motivo=dados.get("motivo"),
            )
            return transferencia

    @classmethod
    def realizar_alta(cls, internacao_id: int, dados: dict, usuario: Usuario) -> Internacao:
        """Registra a Alta Médica mantendo o paciente internado até a confirmação da Alta Hospitalar."""
        ensure_default_leito_catalogs()
        ensure_default_condicoes_alta()
        with transaction.atomic():
            internacao = Internacao.objects.select_for_update().filter(id=internacao_id).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA:
                raise ValidationError({"detail": "Internação já encerrada."})
            if internacao.data_alta_medica is not None:
                raise ConflictError("A alta médica desta internação já foi registrada.")

            condicao_opcao = None
            condicao_opcao_id = dados.get("condicao_alta_opcao_id")
            if condicao_opcao_id:
                condicao_opcao = CondicaoAltaOpcao.objects.filter(id=condicao_opcao_id, ativo=True).first()
                if not condicao_opcao:
                    raise UnprocessableEntityError("Condição de alta inválida ou inativa.")
            elif dados.get("condicao_alta"):
                raw_cond = str(dados["condicao_alta"]).strip()
                condicao_opcao = (
                    CondicaoAltaOpcao.objects.filter(ativo=True, codigo__iexact=raw_cond).first()
                    or CondicaoAltaOpcao.objects.filter(ativo=True, nome__iexact=raw_cond).first()
                )

            cid_alta_id = dados.get("cid_alta_id")
            if cid_alta_id:
                if not CID.objects.filter(id=cid_alta_id).exists():
                    raise UnprocessableEntityError("CID de alta inválido ou não encontrado.")

            internacao.condicao_alta_opcao = condicao_opcao
            if condicao_opcao:
                internacao.condicao_alta = condicao_opcao.nome
            elif dados.get("condicao_alta"):
                internacao.condicao_alta = str(dados["condicao_alta"]).strip()

            internacao.cid_alta_id = cid_alta_id
            internacao.data_alta_medica = dados.get("data_alta_medica") or timezone.now()
            if "diagnostico_alta" in dados:
                internacao.diagnostico_alta = dados["diagnostico_alta"]
            if "resumo_alta" in dados:
                internacao.resumo_alta = dados["resumo_alta"]
            if "orientacoes_alta" in dados:
                internacao.orientacoes_alta = dados["orientacoes_alta"]
            internacao.save()
            cls.registrar_alta(internacao, RegistroAlta.Tipo.MEDICA, usuario)
            return internacao

    @classmethod
    def realizar_alta_hospitalar(cls, internacao_id: int, dados: dict, usuario: Usuario) -> Internacao:
        """Confirma a saída hospitalar, encerra a internação e libera o leito."""
        ensure_default_leito_catalogs()
        with transaction.atomic():
            internacao = (
                Internacao.objects.select_for_update(of=("self",))
                .select_related("condicao_alta_opcao")
                .filter(id=internacao_id)
                .first()
            )
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA:
                raise ValidationError({"detail": "Internação já encerrada."})
            if not internacao.data_alta_medica:
                raise ValidationError(
                    {"detail": "É necessário registrar a Alta Médica antes de confirmar a Alta Hospitalar."}
                )

            data_saida = dados.get("data_alta")
            if not data_saida:
                raise ValidationError({"detail": "Informe a data e hora da saída hospitalar."})

            if internacao.data_internacao and data_saida < internacao.data_internacao:
                raise ValidationError(
                    {"detail": "A data e hora da saída hospitalar não pode ser anterior à data da internação."}
                )

            gera_obito = bool(
                (internacao.condicao_alta_opcao and internacao.condicao_alta_opcao.gera_obito)
                or (internacao.condicao_alta and internacao.condicao_alta.upper() in ("OBITO", "ÓBITO"))
            )
            internacao.status = StatusInternacao.OBITO if gera_obito else StatusInternacao.ALTA
            internacao.data_alta = data_saida
            internacao.save(update_fields=["status", "data_alta", "atualizado_em"])
            cls.registrar_alta(internacao, RegistroAlta.Tipo.HOSPITALAR, usuario)

            leito = Leito.objects.select_for_update().filter(id=internacao.leito_id).first()
            if leito:
                leito.status_id = int(StatusLeitoPadrao.LIVRE)
                leito.save(update_fields=["status_id", "atualizado_em"])

            internacao.acompanhantes.filter(ativo=True).update(ativo=False, data_saida=data_saida)
            internacao.visitantes.filter(ativo=True).update(ativo=False, data_saida=data_saida)

            return internacao

    @classmethod
    def cancelar_alta_hospitalar(
        cls,
        internacao_id: int,
        motivo: str,
        usuario: Usuario | None = None,
    ) -> Internacao:
        """Cancela a alta hospitalar reativando o mesmo registro de internação no setor/leito original."""
        ensure_default_leito_catalogs()
        motivo_limpo = (motivo or "").strip()
        if not motivo_limpo:
            raise ValidationError({"detail": "Informe o motivo do cancelamento da alta hospitalar."})

        with transaction.atomic():
            internacao = (
                Internacao.objects.select_for_update(of=("self",))
                .select_related("setor", "leito")
                .filter(id=internacao_id)
                .first()
            )
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status == StatusInternacao.ATIVA:
                raise ValidationError({"detail": "Esta internação já está ativa (não possui alta hospitalar concluída)."})

            if Internacao.objects.filter(
                paciente_id=internacao.paciente_id,
                status=StatusInternacao.ATIVA,
            ).exclude(id=internacao.id).exists():
                raise ConflictError(
                    "Não é possível cancelar a alta hospitalar porque o paciente já possui outra internação ativa."
                )

            leito = (
                Leito.objects.select_for_update()
                .select_related("status", "setor")
                .filter(id=internacao.leito_id)
                .first()
            )
            if not leito:
                raise NotFound("O leito original desta internação não foi encontrado.")

            if not leito.disponivel:
                status_desc = leito.status.descricao if leito.status_id and leito.status else "indisponível"
                setor_nome = leito.setor.nome if leito.setor_id and leito.setor else (
                    internacao.setor.nome if internacao.setor_id and internacao.setor else "setor original"
                )
                raise ConflictError(
                    f"Não é possível cancelar a alta hospitalar: o Leito {leito.numero} ({setor_nome}) "
                    f"está atualmente {status_desc.lower()}."
                )

            if not internacao.data_alta:
                raise ConflictError("Esta internação não possui alta hospitalar registrada.")
            registro = internacao.registros_altas.filter(tipo=RegistroAlta.Tipo.HOSPITALAR, cancelado_em__isnull=True).first()
            if not registro:
                # Compatibilidade com internações anteriores à implantação do histórico.
                registro = cls.registrar_alta(internacao, RegistroAlta.Tipo.HOSPITALAR, None)
            cargo = getattr(usuario, "_cargo_ativo", None) if usuario else None
            if usuario and not hasattr(usuario, "_cargo_ativo"):
                cargo = usuario.role
            instante_cancelamento = timezone.now()
            registro.cancelado_em = instante_cancelamento
            registro.cancelado_por = usuario
            registro.cancelado_por_nome = usuario.nome if usuario else ""
            registro.cancelamento_cargo_id = cargo.pk if cargo else None
            registro.cancelamento_cargo_nome = cargo.nome if cargo else ""
            registro.motivo_cancelamento = motivo_limpo
            registro.save(update_fields=["cancelado_em", "cancelado_por", "cancelado_por_nome", "cancelamento_cargo_id", "cancelamento_cargo_nome", "motivo_cancelamento"])

            data_alta_anterior = internacao.data_alta
            leito.status_id = int(StatusLeitoPadrao.OCUPADO)
            leito.save(update_fields=["status_id", "atualizado_em"])

            internacao.status = StatusInternacao.ATIVA
            if not internacao.data_alta_medica and data_alta_anterior:
                internacao.data_alta_medica = data_alta_anterior
            internacao.data_alta = None
            internacao.motivo_cancelamento_alta = motivo_limpo
            internacao.alta_cancelada_em = instante_cancelamento
            internacao.alta_cancelada_por = usuario
            internacao.save(
                update_fields=[
                    "status",
                    "data_alta_medica",
                    "data_alta",
                    "motivo_cancelamento_alta",
                    "alta_cancelada_em",
                    "alta_cancelada_por",
                    "atualizado_em",
                ]
            )

            return internacao

    @classmethod
    def cancelar_alta_medica(cls, internacao_id: int, motivo: str, usuario: Usuario) -> Internacao:
        motivo = (motivo or "").strip()
        if not motivo:
            raise ValidationError({"motivo": "Informe o motivo do cancelamento da alta médica."})
        with transaction.atomic():
            internacao = Internacao.objects.select_for_update().filter(pk=internacao_id).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            if internacao.status != StatusInternacao.ATIVA or internacao.data_alta or internacao.registros_altas.filter(tipo=RegistroAlta.Tipo.HOSPITALAR, cancelado_em__isnull=True).exists():
                raise ConflictError("Cancele a alta hospitalar antes de cancelar a alta médica. A internação precisa estar ativa.")
            if not internacao.data_alta_medica:
                raise ConflictError("Esta internação não possui alta médica vigente.")
            registro = internacao.registros_altas.filter(tipo=RegistroAlta.Tipo.MEDICA, cancelado_em__isnull=True).first()
            if not registro:
                registro = cls.registrar_alta(internacao, RegistroAlta.Tipo.MEDICA, None)
            cargo = getattr(usuario, "_cargo_ativo", usuario.role)
            registro.cancelado_em = timezone.now()
            registro.cancelado_por = usuario
            registro.cancelado_por_nome = usuario.nome
            registro.cancelamento_cargo_id = cargo.pk if cargo else None
            registro.cancelamento_cargo_nome = cargo.nome if cargo else ""
            registro.motivo_cancelamento = motivo
            registro.save(update_fields=["cancelado_em", "cancelado_por", "cancelado_por_nome", "cancelamento_cargo_id", "cancelamento_cargo_nome", "motivo_cancelamento"])
            # O conteúdo original permanece no snapshot; a internação representa apenas a alta vigente.
            internacao.data_alta_medica = None
            internacao.cid_alta = None
            internacao.diagnostico_alta = None
            internacao.resumo_alta = None
            internacao.orientacoes_alta = None
            internacao.condicao_alta_opcao = None
            internacao.condicao_alta = None
            internacao.save(update_fields=["data_alta_medica", "cid_alta", "diagnostico_alta", "resumo_alta", "orientacoes_alta", "condicao_alta_opcao", "condicao_alta", "atualizado_em"])
            return internacao

    @staticmethod
    def registrar_alta(internacao, tipo, usuario):
        cargo = getattr(usuario, "_cargo_ativo", None) if usuario else None
        if usuario and not hasattr(usuario, "_cargo_ativo"):
            cargo = usuario.role
        if internacao.registros_altas.filter(tipo=tipo, cancelado_em__isnull=True).exists():
            raise ConflictError("Já existe uma alta vigente deste tipo para a internação.")
        medica = tipo == RegistroAlta.Tipo.MEDICA
        return RegistroAlta.objects.create(
            internacao=internacao, tipo=tipo,
            data_efetiva=internacao.data_alta_medica if medica else internacao.data_alta,
            registrado_em=timezone.now() if usuario else None,
            registrado_por=usuario, responsavel_nome=usuario.nome if usuario else "",
            cargo_id=cargo.pk if cargo else None, cargo_nome=cargo.nome if cargo else "",
            legado=usuario is None,
            cid_codigo=internacao.cid_alta.codigo if medica and internacao.cid_alta_id else "",
            diagnostico=(internacao.diagnostico_alta or "") if medica else "",
            resumo=(internacao.resumo_alta or "") if medica else "",
            orientacoes=(internacao.orientacoes_alta or "") if medica else "",
            condicao=internacao.condicao_alta or "",
        )


class LaudoAihService:
    @classmethod
    def criar_laudo(cls, dados: dict, user: Usuario | None = None) -> LaudoAih:
        with transaction.atomic():
            atendimento = None
            internacao = None

            atendimento_id = dados.get("atendimento_id")
            internacao_id = dados.get("internacao_id")

            if atendimento_id and internacao_id:
                raise ValidationError({"detail": "Informe atendimento_id ou internacao_id, não ambos."})

            if atendimento_id:
                atendimento = Atendimento.objects.select_related("paciente", "profissional", "especialidade", "cid").filter(id=atendimento_id).first()
                if not atendimento:
                    raise NotFound("Atendimento não encontrado.")

            if internacao_id:
                internacao = (
                    Internacao.objects.select_for_update()
                    .select_related("paciente", "medico", "profissional", "especialidade", "cid_principal", "procedimento", "carater", "clinica", "setor")
                    .filter(id=internacao_id)
                    .first()
                )
                if not internacao:
                    raise NotFound("Internação não encontrada.")
                if internacao.laudo_aih_id:
                    raise ConflictError("Esta internação já possui um Laudo AIH vinculado.")

            paciente_id = dados.get("paciente_id")
            if atendimento:
                paciente_id = atendimento.paciente_id
            elif internacao:
                paciente_id = internacao.paciente_id

            if not paciente_id:
                raise ValidationError({"detail": "paciente_id é obrigatório."})

            paciente = Paciente.objects.filter(id=paciente_id).first()
            if not paciente:
                raise NotFound("Paciente não encontrado.")

            medico_id = dados.get("medico_solicitante_id")
            if not medico_id and user and getattr(user, "profissional_id", None):
                medico_id = user.profissional_id
            if not medico_id and atendimento:
                medico_id = atendimento.profissional_id
            if not medico_id and internacao:
                medico_id = internacao.medico_id or internacao.profissional_id
            if not medico_id:
                raise ValidationError({"detail": "Médico solicitante é obrigatório."})

            medico = Profissional.objects.filter(id=medico_id).first()
            if not medico:
                raise UnprocessableEntityError("Médico solicitante inválido ou inativo.")

            especialidade_id = dados.get("especialidade_id")
            if especialidade_id is None and atendimento:
                especialidade_id = atendimento.especialidade_id
            elif especialidade_id is None and internacao:
                especialidade_id = internacao.especialidade_id
            if especialidade_id and not Especialidade.objects.filter(id=especialidade_id).exists():
                raise UnprocessableEntityError("Especialidade inválida.")

            cid_principal_id = dados.get("cid_principal_id")
            if cid_principal_id is None and atendimento:
                cid_principal_id = atendimento.cid_id
            elif cid_principal_id is None and internacao:
                cid_principal_id = internacao.cid_principal_id
            if cid_principal_id and not CID.objects.filter(id=cid_principal_id).exists():
                raise UnprocessableEntityError("CID principal inválido.")

            cid_secundario_id = dados.get("cid_secundario_id")
            if cid_secundario_id and not CID.objects.filter(id=cid_secundario_id).exists():
                raise UnprocessableEntityError("CID secundário inválido.")

            cid_causas_associadas_id = dados.get("cid_causas_associadas_id")
            if cid_causas_associadas_id and not CID.objects.filter(id=cid_causas_associadas_id).exists():
                raise UnprocessableEntityError("CID de causas associadas inválido.")

            mesmo_estabelecimento_executante = bool(dados.get("mesmo_estabelecimento_executante", True))

            procedimento_id = dados.get("procedimento_id")
            if procedimento_id is None and internacao:
                procedimento_id = internacao.procedimento_id
            if procedimento_id and not Procedimento.objects.filter(id=procedimento_id).exists():
                raise UnprocessableEntityError("Procedimento inválido.")

            carater_id = dados.get("carater_id")
            if carater_id is None and internacao:
                carater_id = internacao.carater_id
            if carater_id:
                InternacaoService.validar_opcao_internacao(carater_id, "carater")

            clinica_id = dados.get("clinica_id")
            if clinica_id is None and internacao:
                clinica_id = internacao.clinica_id
            if clinica_id:
                InternacaoService.validar_opcao_internacao(clinica_id, "clinica")

            setor_sugerido_id = dados.get("setor_sugerido_id")
            if setor_sugerido_id is None and internacao:
                setor_sugerido_id = internacao.setor_id
            if setor_sugerido_id and not Setor.objects.filter(id=setor_sugerido_id, ativo=True, possui_leitos=True).exists():
                raise UnprocessableEntityError("Setor sugerido inválido, inativo ou sem permissão para leitos.")

            # Se já existe laudo para este atendimento, atualiza se ainda não internado
            if atendimento:
                existente = LaudoAih.objects.select_for_update().filter(atendimento_id=atendimento.id).first()
                if existente:
                    if existente.status == StatusLaudoAih.INTERNADA:
                        raise ConflictError("Este atendimento já possui um Laudo AIH vinculado a uma internação.")
                    existente.medico_solicitante_id = medico.id
                    existente.especialidade_id = especialidade_id
                    existente.cid_principal_id = cid_principal_id
                    existente.cid_secundario_id = cid_secundario_id
                    existente.cid_causas_associadas_id = cid_causas_associadas_id
                    existente.procedimento_id = procedimento_id
                    existente.carater_id = carater_id
                    existente.clinica_id = clinica_id
                    existente.setor_sugerido_id = setor_sugerido_id
                    existente.sinais_sintomas = dados["sinais_sintomas"]
                    existente.condicoes_justificam = dados["condicoes_justificam"]
                    existente.resultados_provas = dados.get("resultados_provas")
                    existente.mesmo_estabelecimento_executante = mesmo_estabelecimento_executante
                    existente.status = StatusLaudoAih.SOLICITADA
                    existente.motivo_cancelamento = None
                    existente.save()
                    return existente

            status_inicial = StatusLaudoAih.INTERNADA if internacao else StatusLaudoAih.SOLICITADA

            laudo = LaudoAih.objects.create(
                paciente_id=paciente.id,
                atendimento_id=atendimento.id if atendimento else None,
                medico_solicitante_id=medico.id,
                especialidade_id=especialidade_id,
                cid_principal_id=cid_principal_id,
                cid_secundario_id=cid_secundario_id,
                cid_causas_associadas_id=cid_causas_associadas_id,
                procedimento_id=procedimento_id,
                carater_id=carater_id,
                clinica_id=clinica_id,
                setor_sugerido_id=setor_sugerido_id,
                sinais_sintomas=dados["sinais_sintomas"],
                condicoes_justificam=dados["condicoes_justificam"],
                resultados_provas=dados.get("resultados_provas"),
                mesmo_estabelecimento_executante=mesmo_estabelecimento_executante,
                status=status_inicial,
            )

            if internacao:
                internacao.laudo_aih = laudo
                update_fields = ["laudo_aih", "atualizado_em"]
                if not internacao.cid_principal_id and cid_principal_id:
                    internacao.cid_principal_id = cid_principal_id
                    update_fields.append("cid_principal_id")
                if not internacao.procedimento_id and procedimento_id:
                    internacao.procedimento_id = procedimento_id
                    update_fields.append("procedimento_id")
                internacao.save(update_fields=update_fields)

            return laudo

    @classmethod
    def cancelar_solicitacao(cls, laudo_id: int, motivo: str) -> LaudoAih:
        with transaction.atomic():
            laudo = LaudoAih.objects.select_for_update().filter(id=laudo_id).first()
            if not laudo:
                raise NotFound("Solicitação / Laudo AIH não encontrado.")
            if laudo.status != StatusLaudoAih.SOLICITADA:
                raise ConflictError("Apenas solicitações pendentes podem ser canceladas.")
            laudo.status = StatusLaudoAih.CANCELADA
            laudo.motivo_cancelamento = motivo.strip()
            laudo.save(update_fields=["status", "motivo_cancelamento", "atualizado_em"])
            return laudo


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
        if timezone.is_naive(agora):
            agora = timezone.make_aware(agora)
        local = timezone.localtime(agora)
        corte_hoje = timezone.make_aware(datetime.combine(local.date(), cls.HORA_CORTE))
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
        return internacao.setor_id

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
    def criar_prescricao_ambulatorial(
        cls,
        atendimento,
        itens_atendimento: list,
        usuario: Usuario,
    ) -> Prescricao:
        from apps.assistencial.models import AtendimentoProduto

        if not itens_atendimento:
            raise ValidationError({"detail": "Nenhum medicamento pendente para prescrever."})

        profissional_id = atendimento.profissional_id or getattr(usuario, "profissional_id", None)
        if not profissional_id:
            raise ValidationError(
                {"detail": "É necessário um profissional vinculado ao atendimento para gerar a prescrição."}
            )

        with transaction.atomic():
            alergias_ativas_paciente = list(
                PacienteAlergia.objects.select_related("principio_ativo").filter(
                    paciente_id=atendimento.paciente_id,
                    ativo=True,
                    principio_ativo_id__isnull=False,
                )
            )
            alergias_por_pa = {a.principio_ativo_id: a for a in alergias_ativas_paciente}

            agora = timezone.now()
            versao = Prescricao.objects.filter(atendimento_id=atendimento.id).count() + 1

            prescricao = Prescricao.objects.create(
                internacao=None,
                atendimento=atendimento,
                profissional_id=profissional_id,
                tipo=PrescricaoTipo.AMBULATORIAL,
                status=PrescricaoStatus.ATIVA,
                vigencia_inicio=agora,
                vigencia_fim=agora + timedelta(hours=24),
                assinada_em=agora,
                versao=versao,
                orientacoes_gerais=atendimento.conduta or None,
                dispensacao_status=StatusDispensacaoPrescricao.PENDENTE,
            )

            for idx, vinc in enumerate(itens_atendimento):
                produto = (
                    Produto.objects.select_related(
                        "categoria",
                        "unidade",
                        "medicamento__solvente_reconstituicao__produto",
                    )
                    .prefetch_related(
                        "medicamento__dosagens__tipo_dosagem",
                        "medicamento__solvente_reconstituicao__dosagens__tipo_dosagem",
                    )
                    .filter(id=vinc.produto_id, ativo=True)
                    .first()
                )
                if not produto:
                    raise NotFound(f"Produto ID {vinc.produto_id} não encontrado ou inativo.")

                if alergias_por_pa:
                    conflitos = list(
                        MedicamentoPrincipioAtivo.objects.select_related("principio_ativo", "medicamento__produto")
                        .filter(
                            medicamento__produto_id=produto.id,
                            principio_ativo_id__in=list(alergias_por_pa.keys()),
                        )
                    )
                    if conflitos:
                        vinculo = conflitos[0]
                        alergia = alergias_por_pa[vinculo.principio_ativo_id]
                        pa_nome = (
                            vinculo.principio_ativo.nome if vinculo.principio_ativo_id else alergia.descricao
                        )
                        reacao_txt = f" Reação registrada: {alergia.reacao}." if alergia.reacao else ""
                        raise UnprocessableEntityError(
                            f"Bloqueio por alergia: o paciente possui alergia ({alergia.gravidade}) ao princípio ativo "
                            f"'{pa_nome}', presente no medicamento '{produto.nome}'.{reacao_txt}"
                        )

                cat_flags = ProdutoEstoqueHelper.regras_categoria_produto(produto)
                freq_txt = (vinc.frequencia or "").strip() or (
                    "Se necessário" if vinc.se_necessario else "DOSE ÚNICA"
                )
                freq_tipo = None
                freq_valor = None
                m_de = re.search(r"DE\s+(\d+)\s+EM\s+(\d+)\s+HORA", freq_txt, re.IGNORECASE)
                m_vezes = re.search(r"(\d+)\s+VEZ", freq_txt, re.IGNORECASE)
                m_as = re.search(r"[ÀA]S\s+(.+?)\s+HORA", freq_txt, re.IGNORECASE)
                if m_de:
                    freq_tipo, freq_valor = "DE", m_de.group(1)
                elif m_vezes:
                    freq_tipo, freq_valor = "VEZES", m_vezes.group(1)
                elif m_as:
                    freq_tipo, freq_valor = "AS", m_as.group(1).strip()
                elif "CONT" in freq_txt.upper():
                    freq_tipo, freq_valor = "CONTINUA", ""
                detalhes = {
                    "dose_quantidade": vinc.dosagem,
                    "dose_unidade": vinc.tipo_dosagem,
                    "tipo_dosagem_id": vinc.tipo_dosagem_id,
                    "via_administracao": vinc.via,
                    "frequencia": freq_txt,
                    "frequencia_original": freq_txt,
                    "frequencia_tipo": freq_tipo,
                    "frequencia_valor": freq_valor,
                    "se_necessario": bool(vinc.se_necessario),
                    "orientacao": vinc.observacoes or "",
                    "is_antimicrobiano": cat_flags.get("is_antimicrobiano", False),
                    "is_psicotropico": cat_flags.get("is_psicotropico", False),
                    "origem_atendimento_produto_id": vinc.id,
                }

                if hasattr(produto, "medicamento"):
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

                PrescricaoItem.objects.create(
                    prescricao=prescricao,
                    item_tipo=ItemTipoPrescricao.MEDICACAO,
                    ordem=idx,
                    produto_id=produto.id,
                    item_nome=produto.nome,
                    detalhes_json=detalhes,
                )

            AtendimentoProduto.objects.filter(id__in=[v.id for v in itens_atendimento]).update(
                prescricao=prescricao
            )
            return prescricao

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

            if tipo not in (*TIPOS_PRINCIPAIS, PrescricaoTipo.EXTRA):
                raise ValidationError({"tipo": "Este fluxo aceita prescrições atuais, futuras ou extras de internação."})
            Prescricao.objects.filter(internacao=internacao, status=PrescricaoStatus.ATIVA,
                                      vigencia_fim__lte=agora).update(status=PrescricaoStatus.EXPIRADA, atualizado_em=agora)
            prescricao_origem = None
            versao = 1
            if tipo == PrescricaoTipo.EXTRA:
                if not Prescricao.objects.filter(internacao=internacao, tipo__in=TIPOS_PRINCIPAIS,
                        status=PrescricaoStatus.ATIVA, vigencia_inicio__lte=agora, vigencia_fim__gt=agora).exists():
                    raise ConflictError("Registre uma prescrição principal vigente antes de adicionar uma extra complementar.")
            else:
                anteriores = list(Prescricao.objects.select_for_update().filter(
                    internacao=internacao, tipo__in=TIPOS_PRINCIPAIS, status=PrescricaoStatus.ATIVA,
                    vigencia_inicio__lt=vig_fim, vigencia_fim__gt=vig_inicio,
                ).order_by("-criado_em", "-id"))
                prescricao_origem = anteriores[0] if anteriores else None
                versao = prescricao_origem.versao + 1 if prescricao_origem else 1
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

            alergias_ativas_paciente = list(
                PacienteAlergia.objects.select_related("principio_ativo").filter(
                    paciente_id=internacao.paciente_id,
                    ativo=True,
                    principio_ativo_id__isnull=False,
                )
            )
            alergias_por_pa = {a.principio_ativo_id: a for a in alergias_ativas_paciente}

            def _validar_alergia_produto(prod_id: int | None, nome_ref: str | None = None):
                if not prod_id or not alergias_por_pa:
                    return
                conflitos = list(
                    MedicamentoPrincipioAtivo.objects.select_related("principio_ativo", "medicamento__produto")
                    .filter(
                        medicamento__produto_id=prod_id,
                        principio_ativo_id__in=list(alergias_por_pa.keys()),
                    )
                )
                if conflitos:
                    vinculo = conflitos[0]
                    alergia = alergias_por_pa[vinculo.principio_ativo_id]
                    pa_nome = vinculo.principio_ativo.nome if vinculo.principio_ativo_id else alergia.descricao
                    prod_nome = nome_ref or (
                        vinculo.medicamento.produto.nome if vinculo.medicamento and vinculo.medicamento.produto else f"Produto #{prod_id}"
                    )
                    reacao_txt = f" Reação registrada: {alergia.reacao}." if alergia.reacao else ""
                    raise UnprocessableEntityError(
                        f"Bloqueio por alergia: o paciente possui alergia ({alergia.gravidade}) ao princípio ativo "
                        f"'{pa_nome}', presente no medicamento '{prod_nome}'.{reacao_txt}"
                    )

            for idx, item_data in enumerate(dados["itens"]):
                item_tipo = item_data["item_tipo"]
                detalhes = dict(item_data.get("detalhes_json") or {})
                produto_id = item_data.get("produto_id")
                produto = None
                tratamento_obj = None
                dia_tratamento = item_data.get("dia_tratamento")
                continuacao_atb = False

                if item_tipo == ItemTipoPrescricao.INALACAO:
                    detalhes = validar_terapia(item_data.get("inalador_id"), detalhes)
                    for componente in componentes_inalacao(detalhes):
                        _validar_alergia_produto(componente["produto_id"], componente["nome"])

                if item_tipo == ItemTipoPrescricao.DIETA:
                    tipo_dieta_id = detalhes.get("tipo_dieta_id")
                    if not TipoDietaMedica.objects.filter(id=tipo_dieta_id, ativo=True).exists():
                        raise UnprocessableEntityError("Tipo de dieta médica inválido ou inativo.")

                if produto_id:
                    produto = (
                        Produto.objects.select_related(
                            "categoria",
                            "unidade",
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

                    _validar_alergia_produto(produto.id, produto.nome)
                    if detalhes.get("diluente_produto_id"):
                        _validar_alergia_produto(detalhes.get("diluente_produto_id"), detalhes.get("diluente_nome"))
                    for comp in detalhes.get("componentes") or []:
                        if isinstance(comp, dict) and comp.get("produto_id"):
                            _validar_alergia_produto(comp.get("produto_id"), comp.get("nome"))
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
                            item_orig_trat = (
                                PrescricaoItem.objects.filter(tratamento_id=tratamento_obj.id)
                                .only("id", "tratamento_id", "dia_tratamento", "detalhes_json")
                                .order_by("id")
                                .first()
                            )
                            dia_ini_trat = TratamentoAntimicrobianoService._extrair_dia_inicial(item_orig_trat)
                            dia_calendario = dia_ini_trat + max(0, (vig_inicio.date() - tratamento_obj.data_inicio).days)
                            novo_dia = dia_tratamento or min(
                                tratamento_obj.duracao_prevista_dias,
                                max(tratamento_obj.dia_atual, dia_calendario),
                            )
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

                # Cria registro de InterConsulta vinculado à prescrição quando solicitado
                if item_tipo == ItemTipoPrescricao.INTER_CONSULTA and item_data.get("especialidade_id"):
                    tipo_ic = str(detalhes.get("tipo_interconsulta") or detalhes.get("prioridade") or "").upper()
                    prioridade_ic = (
                        PrioridadeInterConsulta.EMERGENCIA
                        if tipo_ic == "EMERGENCIA"
                        else PrioridadeInterConsulta.URGENTE
                        if tipo_ic == "URGENTE"
                        else PrioridadeInterConsulta.ROTINA
                    )
                    motivo_ic = (
                        detalhes.get("orientacao_original")
                        or detalhes.get("motivo")
                        or detalhes.get("observacao")
                        or f"Interconsulta solicitada na prescrição #{prescricao.id}."
                    )
                    InterConsulta.objects.create(
                        internacao=internacao,
                        prescricao=prescricao,
                        especialidade_solicitada_id=item_data["especialidade_id"],
                        profissional_solicitante_id=profissional_id,
                        prioridade=prioridade_ic,
                        motivo=str(motivo_ic).strip(),
                        hipotese_diagnostica=detalhes.get("hipotese_diagnostica") or None,
                        status=StatusInterConsulta.PENDENTE,
                    )
                    continue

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
                    drogas = componentes_inalacao(detalhes)
                    if isinstance(drogas, list) and drogas:
                        mult_inal = cls._calcular_multiplicador_frequencia(detalhes)
                        for droga in drogas:
                            if not isinstance(droga, dict):
                                continue
                            p_id = droga.get("produto_id") or droga.get("id")
                            if not p_id:
                                continue
                            droga_prod = (
                                Produto.objects.select_related("categoria", "unidade", "medicamento")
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
                            Produto.objects.select_related("categoria", "unidade", "medicamento")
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
                                    Produto.objects.select_related("categoria", "unidade", "medicamento")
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

            # Atualiza status de dispensação farmacêutica (pedido PRESC-... só será gerado quando o farmacêutico dispensar)
            possui_itens_farmacia = any(bool(itens_est) for itens_est in medicamentos_por_estoque.values())
            prescricao.dispensacao_status = (
                StatusDispensacaoPrescricao.PENDENTE
                if possui_itens_farmacia
                else StatusDispensacaoPrescricao.NAO_APLICAVEL
            )
            prescricao.save(update_fields=["dispensacao_status", "atualizado_em"])

            # Gera PedidoEstoque apenas para materiais não medicamentosos (PED-...)
            setor_id = cls._obter_setor_por_internacao(internacao)
            for estoque_origem_id, itens_estoque in materiais_por_estoque.items():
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
                    dispensacao=False,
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

            agora = timezone.now()
            prescricao.status = PrescricaoStatus.CANCELADA
            prescricao.cancelada_em = agora
            prescricao.motivo_cancelamento = motivo
            prescricao.save(update_fields=["status", "cancelada_em", "motivo_cancelamento", "atualizado_em"])

            PedidoEstoque.objects.filter(
                prescricao_id=prescricao.id,
                status=StatusPedido.PENDENTE,
            ).update(status=StatusPedido.CANCELADO, atualizado_em=agora)

            PedidoBolsaSangue.objects.filter(
                prescricao_id=prescricao.id,
                status=StatusPedidoBolsa.PENDENTE,
            ).update(status=StatusPedidoBolsa.CANCELADO)

            # Suspende automaticamente apenas tratamentos antimicrobianos iniciados por esta prescrição
            TratamentoAntimicrobiano.objects.filter(
                prescricao_inicio_id=prescricao.id,
                status=StatusTratamentoAntimicrobiano.ATIVO,
            ).update(
                status=StatusTratamentoAntimicrobiano.SUSPENSO,
                suspenso_em=agora,
                suspenso_por_usuario=usuario,
                motivo_suspensao=f"Suspensão automática: prescrição #{prescricao.id} cancelada ({motivo}).",
                atualizado_em=agora,
            )

            # Cancela automaticamente inter-consultas solicitadas por esta prescrição
            InterConsulta.objects.filter(
                prescricao_id=prescricao.id,
                status__in=[StatusInterConsulta.PENDENTE, StatusInterConsulta.EM_ATENDIMENTO],
            ).update(
                status=StatusInterConsulta.CANCELADA,
                atualizado_em=agora,
            )

            return prescricao

    @classmethod
    def cancelar_itens(
        cls,
        prescricao_id: int,
        item_ids: list[int],
        motivo: str,
        usuario: Usuario,
    ) -> Prescricao:
        from apps.estoque.models import PedidoEstoqueItem

        with transaction.atomic():
            prescricao = (
                Prescricao.objects.select_for_update()
                .select_related("internacao")
                .filter(id=prescricao_id)
                .first()
            )
            if not prescricao:
                raise NotFound("Prescrição não encontrada.")
            if prescricao.status != PrescricaoStatus.ATIVA:
                raise ValidationError({"detail": "Apenas itens de prescrições ativas podem ser cancelados."})
            if prescricao.internacao and prescricao.internacao.status != StatusInternacao.ATIVA:
                raise ValidationError({"detail": "A internação não está mais ativa."})

            ids_limpos = list({int(i) for i in item_ids if i is not None})
            if not ids_limpos:
                raise ValidationError({"item_ids": "Selecione ao menos um item para cancelar."})

            itens = list(
                PrescricaoItem.objects.select_for_update()
                .filter(id__in=ids_limpos, prescricao_id=prescricao.id, cancelado=False)
            )
            if not itens:
                raise ValidationError({"detail": "Nenhum item ativo encontrado para cancelamento."})

            agora = timezone.now()
            motivo_limpo = motivo.strip()

            tratamentos_ids: set[int] = set()
            produtos_ids: set[int] = set()
            hemo_ids: set[int] = set()
            especialidades_ic_ids: set[int] = set()

            for item in itens:
                item.cancelado = True
                item.cancelado_em = agora
                item.cancelado_por_usuario = usuario
                item.motivo_cancelamento = motivo_limpo
                if item.tratamento_id:
                    tratamentos_ids.add(item.tratamento_id)
                if item.produto_id:
                    produtos_ids.add(item.produto_id)
                if item.item_tipo == ItemTipoPrescricao.HEMOTERAPIA and item.hemocomponente_id:
                    hemo_ids.add(item.hemocomponente_id)
                if item.item_tipo == ItemTipoPrescricao.INTER_CONSULTA and item.especialidade_id:
                    especialidades_ic_ids.add(item.especialidade_id)

            PrescricaoItem.objects.bulk_update(
                itens,
                ["cancelado", "cancelado_em", "cancelado_por_usuario", "motivo_cancelamento"],
            )

            # 1. Antimicrobiano: suspende apenas se o tratamento foi iniciado nesta mesma prescrição
            if tratamentos_ids:
                TratamentoAntimicrobiano.objects.filter(
                    id__in=tratamentos_ids,
                    prescricao_inicio_id=prescricao.id,
                    status=StatusTratamentoAntimicrobiano.ATIVO,
                ).update(
                    status=StatusTratamentoAntimicrobiano.SUSPENSO,
                    suspenso_em=agora,
                    suspenso_por_usuario=usuario,
                    motivo_suspensao=f"Suspensão automática: item cancelado na prescrição #{prescricao.id} ({motivo_limpo}).",
                    atualizado_em=agora,
                )

            # 2. PedidoEstoque PENDENTE: remove itens pendentes dos produtos cancelados (se não houver outro item ativo do mesmo produto)
            if produtos_ids:
                produtos_ainda_ativos = set(
                    PrescricaoItem.objects.filter(
                        prescricao_id=prescricao.id,
                        cancelado=False,
                        produto_id__in=produtos_ids,
                    ).values_list("produto_id", flat=True)
                )
                produtos_remover = produtos_ids - produtos_ainda_ativos
                if produtos_remover:
                    pedidos_pendentes = list(
                        PedidoEstoque.objects.select_for_update().filter(
                            prescricao_id=prescricao.id,
                            status=StatusPedido.PENDENTE,
                        )
                    )
                    for ped in pedidos_pendentes:
                        PedidoEstoqueItem.objects.filter(
                            pedido_id=ped.id,
                            produto_id__in=produtos_remover,
                        ).delete()
                        if not PedidoEstoqueItem.objects.filter(pedido_id=ped.id).exists():
                            ped.status = StatusPedido.CANCELADO
                            ped.atualizado_em = agora
                            ped.save(update_fields=["status", "atualizado_em"])

            # 3. Hemoterapia / PedidoBolsaSangue PENDENTE
            if hemo_ids:
                hemo_ainda_ativos = set(
                    PrescricaoItem.objects.filter(
                        prescricao_id=prescricao.id,
                        cancelado=False,
                        item_tipo=ItemTipoPrescricao.HEMOTERAPIA,
                        hemocomponente_id__in=hemo_ids,
                    ).values_list("hemocomponente_id", flat=True)
                )
                hemo_remover = hemo_ids - hemo_ainda_ativos
                if hemo_remover:
                    pedidos_sangue = list(
                        PedidoBolsaSangue.objects.select_for_update().filter(
                            prescricao_id=prescricao.id,
                            status=StatusPedidoBolsa.PENDENTE,
                        )
                    )
                    for ped_s in pedidos_sangue:
                        PedidoBolsaSangueItem.objects.filter(
                            pedido_id=ped_s.id,
                            hemocomponente_id__in=hemo_remover,
                        ).delete()
                        if not PedidoBolsaSangueItem.objects.filter(pedido_id=ped_s.id).exists():
                            ped_s.status = StatusPedidoBolsa.CANCELADO
                            ped_s.save(update_fields=["status"])

            # 4. Inter-consulta vinculada à prescrição
            if especialidades_ic_ids:
                InterConsulta.objects.filter(
                    prescricao_id=prescricao.id,
                    especialidade_solicitada_id__in=especialidades_ic_ids,
                    status__in=[StatusInterConsulta.PENDENTE, StatusInterConsulta.EM_ATENDIMENTO],
                ).update(
                    status=StatusInterConsulta.CANCELADA,
                    atualizado_em=agora,
                )

            return prescricao

    @classmethod
    def extrair_itens_para_dispensacao(cls, prescricao: Prescricao) -> dict:
        if prescricao.internacao_id:
            TratamentoAntimicrobianoService.suspender_vencidos(internacao_id=prescricao.internacao_id)

        itens_presc = list(
            PrescricaoItem.objects.select_related(
                "produto__unidade",
                "produto__categoria__categoria_pai",
                "produto__medicamento__solvente_reconstituicao__produto__unidade",
                "tratamento",
            )
            .prefetch_related(
                "produto__medicamento__dosagens__tipo_dosagem",
                "produto__medicamento__solvente_reconstituicao__dosagens__tipo_dosagem",
            )
            .filter(
                prescricao_id=prescricao.id,
                cancelado=False,
                item_tipo__in=[
                    ItemTipoPrescricao.MEDICACAO,
                    ItemTipoPrescricao.SORO,
                    ItemTipoPrescricao.INALACAO,
                ],
            )
            .order_by("ordem", "id")
        )

        agora = timezone.now()
        presc_encerrada = (
            prescricao.status != PrescricaoStatus.ATIVA
            or (prescricao.vigencia_fim is not None and prescricao.vigencia_fim <= agora)
            or (prescricao.internacao and prescricao.internacao.status != StatusInternacao.ATIVA)
        )

        itens_resultado: list[dict] = []
        estoques_contagem: dict[int, int] = {}

        def _registrar_estoque(est_id: int | None):
            if est_id:
                estoques_contagem[est_id] = estoques_contagem.get(est_id, 0) + 1

        def _unidade_produto(prod: Produto) -> str:
            if prod.unidade_id:
                return prod.unidade.sigla or prod.unidade.nome
            return "UN"

        def _flags_produto(prod: Produto) -> tuple[bool, bool]:
            regras = ProdutoEstoqueHelper.regras_categoria_produto(prod)
            is_atb = bool(regras.get("is_antimicrobiano", False) or prod.is_antimicrobiano)
            is_psico = bool(regras.get("is_psicotropico", False) or prod.is_psicotropico)
            return is_atb, is_psico

        def _posologia_info(detalhes: dict) -> dict:
            freq = detalhes.get("frequencia_original") or detalhes.get("frequencia")
            freq_upper = str(freq or "").upper()
            se_nec = bool(
                detalhes.get("se_necessario")
                or detalhes.get("a_criterio_medico")
                or "ACM" in freq_upper
                or "CRITERIO" in freq_upper
                or "CRITÉRIO" in freq_upper
            )
            observacoes = [detalhes.get("orientacao") or detalhes.get("orientacao_original")]
            if detalhes.get("modalidade") in ("OXIGENOTERAPIA", "NEBULIZACAO"):
                rotulos = {"IMEDIATO": "Imediato", "ATENCAO": "Atenção", "SE_NECESSARIO": "Se necessário", "ACM": "A critério médico", "CONTINUA": "Contínua"}
                observacoes.append(rotulos.get(detalhes.get("condicao")))
            if detalhes.get("condicao") in ("SE_NECESSARIO", "ACM"):
                observacoes.append(detalhes.get("indicacao"))
            return {
                "dosagem": (
                    str(detalhes.get("dose_quantidade") or detalhes.get("doseQuantidade") or detalhes.get("dose"))
                    if (detalhes.get("dose_quantidade") or detalhes.get("doseQuantidade") or detalhes.get("dose")) is not None
                    else None
                ),
                "tipo_dosagem": detalhes.get("dose_unidade") or detalhes.get("doseUnidade"),
                "via": detalhes.get("via_administracao") or detalhes.get("via") or detalhes.get("via_original"),
                "frequencia": freq,
                "se_necessario": se_nec or detalhes.get("condicao") == "SE_NECESSARIO",
                "observacoes": " | ".join(filter(None, observacoes)),
            }

        for pi in itens_presc:
            detalhes = pi.detalhes_json or {}
            posologia = _posologia_info(detalhes)

            if pi.item_tipo == ItemTipoPrescricao.INALACAO:
                drogas = componentes_inalacao(detalhes)
                mult_inal = cls._calcular_multiplicador_frequencia(detalhes)
                for idx_d, droga in enumerate(drogas):
                    if not isinstance(droga, dict):
                        continue
                    droga_prod_id = droga.get("produto_id") or droga.get("id")
                    if not droga_prod_id:
                        continue
                    droga_prod = (
                        Produto.objects.select_related(
                            "categoria__categoria_pai",
                            "unidade",
                            "medicamento",
                        )
                        .prefetch_related("medicamento__dosagens__tipo_dosagem")
                        .filter(id=int(droga_prod_id), ativo=True)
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
                    qtd_disp = (
                        ProdutoEstoqueHelper.calcular_quantidade_dispensacao(droga_prod, qtd_ciclo, int(td_id))
                        if td_id
                        else qtd_ciclo
                    )
                    is_atb, is_psico = _flags_produto(droga_prod)
                    _registrar_estoque(droga_prod.estoque_padrao_id)
                    eh_diluente = bool(detalhes.get("diluente") and detalhes["diluente"]["produto_id"] == droga_prod.id)
                    itens_resultado.append(
                        {
                            "chave": f"inal-{pi.id}-{idx_d}-{droga_prod.id}",
                            "prescricao_item_id": pi.id,
                            "categoria_item": "INALACAO",
                            "terapia_respiratoria": {
                                "finalidade": "Uso em oxigenoterapia / terapia inalatória",
                                "modalidade": detalhes["modalidade"],
                                "dispositivo": pi.item_nome,
                                "componente": "DILUENTE" if eh_diluente else "MEDICAMENTO",
                            },
                            "produto_id": droga_prod.id,
                            "produto_nome": droga_prod.nome,
                            "unidade": _unidade_produto(droga_prod),
                            "estoque_padrao_id": droga_prod.estoque_padrao_id,
                            "quantidade_sugerida": float(qtd_disp),
                            "dose_solicitada": float(dose_unit),
                            "tipo_dosagem_id": int(td_id) if td_id else None,
                            "diluente_de_item_id": pi.id if eh_diluente else None,
                            "diluente_de_nome": pi.item_nome if eh_diluente else None,
                            "is_antimicrobiano": is_atb,
                            "is_psicotropico": is_psico,
                            "tratamento_id": None,
                            "tratamento_dia": None,
                            "tratamento_duracao": None,
                            "tratamento_suspenso": False,
                            "tratamento_periodo_encerrado": False,
                            "posologia": {
                                **posologia,
                                "dosagem": str(dose_val),
                                "tipo_dosagem": droga.get("tipo_dosagem"),
                            },
                        }
                    )
                continue

            produto = pi.produto
            if produto is None:
                continue

            calc = cls._calcular_quantidade_estoque(produto, detalhes)
            med_obj = getattr(produto, "medicamento", None) if pi.item_tipo == ItemTipoPrescricao.MEDICACAO else None
            exige_reconst = (
                med_obj is not None
                and med_obj.exige_reconstituicao
                and med_obj.solvente_reconstituicao_id is not None
            )
            qtd_principal = calc["quantidade_dispensacao"]
            if exige_reconst and qtd_principal > 0:
                qtd_principal = Decimal(math.ceil(qtd_principal))

            is_atb, is_psico = _flags_produto(produto)
            trat = pi.tratamento
            trat_suspenso = bool(
                trat and (trat.status == StatusTratamentoAntimicrobiano.SUSPENSO or trat.suspenso_em is not None)
            )
            trat_encerrado = bool(
                trat and (trat.status == StatusTratamentoAntimicrobiano.CONCLUIDO or presc_encerrada)
            )
            _registrar_estoque(produto.estoque_padrao_id)

            itens_resultado.append(
                {
                    "chave": f"item-{pi.id}-{produto.id}",
                    "prescricao_item_id": pi.id,
                    "categoria_item": "SOLUCAO" if pi.item_tipo == ItemTipoPrescricao.SORO else "MEDICACAO",
                    "produto_id": produto.id,
                    "produto_nome": produto.nome,
                    "unidade": _unidade_produto(produto),
                    "estoque_padrao_id": produto.estoque_padrao_id,
                    "quantidade_sugerida": 0.0 if (trat_suspenso or trat_encerrado) else float(qtd_principal),
                    "dose_solicitada": float(calc["dose_solicitada"]) if calc["dose_solicitada"] is not None else None,
                    "tipo_dosagem_id": calc["tipo_dosagem_id"],
                    "diluente_de_item_id": None,
                    "diluente_de_nome": None,
                    "is_antimicrobiano": bool(is_atb or pi.tratamento_id),
                    "is_psicotropico": is_psico,
                    "tratamento_id": pi.tratamento_id,
                    "tratamento_dia": min(trat.dia_atual, trat.duracao_prevista_dias) if trat else pi.dia_tratamento,
                    "tratamento_duracao": trat.duracao_prevista_dias if trat else None,
                    "tratamento_suspenso": trat_suspenso,
                    "tratamento_periodo_encerrado": trat_encerrado,
                    "posologia": posologia,
                }
            )

            # Solvente de reconstituição
            if exige_reconst and med_obj and med_obj.solvente_reconstituicao and med_obj.volume_reconstituicao:
                solv = med_obj.solvente_reconstituicao
                vol_total = med_obj.volume_reconstituicao * qtd_principal
                dosagens_ml = [
                    d
                    for d in solv.dosagens.all()
                    if d.tipo_dosagem
                    and d.tipo_dosagem.ativo
                    and d.tipo_dosagem.nome.strip().casefold() == "ml"
                    and d.fator_conversao > 0
                ]
                if len(dosagens_ml) == 1:
                    qtd_solv = Decimal(math.ceil(vol_total / dosagens_ml[0].fator_conversao))
                    td_solv_id = dosagens_ml[0].tipo_dosagem_id
                else:
                    qtd_solv = Decimal(math.ceil(vol_total))
                    td_solv_id = None
                _registrar_estoque(solv.produto.estoque_padrao_id)
                itens_resultado.append(
                    {
                        "chave": f"reconst-{pi.id}-{solv.produto_id}",
                        "prescricao_item_id": pi.id,
                        "categoria_item": "RECONSTITUINTE",
                        "produto_id": solv.produto_id,
                        "produto_nome": solv.produto.nome,
                        "unidade": _unidade_produto(solv.produto),
                        "estoque_padrao_id": solv.produto.estoque_padrao_id,
                        "quantidade_sugerida": 0.0 if (trat_suspenso or trat_encerrado) else float(qtd_solv),
                        "dose_solicitada": float(vol_total),
                        "tipo_dosagem_id": td_solv_id,
                        "diluente_de_item_id": pi.id,
                        "diluente_de_nome": pi.item_nome or produto.nome,
                        "is_antimicrobiano": False,
                        "is_psicotropico": False,
                        "tratamento_id": None,
                        "tratamento_dia": None,
                        "tratamento_duracao": None,
                        "tratamento_suspenso": False,
                        "tratamento_periodo_encerrado": False,
                        "posologia": {
                            "dosagem": f"{med_obj.volume_reconstituicao} mL por frasco",
                            "tipo_dosagem": None,
                            "via": None,
                            "frequencia": None,
                            "se_necessario": posologia["se_necessario"],
                            "observacoes": f"Reconstituição de {pi.item_nome or produto.nome}",
                        },
                    }
                )

            # Diluente configurado
            diluicao_cfg = detalhes.get("diluicao_configurada")
            if pi.item_tipo == ItemTipoPrescricao.MEDICACAO and isinstance(diluicao_cfg, dict) and diluicao_cfg.get("produto_id"):
                dil_prod = (
                    Produto.objects.select_related("categoria__categoria_pai", "unidade", "medicamento")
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
                    _registrar_estoque(dil_prod.estoque_padrao_id)
                    itens_resultado.append(
                        {
                            "chave": f"dil-{pi.id}-{dil_prod.id}",
                            "prescricao_item_id": pi.id,
                            "categoria_item": "DILUENTE",
                            "produto_id": dil_prod.id,
                            "produto_nome": dil_prod.nome,
                            "unidade": _unidade_produto(dil_prod),
                            "estoque_padrao_id": dil_prod.estoque_padrao_id,
                            "quantidade_sugerida": 0.0 if (trat_suspenso or trat_encerrado) else float(qtd_dil),
                            "dose_solicitada": float(vol_dil),
                            "tipo_dosagem_id": int(td_dil) if td_dil else None,
                            "diluente_de_item_id": pi.id,
                            "diluente_de_nome": pi.item_nome or produto.nome,
                            "is_antimicrobiano": False,
                            "is_psicotropico": False,
                            "tratamento_id": None,
                            "tratamento_dia": None,
                            "tratamento_duracao": None,
                            "tratamento_suspenso": False,
                            "tratamento_periodo_encerrado": False,
                            "posologia": {
                                "dosagem": f"{vol_dil} mL",
                                "tipo_dosagem": None,
                                "via": None,
                                "frequencia": posologia["frequencia"],
                                "se_necessario": posologia["se_necessario"],
                                "observacoes": f"Diluente de {pi.item_nome or produto.nome}",
                            },
                        }
                    )

            # Componentes de solução (SORO)
            if pi.item_tipo == ItemTipoPrescricao.SORO:
                for idx_c, comp in enumerate(detalhes.get("componentes_solucao") or []):
                    if not isinstance(comp, dict) or not comp.get("produto_id"):
                        continue
                    comp_prod = (
                        Produto.objects.select_related("categoria__categoria_pai", "unidade", "medicamento")
                        .prefetch_related("medicamento__dosagens__tipo_dosagem")
                        .filter(id=int(comp["produto_id"]), ativo=True)
                        .first()
                    )
                    if not comp_prod:
                        continue
                    comp_calc = cls._calcular_quantidade_estoque(
                        comp_prod,
                        {
                            "dose_quantidade": comp.get("dose_quantidade"),
                            "tipo_dosagem_id": comp.get("tipo_dosagem_id"),
                            "frequencia_tipo": detalhes.get("frequencia_tipo") or detalhes.get("frequenciaTipo"),
                            "frequencia_valor": detalhes.get("frequencia_valor") or detalhes.get("frequenciaValor"),
                        },
                    )
                    _registrar_estoque(comp_prod.estoque_padrao_id)
                    itens_resultado.append(
                        {
                            "chave": f"comp-{pi.id}-{idx_c}-{comp_prod.id}",
                            "prescricao_item_id": pi.id,
                            "categoria_item": "COMPONENTE_SOLUCAO",
                            "produto_id": comp_prod.id,
                            "produto_nome": comp_prod.nome,
                            "unidade": _unidade_produto(comp_prod),
                            "estoque_padrao_id": comp_prod.estoque_padrao_id,
                            "quantidade_sugerida": float(comp_calc["quantidade_dispensacao"]),
                            "dose_solicitada": (
                                float(comp_calc["dose_solicitada"])
                                if comp_calc["dose_solicitada"] is not None
                                else None
                            ),
                            "tipo_dosagem_id": comp_calc["tipo_dosagem_id"],
                            "diluente_de_item_id": pi.id,
                            "diluente_de_nome": pi.item_nome or produto.nome,
                            "is_antimicrobiano": False,
                            "is_psicotropico": False,
                            "tratamento_id": None,
                            "tratamento_dia": None,
                            "tratamento_duracao": None,
                            "tratamento_suspenso": False,
                            "tratamento_periodo_encerrado": False,
                            "posologia": {
                                "dosagem": str(comp.get("dose_quantidade")) if comp.get("dose_quantidade") is not None else None,
                                "tipo_dosagem": comp.get("dose_unidade"),
                                "via": posologia["via"],
                                "frequencia": posologia["frequencia"],
                                "se_necessario": posologia["se_necessario"],
                                "observacoes": f"Componente de {pi.item_nome or produto.nome}",
                            },
                        }
                    )

        estoque_sugerido_id = (
            max(estoques_contagem, key=lambda k: estoques_contagem[k])
            if estoques_contagem
            else Estoque.objects.filter(ativo=True).values_list("id", flat=True).first()
        )
        pedido_gerado = (
            PedidoEstoque.objects.filter(prescricao_id=prescricao.id, codigo_pedido__startswith="PRESC-")
            .order_by("-id")
            .first()
        )

        return {
            "itens": itens_resultado,
            "estoque_origem_sugerido_id": estoque_sugerido_id,
            "pedido_gerado": (
                {
                    "id": pedido_gerado.id,
                    "codigo_pedido": pedido_gerado.codigo_pedido,
                    "status": pedido_gerado.status,
                }
                if pedido_gerado
                else None
            ),
        }

    @classmethod
    def esta_vencida(
        cls,
        prescricao: Prescricao,
        agora: datetime | None = None,
        regras: dict | None = None,
    ) -> bool:
        ref = agora or timezone.now()
        if prescricao.vigencia_fim is not None and ref >= prescricao.vigencia_fim:
            return True

        inicio = prescricao.vigencia_inicio or prescricao.criado_em
        if not inicio:
            return False

        if regras is None:
            from apps.core.services import RegrasFuncionamentoService
            regras = RegrasFuncionamentoService.obter()

        hora_exp = regras.get("PRESCRICAO_HORA_EXPIRACAO")
        if hora_exp is not None and str(hora_exp).strip() != "":
            inicio_local = timezone.localtime(inicio) if timezone.is_aware(inicio) else inicio
            corte = inicio_local.replace(hour=int(hora_exp), minute=0, second=0, microsecond=0)
            limite = corte + timedelta(days=1) if inicio_local >= corte else corte
            ref_cmp = timezone.localtime(ref) if timezone.is_aware(limite) and timezone.is_aware(ref) else ref
            return ref_cmp >= limite

        validade_horas = int(regras.get("PRESCRICAO_VALIDADE_HORAS") or getattr(settings, "PRESCRICAO_VALIDADE_HORAS", 24) or 24)
        return ref >= (inicio + timedelta(hours=validade_horas))

    @classmethod
    def encerrar_dispensacoes_vencidas(cls, prescricao_id: int | None = None) -> int:
        from apps.core.services import RegrasFuncionamentoService

        qs = Prescricao.objects.filter(dispensacao_status=StatusDispensacaoPrescricao.PENDENTE)
        if prescricao_id is not None:
            qs = qs.filter(id=prescricao_id)

        pendentes = list(qs.only("id", "vigencia_inicio", "vigencia_fim", "criado_em"))
        if not pendentes:
            return 0

        agora = timezone.now()
        regras = RegrasFuncionamentoService.obter()
        para_atualizar: list[Prescricao] = []

        for presc in pendentes:
            if cls.esta_vencida(presc, agora=agora, regras=regras):
                presc.dispensacao_status = StatusDispensacaoPrescricao.NAO_APLICAVEL
                presc.observacao_dispensacao = (
                    "Dispensação encerrada automaticamente devido ao vencimento da prescrição."
                )
                presc.atualizado_em = agora
                para_atualizar.append(presc)

        if para_atualizar:
            Prescricao.objects.bulk_update(
                para_atualizar,
                ["dispensacao_status", "observacao_dispensacao", "atualizado_em"],
            )
        return len(para_atualizar)

    @classmethod
    def dispensar_prescricao(
        cls,
        prescricao_id: int,
        usuario: Usuario,
        itens_dispensar: list[dict],
        estoque_origem_id: int | None = None,
        observacao_dispensacao: str | None = None,
    ) -> tuple[Prescricao, PedidoEstoque | None]:
        cls.encerrar_dispensacoes_vencidas(prescricao_id=prescricao_id)

        with transaction.atomic():
            return cls._dispensar_prescricao_atomic(
                prescricao_id=prescricao_id,
                usuario=usuario,
                itens_dispensar=itens_dispensar,
                estoque_origem_id=estoque_origem_id,
                observacao_dispensacao=observacao_dispensacao,
            )

    @classmethod
    def _dispensar_prescricao_atomic(
        cls,
        prescricao_id: int,
        usuario: Usuario,
        itens_dispensar: list[dict],
        estoque_origem_id: int | None = None,
        observacao_dispensacao: str | None = None,
    ) -> tuple[Prescricao, PedidoEstoque | None]:
        prescricao = (
            Prescricao.objects.select_for_update()
            .select_related(
                "internacao__paciente",
                "internacao__setor",
                "internacao__leito",
                "atendimento__paciente",
                "profissional",
            )
            .filter(id=prescricao_id)
            .first()
        )
        if not prescricao:
            raise NotFound("Prescrição não encontrada.")
        if prescricao.status != PrescricaoStatus.ATIVA:
            raise ValidationError({"detail": "Apenas prescrições ativas podem ser dispensadas."})
        if prescricao.dispensacao_status == StatusDispensacaoPrescricao.DISPENSADA:
            raise ConflictError("Esta prescrição já foi dispensada.")
        if prescricao.dispensacao_status == StatusDispensacaoPrescricao.NAO_APLICAVEL:
            raise ValidationError({"detail": "Esta prescrição não possui itens para dispensação farmacêutica."})

        if prescricao.internacao_id:
            TratamentoAntimicrobianoService.suspender_vencidos(internacao_id=prescricao.internacao_id)

        itens_pedido_payload: list[dict] = []
        primeiro_estoque_produto: int | None = None

        for item_in in itens_dispensar or []:
            qtd = Decimal(str(item_in.get("quantidade") or 0))
            if qtd < 0:
                raise ValidationError({"detail": "A quantidade a dispensar não pode ser negativa."})
            if qtd == 0:
                # Itens com quantidade 0 não entram no pedido gerado
                continue

            produto = Produto.objects.filter(id=int(item_in["produto_id"]), ativo=True).first()
            if not produto:
                raise NotFound(f"Produto ID {item_in['produto_id']} não encontrado ou inativo.")

            if primeiro_estoque_produto is None and produto.estoque_padrao_id:
                primeiro_estoque_produto = produto.estoque_padrao_id

            trat_id = item_in.get("tratamento_id")
            if trat_id:
                trat = TratamentoAntimicrobiano.objects.filter(id=int(trat_id)).first()
                if trat and (
                    trat.status != StatusTratamentoAntimicrobiano.ATIVO or trat.suspenso_em is not None
                ):
                    raise ValidationError(
                        {
                            "detail": (
                                f"Não é possível dispensar '{produto.nome}': "
                                "o tratamento antimicrobiano está suspenso ou encerrado."
                            )
                        }
                    )

            itens_pedido_payload.append(
                {
                    "produto_id": produto.id,
                    "quantidade_solicitada": qtd,
                    "tipo_dosagem_id": item_in.get("tipo_dosagem_id"),
                    "dose_solicitada": item_in.get("dose_solicitada"),
                    "tratamento_id": int(trat_id) if trat_id else None,
                    "diluente_de_item_id": item_in.get("diluente_de_item_id"),
                    "diluente_de_nome": item_in.get("diluente_de_nome"),
                }
            )

        agora = timezone.now()
        obs_limpa = (observacao_dispensacao or "").strip() or None
        pedido_gerado: PedidoEstoque | None = None

        if itens_pedido_payload:
            setor_id = cls._obter_setor_por_internacao(prescricao.internacao) if prescricao.internacao else None
            obs_origem = (
                f"Dispensação farmacêutica da Prescrição #{prescricao.id} (Internação #{prescricao.internacao_id})"
                if prescricao.internacao_id
                else f"Dispensação farmacêutica da Prescrição Ambulatorial #{prescricao.id} (Atendimento #{prescricao.atendimento_id})"
            )
            pedido_gerado = PedidoEstoqueService.criar_pedido(
                data={
                    "estoque_origem_id": int(estoque_origem_id) if estoque_origem_id else None,
                    "setor_id": setor_id,
                    "internacao_id": prescricao.internacao_id,
                    "atendimento_id": prescricao.atendimento_id,
                    "prescricao_id": prescricao.id,
                    "observacao": obs_origem,
                    "itens": itens_pedido_payload,
                },
                usuario_id=usuario.id,
                dispensacao=True,
            )
            pedido_gerado.status = StatusPedido.VALIDADO
            pedido_gerado.validado_por_id = usuario.id
            pedido_gerado.validado_em = agora
            pedido_gerado.observacao_farmaceutica = obs_limpa
            pedido_gerado.save(
                update_fields=["status", "validado_por_id", "validado_em", "observacao_farmaceutica", "atualizado_em"]
            )
            for p_item in pedido_gerado.itens.all():
                p_item.quantidade_liberada = p_item.quantidade_solicitada
                p_item.save(update_fields=["quantidade_liberada"])

        prescricao.dispensacao_status = StatusDispensacaoPrescricao.DISPENSADA
        prescricao.dispensada_em = agora
        prescricao.dispensada_por = usuario
        prescricao.observacao_dispensacao = obs_limpa
        prescricao.save(
            update_fields=[
                "dispensacao_status",
                "dispensada_em",
                "dispensada_por",
                "observacao_dispensacao",
                "atualizado_em",
            ]
        )

        return prescricao, pedido_gerado
