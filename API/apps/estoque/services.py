import math
import secrets
from datetime import datetime
from decimal import Decimal
from typing import Optional

from django.db import transaction
from django.db.models import F, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, ValidationError

from apps.accounts.models import Setor
from apps.estoque.models import (
    PREFIXO_DISPENSACAO,
    CategoriaProduto,
    Estoque,
    Fornecedor,
    Lote,
    MovimentacaoEstoque,
    MovimentacaoEstoqueItem,
    PedidoEstoque,
    PedidoEstoqueItem,
    Produto,
    SaldoEstoque,
    StatusItemPedido,
    StatusPedido,
    TipoDosagem,
    TipoEntradaMaterial,
    TipoMovimentacao,
    TipoPedidoEstoque,
    UnidadeMedida,
)


class ConflictError(APIException):
    status_code = 409
    default_detail = "Operação bloqueada por conflito de estado."
    default_code = "conflict"


class ProdutoEstoqueHelper:
    @staticmethod
    def carregar_cadeia_categoria(categoria: Optional[CategoriaProduto]) -> list[CategoriaProduto]:
        cadeia = []
        visitadas = set()
        atual = categoria
        while atual is not None and atual.id not in visitadas:
            visitadas.add(atual.id)
            cadeia.append(atual)
            atual = atual.categoria_pai
        return cadeia

    @staticmethod
    def regras_categoria_produto(produto: Produto) -> dict:
        cadeia = ProdutoEstoqueHelper.carregar_cadeia_categoria(produto.categoria)
        return {
            "rastreia_lote_validade": any(cat.rastreia_lote_validade for cat in cadeia),
            "is_antimicrobiano": any(cat.is_antimicrobiano for cat in cadeia),
            "is_psicotropico": any(cat.is_psicotropico for cat in cadeia),
            "almoxarifado_padrao_id": next(
                (cat.almoxarifado_padrao_id for cat in cadeia if cat.almoxarifado_padrao_id),
                None,
            ),
        }

    @staticmethod
    def calcular_quantidade_dispensacao(produto: Produto, dose_solicitada: Decimal, tipo_dosagem_id: int) -> Decimal:
        res = dose_solicitada
        found = False
        med = getattr(produto, "medicamento", None)
        dosagens = med.dosagens.all() if med else []
        for pd in dosagens:
            if pd.tipo_dosagem_id == tipo_dosagem_id:
                if pd.fator_conversao > 0:
                    res = dose_solicitada / pd.fator_conversao
                    found = True
                break

        if not found:
            td = TipoDosagem.objects.filter(pk=tipo_dosagem_id).first()
            if td:
                nome_dosagem = td.nome.strip().lower()
                nome_disp = produto.unidade_nome.strip().lower()
                unidades_simples = {
                    "un",
                    "unidade",
                    "comp",
                    "comprimido",
                    "amp",
                    "ampola",
                    "fr",
                    "frasco",
                    "tb",
                    "tubo",
                }
                if nome_dosagem == nome_disp or (
                    nome_dosagem in unidades_simples and nome_disp in unidades_simples
                ):
                    res = dose_solicitada

        return Decimal(math.ceil(res))


