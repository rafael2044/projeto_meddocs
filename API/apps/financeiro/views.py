import json
from datetime import date, datetime
from decimal import Decimal
from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response

from apps.accounts.permissions import require_permission
from apps.assistencial.models import Atendimento, Procedimento, StatusAtendimento
from apps.assistencial.serializers import ProcedimentoSerializer
from apps.core.pagination import MedDocsPagination
from apps.core.utils import apply_ordering
from apps.financeiro.models import (
    Boleto,
    ContaPagar,
    NotaFiscal,
    StatusBoleto,
    StatusContaPagar,
)
from apps.financeiro.serializers import (
    ApuracaoContratoOutSerializer,
    BeneficiarioFinanceiroSerializer,
    BoletoListagemSerializer,
    BoletoWriteSerializer,
    CadastroAuxiliarSerializer,
    CentroCustoSerializer,
    ContaPagarOutSerializer,
    ContaPagarWriteSerializer,
    ContratoProfissionalOutSerializer,
    ContratoProfissionalWriteSerializer,
    CorrecaoPagamentoCreateSerializer,
    EstornoPagamentoCreateSerializer,
    ExecucaoRecorrenciasOutSerializer,
    FinalizarFaturamentoSerializer,
    NotaFiscalDetalheSerializer,
    NotaFiscalListagemSerializer,
    NotaFiscalWriteSerializer,
    PagamentoCreateSerializer,
    RecorrenciaOutSerializer,
    RecorrenciaWriteSerializer,
    RelatorioAgendamentosParametrosSerializer,
    TipoMaterialNotaSerializer,
    ValorProcedimentoInputSerializer,
)
from apps.financeiro.services import (
    BeneficiarioFinanceiroService,
    ContaPagarService,
    DashboardService,
    FaturamentoService,
    FinanceiroDocumentoService,
    RecorrenciaAutomaticaService,
    RelatorioService,
)


def _paginate_queryset(request, qs, serializer_class, context=None):
    paginator = MedDocsPagination()
    page = paginator.paginate_queryset(qs, request)
    serializer = serializer_class(page, many=True, context=context or {})
    return paginator.get_paginated_response(serializer.data)


# ==========================================
# Beneficiários Financeiros
# ==========================================

class BeneficiarioFinanceiroViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action == "list":
            return [require_permission("beneficiario_financeiro:ler")()]
        if self.action == "create":
            return [require_permission("beneficiario_financeiro:criar")()]
        if self.action in ["partial_update", "update"]:
            return [require_permission("beneficiario_financeiro:atualizar")()]
        return [require_permission("beneficiario_financeiro:ler")()]

    def list(self, request):
        busca = request.query_params.get("busca")
        incluir_inativos = (request.query_params.get("incluir_inativos") or "").lower() in ("true", "1")
        qs = BeneficiarioFinanceiroService.listar(busca=busca, incluir_inativos=incluir_inativos)
        qs = apply_ordering(
            qs,
            request,
            {"id", "nome", "documento", "tipo", "telefone", "email", "ativo", "criado_em"},
        )
        return Response(BeneficiarioFinanceiroSerializer(qs, many=True).data)

    def create(self, request):
        serializer = BeneficiarioFinanceiroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = BeneficiarioFinanceiroService.criar(serializer.validated_data)
        return Response(BeneficiarioFinanceiroSerializer(item).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, pk=None):
        serializer = BeneficiarioFinanceiroSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        item = BeneficiarioFinanceiroService.atualizar(int(pk), serializer.validated_data)
        return Response(BeneficiarioFinanceiroSerializer(item).data)

    def update(self, request, pk=None):
        return self.partial_update(request, pk=pk)


# ==========================================
# Notas Fiscais
# ==========================================

class NotaFiscalViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in ["list", "retrieve", "tipos_material", "anexo"]:
            if self.request.method == "POST":
                if self.action == "tipos_material":
                    return [require_permission("nota_fiscal:criar")()]
                return [require_permission("nota_fiscal:atualizar")()]
            return [require_permission("nota_fiscal:ler")()]
        if self.action == "create":
            return [require_permission("nota_fiscal:criar")()]
        if self.action == "cancelar":
            return [require_permission("nota_fiscal:cancelar")()]
        if self.action in ["update", "partial_update", "atualizar_tipo_material"]:
            return [require_permission("nota_fiscal:atualizar")()]
        if self.action == "destroy":
            return [require_permission("nota_fiscal:excluir")()]
        return [require_permission("nota_fiscal:ler")()]

    def list(self, request):
        qs = NotaFiscal.objects.select_related("fornecedor", "tipo_material").prefetch_related("boletos").order_by("-data_emissao", "-id")
        busca = request.query_params.get("busca")
        fornecedor_id = request.query_params.get("fornecedor_id")
        status_param = request.query_params.get("status")
        if busca:
            qs = qs.filter(
                Q(numero__icontains=busca)
                | Q(emitente_nome__icontains=busca)
                | Q(chave_acesso__icontains=busca)
            )
        if fornecedor_id:
            qs = qs.filter(fornecedor_id=fornecedor_id)
        if status_param:
            qs = qs.filter(status=status_param)
        qs = apply_ordering(
            qs,
            request,
            {
                "id",
                "numero",
                "serie",
                "emitente_nome",
                "fornecedor__razao_social",
                "tipo_material__nome",
                "data_emissao",
                "data_entrada",
                "valor_total",
                "status",
                "criado_em",
            },
        )
        return _paginate_queryset(request, qs, NotaFiscalListagemSerializer)

    def retrieve(self, request, pk=None):
        nota = FinanceiroDocumentoService().get_nota(int(pk))
        return Response(NotaFiscalDetalheSerializer(nota).data)

    def create(self, request):
        serializer = NotaFiscalWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nota = FinanceiroDocumentoService().create_nota(serializer.validated_data, request.user.id)
        return Response(NotaFiscalDetalheSerializer(nota).data, status=status.HTTP_201_CREATED)

    def update(self, request, pk=None):
        serializer = NotaFiscalWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        nota = FinanceiroDocumentoService().update_nota(int(pk), serializer.validated_data)
        return Response(NotaFiscalDetalheSerializer(nota).data)

    def partial_update(self, request, pk=None):
        return self.update(request, pk=pk)

    def destroy(self, request, pk=None):
        FinanceiroDocumentoService().delete_nota(int(pk))
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["patch"], url_path="cancelar")
    def cancelar(self, request, pk=None):
        nota = FinanceiroDocumentoService().cancelar_nota(int(pk))
        return Response(NotaFiscalDetalheSerializer(nota).data)

    @action(detail=False, methods=["get", "post"], url_path="tipos-material")
    def tipos_material(self, request):
        service = FinanceiroDocumentoService()
        if request.method == "GET":
            incluir_inativos = (request.query_params.get("incluir_inativos") or "").lower() in ("true", "1")
            qs = service.tipos_material(incluir_inativos=incluir_inativos)
            return Response(TipoMaterialNotaSerializer(qs, many=True).data)
        serializer = TipoMaterialNotaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = service.criar_tipo_material(serializer.validated_data["nome"])
        return Response(TipoMaterialNotaSerializer(item).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["put"], url_path=r"tipos-material/(?P<item_id>\d+)")
    def atualizar_tipo_material(self, request, item_id=None):
        serializer = TipoMaterialNotaSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        item = FinanceiroDocumentoService().atualizar_tipo_material(int(item_id), serializer.validated_data)
        return Response(TipoMaterialNotaSerializer(item).data)

    @action(detail=True, methods=["get", "post"], url_path="anexo")
    def anexo(self, request, pk=None):
        service = FinanceiroDocumentoService()
        nota = service.get_nota(int(pk))
        if request.method == "GET":
            return service.attachments.response_for(
                nota.anexo_nome_armazenado or "",
                nota.anexo_mime_type,
                nota.anexo_nome_original,
            )
        arquivo = request.FILES.get("arquivo")
        if not arquivo:
            raise ValidationError({"arquivo": "Envie o arquivo no campo 'arquivo'."})
        service.attach(nota, arquivo, "notas_fiscais")
        nota = service.get_nota(int(pk))
        return Response(NotaFiscalDetalheSerializer(nota).data)


# ==========================================
# Boletos
# ==========================================

class BoletoViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in ["list", "retrieve", "anexo", "comprovante"]:
            if self.request.method == "POST":
                return [require_permission("boleto:atualizar")()]
            return [require_permission("boleto:ler")()]
        if self.action == "create":
            return [require_permission("boleto:criar")()]
        if self.action == "cancelar":
            return [require_permission("boleto:cancelar")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("boleto:atualizar")()]
        if self.action == "destroy":
            return [require_permission("boleto:excluir")()]
        return [require_permission("boleto:ler")()]

    def list(self, request):
        qs = Boleto.objects.select_related("fornecedor", "nota_fiscal", "beneficiario").order_by("data_vencimento", "id")
        busca = request.query_params.get("busca")
        nota_fiscal_id = request.query_params.get("nota_fiscal_id")
        fornecedor_id = request.query_params.get("fornecedor_id")
        status_param = request.query_params.get("status")
        venc_ini = request.query_params.get("vencimento_inicio")
        venc_fim = request.query_params.get("vencimento_fim")

        if busca:
            qs = qs.filter(
                Q(numero_documento__icontains=busca)
                | Q(beneficiario_nome__icontains=busca)
                | Q(linha_digitavel__icontains=busca)
            )
        if nota_fiscal_id:
            qs = qs.filter(nota_fiscal_id=nota_fiscal_id)
        if fornecedor_id:
            qs = qs.filter(fornecedor_id=fornecedor_id)
        if status_param == StatusBoleto.VENCIDO:
            qs = qs.filter(Q(status=StatusBoleto.VENCIDO) | Q(status=StatusBoleto.PENDENTE, data_vencimento__lt=date.today()))
        elif status_param == StatusBoleto.PENDENTE:
            qs = qs.filter(status=StatusBoleto.PENDENTE, data_vencimento__gte=date.today())
        elif status_param:
            qs = qs.filter(status=status_param)
        if venc_ini:
            qs = qs.filter(data_vencimento__gte=venc_ini)
        if venc_fim:
            qs = qs.filter(data_vencimento__lte=venc_fim)

        qs = apply_ordering(
            qs,
            request,
            {
                "id",
                "numero_documento",
                "nosso_numero",
                "beneficiario_nome",
                "fornecedor__razao_social",
                "data_emissao",
                "data_vencimento",
                "data_pagamento",
                "valor",
                "valor_pago",
                "status",
                "criado_em",
            },
        )

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        for item in page:
            if FinanceiroDocumentoService._atualizar_status_vencimento(item):
                item.save(update_fields=["status", "atualizado_em"])
        serializer = BoletoListagemSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def retrieve(self, request, pk=None):
        boleto = FinanceiroDocumentoService().get_boleto(int(pk))
        return Response(BoletoListagemSerializer(boleto).data)

    def create(self, request):
        serializer = BoletoWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        boleto = FinanceiroDocumentoService().create_boleto(serializer.validated_data, request.user.id)
        return Response(BoletoListagemSerializer(boleto).data, status=status.HTTP_201_CREATED)

    def update(self, request, pk=None):
        serializer = BoletoWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        boleto = FinanceiroDocumentoService().update_boleto(int(pk), serializer.validated_data)
        return Response(BoletoListagemSerializer(boleto).data)

    def partial_update(self, request, pk=None):
        return self.update(request, pk=pk)

    def destroy(self, request, pk=None):
        FinanceiroDocumentoService().delete_boleto(int(pk))
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["patch"], url_path="cancelar")
    def cancelar(self, request, pk=None):
        boleto = FinanceiroDocumentoService().cancelar_boleto(int(pk))
        return Response(BoletoListagemSerializer(boleto).data)

    @action(detail=True, methods=["get", "post"], url_path="anexo")
    def anexo(self, request, pk=None):
        service = FinanceiroDocumentoService()
        boleto = service.get_boleto(int(pk))
        if request.method == "GET":
            return service.attachments.response_for(
                boleto.anexo_nome_armazenado or "",
                boleto.anexo_mime_type,
                boleto.anexo_nome_original,
            )
        arquivo = request.FILES.get("arquivo")
        if not arquivo:
            raise ValidationError({"arquivo": "Envie o arquivo no campo 'arquivo'."})
        service.attach(boleto, arquivo, "boletos")
        boleto = service.get_boleto(int(pk))
        return Response(BoletoListagemSerializer(boleto).data)

    @action(detail=True, methods=["get", "post"], url_path="comprovante")
    def comprovante(self, request, pk=None):
        service = FinanceiroDocumentoService()
        boleto = service.get_boleto(int(pk))
        if request.method == "GET":
            return service.attachments.response_for(
                boleto.comprovante_nome_armazenado or "",
                boleto.comprovante_mime_type,
                boleto.comprovante_nome_original,
            )
        arquivo = request.FILES.get("arquivo")
        if not arquivo:
            raise ValidationError({"arquivo": "Envie o arquivo no campo 'arquivo'."})
        boleto = service.attach_comprovante(int(pk), arquivo)
        return Response(BoletoListagemSerializer(boleto).data)


# ==========================================
# Contas a Pagar, Recorrências e Contratos Profissionais
# ==========================================

class ContaPagarViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in ["recorrencias", "alertas_recorrencias", "execucoes_recorrencias"]:
            if self.request.method == "POST":
                return [require_permission("conta_pagar:gerenciar_recorrencias")()]
            return [require_permission("conta_pagar:ler")()]
        if self.action in [
            "gerar_recorrencias",
            "executar_recorrencias_agora",
            "editar_recorrencia",
            "status_recorrencia",
        ]:
            return [require_permission("conta_pagar:gerenciar_recorrencias")()]
        if self.action in ["contratos_profissionais", "apuracoes_contrato"]:
            if self.request.method == "POST":
                return [require_permission("conta_pagar:gerenciar_contratos")()]
            return [require_permission("conta_pagar:ler")()]
        if self.action in ["atualizar_contrato", "cancelar_apuracao_contrato"]:
            return [require_permission("conta_pagar:gerenciar_contratos")()]
        if self.action in ["list", "retrieve", "auxiliares", "comprovante_pagamento"]:
            if self.request.method == "POST":
                return [require_permission("conta_pagar:criar")()]
            return [require_permission("conta_pagar:ler")()]
        if self.action in ["create", "criar_categoria", "criar_centro_custo"]:
            return [require_permission("conta_pagar:criar")()]
        if self.action in ["update", "partial_update", "atualizar_categoria", "atualizar_centro_custo"]:
            return [require_permission("conta_pagar:atualizar")()]
        if self.action in ["cancelar", "destroy"]:
            return [require_permission("conta_pagar:cancelar")()]
        if self.action == "pagar":
            return [require_permission("conta_pagar:pagar")()]
        if self.action in ["estornar_pagamento", "corrigir_pagamento"]:
            return [require_permission("conta_pagar:estornar")()]
        return [require_permission("conta_pagar:ler")()]

    def list(self, request):
        qs = (
            ContaPagar.objects.select_related("categoria", "centro_custo", "profissional", "beneficiario", "fornecedor")
            .prefetch_related("pagamentos", "rateios__centro_custo")
            .order_by("data_vencimento", "id")
        )
        busca = request.query_params.get("busca")
        status_param = request.query_params.get("status")
        categoria_id = request.query_params.get("categoria_id")
        centro_custo_id = request.query_params.get("centro_custo_id")
        competencia = request.query_params.get("competencia")

        if busca:
            qs = qs.filter(Q(descricao__icontains=busca) | Q(numero_documento__icontains=busca))
        if status_param:
            qs = qs.filter(status=status_param)
        if categoria_id:
            qs = qs.filter(categoria_id=categoria_id)
        if centro_custo_id:
            qs = qs.filter(Q(centro_custo_id=centro_custo_id) | Q(rateios__centro_custo_id=centro_custo_id)).distinct()
        if competencia:
            try:
                comp_date = datetime.strptime(competencia, "%Y-%m-%d").date().replace(day=1)
                fim_comp = ContaPagarService._adicionar_meses(comp_date, 1)
                qs = qs.filter(competencia__gte=comp_date, competencia__lt=fim_comp)
            except ValueError:
                pass
        qs = apply_ordering(
            qs,
            request,
            {
                "id",
                "descricao",
                "numero_documento",
                "tipo_beneficiario",
                "beneficiario_nome",
                "fornecedor__razao_social",
                "categoria__nome",
                "centro_custo__nome",
                "competencia",
                "data_emissao",
                "data_vencimento",
                "valor_original",
                "valor_liquido",
                "status",
                "criado_em",
            },
        )
        return _paginate_queryset(request, qs, ContaPagarOutSerializer)

    def retrieve(self, request, pk=None):
        conta = ContaPagarService().obter(int(pk))
        return Response(ContaPagarOutSerializer(conta).data)

    def create(self, request):
        serializer = ContaPagarWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        conta = ContaPagarService().criar(serializer.validated_data, request.user.id)
        return Response(ContaPagarOutSerializer(conta).data, status=status.HTTP_201_CREATED)

    def update(self, request, pk=None):
        serializer = ContaPagarWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        conta = ContaPagarService().atualizar(int(pk), serializer.validated_data)
        return Response(ContaPagarOutSerializer(conta).data)

    def partial_update(self, request, pk=None):
        return self.update(request, pk=pk)

    def destroy(self, request, pk=None):
        ContaPagarService().excluir(int(pk))
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["patch"], url_path="cancelar")
    def cancelar(self, request, pk=None):
        conta = ContaPagarService().cancelar(int(pk))
        return Response(ContaPagarOutSerializer(conta).data)

    @action(detail=False, methods=["get"], url_path="auxiliares")
    def auxiliares(self, request):
        incluir_inativos = (request.query_params.get("incluir_inativos") or "").lower() in ("true", "1")
        dados = ContaPagarService.auxiliares(incluir_inativos=incluir_inativos)
        return Response({
            "categorias": CadastroAuxiliarSerializer(dados["categorias"], many=True).data,
            "centros_custo": CentroCustoSerializer(dados["centros_custo"], many=True).data,
        })

    @action(detail=False, methods=["post"], url_path="categorias")
    def criar_categoria(self, request):
        serializer = CadastroAuxiliarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cat = ContaPagarService.criar_categoria(serializer.validated_data["nome"])
        return Response(CadastroAuxiliarSerializer(cat).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["put"], url_path=r"categorias/(?P<item_id>\d+)")
    def atualizar_categoria(self, request, item_id=None):
        serializer = CadastroAuxiliarSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        cat = ContaPagarService.atualizar_categoria(int(item_id), serializer.validated_data)
        return Response(CadastroAuxiliarSerializer(cat).data)

    @action(detail=False, methods=["post"], url_path="centros-custo")
    def criar_centro_custo(self, request):
        serializer = CentroCustoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cc = ContaPagarService.criar_centro_custo(serializer.validated_data["nome"])
        return Response(CentroCustoSerializer(cc).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["put"], url_path=r"centros-custo/(?P<item_id>\d+)")
    def atualizar_centro_custo(self, request, item_id=None):
        serializer = CentroCustoSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        cc = ContaPagarService.atualizar_centro_custo(int(item_id), serializer.validated_data)
        return Response(CentroCustoSerializer(cc).data)

    # --- Pagamentos ---
    @staticmethod
    def _extrair_payload_pagamento(request) -> dict:
        raw_payload = request.data.get("payload")
        if isinstance(raw_payload, str):
            try:
                return json.loads(raw_payload)
            except json.JSONDecodeError:
                raise ValidationError({"payload": "JSON inválido no campo payload."})
        if isinstance(raw_payload, dict):
            return raw_payload
        return request.data

    @action(detail=True, methods=["post"], url_path="pagamentos")
    def pagar(self, request, pk=None):
        dados_in = self._extrair_payload_pagamento(request)
        serializer = PagamentoCreateSerializer(data=dados_in)
        serializer.is_valid(raise_exception=True)
        comprovante = request.FILES.get("comprovante")
        conta = ContaPagarService().pagar(int(pk), serializer.validated_data, request.user.id, comprovante)
        return Response(ContaPagarOutSerializer(conta).data)

    @action(detail=True, methods=["post"], url_path=r"pagamentos/(?P<pagamento_id>\d+)/estornar")
    def estornar_pagamento(self, request, pk=None, pagamento_id=None):
        serializer = EstornoPagamentoCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        conta = ContaPagarService().estornar_pagamento(
            int(pk), int(pagamento_id), serializer.validated_data["motivo"], request.user.id
        )
        return Response(ContaPagarOutSerializer(conta).data)

    @action(detail=True, methods=["post"], url_path=r"pagamentos/(?P<pagamento_id>\d+)/corrigir")
    def corrigir_pagamento(self, request, pk=None, pagamento_id=None):
        dados_in = self._extrair_payload_pagamento(request)
        serializer = CorrecaoPagamentoCreateSerializer(data=dados_in)
        serializer.is_valid(raise_exception=True)
        comprovante = request.FILES.get("comprovante")
        conta = ContaPagarService().corrigir_pagamento(
            int(pk), int(pagamento_id), serializer.validated_data, request.user.id, comprovante
        )
        return Response(ContaPagarOutSerializer(conta).data)

    @action(detail=True, methods=["get"], url_path=r"pagamentos/(?P<pagamento_id>\d+)/comprovante")
    def comprovante_pagamento(self, request, pk=None, pagamento_id=None):
        service = ContaPagarService()
        conta = service.obter(int(pk))
        pag = conta.pagamentos.filter(id=pagamento_id).first()
        if not pag:
            raise NotFound("Pagamento não encontrado.")
        return service.attachments.response_for(
            pag.comprovante_nome_armazenado or "",
            pag.comprovante_mime_type,
            pag.comprovante_nome_original,
        )

    # --- Recorrências ---
    @action(detail=False, methods=["get", "post"], url_path="recorrencias")
    def recorrencias(self, request):
        service = ContaPagarService()
        if request.method == "GET":
            ativo_param = request.query_params.get("ativo")
            ativo = None if ativo_param is None or ativo_param == "" else (ativo_param.lower() in ("true", "1"))
            qs = service.listar_recorrencias(ativo=ativo)
            return Response(RecorrenciaOutSerializer(qs, many=True).data)
        serializer = RecorrenciaWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rec = service.criar_recorrencia(serializer.validated_data, request.user.id)
        return Response(RecorrenciaOutSerializer(rec).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["patch"], url_path=r"recorrencias/(?P<recorrencia_id>\d+)")
    def editar_recorrencia(self, request, recorrencia_id=None):
        serializer = RecorrenciaWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        rec = ContaPagarService().editar_recorrencia(int(recorrencia_id), serializer.validated_data)
        return Response(RecorrenciaOutSerializer(rec).data)

    @action(detail=False, methods=["patch"], url_path=r"recorrencias/(?P<recorrencia_id>\d+)/status")
    def status_recorrencia(self, request, recorrencia_id=None):
        ativo_raw = request.query_params.get("ativo")
        if ativo_raw is None:
            ativo_raw = request.data.get("ativo")
        ativo = str(ativo_raw).lower() in ("true", "1")
        rec = ContaPagarService().atualizar_recorrencia_status(int(recorrencia_id), ativo)
        return Response(RecorrenciaOutSerializer(rec).data)

    @action(detail=False, methods=["post"], url_path="recorrencias/gerar")
    def gerar_recorrencias(self, request):
        ate_comp_str = request.data.get("ate_competencia")
        if not ate_comp_str:
            raise ValidationError({"ate_competencia": "Informe ate_competencia (YYYY-MM-DD)."})
        try:
            ate_comp = datetime.strptime(str(ate_comp_str), "%Y-%m-%d").date().replace(day=1)
        except ValueError:
            raise ValidationError({"ate_competencia": "Formato inválido. Use YYYY-MM-DD."})
        reativar = bool(request.data.get("reativar_canceladas", False))
        res = ContaPagarService().gerar_recorrencias(ate_comp, request.user.id, reativar_canceladas=reativar)
        return Response(res)

    @action(detail=False, methods=["get"], url_path="recorrencias/alertas")
    def alertas_recorrencias(self, request):
        return Response(RecorrenciaAutomaticaService().listar_alertas())

    @action(detail=False, methods=["get"], url_path="recorrencias/execucoes")
    def execucoes_recorrencias(self, request):
        limite = int(request.query_params.get("limite") or 15)
        qs = RecorrenciaAutomaticaService.listar_execucoes(limite=limite)
        return Response(ExecucaoRecorrenciasOutSerializer(qs, many=True).data)

    @action(detail=False, methods=["post"], url_path="recorrencias/executar-automatico")
    def executar_recorrencias_agora(self, request):
        forcar_raw = request.query_params.get("forcar") or request.data.get("forcar")
        forcar = str(forcar_raw).lower() in ("true", "1")
        return Response(RecorrenciaAutomaticaService().executar(forcar=forcar))

    # --- Contratos Profissionais ---
    @action(detail=False, methods=["get", "post"], url_path="contratos-profissionais")
    def contratos_profissionais(self, request):
        service = ContaPagarService()
        if request.method == "GET":
            ativo_param = request.query_params.get("ativo")
            ativo = None if ativo_param is None or ativo_param == "" else (ativo_param.lower() in ("true", "1"))
            qs = service.listar_contratos(ativo=ativo)
            return Response(ContratoProfissionalOutSerializer(qs, many=True).data)
        serializer = ContratoProfissionalWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contrato = service.criar_contrato(serializer.validated_data, request.user.id)
        return Response(ContratoProfissionalOutSerializer(contrato).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["patch"], url_path=r"contratos-profissionais/(?P<contrato_id>\d+)")
    def atualizar_contrato(self, request, contrato_id=None):
        serializer = ContratoProfissionalWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        contrato = ContaPagarService().atualizar_contrato(int(contrato_id), serializer.validated_data)
        return Response(ContratoProfissionalOutSerializer(contrato).data)

    @action(detail=False, methods=["get", "post"], url_path=r"contratos-profissionais/(?P<contrato_id>\d+)/apuracoes")
    def apuracoes_contrato(self, request, contrato_id=None):
        service = ContaPagarService()
        if request.method == "GET":
            qs = service.listar_apuracoes(int(contrato_id))
            return Response(ApuracaoContratoOutSerializer(qs, many=True).data)
        comp_str = request.data.get("competencia")
        if not comp_str:
            raise ValidationError({"competencia": "Informe a competência (YYYY-MM-DD)."})
        try:
            comp = datetime.strptime(str(comp_str), "%Y-%m-%d").date().replace(day=1)
        except ValueError:
            raise ValidationError({"competencia": "Formato inválido. Use YYYY-MM-DD."})
        descontos = Decimal(str(request.data.get("descontos") or "0.00"))
        acrescimos = Decimal(str(request.data.get("acrescimos") or "0.00"))
        apuracao = service.apurar_contrato(int(contrato_id), comp, descontos, acrescimos, request.user.id)
        return Response(ApuracaoContratoOutSerializer(apuracao).data, status=status.HTTP_201_CREATED)

    @action(
        detail=False,
        methods=["patch"],
        url_path=r"contratos-profissionais/(?P<contrato_id>\d+)/apuracoes/(?P<apuracao_id>\d+)/cancelar",
    )
    def cancelar_apuracao_contrato(self, request, contrato_id=None, apuracao_id=None):
        apuracao = ContaPagarService().cancelar_apuracao_contrato(int(contrato_id), int(apuracao_id))
        return Response(ApuracaoContratoOutSerializer(apuracao).data)


