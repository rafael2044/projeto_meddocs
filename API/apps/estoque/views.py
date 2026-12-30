from datetime import datetime, time
from decimal import Decimal
from zoneinfo import ZoneInfo

from django.db import transaction
from django.db.models import F, Q, Sum
from django.db.models.deletion import ProtectedError
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import HasMedDocsPermission, require_any_permission, require_permission
from apps.core.pagination import MedDocsPagination
from apps.estoque.models import (
    PREFIXO_DISPENSACAO,
    CategoriaProduto,
    Estoque,
    FormaFarmaceutica,
    Fornecedor,
    GrupoFarmacologico,
    Lote,
    Medicamento,
    MedicamentoDiluente,
    MedicamentoDosagem,
    MedicamentoPrincipioAtivo,
    MedicamentoViaAdministracao,
    ModalidadeCadastro,
    MovimentacaoEstoque,
    MovimentacaoEstoqueItem,
    PedidoEstoque,
    PedidoEstoqueItem,
    PrincipioAtivo,
    Produto,
    SaldoEstoque,
    StatusCadastro,
    StatusItemPedido,
    StatusPedido,
    TipoDosagem,
    TipoMovimentacao,
    TipoPedidoEstoque,
    UnidadeMedida,
    ViaAdministracao,
)
from apps.estoque.serializers import (
    CategoriaProdutoSerializer,
    DevolucaoCreateSerializer,
    EstoqueSerializer,
    FormaFarmaceuticaSerializer,
    FornecedorSerializer,
    GrupoFarmacologicoSerializer,
    LoteSerializer,
    MedicamentoResponseSerializer,
    MovimentacaoEstoqueCreateSerializer,
    MovimentacaoEstoqueDetalheSerializer,
    MovimentacaoEstoqueUpdateSerializer,
    PedidoEstoqueCreateSerializer,
    PedidoEstoqueDetalheSerializer,
    PedidoEstoqueFinalizarSerializer,
    PedidoEstoqueItemDetalheSerializer,
    PedidoEstoqueItemUpdateSerializer,
    PedidoEstoqueValidarFarmaciaSerializer,
    PrincipioAtivoSerializer,
    ProdutoResponseSerializer,
    ProdutoWriteSerializer,
    SaldoEstoqueSerializer,
    TipoDosagemSerializer,
    UnidadeMedidaSerializer,
    ViaAdministracaoSerializer,
)
from apps.estoque.services import ConflictError, MovimentacaoEstoqueService, PedidoEstoqueService, ProdutoEstoqueHelper

BR_TZ = ZoneInfo("America/Sao_Paulo")