class SaldoEstoqueService:
    @staticmethod
    def find_by_key_locked(estoque_id: int, produto_id: int, lote_id: Optional[int] = None) -> Optional[SaldoEstoque]:
        qs = SaldoEstoque.objects.select_for_update(of=("self",)).select_related("estoque", "produto", "lote").filter(
            estoque_id=estoque_id,
            produto_id=produto_id,
        )
        if lote_id is None:
            qs = qs.filter(lote__isnull=True)
        else:
            qs = qs.filter(lote_id=lote_id)
        return qs.first()

    @classmethod
    def recalcular_custo_produto(cls, produto_id: int):
        saldos_positivos = SaldoEstoque.objects.filter(produto_id=produto_id, quantidade__gt=0)
        total_qtd = Decimal("0")
        total_val = Decimal("0")
        for s in saldos_positivos:
            total_qtd += s.quantidade
            total_val += s.quantidade * s.custo_medio

        if total_qtd > 0:
            produto = Produto.objects.filter(pk=produto_id).first()
            if produto:
                produto.valor_unitario = total_val / total_qtd
                produto.save()

    @classmethod
    def adicionar_com_custo(
        cls,
        estoque_id: int,
        produto_id: int,
        lote_id: Optional[int],
        quantidade: Decimal,
        custo_unitario: Decimal,
    ) -> SaldoEstoque:
        saldo = cls.find_by_key_locked(estoque_id, produto_id, lote_id)
        if not saldo:
            saldo = SaldoEstoque(
                estoque_id=estoque_id,
                produto_id=produto_id,
                lote_id=lote_id,
                quantidade=Decimal("0"),
                custo_medio=custo_unitario,
            )

        quantidade_anterior = saldo.quantidade
        nova_quantidade = quantidade_anterior + quantidade
        if quantidade <= 0 or nova_quantidade <= 0:
            raise ValidationError({"detail": "A quantidade adicionada ao estoque deve ser maior que zero."})

        valor_anterior = quantidade_anterior * saldo.custo_medio
        saldo.quantidade = nova_quantidade
        saldo.custo_medio = (valor_anterior + quantidade * custo_unitario) / nova_quantidade
        saldo.save()
        cls.recalcular_custo_produto(produto_id)
        return saldo

    @classmethod
    def remover(
        cls,
        estoque_id: int,
        produto_id: int,
        lote_id: Optional[int],
        quantidade: Decimal,
    ) -> SaldoEstoque:
        if quantidade <= 0:
            raise ValidationError({"detail": "A quantidade removida do estoque deve ser maior que zero."})

        saldo = cls.find_by_key_locked(estoque_id, produto_id, lote_id)
        if not saldo:
            raise ValidationError({"detail": "Saldo insuficiente no almoxarifado de origem."})

        saldo.quantidade -= quantidade
        if saldo.quantidade < Decimal("-0.00001"):
            raise ValidationError({"detail": "Saldo insuficiente no estoque após operação."})
        if Decimal("-0.00001") <= saldo.quantidade < 0:
            saldo.quantidade = Decimal("0.0")

        saldo.save()
        cls.recalcular_custo_produto(produto_id)
        return saldo

    @classmethod
    def reverter_adicao_com_custo(
        cls,
        estoque_id: int,
        produto_id: int,
        lote_id: Optional[int],
        quantidade: Decimal,
        custo_unitario: Decimal,
    ) -> SaldoEstoque:
        saldo = cls.find_by_key_locked(estoque_id, produto_id, lote_id)
        if not saldo or saldo.quantidade < quantidade:
            raise ValidationError(
                {"detail": "Não é possível desfazer a entrada porque parte deste saldo já foi consumida."}
            )
        quantidade_restante = saldo.quantidade - quantidade
        valor_restante = saldo.quantidade * saldo.custo_medio - quantidade * custo_unitario
        if quantidade_restante == 0:
            saldo.quantidade = Decimal("0")
            saldo.custo_medio = Decimal("0")
        else:
            if valor_restante < Decimal("-0.00001"):
                raise ValidationError({"detail": "Não é possível recalcular o custo após desfazer esta entrada."})
            saldo.quantidade = quantidade_restante
            saldo.custo_medio = max(valor_restante, Decimal("0")) / quantidade_restante
        saldo.save()
        cls.recalcular_custo_produto(produto_id)
        return saldo