# ==========================================
# Faturamento de Atendimentos
# ==========================================

class FaturamentoViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in ["procedimentos", "atendimentos", "atendimentos_pendentes", "obter_ficha"]:
            return [require_permission("faturamento:ler")()]
        if self.action in ["iniciar_faturamento", "finalizar_faturamento"]:
            return [require_permission("faturamento:finalizar")()]
        if self.action == "atualizar_valor_procedimento":
            return [require_permission("faturamento:configurar")()]
        return [require_permission("faturamento:ler")()]

    @action(detail=False, methods=["get"], url_path="procedimentos")
    def procedimentos(self, request):
        qs = Procedimento.objects.order_by("nome")
        busca = request.query_params.get("busca")
        if busca:
            qs = qs.filter(Q(nome__icontains=busca) | Q(codigo__icontains=busca))
        return _paginate_queryset(request, qs, ProcedimentoSerializer)

    @action(detail=False, methods=["patch"], url_path=r"procedimentos/(?P<procedimento_id>\d+)/valor")
    def atualizar_valor_procedimento(self, request, procedimento_id=None):
        serializer = ValorProcedimentoInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        proc = FaturamentoService.atualizar_valor_procedimento(int(procedimento_id), serializer.validated_data["valor"])
        return Response(ProcedimentoSerializer(proc).data)

    def _listar_fichas_response(self, request, situacao_default: str = "PENDENTE"):
        situacao = (request.query_params.get("situacao") or situacao_default).upper()
        if situacao not in {"PENDENTE", "FATURADA", "TODAS"}:
            raise ValidationError({"detail": "Situação de faturamento inválida."})
        qs = Atendimento.objects.select_related("paciente", "profissional", "faturamento").order_by("-data_termino", "-id")
        if situacao == "PENDENTE":
            qs = qs.filter(status__in=[StatusAtendimento.ATENDIMENTO_FINALIZADO, StatusAtendimento.FATURAMENTO_PENDENTE])
        elif situacao == "FATURADA":
            qs = qs.filter(status=StatusAtendimento.FATURAMENTO_FINALIZADO)
        else:
            qs = qs.filter(
                status__in=[
                    StatusAtendimento.ATENDIMENTO_FINALIZADO,
                    StatusAtendimento.FATURAMENTO_PENDENTE,
                    StatusAtendimento.FATURAMENTO_FINALIZADO,
                ]
            )
        busca = request.query_params.get("busca")
        if busca:
            qs = qs.filter(Q(paciente__nome__icontains=busca) | Q(num_ficha__icontains=busca))

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        dados = []
        for item in page:
            fat = getattr(item, "faturamento", None)
            dados.append({
                "id": item.id,
                "num_ficha": item.num_ficha,
                "paciente_nome": item.paciente.nome,
                "profissional_nome": item.profissional.nome,
                "data_termino": item.data_termino,
                "status": item.status,
                "valor_total": fat.valor_total if fat else None,
                "fechado_em": fat.fechado_em if fat else None,
            })
        return paginator.get_paginated_response(dados)

    @action(detail=False, methods=["get"], url_path="atendimentos")
    def atendimentos(self, request):
        return self._listar_fichas_response(request, "PENDENTE")

    @action(detail=False, methods=["get"], url_path="atendimentos-pendentes")
    def atendimentos_pendentes(self, request):
        return self._listar_fichas_response(request, "PENDENTE")

    @action(detail=False, methods=["get"], url_path=r"atendimentos/(?P<atendimento_id>\d+)")
    def obter_ficha(self, request, atendimento_id=None):
        return Response(FaturamentoService.obter_ficha(int(atendimento_id)))

    @action(detail=False, methods=["post"], url_path=r"atendimentos/(?P<atendimento_id>\d+)/iniciar")
    def iniciar_faturamento(self, request, atendimento_id=None):
        return Response(FaturamentoService.iniciar(int(atendimento_id)))

    @action(detail=False, methods=["post"], url_path=r"atendimentos/(?P<atendimento_id>\d+)/finalizar")
    def finalizar_faturamento(self, request, atendimento_id=None):
        serializer = FinalizarFaturamentoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(FaturamentoService.finalizar(int(atendimento_id), serializer.validated_data, request.user.id))


