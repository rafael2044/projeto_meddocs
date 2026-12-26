import json
import math
import mimetypes
import re
from calendar import monthrange
from collections import defaultdict
from datetime import date, datetime, time, timedelta
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from urllib.parse import quote
from uuid import uuid4

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Count, F, Q, Sum
from django.db.models.functions import Coalesce
from django.http import FileResponse, HttpResponse
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, ValidationError

from apps.accounts.models import Conselho, Especialidade, Profissional, Setor, TipoProfissional
from apps.assistencial.models import (
    Agendamento,
    Atendimento,
    AtendimentoProcedimento,
    CID,
    Paciente,
    PacotePaciente,
    Procedimento,
    StatusAgendamento,
    StatusAtendimento,
)
from apps.core.services import ConfiguracaoClinicaService
from apps.estoque.models import (
    CategoriaProduto,
    Estoque,
    Fornecedor,
    MovimentacaoEstoque,
    MovimentacaoEstoqueItem,
    Produto,
    SaldoEstoque,
    TipoMovimentacao,
)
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
from apps.internacao.models import Internacao, Leito, StatusInternacao, StatusLeitoPadrao


CENTAVOS = Decimal("0.01")


class ConflictError(APIException):
    status_code = 409
    default_detail = "Conflito de estado na operação."
    default_code = "conflict"


class PayloadTooLargeError(APIException):
    status_code = 413
    default_detail = "O arquivo enviado excede o tamanho máximo permitido."
    default_code = "payload_too_large"


# ==========================================
# Serviço de Anexos e Comprovantes
# ==========================================

ALLOWED_TYPES = {"application/pdf", "image/jpeg", "image/png", "image/webp"}
EXTENSIONS = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


class AnexoService:
    def __init__(self):
        upload_dir = getattr(settings, "DOCUMENT_UPLOAD_DIR", "uploads")
        self.base_dir = Path(upload_dir).resolve()
        self.base_dir.mkdir(parents=True, exist_ok=True)
        self.max_mb = getattr(settings, "DOCUMENT_UPLOAD_MAX_MB", 10)

    def save(self, uploaded_file, category: str) -> dict:
        content_type = getattr(uploaded_file, "content_type", "") or ""
        if content_type not in ALLOWED_TYPES:
            raise ValidationError({"detail": "Anexo inválido. Envie PDF, JPG, PNG ou WEBP."})

        max_bytes = self.max_mb * 1024 * 1024
        uploaded_file.seek(0)
        content = uploaded_file.read(max_bytes + 1)
        if len(content) > max_bytes:
            raise PayloadTooLargeError(f"O anexo deve ter no máximo {self.max_mb} MB.")
        if not content:
            raise ValidationError({"detail": "O anexo está vazio."})

        original_name = Path(getattr(uploaded_file, "name", None) or "anexo").name[:255]
        safe_category = self._sanitize_identifier(category, "anexos")
        folder = self.base_dir / safe_category
        folder.mkdir(parents=True, exist_ok=True)
        stored_name = f"{uuid4().hex}{EXTENSIONS[content_type]}"
        (folder / stored_name).write_bytes(content)

        return {
            "anexo_nome_original": original_name,
            "anexo_nome_armazenado": f"{safe_category}/{stored_name}",
            "anexo_mime_type": content_type,
            "anexo_tamanho": len(content),
        }

    def path_for(self, stored_name: str) -> Path:
        if not stored_name:
            raise NotFound("Anexo não encontrado.")
        path = (self.base_dir / stored_name).resolve()
        if self.base_dir not in path.parents or not path.is_file():
            raise NotFound("Anexo não encontrado.")
        return path

    def response_for(self, stored_name: str, mime_type: str | None, original_name: str | None):
        path = self.path_for(stored_name)
        content_type = mime_type or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        filename = original_name or path.name
        response = HttpResponse(path.read_bytes(), content_type=content_type)
        response["Content-Disposition"] = f"attachment; filename*=UTF-8''{quote(filename)}"
        return response

    def delete(self, stored_name: str | None):
        if not stored_name:
            return
        try:
            self.path_for(stored_name).unlink(missing_ok=True)
        except Exception:
            pass

    @staticmethod
    def _sanitize_identifier(value: str, fallback: str) -> str:
        sanitized = re.sub(r"[^a-zA-Z0-9_]", "_", value)
        sanitized = re.sub(r"_+", "_", sanitized).strip("_")
        if len(sanitized) < 3:
            sanitized = f"{sanitized}_{fallback}".strip("_")
        return sanitized[:32]


# ==========================================
# Beneficiários Financeiros
# ==========================================

class BeneficiarioFinanceiroService:
    @staticmethod
    def listar(busca: str | None = None, incluir_inativos: bool = False):
        qs = BeneficiarioFinanceiro.objects.all()
        if not incluir_inativos:
            qs = qs.filter(ativo=True)
        if busca:
            termo = busca.strip()
            qs = qs.filter(Q(nome__icontains=termo) | Q(documento__icontains=termo))
        return qs.order_by("nome")

    @classmethod
    def criar(cls, dados: dict) -> BeneficiarioFinanceiro:
        nome = dados["nome"].strip()
        documento = dados.get("documento")
        cls._validar_duplicidade(nome, documento)
        return BeneficiarioFinanceiro.objects.create(
            nome=nome,
            documento=documento,
            tipo=dados.get("tipo") or "OUTRO",
            telefone=dados.get("telefone"),
            email=dados.get("email"),
            observacoes=dados.get("observacoes"),
            ativo=dados.get("ativo", True),
        )

    @classmethod
    def atualizar(cls, item_id: int, dados: dict) -> BeneficiarioFinanceiro:
        item = BeneficiarioFinanceiro.objects.filter(id=item_id).first()
        if not item:
            raise NotFound("Beneficiário não encontrado.")
        nome = dados.get("nome", item.nome).strip()
        documento = dados.get("documento", item.documento)
        cls._validar_duplicidade(nome, documento, ignorar_id=item.id)
        for campo, valor in dados.items():
            if campo == "nome":
                valor = valor.strip()
            setattr(item, campo, valor)
        item.save()
        return item

    @staticmethod
    def _validar_duplicidade(nome: str, documento: str | None, ignorar_id: int = 0):
        qs = BeneficiarioFinanceiro.objects.exclude(id=ignorar_id)
        if documento:
            qs = qs.filter(documento=documento)
        else:
            qs = qs.filter(nome__iexact=nome)
        if qs.exists():
            raise ValidationError({"detail": "Já existe um beneficiário com este nome ou documento."})


# ==========================================
# Documentos Financeiros: Notas Fiscais e Boletos
# ==========================================