class MovimentacaoEstoqueService:
    @staticmethod
    def gerar_codigo_pedido(prefixo: str = "MOV") -> str:
        agora = timezone.localtime()
        timestamp = agora.strftime("%Y%m%d-%H%M%S")
        microsegundos = f"{agora.microsecond:06d}"
        sufixo = secrets.token_hex(2).upper()
        return f"{prefixo}-{timestamp}-{microsegundos}-{sufixo}"

    @staticmethod
    def get_or_create_lote(produto_id: int, lote_info: dict) -> Lote:
        num = lote_info["numero_lote"].strip()
        lote = Lote.objects.filter(produto_id=produto_id, numero_lote=num).first()
        if lote:
            if lote_info.get("data_validade") and str(lote.data_validade) != str(lote_info["data_validade"]):
                raise ValidationError({"lote_info": "Este lote já existe com outra validade. Confira o cadastro antes de continuar."})
            return lote
        return Lote.objects.create(
            produto_id=produto_id,
            numero_lote=num,
            data_validade=lote_info["data_validade"],
            data_fabricacao=lote_info.get("data_fabricacao"),
        )

    @classmethod
    def _validar_lote_obrigatorio(cls, tipo_mov: str, produto: Produto, item_in: dict):
        if tipo_mov == TipoMovimentacao.DEVOLUCAO:
            return
        regras = ProdutoEstoqueHelper.regras_categoria_produto(produto)
        if not regras["rastreia_lote_validade"]:
            return
        if tipo_mov == TipoMovimentacao.ENTRADA:
            if item_in.get("lote_id"):
                return
            lote_info = item_in.get("lote_info")
            if lote_info and lote_info.get("numero_lote") and lote_info.get("data_validade"):
                return
        elif item_in.get("lote_id"):
            return
        raise ValidationError({"detail": f"O produto '{produto.nome}' exige controle de lote e validade."})

    @classmethod
    def _obter_custo_item(
        cls,
        tipo_mov: str,
        item_in: dict,
        produto: Produto,
        tipo_entrada: Optional[str] = None,
    ) -> Decimal:
        val_unit = item_in.get("valor_unitario")
        if tipo_mov == TipoMovimentacao.ENTRADA:
            if tipo_entrada in {TipoEntradaMaterial.DOACAO, TipoEntradaMaterial.EMPRESTIMO}:
                if val_unit is None:
                    return Decimal("0")
                if val_unit < 0:
                    raise ValidationError({"detail": f"O valor unitário do produto {produto.nome} não pode ser negativo."})
                return val_unit
            if val_unit is None or val_unit <= 0:
                raise ValidationError({"detail": f"Informe o preço de aquisição do produto {produto.nome}."})
            return val_unit

        if tipo_mov == TipoMovimentacao.DEVOLUCAO and item_in.get("movimentacao_origem_id"):
            item_orig = MovimentacaoEstoqueItem.objects.filter(pk=item_in["movimentacao_origem_id"]).first()
            if item_orig and item_orig.valor_unitario:
                return item_orig.valor_unitario

        if item_in.get("estoque_origem_id"):
            saldo = SaldoEstoqueService.find_by_key_locked(
                item_in["estoque_origem_id"],
                produto.id,
                item_in.get("lote_id"),
            )
            if saldo and saldo.custo_medio > 0:
                return saldo.custo_medio
        return produto.valor_unitario

    @classmethod
    def _apply_item_effect(cls, tipo_mov: str, item: MovimentacaoEstoqueItem):
        qtd_estoque = item.quantidade

        if tipo_mov == TipoMovimentacao.ENTRADA:
            if not item.estoque_destino_id:
                raise ValidationError({"detail": "Almoxarifado de destino obrigatório para ENTRADA."})
            SaldoEstoqueService.adicionar_com_custo(
                item.estoque_destino_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )
        elif tipo_mov in {TipoMovimentacao.SAIDA, TipoMovimentacao.PERDA}:
            if not item.estoque_origem_id:
                raise ValidationError({"detail": "Almoxarifado de origem obrigatório para SAÍDA/PERDA."})
            SaldoEstoqueService.remover(item.estoque_origem_id, item.produto_id, item.lote_id, qtd_estoque)
        elif tipo_mov == TipoMovimentacao.TRANSFERENCIA:
            if not item.estoque_origem_id or not item.estoque_destino_id:
                raise ValidationError({"detail": "Origem e Destino obrigatórios para TRANSFERÊNCIA."})
            SaldoEstoqueService.remover(item.estoque_origem_id, item.produto_id, item.lote_id, qtd_estoque)
            SaldoEstoqueService.adicionar_com_custo(
                item.estoque_destino_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )
        elif tipo_mov == TipoMovimentacao.DEVOLUCAO:
            if not item.estoque_destino_id:
                raise ValidationError({"detail": "Almoxarifado de destino obrigatório para DEVOLUÇÃO."})
            if item.estoque_origem_id:
                SaldoEstoqueService.remover(item.estoque_origem_id, item.produto_id, item.lote_id, qtd_estoque)
            SaldoEstoqueService.adicionar_com_custo(
                item.estoque_destino_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )

    @classmethod
    def _revert_item_effect(cls, tipo_mov: str, item: MovimentacaoEstoqueItem):
        qtd_estoque = item.quantidade

        if tipo_mov == TipoMovimentacao.ENTRADA and item.estoque_destino_id:
            SaldoEstoqueService.reverter_adicao_com_custo(
                item.estoque_destino_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )
        elif tipo_mov in {TipoMovimentacao.SAIDA, TipoMovimentacao.PERDA} and item.estoque_origem_id:
            SaldoEstoqueService.adicionar_com_custo(
                item.estoque_origem_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )
        elif tipo_mov == TipoMovimentacao.TRANSFERENCIA and item.estoque_origem_id and item.estoque_destino_id:
            SaldoEstoqueService.adicionar_com_custo(
                item.estoque_origem_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )
            SaldoEstoqueService.reverter_adicao_com_custo(
                item.estoque_destino_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )
        elif tipo_mov == TipoMovimentacao.DEVOLUCAO and item.estoque_destino_id:
            if item.estoque_origem_id:
                SaldoEstoqueService.adicionar_com_custo(
                    item.estoque_origem_id,
                    item.produto_id,
                    item.lote_id,
                    qtd_estoque,
                    item.valor_unitario,
                )
            SaldoEstoqueService.reverter_adicao_com_custo(
                item.estoque_destino_id,
                item.produto_id,
                item.lote_id,
                qtd_estoque,
                item.valor_unitario,
            )

    @classmethod
    def _preparar_item(cls, mov: MovimentacaoEstoque, item_in: dict) -> dict:
        """Valida e normaliza um item sem aplicar seus efeitos no saldo."""
        tipo_mov, tipo_entrada = mov.tipo, mov.tipo_entrada
        produto = Produto.objects.select_related("categoria").filter(pk=item_in["produto_id"], ativo=True).first()
        if not produto:
            raise NotFound(f"Produto {item_in['produto_id']} não encontrado ou inativo.")

        origem, destino = item_in.get("estoque_origem_id"), item_in.get("estoque_destino_id")
        for estoque_id in (origem, destino):
            if estoque_id and not Estoque.objects.filter(pk=estoque_id, ativo=True).exists():
                raise ValidationError({"itens": f"Almoxarifado {estoque_id} não encontrado ou inativo."})
        if tipo_mov == TipoMovimentacao.ENTRADA and (not destino or origem):
            raise ValidationError({"itens": "Entradas exigem apenas almoxarifado de destino."})
        if tipo_mov in (TipoMovimentacao.SAIDA, TipoMovimentacao.PERDA) and (not origem or destino):
            raise ValidationError({"itens": "Saída/perda exige apenas almoxarifado de origem."})
        if tipo_mov == TipoMovimentacao.TRANSFERENCIA and (not origem or not destino or origem == destino):
            raise ValidationError({"itens": "Informe almoxarifados de origem e destino diferentes."})
        if tipo_mov == TipoMovimentacao.DEVOLUCAO and not destino:
            raise ValidationError({"itens": "Devolução exige almoxarifado de destino."})
        if item_in.get("lote_id") and not Lote.objects.filter(pk=item_in["lote_id"], produto=produto).exists():
            raise ValidationError({"itens": "O lote informado não pertence ao produto."})

        cls._validar_lote_obrigatorio(tipo_mov, produto, item_in)

        lote_id = item_in.get("lote_id")
        if item_in.get("lote_info"):
            lote = cls.get_or_create_lote(produto.id, item_in["lote_info"])
            lote_id = lote.id

        unidade_entrada_id = None
        quantidade_embalagem = None
        fator_conversao_entrada = None
        if tipo_mov == TipoMovimentacao.ENTRADA:
            raw_un_ent = item_in.get("unidade_entrada_id")
            raw_qtd_emb = item_in.get("quantidade_embalagem")
            raw_fator_ent = item_in.get("fator_conversao_entrada")
            if any(v is not None for v in (raw_un_ent, raw_qtd_emb, raw_fator_ent)):
                if not raw_un_ent or not raw_qtd_emb or not raw_fator_ent:
                    raise ValidationError(
                        {
                            "detail": (
                                "Para conversão de embalagem na entrada, informe unidade de entrada, "
                                "quantidade de embalagens e fator de conversão."
                            )
                        }
                    )
                if not UnidadeMedida.objects.filter(pk=raw_un_ent, ativo=True).exists():
                    raise NotFound("Unidade de entrada não encontrada ou inativa.")
                unidade_entrada_id = raw_un_ent
                quantidade_embalagem = raw_qtd_emb
                fator_conversao_entrada = raw_fator_ent

        qtd_item = item_in.get("quantidade") or Decimal("0")
        if qtd_item <= 0 and quantidade_embalagem and fator_conversao_entrada:
            qtd_item = quantidade_embalagem * fator_conversao_entrada
        if qtd_item <= 0 and item_in.get("tipo_dosagem_id") and item_in.get("dose_solicitada"):
            qtd_item = ProdutoEstoqueHelper.calcular_quantidade_dispensacao(
                produto, item_in["dose_solicitada"], item_in["tipo_dosagem_id"]
            )
        if qtd_item <= 0:
            raise ValidationError({"detail": "A quantidade do item deve ser maior que zero."})

        custo_unitario = cls._obter_custo_item(
            tipo_mov,
            {**item_in, "lote_id": lote_id},
            produto,
            tipo_entrada=tipo_entrada,
        )

        return dict(
            produto=produto,
            tipo_dosagem_id=item_in.get("tipo_dosagem_id"),
            dose_solicitada=item_in.get("dose_solicitada"),
            lote_id=lote_id,
            quantidade=qtd_item,
            valor_unitario=custo_unitario,
            valor_total=qtd_item * custo_unitario,
            unidade_entrada_id=unidade_entrada_id,
            quantidade_embalagem=quantidade_embalagem,
            fator_conversao_entrada=fator_conversao_entrada,
            estoque_origem_id=item_in.get("estoque_origem_id"),
            estoque_destino_id=item_in.get("estoque_destino_id"),
            movimentacao_origem_item_id=item_in.get("movimentacao_origem_id"),
        )

    @classmethod
    @transaction.atomic
    def create_movimentacao(
        cls,
        data: dict,
        usuario_id: int,
        *,
        pedido_item_ids: list[int | None] | None = None,
        origem_devolucao: Optional[MovimentacaoEstoque] = None,
    ) -> MovimentacaoEstoque:
        itens_in = data.get("itens") or []
        if not itens_in:
            raise ValidationError({"detail": "Informe ao menos um item."})

        tipo_mov = data["tipo"]
        tipo_entrada = None
        if tipo_mov == TipoMovimentacao.ENTRADA:
            tipo_entrada = data.get("tipo_entrada") or TipoEntradaMaterial.COMPRA
            if not data.get("fornecedor_id"):
                if tipo_entrada == TipoEntradaMaterial.DOACAO:
                    raise ValidationError({"detail": "Informe o doador (empresa/fornecedor) para entradas por Doação."})
                if tipo_entrada == TipoEntradaMaterial.EMPRESTIMO:
                    raise ValidationError({"detail": "Informe a empresa/fornecedor para entradas por Empréstimo."})
                raise ValidationError({"detail": "Informe o fornecedor para entradas por Compra."})
            if tipo_entrada == TipoEntradaMaterial.COMPRA:
                tem_nf = bool((data.get("numero_nota_fiscal") or "").strip()) or bool(data.get("nota_fiscal_id"))
                if not tem_nf:
                    raise ValidationError({"detail": "Informe a nota fiscal para entradas do tipo Compra."})

        if origem_devolucao is None and data.get("setor_id"):
            setor = Setor.objects.filter(pk=data["setor_id"], ativo=True).first()
            if not setor:
                raise NotFound("Setor não encontrado ou inativo.")

        if data.get("fornecedor_id"):
            forn = Fornecedor.objects.filter(pk=data["fornecedor_id"], ativo=True).first()
            if not forn:
                raise NotFound("Fornecedor não encontrado ou inativo.")

        if data.get("nota_fiscal_id") and tipo_mov != TipoMovimentacao.ENTRADA:
            raise ValidationError({"detail": "A nota fiscal só pode ser vinculada a movimentações de entrada."})

        list(Produto.objects.select_for_update().filter(pk__in=[i["produto_id"] for i in itens_in]).order_by("pk"))

        data_mov = data.get("data_movimentacao") or timezone.now()
        mov = MovimentacaoEstoque.objects.create(
            tipo=tipo_mov,
            tipo_entrada=tipo_entrada,
            setor_id=data.get("setor_id"),
            usuario_id=usuario_id,
            fornecedor_id=data.get("fornecedor_id"),
            nota_fiscal_id=data.get("nota_fiscal_id"),
            internacao_id=data.get("internacao_id"),
            atendimento_id=data.get("atendimento_id"),
            prescricao_id=data.get("prescricao_id"),
            observacao=data.get("observacao"),
            numero_nota_fiscal=data.get("numero_nota_fiscal"),
            codigo_pedido=data.get("codigo_pedido") or cls.gerar_codigo_pedido("MOV"),
            data_movimentacao=data_mov,
        )

        for idx, item_in in enumerate(itens_in):
            item_db = MovimentacaoEstoqueItem.objects.create(
                movimentacao=mov,
                pedido_item_id=pedido_item_ids[idx] if pedido_item_ids else None,
                **cls._preparar_item(mov, item_in),
            )
            cls._apply_item_effect(tipo_mov, item_db)

        return mov

    @classmethod
    @transaction.atomic
    def create_devolucao(
        cls,
        itens_devolucao: list[dict],
        usuario_id: int,
        observacao: str | None = None,
    ) -> MovimentacaoEstoque:
        if not itens_devolucao:
            raise ValidationError({"detail": "Nenhum item informado para devolução."})

        origem_ids = [d["movimentacao_origem_id"] for d in itens_devolucao]
        produtos_ids = MovimentacaoEstoqueItem.objects.filter(pk__in=origem_ids).values_list("produto_id", flat=True)
        list(Produto.objects.select_for_update().filter(pk__in=produtos_ids).order_by("pk"))
        itens_origem = list(
            MovimentacaoEstoqueItem.objects.select_related("movimentacao", "produto").filter(id__in=origem_ids)
        )
        if not itens_origem:
            raise NotFound("Itens de origem não encontrados.")

        por_id = {i.id: i for i in itens_origem}
        retornos = (
            MovimentacaoEstoqueItem.objects.filter(movimentacao_origem_item_id__in=origem_ids)
            .values("movimentacao_origem_item_id")
            .annotate(total=Sum("quantidade"))
        )
        ja_devolvido = {r["movimentacao_origem_item_id"]: (r["total"] or Decimal("0")) for r in retornos}
        acumulado: dict[int, Decimal] = {}

        origem_ref = itens_origem[0].movimentacao
        novos_itens = []

        for d in itens_devolucao:
            item_id = d["movimentacao_origem_id"]
            item_orig = por_id.get(item_id)
            if not item_orig:
                raise NotFound(f"Item de origem #{item_id} não encontrado.")
            if item_orig.movimentacao.tipo not in {TipoMovimentacao.SAIDA, TipoMovimentacao.TRANSFERENCIA}:
                raise ValidationError(
                    {"detail": f"O item #{item_id} não pertence a uma SAÍDA ou TRANSFERÊNCIA e não pode ser devolvido."}
                )

            ja_foi = ja_devolvido.get(item_id, Decimal("0")) + acumulado.get(item_id, Decimal("0"))
            disponivel = item_orig.quantidade - ja_foi
            if d["quantidade"] > disponivel:
                raise ValidationError(
                    {
                        "detail": (
                            f"Quantidade insuficiente para devolver o item {item_orig.produto.nome}. "
                            f"Disponível: {disponivel}"
                        )
                    }
                )
            acumulado[item_id] = acumulado.get(item_id, Decimal("0")) + d["quantidade"]
            is_transf = item_orig.movimentacao.tipo == TipoMovimentacao.TRANSFERENCIA
            novos_itens.append(
                {
                    "produto_id": item_orig.produto_id,
                    "quantidade": d["quantidade"],
                    "estoque_origem_id": item_orig.estoque_destino_id if is_transf else None,
                    "estoque_destino_id": item_orig.estoque_origem_id,
                    "lote_id": item_orig.lote_id,
                    "movimentacao_origem_id": item_orig.id,
                }
            )

        payload = {
            "tipo": TipoMovimentacao.DEVOLUCAO,
            "setor_id": origem_ref.setor_id,
            "internacao_id": origem_ref.internacao_id,
            "atendimento_id": origem_ref.atendimento_id,
            "prescricao_id": origem_ref.prescricao_id,
            "observacao": (observacao or "").strip() or None,
            "codigo_pedido": cls.gerar_codigo_pedido("DEV"),
            "itens": novos_itens,
        }
        return cls.create_movimentacao(payload, usuario_id, origem_devolucao=origem_ref)

    @classmethod
    @transaction.atomic
    def descartar_lote_vencido(cls, estoque_id: int, produto_id: int, lote_id: int, usuario_id: int) -> MovimentacaoEstoque:
        list(Produto.objects.select_for_update().filter(pk=produto_id))
        saldo = SaldoEstoqueService.find_by_key_locked(estoque_id, produto_id, lote_id)
        if not saldo or saldo.quantidade <= 0:
            raise ValidationError({"detail": "Não há saldo disponível neste lote para descarte."})

        lote = get_object_or_404(Lote, pk=lote_id)
        qtd_descarte = saldo.quantidade
        custo = saldo.custo_medio or saldo.produto.valor_unitario

        SaldoEstoqueService.remover(estoque_id, produto_id, lote_id, qtd_descarte)

        mov = MovimentacaoEstoque.objects.create(
            tipo=TipoMovimentacao.PERDA,
            usuario_id=usuario_id,
            codigo_pedido=cls.gerar_codigo_pedido("PRD"),
            data_movimentacao=timezone.now(),
            numero_nota_fiscal=f"DESC-LOTE-{lote.numero_lote}",
        )
        MovimentacaoEstoqueItem.objects.create(
            movimentacao=mov,
            produto_id=produto_id,
            lote_id=lote_id,
            quantidade=qtd_descarte,
            valor_unitario=custo,
            valor_total=qtd_descarte * custo,
            estoque_origem_id=estoque_id,
        )
        return mov

    @classmethod
    @transaction.atomic
    def delete_movimentacao(cls, mov: MovimentacaoEstoque):
        from .edicao_movimentacao import bloqueios_edicao
        mov = MovimentacaoEstoque.objects.select_for_update().get(pk=mov.pk)
        itens = list(mov.itens.select_related("produto").all())
        list(Produto.objects.select_for_update().filter(pk__in={i.produto_id for i in itens}).order_by("pk"))
        bloqueios = bloqueios_edicao(mov, itens)
        if bloqueios:
            raise ConflictError("A movimentação possui itens já movimentados ou vinculados a dispensações/devoluções e não pode ser excluída.")

        for item in itens:
            cls._revert_item_effect(mov.tipo, item)
        mov.delete()