# ==========================================
# Dashboard e Relatórios
# ==========================================

class DashboardViewSet(viewsets.ViewSet):
    def get_permissions(self):
        perm_map = {
            "admin": "dashboard:admin",
            "recepcao": "dashboard:recepcao",
            "profissional": "dashboard:atendimento",
            "triagem": "dashboard:triagem",
            "internacao": "dashboard:internacao",
            "estoque": "dashboard:estoque",
            "financeiro": "dashboard:financeiro",
            "gestao_financeira": "conta_pagar:pagina",
        }
        perm = perm_map.get(self.action, "dashboard:admin")
        return [require_permission(perm)()]

    @action(detail=False, methods=["get"], url_path="admin")
    def admin(self, request):
        return Response(DashboardService.get_admin_stats())

    @action(detail=False, methods=["get"], url_path="recepcao")
    def recepcao(self, request):
        return Response(DashboardService.get_recepcao_stats())

    @action(detail=False, methods=["get"], url_path="profissional")
    def profissional(self, request):
        if not request.user.profissional_id:
            return Response({"consultas_profissional_hoje": 0})
        return Response(DashboardService.get_profissional_stats(request.user.profissional_id))

    @action(detail=False, methods=["get"], url_path="triagem")
    def triagem(self, request):
        return Response(DashboardService.get_enfermeiro_stats())

    @action(detail=False, methods=["get"], url_path="internacao")
    def internacao(self, request):
        return Response(DashboardService.get_internacao_stats())

    @action(detail=False, methods=["get"], url_path="estoque")
    def estoque(self, request):
        return Response(DashboardService.get_estoque_stats())

    @action(detail=False, methods=["get"], url_path="financeiro")
    def financeiro(self, request):
        return Response(DashboardService.get_financeiro_stats())

    @action(detail=False, methods=["get"], url_path="financeiro/gestao")
    def gestao_financeira(self, request):
        return Response(DashboardService.get_gestao_financeira_stats())