class FinanceiroDocumentoService:
    def __init__(self):
        self.attachments = AnexoService()

    @staticmethod
    def _fornecedor(fornecedor_id: int | None):
        if not fornecedor_id:
            return None
        forn = Fornecedor.objects.filter(id=fornecedor_id).first()
        if not forn:
            raise NotFound("Fornecedor não encontrado.")
        return forn

    @staticmethod
    def _tipo_material(tipo_id: int | None):
        if not tipo_id:
            return None
        tm = TipoMaterialNota.objects.filter(id=tipo_id).first()
        if not tm:
            raise NotFound("Tipo de material não encontrado.")
        return tm

    @staticmethod
    def _beneficiario_financeiro(beneficiario_id: int) -> BeneficiarioFinanceiro:
        ben = BeneficiarioFinanceiro.objects.filter(id=beneficiario_id, ativo=True).first()
        if not ben:
            raise NotFound("Beneficiário financeiro ativo não encontrado.")
        return ben

    @staticmethod
    def _tipo_conta_beneficiario(beneficiario: BeneficiarioFinanceiro | None) -> str:
        if beneficiario and beneficiario.tipo == "FUNCIONARIO":
            return TipoBeneficiario.FUNCIONARIO
        if beneficiario and beneficiario.tipo == "ORGAO_PUBLICO":
            return TipoBeneficiario.ORGAO_PUBLICO
        return TipoBeneficiario.OUTRO

    def get_nota(self, nota_id: int) -> NotaFiscal:
        nota = (
            NotaFiscal.objects.select_related("fornecedor", "tipo_material")
            .prefetch_related("boletos__fornecedor", "boletos__beneficiario", "boletos__nota_fiscal")
            .filter(id=nota_id)
            .first()
        )
        if not nota:
            raise NotFound("Nota fiscal não encontrada.")
        return nota

    def create_nota(self, dados: dict, usuario_id: int) -> NotaFiscal:
        with transaction.atomic():
            self._fornecedor(dados.get("fornecedor_id"))
            self._tipo_material(dados.get("tipo_material_id"))
            chave = dados.get("chave_acesso")
            if chave and NotaFiscal.objects.filter(chave_acesso=chave).exists():
                raise ValidationError({"detail": "Já existe uma nota com esta chave de acesso."})

            values = dict(dados)
            if not values.get("destinatario_nome") or not values.get("destinatario_cnpj_cpf"):
                clinica = ConfiguracaoClinicaService.obter()
                values["destinatario_nome"] = values.get("destinatario_nome") or clinica.get("razao_social") or None
                values["destinatario_cnpj_cpf"] = values.get("destinatario_cnpj_cpf") or clinica.get("cnpj") or None

            nota = NotaFiscal.objects.create(**values, criado_por_usuario_id=usuario_id)
            return self.get_nota(nota.id)

    def update_nota(self, nota_id: int, dados: dict) -> NotaFiscal:
        with transaction.atomic():
            nota = NotaFiscal.objects.select_for_update().filter(id=nota_id).first()
            if not nota:
                raise NotFound("Nota fiscal não encontrada.")
            if dados.get("status") == StatusNotaFiscal.CANCELADA:
                raise ValidationError({"detail": "Use a ação de cancelamento para cancelar a nota fiscal."})
            if dados.get("status") == StatusNotaFiscal.PAGA:
                boletos = list(Boleto.objects.filter(nota_fiscal_id=nota_id).exclude(status=StatusBoleto.CANCELADO))
                if boletos and any(b.status != StatusBoleto.PAGO for b in boletos):
                    raise ValidationError({"detail": "A nota possui boletos em aberto e não pode ser marcada como paga."})
            if "fornecedor_id" in dados:
                self._fornecedor(dados["fornecedor_id"])
            if "tipo_material_id" in dados:
                self._tipo_material(dados["tipo_material_id"])
            for k, v in dados.items():
                setattr(nota, k, v)
            nota.save()
            self._sincronizar_status_nota(nota.id)
            return self.get_nota(nota.id)

    def delete_nota(self, nota_id: int):
        with transaction.atomic():
            nota = self.get_nota(nota_id)
            if MovimentacaoEstoque.objects.filter(numero_nota_fiscal=nota.numero).exists():
                raise ValidationError({"detail": "A nota está vinculada a uma movimentação e não pode ser excluída."})
            if nota.status != StatusNotaFiscal.CANCELADA:
                raise ValidationError({"detail": "Cancele a nota fiscal antes de excluí-la."})
            stored = nota.anexo_nome_armazenado
            nota.delete()
        self.attachments.delete(stored)

    def cancelar_nota(self, nota_id: int) -> NotaFiscal:
        with transaction.atomic():
            nota = self.get_nota(nota_id)
            if nota.status == StatusNotaFiscal.CANCELADA:
                return nota
            if nota.status == StatusNotaFiscal.PAGA:
                raise ValidationError({"detail": "Uma nota fiscal paga não pode ser cancelada."})
            boletos = list(nota.boletos.all())
            boleto_ids = [b.id for b in boletos]
            contas = list(ContaPagar.objects.prefetch_related("pagamentos").filter(boleto_id__in=boleto_ids)) if boleto_ids else []
            if any(b.status == StatusBoleto.PAGO for b in boletos) or any(c.pagamentos.exists() for c in contas):
                raise ValidationError({"detail": "A nota possui boleto ou conta com pagamento e não pode ser cancelada."})
            nota.status = StatusNotaFiscal.CANCELADA
            nota.save(update_fields=["status", "atualizado_em"])
            for b in boletos:
                b.status = StatusBoleto.CANCELADO
                b.save(update_fields=["status", "atualizado_em"])
            for c in contas:
                c.status = StatusContaPagar.CANCELADA
                c.save(update_fields=["status", "atualizado_em"])
            return self.get_nota(nota_id)

    @staticmethod
    def tipos_material(incluir_inativos: bool = False):
        qs = TipoMaterialNota.objects.all()
        if not incluir_inativos:
            qs = qs.filter(ativo=True)
        return qs.order_by("nome")

    @staticmethod
    def criar_tipo_material(nome: str) -> TipoMaterialNota:
        nome = nome.strip()
        if TipoMaterialNota.objects.filter(nome__iexact=nome).exists():
            raise ValidationError({"detail": "Este tipo de material já está cadastrado."})
        return TipoMaterialNota.objects.create(nome=nome, ativo=True)

    @staticmethod
    def atualizar_tipo_material(item_id: int, dados: dict) -> TipoMaterialNota:
        item = TipoMaterialNota.objects.filter(id=item_id).first()
        if not item:
            raise NotFound("Tipo de material não encontrado.")
        if dados.get("nome"):
            nome = dados["nome"].strip()
            if TipoMaterialNota.objects.filter(nome__iexact=nome).exclude(id=item_id).exists():
                raise ValidationError({"detail": "Já existe outro tipo de material com este nome."})
            item.nome = nome
        if dados.get("ativo") is not None:
            item.ativo = dados["ativo"]
        item.save()
        return item

    def get_boleto(self, boleto_id: int) -> Boleto:
        boleto = (
            Boleto.objects.select_related("fornecedor", "nota_fiscal", "beneficiario")
            .filter(id=boleto_id)
            .first()
        )
        if not boleto:
            raise NotFound("Boleto não encontrado.")
        if self._atualizar_status_vencimento(boleto):
            boleto.save(update_fields=["status", "atualizado_em"])
        return boleto

    def create_boleto(self, dados: dict, usuario_id: int) -> Boleto:
        with transaction.atomic():
            if dados.get("status") == StatusBoleto.PAGO:
                raise ValidationError({"detail": "Registre o pagamento pela conta a pagar vinculada."})
            self._fornecedor(dados.get("fornecedor_id"))
            if dados.get("nota_fiscal_id") and not NotaFiscal.objects.filter(id=dados["nota_fiscal_id"]).exists():
                raise NotFound("Nota fiscal não encontrada.")

            gerar_conta = dados.get("gerar_conta_pagar", False)
            cat_id = dados.get("categoria_despesa_id")
            cc_id = dados.get("centro_custo_id")
            competencia = dados.get("competencia")

            if gerar_conta:
                if not CategoriaDespesa.objects.filter(id=cat_id).exists():
                    raise NotFound("Categoria de despesa não encontrada.")
                if not Setor.objects.filter(id=cc_id, is_centro_de_custo=True).exists():
                    raise NotFound("Centro de custo não encontrado.")

            boleto_values = {
                k: v
                for k, v in dados.items()
                if k not in {"gerar_conta_pagar", "categoria_despesa_id", "centro_custo_id", "competencia"}
            }
            beneficiario = None
            if boleto_values.get("beneficiario_id"):
                beneficiario = self._beneficiario_financeiro(boleto_values["beneficiario_id"])
                boleto_values["beneficiario_nome"] = beneficiario.nome
                boleto_values["beneficiario_cnpj_cpf"] = beneficiario.documento
            if boleto_values.get("nota_fiscal_id") and not boleto_values.get("fornecedor_id"):
                nota = NotaFiscal.objects.filter(id=boleto_values["nota_fiscal_id"]).first()
                boleto_values["fornecedor_id"] = nota.fornecedor_id if nota else None

            boleto = Boleto.objects.create(**boleto_values, criado_por_usuario_id=usuario_id)
            if gerar_conta:
                valor_liq = boleto.valor - boleto.desconto + boleto.juros + boleto.multa
                conta = ContaPagar.objects.create(
                    descricao=f"Boleto {boleto.numero_documento} - {boleto.beneficiario_nome}",
                    fornecedor_id=boleto.fornecedor_id,
                    tipo_beneficiario=(
                        TipoBeneficiario.FORNECEDOR
                        if boleto.fornecedor_id and not boleto.beneficiario_id
                        else self._tipo_conta_beneficiario(beneficiario)
                    ),
                    beneficiario_id=boleto.beneficiario_id,
                    beneficiario_nome=boleto.beneficiario_nome,
                    beneficiario_documento=boleto.beneficiario_cnpj_cpf,
                    categoria_id=cat_id,
                    centro_custo_id=cc_id,
                    nota_fiscal_id=boleto.nota_fiscal_id,
                    boleto_id=boleto.id,
                    numero_documento=boleto.numero_documento,
                    competencia=competencia,
                    data_emissao=boleto.data_emissao,
                    data_vencimento=boleto.data_vencimento,
                    valor_original=boleto.valor,
                    desconto=boleto.desconto,
                    juros=boleto.juros,
                    multa=boleto.multa,
                    valor_liquido=valor_liq,
                    status=StatusContaPagar.PENDENTE,
                    observacoes=boleto.observacoes,
                    criado_por_usuario_id=usuario_id,
                )
                ContaPagarRateio.objects.create(
                    conta=conta,
                    centro_custo_id=cc_id,
                    percentual=Decimal("100.0000"),
                    valor=conta.valor_liquido,
                )
            self._sincronizar_status_nota(boleto.nota_fiscal_id)
            return self.get_boleto(boleto.id)

    def update_boleto(self, boleto_id: int, dados: dict) -> Boleto:
        with transaction.atomic():
            boleto = self.get_boleto(boleto_id)
            if dados.get("status") == StatusBoleto.CANCELADO:
                raise ValidationError({"detail": "Use a ação de cancelamento para cancelar o boleto."})
            if dados.get("status") == StatusBoleto.PAGO:
                raise ValidationError({"detail": "Registre o pagamento pela conta a pagar vinculada."})
            self._fornecedor(dados.get("fornecedor_id", boleto.fornecedor_id))
            nota_id = dados.get("nota_fiscal_id", boleto.nota_fiscal_id)
            if nota_id and not NotaFiscal.objects.filter(id=nota_id).exists():
                raise NotFound("Nota fiscal não encontrada.")

            nota_anterior_id = boleto.nota_fiscal_id
            for k, v in dados.items():
                if k not in {"gerar_conta_pagar", "categoria_despesa_id", "centro_custo_id", "competencia"}:
                    setattr(boleto, k, v)
            beneficiario = None
            if "beneficiario_id" in dados and boleto.beneficiario_id:
                beneficiario = self._beneficiario_financeiro(boleto.beneficiario_id)
                boleto.beneficiario_nome = beneficiario.nome
                boleto.beneficiario_cnpj_cpf = beneficiario.documento
            elif boleto.beneficiario_id:
                beneficiario = BeneficiarioFinanceiro.objects.filter(id=boleto.beneficiario_id).first()

            conta = ContaPagar.objects.prefetch_related("pagamentos", "rateios").filter(boleto_id=boleto.id).first()
            if conta:
                pagamentos_ativos = [p for p in conta.pagamentos.all() if not p.estornado]
                total_pago = sum((p.valor for p in pagamentos_ativos), Decimal("0"))
                novo_liquido = boleto.valor - boleto.desconto + boleto.juros + boleto.multa
                if novo_liquido <= 0:
                    raise ValidationError({"detail": "O valor líquido do boleto deve ser maior que zero."})
                if novo_liquido < total_pago:
                    raise ValidationError({"detail": "O novo valor do boleto não pode ser menor que o total já pago."})
                conta.nota_fiscal_id = boleto.nota_fiscal_id
                conta.fornecedor_id = boleto.fornecedor_id
                conta.tipo_beneficiario = (
                    TipoBeneficiario.FORNECEDOR
                    if boleto.fornecedor_id and not boleto.beneficiario_id
                    else self._tipo_conta_beneficiario(beneficiario)
                )
                conta.beneficiario_id = boleto.beneficiario_id
                conta.beneficiario_nome = boleto.beneficiario_nome
                conta.beneficiario_documento = boleto.beneficiario_cnpj_cpf
                conta.numero_documento = boleto.numero_documento
                conta.data_emissao = boleto.data_emissao
                conta.data_vencimento = boleto.data_vencimento
                conta.valor_original = boleto.valor
                conta.desconto = boleto.desconto
                conta.juros = boleto.juros
                conta.multa = boleto.multa
                conta.valor_liquido = novo_liquido
                conta.status = (
                    StatusContaPagar.PAGA
                    if total_pago == novo_liquido
                    else StatusContaPagar.PARCIALMENTE_PAGA
                    if total_pago > 0
                    else StatusContaPagar.PENDENTE
                )
                conta.save()
                rateios = list(conta.rateios.all())
                if rateios:
                    restante = novo_liquido
                    for idx, r in enumerate(rateios):
                        val = restante if idx == len(rateios) - 1 else (novo_liquido * r.percentual / Decimal("100")).quantize(CENTAVOS)
                        r.valor = val
                        r.save(update_fields=["valor"])
                        restante -= val

            self._atualizar_status_vencimento(boleto)
            boleto.save()
            self._sincronizar_status_nota(nota_anterior_id)
            self._sincronizar_status_nota(boleto.nota_fiscal_id)
            return self.get_boleto(boleto.id)

    def delete_boleto(self, boleto_id: int):
        with transaction.atomic():
            boleto = self.get_boleto(boleto_id)
            if ContaPagar.objects.filter(boleto_id=boleto_id).exists():
                raise ValidationError({"detail": "O boleto possui uma conta a pagar vinculada. Exclua a conta primeiro."})
            if boleto.status != StatusBoleto.CANCELADO:
                raise ValidationError({"detail": "Cancele o boleto antes de excluí-lo."})
            stored = boleto.anexo_nome_armazenado
            stored_receipt = boleto.comprovante_nome_armazenado
            boleto.delete()
        self.attachments.delete(stored)
        self.attachments.delete(stored_receipt)

    def cancelar_boleto(self, boleto_id: int) -> Boleto:
        with transaction.atomic():
            boleto = self.get_boleto(boleto_id)
            if boleto.status == StatusBoleto.CANCELADO:
                return boleto
            if boleto.status == StatusBoleto.PAGO:
                raise ValidationError({"detail": "Um boleto pago não pode ser cancelado."})
            conta = ContaPagar.objects.prefetch_related("pagamentos").filter(boleto_id=boleto_id).first()
            if conta and conta.pagamentos.exists():
                raise ValidationError({"detail": "O boleto possui uma conta com pagamentos e não pode ser cancelado."})
            boleto.status = StatusBoleto.CANCELADO
            boleto.save(update_fields=["status", "atualizado_em"])
            if conta:
                conta.status = StatusContaPagar.CANCELADA
                conta.save(update_fields=["status", "atualizado_em"])
            self._sincronizar_status_nota(boleto.nota_fiscal_id)
            return self.get_boleto(boleto_id)

    def attach(self, entity, uploaded_file, category: str):
        old = entity.anexo_nome_armazenado
        metadata = self.attachments.save(uploaded_file, category)
        for k, v in metadata.items():
            setattr(entity, k, v)
        entity.save()
        self.attachments.delete(old)
        return entity

    def attach_comprovante(self, boleto_id: int, uploaded_file) -> Boleto:
        with transaction.atomic():
            boleto = self.get_boleto(boleto_id)
            if boleto.status != StatusBoleto.PAGO:
                raise ValidationError({"detail": "O comprovante só pode ser alterado após o pagamento da conta vinculada."})
            conta = ContaPagar.objects.prefetch_related("pagamentos").filter(boleto_id=boleto_id).first()
            pagamentos = [p for p in conta.pagamentos.all() if not p.estornado] if conta else []
            if not pagamentos:
                raise ValidationError({"detail": "Nenhum pagamento confirmado foi encontrado para este boleto."})
            pagamento = max(pagamentos, key=lambda item: (item.data_pagamento, item.id or 0))
            old_boleto = boleto.comprovante_nome_armazenado
            old_pagamento = pagamento.comprovante_nome_armazenado

            meta_boleto = self.attachments.save(uploaded_file, "comprovantes_boletos")
            meta_pag = self.attachments.save(uploaded_file, "comprovantes_contas_pagar")
            for ent, meta in ((boleto, meta_boleto), (pagamento, meta_pag)):
                ent.comprovante_nome_original = meta["anexo_nome_original"]
                ent.comprovante_nome_armazenado = meta["anexo_nome_armazenado"]
                ent.comprovante_mime_type = meta["anexo_mime_type"]
                ent.comprovante_tamanho = meta["anexo_tamanho"]
                ent.save()
        self.attachments.delete(old_boleto)
        self.attachments.delete(old_pagamento)
        return self.get_boleto(boleto_id)

    @staticmethod
    def _atualizar_status_vencimento(boleto: Boleto) -> bool:
        if boleto.status not in (StatusBoleto.PENDENTE, StatusBoleto.VENCIDO):
            return False
        esperado = StatusBoleto.VENCIDO if boleto.data_vencimento < date.today() else StatusBoleto.PENDENTE
        if boleto.status == esperado:
            return False
        boleto.status = esperado
        return True

    @staticmethod
    def _sincronizar_status_nota(nota_id: int | None):
        if not nota_id:
            return
        nota = NotaFiscal.objects.filter(id=nota_id).first()
        if not nota or nota.status == StatusNotaFiscal.CANCELADA:
            return
        boletos = list(Boleto.objects.filter(nota_fiscal_id=nota_id).exclude(status=StatusBoleto.CANCELADO))
        if boletos and all(b.status == StatusBoleto.PAGO for b in boletos):
            nota.status = StatusNotaFiscal.PAGA
            nota.save(update_fields=["status", "atualizado_em"])
        elif nota.status == StatusNotaFiscal.PAGA:
            nota.status = StatusNotaFiscal.RECEBIDA
            nota.save(update_fields=["status", "atualizado_em"])


# ==========================================
# Contas a Pagar, Pagamentos, Recorrências e Contratos
# ==========================================

