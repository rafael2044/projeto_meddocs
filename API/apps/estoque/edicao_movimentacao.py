"""Edição diferencial de movimentações, sem estornar itens preservados."""
from decimal import Decimal

from django.db import transaction
from django.db.models import Max
from rest_framework.exceptions import NotFound, ValidationError

from apps.accounts.models import Setor
from .models import (
    Fornecedor, MovimentacaoEstoque, MovimentacaoEstoqueItem, Produto,
    TipoEntradaMaterial, TipoMovimentacao,
)
from .services import ConflictError, MovimentacaoEstoqueService


def bloqueios_edicao(mov, itens=None):
    itens = list(itens if itens is not None else mov.itens.all())
    if not itens:
        return {}
    ids = [i.pk for i in itens]
    estoques = {e for i in itens for e in (i.estoque_origem_id, i.estoque_destino_id) if e}
    posteriores = MovimentacaoEstoqueItem.objects.filter(
        produto_id__in={i.produto_id for i in itens}, id__gt=min(ids),
    ).exclude(movimentacao_id=mov.pk)
    saidas = posteriores.filter(
        estoque_origem_id__in=estoques,
        movimentacao__tipo__in=[TipoMovimentacao.SAIDA, TipoMovimentacao.TRANSFERENCIA,
                              TipoMovimentacao.PERDA, TipoMovimentacao.DEVOLUCAO],
    ).values("produto_id", "lote_id", "estoque_origem_id").annotate(ultimo=Max("id"))
    ultimas_saidas = {(r["produto_id"], r["lote_id"], r["estoque_origem_id"]): r["ultimo"] for r in saidas}
    ultimos = {}
    if mov.tipo != TipoMovimentacao.ENTRADA:
        for campo in ("estoque_origem_id", "estoque_destino_id"):
            for r in posteriores.filter(**{f"{campo}__in": estoques}).values("produto_id", "lote_id", campo).annotate(ultimo=Max("id")):
                chave = (r["produto_id"], r["lote_id"], r[campo])
                ultimos[chave] = max(ultimos.get(chave, 0), r["ultimo"])
    devolvidos = set(MovimentacaoEstoqueItem.objects.filter(
        movimentacao_origem_item_id__in=ids,
    ).values_list("movimentacao_origem_item_id", flat=True))
    motivos = {}
    for item in itens:
        if item.pedido_item_id or mov.prescricao_id:
            motivos[item.pk] = "Item vinculado a uma dispensação/prescrição; alterações devem seguir o fluxo do pedido."
        elif item.pk in devolvidos or item.movimentacao_origem_item_id:
            motivos[item.pk] = "Item vinculado a uma devolução; não pode ser alterado ou removido."
        elif mov.tipo == TipoMovimentacao.ENTRADA:
            chave = (item.produto_id, item.lote_id, item.estoque_destino_id)
            if ultimas_saidas.get(chave, 0) > item.pk:
                motivos[item.pk] = "Produto/lote já teve saída, transferência, perda ou dispensação neste estoque após a entrada."
        elif any(ultimos.get((item.produto_id, item.lote_id, e), 0) > item.pk for e in (item.estoque_origem_id, item.estoque_destino_id) if e):
            motivos[item.pk] = "Produto/lote possui movimentações posteriores nos estoques envolvidos."
    return motivos