class RelatorioViewSet(viewsets.ViewSet):
    def get_permissions(self):
        perm_map = {
            "list": "relatorio:atendimento",
            "agendamentos": "relatorio:atendimento",
            "financeiro": "relatorio:financeiro",
            "despesas": "relatorio:financeiro",
            "internacao": "relatorio:internacao",
            "estoque": "relatorio:estoque",
            "estoque_por_paciente": "relatorio:estoque",
        }
        perm = perm_map.get(self.action, "relatorio:atendimento")
        return [require_permission(perm)()]

    @action(detail=False, methods=["get"], url_path="agendamentos")
    def agendamentos(self, request):
        parametros = RelatorioAgendamentosParametrosSerializer(data=request.query_params)
        parametros.is_valid(raise_exception=True)
        return Response(RelatorioService.generate_appointments_report(**parametros.validated_data))

    def list(self, request):
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        if not data_inicio or not data_fim:
            raise ValidationError({"detail": "Informe data_inicio e data_fim."})
        return Response(
            RelatorioService.generate_report(
                data_inicio=data_inicio,
                data_fim=data_fim,
                especialidade_id=int(request.query_params["especialidade_id"]) if request.query_params.get("especialidade_id") else None,
                profissional_id=int(request.query_params["profissional_id"]) if request.query_params.get("profissional_id") else None,
                conselho_id=int(request.query_params["conselho_id"]) if request.query_params.get("conselho_id") else None,
                situacao_faturamento=request.query_params.get("situacao_faturamento"),
            )
        )

    @action(detail=False, methods=["get"], url_path="financeiro")
    def financeiro(self, request):
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        if not data_inicio or not data_fim:
            raise ValidationError({"detail": "Informe data_inicio e data_fim."})
        return Response(
            RelatorioService.generate_financial_report(
                data_inicio=data_inicio,
                data_fim=data_fim,
                conselho_id=int(request.query_params["conselho_id"]) if request.query_params.get("conselho_id") else None,
                profissional_id=int(request.query_params["profissional_id"]) if request.query_params.get("profissional_id") else None,
                especialidade_id=int(request.query_params["especialidade_id"]) if request.query_params.get("especialidade_id") else None,
            )
        )

    @action(detail=False, methods=["get"], url_path="financeiro/despesas")
    def despesas(self, request):
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        if not data_inicio or not data_fim:
            raise ValidationError({"detail": "Informe data_inicio e data_fim."})
        ref_str = request.query_params.get("data_referencia")
        ref_date = datetime.strptime(ref_str, "%Y-%m-%d").date() if ref_str else None
        return Response(
            RelatorioService.generate_expense_report(
                data_inicio=data_inicio,
                data_fim=data_fim,
                agrupamento=request.query_params.get("agrupamento") or "categoria",
                categoria_id=int(request.query_params["categoria_id"]) if request.query_params.get("categoria_id") else None,
                centro_custo_id=int(request.query_params["centro_custo_id"]) if request.query_params.get("centro_custo_id") else None,
                status=request.query_params.get("status"),
                tipo_beneficiario=request.query_params.get("tipo_beneficiario"),
                data_referencia=ref_date,
            )
        )

    @action(detail=False, methods=["get"], url_path="internacao")
    def internacao(self, request):
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        if not data_inicio or not data_fim:
            raise ValidationError({"detail": "Informe data_inicio e data_fim."})
        return Response(
            RelatorioService.generate_internacao_report(
                data_inicio=data_inicio,
                data_fim=data_fim,
                setor_id=int(request.query_params["setor_id"]) if request.query_params.get("setor_id") else None,
                status=request.query_params.get("status"),
            )
        )

    @action(detail=False, methods=["get"], url_path="estoque")
    def estoque(self, request):
        ativo_param = request.query_params.get("ativo")
        ativo = True if ativo_param is None or ativo_param == "" else (ativo_param.lower() in ("true", "1"))
        return Response(
            RelatorioService.generate_stock_report(
                categoria_id=int(request.query_params["categoria_id"]) if request.query_params.get("categoria_id") else None,
                estoque_id=int(request.query_params["estoque_id"]) if request.query_params.get("estoque_id") else None,
                ativo=ativo,
            )
        )

    @action(detail=False, methods=["get"], url_path="estoque/por-paciente")
    def estoque_por_paciente(self, request):
        return Response(
            RelatorioService.generate_stock_report_by_patient(
                data_inicio=request.query_params.get("data_inicio"),
                data_fim=request.query_params.get("data_fim"),
                paciente_id=int(request.query_params["paciente_id"]) if request.query_params.get("paciente_id") else None,
                estoque_id=int(request.query_params["estoque_id"]) if request.query_params.get("estoque_id") else None,
            )
        )