class ContaPagarService:
    def __init__(self):
        self.attachments = AnexoService()

    @staticmethod
    def _adicionar_meses(valor: date, meses: int) -> date:
        total = valor.year * 12 + valor.month - 1 + meses
        ano, mes_zero = divmod(total, 12)
        mes = mes_zero + 1
        return date(ano, mes, min(valor.day, monthrange(ano, mes)[1]))

    @staticmethod
    def _data_com_dia(competencia: date, dia: int) -> date:
        return date(competencia.year, competencia.month, min(dia, monthrange(competencia.year, competencia.month)[1]))

    @staticmethod
    def _parcela(total: Decimal, quantidade: int, indice: int) -> Decimal:
        valor = (total / quantidade).quantize(CENTAVOS)
        if indice == quantidade - 1:
            return total - valor * (quantidade - 1)
        return valor

    @staticmethod
    def _tipo_conta_do_beneficiario(tipo: str) -> str:
        if tipo == "FUNCIONARIO":
            return TipoBeneficiario.FUNCIONARIO
        if tipo == "ORGAO_PUBLICO":
            return TipoBeneficiario.ORGAO_PUBLICO
        return TipoBeneficiario.OUTRO

    @staticmethod
    def auxiliares(incluir_inativos: bool = False) -> dict:
        cat_qs = CategoriaDespesa.objects.all()
        cc_qs = Setor.objects.filter(is_centro_de_custo=True)
        if not incluir_inativos:
            cat_qs = cat_qs.filter(ativo=True)
            cc_qs = cc_qs.filter(ativo=True)
        return {
            "categorias": list(cat_qs.order_by("nome")),
            "centros_custo": list(cc_qs.order_by("nome")),
        }

    @staticmethod
    def criar_categoria(nome: str) -> CategoriaDespesa:
        nome = nome.strip()
        if CategoriaDespesa.objects.filter(nome__iexact=nome).exists():
            raise ValidationError({"detail": "Esta categoria já está cadastrada."})
        return CategoriaDespesa.objects.create(nome=nome, ativo=True)

    @staticmethod
    def atualizar_categoria(item_id: int, dados: dict) -> CategoriaDespesa:
        item = CategoriaDespesa.objects.filter(id=item_id).first()
        if not item:
            raise NotFound("Categoria não encontrada.")
        if dados.get("nome"):
            nome = dados["nome"].strip()
            if CategoriaDespesa.objects.filter(nome__iexact=nome).exclude(id=item_id).exists():
                raise ValidationError({"detail": "Já existe outra categoria com este nome."})
            item.nome = nome
        if dados.get("ativo") is not None:
            item.ativo = dados["ativo"]
        item.save()
        return item

    @staticmethod
    def criar_centro_custo(nome: str) -> Setor:
        nome = nome.strip()
        existente = Setor.objects.filter(nome__iexact=nome).first()
        if existente:
            if existente.is_centro_de_custo:
                raise ValidationError({"detail": "Este centro de custo já está cadastrado."})
            existente.is_centro_de_custo = True
            existente.ativo = True
            existente.save(update_fields=["is_centro_de_custo", "ativo", "atualizado_em"])
            return existente
        return Setor.objects.create(nome=nome, ativo=True, is_centro_de_custo=True)

    @staticmethod
    def atualizar_centro_custo(item_id: int, dados: dict) -> Setor:
        item = Setor.objects.filter(id=item_id, is_centro_de_custo=True).first()
        if not item:
            raise NotFound("Centro de custo não encontrado.")
        if dados.get("nome"):
            nome = dados["nome"].strip()
            if Setor.objects.filter(nome__iexact=nome).exclude(id=item_id).exists():
                raise ValidationError({"detail": "Já existe outro setor/centro de custo com este nome."})
            item.nome = nome
        if dados.get("ativo") is not None:
            item.ativo = dados["ativo"]
        item.save()
        return item

    def obter(self, conta_id: int, bloquear: bool = False) -> ContaPagar:
        qs = ContaPagar.objects.select_related(
            "categoria",
            "centro_custo",
            "profissional",
            "beneficiario",
            "fornecedor",
        ).prefetch_related("pagamentos", "rateios__centro_custo")
        if bloquear:
            qs = qs.select_for_update()
        conta = qs.filter(id=conta_id).first()
        if not conta:
            raise NotFound("Conta a pagar não encontrada.")
        return conta

    def _aplicar_beneficiario_cadastrado(self, dados: dict):
        ben_id = dados.get("beneficiario_id")
        if not ben_id:
            return
        ben = BeneficiarioFinanceiro.objects.filter(id=ben_id, ativo=True).first()
        if not ben:
            raise NotFound("Beneficiário financeiro ativo não encontrado.")
        dados["tipo_beneficiario"] = self._tipo_conta_do_beneficiario(ben.tipo)
        dados["fornecedor_id"] = None
        dados["profissional_id"] = None
        dados["beneficiario_nome"] = ben.nome
        dados["beneficiario_documento"] = ben.documento

    def _validar_vinculos(self, dados: dict, conta_id: int | None = None):
        checks = (
            (Fornecedor, dados.get("fornecedor_id"), "Fornecedor"),
            (Profissional, dados.get("profissional_id"), "Profissional"),
            (BeneficiarioFinanceiro, dados.get("beneficiario_id"), "Beneficiário"),
            (CategoriaDespesa, dados.get("categoria_id"), "Categoria"),
            (Setor, dados.get("centro_custo_id"), "Centro de custo"),
            (NotaFiscal, dados.get("nota_fiscal_id"), "Nota fiscal"),
            (Boleto, dados.get("boleto_id"), "Boleto"),
        )
        for model_cls, ident, label in checks:
            if ident and not model_cls.objects.filter(id=ident).exists():
                raise NotFound(f"{label} não encontrado.")
        for r in dados.get("rateios") or []:
            if not Setor.objects.filter(id=r["centro_custo_id"], is_centro_de_custo=True).exists():
                raise NotFound("Centro de custo do rateio não encontrado.")
        boleto_id = dados.get("boleto_id")
        if boleto_id and ContaPagar.objects.filter(boleto_id=boleto_id).exclude(id=conta_id or 0).exists():
            raise ValidationError({"detail": "Este boleto já está vinculado a outra conta a pagar."})

        tipo = dados.get("tipo_beneficiario", TipoBeneficiario.OUTRO)
        if tipo == TipoBeneficiario.FORNECEDOR and not dados.get("fornecedor_id"):
            raise ValidationError({"detail": "Selecione o fornecedor beneficiário."})
        if tipo == TipoBeneficiario.PROFISSIONAL and not dados.get("profissional_id"):
            raise ValidationError({"detail": "Selecione o profissional beneficiário."})
        if tipo in (TipoBeneficiario.FUNCIONARIO, TipoBeneficiario.ORGAO_PUBLICO, TipoBeneficiario.OUTRO):
            if not dados.get("beneficiario_id") and not (dados.get("beneficiario_nome") or "").strip():
                raise ValidationError({"detail": "Informe o nome do beneficiário."})

        val_orig = dados.get("valor_original", Decimal("0"))
        desc = dados.get("desconto", Decimal("0"))
        jur = dados.get("juros", Decimal("0"))
        mul = dados.get("multa", Decimal("0"))
        if val_orig - desc + jur + mul <= 0:
            raise ValidationError({"detail": "O valor líquido da conta deve ser maior que zero."})

    def _adicionar_conta(self, values: dict, usuario_id: int, rateios: list[dict], **extra) -> ContaPagar:
        val_liq = values["valor_original"] - values.get("desconto", Decimal("0")) + values.get("juros", Decimal("0")) + values.get("multa", Decimal("0"))
        values["valor_liquido"] = val_liq
        if rateios:
            values["centro_custo_id"] = rateios[0]["centro_custo_id"]
        conta = ContaPagar.objects.create(**values, **extra, criado_por_usuario_id=usuario_id)
        rateios_efetivos = rateios or [{"centro_custo_id": values["centro_custo_id"], "percentual": Decimal("100.0000")}]
        restante = val_liq
        for idx, item in enumerate(rateios_efetivos):
            val = restante if idx == len(rateios_efetivos) - 1 else (val_liq * item["percentual"] / Decimal("100")).quantize(CENTAVOS)
            restante -= val
            ContaPagarRateio.objects.create(
                conta=conta,
                centro_custo_id=item["centro_custo_id"],
                percentual=item["percentual"],
                valor=val,
            )
        return conta

    def criar(self, dados: dict, usuario_id: int) -> ContaPagar:
        with transaction.atomic():
            dados = dict(dados)
            self._aplicar_beneficiario_cadastrado(dados)
            self._validar_vinculos(dados)
            qtd_parcelas = dados.get("quantidade_parcelas", 1)
            intervalo = dados.get("intervalo_meses", 1)
            rateios = dados.get("rateios") or []
            if qtd_parcelas > 1 and dados.get("boleto_id"):
                raise ValidationError({"detail": "Um boleto não pode ser vinculado a várias parcelas."})

            serie_id = str(uuid4()) if qtd_parcelas > 1 else None
            contas = []
            for idx in range(qtd_parcelas):
                valores = {
                    k: v
                    for k, v in dados.items()
                    if k not in {"rateios", "quantidade_parcelas", "intervalo_meses"}
                }
                for campo in ("valor_original", "desconto", "juros", "multa"):
                    valores[campo] = self._parcela(dados.get(campo, Decimal("0")), qtd_parcelas, idx)
                meses = idx * intervalo
                valores["competencia"] = self._adicionar_meses(dados["competencia"], meses)
                valores["data_vencimento"] = self._adicionar_meses(dados["data_vencimento"], meses)
                if dados.get("data_emissao"):
                    valores["data_emissao"] = self._adicionar_meses(dados["data_emissao"], meses)
                if qtd_parcelas > 1:
                    valores["descricao"] = f"{dados['descricao']} ({idx + 1}/{qtd_parcelas})"

                conta = self._adicionar_conta(
                    valores,
                    usuario_id,
                    rateios,
                    serie_id=serie_id,
                    parcela_numero=(idx + 1) if serie_id else None,
                    total_parcelas=qtd_parcelas if serie_id else None,
                )
                contas.append(conta)
            return self.obter(contas[0].id)

    def atualizar(self, conta_id: int, dados: dict) -> ContaPagar:
        with transaction.atomic():
            conta = self.obter(conta_id, bloquear=True)
            if conta.status == StatusContaPagar.CANCELADA:
                raise ValidationError({"detail": "Uma conta cancelada não pode ser editada."})
            values = dict(dados)
            novos_rateios = values.pop("rateios", None)
            values.pop("quantidade_parcelas", None)
            values.pop("intervalo_meses", None)

            pagamentos_ativos = [p for p in conta.pagamentos.all() if not p.estornado]
            if pagamentos_ativos and "boleto_id" in values and values["boleto_id"] != conta.boleto_id:
                raise ValidationError({"detail": "O boleto de uma conta com pagamentos não pode ser alterado."})

            atuais = {
                campo: getattr(conta, campo)
                for campo in (
                    "descricao", "tipo_beneficiario", "fornecedor_id", "profissional_id", "beneficiario_id",
                    "beneficiario_nome", "beneficiario_documento", "categoria_id", "centro_custo_id",
                    "nota_fiscal_id", "boleto_id", "numero_documento", "competencia", "data_emissao",
                    "data_vencimento", "valor_original", "desconto", "juros", "multa", "status", "observacoes",
                )
            }
            atuais.update(values)
            if atuais["tipo_beneficiario"] == TipoBeneficiario.FORNECEDOR:
                atuais["profissional_id"] = None
                atuais["beneficiario_id"] = None
                forn = Fornecedor.objects.filter(id=atuais["fornecedor_id"]).first() if atuais["fornecedor_id"] else None
                if forn:
                    atuais["beneficiario_nome"] = forn.nome_fantasia or forn.razao_social
                    atuais["beneficiario_documento"] = forn.cnpj
            elif atuais["tipo_beneficiario"] == TipoBeneficiario.PROFISSIONAL:
                atuais["fornecedor_id"] = None
                atuais["beneficiario_id"] = None
                prof = Profissional.objects.filter(id=atuais["profissional_id"]).first() if atuais["profissional_id"] else None
                if prof:
                    atuais["beneficiario_nome"] = prof.nome
                    atuais["beneficiario_documento"] = prof.cpf
            else:
                atuais["fornecedor_id"] = None
                atuais["profissional_id"] = None
                if "beneficiario_id" in values and atuais["beneficiario_id"]:
                    ben = BeneficiarioFinanceiro.objects.filter(id=atuais["beneficiario_id"], ativo=True).first()
                    if not ben:
                        raise NotFound("Beneficiário financeiro ativo não encontrado.")
                    atuais["tipo_beneficiario"] = self._tipo_conta_do_beneficiario(ben.tipo)
                    atuais["beneficiario_nome"] = ben.nome
                    atuais["beneficiario_documento"] = ben.documento

            for campo in ("tipo_beneficiario", "fornecedor_id", "profissional_id", "beneficiario_id", "beneficiario_nome", "beneficiario_documento"):
                values[campo] = atuais[campo]

            rateios_payload = novos_rateios if novos_rateios is not None else [
                {"centro_custo_id": r.centro_custo_id, "percentual": r.percentual}
                for r in conta.rateios.all()
            ]
            atuais["rateios"] = rateios_payload
            self._validar_vinculos(atuais, conta_id=conta.id)

            novo_liquido = atuais["valor_original"] - atuais["desconto"] + atuais["juros"] + atuais["multa"]
            total_pago = sum((p.valor for p in pagamentos_ativos), Decimal("0"))
            if novo_liquido < total_pago:
                raise ValidationError({"detail": "O novo valor líquido não pode ser menor que o total já pago."})

            for campo, valor in values.items():
                setattr(conta, campo, valor)
            conta.valor_liquido = novo_liquido
            conta.save()

            if novos_rateios is not None:
                conta.rateios.all().delete()
                conta.centro_custo_id = novos_rateios[0]["centro_custo_id"]
                conta.save(update_fields=["centro_custo_id"])
                restante = conta.valor_liquido
                for idx, item in enumerate(novos_rateios):
                    val = restante if idx == len(novos_rateios) - 1 else (conta.valor_liquido * item["percentual"] / Decimal("100")).quantize(CENTAVOS)
                    restante -= val
                    ContaPagarRateio.objects.create(
                        conta=conta,
                        centro_custo_id=item["centro_custo_id"],
                        percentual=item["percentual"],
                        valor=val,
                    )

            self._recalcular_status_e_documentos(conta)
            return self.obter(conta.id)

    def cancelar(self, conta_id: int) -> ContaPagar:
        with transaction.atomic():
            conta = self.obter(conta_id, bloquear=True)
            if conta.status == StatusContaPagar.CANCELADA:
                return conta
            if any(not p.estornado for p in conta.pagamentos.all()) or conta.status in (StatusContaPagar.PARCIALMENTE_PAGA, StatusContaPagar.PAGA):
                raise ValidationError({"detail": "Uma conta com pagamentos não pode ser cancelada."})
            conta.status = StatusContaPagar.CANCELADA
            conta.save(update_fields=["status", "atualizado_em"])
            if conta.boleto_id:
                boleto = Boleto.objects.filter(id=conta.boleto_id).first()
                if boleto and boleto.status != StatusBoleto.PAGO:
                    boleto.status = StatusBoleto.CANCELADO
                    boleto.save(update_fields=["status", "atualizado_em"])
            return self.obter(conta_id)

    def excluir(self, conta_id: int):
        with transaction.atomic():
            conta = self.obter(conta_id, bloquear=True)
            if conta.pagamentos.exists():
                raise ValidationError({"detail": "Uma conta com pagamentos não pode ser excluída."})
            if conta.status not in (StatusContaPagar.RASCUNHO, StatusContaPagar.CANCELADA):
                raise ValidationError({"detail": "Cancele a conta antes de excluí-la."})
            conta.delete()

    def pagar(self, conta_id: int, dados: dict, usuario_id: int, comprovante=None) -> ContaPagar:
        with transaction.atomic():
            conta = self.obter(conta_id, bloquear=True)
            if conta.status in (StatusContaPagar.CANCELADA, StatusContaPagar.PAGA):
                raise ValidationError({"detail": "Esta conta não aceita novos pagamentos."})
            if conta.boleto_id:
                boleto_atual = Boleto.objects.filter(id=conta.boleto_id).first()
                if boleto_atual and boleto_atual.status == StatusBoleto.CANCELADO:
                    raise ValidationError({"detail": "O boleto vinculado está cancelado."})
            if dados["valor"] > conta.saldo_aberto:
                raise ValidationError({"detail": "O pagamento não pode exceder o saldo em aberto."})

            pagamento = PagamentoContaPagar(
                conta=conta,
                criado_por_usuario_id=usuario_id,
                **dados,
            )
            boleto = Boleto.objects.filter(id=conta.boleto_id).first() if conta.boleto_id else None
            if comprovante:
                meta_conta = self.attachments.save(comprovante, "comprovantes_contas_pagar")
                self._aplicar_metadata_comprovante(pagamento, meta_conta)
                if boleto and conta.valor_pago + dados["valor"] == conta.valor_liquido:
                    meta_boleto = self.attachments.save(comprovante, "comprovantes_boletos")
                    self._aplicar_metadata_comprovante(boleto, meta_boleto)
                    boleto.save()
            pagamento.save()
            self._recalcular_status_e_documentos(conta)
            return self.obter(conta_id)

    def estornar_pagamento(self, conta_id: int, pagamento_id: int, motivo: str, usuario_id: int) -> ContaPagar:
        with transaction.atomic():
            conta = self.obter(conta_id, bloquear=True)
            pagamento = conta.pagamentos.filter(id=pagamento_id).first()
            if not pagamento:
                raise NotFound("Pagamento não encontrado.")
            if pagamento.estornado:
                raise ValidationError({"detail": "Este pagamento já foi estornado."})
            if conta.pagamentos.filter(pagamento_origem_id=pagamento.id).exists():
                raise ValidationError({"detail": "Este pagamento já possui uma correção vinculada."})
            pagamento.estornado = True
            pagamento.estornado_em = timezone.now()
            pagamento.estornado_por_usuario_id = usuario_id
            pagamento.motivo_estorno = motivo.strip()
            pagamento.save()
            self._recalcular_status_e_documentos(conta)
            return self.obter(conta_id)

    def corrigir_pagamento(self, conta_id: int, pagamento_id: int, dados: dict, usuario_id: int, comprovante=None) -> ContaPagar:
        with transaction.atomic():
            conta = self.obter(conta_id, bloquear=True)
            original = conta.pagamentos.filter(id=pagamento_id).first()
            if not original:
                raise NotFound("Pagamento não encontrado.")
            if original.estornado:
                raise ValidationError({"detail": "Um pagamento estornado não pode ser corrigido novamente."})
            if conta.pagamentos.filter(pagamento_origem_id=original.id).exists():
                raise ValidationError({"detail": "Este pagamento já possui uma correção vinculada."})

            pagamentos_ativos = [p for p in conta.pagamentos.all() if not p.estornado and p.id != original.id]
            total_sem_original = sum((p.valor for p in pagamentos_ativos), Decimal("0"))
            if total_sem_original + dados["valor"] > conta.valor_liquido:
                raise ValidationError({"detail": "O pagamento corrigido não pode exceder o saldo da conta."})

            original.estornado = True
            original.estornado_em = timezone.now()
            original.estornado_por_usuario_id = usuario_id
            original.motivo_estorno = dados["motivo"].strip()
            original.save()

            values = {k: v for k, v in dados.items() if k != "motivo"}
            novo = PagamentoContaPagar(
                conta=conta,
                criado_por_usuario_id=usuario_id,
                pagamento_origem=original,
                **values,
            )
            if comprovante:
                meta_conta = self.attachments.save(comprovante, "comprovantes_contas_pagar")
                self._aplicar_metadata_comprovante(novo, meta_conta)
            novo.save()
            self._recalcular_status_e_documentos(conta)
            return self.obter(conta_id)

    def _recalcular_status_e_documentos(self, conta: ContaPagar):
        ativos = list(conta.pagamentos.filter(estornado=False))
        total = sum((p.valor for p in ativos), Decimal("0"))
        conta.status = (
            StatusContaPagar.PAGA
            if total == conta.valor_liquido
            else StatusContaPagar.PARCIALMENTE_PAGA
            if total > 0
            else StatusContaPagar.PENDENTE
        )
        conta.save(update_fields=["status", "atualizado_em"])

        if not conta.boleto_id:
            return
        boleto = Boleto.objects.filter(id=conta.boleto_id).first()
        if not boleto or boleto.status == StatusBoleto.CANCELADO:
            return
        boleto.nota_fiscal_id = conta.nota_fiscal_id
        boleto.fornecedor_id = conta.fornecedor_id
        boleto.beneficiario_id = conta.beneficiario_id
        boleto.numero_documento = conta.numero_documento or boleto.numero_documento
        boleto.beneficiario_nome = conta.beneficiario_nome or boleto.beneficiario_nome
        boleto.beneficiario_cnpj_cpf = conta.beneficiario_documento
        boleto.data_emissao = conta.data_emissao
        boleto.data_vencimento = conta.data_vencimento
        boleto.valor = conta.valor_original
        boleto.desconto = conta.desconto
        boleto.juros = conta.juros
        boleto.multa = conta.multa
        if conta.status == StatusContaPagar.PAGA:
            ultimo = max(ativos, key=lambda item: (item.data_pagamento, item.id or 0))
            boleto.status = StatusBoleto.PAGO
            boleto.data_pagamento = ultimo.data_pagamento
            boleto.valor_pago = total
        else:
            boleto.status = StatusBoleto.VENCIDO if boleto.data_vencimento < date.today() else StatusBoleto.PENDENTE
            ultimo = max(ativos, key=lambda item: (item.data_pagamento, item.id or 0)) if ativos else None
            boleto.data_pagamento = ultimo.data_pagamento if ultimo else None
            boleto.valor_pago = total if total > 0 else None
        boleto.save()
        FinanceiroDocumentoService._sincronizar_status_nota(boleto.nota_fiscal_id)

    @staticmethod
    def _aplicar_metadata_comprovante(entidade, metadata: dict):
        entidade.comprovante_nome_original = metadata["anexo_nome_original"]
        entidade.comprovante_nome_armazenado = metadata["anexo_nome_armazenado"]
        entidade.comprovante_mime_type = metadata["anexo_mime_type"]
        entidade.comprovante_tamanho = metadata["anexo_tamanho"]

    # --- Recorrências ---
    def obter_recorrencia(self, recorrencia_id: int) -> RecorrenciaContaPagar:
        rec = (
            RecorrenciaContaPagar.objects.select_related(
                "categoria", "centro_custo", "profissional", "beneficiario", "fornecedor"
            )
            .filter(id=recorrencia_id)
            .first()
        )
        if not rec:
            raise NotFound("Recorrência não encontrada.")
        return rec

    def listar_recorrencias(self, ativo: bool | None = None):
        qs = RecorrenciaContaPagar.objects.select_related(
            "categoria", "centro_custo", "profissional", "beneficiario", "fornecedor"
        )
        if ativo is not None:
            qs = qs.filter(ativo=ativo)
        return qs.order_by("descricao")

    def criar_recorrencia(self, dados: dict, usuario_id: int) -> RecorrenciaContaPagar:
        with transaction.atomic():
            dados = dict(dados)
            self._aplicar_beneficiario_cadastrado(dados)
            if dados.get("data_fim") and dados["data_fim"] < dados["data_inicio"]:
                raise ValidationError({"detail": "A data final deve ser posterior à data inicial."})
            dados["proxima_competencia"] = dados["data_inicio"].replace(day=1)
            rec = RecorrenciaContaPagar.objects.create(**dados, criado_por_usuario_id=usuario_id)
            return self.obter_recorrencia(rec.id)

    def atualizar_recorrencia_status(self, recorrencia_id: int, ativo: bool) -> RecorrenciaContaPagar:
        rec = self.obter_recorrencia(recorrencia_id)
        rec.ativo = ativo
        rec.save(update_fields=["ativo"])
        return self.obter_recorrencia(recorrencia_id)

    def editar_recorrencia(self, recorrencia_id: int, dados: dict) -> RecorrenciaContaPagar:
        with transaction.atomic():
            rec = self.obter_recorrencia(recorrencia_id)
            values = dict(dados)
            if "beneficiario_id" in values and values["beneficiario_id"]:
                ben = BeneficiarioFinanceiro.objects.filter(id=values["beneficiario_id"], ativo=True).first()
                if not ben:
                    raise NotFound("Beneficiário financeiro ativo não encontrado.")
                values["tipo_beneficiario"] = self._tipo_conta_do_beneficiario(ben.tipo)
                values["beneficiario_nome"] = ben.nome
                values["beneficiario_documento"] = ben.documento
            for k, v in values.items():
                setattr(rec, k, v)
            if rec.data_fim and rec.proxima_competencia > rec.data_fim.replace(day=1):
                rec.ativo = False
            rec.save()
            return self.obter_recorrencia(recorrencia_id)

    @staticmethod
    def _problemas_recorrencia(regra: RecorrenciaContaPagar) -> list[str]:
        problemas = []
        if not regra.categoria or not regra.categoria.ativo:
            problemas.append("A categoria da despesa está ausente ou inativa.")
        if not regra.centro_custo or not regra.centro_custo.ativo:
            problemas.append("O centro de custo está ausente ou inativo.")
        if regra.tipo_beneficiario == TipoBeneficiario.FORNECEDOR and not regra.fornecedor:
            problemas.append("O fornecedor configurado não existe mais.")
        elif regra.tipo_beneficiario == TipoBeneficiario.PROFISSIONAL and not regra.profissional:
            problemas.append("O profissional configurado não existe mais.")
        elif regra.tipo_beneficiario not in (TipoBeneficiario.FORNECEDOR, TipoBeneficiario.PROFISSIONAL) and not regra.beneficiario_nome:
            problemas.append("O beneficiário não foi informado.")
        if regra.beneficiario_id and (not regra.beneficiario or not regra.beneficiario.ativo):
            problemas.append("O beneficiário cadastrado está ausente ou inativo.")
        if not regra.valor or regra.valor <= 0:
            problemas.append("O valor da recorrência é inválido.")
        if not regra.periodicidade_meses or regra.periodicidade_meses < 1:
            problemas.append("A periodicidade da recorrência é inválida.")
        if not regra.dia_vencimento or not 1 <= regra.dia_vencimento <= 31:
            problemas.append("O dia de vencimento é inválido.")
        return problemas

    @classmethod
    def _dados_conta_recorrente(cls, regra: RecorrenciaContaPagar, competencia: date) -> dict:
        return {
            "descricao": regra.descricao,
            "tipo_beneficiario": regra.tipo_beneficiario,
            "fornecedor_id": regra.fornecedor_id,
            "profissional_id": regra.profissional_id,
            "beneficiario_id": regra.beneficiario_id,
            "beneficiario_nome": regra.beneficiario_nome,
            "beneficiario_documento": regra.beneficiario_documento,
            "categoria_id": regra.categoria_id,
            "centro_custo_id": regra.centro_custo_id,
            "competencia": competencia,
            "data_emissao": date.today(),
            "data_vencimento": cls._data_com_dia(competencia, regra.dia_vencimento),
            "valor_original": regra.valor,
            "desconto": Decimal("0.00"),
            "juros": Decimal("0.00"),
            "multa": Decimal("0.00"),
            "status": StatusContaPagar.PENDENTE,
            "observacoes": regra.observacoes,
        }

    def _reativar_conta_gerada(self, conta: ContaPagar, values: dict) -> ContaPagar:
        values["valor_liquido"] = values["valor_original"] - values["desconto"] + values["juros"] + values["multa"]
        for campo, valor in values.items():
            setattr(conta, campo, valor)
        conta.save()
        conta.rateios.all().delete()
        ContaPagarRateio.objects.create(
            conta=conta,
            centro_custo_id=values["centro_custo_id"],
            percentual=Decimal("100.0000"),
            valor=values["valor_liquido"],
        )
        return conta

    def gerar_recorrencias(self, ate_competencia: date, usuario_id: int | None, reativar_canceladas: bool = False) -> dict:
        limite = ate_competencia.replace(day=1)
        regras = list(
            RecorrenciaContaPagar.objects.select_related(
                "categoria", "centro_custo", "fornecedor", "profissional", "beneficiario"
            ).filter(
                Q(ativo=True, proxima_competencia__lte=limite)
                | Q(contas__status=StatusContaPagar.CANCELADA, contas__competencia__lte=limite)
            ).distinct()
        )
        novas = 0
        reativadas = 0
        alertas = []
        falhas = []

        for regra in regras:
            problemas = self._problemas_recorrencia(regra)
            if problemas:
                for msg in problemas:
                    alertas.append({
                        "recorrencia_id": regra.id,
                        "descricao": regra.descricao,
                        "competencia": regra.proxima_competencia.isoformat(),
                        "tipo": "CONFIGURACAO_INVALIDA",
                        "mensagem": msg,
                    })
                continue
            if regra.ativo and regra.proxima_competencia < limite:
                alertas.append({
                    "recorrencia_id": regra.id,
                    "descricao": regra.descricao,
                    "competencia": regra.proxima_competencia.isoformat(),
                    "tipo": "RECORRENCIA_ATRASADA",
                    "mensagem": "A recorrência estava com competências anteriores pendentes e foi processada.",
                })
            try:
                with transaction.atomic():
                    novas_regra = 0
                    reativadas_regra = 0
                    deve_reativar = reativar_canceladas or regra.reativar_canceladas_automaticamente
                    if deve_reativar:
                        canceladas = list(
                            ContaPagar.objects.select_for_update().filter(
                                recorrencia_id=regra.id,
                                status=StatusContaPagar.CANCELADA,
                                competencia__lte=limite,
                            ).order_by("competencia")
                        )
                        for c_canc in canceladas:
                            self._reativar_conta_gerada(c_canc, self._dados_conta_recorrente(regra, c_canc.competencia))
                            reativadas_regra += 1

                    if regra.ativo:
                        comp = regra.proxima_competencia
                        while comp <= limite and (not regra.data_fim or comp <= regra.data_fim.replace(day=1)):
                            if not ContaPagar.objects.filter(recorrencia_id=regra.id, competencia=comp).exists():
                                self._adicionar_conta(
                                    self._dados_conta_recorrente(regra, comp),
                                    usuario_id or regra.criado_por_usuario_id,
                                    [],
                                    recorrencia_id=regra.id,
                                )
                                novas_regra += 1
                            comp = self._adicionar_meses(comp, regra.periodicidade_meses).replace(day=1)
                        regra.proxima_competencia = comp
                        if regra.data_fim and comp > regra.data_fim.replace(day=1):
                            regra.ativo = False
                        regra.save()
                    novas += novas_regra
                    reativadas += reativadas_regra
            except Exception as exc:
                falhas.append({
                    "recorrencia_id": regra.id,
                    "descricao": regra.descricao,
                    "competencia": regra.proxima_competencia.isoformat(),
                    "tipo": "FALHA",
                    "mensagem": str(exc)[:500],
                })

        return {
            "geradas": novas + reativadas,
            "contas_geradas": novas,
            "contas_reativadas": reativadas,
            "ate_competencia": limite,
            "alertas": alertas,
            "falhas": falhas,
        }

    # --- Contratos Profissionais e Apuração de Honorários ---
    def obter_contrato(self, contrato_id: int, bloquear: bool = False) -> ContratoProfissional:
        qs = ContratoProfissional.objects.select_related("profissional", "categoria", "centro_custo")
        if bloquear:
            qs = qs.select_for_update()
        contrato = qs.filter(id=contrato_id).first()
        if not contrato:
            raise NotFound("Contrato profissional não encontrado.")
        return contrato

    def listar_contratos(self, ativo: bool | None = None):
        qs = ContratoProfissional.objects.select_related("profissional", "categoria", "centro_custo")
        if ativo is not None:
            qs = qs.filter(ativo=ativo)
        return qs.order_by("-data_inicio")

    def criar_contrato(self, dados: dict, usuario_id: int) -> ContratoProfissional:
        with transaction.atomic():
            prof = Profissional.objects.filter(id=dados["profissional_id"]).first()
            if not prof:
                raise NotFound("Profissional não encontrado.")
            if prof.tipo_de_profissional != TipoProfissional.MEDICO:
                raise ValidationError({"detail": "A apuração por consultas está disponível apenas para profissionais médicos."})
            if not CategoriaDespesa.objects.filter(id=dados["categoria_id"]).exists() or not Setor.objects.filter(id=dados["centro_custo_id"], is_centro_de_custo=True).exists():
                raise NotFound("Categoria ou centro de custo não encontrado.")
            if dados.get("data_fim") and dados["data_fim"] < dados["data_inicio"]:
                raise ValidationError({"detail": "A data final deve ser posterior à data inicial."})

            fim = dados.get("data_fim") or date.max
            conflito = ContratoProfissional.objects.filter(
                profissional_id=prof.id,
                data_inicio__lte=fim,
            ).filter(Q(data_fim__isnull=True) | Q(data_fim__gte=dados["data_inicio"])).exists()
            if conflito:
                raise ValidationError({"detail": "Já existe um contrato deste profissional no período informado."})

            contrato = ContratoProfissional.objects.create(**dados, criado_por_usuario_id=usuario_id)
            return self.obter_contrato(contrato.id)

    def atualizar_contrato(self, contrato_id: int, dados: dict) -> ContratoProfissional:
        with transaction.atomic():
            contrato = self.obter_contrato(contrato_id, bloquear=True)
            if "categoria_id" in dados and not CategoriaDespesa.objects.filter(id=dados["categoria_id"]).exists():
                raise NotFound("Categoria não encontrada.")
            if "centro_custo_id" in dados and not Setor.objects.filter(id=dados["centro_custo_id"], is_centro_de_custo=True).exists():
                raise NotFound("Centro de custo não encontrado.")
            if dados.get("data_fim") and dados["data_fim"] < contrato.data_inicio:
                raise ValidationError({"detail": "A data final deve ser posterior à data inicial."})
            for k, v in dados.items():
                setattr(contrato, k, v)
            contrato.save()
            return self.obter_contrato(contrato.id)

    def apurar_contrato(self, contrato_id: int, competencia: date, descontos: Decimal, acrescimos: Decimal, usuario_id: int) -> ApuracaoContratoProfissional:
        with transaction.atomic():
            contrato = self.obter_contrato(contrato_id, bloquear=True)
            competencia = competencia.replace(day=1)
            periodo_fim_exclusivo = self._adicionar_meses(competencia, 1)
            periodo_fim = date.fromordinal(periodo_fim_exclusivo.toordinal() - 1)

            if not contrato.ativo or contrato.data_inicio > periodo_fim or (contrato.data_fim and contrato.data_fim < competencia):
                raise ValidationError({"detail": "O contrato não está vigente nesta competência."})

            existente = ApuracaoContratoProfissional.objects.select_related("conta_pagar").filter(
                contrato_id=contrato.id,
                competencia=competencia,
            ).first()
            conta_cancelada = None
            if existente:
                if existente.conta_pagar.status != StatusContaPagar.CANCELADA:
                    raise ValidationError({"detail": "Esta competência já foi apurada para o contrato."})
                conta_cancelada = existente.conta_pagar

            pendentes_qs = Atendimento.objects.filter(
                profissional_id=contrato.profissional_id,
                status__in=[StatusAtendimento.ATENDIMENTO_FINALIZADO, StatusAtendimento.FATURAMENTO_PENDENTE],
                data_termino__date__gte=competencia,
                data_termino__date__lt=periodo_fim_exclusivo,
            ).order_by("data_termino", "id")

            qtd_pendentes = pendentes_qs.count()
            if qtd_pendentes:
                fichas = list(pendentes_qs.values_list("num_ficha", flat=True)[:10])
                lista_fichas = ", ".join(str(f) for f in fichas)
                complemento = "" if qtd_pendentes <= 10 else f" e mais {qtd_pendentes - 10}"
                raise ValidationError({
                    "detail": (
                        f"Não é possível gerar os honorários: existem {qtd_pendentes} atendimento(s) "
                        f"da competência aguardando faturamento. Ficha(s): {lista_fichas}{complemento}."
                    )
                })

            quantidade_consultas = Atendimento.objects.filter(
                profissional_id=contrato.profissional_id,
                status=StatusAtendimento.FATURAMENTO_FINALIZADO,
                data_termino__date__gte=competencia,
                data_termino__date__lt=periodo_fim_exclusivo,
            ).count()

            quantidade_procedimentos = Decimal("0.00")
            valor_procedimentos = Decimal("0.00")
            if contrato.incluir_procedimentos:
                agg = FaturamentoAtendimentoItem.objects.filter(
                    profissional_id=contrato.profissional_id,
                    faturamento__competencia=competencia,
                    faturamento__atendimento__status=StatusAtendimento.FATURAMENTO_FINALIZADO,
                ).aggregate(
                    qtd=Sum("quantidade"),
                    tot=Sum("valor_total"),
                )
                quantidade_procedimentos = agg["qtd"] or Decimal("0.00")
                valor_procedimentos = agg["tot"] or Decimal("0.00")

            if quantidade_consultas == 0 and valor_procedimentos == 0:
                raise ValidationError({"detail": "Nenhuma consulta ou procedimento faturado foi encontrado nesta competência."})

            valor_consultas = contrato.valor_por_consulta * quantidade_consultas
            valor_bruto = valor_consultas + valor_procedimentos
            valor_liquido = valor_bruto - descontos + acrescimos
            if valor_liquido <= 0:
                raise ValidationError({"detail": "O valor líquido da apuração deve ser maior que zero."})

            mes_vencimento = self._adicionar_meses(competencia, contrato.meses_apos_competencia)
            vencimento = self._data_com_dia(mes_vencimento, contrato.dia_vencimento)
            valores_conta = {
                "descricao": f"Honorários médicos - {contrato.profissional.nome} - {competencia.strftime('%m/%Y')}",
                "tipo_beneficiario": TipoBeneficiario.PROFISSIONAL,
                "profissional_id": contrato.profissional_id,
                "beneficiario_nome": contrato.profissional.nome,
                "beneficiario_documento": contrato.profissional.cpf,
                "categoria_id": contrato.categoria_id,
                "centro_custo_id": contrato.centro_custo_id,
                "competencia": competencia,
                "data_emissao": date.today(),
                "data_vencimento": vencimento,
                "valor_original": valor_bruto,
                "desconto": descontos,
                "juros": Decimal("0.00"),
                "multa": acrescimos,
                "status": StatusContaPagar.PENDENTE,
                "observacoes": (
                    f"Apuração automática: {quantidade_consultas} consulta(s) = {valor_consultas:.2f}; "
                    f"{quantidade_procedimentos:.2f} procedimento(s) = {valor_procedimentos:.2f}."
                ),
            }

            if conta_cancelada:
                conta = self._reativar_conta_gerada(conta_cancelada, valores_conta)
                apuracao = existente
                apuracao.periodo_inicio = competencia
                apuracao.periodo_fim = periodo_fim
                apuracao.quantidade_consultas = quantidade_consultas
                apuracao.quantidade_procedimentos = quantidade_procedimentos
                apuracao.valor_unitario = contrato.valor_por_consulta
                apuracao.valor_procedimentos = valor_procedimentos
                apuracao.valor_bruto = valor_bruto
                apuracao.descontos = descontos
                apuracao.acrescimos = acrescimos
                apuracao.valor_liquido = valor_liquido
                apuracao.save()
            else:
                conta = self._adicionar_conta(valores_conta, usuario_id, [])
                apuracao = ApuracaoContratoProfissional.objects.create(
                    contrato=contrato,
                    competencia=competencia,
                    periodo_inicio=competencia,
                    periodo_fim=periodo_fim,
                    quantidade_consultas=quantidade_consultas,
                    quantidade_procedimentos=quantidade_procedimentos,
                    valor_unitario=contrato.valor_por_consulta,
                    valor_procedimentos=valor_procedimentos,
                    valor_bruto=valor_bruto,
                    descontos=descontos,
                    acrescimos=acrescimos,
                    valor_liquido=valor_liquido,
                    conta_pagar=conta,
                    criado_por_usuario_id=usuario_id,
                )
            return ApuracaoContratoProfissional.objects.select_related("conta_pagar").get(id=apuracao.id)

    def listar_apuracoes(self, contrato_id: int):
        self.obter_contrato(contrato_id)
        return (
            ApuracaoContratoProfissional.objects.select_related("conta_pagar")
            .filter(contrato_id=contrato_id)
            .order_by("-competencia")
        )

    def cancelar_apuracao_contrato(self, contrato_id: int, apuracao_id: int) -> ApuracaoContratoProfissional:
        self.obter_contrato(contrato_id)
        apuracao = (
            ApuracaoContratoProfissional.objects.select_related("conta_pagar")
            .filter(id=apuracao_id, contrato_id=contrato_id)
            .first()
        )
        if not apuracao:
            raise NotFound("Apuração do contrato não encontrada.")
        self.cancelar(apuracao.conta_pagar_id)
        return ApuracaoContratoProfissional.objects.select_related("conta_pagar").get(id=apuracao.id)