class EdicaoMovimentacaoService:
    CAMPOS_ITEM = (
        "produto_id", "quantidade", "valor_unitario", "lote_id", "estoque_origem_id", "estoque_destino_id",
        "tipo_dosagem_id", "dose_solicitada", "unidade_entrada_id", "quantidade_embalagem",
        "fator_conversao_entrada", "movimentacao_origem_id",
    )
    CAMPOS_CABECALHO = (
        "tipo_entrada", "setor_id", "data_movimentacao", "numero_nota_fiscal", "fornecedor_id",
        "nota_fiscal_id", "codigo_pedido", "internacao_id", "atendimento_id", "observacao",
    )

    @classmethod
    def _dados_atuais(cls, item):
        return {campo: getattr(item, "movimentacao_origem_item_id" if campo == "movimentacao_origem_id" else campo)
                for campo in cls.CAMPOS_ITEM}

    @classmethod
    def _alterado(cls, item, entrada):
        atuais = cls._dados_atuais(item)
        for campo in cls.CAMPOS_ITEM:
            if campo not in entrada:
                continue
            antigo, novo = atuais[campo], entrada[campo]
            if campo == "valor_unitario":
                antigo, novo = antigo or Decimal("0"), novo or Decimal("0")
            if antigo != novo:
                return True
        if entrada.get("lote_info"):
            lote = item.lote
            info = entrada["lote_info"]
            if not lote or info["numero_lote"].strip() != lote.numero_lote or info["data_validade"] != lote.data_validade:
                return True
        return False

    @classmethod
    @transaction.atomic
    def atualizar(cls, movimentacao_id, dados):
        mov = MovimentacaoEstoque.objects.select_for_update().filter(pk=movimentacao_id).first()
        if not mov:
            raise NotFound("Movimentação não encontrada.")
        if "tipo" in dados and dados["tipo"] != mov.tipo:
            raise ValidationError({"tipo": "O tipo da movimentação não pode ser alterado."})
        existentes = list(mov.itens.select_related("produto", "lote").order_by("id"))
        recebidos = dados.get("itens")
        if recebidos is not None and not recebidos:
            raise ValidationError({"itens": "A movimentação deve manter pelo menos um item."})
        produtos = {i.produto_id for i in existentes} | {i["produto_id"] for i in recebidos or []}
        list(Produto.objects.select_for_update().filter(pk__in=produtos).order_by("pk"))
        # Consultar dependências após o bloqueio compartilhado com criação/dispensação.
        bloqueios = bloqueios_edicao(mov, existentes)
        por_id = {i.pk: i for i in existentes}
        ids = [i["id"] for i in recebidos or [] if i.get("id") is not None]
        if len(ids) != len(set(ids)) or set(ids) - por_id.keys():
            raise ValidationError({"itens": "IDs duplicados ou pertencentes a outra movimentação."})
        integrados = mov.prescricao_id or any(i.pedido_item_id for i in existentes)
        if integrados and recebidos is not None and any(not i.get("id") for i in recebidos):
            raise ConflictError("Inclusões em movimentações de dispensação devem seguir o fluxo do pedido de estoque.")
        if mov.tipo == TipoMovimentacao.DEVOLUCAO and recebidos is not None and any(not i.get("id") for i in recebidos):
            raise ConflictError("Novos itens de devolução devem ser registrados pelo fluxo de devoluções.")
        for campo in ("codigo_pedido", "internacao_id", "atendimento_id"):
            if campo in dados and dados[campo] != getattr(mov, campo):
                raise ValidationError({campo: "Este vínculo de origem não pode ser alterado na edição."})
        for campo in ("data_movimentacao", "tipo_entrada"):
            if bloqueios and campo in dados and dados[campo] != getattr(mov, campo):
                raise ConflictError("Data e tipo de entrada não podem ser alterados após movimentação dos itens.")
        if "data_movimentacao" in dados and dados["data_movimentacao"] is None:
            raise ValidationError({"data_movimentacao": "Informe uma data válida."})
        if "setor_id" in dados and dados["setor_id"] != mov.setor_id and dados["setor_id"]:
            if not Setor.objects.filter(pk=dados["setor_id"], ativo=True).exists():
                raise ValidationError({"setor_id": "Setor não encontrado ou inativo."})
        if "fornecedor_id" in dados and dados["fornecedor_id"] != mov.fornecedor_id and dados["fornecedor_id"]:
            if not Fornecedor.objects.filter(pk=dados["fornecedor_id"], ativo=True).exists():
                raise ValidationError({"fornecedor_id": "Fornecedor não encontrado ou inativo."})
        mudou_tipo = "tipo_entrada" in dados and dados["tipo_entrada"] != mov.tipo_entrada
        if mov.tipo != TipoMovimentacao.ENTRADA:
            if dados.get("tipo_entrada") or dados.get("nota_fiscal_id") or dados.get("fornecedor_id"):
                raise ValidationError("Tipo de entrada, fornecedor e nota fiscal são exclusivos de entradas.")
        financeiros = ("tipo_entrada", "fornecedor_id", "numero_nota_fiscal", "nota_fiscal_id")
        if mov.tipo == TipoMovimentacao.ENTRADA and any(c in dados and dados[c] != getattr(mov, c) for c in financeiros):
            tipo_entrada = dados.get("tipo_entrada", mov.tipo_entrada) or TipoEntradaMaterial.COMPRA
            if not dados.get("fornecedor_id", mov.fornecedor_id):
                raise ValidationError({"fornecedor_id": "Informe o fornecedor/doador da entrada."})
            if tipo_entrada == TipoEntradaMaterial.COMPRA and not ((dados.get("numero_nota_fiscal", mov.numero_nota_fiscal) or "").strip() or dados.get("nota_fiscal_id", mov.nota_fiscal_id)):
                raise ValidationError({"numero_nota_fiscal": "Informe a nota fiscal da compra."})
        alterados, novos = [], []
        removidos = [i for i in existentes if recebidos is not None and i.pk not in ids]
        for item in removidos:
            if item.pk in bloqueios:
                raise ConflictError(f"Não é possível remover '{item.produto.nome}': {bloqueios[item.pk]}")
        for entrada in recebidos or []:
            antigo = por_id.get(entrada.get("id"))
            if antigo is None:
                novos.append(entrada)
            elif mudou_tipo or cls._alterado(antigo, entrada):
                if antigo.pk in bloqueios:
                    raise ConflictError(f"Não é possível alterar '{antigo.produto.nome}': {bloqueios[antigo.pk]}")
                alterados.append((antigo, {**cls._dados_atuais(antigo), **entrada}))
        for campo in cls.CAMPOS_CABECALHO:
            if campo in dados:
                setattr(mov, campo, dados[campo])
        # Estornar somente itens efetivamente alterados/removidos. IDs preservados em atualizações.
        for item in removidos:
            MovimentacaoEstoqueService._revert_item_effect(mov.tipo, item)
            item.delete()
        for item, entrada in alterados:
            MovimentacaoEstoqueService._revert_item_effect(mov.tipo, item)
            preparado = MovimentacaoEstoqueService._preparar_item(mov, entrada)
            for campo, valor in preparado.items():
                setattr(item, campo, valor)
            item.save()
            MovimentacaoEstoqueService._apply_item_effect(mov.tipo, item)
        for entrada in novos:
            item = MovimentacaoEstoqueItem.objects.create(
                movimentacao=mov, **MovimentacaoEstoqueService._preparar_item(mov, entrada),
            )
            MovimentacaoEstoqueService._apply_item_effect(mov.tipo, item)
        mov.save()
        return mov