class PedidoEstoqueService:
    @staticmethod
    def gerar_codigo_pedido(dispensacao: bool = False) -> str:
        agora = timezone.localtime()
        timestamp = agora.strftime("%Y%m%d-%H%M%S")
        sufixo = secrets.token_hex(2).upper()
        prefixo = PREFIXO_DISPENSACAO if dispensacao else "PED-"
        return f"{prefixo}{timestamp}-{sufixo}"

    @classmethod
    @transaction.atomic
    def criar_pedido(cls, data: dict, usuario_id: int, *, dispensacao: bool = False) -> PedidoEstoque:
        itens_in = data.get("itens") or []
        if not itens_in:
            raise ValidationError({"detail": "Informe ao menos um item no pedido."})

        if not dispensacao:
            produto_ids = {item["produto_id"] for item in itens_in}
            ativos_count = Produto.objects.filter(id__in=produto_ids, ativo=True).count()
            if ativos_count != len(produto_ids):
                raise ValidationError(
                    {"detail": "Um ou mais produtos selecionados não podem ser incluídos em pedidos de materiais."}
                )

        if (
            data.get("estoque_origem_id")
            and data.get("estoque_destino_id")
            and int(data["estoque_origem_id"]) == int(data["estoque_destino_id"])
        ):
            raise ValidationError(
                {"detail": "O estoque solicitante e o estoque atendedor devem ser diferentes."}
            )

        if dispensacao or data.get("tipo_pedido") == TipoPedidoEstoque.PRESCRICAO:
            tipo_pedido = TipoPedidoEstoque.PRESCRICAO
        elif data.get("tipo_pedido") == TipoPedidoEstoque.ENTRE_ESTOQUES or data.get("estoque_destino_id"):
            tipo_pedido = TipoPedidoEstoque.ENTRE_ESTOQUES
        else:
            tipo_pedido = TipoPedidoEstoque.SETOR

        pedido = PedidoEstoque.objects.create(
            codigo_pedido=cls.gerar_codigo_pedido(dispensacao),
            tipo_pedido=tipo_pedido,
            status=StatusPedido.PENDENTE,
            setor_id=data.get("setor_id"),
            usuario_id=usuario_id,
            estoque_origem_id=data.get("estoque_origem_id"),
            estoque_destino_id=data.get("estoque_destino_id"),
            internacao_id=data.get("internacao_id"),
            atendimento_id=data.get("atendimento_id"),
            prescricao_id=data.get("prescricao_id"),
            observacao=data.get("observacao"),
        )

        for item in itens_in:
            produto = get_object_or_404(Produto, pk=item["produto_id"])
            qtd_sol = item.get("quantidade_solicitada") or Decimal("0")
            if qtd_sol <= 0 and item.get("tipo_dosagem_id") and item.get("dose_solicitada"):
                qtd_sol = ProdutoEstoqueHelper.calcular_quantidade_dispensacao(
                    produto, item["dose_solicitada"], item["tipo_dosagem_id"]
                )
            if qtd_sol <= 0:
                raise ValidationError({"detail": "A quantidade solicitada deve ser maior que zero."})

            PedidoEstoqueItem.objects.create(
                pedido=pedido,
                produto=produto,
                tratamento_id=item.get("tratamento_id"),
                diluente_de_item_id=item.get("diluente_de_item_id"),
                diluente_de_nome=item.get("diluente_de_nome"),
                tipo_dosagem_id=item.get("tipo_dosagem_id"),
                dose_solicitada=item.get("dose_solicitada"),
                quantidade_solicitada=qtd_sol,
                lote_id=item.get("lote_id"),
                status=StatusItemPedido.PENDENTE,
            )

        return pedido

    @classmethod
    @transaction.atomic
    def validar_farmacia(
        cls,
        pedido: PedidoEstoque,
        usuario_id: int,
        itens_validar: list[dict],
        observacao_farmaceutica: Optional[str] = None,
    ) -> PedidoEstoque:
        is_prescricao = pedido.tipo_pedido == TipoPedidoEstoque.PRESCRICAO
        if not is_prescricao:
            raise ValidationError({"detail": "Apenas pedidos originados de prescrição passam por validação farmacêutica."})
        if pedido.status != StatusPedido.PENDENTE:
            raise ValidationError({"detail": "Apenas pedidos pendentes podem ser validados pelo farmacêutico."})

        if pedido.internacao_id:
            from apps.internacao.services import TratamentoAntimicrobianoService
            TratamentoAntimicrobianoService.suspender_vencidos(internacao_id=pedido.internacao_id)

        from apps.internacao.models import StatusTratamentoAntimicrobiano, TratamentoAntimicrobiano

        solicitacoes = {item["item_id"]: item for item in (itens_validar or [])}
        itens_pedido = list(pedido.itens.select_related("produto").all())
        algum_liberado = False

        for item in itens_pedido:
            sol = solicitacoes.get(item.id)
            qtd_liberada = (
                Decimal(str(sol["quantidade_liberada"]))
                if sol is not None
                else Decimal(str(item.quantidade_solicitada))
            )
            if qtd_liberada < 0:
                raise ValidationError({"detail": f"Quantidade liberada inválida para '{item.produto.nome}'."})

            if item.tratamento_id is not None and qtd_liberada > 0:
                trat = TratamentoAntimicrobiano.objects.filter(id=item.tratamento_id).first()
                if trat and (
                    trat.status != StatusTratamentoAntimicrobiano.ATIVO or trat.suspenso_em is not None
                ):
                    raise ValidationError(
                        {
                            "detail": (
                                f"Não é possível liberar '{item.produto.nome}': "
                                "o tratamento antimicrobiano está suspenso ou encerrado."
                            )
                        }
                    )

            item.quantidade_liberada = qtd_liberada
            if qtd_liberada == 0:
                item.status = StatusItemPedido.CANCELADO
            else:
                item.status = StatusItemPedido.PENDENTE
                algum_liberado = True
            item.save(update_fields=["quantidade_liberada", "status"])

        pedido.validado_por_id = usuario_id
        pedido.validado_em = timezone.now()
        if observacao_farmaceutica is not None:
            pedido.observacao_farmaceutica = observacao_farmaceutica.strip() or None
        pedido.status = StatusPedido.VALIDADO if algum_liberado else StatusPedido.CANCELADO
        pedido.save(update_fields=["validado_por_id", "validado_em", "observacao_farmaceutica", "status", "atualizado_em"])
        return pedido

    @classmethod
    @transaction.atomic
    def finalizar_pedido(
        cls,
        pedido: PedidoEstoque,
        usuario_id: int,
        itens_finalizar: Optional[list[dict]] = None,
    ) -> PedidoEstoque:
        is_prescricao = pedido.tipo_pedido == TipoPedidoEstoque.PRESCRICAO
        if is_prescricao:
            if pedido.status == StatusPedido.PENDENTE:
                raise ValidationError(
                    {"detail": "Este pedido de prescrição precisa ser validado pelo farmacêutico antes da baixa física."}
                )
            if pedido.status not in {StatusPedido.VALIDADO, StatusPedido.PARCIALMENTE_ATENDIDO}:
                raise ValidationError({"detail": "Pedido não está em estado que permite atendimento."})
        else:
            if pedido.status not in {StatusPedido.PENDENTE, StatusPedido.VALIDADO, StatusPedido.PARCIALMENTE_ATENDIDO}:
                raise ValidationError({"detail": "Pedido não está em estado que permite atendimento."})

        if pedido.internacao_id:
            from apps.internacao.services import TratamentoAntimicrobianoService
            TratamentoAntimicrobianoService.suspender_vencidos(internacao_id=pedido.internacao_id)

        from apps.internacao.models import StatusTratamentoAntimicrobiano, TratamentoAntimicrobiano

        solicitacoes = {item["item_id"]: item for item in (itens_finalizar or [])}
        quantidades: dict[int, Decimal] = {}
        estoques_origem: dict[int, int] = {}
        itens_pedido = list(pedido.itens.select_related("produto__categoria").all())

        for item in itens_pedido:
            sol = solicitacoes.get(item.id)
            limite_item = (
                item.quantidade_liberada
                if item.quantidade_liberada is not None
                else item.quantidade_solicitada
            )

            # Itens já atendidos (quantidade_atendida > 0) ou cancelados não podem ser editados
            if item.quantidade_atendida > 0 or item.status != StatusItemPedido.PENDENTE:
                if (
                    not solicitacoes
                    and not is_prescricao
                    and pedido.status == StatusPedido.PENDENTE
                    and item.status == StatusItemPedido.ATENDIDO
                    and item.quantidade_atendida > 0
                ):
                    quantidades[item.id] = item.quantidade_atendida
                    continue
                if sol and Decimal(str(sol["quantidade_atendida"])) != item.quantidade_atendida:
                    raise ValidationError(
                        {
                            "detail": (
                                f"O item '{item.produto.nome}' já foi atendido ou bloqueado e não pode ser alterado. "
                                "Apenas itens com quantidade atendida igual a 0 podem ser editados."
                            )
                        }
                    )
                continue

            # Item editável (status == PENDENTE e quantidade_atendida == 0)
            if not sol:
                continue

            qtd = Decimal(str(sol["quantidade_atendida"]))
            if qtd < 0:
                raise ValidationError({"detail": f"Quantidade inválida para '{item.produto.nome}'."})
            if qtd == 0:
                # Mantém o item PENDENTE (ex.: medicamento ACM ainda não solicitado)
                continue
            if qtd > limite_item:
                raise ValidationError(
                    {
                        "detail": (
                            f"A quantidade atendida de '{item.produto.nome}' excede o limite liberado ({limite_item})."
                        )
                    }
                )

            if item.tratamento_id is not None:
                trat = TratamentoAntimicrobiano.objects.filter(id=item.tratamento_id).first()
                if trat and (
                    trat.status != StatusTratamentoAntimicrobiano.ATIVO or trat.suspenso_em is not None
                ):
                    raise ValidationError(
                        {
                            "detail": (
                                f"Não é possível dispensar '{item.produto.nome}': "
                                "o tratamento antimicrobiano está suspenso ou encerrado."
                            )
                        }
                    )

            estoque_item_id = sol.get("estoque_origem_id") or pedido.estoque_origem_id
            if not estoque_item_id:
                raise ValidationError(
                    {"detail": f"Selecione o estoque/lote de origem para o produto '{item.produto.nome}'."}
                )

            item.quantidade_atendida = qtd
            item.lote_id = sol.get("lote_id") or item.lote_id
            item.status = StatusItemPedido.ATENDIDO
            item.save()
            quantidades[item.id] = qtd
            estoques_origem[item.id] = int(estoque_item_id)

        itens_atendidos = [item for item in itens_pedido if item.id in quantidades]
        if not itens_atendidos:
            raise ValidationError({"detail": "Nenhum item com quantidade maior que zero foi informado para atendimento."})

        for item in itens_atendidos:
            regras = ProdutoEstoqueHelper.regras_categoria_produto(item.produto)
            if regras["rastreia_lote_validade"] and not item.lote_id:
                raise ValidationError(
                    {"detail": f"Informe o lote para o produto '{item.produto.nome}' (controle de lote e validade)."}
                )

        tipo_mov_baixa = (
            TipoMovimentacao.TRANSFERENCIA
            if pedido.tipo_pedido == TipoPedidoEstoque.ENTRE_ESTOQUES or pedido.estoque_destino_id
            else TipoMovimentacao.SAIDA
        )

        mov_payload = {
            "tipo": tipo_mov_baixa,
            "setor_id": pedido.setor_id,
            "codigo_pedido": pedido.codigo_pedido,
            "internacao_id": pedido.internacao_id,
            "atendimento_id": pedido.atendimento_id,
            "prescricao_id": pedido.prescricao_id,
            "itens": [
                {
                    "produto_id": item.produto_id,
                    "quantidade": quantidades[item.id],
                    "lote_id": item.lote_id,
                    "estoque_origem_id": estoques_origem.get(item.id) or pedido.estoque_origem_id,
                    "estoque_destino_id": pedido.estoque_destino_id,
                }
                for item in itens_atendidos
            ],
        }

        pendente = any(
            item.status == StatusItemPedido.PENDENTE and item.quantidade_atendida == 0
            for item in itens_pedido
        )
        pedido.status = StatusPedido.PARCIALMENTE_ATENDIDO if pendente else StatusPedido.ATENDIDO
        pedido.save()

        MovimentacaoEstoqueService.create_movimentacao(
            mov_payload,
            usuario_id=usuario_id,
            pedido_item_ids=[item.id if item.tratamento_id is not None else None for item in itens_atendidos],
        )
        return pedido