class RecorrenciaAutomaticaService:
    def __init__(self):
        self.conta_service = ContaPagarService()

    def executar(self, data_referencia: date | None = None, forcar: bool = False) -> dict:
        referencia = data_referencia or timezone.localdate()
        execucao = ExecucaoRecorrenciasFinanceiras.objects.filter(data_referencia=referencia).first()
        if execucao and not forcar:
            return self._resultado_execucao(execucao, ignorada=True)

        if not execucao:
            try:
                execucao = ExecucaoRecorrenciasFinanceiras.objects.create(
                    data_referencia=referencia,
                    status="EXECUTANDO",
                )
            except IntegrityError:
                execucao = ExecucaoRecorrenciasFinanceiras.objects.filter(data_referencia=referencia).first()
                return self._resultado_execucao(execucao, ignorada=True)
        else:
            execucao.status = "EXECUTANDO"
            execucao.iniciado_em = timezone.now()
            execucao.finalizado_em = None
            execucao.detalhes = None
            execucao.save()

        try:
            resultado = self.conta_service.gerar_recorrencias(
                referencia.replace(day=1),
                usuario_id=None,
            )
            execucao.contas_geradas = resultado["contas_geradas"]
            execucao.contas_reativadas = resultado["contas_reativadas"]
            execucao.quantidade_alertas = len(resultado["alertas"])
            execucao.quantidade_falhas = len(resultado["falhas"])
            execucao.detalhes = json.dumps(
                {"alertas": resultado["alertas"], "falhas": resultado["falhas"]},
                ensure_ascii=False,
            )
            if resultado["falhas"]:
                execucao.status = "PARCIAL"
            elif resultado["alertas"]:
                execucao.status = "ALERTA"
            elif resultado["geradas"]:
                execucao.status = "SUCESSO"
            else:
                execucao.status = "SEM_ALTERACOES"
        except Exception as exc:
            execucao.status = "FALHA"
            execucao.quantidade_falhas = 1
            execucao.detalhes = json.dumps(
                {"alertas": [], "falhas": [{"tipo": "FALHA_GERAL", "mensagem": str(exc)[:1000]}]},
                ensure_ascii=False,
            )
        execucao.finalizado_em = timezone.now()
        execucao.save()
        return self._resultado_execucao(execucao)

    @staticmethod
    def listar_execucoes(limite: int = 15):
        return ExecucaoRecorrenciasFinanceiras.objects.order_by("-data_referencia")[:limite]

    def listar_alertas(self, referencia: date | None = None) -> list[dict]:
        competencia_atual = (referencia or timezone.localdate()).replace(day=1)
        regras = (
            RecorrenciaContaPagar.objects.select_related(
                "categoria", "centro_custo", "fornecedor", "profissional", "beneficiario"
            )
            .filter(ativo=True, proxima_competencia__lte=competencia_atual)
            .order_by("proxima_competencia")
        )
        alertas = []
        for regra in regras:
            problemas = self.conta_service._problemas_recorrencia(regra)
            if regra.proxima_competencia < competencia_atual:
                problemas.insert(0, "Existem competências vencidas ainda não geradas.")
            for msg in problemas:
                alertas.append({
                    "recorrencia_id": regra.id,
                    "descricao": regra.descricao,
                    "competencia": regra.proxima_competencia,
                    "tipo": "RECORRENCIA_ATRASADA" if "vencidas" in msg else "CONFIGURACAO_INVALIDA",
                    "mensagem": msg,
                })
        return alertas

    @staticmethod
    def _resultado_execucao(execucao: ExecucaoRecorrenciasFinanceiras | None, ignorada: bool = False) -> dict:
        if not execucao:
            return {"ignorada": True, "status": "NAO_ENCONTRADA"}
        return {
            "id": execucao.id,
            "data_referencia": execucao.data_referencia,
            "status": execucao.status,
            "contas_geradas": execucao.contas_geradas,
            "contas_reativadas": execucao.contas_reativadas,
            "quantidade_alertas": execucao.quantidade_alertas,
            "quantidade_falhas": execucao.quantidade_falhas,
            "detalhes": execucao.detalhes,
            "iniciado_em": execucao.iniciado_em,
            "finalizado_em": execucao.finalizado_em,
            "ignorada": ignorada,
        }