class EstoqueViewSet(viewsets.ModelViewSet):
    queryset = Estoque.objects.all().order_by("id")
    serializer_class = EstoqueSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "estoque:ler",
            "retrieve": "estoque:ler",
            "create": "estoque:criar",
            "partial_update": "estoque:atualizar",
            "destroy": "estoque:excluir",
        }
        return [require_permission(action_map.get(self.action, "estoque:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: Estoque):
        if (
            MovimentacaoEstoqueItem.objects.filter(
                Q(estoque_origem=instance) | Q(estoque_destino=instance)
            ).exists()
        ):
            raise ValidationError(
                {"detail": "Não é possível deletar, pois existem movimentações vinculadas a este almoxarifado."}
            )
        if SaldoEstoque.objects.filter(estoque=instance, quantidade__gt=0).exists():
            raise ValidationError(
                {"detail": "Não é possível deletar, pois este almoxarifado possui saldo positivo de produtos."}
            )
        if Produto.objects.filter(estoque_padrao=instance).exists():
            raise ValidationError(
                {"detail": "Não é possível excluir almoxarifado que é padrão de algum produto."}
            )
        if PedidoEstoque.objects.filter(Q(estoque_origem=instance) | Q(estoque_destino=instance)).exists():
            raise ValidationError(
                {"detail": "Não é possível excluir almoxarifado com pedidos de estoque vinculados."}
            )
        instance.delete()


class CategoriaProdutoViewSet(viewsets.ModelViewSet):
    queryset = CategoriaProduto.objects.all().order_by("id")
    serializer_class = CategoriaProdutoSerializer
    pagination_class = None
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = [
        "id",
        "nome",
        "sigla",
        "descricao",
        "ativo",
        "categoria_pai__nome",
        "almoxarifado_padrao__nome",
        "criado_em",
    ]

    def get_permissions(self):
        action_map = {
            "list": "categoria_produto:ler",
            "retrieve": "categoria_produto:ler",
            "create": "categoria_produto:criar",
            "partial_update": "categoria_produto:atualizar",
            "destroy": "categoria_produto:excluir",
        }
        return [require_permission(action_map.get(self.action, "categoria_produto:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        categoria_pai_id = self.request.query_params.get("categoria_pai_id")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if categoria_pai_id:
            qs = qs.filter(categoria_pai_id=int(categoria_pai_id))
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: CategoriaProduto):
        if instance.produtos.exists():
            raise ValidationError({"detail": "Não é possível excluir categoria de produto com produtos vinculados."})
        if instance.subcategorias.exists():
            raise ValidationError(
                {"detail": "Não é possível excluir categoria de produto com subcategorias vinculadas."}
            )
        instance.delete()


class UnidadeMedidaViewSet(viewsets.ModelViewSet):
    queryset = UnidadeMedida.objects.all().order_by("id")
    serializer_class = UnidadeMedidaSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "sigla", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "unidade_medida:ler",
            "retrieve": "unidade_medida:ler",
            "create": "unidade_medida:criar",
            "partial_update": "unidade_medida:atualizar",
            "destroy": "unidade_medida:excluir",
        }
        return [require_permission(action_map.get(self.action, "unidade_medida:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        sigla = self.request.query_params.get("sigla")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if sigla:
            qs = qs.filter(sigla__icontains=sigla)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: UnidadeMedida):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {"detail": "Não é possível excluir unidade de medida vinculada a produtos."}
            ) from exc


class FormaFarmaceuticaViewSet(viewsets.ModelViewSet):
    queryset = FormaFarmaceutica.objects.all().order_by("id")
    serializer_class = FormaFarmaceuticaSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "permite_reconstituicao", "ativo"]

    def get_permissions(self):
        action_map = {
            "list": "medicamento:ler",
            "retrieve": "medicamento:ler",
            "create": "medicamento:criar",
            "partial_update": "medicamento:atualizar",
            "destroy": "medicamento:excluir",
        }
        return [require_permission(action_map.get(self.action, "medicamento:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: FormaFarmaceutica):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {"detail": "Não é possível excluir forma farmacêutica em uso por medicamentos."}
            ) from exc


class GrupoFarmacologicoViewSet(viewsets.ModelViewSet):
    queryset = GrupoFarmacologico.objects.all().order_by("id")
    serializer_class = GrupoFarmacologicoSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "grupo_farmacologico:ler",
            "retrieve": "grupo_farmacologico:ler",
            "create": "grupo_farmacologico:criar",
            "partial_update": "grupo_farmacologico:atualizar",
            "destroy": "grupo_farmacologico:excluir",
        }
        return [require_permission(action_map.get(self.action, "grupo_farmacologico:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        return qs


class PrincipioAtivoViewSet(viewsets.ModelViewSet):
    queryset = PrincipioAtivo.objects.all().order_by("nome")
    serializer_class = PrincipioAtivoSerializer
    pagination_class = MedDocsPagination
    http_method_names = ["get", "post", "patch", "put", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "classe_terapeutica", "status", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "medicamento:ler",
            "retrieve": "medicamento:ler",
            "create": "medicamento:criar",
            "update": "medicamento:atualizar",
            "partial_update": "medicamento:atualizar",
            "destroy": "medicamento:excluir",
        }
        return [require_permission(action_map.get(self.action, "medicamento:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = (self.request.query_params.get("nome") or "").strip()
        busca = (self.request.query_params.get("busca") or "").strip()
        classe = (self.request.query_params.get("classe_terapeutica") or "").strip()
        status_param = self.request.query_params.get("status")
        if status_param is None:
            status_param = self.request.query_params.get("ativo")

        if nome:
            qs = qs.filter(nome__icontains=nome)
        if classe:
            qs = qs.filter(classe_terapeutica__icontains=classe)
        if busca:
            qs = qs.filter(
                Q(nome__icontains=busca)
                | Q(classe_terapeutica__icontains=busca)
                | Q(descricao__icontains=busca)
            )
        if status_param is not None and status_param != "":
            qs = qs.filter(status=str(status_param).lower() in ("true", "1", "sim", "ativo"))
        return qs

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        if "skip" in request.query_params or "limit" in request.query_params or "offset" in request.query_params:
            page = self.paginate_queryset(qs)
            if page is not None:
                serializer = self.get_serializer(page, many=True)
                return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    def perform_destroy(self, instance):
        if MedicamentoPrincipioAtivo.objects.filter(principio_ativo=instance).exists():
            raise ValidationError(
                {"detail": "Não é possível excluir: existem medicamentos vinculados a este princípio ativo."}
            )
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {"detail": "Não é possível excluir: existem registros vinculados a este princípio ativo."}
            ) from exc


class TipoDosagemViewSet(viewsets.ModelViewSet):
    queryset = TipoDosagem.objects.all().order_by("id")
    serializer_class = TipoDosagemSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "tipo_dosagem:ler",
            "retrieve": "tipo_dosagem:ler",
            "create": "tipo_dosagem:criar",
            "partial_update": "tipo_dosagem:atualizar",
            "destroy": "tipo_dosagem:excluir",
        }
        return [require_permission(action_map.get(self.action, "tipo_dosagem:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: TipoDosagem):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError({"detail": "Não é possível excluir tipo de dosagem em uso."}) from exc


class ViaAdministracaoViewSet(viewsets.ModelViewSet):
    queryset = ViaAdministracao.objects.all().order_by("id")
    serializer_class = ViaAdministracaoSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = [
        "id",
        "nome",
        "habilita_diluicao",
        "aplica_balanco",
        "classificacao_balanco",
        "ativo",
        "criado_em",
    ]

    def get_permissions(self):
        if self.action == "list":
            return [HasMedDocsPermission()]
        action_map = {
            "retrieve": "via_administracao:ler",
            "create": "via_administracao:criar",
            "partial_update": "via_administracao:atualizar",
            "destroy": "via_administracao:excluir",
        }
        return [require_permission(action_map.get(self.action, "via_administracao:ler"))()]

    def list(self, request, *args, **kwargs):
        user = request.user
        aplica_balanco = request.query_params.get("aplica_balanco")
        ativo = request.query_params.get("ativo")

        if not user.has_meddocs_permission("via_administracao:ler"):
            aplica_true = aplica_balanco and aplica_balanco.lower() in {"true", "1"}
            ativo_not_false = ativo is None or ativo.lower() in {"true", "1"}
            if not (aplica_true and ativo_not_false and user.has_meddocs_permission("balanco_hidrico:criar")):
                raise PermissionDenied("Permissão insuficiente para consultar vias de administração.")

        return super().list(request, *args, **kwargs)

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        aplica_balanco = self.request.query_params.get("aplica_balanco")
        classificacao = self.request.query_params.get("classificacao")

        if not self.request.user.has_meddocs_permission("via_administracao:ler"):
            qs = qs.filter(ativo=True, aplica_balanco=True)
        else:
            if ativo is not None:
                qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
            if aplica_balanco is not None:
                qs = qs.filter(aplica_balanco=aplica_balanco.lower() in {"true", "1"})

        if nome:
            qs = qs.filter(nome__icontains=nome)
        if classificacao:
            qs = qs.filter(classificacao_balanco=classificacao)
        return qs

    def perform_destroy(self, instance: ViaAdministracao):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError({"detail": "Não é possível excluir via de administração em uso."}) from exc


class FornecedorViewSet(viewsets.ModelViewSet):
    queryset = Fornecedor.objects.all().order_by("id")
    serializer_class = FornecedorSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = [
        "id",
        "razao_social",
        "nome_fantasia",
        "cnpj",
        "telefone",
        "email",
        "ativo",
        "criado_em",
    ]

    def get_permissions(self):
        action_map = {
            "list": "fornecedor:ler",
            "retrieve": "fornecedor:ler",
            "create": "fornecedor:criar",
            "partial_update": "fornecedor:atualizar",
            "destroy": "fornecedor:excluir",
        }
        return [require_permission(action_map.get(self.action, "fornecedor:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        razao_social = self.request.query_params.get("razao_social")
        cnpj = self.request.query_params.get("cnpj")
        ativo = self.request.query_params.get("ativo")
        if razao_social:
            qs = qs.filter(razao_social__icontains=razao_social)
        if cnpj:
            digits = "".join(filter(str.isdigit, cnpj))
            qs = qs.filter(cnpj__icontains=digits or cnpj)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs


class ProdutoViewSet(viewsets.ModelViewSet):
    queryset = (
        Produto.objects.select_related(
            "unidade",
            "categoria__categoria_pai",
            "estoque_padrao",
        )
        .prefetch_related("saldos")
        .all()
        .order_by("id")
    )
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = [
        "id",
        "nome",
        "codigo_barras",
        "valor_unitario",
        "status_cadastro",
        "gerenciado_por",
        "ativo",
        "categoria__nome",
        "unidade__sigla",
        "estoque_padrao__nome",
        "criado_em",
    ]

    def get_serializer_class(self):
        if self.action in {"create", "partial_update"}:
            return ProdutoWriteSerializer
        return ProdutoResponseSerializer

    def get_permissions(self):
        action_map = {
            "list": "produto:ler",
            "retrieve": "produto:ler",
            "create": "produto:criar",
            "partial_update": "produto:atualizar",
            "destroy": "produto:excluir",
        }
        return [require_permission(action_map.get(self.action, "produto:ler"))()]

    def _ids_categoria_e_subcategorias(self, categoria_id: int) -> set[int]:
        todas = CategoriaProduto.objects.all()
        filhos_por_pai: dict[int, list[int]] = {}
        for cat in todas:
            if cat.categoria_pai_id:
                filhos_por_pai.setdefault(cat.categoria_pai_id, []).append(cat.id)
        resultado = {categoria_id}
        pendentes = [categoria_id]
        while pendentes:
            atual = pendentes.pop()
            for filho_id in filhos_por_pai.get(atual, []):
                if filho_id not in resultado:
                    resultado.add(filho_id)
                    pendentes.append(filho_id)
        return resultado

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params

        nome = params.get("nome")
        categoria_id = params.get("categoria_id")
        status_cadastro = params.get("status_cadastro")
        estoque_id = params.get("estoque_id")
        saldo_estoque_id = params.get("saldo_estoque_id")
        medicamento = params.get("medicamento")
        gerenciado_por = params.get("gerenciado_por")
        ativo = params.get("ativo")
        apenas_com_saldo = params.get("apenas_com_saldo")
        para_pedido_material = params.get("para_pedido_material")

        if nome:
            qs = qs.filter(nome__icontains=nome)
        if categoria_id:
            cat_ids = self._ids_categoria_e_subcategorias(int(categoria_id))
            qs = qs.filter(categoria_id__in=cat_ids)
        if status_cadastro:
            qs = qs.filter(status_cadastro=status_cadastro)
        if estoque_id:
            qs = qs.filter(estoque_padrao_id=int(estoque_id))
        if saldo_estoque_id:
            qs = qs.filter(saldos__estoque_id=int(saldo_estoque_id), saldos__quantidade__gt=0).distinct()
        if medicamento is not None:
            has_med = medicamento.lower() in {"true", "1"}
            qs = qs.filter(medicamento__isnull=not has_med)
        if gerenciado_por:
            qs = qs.filter(gerenciado_por=gerenciado_por)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        if apenas_com_saldo and apenas_com_saldo.lower() in {"true", "1"}:
            qs = qs.filter(saldos__quantidade__gt=0).distinct()
        if para_pedido_material and para_pedido_material.lower() in {"true", "1"}:
            qs = qs.filter(ativo=True)

        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        produto = serializer.save()
        return Response(ProdutoResponseSerializer(produto).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        produto = serializer.save()
        return Response(ProdutoResponseSerializer(produto).data)

    def perform_destroy(self, instance: Produto):
        if instance.movimentacoes.exists():
            raise ValidationError(
                {
                    "detail": (
                        "Não é possível deletar, pois existem movimentações de estoque vinculadas a este produto."
                    )
                }
            )
        if instance.lotes.exists():
            raise ValidationError({"detail": "Não é possível excluir produto com lotes vinculados."})
        if hasattr(instance, "medicamento") and instance.medicamento is not None:
            raise ValidationError({"detail": "Não é possível excluir produto com medicamento vinculado."})
        if instance.saldos.exists():
            raise ValidationError({"detail": "Não é possível excluir produto com saldo em estoque."})
        if instance.pedidos_itens.exists():
            raise ValidationError({"detail": "Não é possível excluir produto com pedidos de estoque vinculados."})
        instance.delete()


class MedicamentoViewSet(viewsets.ModelViewSet):
    queryset = (
        Medicamento.objects.select_related(
            "produto__categoria__categoria_pai",
            "grupo_terapeutico",
            "forma_farmaceutica_ref",
            "solvente_reconstituicao__produto",
        )
        .prefetch_related(
            "principios_ativos",
            "dosagens__tipo_dosagem",
            "vias_administracao__via_administracao",
            "diluentes__produto",
            "diluentes__dosagens__tipo_dosagem",
        )
        .all()
        .order_by("id")
    )
    serializer_class = MedicamentoResponseSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    ordering_fields = [
        "id",
        "nome",
        "sigla",
        "fabricante",
        "concentracao",
        "apresentacao",
        "tipo_apresentacao",
        "produto__nome",
        "grupo_terapeutico__nome",
        "forma_farmaceutica_ref__nome",
        "criado_em",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [
                require_any_permission(
                    "medicamento:ler",
                    "atendimento:ler",
                    "atendimento:atualizar",
                    "prescricao:criar",
                    "prescricao:ler",
                )()
            ]
        action_map = {
            "create": "medicamento:criar",
            "partial_update": "medicamento:atualizar",
        }
        return [require_permission(action_map.get(self.action, "medicamento:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params

        produto_id = params.get("produto_id")
        busca = params.get("busca")
        categoria_id = params.get("categoria_id")
        apenas_prescritivos = params.get("apenas_prescritivos")
        is_diluente = params.get("is_diluente")
        is_solucao_base = params.get("is_solucao_base")
        para_componente_solucao = params.get("para_componente_solucao")
        permite_prescricao_ambulatorial = params.get("permite_prescricao_ambulatorial")
        tipo_apresentacao = params.get("tipo_apresentacao")
        excluir_tipo_apresentacao = params.get("excluir_tipo_apresentacao")

        if produto_id:
            qs = qs.filter(produto_id=int(produto_id))
        if busca:
            qs = qs.filter(
                Q(nome__icontains=busca) | Q(sigla__icontains=busca) | Q(produto__nome__icontains=busca)
            )
        if categoria_id:
            qs = qs.filter(produto__categoria_id=int(categoria_id))
        if apenas_prescritivos and apenas_prescritivos.lower() in {"true", "1"}:
            qs = qs.filter(produto__ativo=True, produto__status_cadastro=StatusCadastro.COMPLETO)
        if is_diluente is not None:
            qs = qs.filter(is_diluente=is_diluente.lower() in {"true", "1"})
        if is_solucao_base is not None:
            qs = qs.filter(is_solucao_base=is_solucao_base.lower() in {"true", "1"})
        if permite_prescricao_ambulatorial is not None:
            qs = qs.filter(
                permite_prescricao_ambulatorial=permite_prescricao_ambulatorial.lower() in {"true", "1"}
            )
        if para_componente_solucao and para_componente_solucao.lower() in {"true", "1"}:
            qs = qs.filter(produto__ativo=True, produto__status_cadastro=StatusCadastro.COMPLETO)
        if tipo_apresentacao:
            qs = qs.filter(tipo_apresentacao=tipo_apresentacao)
        if excluir_tipo_apresentacao:
            qs = qs.exclude(tipo_apresentacao=excluir_tipo_apresentacao)

        return qs

    def _validar_reconstituicao(self, data: dict, atual: Medicamento | None = None):
        def val(campo):
            return data.get(campo, getattr(atual, campo, None))

        forma_id = val("forma_farmaceutica_id")
        if forma_id is None and atual:
            forma_id = atual.forma_farmaceutica_ref_id
        forma = FormaFarmaceutica.objects.filter(pk=forma_id).first() if forma_id else None

        if forma_id is not None and (
            forma is None or (not forma.ativo and forma_id != getattr(atual, "forma_farmaceutica_ref_id", None))
        ):
            raise ValidationError({"forma_farmaceutica_id": "Selecione uma forma farmacêutica ativa."})

        exige = val("exige_reconstituicao")
        if not exige:
            data["solvente_reconstituicao_id"] = None
            data["volume_reconstituicao"] = None
            data["concentracao_resultante_reconstituicao"] = None
            return

        if "concentracao_resultante_reconstituicao" in data:
            conc = (data["concentracao_resultante_reconstituicao"] or "").strip()
            data["concentracao_resultante_reconstituicao"] = conc or None

        if not forma or not forma.permite_reconstituicao:
            raise ValidationError(
                {"forma_farmaceutica_id": "A forma farmacêutica selecionada não permite reconstituição."}
            )

        solvente_id = val("solvente_reconstituicao_id")
        volume = val("volume_reconstituicao")
        if solvente_id is None or volume is None or Decimal(str(volume)) <= 0 or solvente_id == getattr(atual, "id", None):
            raise ValidationError(
                {"solvente_reconstituicao_id": "Informe o volume e selecione outro medicamento como solvente."}
            )
        solvente = Medicamento.objects.select_related("produto").filter(pk=solvente_id).first()
        if not solvente or not solvente.is_diluente or not solvente.produto.ativo:
            raise ValidationError(
                {"solvente_reconstituicao_id": "Selecione um medicamento ativo marcado como Usado como Diluente."}
            )

    def _validar_diluentes(self, ids: list[int], permite_diluicao: bool, med_id: int | None = None) -> list[Medicamento]:
        if not permite_diluicao:
            return []
        if not ids or len(ids) != len(set(ids)) or (med_id is not None and med_id in ids):
            raise ValidationError({"diluentes_ids": "Informe diluentes distintos para este medicamento."})
        diluentes = list(
            Medicamento.objects.select_related("produto").filter(
                id__in=ids,
                is_diluente=True,
                produto__ativo=True,
                produto__status_cadastro=StatusCadastro.COMPLETO,
            )
        )
        if len(diluentes) != len(ids):
            raise ValidationError({"diluentes_ids": "Selecione apenas diluentes ativos e com cadastro completo."})
        return diluentes

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        data = dict(request.data)
        produto_id = data.get("produto_id")
        produto = get_object_or_404(Produto, pk=produto_id)

        if produto.gerenciado_por == ModalidadeCadastro.NUTRICAO:
            raise ValidationError({"detail": "Complete este produto pelo cadastro de dietas da Nutrição."})
        if Medicamento.objects.filter(produto=produto).exists():
            raise ValidationError({"detail": "Já existe um medicamento vinculado a este produto."})

        self._validar_reconstituicao(data, None)

        grupo_id = data.get("grupo_terapeutico_id")
        if grupo_id and not GrupoFarmacologico.objects.filter(pk=grupo_id).exists():
            raise ValidationError({"grupo_terapeutico_id": "Grupo terapêutico não encontrado."})

        principios_ids = data.get("principios_ativos_ids") or []
        principios = list(PrincipioAtivo.objects.filter(id__in=principios_ids))
        if len(principios) != len(set(principios_ids)):
            raise ValidationError({"principios_ativos_ids": "Princípio ativo informado não encontrado."})

        permite_dil = bool(data.get("permite_diluicao", False))
        diluentes = self._validar_diluentes(data.get("diluentes_ids") or [], permite_dil, None)

        med = Medicamento.objects.create(
            produto=produto,
            permite_diluicao=permite_dil,
            is_solucao_base=bool(data.get("is_solucao_base", False)),
            is_diluente=bool(data.get("is_diluente", False)),
            sigla=data.get("sigla"),
            codigo_barras=data.get("codigo_barras"),
            material_referencia=data.get("material_referencia"),
            descricao_etiqueta=data.get("descricao_etiqueta"),
            nome=data.get("nome"),
            fabricante=data.get("fabricante"),
            grupo_terapeutico_id=grupo_id,
            apresentacao=data.get("apresentacao"),
            concentracao=data.get("concentracao"),
            etiqueta_frasco=data.get("etiqueta_frasco"),
            etiqueta_seringa=data.get("etiqueta_seringa"),
            tipo_apresentacao=data.get("tipo_apresentacao"),
            forma_farmaceutica_ref_id=data.get("forma_farmaceutica_id"),
            exige_reconstituicao=bool(data.get("exige_reconstituicao", False)),
            volume_reconstituicao=data.get("volume_reconstituicao"),
            concentracao_resultante_reconstituicao=data.get("concentracao_resultante_reconstituicao"),
            solvente_reconstituicao_id=data.get("solvente_reconstituicao_id"),
            potencia=data.get("potencia"),
            composicao=data.get("composicao"),
            descricao=data.get("descricao"),
            is_alta_vigilancia=bool(data.get("is_alta_vigilancia", False)),
            is_dupla_checagem=bool(data.get("is_dupla_checagem", False)),
            is_refrigerado=bool(data.get("is_refrigerado", False)),
            is_fotossensivel=bool(data.get("is_fotossensivel", False)),
            is_padronizado=bool(data.get("is_padronizado", False)),
            permite_dose_fracionada=bool(data.get("permite_dose_fracionada", False)),
            gera_dispensacao=bool(data.get("gera_dispensacao", True)),
            permite_prescricao_ambulatorial=bool(data.get("permite_prescricao_ambulatorial", False)),
            dose_maxima_mg_kg=data.get("dose_maxima_mg_kg") or None,
            validade_dias=data.get("validade_dias") if data.get("validade_dias") not in ("", None) else None,
            condicoes_armazenamento=data.get("condicoes_armazenamento") or None,
            avisos_clinicos=data.get("avisos_clinicos") or None,
            detalhes_json=data.get("detalhes_json"),
        )

        for p in principios:
            MedicamentoPrincipioAtivo.objects.create(medicamento=med, principio_ativo=p)
        for dil in diluentes:
            MedicamentoDiluente.objects.create(medicamento=med, diluente=dil)
        for dos in data.get("dosagens") or []:
            MedicamentoDosagem.objects.create(
                medicamento=med,
                tipo_dosagem_id=dos["tipo_dosagem_id"],
                fator_conversao=Decimal(str(dos.get("fator_conversao") or 1)),
            )
        for via in data.get("vias_administracao") or []:
            MedicamentoViaAdministracao.objects.create(
                medicamento=med,
                via_administracao_id=via["via_administracao_id"],
            )

        produto.status_cadastro = StatusCadastro.COMPLETO
        produto.save()

        return Response(MedicamentoResponseSerializer(med).data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def partial_update(self, request, *args, **kwargs):
        med = self.get_object()
        data = dict(request.data)

        if {
            "forma_farmaceutica_id",
            "exige_reconstituicao",
            "volume_reconstituicao",
            "solvente_reconstituicao_id",
            "concentracao_resultante_reconstituicao",
        } & data.keys():
            self._validar_reconstituicao(data, med)

        if "grupo_terapeutico_id" in data and data["grupo_terapeutico_id"]:
            if not GrupoFarmacologico.objects.filter(pk=data["grupo_terapeutico_id"]).exists():
                raise ValidationError({"grupo_terapeutico_id": "Grupo terapêutico não encontrado."})

        if "principios_ativos_ids" in data and data["principios_ativos_ids"] is not None:
            pids = data.pop("principios_ativos_ids")
            principios = list(PrincipioAtivo.objects.filter(id__in=pids))
            if len(principios) != len(set(pids)):
                raise ValidationError({"principios_ativos_ids": "Princípio ativo informado não encontrado."})
            MedicamentoPrincipioAtivo.objects.filter(medicamento=med).delete()
            for p in principios:
                MedicamentoPrincipioAtivo.objects.create(medicamento=med, principio_ativo=p)

        diluentes_ids = data.pop("diluentes_ids", None)
        if diluentes_ids is not None or "permite_diluicao" in data:
            permite = bool(data.get("permite_diluicao", med.permite_diluicao))
            if diluentes_ids is None:
                diluentes_ids = list(med.diluentes.values_list("id", flat=True))
            diluentes = self._validar_diluentes(diluentes_ids, permite, med.id)
            MedicamentoDiluente.objects.filter(medicamento=med).delete()
            for dil in diluentes:
                MedicamentoDiluente.objects.create(medicamento=med, diluente=dil)

        if "dosagens" in data and data["dosagens"] is not None:
            dosagens = data.pop("dosagens")
            med.dosagens.all().delete()
            for dos in dosagens:
                MedicamentoDosagem.objects.create(
                    medicamento=med,
                    tipo_dosagem_id=dos["tipo_dosagem_id"],
                    fator_conversao=Decimal(str(dos.get("fator_conversao") or 1)),
                )

        if "vias_administracao" in data and data["vias_administracao"] is not None:
            vias = data.pop("vias_administracao")
            med.vias_administracao.all().delete()
            for via in vias:
                MedicamentoViaAdministracao.objects.create(
                    medicamento=med,
                    via_administracao_id=via["via_administracao_id"],
                )

        field_map = {
            "forma_farmaceutica_id": "forma_farmaceutica_ref_id",
        }
        allowed_fields = {
            "permite_diluicao",
            "is_solucao_base",
            "is_diluente",
            "sigla",
            "codigo_barras",
            "material_referencia",
            "descricao_etiqueta",
            "nome",
            "fabricante",
            "grupo_terapeutico_id",
            "apresentacao",
            "concentracao",
            "etiqueta_frasco",
            "etiqueta_seringa",
            "tipo_apresentacao",
            "forma_farmaceutica_id",
            "exige_reconstituicao",
            "volume_reconstituicao",
            "concentracao_resultante_reconstituicao",
            "solvente_reconstituicao_id",
            "potencia",
            "composicao",
            "descricao",
            "is_alta_vigilancia",
            "is_dupla_checagem",
            "is_refrigerado",
            "is_fotossensivel",
            "is_padronizado",
            "permite_dose_fracionada",
            "gera_dispensacao",
            "permite_prescricao_ambulatorial",
            "dose_maxima_mg_kg",
            "validade_dias",
            "condicoes_armazenamento",
            "avisos_clinicos",
            "detalhes_json",
        }
        for k, v in data.items():
            if k in allowed_fields:
                if k in {"dose_maxima_mg_kg", "validade_dias"} and v == "":
                    v = None
                setattr(med, field_map.get(k, k), v)
        med.save()

        med.produto.status_cadastro = StatusCadastro.COMPLETO
        med.produto.save()

        return Response(MedicamentoResponseSerializer(med).data)


class LoteViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Lote.objects.all().order_by("data_validade", "id")
    serializer_class = LoteSerializer
    permission_classes = [require_permission("produto:ler")]

    def get_queryset(self):
        qs = super().get_queryset()
        produto_id = self.request.query_params.get("produto_id")
        numero_lote = self.request.query_params.get("numero_lote")
        if produto_id:
            qs = qs.filter(produto_id=int(produto_id))
        if numero_lote:
            qs = qs.filter(numero_lote__icontains=numero_lote)
        return qs


class SaldoEstoqueListView(APIView):
    permission_classes = [require_permission("estoque:ler")]

    def get(self, request):
        estoque_id = request.query_params.get("estoque_id")
        produto_id = request.query_params.get("produto_id")
        lote_id = request.query_params.get("lote_id")
        apenas_positivos_param = request.query_params.get("apenas_positivos", "true")
        apenas_positivos = apenas_positivos_param.lower() in {"true", "1"}

        qs = SaldoEstoque.objects.select_related("estoque", "produto__unidade", "lote").all()
        if estoque_id:
            qs = qs.filter(estoque_id=int(estoque_id))
        if produto_id:
            qs = qs.filter(produto_id=int(produto_id))
        if lote_id:
            qs = qs.filter(lote_id=int(lote_id))
        if apenas_positivos:
            qs = qs.filter(quantidade__gt=0)

        qs = qs.order_by("estoque_id", "produto_id")
        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        return paginator.get_paginated_response(SaldoEstoqueSerializer(page, many=True).data)


class LotesDisponiveisView(APIView):
    permission_classes = [require_permission("estoque:ler")]

    def get(self, request, estoque_id: int, produto_id: int):
        saldos = (
            SaldoEstoque.objects.select_related("lote", "estoque")
            .filter(estoque_id=estoque_id, produto_id=produto_id, quantidade__gt=0)
            .order_by(F("lote__data_validade").asc(nulls_last=True))
        )
        resultado = [
            {
                "estoque_id": s.estoque_id,
                "estoque_nome": s.estoque.nome if s.estoque else None,
                "lote_id": s.lote_id,
                "numero_lote": s.lote.numero_lote if s.lote else "SEM LOTE",
                "data_validade": s.lote.data_validade if s.lote else None,
                "quantidade_disponivel": float(s.quantidade),
                "custo_medio": float(s.custo_medio),
            }
            for s in saldos
        ]
        return Response(resultado)


class LotesDisponiveisProdutoView(APIView):
    permission_classes = [require_permission("estoque:ler")]

    def get(self, request, produto_id: int):
        saldos = (
            SaldoEstoque.objects.select_related("lote", "estoque")
            .filter(produto_id=produto_id, quantidade__gt=0, estoque__ativo=True)
            .order_by(F("lote__data_validade").asc(nulls_last=True), "estoque__nome", "id")
        )
        resultado = [
            {
                "estoque_id": s.estoque_id,
                "estoque_nome": s.estoque.nome if s.estoque else None,
                "lote_id": s.lote_id,
                "numero_lote": s.lote.numero_lote if s.lote else "SEM LOTE",
                "data_validade": s.lote.data_validade if s.lote else None,
                "quantidade_disponivel": float(s.quantidade),
                "custo_medio": float(s.custo_medio),
            }
            for s in saldos
        ]
        return Response(resultado)


class MovimentacaoEstoqueViewSet(viewsets.ModelViewSet):
    queryset = (
        MovimentacaoEstoque.objects.select_related(
            "setor",
            "usuario",
            "fornecedor",
            "atendimento__paciente",
        )
        .prefetch_related(
            "itens__produto__unidade",
            "itens__unidade_entrada",
            "itens__lote",
            "itens__estoque_origem",
            "itens__estoque_destino",
            "itens__tipo_dosagem",
        )
        .all()
        .order_by("-data_movimentacao", "-id")
    )
    serializer_class = MovimentacaoEstoqueDetalheSerializer
    http_method_names = ["get", "post", "put", "delete", "head", "options"]
    ordering_fields = [
        "id",
        "tipo",
        "tipo_entrada",
        "data_movimentacao",
        "numero_nota_fiscal",
        "codigo_pedido",
        "setor__nome",
        "usuario__nome",
        "fornecedor__razao_social",
        "criado_em",
    ]

    def retrieve(self, request, *args, **kwargs):
        from .edicao_movimentacao import bloqueios_edicao
        mov = self.get_object()
        context = {**self.get_serializer_context(), "bloqueios_edicao": bloqueios_edicao(mov)}
        return Response(MovimentacaoEstoqueDetalheSerializer(mov, context=context).data)

    def update(self, request, *args, **kwargs):
        from .edicao_movimentacao import EdicaoMovimentacaoService, bloqueios_edicao
        atual = self.get_object()
        serializer = MovimentacaoEstoqueUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        mov = EdicaoMovimentacaoService.atualizar(atual.pk, serializer.validated_data)
        mov = self.get_queryset().get(pk=mov.pk)
        context = {**self.get_serializer_context(), "bloqueios_edicao": bloqueios_edicao(mov)}
        return Response(MovimentacaoEstoqueDetalheSerializer(mov, context=context).data)

    def get_permissions(self):
        action_map = {
            "list": "movimentacao_estoque:ler",
            "retrieve": "movimentacao_estoque:ler",
            "create": "movimentacao_estoque:criar",
            "devolucao": "movimentacao_estoque:devolver",
            "descartar_lote": "movimentacao_estoque:descartar",
            "update": "movimentacao_estoque:atualizar",
            "destroy": "movimentacao_estoque:excluir",
            "relatorio": "relatorio:estoque",
        }
        return [require_permission(action_map.get(self.action, "movimentacao_estoque:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params

        produto_id = params.get("produto_id")
        setor_id = params.get("setor_id")
        estoque_origem_id = params.get("estoque_origem_id")
        estoque_destino_id = params.get("estoque_destino_id")
        internacao_id = params.get("internacao_id")
        tipo = params.get("tipo")
        codigo_pedido = params.get("codigo_pedido")
        data_inicio = params.get("data_inicio")
        data_fim = params.get("data_fim")

        if produto_id:
            qs = qs.filter(itens__produto_id=int(produto_id)).distinct()
        if setor_id:
            qs = qs.filter(setor_id=int(setor_id))
        if estoque_origem_id:
            qs = qs.filter(itens__estoque_origem_id=int(estoque_origem_id)).distinct()
        if estoque_destino_id:
            qs = qs.filter(itens__estoque_destino_id=int(estoque_destino_id)).distinct()
        if internacao_id:
            qs = qs.filter(internacao_id=int(internacao_id))
        if tipo:
            qs = qs.filter(tipo=tipo)
        if codigo_pedido:
            qs = qs.filter(codigo_pedido__icontains=codigo_pedido)
        if data_inicio:
            dt_ini = datetime.combine(datetime.fromisoformat(data_inicio).date(), time.min).replace(tzinfo=BR_TZ)
            qs = qs.filter(data_movimentacao__gte=dt_ini)
        if data_fim:
            dt_fim = datetime.combine(datetime.fromisoformat(data_fim).date(), time.max).replace(tzinfo=BR_TZ)
            qs = qs.filter(data_movimentacao__lte=dt_fim)

        return qs

    def create(self, request, *args, **kwargs):
        serializer = MovimentacaoEstoqueCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        mov = MovimentacaoEstoqueService.create_movimentacao(
            serializer.validated_data,
            usuario_id=request.user.id,
        )
        return Response(MovimentacaoEstoqueDetalheSerializer(mov).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get", "post"], url_path="devolucao")
    def devolucao(self, request):
        if request.method == "POST":
            serializer = DevolucaoCreateSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            mov = MovimentacaoEstoqueService.create_devolucao(
                serializer.validated_data["itens"],
                usuario_id=request.user.id,
                observacao=serializer.validated_data.get("observacao"),
            )
            return Response(MovimentacaoEstoqueDetalheSerializer(mov).data, status=status.HTTP_201_CREATED)

        # GET /movimentacoes-estoque/devolucao/
        qs = self.get_queryset().filter(tipo=TipoMovimentacao.SAIDA)[:100]
        resultado = []
        for mov in qs:
            itens_fmt = []
            for item in mov.itens.all():
                qtd_dev = (
                    MovimentacaoEstoqueItem.objects.filter(movimentacao_origem_item_id=item.id).aggregate(
                        t=Sum("quantidade")
                    )["t"]
                    or Decimal("0.0")
                )
                itens_fmt.append(
                    {
                        "id": item.id,
                        "produto_id": item.produto_id,
                        "quantidade": float(item.quantidade),
                        "quantidade_devolvida": float(qtd_dev),
                        "valor_unitario": float(item.valor_unitario or 0),
                        "valor_total": float(item.valor_total or 0),
                        "lote_id": item.lote_id,
                        "estoque_origem_id": item.estoque_origem_id,
                        "tipo_dosagem_id": item.tipo_dosagem_id,
                        "dose_solicitada": float(item.dose_solicitada) if item.dose_solicitada else None,
                        "produto": (
                            {
                                "id": item.produto.id,
                                "nome": item.produto.nome,
                                "unidade": item.produto.unidade_nome,
                            }
                            if item.produto_id
                            else None
                        ),
                        "lote": (
                            {"id": item.lote.id, "numero_lote": item.lote.numero_lote} if item.lote_id else None
                        ),
                        "estoque_origem": (
                            {"id": item.estoque_origem.id, "nome": item.estoque_origem.nome}
                            if item.estoque_origem_id
                            else None
                        ),
                    }
                )
            resultado.append(
                {
                    "id": mov.id,
                    "tipo": mov.tipo,
                    "codigo_pedido": mov.codigo_pedido,
                    "data_movimentacao": mov.data_movimentacao.isoformat() if mov.data_movimentacao else None,
                    "setor_id": mov.setor_id,
                    "setor": {"id": mov.setor.id, "nome": mov.setor.nome} if mov.setor_id else None,
                    "itens": itens_fmt,
                }
            )
        return Response(resultado)

    @action(detail=False, methods=["post"], url_path="descartar-lote")
    def descartar_lote(self, request):
        estoque_id = int(request.query_params.get("estoque_id") or request.data.get("estoque_id") or 0)
        produto_id = int(request.query_params.get("produto_id") or request.data.get("produto_id") or 0)
        lote_id = int(request.query_params.get("lote_id") or request.data.get("lote_id") or 0)
        if not (estoque_id > 0 and produto_id > 0 and lote_id > 0):
            raise ValidationError({"detail": "Informe estoque_id, produto_id e lote_id válidos."})
        mov = MovimentacaoEstoqueService.descartar_lote_vencido(
            estoque_id=estoque_id,
            produto_id=produto_id,
            lote_id=lote_id,
            usuario_id=request.user.id,
        )
        return Response(MovimentacaoEstoqueDetalheSerializer(mov).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"], url_path="relatorio")
    def relatorio(self, request):
        qs = self.get_queryset()
        return Response(MovimentacaoEstoqueDetalheSerializer(qs, many=True).data)

    def perform_destroy(self, instance: MovimentacaoEstoque):
        MovimentacaoEstoqueService.delete_movimentacao(instance)


class PedidoEstoqueViewSet(viewsets.ModelViewSet):
    queryset = (
        PedidoEstoque.objects.select_related(
            "setor",
            "usuario",
            "validado_por",
            "estoque_origem",
            "estoque_destino",
            "atendimento__paciente",
        )
        .prefetch_related(
            "itens__produto__unidade",
            "itens__produto__categoria__categoria_pai",
            "itens__lote",
            "itens__tipo_dosagem",
        )
        .all()
        .order_by("-criado_em", "-id")
    )
    serializer_class = PedidoEstoqueDetalheSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    ordering_fields = [
        "id",
        "codigo_pedido",
        "tipo_pedido",
        "status",
        "setor__nome",
        "usuario__nome",
        "estoque_origem__nome",
        "estoque_destino__nome",
        "criado_em",
    ]

    def _check_acesso_pedido(self, request, acao: str) -> bool:
        disp_param = request.query_params.get("dispensacao", "false")
        dispensacao = disp_param.lower() in {"true", "1"}
        user = request.user
        if dispensacao:
            if not user.has_meddocs_permission("dispensacao:pagina"):
                raise PermissionDenied("Permissão insuficiente. Requer: dispensacao:pagina")
            if acao != "ler" and not user.has_meddocs_permission(f"dispensacao:{acao}"):
                raise PermissionDenied(f"Permissão insuficiente. Requer: dispensacao:{acao}")
        else:
            if not user.has_meddocs_permission(f"pedido_estoque:{acao}"):
                raise PermissionDenied(f"Permissão insuficiente. Requer: pedido_estoque:{acao}")
        return dispensacao

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params

        status_param = params.get("status")
        setor_id = params.get("setor_id")
        estoque_origem_id = params.get("estoque_origem_id")
        estoque_destino_id = params.get("estoque_destino_id")
        internacao_id = params.get("internacao_id")
        atendimento_id = params.get("atendimento_id")
        num_ficha = params.get("num_ficha")
        codigo_pedido = params.get("codigo_pedido")
        data_inicio = params.get("data_inicio")
        data_fim = params.get("data_fim")
        disp_param = params.get("dispensacao")
        entre_estoques_param = params.get("entre_estoques")
        tipo_pedido_param = params.get("tipo_pedido")

        if tipo_pedido_param:
            qs = qs.filter(tipo_pedido=tipo_pedido_param.strip().upper())
        else:
            if disp_param is not None:
                is_disp = disp_param.lower() in {"true", "1"}
                if is_disp:
                    qs = qs.filter(tipo_pedido=TipoPedidoEstoque.PRESCRICAO)
                else:
                    qs = qs.exclude(tipo_pedido=TipoPedidoEstoque.PRESCRICAO)

            if entre_estoques_param is not None:
                is_entre = entre_estoques_param.lower() in {"true", "1"}
                if is_entre:
                    qs = qs.filter(tipo_pedido=TipoPedidoEstoque.ENTRE_ESTOQUES)
                else:
                    qs = qs.filter(tipo_pedido=TipoPedidoEstoque.SETOR)

        if status_param:
            qs = qs.filter(status=status_param)
        if setor_id:
            qs = qs.filter(setor_id=int(setor_id))
        if estoque_origem_id:
            qs = qs.filter(estoque_origem_id=int(estoque_origem_id))
        if estoque_destino_id:
            qs = qs.filter(estoque_destino_id=int(estoque_destino_id))
        if internacao_id:
            qs = qs.filter(internacao_id=int(internacao_id))
        if atendimento_id:
            qs = qs.filter(atendimento_id=int(atendimento_id))
        if num_ficha:
            from apps.internacao.models import Internacao
            int_ids = list(Internacao.objects.filter(num_ficha=int(num_ficha)).values_list("id", flat=True))
            qs = qs.filter(Q(atendimento__num_ficha=int(num_ficha)) | Q(internacao_id__in=int_ids))
        if codigo_pedido:
            qs = qs.filter(codigo_pedido__icontains=codigo_pedido)
        if data_inicio:
            dt_ini = datetime.combine(datetime.fromisoformat(data_inicio).date(), time.min).replace(tzinfo=BR_TZ)
            qs = qs.filter(criado_em__gte=dt_ini)
        if data_fim:
            dt_fim = datetime.combine(datetime.fromisoformat(data_fim).date(), time.max).replace(tzinfo=BR_TZ)
            qs = qs.filter(criado_em__lte=dt_fim)

        return qs

    def list(self, request, *args, **kwargs):
        self._check_acesso_pedido(request, "ler")
        return super().list(request, *args, **kwargs)

    def retrieve(self, request, *args, **kwargs):
        self._check_acesso_pedido(request, "ler")
        return super().retrieve(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        if not request.user.has_meddocs_permission("pedido_estoque:criar"):
            raise PermissionDenied("Permissão insuficiente. Requer: pedido_estoque:criar")

        serializer = PedidoEstoqueCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data.get("prescricao_id") is not None or any(
            item.get("tratamento_id") is not None
            or item.get("diluente_de_item_id") is not None
            or item.get("diluente_de_nome") is not None
            for item in data["itens"]
        ):
            raise ValidationError({"detail": "Pedidos de prescrição são gerados ao gravar a prescrição."})

        pedido = PedidoEstoqueService.criar_pedido(data, usuario_id=request.user.id, dispensacao=False)
        return Response(PedidoEstoqueDetalheSerializer(pedido).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="validar-farmacia")
    @transaction.atomic
    def validar_farmacia(self, request, pk=None):
        user = request.user
        if not (
            user.has_meddocs_permission("dispensacao:pagina")
            and (
                user.has_meddocs_permission("dispensacao:validar")
                or user.has_meddocs_permission("dispensacao:finalizar")
            )
        ):
            raise PermissionDenied("Permissão insuficiente para validar pedido farmacêutico.")
        pedido = get_object_or_404(self.get_queryset().select_for_update(), pk=pk)
        serializer = PedidoEstoqueValidarFarmaciaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pedido = PedidoEstoqueService.validar_farmacia(
            pedido,
            usuario_id=user.id,
            itens_validar=serializer.validated_data["itens"],
            observacao_farmaceutica=serializer.validated_data.get("observacao_farmaceutica"),
        )
        pedido = self.get_queryset().get(pk=pedido.pk)
        return Response(PedidoEstoqueDetalheSerializer(pedido).data)

    @action(detail=True, methods=["post"], url_path="finalizar")
    @transaction.atomic
    def finalizar(self, request, pk=None):
        self._check_acesso_pedido(request, "finalizar")
        pedido = get_object_or_404(self.get_queryset().select_for_update(), pk=pk)
        itens_in = None
        if request.data:
            serializer = PedidoEstoqueFinalizarSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            itens_in = serializer.validated_data.get("itens")
        pedido = PedidoEstoqueService.finalizar_pedido(
            pedido,
            usuario_id=request.user.id,
            itens_finalizar=itens_in,
        )
        pedido = self.get_queryset().get(pk=pedido.pk)
        return Response(PedidoEstoqueDetalheSerializer(pedido).data)

    @action(detail=True, methods=["post"], url_path="cancelar")
    @transaction.atomic
    def cancelar(self, request, pk=None):
        self._check_acesso_pedido(request, "cancelar")
        pedido = get_object_or_404(self.get_queryset().select_for_update(), pk=pk)
        if pedido.status in {StatusPedido.ATENDIDO, StatusPedido.PARCIALMENTE_ATENDIDO}:
            raise ValidationError({"detail": "Não é possível cancelar um pedido já atendido."})
        pedido.status = StatusPedido.CANCELADO
        pedido.save()
        return Response(PedidoEstoqueDetalheSerializer(pedido).data)

    @action(detail=True, methods=["get"], url_path="itens-devolucao")
    def itens_devolucao(self, request, pk=None):
        self._check_acesso_pedido(request, "ler")
        pedido = get_object_or_404(self.get_queryset(), pk=pk)
        if pedido.status not in {StatusPedido.ATENDIDO, StatusPedido.PARCIALMENTE_ATENDIDO}:
            raise ValidationError(
                {"detail": "Somente pedidos já atendidos ou parcialmente atendidos podem ter devolução."}
            )

        itens_saida = list(
            MovimentacaoEstoqueItem.objects.select_related(
                "movimentacao",
                "produto",
                "produto__unidade",
                "lote",
                "estoque_origem",
                "estoque_destino",
            )
            .filter(
                Q(pedido_item__pedido_id=pedido.id) | Q(movimentacao__codigo_pedido=pedido.codigo_pedido),
                movimentacao__tipo__in=[TipoMovimentacao.SAIDA, TipoMovimentacao.TRANSFERENCIA],
            )
            .order_by("movimentacao__data_movimentacao", "id")
        )

        origem_ids = [item.id for item in itens_saida]
        retornos = (
            MovimentacaoEstoqueItem.objects.filter(movimentacao_origem_item_id__in=origem_ids)
            .values("movimentacao_origem_item_id")
            .annotate(total=Sum("quantidade"))
        )
        ja_devolvido = {r["movimentacao_origem_item_id"]: (r["total"] or Decimal("0")) for r in retornos}

        itens_fmt = []
        for item in itens_saida:
            qtd_disp = item.quantidade or Decimal("0")
            qtd_dev = ja_devolvido.get(item.id, Decimal("0"))
            qtd_avail = max(Decimal("0"), qtd_disp - qtd_dev)
            unidade_sigla = (
                item.produto.unidade.sigla if item.produto_id and item.produto.unidade_id else "UN"
            )
            itens_fmt.append(
                {
                    "movimentacao_origem_id": item.id,
                    "data_dispensacao": (
                        item.movimentacao.data_movimentacao.isoformat()
                        if item.movimentacao and item.movimentacao.data_movimentacao
                        else None
                    ),
                    "produto_id": item.produto_id,
                    "produto_nome": item.produto.nome if item.produto_id else "",
                    "unidade_sigla": unidade_sigla,
                    "lote_id": item.lote_id,
                    "numero_lote": item.lote.numero_lote if item.lote_id else None,
                    "data_validade": (
                        item.lote.data_validade.isoformat()
                        if item.lote_id and item.lote.data_validade
                        else None
                    ),
                    "estoque_id": item.estoque_origem_id,
                    "estoque_nome": item.estoque_origem.nome if item.estoque_origem_id else None,
                    "estoque_solicitante_id": item.estoque_destino_id,
                    "estoque_solicitante_nome": item.estoque_destino.nome if item.estoque_destino_id else None,
                    "quantidade_dispensada": float(qtd_disp),
                    "quantidade_devolvida": float(qtd_dev),
                    "quantidade_disponivel": float(qtd_avail),
                }
            )

        movs_dev = list(
            MovimentacaoEstoque.objects.select_related("usuario")
            .prefetch_related("itens__produto")
            .filter(
                tipo=TipoMovimentacao.DEVOLUCAO,
                itens__movimentacao_origem_item_id__in=origem_ids,
            )
            .distinct()
            .order_by("-data_movimentacao", "-id")
        )
        devolucoes_fmt = [
            {
                "id": m.id,
                "codigo_pedido": m.codigo_pedido,
                "data_movimentacao": m.data_movimentacao.isoformat() if m.data_movimentacao else None,
                "usuario_nome": m.usuario.nome if m.usuario_id else None,
                "observacao": m.observacao,
                "itens": [
                    {
                        "produto_nome": it.produto.nome if it.produto_id else "",
                        "quantidade": float(it.quantidade or 0),
                    }
                    for it in m.itens.all()
                ],
            }
            for m in movs_dev
        ]

        return Response(
            {
                "pedido_id": pedido.id,
                "codigo_pedido": pedido.codigo_pedido,
                "tipo_pedido": pedido.tipo_pedido,
                "prescricao_id": pedido.prescricao_id,
                "itens": itens_fmt,
                "devolucoes": devolucoes_fmt,
            }
        )

    @action(detail=True, methods=["post"], url_path="devolver")
    @transaction.atomic
    def devolver(self, request, pk=None):
        self._check_acesso_pedido(request, "devolver")
        pedido = get_object_or_404(self.get_queryset().select_for_update(), pk=pk)
        if pedido.status not in {StatusPedido.ATENDIDO, StatusPedido.PARCIALMENTE_ATENDIDO}:
            raise ValidationError(
                {"detail": "Somente pedidos já atendidos ou parcialmente atendidos podem ter devolução."}
            )

        serializer = DevolucaoCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        itens_in = serializer.validated_data["itens"]

        origem_validos = set(
            MovimentacaoEstoqueItem.objects.filter(
                Q(pedido_item__pedido_id=pedido.id) | Q(movimentacao__codigo_pedido=pedido.codigo_pedido),
                movimentacao__tipo__in=[TipoMovimentacao.SAIDA, TipoMovimentacao.TRANSFERENCIA],
            ).values_list("id", flat=True)
        )
        invalidos = [it["movimentacao_origem_id"] for it in itens_in if it["movimentacao_origem_id"] not in origem_validos]
        if invalidos:
            raise ValidationError(
                {"detail": "Um ou mais itens informados não pertencem a este pedido."}
            )

        mov = MovimentacaoEstoqueService.create_devolucao(
            itens_in,
            usuario_id=request.user.id,
            observacao=serializer.validated_data.get("observacao"),
        )
        return Response(MovimentacaoEstoqueDetalheSerializer(mov).data, status=status.HTTP_201_CREATED)


class ValidarItemPedidoView(APIView):
    @transaction.atomic
    def patch(self, request, item_id: int):
        disp_param = request.query_params.get("dispensacao", "false")
        dispensacao = disp_param.lower() in {"true", "1"}
        user = request.user

        if dispensacao:
            if not (
                user.has_meddocs_permission("dispensacao:pagina")
                and user.has_meddocs_permission("dispensacao:validar")
            ):
                raise PermissionDenied("Permissão insuficiente para validar item de dispensação.")
        elif not user.has_meddocs_permission("pedido_estoque:validar"):
            raise PermissionDenied("Permissão insuficiente. Requer: pedido_estoque:validar")

        item = get_object_or_404(
            PedidoEstoqueItem.objects.select_related("pedido", "produto", "lote", "tipo_dosagem"),
            pk=item_id,
        )
        if item.pedido.status in {StatusPedido.ATENDIDO, StatusPedido.CANCELADO}:
            raise ValidationError({"detail": "Pedido já finalizado ou cancelado."})
        if item.tratamento_id is not None:
            raise ValidationError({"detail": "Registre a liberação do antimicrobiano pela finalização do pedido."})

        serializer = PedidoEstoqueItemUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item.quantidade_atendida = serializer.validated_data["quantidade_atendida"]
        item.lote_id = serializer.validated_data.get("lote_id") or item.lote_id
        item.status = serializer.validated_data["status"]
        item.save()

        return Response(PedidoEstoqueItemDetalheSerializer(item).data)