# ==========================================
# Serviço de Faturamento de Atendimentos
# ==========================================

class FaturamentoService:
    @staticmethod
    def _carregar_atendimento(atendimento_id: int) -> Atendimento | None:
        return (
            Atendimento.objects.select_related("paciente", "profissional", "faturamento")
            .prefetch_related("procedimentos_vinculados__procedimento", "faturamento__itens")
            .filter(id=atendimento_id)
            .first()
        )

    @staticmethod
    def _competencia_padrao(atendimento: Atendimento) -> date:
        referencia = atendimento.data_termino.date() if atendimento.data_termino else date.today()
        return referencia.replace(day=1)

    @classmethod
    def _mapear(cls, atendimento: Atendimento) -> dict:
        faturamento = getattr(atendimento, "faturamento", None)
        if faturamento:
            itens = [
                {
                    "id": item.id,
                    "procedimento_id": item.procedimento_id,
                    "profissional_id": item.profissional_id,
                    "codigo_procedimento": item.codigo_procedimento,
                    "descricao": item.descricao,
                    "quantidade": item.quantidade,
                    "valor_unitario": item.valor_unitario,
                    "valor_total": item.valor_total,
                    "origem": item.origem,
                    "observacoes": item.observacoes,
                }
                for item in faturamento.itens.all()
            ]
            competencia = faturamento.competencia
            valor_total = faturamento.valor_total
        else:
            itens = [
                {
                    "id": None,
                    "procedimento_id": vinc.procedimento_id,
                    "profissional_id": atendimento.profissional_id,
                    "codigo_procedimento": vinc.procedimento.codigo,
                    "descricao": vinc.procedimento.nome,
                    "quantidade": Decimal("1.00"),
                    "valor_unitario": vinc.procedimento.valor,
                    "valor_total": vinc.procedimento.valor,
                    "origem": "CLINICO",
                    "observacoes": vinc.observacoes,
                }
                for vinc in atendimento.procedimentos_vinculados.all()
            ]
            competencia = cls._competencia_padrao(atendimento)
            valor_total = sum((i["valor_total"] for i in itens), Decimal("0.00"))

        return {
            "atendimento_id": atendimento.id,
            "num_ficha": atendimento.num_ficha,
            "status": atendimento.status,
            "paciente_id": atendimento.paciente_id,
            "paciente_nome": atendimento.paciente.nome,
            "profissional_id": atendimento.profissional_id,
            "profissional_nome": atendimento.profissional.nome,
            "data_termino": atendimento.data_termino,
            "competencia": competencia,
            "valor_total": valor_total,
            "observacoes": faturamento.observacoes if faturamento else None,
            "fechado_em": faturamento.fechado_em if faturamento else None,
            "itens": itens,
        }

    @classmethod
    def obter_ficha(cls, atendimento_id: int) -> dict:
        atendimento = cls._carregar_atendimento(atendimento_id)
        if not atendimento:
            raise NotFound("Atendimento não encontrado.")
        if atendimento.status not in {
            StatusAtendimento.ATENDIMENTO_FINALIZADO,
            StatusAtendimento.FATURAMENTO_PENDENTE,
            StatusAtendimento.FATURAMENTO_FINALIZADO,
        }:
            raise ConflictError("A ficha ainda não foi concluída clinicamente.")
        return cls._mapear(atendimento)

    @classmethod
    def iniciar(cls, atendimento_id: int) -> dict:
        with transaction.atomic():
            atendimento = Atendimento.objects.select_for_update().filter(id=atendimento_id).first()
            if not atendimento:
                raise NotFound("Atendimento não encontrado.")
            if atendimento.status == StatusAtendimento.FATURAMENTO_FINALIZADO:
                raise ConflictError("Esta ficha já foi faturada.")
            if atendimento.status not in {
                StatusAtendimento.ATENDIMENTO_FINALIZADO,
                StatusAtendimento.FATURAMENTO_PENDENTE,
            }:
                raise ConflictError("A ficha ainda não foi concluída clinicamente.")
            if atendimento.status == StatusAtendimento.ATENDIMENTO_FINALIZADO:
                atendimento.status = StatusAtendimento.FATURAMENTO_PENDENTE
                atendimento.save(update_fields=["status", "atualizado_em"])
        return cls.obter_ficha(atendimento_id)

    @classmethod
    def finalizar(cls, atendimento_id: int, dados: dict, usuario_id: int) -> dict:
        with transaction.atomic():
            atendimento = Atendimento.objects.select_for_update().filter(id=atendimento_id).first()
            if not atendimento:
                raise NotFound("Atendimento não encontrado.")
            if atendimento.status != StatusAtendimento.FATURAMENTO_PENDENTE:
                if atendimento.status == StatusAtendimento.FATURAMENTO_FINALIZADO:
                    raise ConflictError("Esta ficha já foi faturada.")
                if atendimento.status == StatusAtendimento.ATENDIMENTO_FINALIZADO:
                    raise ConflictError("Inicie o faturamento antes de finalizar a ficha.")
                raise ConflictError("A ficha ainda não foi concluída clinicamente.")

            if FaturamentoAtendimento.objects.filter(atendimento_id=atendimento_id).exists():
                raise ConflictError("Esta ficha já possui um lançamento de faturamento.")

            itens_payload = dados.get("itens") or []
            proc_ids = {it["procedimento_id"] for it in itens_payload if it.get("procedimento_id")}
            procedimentos = {}
            if proc_ids:
                encontrados = list(Procedimento.objects.filter(id__in=proc_ids))
                procedimentos = {p.id: p for p in encontrados}
                if len(procedimentos) != len(proc_ids):
                    raise ValidationError({"detail": "Um ou mais procedimentos informados não existem."})

            prof_ids = {it["profissional_id"] for it in itens_payload if it.get("profissional_id")}
            if prof_ids:
                if Profissional.objects.filter(id__in=prof_ids).count() != len(prof_ids):
                    raise ValidationError({"detail": "Um ou mais profissionais informados não existem."})

            procedimentos_clinicos = set(
                AtendimentoProcedimento.objects.filter(atendimento_id=atendimento.id).values_list("procedimento_id", flat=True)
            )
            competencia = dados["competencia"].replace(day=1)
            faturamento = FaturamentoAtendimento.objects.create(
                atendimento=atendimento,
                competencia=competencia,
                valor_total=Decimal("0.00"),
                observacoes=dados.get("observacoes"),
                fechado_por_usuario_id=usuario_id,
            )
            total = Decimal("0.00")
            for item in itens_payload:
                proc = procedimentos.get(item.get("procedimento_id"))
                descricao = proc.nome if proc else (item.get("descricao") or "").strip()
                qtd = Decimal(str(item.get("quantidade", "1"))).quantize(CENTAVOS, rounding=ROUND_HALF_UP)
                unit = Decimal(str(item.get("valor_unitario", "0"))).quantize(CENTAVOS, rounding=ROUND_HALF_UP)
                subtotal = (qtd * unit).quantize(CENTAVOS, rounding=ROUND_HALF_UP)
                total += subtotal
                FaturamentoAtendimentoItem.objects.create(
                    faturamento=faturamento,
                    procedimento_id=proc.id if proc else None,
                    profissional_id=item.get("profissional_id") or atendimento.profissional_id,
                    codigo_procedimento=proc.codigo if proc else None,
                    descricao=descricao,
                    quantidade=qtd,
                    valor_unitario=unit,
                    valor_total=subtotal,
                    origem="CLINICO" if proc and proc.id in procedimentos_clinicos else "ADICIONAL",
                    observacoes=item.get("observacoes"),
                )
            faturamento.valor_total = total.quantize(CENTAVOS)
            faturamento.save(update_fields=["valor_total"])
            atendimento.status = StatusAtendimento.FATURAMENTO_FINALIZADO
            atendimento.save(update_fields=["status", "atualizado_em"])

        return cls.obter_ficha(atendimento_id)

    @staticmethod
    def atualizar_valor_procedimento(procedimento_id: int, valor: Decimal) -> Procedimento:
        proc = Procedimento.objects.filter(id=procedimento_id).first()
        if not proc:
            raise NotFound("Procedimento não encontrado.")
        proc.valor = valor.quantize(CENTAVOS, rounding=ROUND_HALF_UP)
        proc.save(update_fields=["valor", "atualizado_em"])
        return proc


# ==========================================
# Serviço de Dashboard
# ==========================================

class DashboardService:
    @staticmethod
    def _adicionar_meses(valor: date, meses: int) -> date:
        total = valor.year * 12 + valor.month - 1 + meses
        ano, mes_zero = divmod(total, 12)
        mes = mes_zero + 1
        return date(ano, mes, min(valor.day, monthrange(ano, mes)[1]))

    @staticmethod
    def get_admin_stats() -> dict:
        hoje = timezone.localdate()
        status_realizados = [
            StatusAtendimento.ATENDIMENTO_FINALIZADO,
            StatusAtendimento.FATURAMENTO_PENDENTE,
            StatusAtendimento.FATURAMENTO_FINALIZADO,
        ]
        top_cids = (
            Atendimento.objects.filter(cid__isnull=False)
            .values("cid__codigo", "cid__descricao")
            .annotate(total=Count("id"))
            .order_by("-total")[:5]
        )
        return {
            "total_pacientes": Paciente.objects.count(),
            "total_profissionais": Profissional.objects.count(),
            "atendimento_realizados": Atendimento.objects.filter(
                criado_em__date=hoje,
                status__in=status_realizados,
            ).count(),
            "aguardando_atendimento_medico": Atendimento.objects.filter(
                criado_em__date=hoje,
                status__in=[
                    StatusAtendimento.AGUARDANDO_ATENDIMENTO,
                    StatusAtendimento.EM_ATENDIMENTO,
                ],
            ).count(),
            "top_diagnosticos": [
                {
                    "nome": item["cid__descricao"],
                    "codigo": item["cid__codigo"],
                    "descricao": item["cid__descricao"],
                    "total": item["total"],
                }
                for item in top_cids
            ],
        }

    @staticmethod
    def get_recepcao_stats() -> dict:
        hoje = timezone.localdate()
        agendamentos_hoje = Agendamento.objects.filter(
            data_hora__date=hoje,
            status=StatusAgendamento.AGENDADO,
        ).count()
        total_finalizados_ou_faltas = Agendamento.objects.filter(
            data_hora__date=hoje,
            status__in=[StatusAgendamento.REALIZADO, StatusAgendamento.FALTOU],
        ).count()
        faltas_hoje = Agendamento.objects.filter(
            data_hora__date=hoje,
            status=StatusAgendamento.FALTOU,
        ).count()
        taxa_absenteismo = (
            round((faltas_hoje / total_finalizados_ou_faltas) * 100, 1)
            if total_finalizados_ou_faltas > 0
            else 0.0
        )
        aguardando_ficha = (
            Agendamento.objects.filter(
                data_hora__date=hoje,
                status=StatusAgendamento.EM_ANDAMENTO,
            ).count()
            + Atendimento.objects.filter(
                criado_em__date=hoje,
                status=StatusAtendimento.AGUARDANDO,
            ).count()
        )
        tempos = list(
            Atendimento.objects.filter(
                criado_em__date=hoje,
                data_inicio__isnull=False,
            ).values_list("criado_em", "data_inicio")
        )
        total_seconds = 0.0
        count_wait = 0
        for criado_em, data_inicio in tempos:
            diff = (data_inicio - criado_em).total_seconds()
            if diff > 0:
                total_seconds += diff
                count_wait += 1
        tempo_medio_espera = (
            f"{int((total_seconds / count_wait) / 60)} min"
            if count_wait > 0
            else "0 min"
        )
        return {
            "agendamentos_para_hoje": agendamentos_hoje,
            "aguardando_abertura_de_ficha": aguardando_ficha,
            "tempo_medio_espera": tempo_medio_espera,
            "taxa_absenteismo": taxa_absenteismo,
        }

    @staticmethod
    def get_profissional_stats(profissional_id: int) -> dict:
        hoje = timezone.localdate()
        return {
            "consultas_profissional_hoje": Atendimento.objects.filter(
                profissional_id=profissional_id,
                criado_em__date=hoje,
                status__in=[
                    StatusAtendimento.AGUARDANDO_ATENDIMENTO,
                    StatusAtendimento.EM_ATENDIMENTO,
                ],
            ).count()
        }

    @staticmethod
    def get_enfermeiro_stats() -> dict:
        hoje = timezone.localdate()
        return {
            "aguardando_triagem": Atendimento.objects.filter(
                criado_em__date=hoje,
                status__in=[
                    StatusAtendimento.AGUARDANDO,
                    StatusAtendimento.AGUARDANDO_TRIAGEM,
                    StatusAtendimento.EM_TRIAGEM,
                ],
            ).count()
        }

    @staticmethod
    def get_internacao_stats() -> dict:
        return {
            "total_leitos": Leito.objects.count(),
            "leitos_ocupados": Leito.objects.filter(status_id=int(StatusLeitoPadrao.OCUPADO)).count(),
            "internacoes_ativas": Internacao.objects.filter(status=StatusInternacao.ATIVA).count(),
        }

    @staticmethod
    def get_estoque_stats() -> dict:
        produtos_ativos = Produto.objects.filter(ativo=True).count()
        fornecedores_ativos = Fornecedor.objects.filter(ativo=True).count()
        criticos = 0
        for p in Produto.objects.prefetch_related("saldos").filter(ativo=True):
            if p.estoque_atual <= 0:
                criticos += 1
        return {
            "produtos_ativos": produtos_ativos,
            "fornecedores_ativos": fornecedores_ativos,
            "estoque_critico_count": criticos,
        }

    @staticmethod
    def get_financeiro_stats() -> dict:
        ativos = PacotePaciente.objects.filter(ativo=True).count()
        renovacao = PacotePaciente.objects.filter(
            ativo=True,
            sessoes_restantes__lte=2,
        ).count()
        return {
            "pacotes_ativos": ativos,
            "pacotes_renovacao_count": renovacao,
        }

    @classmethod
    def get_gestao_financeira_stats(cls, hoje: date | None = None) -> dict:
        hoje = hoje or timezone.localdate()
        inicio_mes = hoje.replace(day=1)
        inicio_proximo_mes = cls._adicionar_meses(inicio_mes, 1)
        inicio_historico = cls._adicionar_meses(inicio_mes, -5)
        fim_proximos = hoje + timedelta(days=7)
        status_abertos = (StatusContaPagar.PENDENTE, StatusContaPagar.PARCIALMENTE_PAGA)

        contas_abertas = list(
            ContaPagar.objects.select_related("categoria")
            .prefetch_related("pagamentos")
            .filter(status__in=status_abertos)
            .order_by("data_vencimento", "id")
        )

        saldo_aberto = Decimal("0.00")
        valor_vencido = Decimal("0.00")
        quantidade_vencida = 0
        valor_proximos_7_dias = Decimal("0.00")
        quantidade_proximos_7_dias = 0
        por_categoria_map = defaultdict(lambda: Decimal("0.00"))
        proximas_contas = []

        for conta in contas_abertas:
            saldo = conta.saldo_aberto
            saldo_aberto += saldo
            if conta.data_vencimento < hoje:
                valor_vencido += saldo
                quantidade_vencida += 1
            elif hoje <= conta.data_vencimento <= fim_proximos:
                valor_proximos_7_dias += saldo
                quantidade_proximos_7_dias += 1
            por_categoria_map[conta.categoria.nome] += saldo
            if len(proximas_contas) < 8:
                proximas_contas.append({
                    "id": conta.id,
                    "descricao": conta.descricao,
                    "beneficiario": conta.beneficiario_nome or "Não informado",
                    "categoria": conta.categoria.nome,
                    "data_vencimento": conta.data_vencimento,
                    "saldo": saldo,
                    "status": conta.status,
                    "vencida": conta.data_vencimento < hoje,
                })

        pago_no_mes = (
            PagamentoContaPagar.objects.filter(
                estornado=False,
                data_pagamento__gte=inicio_mes,
                data_pagamento__lt=inicio_proximo_mes,
            ).aggregate(tot=Sum("valor"))["tot"]
            or Decimal("0.00")
        )

        contas_periodo = list(
            ContaPagar.objects.exclude(status__in=[StatusContaPagar.CANCELADA, StatusContaPagar.RASCUNHO])
            .filter(data_vencimento__gte=inicio_historico, data_vencimento__lt=inicio_proximo_mes)
            .values_list("data_vencimento", "valor_liquido")
        )
        pagamentos_periodo = list(
            PagamentoContaPagar.objects.filter(
                estornado=False,
                data_pagamento__gte=inicio_historico,
                data_pagamento__lt=inicio_proximo_mes,
            ).values_list("data_pagamento", "valor")
        )
        meses = [cls._adicionar_meses(inicio_historico, idx) for idx in range(6)]
        fluxo_mensal = []
        for mes in meses:
            previsto = sum(
                (val for venc, val in contas_periodo if venc.year == mes.year and venc.month == mes.month),
                Decimal("0.00"),
            )
            pago = sum(
                (val for pag, val in pagamentos_periodo if pag.year == mes.year and pag.month == mes.month),
                Decimal("0.00"),
            )
            fluxo_mensal.append({"competencia": mes, "previsto": previsto, "pago": pago})

        despesas_por_categoria = [
            {"categoria": cat, "valor": val}
            for cat, val in sorted(por_categoria_map.items(), key=lambda x: x[1], reverse=True)[:6]
        ]

        notas_agg = NotaFiscal.objects.exclude(status=StatusNotaFiscal.CANCELADA).filter(
            data_emissao__gte=inicio_mes,
            data_emissao__lt=inicio_proximo_mes,
        ).aggregate(cnt=Count("id"), tot=Sum("valor_total"))

        boletos_abertos_qs = Boleto.objects.filter(status__in=[StatusBoleto.PENDENTE, StatusBoleto.VENCIDO])
        boletos_abertos = boletos_abertos_qs.count()
        boletos_vencidos = boletos_abertos_qs.filter(data_vencimento__lt=hoje).count()

        return {
            "referencia": hoje,
            "saldo_aberto": saldo_aberto,
            "valor_vencido": valor_vencido,
            "quantidade_vencida": quantidade_vencida,
            "pago_no_mes": pago_no_mes,
            "valor_proximos_7_dias": valor_proximos_7_dias,
            "quantidade_proximos_7_dias": quantidade_proximos_7_dias,
            "fluxo_mensal": fluxo_mensal,
            "despesas_por_categoria": despesas_por_categoria,
            "proximas_contas": proximas_contas,
            "documentos": {
                "notas_fiscais_no_mes": notas_agg["cnt"] or 0,
                "valor_notas_no_mes": notas_agg["tot"] or Decimal("0.00"),
                "boletos_abertos": boletos_abertos,
                "boletos_vencidos": boletos_vencidos,
            },
        }


# ==========================================
# Serviço de Relatórios
# ==========================================

class RelatorioService:
    @staticmethod
    def generate_appointments_report(
        data_inicio: date,
        data_fim: date,
        profissional_id: int | None = None,
        especialidade_id: int | None = None,
        tipo: str | None = None,
    ) -> dict:
        qs = Agendamento.objects.select_related("paciente", "especialidade", "profissional").filter(
            data_hora__date__gte=data_inicio,
            data_hora__date__lte=data_fim,
        )
        profissional = None
        especialidade = None
        if profissional_id:
            profissional = Profissional.objects.filter(pk=profissional_id).first()
            if not profissional:
                raise NotFound("Profissional não encontrado.")
            qs = qs.filter(profissional_id=profissional_id)
        if especialidade_id:
            especialidade = Especialidade.objects.filter(pk=especialidade_id).first()
            if not especialidade:
                raise NotFound("Especialidade não encontrada.")
            qs = qs.filter(especialidade_id=especialidade_id)
        if tipo:
            qs = qs.filter(tipo=tipo)
        agendamentos = [
            {
                "id": agendamento.id,
                "nome_paciente": agendamento.paciente.nome if agendamento.paciente_id else agendamento.nome_paciente,
                "data_hora": agendamento.data_hora,
                "especialidade": agendamento.especialidade.nome,
                "profissional": agendamento.profissional.nome,
                "tipo": agendamento.tipo,
                "status": agendamento.status,
            }
            for agendamento in qs.order_by("data_hora", "id")
        ]
        return {
            "periodo": {"inicio": data_inicio.isoformat(), "fim": data_fim.isoformat()},
            "filtros": {
                "profissional": profissional.nome if profissional else None,
                "especialidade": especialidade.nome if especialidade else None,
                "tipo": tipo,
            },
            "fuso_horario": timezone.get_current_timezone_name(),
            "gerado_em": timezone.now(),
            "agendamentos": agendamentos,
            "total_agendamentos": len(agendamentos),
        }

    @staticmethod
    def _parse_datas(data_inicio: str, data_fim: str) -> tuple[date, date]:
        try:
            ini = datetime.strptime(data_inicio, "%Y-%m-%d").date()
            fim = datetime.strptime(data_fim, "%Y-%m-%d").date()
        except (ValueError, TypeError):
            raise ValidationError({"detail": "O formato da data deve ser YYYY-MM-DD"})
        if ini > fim:
            raise ValidationError({"detail": "A data de início deve ser anterior ou igual à data de fim"})
        return ini, fim

    @staticmethod
    def _status_relatorio_atendimento(situacao_faturamento: str | None) -> list[str]:
        if situacao_faturamento == "PENDENTE":
            return [StatusAtendimento.ATENDIMENTO_FINALIZADO, StatusAtendimento.FATURAMENTO_PENDENTE]
        if situacao_faturamento == "FATURADO":
            return [StatusAtendimento.FATURAMENTO_FINALIZADO]
        return [
            StatusAtendimento.ATENDIMENTO_FINALIZADO,
            StatusAtendimento.FATURAMENTO_PENDENTE,
            StatusAtendimento.FATURAMENTO_FINALIZADO,
        ]

    @classmethod
    def generate_report(
        cls,
        data_inicio: str,
        data_fim: str,
        especialidade_id: int | None = None,
        profissional_id: int | None = None,
        conselho_id: int | None = None,
        situacao_faturamento: str | None = None,
    ) -> dict:
        ini, fim = cls._parse_datas(data_inicio, data_fim)
        if situacao_faturamento not in {None, "", "PENDENTE", "FATURADO"}:
            raise ValidationError({"detail": "Situação de faturamento inválida"})

        qs = (
            Atendimento.objects.select_related("paciente", "profissional__conselho")
            .prefetch_related("procedimentos_vinculados__procedimento")
            .annotate(data_ref=Coalesce("data_termino", "criado_em"))
            .filter(
                status__in=cls._status_relatorio_atendimento(situacao_faturamento or None),
                data_ref__date__gte=ini,
                data_ref__date__lte=fim,
            )
        )
        if especialidade_id:
            qs = qs.filter(especialidade_id=especialidade_id)
        if profissional_id:
            qs = qs.filter(profissional_id=profissional_id)
        if conselho_id:
            qs = qs.filter(profissional__conselho_id=conselho_id)

        atendimentos = list(qs.order_by("data_ref"))
        lista_retorno = []
        for at in atendimentos:
            nomes_proc = [v.procedimento.nome for v in at.procedimentos_vinculados.all() if v.procedimento]
            procedimentos_str = ", ".join(nomes_proc) if nomes_proc else None
            cpf_sus = (at.paciente.cpf or at.paciente.cartao_sus or "N/A") if at.paciente else "N/A"
            lista_retorno.append({
                "id": at.id,
                "data_atendimento": at.data_termino or at.criado_em,
                "nome_paciente": at.paciente.nome if at.paciente else "N/A",
                "cpf_sus_paciente": cpf_sus,
                "data_nascimento": at.paciente.data_nascimento if at.paciente else None,
                "procedimento_realizado": procedimentos_str,
                "nome_profissional": at.profissional.nome if at.profissional else "N/A",
                "registro_conselho": at.profissional.registro_conselho if at.profissional else "N/A",
                "sigla_conselho": at.profissional.conselho.sigla if at.profissional and at.profissional.conselho else "N/A",
                "status_faturamento": at.status,
            })

        return {
            "periodo": {"inicio": ini.strftime("%Y-%m-%d"), "fim": fim.strftime("%Y-%m-%d")},
            "atendimentos": lista_retorno,
            "total_atendimentos": len(lista_retorno),
        }

    @classmethod
    def generate_financial_report(
        cls,
        data_inicio: str,
        data_fim: str,
        conselho_id: int | None = None,
        profissional_id: int | None = None,
        especialidade_id: int | None = None,
    ) -> dict:
        ini, fim = cls._parse_datas(data_inicio, data_fim)
        qs = (
            Atendimento.objects.select_related("pacote_paciente")
            .annotate(data_ref=Coalesce("data_termino", "criado_em"))
            .filter(
                status__in=cls._status_relatorio_atendimento(None),
                data_ref__date__gte=ini,
                data_ref__date__lte=fim,
            )
        )
        if especialidade_id:
            qs = qs.filter(especialidade_id=especialidade_id)
        if profissional_id:
            qs = qs.filter(profissional_id=profissional_id)
        if conselho_id:
            qs = qs.filter(profissional__conselho_id=conselho_id)

        total_avulsas = Decimal("0.00")
        total_pacotes = Decimal("0.00")
        for at in qs:
            if at.pacote_paciente_id is None:
                total_avulsas += at.valor or Decimal("0.00")
            elif at.pacote_paciente and at.pacote_paciente.sessoes_totais > 0:
                total_pacotes += at.pacote_paciente.valor_final / Decimal(str(at.pacote_paciente.sessoes_totais))

        return {
            "data_inicio": ini,
            "data_fim": fim,
            "total_avulsas": float(total_avulsas),
            "total_pacotes": float(total_pacotes),
            "total_geral": float(total_avulsas + total_pacotes),
        }

    @classmethod
    def generate_expense_report(
        cls,
        data_inicio: str,
        data_fim: str,
        agrupamento: str = "categoria",
        categoria_id: int | None = None,
        centro_custo_id: int | None = None,
        status: str | None = None,
        tipo_beneficiario: str | None = None,
        data_referencia: date | None = None,
    ) -> dict:
        ini, fim = cls._parse_datas(data_inicio, data_fim)
        if agrupamento not in {"categoria", "centro_custo", "beneficiario", "status"}:
            raise ValidationError({"detail": "Agrupamento financeiro inválido"})
        referencia = data_referencia or date.today()

        qs = (
            ContaPagar.objects.select_related("categoria", "centro_custo", "fornecedor", "profissional")
            .prefetch_related("pagamentos", "rateios__centro_custo")
            .filter(data_vencimento__gte=ini, data_vencimento__lte=fim)
        )
        if status:
            qs = qs.filter(status=status)
        else:
            qs = qs.exclude(status=StatusContaPagar.CANCELADA)
        if categoria_id:
            qs = qs.filter(categoria_id=categoria_id)
        if centro_custo_id:
            qs = qs.filter(Q(centro_custo_id=centro_custo_id) | Q(rateios__centro_custo_id=centro_custo_id)).distinct()
        if tipo_beneficiario:
            qs = qs.filter(tipo_beneficiario=tipo_beneficiario)

        contas = list(qs.order_by("data_vencimento", "descricao"))

        def _nome_beneficiario(c: ContaPagar) -> str:
            if c.fornecedor:
                return c.fornecedor.nome_fantasia or c.fornecedor.razao_social
            if c.profissional:
                return c.profissional.nome
            return c.beneficiario_nome or "Não informado"

        def _fator_centro(c: ContaPagar) -> Decimal:
            if not centro_custo_id:
                return Decimal("1")
            r = next((rt for rt in c.rateios.all() if rt.centro_custo_id == centro_custo_id), None)
            if r:
                return r.percentual / Decimal("100")
            return Decimal("1") if c.centro_custo_id == centro_custo_id else Decimal("0")

        grupos = defaultdict(lambda: {
            "quantidade": 0,
            "valor_previsto": Decimal("0"),
            "valor_pago": Decimal("0"),
            "saldo_aberto": Decimal("0"),
        })
        itens = []
        previsto_total = Decimal("0")
        pago_total = Decimal("0")
        saldo_total = Decimal("0")
        vencido_total = Decimal("0")
        quantidade_vencidas = 0

        for conta in contas:
            fator = _fator_centro(conta)
            previsto = conta.valor_liquido * fator
            pago_bruto = min(sum((p.valor for p in conta.pagamentos.all() if not p.estornado), Decimal("0")), conta.valor_liquido)
            pago = pago_bruto * fator
            saldo = max(previsto - pago, Decimal("0"))
            atrasada = conta.data_vencimento < referencia and saldo > 0

            previsto_total += previsto
            pago_total += pago
            saldo_total += saldo
            if atrasada:
                vencido_total += saldo
                quantidade_vencidas += 1

            centro_nome = conta.centro_custo.nome
            if centro_custo_id:
                r = next((rt for rt in conta.rateios.all() if rt.centro_custo_id == centro_custo_id), None)
                centro_nome = r.centro_custo.nome if r else centro_nome

            itens.append({
                "id": conta.id,
                "descricao": conta.descricao,
                "beneficiario": _nome_beneficiario(conta),
                "categoria": conta.categoria.nome,
                "centro_custo": centro_nome,
                "competencia": conta.competencia,
                "data_vencimento": conta.data_vencimento,
                "status": conta.status,
                "valor_previsto": float(previsto),
                "valor_pago": float(pago),
                "saldo_aberto": float(saldo),
                "atrasada": atrasada,
            })

            rateios_list = list(conta.rateios.all())
            if agrupamento == "centro_custo" and not centro_custo_id and rateios_list:
                parcelas_grupo = [
                    (r.centro_custo.nome, r.valor, pago * r.percentual / Decimal("100"))
                    for r in rateios_list
                ]
            else:
                nomes = {
                    "categoria": conta.categoria.nome,
                    "centro_custo": centro_nome,
                    "beneficiario": _nome_beneficiario(conta),
                    "status": "VENCIDA" if atrasada else conta.status,
                }
                parcelas_grupo = [(nomes[agrupamento], previsto, pago)]

            for nome_g, v_prev, v_pago in parcelas_grupo:
                g = grupos[nome_g]
                g["quantidade"] += 1
                g["valor_previsto"] += v_prev
                g["valor_pago"] += v_pago
                g["saldo_aberto"] += max(v_prev - v_pago, Decimal("0"))

        pag_qs = (
            PagamentoContaPagar.objects.select_related("conta")
            .prefetch_related("conta__rateios")
            .filter(data_pagamento__gte=ini, data_pagamento__lte=fim, estornado=False)
            .exclude(conta__status=StatusContaPagar.CANCELADA)
        )
        if categoria_id:
            pag_qs = pag_qs.filter(conta__categoria_id=categoria_id)
        if centro_custo_id:
            pag_qs = pag_qs.filter(
                Q(conta__centro_custo_id=centro_custo_id) | Q(conta__rateios__centro_custo_id=centro_custo_id)
            ).distinct()
        if tipo_beneficiario:
            pag_qs = pag_qs.filter(conta__tipo_beneficiario=tipo_beneficiario)
        if status:
            pag_qs = pag_qs.filter(conta__status=status)

        pagamentos_periodo = sum((p.valor * _fator_centro(p.conta) for p in pag_qs), Decimal("0"))

        grupos_saida = [
            {
                "nome": nome_g,
                "quantidade": vals["quantidade"],
                "valor_previsto": float(vals["valor_previsto"]),
                "valor_pago": float(vals["valor_pago"]),
                "saldo_aberto": float(vals["saldo_aberto"]),
            }
            for nome_g, vals in sorted(grupos.items(), key=lambda x: x[1]["valor_previsto"], reverse=True)
        ]

        return {
            "data_inicio": ini,
            "data_fim": fim,
            "data_referencia": referencia,
            "agrupamento": agrupamento,
            "total_contas": len(contas),
            "valor_previsto": float(previsto_total),
            "valor_pago": float(pago_total),
            "saldo_aberto": float(saldo_total),
            "valor_vencido": float(vencido_total),
            "quantidade_vencidas": quantidade_vencidas,
            "pagamentos_no_periodo": float(pagamentos_periodo),
            "grupos": grupos_saida,
            "contas": itens,
        }

    @classmethod
    def generate_internacao_report(
        cls,
        data_inicio: str,
        data_fim: str,
        setor_id: int | None = None,
        status: str | None = None,
    ) -> dict:
        ini, fim = cls._parse_datas(data_inicio, data_fim)
        qs = (
            Internacao.objects.select_related("paciente", "setor", "leito", "profissional")
            .prefetch_related("transferencias__setor_origem", "transferencias__setor_destino")
            .filter(data_internacao__date__gte=ini, data_internacao__date__lte=fim)
        )
        if setor_id:
            qs = qs.filter(setor_id=setor_id)
        if status:
            qs = qs.filter(status=status)

        internacoes = list(qs.order_by("data_internacao"))
        lista_retorno = []
        for intn in internacoes:
            cpf_sus = (intn.paciente.cpf or intn.paciente.cartao_sus or "N/A") if intn.paciente else "N/A"
            movs = []
            for tr in intn.transferencias.all():
                orig = tr.setor_origem.nome if tr.setor_origem else "Desconhecida"
                dest = tr.setor_destino.nome if tr.setor_destino else "Desconhecida"
                movs.append(f"{orig} ➔ {dest}")
            transf_str = " | ".join(movs) if movs else None

            lista_retorno.append({
                "id": intn.id,
                "data_internacao": intn.data_internacao,
                "data_alta": intn.data_alta,
                "dias_internado": intn.quant_dias,
                "status": intn.status or "N/A",
                "condicao_alta": intn.condicao_alta,
                "diagnostico_alta": intn.diagnostico_alta,
                "nome_paciente": intn.paciente.nome if intn.paciente else "N/A",
                "cpf_sus_paciente": cpf_sus,
                "data_nascimento": intn.paciente.data_nascimento if intn.paciente else None,
                "setor_atual": intn.setor.nome if intn.setor else "N/A",
                "leito_atual": intn.leito.numero if intn.leito else "N/A",
                "historico_transferencias": transf_str,
                "nome_profissional": intn.profissional.nome if intn.profissional else "N/A",
                "registro_conselho": intn.profissional.registro_conselho if intn.profissional else "N/A",
            })

        return {
            "internacoes": lista_retorno,
            "total_internacoes": len(lista_retorno),
        }

    @staticmethod
    def _ids_categoria_e_descendentes(categoria_id: int) -> list[int]:
        todas = list(CategoriaProduto.objects.values_list("id", "categoria_pai_id"))
        filhos_por_pai = defaultdict(list)
        for cid, pid in todas:
            if pid:
                filhos_por_pai[pid].append(cid)
        resultado = []
        fila = [categoria_id]
        visitados = set()
        while fila:
            atual = fila.pop(0)
            if atual not in visitados:
                visitados.add(atual)
                resultado.append(atual)
                fila.extend(filhos_por_pai.get(atual, []))
        return resultado

    @classmethod
    def generate_stock_report(
        cls,
        categoria_id: int | None = None,
        estoque_id: int | None = None,
        ativo: bool | None = True,
    ) -> dict:
        qs = Produto.objects.select_related("unidade", "estoque_padrao", "categoria__categoria_pai").prefetch_related("saldos")
        if categoria_id:
            cat_ids = cls._ids_categoria_e_descendentes(categoria_id)
            qs = qs.filter(categoria_id__in=cat_ids)
        estoque_nome = "Consolidado de todos os almoxarifados"
        if estoque_id:
            est = Estoque.objects.filter(id=estoque_id).first()
            estoque_nome = est.nome if est else "Almoxarifado não encontrado"
            qs = qs.filter(saldos__estoque_id=estoque_id).distinct()
        if ativo is not None:
            qs = qs.filter(ativo=ativo)

        produtos = list(qs.order_by("nome"))
        lista_itens = []
        valor_total_geral = 0.0

        for p in produtos:
            saldos = [s for s in p.saldos.all() if not estoque_id or s.estoque_id == estoque_id]
            estoque_atual = sum((s.quantidade for s in saldos), Decimal("0"))
            valor_estoque_dec = sum(
                (s.quantidade * (s.custo_medio if s.custo_medio > 0 else p.valor_unitario) for s in saldos),
                Decimal("0"),
            )
            custo_medio = valor_estoque_dec / estoque_atual if estoque_atual > 0 else p.valor_unitario
            valor_estoque = float(valor_estoque_dec)
            valor_total_geral += valor_estoque

            cat = p.categoria
            cat_nome = f"{cat.nome} / {cat.categoria_pai.nome}" if cat and cat.categoria_pai else (cat.nome if cat else None)

            lista_itens.append({
                "id": p.id,
                "nome": p.nome,
                "categoria_nome": cat_nome,
                "unidade": p.unidade_nome,
                "estoque_atual": float(estoque_atual),
                "estoque_padrao_nome": estoque_nome,
                "valor_unitario": float(custo_medio),
                "valor_total_estoque": valor_estoque,
                "ativo": p.ativo,
            })

        return {
            "data_geracao": timezone.now(),
            "itens": lista_itens,
            "valor_total_patrimonial": valor_total_geral,
            "quantidade_produtos": len(produtos),
        }

    @classmethod
    def generate_stock_report_by_patient(
        cls,
        data_inicio: str | None = None,
        data_fim: str | None = None,
        paciente_id: int | None = None,
        estoque_id: int | None = None,
    ) -> dict:
        qs = (
            MovimentacaoEstoque.objects.select_related("atendimento__paciente")
            .prefetch_related("itens__produto")
            .filter(tipo__in=[TipoMovimentacao.SAIDA, TipoMovimentacao.DEVOLUCAO])
        )
        if data_inicio:
            try:
                dt_ini = datetime.strptime(data_inicio, "%Y-%m-%d").date()
            except ValueError:
                raise ValidationError({"detail": "O formato da data de início deve ser YYYY-MM-DD"})
            qs = qs.filter(data_movimentacao__date__gte=dt_ini)
        if data_fim:
            try:
                dt_fim = datetime.strptime(data_fim, "%Y-%m-%d").date()
            except ValueError:
                raise ValidationError({"detail": "O formato da data de fim deve ser YYYY-MM-DD"})
            qs = qs.filter(data_movimentacao__date__lte=dt_fim)

        movimentacoes = list(qs.order_by("data_movimentacao"))
        internacoes_ids = {m.internacao_id for m in movimentacoes if m.internacao_id}
        internacoes_map = {
            i.id: i
            for i in Internacao.objects.select_related("paciente").filter(id__in=internacoes_ids)
        } if internacoes_ids else {}

        pacientes_map = {}
        for mov in movimentacoes:
            paciente = None
            vinculo_tipo = None
            vinculo_id = None
            num_ficha = None

            if mov.atendimento_id and mov.atendimento and mov.atendimento.paciente:
                paciente = mov.atendimento.paciente
                vinculo_tipo = "Atendimento"
                vinculo_id = mov.atendimento_id
                num_ficha = mov.atendimento.num_ficha
            elif mov.internacao_id and mov.internacao_id in internacoes_map:
                intn = internacoes_map[mov.internacao_id]
                paciente = intn.paciente
                vinculo_tipo = "Internação"
                vinculo_id = intn.id
                num_ficha = intn.num_ficha
            else:
                continue

            if paciente_id and paciente.id != paciente_id:
                continue

            itens_filtrados = []
            sinal = Decimal("-1") if mov.tipo == TipoMovimentacao.DEVOLUCAO else Decimal("1")
            for item in mov.itens.all():
                pertence = (
                    not estoque_id
                    or (mov.tipo == TipoMovimentacao.SAIDA and item.estoque_origem_id == estoque_id)
                    or (mov.tipo == TipoMovimentacao.DEVOLUCAO and item.estoque_destino_id == estoque_id)
                )
                if not pertence:
                    continue
                val_item = Decimal(str(item.valor_total or 0)) * sinal
                itens_filtrados.append({
                    "produto_id": item.produto_id,
                    "produto_nome": item.produto.nome if item.produto else "N/A",
                    "quantidade": float(Decimal(str(item.quantidade)) * sinal),
                    "valor_unitario": float(item.valor_unitario or 0.0),
                    "valor_total": float(val_item),
                    "data_movimentacao": mov.data_movimentacao.isoformat() if mov.data_movimentacao else None,
                    "tipo_movimentacao": mov.tipo,
                    "prescricao_id": mov.prescricao_id,
                })
            if not itens_filtrados:
                continue

            key = (paciente.id, vinculo_tipo, vinculo_id)
            if key not in pacientes_map:
                pacientes_map[key] = {
                    "paciente_id": paciente.id,
                    "paciente_nome": paciente.nome,
                    "paciente_cpf": paciente.cpf or "N/A",
                    "paciente_prontuario": paciente.numero_prontuario,
                    "tipo_vinculo": vinculo_tipo,
                    "vinculo_id": vinculo_id,
                    "num_ficha": num_ficha,
                    "itens": [],
                    "valor_total": 0.0,
                }
            pacientes_map[key]["itens"].extend(itens_filtrados)
            pacientes_map[key]["valor_total"] += sum(it["valor_total"] for it in itens_filtrados)

        lista_pacientes = sorted(pacientes_map.values(), key=lambda x: x["paciente_nome"])
        valor_total_geral = sum(p["valor_total"] for p in lista_pacientes)
        return {
            "data_geracao": timezone.now(),
            "pacientes": lista_pacientes,
            "valor_total_geral": valor_total_geral,
            "quantidade_pacientes": len({item["paciente_id"] for item in lista_pacientes}),
        }
