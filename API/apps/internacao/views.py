from django.shortcuts import get_object_or_404
import math
import random
from datetime import datetime
from decimal import Decimal
from django.db import IntegrityError, transaction
from django.db.models import Case, IntegerField, Q, Sum, When
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Especialidade, Profissional, Setor
from apps.accounts.permissions import HasMedDocsPermission, require_any_permission, require_permission
from apps.accounts.serializers import SetorSerializer
from apps.assistencial.models import CID, Exame, Paciente, Procedimento
from apps.core.pagination import MedDocsPagination
from apps.internacao.resumo_enfermagem import acessos_resumo, obter_resumo
from apps.estoque.models import CategoriaProduto, ModalidadeCadastro, Produto, StatusCadastro, UnidadeMedida, ViaAdministracao
from apps.internacao.models import (
    AcompanhanteInternacao,
    AtributoLeito,
    BolsaSangue,
    CondicaoAlta,
    CondicaoAltaOpcao,
    Dieta,
    EscalaBraden,
    EscalaMaddox,
    EscalaFugulin,
    EscalaGlasgow,
    EscalaNews,
    Evolucao,
    Hemocomponente,
    Inalador,
    InterConsulta,
    Internacao,
    ItemBalancoHidrico,
    LaudoAih,
    Leito,
    ModeloEvolucao,
    ModeloPrescricao,
    ModeloPrescricaoItem,
    Monitorizacao,
    MovimentacaoBolsaSangue,
    OpcaoInternacao,
    PedidoBolsaSangue,
    PedidoBolsaSangueItem,
    Prescricao,
    PrescricaoItem,
    ItemTipoPrescricao,
    PrescricaoStatus,
    PrescricaoTipo,
    PrioridadeInterConsulta,
    Quarto,
    RegistroBalancoHidrico,
    SinalVital,
    StatusBolsa,
    StatusDispensacaoPrescricao,
    StatusInterConsulta,
    StatusInternacao,
    StatusLeito,
    StatusLeitoPadrao,
    StatusPedidoBolsa,
    StatusTratamentoAntimicrobiano,
    TipoDietaMedica,
    TipoItemBalanco,
    TipoLeito,
    TipoMovimentacaoBolsa,
    TipoRegistroBalanco,
    TransferenciaLeito,
    TratamentoAntimicrobiano,
    VisitanteInternacao,
    ensure_default_condicoes_alta,
    ensure_default_leito_catalogs,
)
from apps.internacao.serializers import (
    AcompanhanteInputSerializer,
    AcompanhanteResponseSerializer,
    AltaHospitalarSerializer,
    pode_ler_resumo_alta,
    AtendimentoPedidoBolsaSerializer,
    AtributoLeitoSerializer,
    BolsaSangueSerializer,
    CancelarAltaHospitalarSerializer,
    CancelarAltaMedicaSerializer,
    CondicaoAltaOpcaoSerializer,
    DietaResponseSerializer,
    DietaWriteSerializer,
    EscalaBradenSerializer,
    EscalaMaddoxSerializer,
    EscalaFugulinSerializer,
    EscalaGlasgowSerializer,
    EscalaNewsSerializer,
    EvolucaoSerializer,
    HemocomponenteSerializer,
    InaladorSerializer,
    InterConsultaResponseSerializer,
    InternacaoCreateSerializer,
    InternacaoListagemSerializer,
    InternacaoResponseSerializer,
    RegistroAltaSerializer,
    InternacaoUpdateSerializer,
    ItemBalancoHidricoSerializer,
    LaudoAihCancelarSerializer,
    LaudoAihCreateSerializer,
    LaudoAihResponseSerializer,
    LeitoListagemSerializer,
    LeitoResponseSerializer,
    LeitoWriteSerializer,
    ModeloEvolucaoSerializer,
    ModeloPrescricaoItemSerializer,
    ModeloPrescricaoSerializer,
    MonitorizacaoSerializer,
    OpcaoInternacaoSerializer,
    PedidoBolsaCreateSerializer,
    PedidoBolsaResponseSerializer,
    PrescricaoCreateSerializer,
    PrescricaoPeriodoSerializer,
    PrescricaoResponseSerializer,
    PrescricaoUpdateSerializer,
    QuartoSerializer,
    RegistroBalancoHidricoSerializer,
    SinalVitalSerializer,
    StatusLeitoSerializer,
    TipoDietaMedicaSerializer,
    TipoLeitoSerializer,
    TransferenciaLeitoCreateSerializer,
    TransferenciaLeitoResponseSerializer,
    TratamentoAntimicrobianoSerializer,
    VisitanteResponseSerializer,
    _normalizar_status_leito_id,
    _normalizar_tipo_leito_id,
)
from apps.internacao.services import (
    AcompanhanteService,
    ConflictError,
    InternacaoService,
    LaudoAihService,
    PrescricaoService,
    TratamentoAntimicrobianoService,
    UnprocessableEntityError,
)


def _paginate_queryset(request, qs, serializer_class, context=None):
    paginator = MedDocsPagination()
    page = paginator.paginate_queryset(qs, request)
    serializer = serializer_class(page, many=True, context=context or {})
    return paginator.get_paginated_response(serializer.data)


# ==========================================
# Catálogos de Leito, Quartos e Leitos
# ==========================================

class BaseCatalogoLeitoViewSet(viewsets.ModelViewSet):
    permission_prefix = "leito"

    def get_permissions(self):
        if self.action in ["list", "retrieve", "setores"]:
            return [require_permission(f"{self.permission_prefix}:ler")()]
        if self.action == "create":
            return [require_permission(f"{self.permission_prefix}:criar")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission(f"{self.permission_prefix}:atualizar")()]
        if self.action == "destroy":
            return [require_permission(f"{self.permission_prefix}:excluir")()]
        return super().get_permissions()


class TipoLeitoViewSet(BaseCatalogoLeitoViewSet):
    permission_prefix = "tipo_leito"
    queryset = TipoLeito.objects.order_by("id")
    serializer_class = TipoLeitoSerializer
    ordering_fields = ["id", "descricao", "status", "criado_em"]

    def get_queryset(self):
        ensure_default_leito_catalogs()
        qs = super().get_queryset()
        status_param = self.request.query_params.get("ativo")
        if status_param is None or status_param == "":
            status_param = self.request.query_params.get("status")
        busca = self.request.query_params.get("nome") or self.request.query_params.get("busca")
        if status_param is not None and status_param != "":
            qs = qs.filter(status=status_param.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(descricao__icontains=busca)
        return qs


class StatusLeitoViewSet(BaseCatalogoLeitoViewSet):
    permission_prefix = "status_leito"
    queryset = StatusLeito.objects.order_by("id")
    serializer_class = StatusLeitoSerializer
    ordering_fields = ["id", "descricao", "bloqueia_leito", "status", "criado_em"]

    def get_queryset(self):
        ensure_default_leito_catalogs()
        qs = super().get_queryset()
        status_param = self.request.query_params.get("ativo")
        if status_param is None or status_param == "":
            status_param = self.request.query_params.get("status")
        busca = self.request.query_params.get("nome") or self.request.query_params.get("busca")
        if status_param is not None and status_param != "":
            qs = qs.filter(status=status_param.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(descricao__icontains=busca)
        return qs


class AtributoLeitoViewSet(BaseCatalogoLeitoViewSet):
    permission_prefix = "atributo_leito"
    queryset = AtributoLeito.objects.order_by("id")
    serializer_class = AtributoLeitoSerializer
    ordering_fields = ["id", "nome", "descricao", "status", "criado_em"]

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get("ativo")
        if status_param is None or status_param == "":
            status_param = self.request.query_params.get("status")
        busca = self.request.query_params.get("nome") or self.request.query_params.get("busca")
        if status_param is not None and status_param != "":
            qs = qs.filter(status=status_param.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(Q(nome__icontains=busca) | Q(descricao__icontains=busca))
        return qs


class QuartoViewSet(BaseCatalogoLeitoViewSet):
    permission_prefix = "quarto"
    queryset = Quarto.objects.select_related("setor").order_by("id")
    serializer_class = QuartoSerializer
    ordering_fields = ["id", "nome", "is_isolamento", "setor__nome"]

    def get_queryset(self):
        qs = super().get_queryset()
        setor_id = self.request.query_params.get("setor_id")
        is_isolamento = self.request.query_params.get("is_isolamento")
        busca = self.request.query_params.get("nome") or self.request.query_params.get("busca")
        if setor_id:
            qs = qs.filter(setor_id=setor_id)
        if is_isolamento is not None and is_isolamento != "":
            qs = qs.filter(is_isolamento=is_isolamento.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return qs

    @action(detail=False, methods=["get"], url_path="setores")
    def setores(self, request):
        setores = (
            Setor.objects.prefetch_related("leitos__status")
            .filter(ativo=True, possui_leitos=True)
            .order_by("nome")
        )
        return Response(SetorSerializer(setores, many=True).data)


class LeitoViewSet(viewsets.ModelViewSet):
    queryset = Leito.objects.select_related(
        "setor",
        "tipo",
        "status",
        "quarto",
        "atributo_leito",
    ).order_by("id")
    ordering_fields = [
        "id",
        "numero",
        "setor__nome",
        "tipo__descricao",
        "status__descricao",
        "quarto__nome",
        "atributo_leito__nome",
        "criado_em",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve", "catalogos"]:
            return [require_permission("leito:ler")()]
        if self.action == "create":
            return [require_permission("leito:criar")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("leito:atualizar")()]
        if self.action == "destroy":
            return [require_permission("leito:excluir")()]
        return super().get_permissions()

    def get_serializer_class(self):
        if self.action in ["create", "update", "partial_update"]:
            return LeitoWriteSerializer
        return LeitoResponseSerializer

    def get_queryset(self):
        ensure_default_leito_catalogs()
        qs = super().get_queryset()
        setor_id = self.request.query_params.get("setor_id")
        tipo = self.request.query_params.get("tipo") or self.request.query_params.get("tipo_id")
        status_param = self.request.query_params.get("status") or self.request.query_params.get("status_id")
        disponivel = self.request.query_params.get("disponivel")
        busca = self.request.query_params.get("busca")

        if setor_id:
            qs = qs.filter(setor_id=setor_id)
        if tipo:
            tid = _normalizar_tipo_leito_id(tipo)
            if isinstance(tid, int):
                qs = qs.filter(tipo_id=tid)
        if status_param:
            sid = _normalizar_status_leito_id(status_param)
            if isinstance(sid, int):
                qs = qs.filter(status_id=sid)
        if disponivel is not None and disponivel != "":
            disp_bool = disponivel.lower() in ("true", "1")
            qs = qs.filter(status__bloqueia_leito=not disp_bool)
        if busca:
            qs = qs.filter(numero__icontains=busca)
        return qs

    @action(detail=False, methods=["get"], url_path="catalogos")
    def catalogos(self, request):
        ensure_default_leito_catalogs()
        setor_id = request.query_params.get("setor_id")
        quartos_qs = Quarto.objects.select_related("setor").order_by("nome")
        if setor_id:
            quartos_qs = quartos_qs.filter(setor_id=setor_id)
        return Response(
            {
                "tipos": TipoLeitoSerializer(TipoLeito.objects.filter(status=True).order_by("id"), many=True).data,
                "status": StatusLeitoSerializer(StatusLeito.objects.filter(status=True).order_by("id"), many=True).data,
                "atributos": AtributoLeitoSerializer(AtributoLeito.objects.filter(status=True).order_by("id"), many=True).data,
                "quartos": QuartoSerializer(quartos_qs, many=True).data,
            }
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        leito = serializer.save()
        leito.refresh_from_db()
        return Response(LeitoResponseSerializer(leito).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        leito = serializer.save()
        leito.refresh_from_db()
        return Response(LeitoResponseSerializer(leito).data)

    def perform_destroy(self, instance):
        ensure_default_leito_catalogs()
        instance.status_id = int(StatusLeitoPadrao.EM_MANUTENCAO)
        instance.save(update_fields=["status_id", "atualizado_em"])


# ==========================================
# Internações, Opções, Transferências e Altas
# ==========================================

TIPOS_CADASTRO_INTERNACAO = {"procedencia", "carater", "clinica", "vinculo"}


class LaudoAihViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [
                require_any_permission(
                    "internacao:ler",
                    "atendimento:ler",
                    "atendimento:atualizar",
                    "evolucao:ler",
                    "prescricao:ler",
                )()
            ]
        if self.action == "create":
            return [
                require_any_permission(
                    "atendimento:atualizar",
                    "atendimento:criar",
                    "internacao:criar",
                    "internacao:atualizar",
                    "evolucao:criar",
                    "prescricao:criar",
                )()
            ]
        if self.action == "cancelar":
            return [require_permission("laudo_aih:cancelar")()]
        return [require_permission("internacao:ler")()]

    def _get_queryset(self):
        return (
            LaudoAih.objects.select_related(
                "paciente",
                "atendimento",
                "internacao",
                "medico_solicitante__conselho",
                "especialidade",
                "cid_principal",
                "cid_secundario",
                "cid_causas_associadas",
                "procedimento",
                "carater",
                "clinica",
                "setor_sugerido",
            )
            .order_by("-criado_em", "-id")
        )

    def list(self, request):
        qs = self._get_queryset()
        status_param = request.query_params.get("status")
        paciente_id = request.query_params.get("paciente_id")
        atendimento_id = request.query_params.get("atendimento_id")
        busca = (request.query_params.get("busca") or "").strip()

        if status_param:
            qs = qs.filter(status=status_param)
        if paciente_id:
            qs = qs.filter(paciente_id=paciente_id)
        if atendimento_id:
            qs = qs.filter(atendimento_id=atendimento_id)
        if busca:
            qs = qs.filter(
                Q(paciente__nome__icontains=busca)
                | Q(paciente__cpf__icontains=busca)
                | Q(paciente__numero_prontuario__icontains=busca)
                | Q(medico_solicitante__nome__icontains=busca)
            )
        return _paginate_queryset(request, qs, LaudoAihResponseSerializer)

    def retrieve(self, request, pk=None):
        laudo = self._get_queryset().filter(pk=pk).first()
        if not laudo:
            raise NotFound("Laudo AIH não encontrado.")
        return Response(LaudoAihResponseSerializer(laudo).data)

    def create(self, request):
        serializer = LaudoAihCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        laudo = LaudoAihService.criar_laudo(serializer.validated_data, user=request.user)
        laudo = self._get_queryset().get(pk=laudo.pk)
        return Response(LaudoAihResponseSerializer(laudo).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="cancelar")
    def cancelar(self, request, pk=None):
        serializer = LaudoAihCancelarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        laudo = LaudoAihService.cancelar_solicitacao(
            int(pk),
            serializer.validated_data["motivo_cancelamento"],
        )
        laudo = self._get_queryset().get(pk=laudo.pk)
        return Response(LaudoAihResponseSerializer(laudo).data)


class InternacaoViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action == "resumo_enfermagem":
            return [require_permission("resumo_enfermagem:pagina")()]
        if self.action == "historico_altas":
            return [HasMedDocsPermission()]
        if self.action in ["listar_opcoes", "buscar_referencias", "condicoes_alta"]:
            return [
                require_any_permission(
                    "internacao:ler",
                    "alta_medica:ler",
                    "alta_medica:criar",
                    "internacao:atualizar",
                    "atendimento:ler",
                    "atendimento:atualizar",
                    "evolucao:criar",
                    "prescricao:criar",
                )()
            ]
        if self.action == "alta_hospitalar":
            return [require_permission("alta_hospitalar:pagina")(), require_permission("alta_hospitalar:criar")()]
        if self.action == "cancelar_alta_hospitalar":
            return [require_permission("alta_hospitalar:pagina")(), require_permission("alta_hospitalar:excluir")()]
        if self.action == "cancelar_alta_medica":
            return [require_permission("alta_medica:pagina")(), require_permission("alta_medica:excluir")()]
        if self.action == "listar_altas":
            return [require_permission("alta_hospitalar:pagina")(), require_permission("alta_hospitalar:ler")()]
        if self.action in [
            "list",
            "retrieve",
            "listar_ou_criar_cadastro",
            "listar_transferencias",
            "listar_pacientes_transferiveis",
            "listar_altas",
        ]:
            if self.action == "listar_ou_criar_cadastro":
                return [require_permission("configuracao:atualizar")()]
            return [require_permission("internacao:ler")()]
        if self.action == "create":
            return [require_permission("internacao:criar")()]
        if self.action == "alta":
            acao = "ler" if self.request.method == "GET" else "criar"
            return [require_permission("alta_medica:pagina")(), require_permission(f"alta_medica:{acao}")()]
        if self.action == "atualizar_cadastro":
            return [require_permission("configuracao:atualizar")()]
        if self.action == "transferir":
            return [require_permission("internacao:transferir")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("internacao:atualizar")()]
        return [require_permission("internacao:ler")()]

    def _get_queryset(self):
        return (
            Internacao.objects.select_related(
                "paciente",
                "setor",
                "leito__tipo",
                "leito__status",
                "profissional__conselho",
                "atendimento",
                "laudo_aih__paciente",
                "laudo_aih__medico_solicitante__conselho",
                "laudo_aih__especialidade",
                "laudo_aih__cid_principal",
                "laudo_aih__cid_secundario",
                "laudo_aih__cid_causas_associadas",
                "laudo_aih__procedimento",
                "laudo_aih__carater",
                "laudo_aih__clinica",
                "laudo_aih__setor_sugerido",
                "procedimento",
                "procedencia",
                "cid_principal",
                "cid_alta",
                "condicao_alta_opcao",
                "carater",
                "medico",
                "clinica",
                "especialidade",
            )
            .prefetch_related(
                "paciente__alergias",
                "transferencias__setor_origem",
                "transferencias__leito_origem",
                "transferencias__setor_destino",
                "transferencias__leito_destino",
                "prescricoes",
                "acompanhantes__vinculo",
            )
            .order_by("-data_internacao", "-id")
        )

    def list(self, request):
        qs = self._get_queryset()
        paciente_id = request.query_params.get("paciente_id")
        setor_id = request.query_params.get("setor_id")
        status_param = request.query_params.get("status")
        busca = request.query_params.get("busca")

        if paciente_id:
            qs = qs.filter(paciente_id=paciente_id)
        if setor_id:
            qs = qs.filter(setor_id=setor_id)
        if status_param:
            qs = qs.filter(status=status_param)
        if busca:
            qs = qs.filter(
                Q(paciente__nome__icontains=busca)
                | Q(paciente__cpf__icontains=busca)
                | Q(paciente__numero_prontuario__icontains=busca)
            )
        return _paginate_queryset(request, qs, InternacaoListagemSerializer, context={"request": request})

    def retrieve(self, request, pk=None):
        internacao = self._get_queryset().filter(pk=pk).first()
        if not internacao:
            raise NotFound("Internação não encontrada.")
        return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data)

    def create(self, request):
        serializer = InternacaoCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        internacao = InternacaoService.criar_internacao(serializer.validated_data)
        internacao = self._get_queryset().get(pk=internacao.pk)
        return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data, status=status.HTTP_201_CREATED)

    def update(self, request, pk=None):
        internacao = self._get_queryset().filter(pk=pk).first()
        if not internacao:
            raise NotFound("Internação não encontrada.")
        serializer = InternacaoUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data
        campos_alta = {"data_alta_medica", "data_alta", "cid_alta_id", "diagnostico_alta", "resumo_alta", "orientacoes_alta", "condicao_alta_opcao_id", "condicao_alta"}
        if campos_alta.intersection(dados) or ("status" in dados and dados["status"] != internacao.status):
            raise ValidationError({"detail": "Utilize as ações específicas de alta médica, alta hospitalar ou cancelamento de alta."})
        for campo, valor in dados.items():
            setattr(internacao, campo, valor)
        internacao.save()
        internacao = self._get_queryset().get(pk=internacao.pk)
        return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data)

    def partial_update(self, request, pk=None):
        return self.update(request, pk=pk)

    @action(detail=True, methods=["post", "put", "patch"], url_path="transferir")
    def transferir(self, request, pk=None):
        payload = dict(request.data) if isinstance(request.data, dict) else request.data.copy()
        payload.setdefault("internacao_id", int(pk))
        internacao_atual = Internacao.objects.filter(pk=pk).first()
        if internacao_atual:
            payload.setdefault("setor_origem_id", internacao_atual.setor_id)
            payload.setdefault("leito_origem_id", internacao_atual.leito_id)
        serializer = TransferenciaLeitoCreateSerializer(data=payload)
        serializer.is_valid(raise_exception=True)
        transferencia = InternacaoService.transferir_leito(int(pk), serializer.validated_data)
        return Response(TransferenciaLeitoResponseSerializer(transferencia).data)

    @action(detail=True, methods=["get", "post", "patch", "put"], url_path="alta")
    def alta(self, request, pk=None):
        if request.method == "GET":
            internacao = get_object_or_404(self._get_queryset(), pk=pk)
            return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data)
        serializer = InternacaoUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        internacao = InternacaoService.realizar_alta(int(pk), serializer.validated_data, usuario=request.user)
        internacao = self._get_queryset().get(pk=internacao.pk)
        return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data)

    @action(detail=True, methods=["post", "patch"], url_path="alta-hospitalar")
    def alta_hospitalar(self, request, pk=None):
        serializer = AltaHospitalarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        internacao = InternacaoService.realizar_alta_hospitalar(int(pk), serializer.validated_data, usuario=request.user)
        internacao = self._get_queryset().get(pk=internacao.pk)
        return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="cancelar-alta-hospitalar")
    def cancelar_alta_hospitalar(self, request, pk=None):
        serializer = CancelarAltaHospitalarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        internacao = InternacaoService.cancelar_alta_hospitalar(
            int(pk),
            serializer.validated_data["motivo"],
            usuario=request.user,
        )
        internacao = self._get_queryset().get(pk=internacao.pk)
        return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data)

    @action(detail=True, methods=["get"], url_path="resumo-enfermagem")
    def resumo_enfermagem(self, request, pk=None):
        acessos = acessos_resumo(request.user)
        internacao = get_object_or_404(Internacao, pk=pk)
        return Response(obter_resumo(internacao, acessos))

    @action(detail=True, methods=["get"], url_path="historico-altas")
    def historico_altas(self, request, pk=None):
        tipos = [tipo for tipo, prefixo in (("MEDICA", "alta_medica"), ("HOSPITALAR", "alta_hospitalar"))
                 if all(request.user.has_meddocs_permission(f"{prefixo}:{acao}") for acao in ("pagina", "ler"))]
        if not tipos:
            raise PermissionDenied("É necessário acesso e leitura de alta médica ou hospitalar.")
        internacao = get_object_or_404(Internacao, pk=pk)
        registros = internacao.registros_altas.filter(tipo__in=tipos).order_by("-id")
        paginator = MedDocsPagination()
        pagina = paginator.paginate_queryset(registros, request, view=self)
        return paginator.get_paginated_response(RegistroAltaSerializer(pagina, many=True).data)

    @action(detail=True, methods=["post"], url_path="cancelar-alta-medica")
    def cancelar_alta_medica(self, request, pk=None):
        serializer = CancelarAltaMedicaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        internacao = InternacaoService.cancelar_alta_medica(int(pk), serializer.validated_data["motivo"], usuario=request.user)
        internacao = self._get_queryset().get(pk=internacao.pk)
        return Response(InternacaoResponseSerializer(internacao, context={"request": request}).data)

    @action(detail=False, methods=["get"], url_path="condicoes-alta")
    def condicoes_alta(self, request):
        ensure_default_condicoes_alta()
        qs = CondicaoAltaOpcao.objects.filter(ativo=True).order_by("nome")
        return Response(CondicaoAltaOpcaoSerializer(qs, many=True).data)

    @action(detail=False, methods=["get"], url_path=r"opcoes/(?P<tipo>[^/]+)")
    def listar_opcoes(self, request, tipo=None):
        if tipo not in TIPOS_CADASTRO_INTERNACAO:
            raise ValidationError({"detail": "Tipo de opção inválido."})
        opcoes = OpcaoInternacao.objects.filter(tipo=tipo, ativo=True).order_by("nome")
        return Response([{"id": o.id, "nome": o.nome, "ativo": o.ativo} for o in opcoes])

    @action(detail=False, methods=["get", "post"], url_path=r"cadastros/(?P<tipo>[^/]+)")
    def listar_ou_criar_cadastro(self, request, tipo=None):
        if tipo not in TIPOS_CADASTRO_INTERNACAO:
            raise ValidationError({"detail": "Tipo de cadastro inválido."})
        if request.method == "GET":
            qs = OpcaoInternacao.objects.filter(tipo=tipo).order_by("nome")
            ativo = request.query_params.get("ativo")
            busca = request.query_params.get("busca")
            if ativo is not None and ativo != "":
                qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
            if busca:
                qs = qs.filter(nome__icontains=busca)
            if "skip" in request.query_params or "limit" in request.query_params or "offset" in request.query_params:
                return _paginate_queryset(request, qs, OpcaoInternacaoSerializer)
            return Response(OpcaoInternacaoSerializer(qs, many=True).data)

        serializer = OpcaoInternacaoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nome = serializer.validated_data["nome"]
        if OpcaoInternacao.objects.filter(tipo=tipo, nome__iexact=nome).exists():
            raise ConflictError("Já existe um item cadastrado com este nome.")
        opcao = OpcaoInternacao.objects.create(
            tipo=tipo,
            nome=nome,
            ativo=serializer.validated_data.get("ativo", True),
        )
        return Response(OpcaoInternacaoSerializer(opcao).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["patch", "put"], url_path=r"cadastros/(?P<tipo>[^/]+)/(?P<item_id>\d+)")
    def atualizar_cadastro(self, request, tipo=None, item_id=None):
        if tipo not in TIPOS_CADASTRO_INTERNACAO:
            raise ValidationError({"detail": "Tipo de cadastro inválido."})
        opcao = OpcaoInternacao.objects.filter(id=item_id, tipo=tipo).first()
        if not opcao:
            raise NotFound("Cadastro não encontrado.")
        serializer = OpcaoInternacaoSerializer(opcao, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        novo_nome = serializer.validated_data.get("nome", opcao.nome)
        if OpcaoInternacao.objects.filter(tipo=tipo, nome__iexact=novo_nome).exclude(id=opcao.id).exists():
            raise ConflictError("Já existe um item cadastrado com este nome.")
        opcao = serializer.save()
        return Response(OpcaoInternacaoSerializer(opcao).data)

    @action(detail=False, methods=["get"], url_path=r"busca/(?P<tipo>[^/]+)")
    def buscar_referencias(self, request, tipo=None):
        termo = (request.query_params.get("termo") or request.query_params.get("busca") or "").strip()
        if tipo == "procedimento":
            qs = Procedimento.objects.filter(ativo=True).order_by("nome")
            if termo:
                qs = qs.filter(Q(nome__icontains=termo) | Q(codigo__icontains=termo))
            return Response([{"id": p.id, "codigo": p.codigo, "nome": p.nome} for p in qs[:30]])
        if tipo == "cid":
            qs = CID.objects.order_by("codigo")
            if termo:
                qs = qs.filter(Q(codigo__icontains=termo) | Q(descricao__icontains=termo))
            return Response([{"id": c.id, "codigo": c.codigo, "descricao": c.descricao} for c in qs[:30]])
        if tipo == "medico":
            qs = Profissional.objects.order_by("nome")
            if termo:
                qs = qs.filter(nome__icontains=termo)
            return Response([{"id": m.id, "nome": m.nome} for m in qs[:30]])
        if tipo == "especialidade":
            qs = Especialidade.objects.filter(ativo=True).order_by("nome")
            if termo:
                qs = qs.filter(nome__icontains=termo)
            return Response([{"id": e.id, "nome": e.nome} for e in qs[:30]])
        raise ValidationError({"detail": "Tipo de busca inválido."})

    @action(detail=False, methods=["get"], url_path="transferencias")
    def listar_transferencias(self, request):
        qs = (
            TransferenciaLeito.objects.select_related(
                "internacao__paciente",
                "setor_origem",
                "leito_origem",
                "setor_destino",
                "leito_destino",
            )
            .order_by("-data_transferencia", "-id")
        )
        busca = request.query_params.get("busca")
        if busca:
            qs = qs.filter(internacao__paciente__nome__icontains=busca)

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        dados = [
            {
                "id": t.id,
                "data_transferencia": t.data_transferencia,
                "motivo": t.motivo,
                "setor_origem": {"id": t.setor_origem.id, "nome": t.setor_origem.nome} if t.setor_origem else None,
                "leito_origem": {"id": t.leito_origem.id, "numero": t.leito_origem.numero} if t.leito_origem else None,
                "setor_destino": {"id": t.setor_destino.id, "nome": t.setor_destino.nome} if t.setor_destino else None,
                "leito_destino": {"id": t.leito_destino.id, "numero": t.leito_destino.numero} if t.leito_destino else None,
                "internacao": {
                    "id": t.internacao.id,
                    "num_ficha": t.internacao.num_ficha,
                    "paciente": {"nome": t.internacao.paciente.nome},
                },
            }
            for t in page
        ]
        return paginator.get_paginated_response(dados)

    @action(detail=False, methods=["get"], url_path="transferencias/pacientes")
    def listar_pacientes_transferiveis(self, request):
        qs = (
            Internacao.objects.select_related("paciente", "setor", "leito")
            .filter(status=StatusInternacao.ATIVA)
            .order_by("paciente__nome")
        )
        busca = request.query_params.get("busca")
        if busca:
            qs = qs.filter(paciente__nome__icontains=busca)
        return Response(
            [
                {
                    "id": i.id,
                    "num_ficha": i.num_ficha,
                    "setor_id": i.setor_id,
                    "leito_id": i.leito_id,
                    "paciente": {"nome": i.paciente.nome},
                    "setor": {"id": i.setor.id, "nome": i.setor.nome},
                    "leito": {"id": i.leito.id, "numero": i.leito.numero},
                }
                for i in qs[:50]
            ]
        )

    @action(detail=False, methods=["get"], url_path="altas")
    def listar_altas(self, request):
        qs = (
            Internacao.objects.select_related("paciente", "setor", "leito", "condicao_alta_opcao", "cid_alta")
            .filter(
                Q(status=StatusInternacao.ATIVA, data_alta_medica__isnull=False)
                | ~Q(status=StatusInternacao.ATIVA)
            )
            .annotate(
                ordem_pendente=Case(
                    When(status=StatusInternacao.ATIVA, then=0),
                    default=1,
                    output_field=IntegerField(),
                )
            )
            .order_by("ordem_pendente", "-data_alta_medica", "-data_alta", "-id")
        )
        busca = request.query_params.get("busca")
        if busca:
            qs = qs.filter(paciente__nome__icontains=busca)

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        dados = [
            {
                "id": i.id,
                "num_ficha": i.num_ficha,
                "data_internacao": i.data_internacao,
                "data_alta_medica": i.data_alta_medica,
                "data_alta": i.data_alta,
                "status": i.status,
                "condicao_alta": i.condicao_alta,
                "condicao_alta_opcao": (
                    {
                        "id": i.condicao_alta_opcao.id,
                        "nome": i.condicao_alta_opcao.nome,
                        "codigo": i.condicao_alta_opcao.codigo,
                        "gera_obito": i.condicao_alta_opcao.gera_obito,
                    }
                    if i.condicao_alta_opcao_id and i.condicao_alta_opcao
                    else None
                ),
                "cid_alta": (
                    {
                        "id": i.cid_alta.id,
                        "codigo": i.cid_alta.codigo,
                        "descricao": i.cid_alta.descricao,
                    }
                    if i.cid_alta_id and i.cid_alta
                    else None
                ),
                "diagnostico_alta": i.diagnostico_alta if pode_ler_resumo_alta(request) else None,
                "paciente": {
                    "id": i.paciente.id,
                    "nome": i.paciente.nome,
                    "numero_prontuario": i.paciente.numero_prontuario,
                    "cpf": i.paciente.cpf,
                },
                "setor": {"id": i.setor.id, "nome": i.setor.nome} if i.setor else None,
                "leito": {"id": i.leito.id, "numero": i.leito.numero} if i.leito else None,
            }
            for i in page
        ]
        return paginator.get_paginated_response(dados)


# ==========================================
# Acompanhantes e Visitantes
# ==========================================

class AcompanhantesQuadroView(APIView):
    permission_classes = [require_permission("acompanhante:ler")]

    def get(self, request):
        qs = (
            Internacao.objects.select_related("paciente", "setor", "leito")
            .order_by("-data_internacao", "-id")
        )
        status_param = request.query_params.get("status")
        if request.path.rstrip("/").endswith("/ativas") and not status_param:
            status_param = StatusInternacao.ATIVA
        busca = request.query_params.get("busca")
        if status_param:
            qs = qs.filter(status=status_param)
        if busca:
            qs = qs.filter(paciente__nome__icontains=busca)

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        dados = [
            {
                "id": i.id,
                "num_ficha": i.num_ficha,
                "status": i.status,
                "setor_id": i.setor_id,
                "leito_id": i.leito_id,
                "paciente": {"nome": i.paciente.nome},
                "setor": {"id": i.setor.id, "nome": i.setor.nome},
                "leito": {"id": i.leito.id, "numero": i.leito.numero},
            }
            for i in page
        ]
        return paginator.get_paginated_response(dados)


class AcompanhantesVinculosView(APIView):
    permission_classes = [require_permission("acompanhante:criar")]

    def get(self, request):
        opcoes = OpcaoInternacao.objects.filter(tipo="vinculo", ativo=True).order_by("nome")
        return Response([{"id": o.id, "nome": o.nome} for o in opcoes])


class InternacaoAcompanhantesView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [require_permission("acompanhante:criar")()]
        return [require_permission("acompanhante:ler")()]

    def get(self, request, internacao_id: int):
        if not Internacao.objects.filter(id=internacao_id).exists():
            raise NotFound("Internação não encontrada.")
        qs = (
            AcompanhanteInternacao.objects.select_related("vinculo")
            .filter(internacao_id=internacao_id)
            .order_by("-ativo", "-data_entrada", "-id")
        )
        return Response(AcompanhanteResponseSerializer(qs, many=True).data)

    def post(self, request, internacao_id: int):
        serializer = AcompanhanteInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        acomp = AcompanhanteService.registrar_acompanhante(internacao_id, serializer.validated_data)
        return Response(AcompanhanteResponseSerializer(acomp).data, status=status.HTTP_201_CREATED)


class InternacaoVisitantesView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [require_permission("acompanhante:criar")()]
        return [require_permission("acompanhante:ler")()]

    def get(self, request, internacao_id: int):
        if not Internacao.objects.filter(id=internacao_id).exists():
            raise NotFound("Internação não encontrada.")
        qs = (
            VisitanteInternacao.objects.select_related("vinculo")
            .filter(internacao_id=internacao_id)
            .order_by("-ativo", "-data_entrada", "-id")
        )
        return Response(VisitanteResponseSerializer(qs, many=True).data)

    def post(self, request, internacao_id: int):
        serializer = AcompanhanteInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        visitante = AcompanhanteService.registrar_visitante(internacao_id, serializer.validated_data)
        return Response(VisitanteResponseSerializer(visitante).data, status=status.HTTP_201_CREATED)


class VisitanteSaidaView(APIView):
    permission_classes = [require_permission("acompanhante:registrar_saida")]

    def post(self, request, visitante_id: int):
        visitante = AcompanhanteService.registrar_saida_visitante(visitante_id)
        return Response(VisitanteResponseSerializer(visitante).data)

    def patch(self, request, visitante_id: int):
        return self.post(request, visitante_id=visitante_id)


class AcompanhanteSaidaView(APIView):
    permission_classes = [require_permission("acompanhante:registrar_saida")]

    def post(self, request, acompanhante_id: int):
        with transaction.atomic():
            acomp = AcompanhanteInternacao.objects.select_for_update().select_related("vinculo").filter(id=acompanhante_id).first()
            if not acomp:
                raise NotFound("Acompanhante não encontrado.")
            if not acomp.ativo:
                raise ConflictError("Saída do acompanhante já foi registrada.")
            acomp.ativo = False
            acomp.data_saida = timezone.now()
            acomp.save(update_fields=["ativo", "data_saida"])
            return Response(AcompanhanteResponseSerializer(acomp).data)

    def patch(self, request, acompanhante_id: int):
        return self.post(request, acompanhante_id=acompanhante_id)


# ==========================================
# Sinais Vitais, Balanço Hídrico, Escalas e Evolução
# ==========================================

class InternacaoSinaisVitaisView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [require_permission("sinal_vital:criar")()]
        return [require_permission("sinal_vital:ler")()]

    def get(self, request, internacao_id: int):
        if not Internacao.objects.filter(id=internacao_id).exists():
            raise NotFound("Internação não encontrada.")
        qs = (
            SinalVital.objects.select_related("profissional")
            .filter(internacao_id=internacao_id)
            .order_by("-data_registro", "-hora_registro", "-id")
        )
        return _paginate_queryset(request, qs, SinalVitalSerializer)

    def post(self, request, internacao_id: int):
        if not request.user.profissional_id:
            raise PermissionDenied("O usuário autenticado não está vinculado a um profissional.")
        internacao = Internacao.objects.filter(id=internacao_id).first()
        if not internacao:
            raise NotFound("Internação não encontrada.")
        if internacao.status != StatusInternacao.ATIVA:
            raise ConflictError("Internação encerrada não permite registrar sinais vitais.")

        serializer = SinalVitalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data
        pas = dados["pas"]
        pad = dados["pad"]
        pam = ((Decimal(str(pas)) + Decimal("2") * Decimal(str(pad))) / Decimal("3")).quantize(Decimal("0.01"))
        sinal = SinalVital.objects.create(
            internacao=internacao,
            profissional_id=request.user.profissional_id,
            pam=pam,
            **dados,
        )
        sinal = SinalVital.objects.select_related("profissional").get(pk=sinal.pk)
        return Response(SinalVitalSerializer(sinal).data, status=status.HTTP_201_CREATED)


class ItemBalancoHidricoViewSet(viewsets.ModelViewSet):
    queryset = ItemBalancoHidrico.objects.order_by("descricao", "id")
    serializer_class = ItemBalancoHidricoSerializer
    pagination_class = None
    ordering_fields = ["id", "descricao", "tipo", "status"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_any_permission("item_balanco:gerenciar", "balanco_hidrico:ler", "balanco_hidrico:criar")()]
        return [require_permission("item_balanco:gerenciar")()]

    def _verificar_permissao_consulta(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            raise PermissionDenied("Autenticação necessária.")
        if user.is_admin:
            return True
        perms = set(user.todas_permissoes)
        if "item_balanco:gerenciar" in perms:
            return True
        if "balanco_hidrico:ler" in perms or "balanco_hidrico:criar" in perms:
            return False
        raise PermissionDenied("Permissão insuficiente para consultar itens de balanço hídrico.")

    def get_queryset(self):
        pode_gerenciar = self._verificar_permissao_consulta()
        qs = super().get_queryset()
        ativo_param = self.request.query_params.get("ativo")
        if ativo_param is None or ativo_param == "":
            ativo_param = self.request.query_params.get("status")
        classificacao = self.request.query_params.get("classificacao") or self.request.query_params.get("tipo")
        busca = self.request.query_params.get("busca")

        if not pode_gerenciar:
            if ativo_param is not None and ativo_param.lower() in ("false", "0"):
                raise PermissionDenied("Permissão insuficiente para consultar itens inativos.")
            qs = qs.filter(status=True)
        elif ativo_param is not None and ativo_param != "":
            qs = qs.filter(status=ativo_param.lower() in ("true", "1"))

        if classificacao in (TipoRegistroBalanco.GANHO, TipoRegistroBalanco.PERDA):
            qs = qs.filter(tipo__in=[classificacao, TipoItemBalanco.AMBOS])
        elif classificacao == TipoItemBalanco.AMBOS:
            qs = qs.filter(tipo=TipoItemBalanco.AMBOS)
        if busca:
            qs = qs.filter(descricao__icontains=busca)
        return qs


class InternacaoBalancoHidricoView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [require_permission("balanco_hidrico:criar")()]
        return [require_permission("balanco_hidrico:ler")()]

    def get(self, request, internacao_id: int):
        if not Internacao.objects.filter(id=internacao_id).exists():
            raise NotFound("Internação não encontrada.")
        qs = (
            RegistroBalancoHidrico.objects.select_related("profissional", "item", "via")
            .filter(internacao_id=internacao_id)
            .order_by("-data_registro", "-hora_registro", "-id")
        )
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        if data_inicio:
            qs = qs.filter(data_registro__gte=data_inicio)
        if data_fim:
            qs = qs.filter(data_registro__lte=data_fim)

        ganhos = qs.filter(tipo_registro=TipoRegistroBalanco.GANHO).aggregate(
            vol=Sum("volume_ml"),
            peso=Sum("peso_g"),
        )
        perdas = qs.filter(tipo_registro=TipoRegistroBalanco.PERDA).aggregate(
            vol=Sum("volume_ml"),
            peso=Sum("peso_g"),
        )
        total_ganhos = (ganhos["vol"] or Decimal("0.00")) + (ganhos["peso"] or Decimal("0.00"))
        total_perdas = (perdas["vol"] or Decimal("0.00")) + (perdas["peso"] or Decimal("0.00"))
        saldo_hidrico = total_ganhos - total_perdas

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        serializer = RegistroBalancoHidricoSerializer(page, many=True)
        resp = paginator.get_paginated_response(serializer.data)
        resp.data["resumo"] = {
            "total_ganhos": str(total_ganhos.quantize(Decimal("0.01"))),
            "total_perdas": str(total_perdas.quantize(Decimal("0.01"))),
            "saldo_hidrico": str(saldo_hidrico.quantize(Decimal("0.01"))),
        }
        return resp

    def post(self, request, internacao_id: int):
        if not request.user.profissional_id:
            raise PermissionDenied("O usuário autenticado não está vinculado a um profissional.")
        internacao = Internacao.objects.filter(id=internacao_id).first()
        if not internacao:
            raise NotFound("Internação não encontrada.")
        if internacao.status != StatusInternacao.ATIVA:
            raise ConflictError("Internação encerrada não permite registrar balanço hídrico.")

        is_batch = isinstance(request.data, list)
        serializer = RegistroBalancoHidricoSerializer(data=request.data, many=is_batch)
        serializer.is_valid(raise_exception=True)
        lista_dados = serializer.validated_data if is_batch else [serializer.validated_data]

        registros_criados = []
        with transaction.atomic():
            for dados in lista_dados:
                item = ItemBalancoHidrico.objects.filter(id=dados["item_id"], status=True).first()
                if not item:
                    raise UnprocessableEntityError("Item de balanço hídrico inválido ou inativo.")
                if item.tipo != TipoItemBalanco.AMBOS and item.tipo != dados["tipo_registro"]:
                    raise UnprocessableEntityError("O item selecionado não é compatível com o tipo de registro informado.")

                via = ViaAdministracao.objects.filter(id=dados["via_id"], ativo=True).first()
                if not via:
                    raise UnprocessableEntityError("Via de administração inválida ou inativa.")

                registro = RegistroBalancoHidrico.objects.create(
                    internacao=internacao,
                    profissional_id=request.user.profissional_id,
                    **dados,
                )
                registros_criados.append(
                    RegistroBalancoHidrico.objects.select_related("profissional", "item", "via").get(pk=registro.pk)
                )

        if is_batch:
            return Response(RegistroBalancoHidricoSerializer(registros_criados, many=True).data, status=status.HTTP_201_CREATED)
        return Response(RegistroBalancoHidricoSerializer(registros_criados[0]).data, status=status.HTTP_201_CREATED)


class InternacaoEscalasAssistenciaisView(APIView):
    MAPA_ESCALAS = {
        "glasgow": (EscalaGlasgow, EscalaGlasgowSerializer),
        "braden": (EscalaBraden, EscalaBradenSerializer),
        "maddox": (EscalaMaddox, EscalaMaddoxSerializer),
        "news": (EscalaNews, EscalaNewsSerializer),
        "fugulin": (EscalaFugulin, EscalaFugulinSerializer),
    }

    def get_permissions(self):
        tipo = (self.kwargs.get("tipo_escala") or "").lower()
        self._obter_modelo_e_serializer(tipo)
        acao = "criar" if self.request.method == "POST" else "ler"
        return [require_permission(f"escala_{tipo}:pagina")(), require_permission(f"escala_{tipo}:{acao}")()]

    def _obter_modelo_e_serializer(self, tipo_escala: str):
        par = self.MAPA_ESCALAS.get((tipo_escala or "").lower())
        if not par:
            raise NotFound("Tipo de escala assistencial inválido.")
        return par

    def get(self, request, internacao_id: int, tipo_escala: str):
        if not Internacao.objects.filter(id=internacao_id).exists():
            raise NotFound("Internação não encontrada.")
        model_cls, serializer_cls = self._obter_modelo_e_serializer(tipo_escala)
        qs = model_cls.objects.select_related("usuario").filter(internacao_id=internacao_id).order_by("-data_hora_registro", "-id")
        return _paginate_queryset(request, qs, serializer_cls)

    def post(self, request, internacao_id: int, tipo_escala: str):
        internacao = Internacao.objects.filter(id=internacao_id).first()
        if not internacao:
            raise NotFound("Internação não encontrada.")
        if internacao.status != StatusInternacao.ATIVA:
            raise ConflictError("Internação encerrada não permite registrar escala assistencial.")

        model_cls, serializer_cls = self._obter_modelo_e_serializer(tipo_escala)
        serializer = serializer_cls(data=request.data, context={"internacao": internacao})
        serializer.is_valid(raise_exception=True)
        escala = model_cls.objects.create(
            internacao=internacao,
            usuario=request.user,
            **serializer.validated_data,
        )
        escala = model_cls.objects.select_related("usuario").get(pk=escala.pk)
        return Response(serializer_cls(escala).data, status=status.HTTP_201_CREATED)


class ModeloEvolucaoViewSet(viewsets.ModelViewSet):
    queryset = ModeloEvolucao.objects.select_related("conselho").order_by("-id")
    serializer_class = ModeloEvolucaoSerializer
    ordering_fields = ["id", "nome", "tipo", "conselho__nome", "ativo", "criado_em"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_permission("modelo_evolucao:ler")()]
        if self.action == "create":
            return [require_permission("modelo_evolucao:criar")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("modelo_evolucao:atualizar")()]
        if self.action == "destroy":
            return [require_permission("modelo_evolucao:excluir")()]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        tipo = self.request.query_params.get("tipo")
        conselho_id = self.request.query_params.get("conselho_id")
        ativo = self.request.query_params.get("ativo")
        busca = self.request.query_params.get("titulo") or self.request.query_params.get("busca")
        if tipo:
            qs = qs.filter(tipo=tipo)
        if conselho_id:
            qs = qs.filter(conselho_id=conselho_id)
        if ativo is not None and ativo != "":
            qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return qs

    def perform_destroy(self, instance):
        instance.ativo = False
        instance.save(update_fields=["ativo", "atualizado_em"])


class InternacaoEvolucoesView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [require_permission("evolucao:criar")()]
        return [require_permission("evolucao:ler")()]

    def get(self, request, internacao_id: int, evolucao_id: int | None = None):
        if not Internacao.objects.filter(id=internacao_id).exists():
            raise NotFound("Internação não encontrada.")
        qs = Evolucao.objects.select_related("profissional__conselho").filter(internacao_id=internacao_id).order_by("-data_evolucao", "-id")
        tipo = request.query_params.get("tipo")
        if tipo:
            tipo = EvolucaoSerializer().fields["tipo"].run_validation(tipo)
            qs = qs.filter(tipo=tipo)
        if evolucao_id is not None:
            evolucao = qs.filter(id=evolucao_id).first()
            if not evolucao:
                raise NotFound("Evolução não encontrada.")
            return Response(EvolucaoSerializer(evolucao).data)

        conselho_id = request.query_params.get("conselho_id")
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        especialidade_id = request.query_params.get("especialidade_id")
        if conselho_id:
            qs = qs.filter(profissional__conselho_id=conselho_id)
        if data_inicio:
            qs = qs.filter(data_evolucao__date__gte=data_inicio)
        if data_fim:
            qs = qs.filter(data_evolucao__date__lte=data_fim)
        if especialidade_id:
            qs = qs.filter(profissional__especialidades_vinculadas__especialidade_id=especialidade_id).distinct()
        return _paginate_queryset(request, qs, EvolucaoSerializer)

    def post(self, request, internacao_id: int):
        if not request.user.profissional_id:
            raise ValidationError({"detail": "Apenas usuários vinculados a um profissional podem registrar evolução."})
        internacao = Internacao.objects.filter(id=internacao_id).first()
        if not internacao:
            raise NotFound("Internação não encontrada.")
        if internacao.status != StatusInternacao.ATIVA:
            raise ValidationError({"detail": "Não é possível evoluir uma internação encerrada."})

        serializer = EvolucaoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        evolucao = Evolucao.objects.create(
            internacao=internacao,
            profissional_id=request.user.profissional_id,
            **serializer.validated_data,
        )
        evolucao = Evolucao.objects.select_related("profissional__conselho").get(pk=evolucao.pk)
        return Response(EvolucaoSerializer(evolucao).data, status=status.HTTP_201_CREATED)


# ==========================================
# Nutrição (Dietas), Inaladores e Monitorizações
# ==========================================

class TipoDietaMedicaViewSet(viewsets.ModelViewSet):
    queryset = TipoDietaMedica.objects.order_by("nome")
    serializer_class = TipoDietaMedicaSerializer
    ordering_fields = ["id", "nome", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        if self.action == "list":
            return [HasMedDocsPermission()]
        return [require_permission("dieta:gerenciar")()]

    def get_queryset(self):
        qs = super().get_queryset()
        ativo = self.request.query_params.get("ativo")
        busca = self.request.query_params.get("busca")
        if self.action == "list" and (ativo is None or ativo == ""):
            qs = qs.filter(ativo=True)
        elif ativo is not None and ativo != "":
            qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return qs

    @action(detail=False, methods=["get"], url_path="gerenciar")
    def gerenciar(self, request):
        qs = TipoDietaMedica.objects.order_by("nome")
        busca = request.query_params.get("busca")
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return _paginate_queryset(request, qs, TipoDietaMedicaSerializer)

    def perform_destroy(self, instance):
        instance.ativo = False
        instance.save(update_fields=["ativo", "atualizado_em"])


class DietaViewSet(viewsets.ViewSet):
    def get_permissions(self):
        return [require_permission("dieta:gerenciar")()]

    @staticmethod
    def _garantir_categoria_e_unidade_nutricao():
        cat, _ = CategoriaProduto.objects.get_or_create(
            nome="DIETAS",
            defaults={"sigla": "DIE", "rastreia_lote_validade": True, "ativo": True},
        )
        unid, _ = UnidadeMedida.objects.get_or_create(
            sigla="UN",
            defaults={"nome": "UNIDADE", "ativo": True},
        )
        return cat, unid

    def _get_queryset(self):
        qs = (
            Produto.objects.select_related("unidade", "categoria", "dieta")
            .filter(
                Q(gerenciado_por=ModalidadeCadastro.NUTRICAO)
                | Q(categoria__nome__iexact="DIETAS")
                | Q(categoria__nome__iexact="DIETAS ENTERAIS")
                | Q(categoria__nome__iexact="Nutrição e Dietas")
                | Q(dieta__isnull=False)
            )
            .distinct()
            .order_by("nome")
        )
        ativo = self.request.query_params.get("ativo")
        busca = self.request.query_params.get("busca")
        if ativo is not None and ativo != "":
            qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return qs

    def list(self, request):
        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(self._get_queryset(), request)
        dados = []
        for prod in page:
            dieta_obj = getattr(prod, "dieta", None)
            dados.append(
                {
                    "id": prod.id,
                    "produto_id": prod.id,
                    "nome": prod.nome,
                    "descricao": dieta_obj.descricao if dieta_obj else None,
                    "unidade": prod.unidade_nome or "",
                    "ativo": prod.ativo,
                    "status_cadastro": prod.status_cadastro,
                    "dieta": {"tipo": dieta_obj.tipo} if dieta_obj else None,
                    "criado_em": prod.criado_em,
                    "atualizado_em": prod.atualizado_em,
                }
            )
        return paginator.get_paginated_response(dados)

    def retrieve(self, request, pk=None):
        prod = Produto.objects.select_related("unidade", "dieta").filter(id=pk).first()
        if not prod:
            raise NotFound("Dieta não encontrada.")
        dieta_obj = getattr(prod, "dieta", None)
        return Response(
            {
                "id": prod.id,
                "produto_id": prod.id,
                "nome": prod.nome,
                "descricao": dieta_obj.descricao if dieta_obj else None,
                "unidade": prod.unidade_nome or "",
                "ativo": prod.ativo,
                "status_cadastro": prod.status_cadastro,
                "dieta": {"tipo": dieta_obj.tipo} if dieta_obj else None,
                "criado_em": prod.criado_em,
                "atualizado_em": prod.atualizado_em,
            }
        )

    def create(self, request):
        serializer = DietaWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data
        nome = (dados.get("nome") or "").strip()
        if not nome:
            raise ValidationError({"nome": "Nome é obrigatório."})
        with transaction.atomic():
            cat, unid = self._garantir_categoria_e_unidade_nutricao()
            produto = Produto.objects.create(
                nome=nome,
                categoria=cat,
                unidade=unid,
                gerenciado_por=ModalidadeCadastro.NUTRICAO,
                status_cadastro=StatusCadastro.COMPLETO,
                ativo=dados.get("ativo", True),
            )
            dieta = Dieta.objects.create(
                produto=produto,
                tipo=dados.get("tipo") or "ORAL",
                descricao=dados.get("descricao"),
            )
        return Response(DietaResponseSerializer(dieta).data, status=status.HTTP_201_CREATED)

    def update(self, request, pk=None):
        prod = Produto.objects.select_related("unidade", "dieta").filter(id=pk).first()
        if not prod:
            raise NotFound("Dieta não encontrada.")
        serializer = DietaWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data
        with transaction.atomic():
            if "nome" in dados and dados["nome"]:
                prod.nome = dados["nome"].strip()
            if "ativo" in dados:
                prod.ativo = dados["ativo"]
            prod.status_cadastro = StatusCadastro.COMPLETO
            prod.save()
            dieta, _ = Dieta.objects.update_or_create(
                produto=prod,
                defaults={
                    "tipo": dados.get("tipo") or (prod.dieta.tipo if getattr(prod, "dieta", None) else "ORAL"),
                    "descricao": dados.get("descricao", prod.dieta.descricao if getattr(prod, "dieta", None) else None),
                },
            )
        return Response(DietaResponseSerializer(dieta).data)

    def partial_update(self, request, pk=None):
        return self.update(request, pk=pk)

    def destroy(self, request, pk=None):
        dieta = Dieta.objects.select_related("produto").filter(produto_id=pk).first()
        if not dieta:
            raise NotFound("Dieta não encontrada.")
        dieta.produto.ativo = False
        dieta.produto.save(update_fields=["ativo", "atualizado_em"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class InaladorViewSet(viewsets.ModelViewSet):
    queryset = Inalador.objects.order_by("nome")
    serializer_class = InaladorSerializer
    ordering_fields = ["id", "nome", "modalidade", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_permission("inalador:ler")()]
        if self.action == "create":
            return [require_permission("inalador:criar")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("inalador:atualizar")()]
        if self.action == "destroy":
            return [require_permission("inalador:excluir")()]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        ativo = self.request.query_params.get("ativo")
        busca = self.request.query_params.get("busca") or self.request.query_params.get("nome")
        modalidade = self.request.query_params.get("modalidade")
        if modalidade:
            if modalidade not in Inalador.Modalidade.values:
                raise ValidationError({"modalidade": "Modalidade inválida."})
            qs = qs.filter(modalidade=modalidade)
        if ativo is not None and ativo != "":
            qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return qs

    def perform_destroy(self, instance):
        instance.ativo = False
        instance.save(update_fields=["ativo", "atualizado_em"])


class MonitorizacaoViewSet(viewsets.ModelViewSet):
    queryset = Monitorizacao.objects.order_by("nome")
    serializer_class = MonitorizacaoSerializer
    ordering_fields = ["id", "nome", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_permission("monitorizacao:ler")()]
        if self.action == "create":
            return [require_permission("monitorizacao:criar")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("monitorizacao:atualizar")()]
        if self.action == "destroy":
            return [require_permission("monitorizacao:excluir")()]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        ativo = self.request.query_params.get("ativo")
        busca = self.request.query_params.get("busca")
        if ativo is not None and ativo != "":
            qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return qs

    def perform_destroy(self, instance):
        instance.ativo = False
        instance.save(update_fields=["ativo", "atualizado_em"])


# ==========================================
# Modelos de Prescrição e Prescrições
# ==========================================

class ModeloPrescricaoViewSet(viewsets.ModelViewSet):
    queryset = ModeloPrescricao.objects.prefetch_related("itens").order_by("-id")
    serializer_class = ModeloPrescricaoSerializer
    ordering_fields = ["id", "nome", "descricao", "usuario__nome", "ativo", "criado_em"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_permission("modelo_prescricao:ler")()]
        if self.action in ["create", "criar_global"]:
            return [require_permission("modelo_prescricao:criar")()]
        if self.action in ["update", "partial_update", "adicionar_item", "remover_item", "atualizar_ou_excluir_escopo"]:
            if self.request.method == "DELETE":
                return [require_permission("modelo_prescricao:excluir")()]
            return [require_permission("modelo_prescricao:atualizar")()]
        if self.action == "destroy":
            return [require_permission("modelo_prescricao:excluir")()]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        ativo = self.request.query_params.get("ativo")
        busca = self.request.query_params.get("nome") or self.request.query_params.get("busca")
        apenas_global = self.request.query_params.get("apenas_global")
        if ativo is not None and ativo != "":
            qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
        if apenas_global and apenas_global.lower() in ("true", "1"):
            qs = qs.filter(usuario__isnull=True)
        if busca:
            qs = qs.filter(nome__icontains=busca)
        return qs

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user)

    def perform_destroy(self, instance):
        instance.ativo = False
        instance.save(update_fields=["ativo", "atualizado_em"])

    @action(detail=True, methods=["post"], url_path="itens")
    def adicionar_item(self, request, pk=None):
        modelo = self.get_object()
        serializer = ModeloPrescricaoItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = ModeloPrescricaoItem.objects.create(modelo=modelo, **serializer.validated_data)
        return Response(ModeloPrescricaoItemSerializer(item).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path=r"itens/(?P<item_id>\d+)")
    def remover_item(self, request, pk=None, item_id=None):
        modelo = self.get_object()
        item = modelo.itens.filter(id=item_id).first()
        if not item:
            raise NotFound("Item do modelo não encontrado.")
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=["post"], url_path="global")
    def criar_global(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(usuario=None)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["put", "delete"], url_path=r"(?:pessoal|global)/(?P<modelo_id>\d+)")
    def atualizar_ou_excluir_escopo(self, request, modelo_id=None):
        self.kwargs["pk"] = modelo_id
        if request.method == "DELETE":
            return self.destroy(request, pk=modelo_id)
        return self.update(request, pk=modelo_id)


class PrescricaoViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in [
            "tratamentos_ativos",
            "consultar_tratamento",
            "carta_tratamento",
            "para_dispensacao",
            "detalhe_dispensacao",
        ]:
            if (
                self.request.user
                and self.request.user.is_authenticated
                and self.request.user.has_meddocs_permission("dispensacao:pagina")
            ):
                return [require_permission("dispensacao:pagina")()]
            return [require_permission("prescricao:ler")()]
        if self.action == "dispensar":
            if (
                self.request.user
                and self.request.user.is_authenticated
                and self.request.user.has_meddocs_permission("dispensacao:validar")
            ):
                return [require_permission("dispensacao:validar")()]
            return [require_permission("dispensacao:finalizar")()]
        if self.action in [
            "list",
            "retrieve",
            "por_internacao",
            "ativa_por_internacao",
            "tratamentos_antimicrobianos",
            "tratamentos_por_internacao",
        ]:
            return [require_permission("prescricao:ler")()]
        if self.action == "create":
            return [require_permission("prescricao:criar")()]
        if self.action in ["cancelar", "cancelar_itens"]:
            return [require_permission("prescricao:cancelar")()]
        if self.action == "suspender_tratamento":
            return [require_permission("prescricao:suspender_tratamento")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("prescricao:atualizar")()]
        return [require_permission("prescricao:ler")()]

    def _get_queryset(self):
        return (
            Prescricao.objects.select_related(
                "profissional__conselho",
                "internacao__paciente",
                "internacao__setor",
                "internacao__leito",
                "atendimento__paciente",
            )
            .prefetch_related(
                "itens__produto",
                "itens__exame",
                "itens__procedimento",
                "itens__especialidade",
                "itens__monitorizacao",
                "itens__inalador",
                "itens__hemocomponente",
                "itens__cancelado_por_usuario",
                "internacao__transferencias",
                "internacao__prescricoes",
            )
            .order_by("-criado_em", "-id")
        )

    @staticmethod
    def _filtrar_periodo(qs, params):
        filtro = PrescricaoPeriodoSerializer(data=params)
        filtro.is_valid(raise_exception=True)
        limites = filtro.validated_data
        if limites.get("data_inicio"):
            qs = qs.filter(criado_em__gte=limites["data_inicio"])
        if limites.get("data_fim"):
            campo = "criado_em__lt" if limites["fim_exclusivo"] else "criado_em__lte"
            qs = qs.filter(**{campo: limites["data_fim"]})
        return qs

    def list(self, request):
        qs = self._filtrar_periodo(self._get_queryset(), request.query_params)
        internacao_id = request.query_params.get("internacao_id")
        status_param = request.query_params.get("status")
        if internacao_id:
            qs = qs.filter(internacao_id=internacao_id)
        if status_param:
            qs = qs.filter(status=status_param)
        return _paginate_queryset(request, qs, PrescricaoResponseSerializer)

    def retrieve(self, request, pk=None):
        presc = self._get_queryset().filter(pk=pk).first()
        if not presc:
            raise NotFound("Prescrição não encontrada.")
        return Response(PrescricaoResponseSerializer(presc).data)

    def create(self, request):
        serializer = PrescricaoCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        presc = PrescricaoService.criar_prescricao(serializer.validated_data, request.user)
        presc = self._get_queryset().get(pk=presc.pk)
        return Response(PrescricaoResponseSerializer(presc).data, status=status.HTTP_201_CREATED)

    def update(self, request, pk=None):
        presc_atual = Prescricao.objects.filter(pk=pk).first()
        if not presc_atual:
            raise NotFound("Prescrição não encontrada.")
        serializer = PrescricaoUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data
        if "itens" in dados and dados["itens"]:
            nova = PrescricaoService.criar_prescricao(
                {
                    "internacao_id": presc_atual.internacao_id,
                    "tipo": dados.get("tipo") or presc_atual.tipo,
                    "orientacoes_gerais": dados.get("orientacoes_gerais", presc_atual.orientacoes_gerais),
                    "itens": dados["itens"],
                },
                request.user,
            )
            nova = self._get_queryset().get(pk=nova.pk)
            return Response(PrescricaoResponseSerializer(nova).data)
        if "orientacoes_gerais" in dados:
            presc_atual.orientacoes_gerais = dados["orientacoes_gerais"]
            presc_atual.save(update_fields=["orientacoes_gerais", "atualizado_em"])
        presc_atual = self._get_queryset().get(pk=presc_atual.pk)
        return Response(PrescricaoResponseSerializer(presc_atual).data)

    def partial_update(self, request, pk=None):
        return self.update(request, pk=pk)

    @action(detail=True, methods=["post"], url_path="cancelar")
    def cancelar(self, request, pk=None):
        motivo = (request.data.get("motivo") or "").strip()
        if len(motivo) < 3:
            raise ValidationError({"motivo": "Informe um motivo com ao menos 3 caracteres."})
        presc = PrescricaoService.cancelar_prescricao(int(pk), motivo, request.user)
        presc = self._get_queryset().get(pk=presc.pk)
        return Response(PrescricaoResponseSerializer(presc).data)

    @action(detail=True, methods=["post"], url_path="cancelar-itens")
    def cancelar_itens(self, request, pk=None):
        item_ids = request.data.get("item_ids")
        if not isinstance(item_ids, list) or not item_ids:
            raise ValidationError({"item_ids": "Informe ao menos um item para cancelar."})
        motivo = (request.data.get("motivo") or "").strip()
        if len(motivo) < 3:
            raise ValidationError({"motivo": "Informe um motivo com ao menos 3 caracteres."})
        presc = PrescricaoService.cancelar_itens(int(pk), item_ids, motivo, request.user)
        presc = self._get_queryset().get(pk=presc.pk)
        return Response(PrescricaoResponseSerializer(presc).data)

    @action(detail=False, methods=["get"], url_path="para-dispensacao")
    def para_dispensacao(self, request):
        from apps.estoque.models import PedidoEstoque, StatusPedido

        PrescricaoService.encerrar_dispensacoes_vencidas()

        disp_status = (request.query_params.get("dispensacao_status") or "EM_ABERTO").strip().upper()
        paciente = (request.query_params.get("paciente") or "").strip()
        internacao_id = request.query_params.get("internacao_id")

        qs = (
            Prescricao.objects.select_related(
                "internacao__paciente",
                "internacao__setor",
                "internacao__leito",
                "atendimento__paciente",
                "profissional",
                "dispensada_por",
            )
            .prefetch_related("itens")
            .exclude(dispensacao_status=StatusDispensacaoPrescricao.NAO_APLICAVEL)
            .order_by("-criado_em", "-id")
        )

        origem_ativa_q = Q(internacao__status=StatusInternacao.ATIVA) | Q(atendimento_id__isnull=False)

        if disp_status == "EM_ABERTO":
            presc_ids_aguardando_baixa = list(
                PedidoEstoque.objects.filter(
                    prescricao_id__isnull=False,
                    codigo_pedido__startswith="PRESC-",
                    status__in=[StatusPedido.VALIDADO, StatusPedido.PARCIALMENTE_ATENDIDO],
                ).values_list("prescricao_id", flat=True)
            )
            qs = qs.filter(
                (
                    Q(
                        dispensacao_status=StatusDispensacaoPrescricao.PENDENTE,
                        status=PrescricaoStatus.ATIVA,
                    )
                    & origem_ativa_q
                )
                | Q(id__in=presc_ids_aguardando_baixa)
            )
        elif disp_status == StatusDispensacaoPrescricao.PENDENTE:
            # Apenas prescrições ATIVAS ficam na fila de pendentes para triagem
            qs = qs.filter(
                Q(
                    dispensacao_status=StatusDispensacaoPrescricao.PENDENTE,
                    status=PrescricaoStatus.ATIVA,
                )
                & origem_ativa_q
            )
        elif disp_status == StatusPedido.VALIDADO:
            presc_ids_validados = list(
                PedidoEstoque.objects.filter(
                    prescricao_id__isnull=False,
                    codigo_pedido__startswith="PRESC-",
                    status__in=[StatusPedido.VALIDADO, StatusPedido.PARCIALMENTE_ATENDIDO],
                ).values_list("prescricao_id", flat=True)
            )
            qs = qs.filter(id__in=presc_ids_validados)
        elif disp_status in {StatusPedido.ATENDIDO, StatusDispensacaoPrescricao.DISPENSADA}:
            presc_ids_abertos = list(
                PedidoEstoque.objects.filter(
                    prescricao_id__isnull=False,
                    codigo_pedido__startswith="PRESC-",
                    status__in=[StatusPedido.PENDENTE, StatusPedido.VALIDADO, StatusPedido.PARCIALMENTE_ATENDIDO],
                ).values_list("prescricao_id", flat=True)
            )
            qs = qs.filter(dispensacao_status=StatusDispensacaoPrescricao.DISPENSADA).exclude(id__in=presc_ids_abertos)
        elif disp_status != "TODOS":
            qs = qs.filter(dispensacao_status=disp_status)

        if paciente:
            qs = qs.filter(
                Q(internacao__paciente__nome__icontains=paciente)
                | Q(atendimento__paciente__nome__icontains=paciente)
            )
        if internacao_id and str(internacao_id).isdigit():
            qs = qs.filter(internacao_id=int(internacao_id))

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        presc_ids = [p.id for p in page]
        pedidos_por_presc = {
            ped.prescricao_id: {
                "id": ped.id,
                "codigo_pedido": ped.codigo_pedido,
                "status": ped.status,
            }
            for ped in PedidoEstoque.objects.filter(
                prescricao_id__in=presc_ids,
                codigo_pedido__startswith="PRESC-",
            ).order_by("id")
        }

        tipos_farmacia = {
            ItemTipoPrescricao.MEDICACAO,
            ItemTipoPrescricao.SORO,
            ItemTipoPrescricao.INALACAO,
        }
        dados = []
        for p in page:
            intn = p.internacao
            atend = p.atendimento
            qtd_itens_farm = sum(1 for it in p.itens.all() if it.item_tipo in tipos_farmacia)
            paciente_nome = (
                intn.paciente.nome
                if intn and intn.paciente
                else (atend.paciente.nome if atend and atend.paciente else "")
            )
            dados.append(
                {
                    "id": p.id,
                    "internacao_id": p.internacao_id,
                    "atendimento_id": p.atendimento_id,
                    "origem": "AMBULATORIAL" if p.atendimento_id else "INTERNACAO",
                    "num_ficha": intn.num_ficha if intn else (atend.id if atend else None),
                    "paciente": paciente_nome,
                    "setor": intn.setor.nome if intn and intn.setor else ("Ambulatório" if atend else None),
                    "leito": intn.leito.numero if intn and intn.leito else None,
                    "profissional": p.profissional.nome if p.profissional else "",
                    "tipo": p.tipo,
                    "status": p.status,
                    "dispensacao_status": p.dispensacao_status,
                    "dispensada_em": p.dispensada_em,
                    "dispensada_por": p.dispensada_por.nome if p.dispensada_por else None,
                    "observacao_dispensacao": p.observacao_dispensacao,
                    "vigencia_inicio": p.vigencia_inicio,
                    "vigencia_fim": p.vigencia_fim,
                    "criado_em": p.criado_em,
                    "total_itens_farmacia": qtd_itens_farm,
                    "pedido_gerado": pedidos_por_presc.get(p.id),
                }
            )
        return paginator.get_paginated_response(dados)

    @action(detail=True, methods=["get"], url_path="detalhe-dispensacao")
    def detalhe_dispensacao(self, request, pk=None):
        PrescricaoService.encerrar_dispensacoes_vencidas(prescricao_id=int(pk))
        presc = (
            Prescricao.objects.select_related(
                "internacao__paciente",
                "internacao__setor",
                "internacao__leito",
                "atendimento__paciente",
                "profissional",
                "dispensada_por",
            )
            .filter(id=pk)
            .first()
        )
        if not presc:
            raise NotFound("Prescrição não encontrada.")

        extraido = PrescricaoService.extrair_itens_para_dispensacao(presc)
        intn = presc.internacao
        atend = presc.atendimento
        paciente_nome = (
            intn.paciente.nome
            if intn and intn.paciente
            else (atend.paciente.nome if atend and atend.paciente else "")
        )
        return Response(
            {
                "id": presc.id,
                "internacao_id": presc.internacao_id,
                "atendimento_id": presc.atendimento_id,
                "origem": "AMBULATORIAL" if presc.atendimento_id else "INTERNACAO",
                "num_ficha": intn.num_ficha if intn else (atend.id if atend else None),
                "paciente": paciente_nome,
                "setor": intn.setor.nome if intn and intn.setor else ("Ambulatório" if atend else None),
                "leito": intn.leito.numero if intn and intn.leito else None,
                "profissional": presc.profissional.nome if presc.profissional else "",
                "tipo": presc.tipo,
                "status": presc.status,
                "dispensacao_status": presc.dispensacao_status,
                "dispensada_em": presc.dispensada_em,
                "dispensada_por": presc.dispensada_por.nome if presc.dispensada_por else None,
                "observacao_dispensacao": presc.observacao_dispensacao,
                "orientacoes_gerais": presc.orientacoes_gerais,
                "vigencia_inicio": presc.vigencia_inicio,
                "vigencia_fim": presc.vigencia_fim,
                "criado_em": presc.criado_em,
                "estoque_origem_sugerido_id": extraido["estoque_origem_sugerido_id"],
                "pedido_gerado": extraido["pedido_gerado"],
                "itens": extraido["itens"],
            }
        )

    @action(detail=True, methods=["post"], url_path="dispensar")
    def dispensar(self, request, pk=None):
        itens = request.data.get("itens")
        if not isinstance(itens, list):
            raise ValidationError({"itens": "Informe a lista de itens para dispensação."})

        presc, pedido = PrescricaoService.dispensar_prescricao(
            prescricao_id=int(pk),
            usuario=request.user,
            itens_dispensar=itens,
            estoque_origem_id=request.data.get("estoque_origem_id"),
            observacao_dispensacao=request.data.get("observacao_dispensacao"),
        )
        return Response(
            {
                "id": presc.id,
                "dispensacao_status": presc.dispensacao_status,
                "dispensada_em": presc.dispensada_em,
                "dispensada_por": presc.dispensada_por.nome if presc.dispensada_por else None,
                "pedido_gerado": (
                    {
                        "id": pedido.id,
                        "codigo_pedido": pedido.codigo_pedido,
                        "status": pedido.status,
                    }
                    if pedido
                    else None
                ),
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["get"], url_path=r"internacao/(?P<internacao_id>\d+)")
    def por_internacao(self, request, internacao_id=None):
        qs = self._get_queryset().filter(internacao_id=internacao_id)
        qs = self._filtrar_periodo(qs, request.query_params)
        return _paginate_queryset(request, qs, PrescricaoResponseSerializer)

    @action(detail=False, methods=["get"], url_path=r"internacao/(?P<internacao_id>\d+)/ativa")
    def ativa_por_internacao(self, request, internacao_id=None):
        from .vigencia_prescricao import TIPOS_PRINCIPAIS
        agora = timezone.now()
        presc = (
            self._get_queryset()
            .filter(internacao_id=internacao_id, tipo__in=TIPOS_PRINCIPAIS, status=PrescricaoStatus.ATIVA,
                    vigencia_inicio__lte=agora, vigencia_fim__gt=agora)
            .order_by("-vigencia_inicio", "-criado_em", "-id")
            .first()
        )
        if not presc:
            raise NotFound("Nenhuma prescrição principal vigente encontrada para esta internação.")
        return Response(PrescricaoResponseSerializer(presc).data)

    @staticmethod
    def _serializar_tratamento(trat: TratamentoAntimicrobiano) -> dict:
        item_orig = (
            PrescricaoItem.objects.select_related("prescricao__profissional")
            .filter(tratamento_id=trat.id)
            .order_by("id")
            .first()
        )
        presc = trat.prescricao_inicio or (item_orig.prescricao if item_orig else None)
        prof_nome = presc.profissional.nome if presc and presc.profissional else ""
        nome_med = (item_orig.item_nome if item_orig and item_orig.item_nome else None) or (
            trat.produto.nome if trat.produto else ""
        )
        inicio_dt = presc.vigencia_inicio if presc and presc.vigencia_inicio else trat.criado_em
        ativo = trat.status == StatusTratamentoAntimicrobiano.ATIVO and trat.suspenso_em is None
        dia_inicial = TratamentoAntimicrobianoService._extrair_dia_inicial(item_orig)
        hoje = timezone.localdate()
        dia_calendario = dia_inicial + max(0, (hoje - trat.data_inicio).days)
        dia_exibicao = min(trat.duracao_prevista_dias, max(trat.dia_atual, dia_calendario))
        vencido = TratamentoAntimicrobianoService.esta_vencido(
            trat, referencia=hoje, dia_inicial=dia_inicial
        )
        continuar = bool(ativo and not vencido)
        carta = dict(item_orig.detalhes_json or {}) if item_orig else {}
        carta["is_antimicrobiano"] = True
        if item_orig and item_orig.horario_inicio and "horario_inicio" not in carta:
            carta["horario_inicio"] = item_orig.horario_inicio

        return {
            "id": trat.id,
            "internacao_id": trat.internacao_id,
            "produto_id": trat.produto_id,
            "nome": nome_med,
            "produto_nome": trat.produto.nome if trat.produto else nome_med,
            "profissional": prof_nome,
            "inicio": inicio_dt,
            "data_inicio": trat.data_inicio,
            "prescricao_origem_id": presc.id if presc else None,
            "prescricao_inicio_id": trat.prescricao_inicio_id,
            "dia": dia_exibicao,
            "dia_atual": dia_exibicao,
            "duracao": trat.duracao_prevista_dias,
            "duracao_prevista_dias": trat.duracao_prevista_dias,
            "continuar": continuar,
            "ativo": ativo,
            "status": trat.status,
            "suspenso_em": trat.suspenso_em,
            "motivo_suspensao": trat.motivo_suspensao,
            "suspenso_por_usuario_id": trat.suspenso_por_usuario_id,
            "carta": carta,
        }

    @action(detail=False, methods=["get"], url_path=r"internacao/(?P<internacao_id>\d+)/tratamentos-antimicrobianos")
    def tratamentos_antimicrobianos(self, request, internacao_id=None):
        if not Internacao.objects.filter(id=internacao_id).exists():
            raise NotFound("Internação não encontrada.")
        TratamentoAntimicrobianoService.suspender_vencidos(internacao_id=int(internacao_id))
        qs = (
            TratamentoAntimicrobiano.objects.select_related("produto", "prescricao_inicio__profissional")
            .filter(internacao_id=internacao_id)
            .order_by("-criado_em", "-id")
        )
        status_param = request.query_params.get("status")
        if status_param:
            qs = qs.filter(status=status_param)
        return Response([self._serializar_tratamento(t) for t in qs])

    @action(detail=False, methods=["post"], url_path=r"tratamentos/(?P<tratamento_id>\d+)/suspender")
    def suspender_tratamento(self, request, tratamento_id=None):
        motivo = (request.data.get("motivo") or "").strip()
        if len(motivo) < 3:
            raise ValidationError({"motivo": "Informe um motivo com ao menos 3 caracteres."})
        TratamentoAntimicrobianoService.suspender_vencidos(tratamento_id=int(tratamento_id))
        trat = TratamentoAntimicrobiano.objects.select_related("produto", "prescricao_inicio__profissional").filter(id=tratamento_id).first()
        if not trat:
            raise NotFound("Tratamento antimicrobiano não encontrado.")
        if trat.status != StatusTratamentoAntimicrobiano.ATIVO:
            raise ConflictError("Tratamento antimicrobiano não está ativo.")
        trat.status = StatusTratamentoAntimicrobiano.SUSPENSO
        trat.motivo_suspensao = motivo
        trat.suspenso_em = timezone.now()
        trat.suspenso_por_usuario = request.user
        trat.save(update_fields=["status", "motivo_suspensao", "suspenso_em", "suspenso_por_usuario", "atualizado_em"])
        return Response(self._serializar_tratamento(trat))

    @action(detail=False, methods=["get"], url_path="tratamentos/ativos")
    def tratamentos_ativos(self, request):
        TratamentoAntimicrobianoService.suspender_vencidos()
        qs = (
            TratamentoAntimicrobiano.objects.select_related(
                "produto",
                "internacao__paciente",
                "internacao__setor",
                "internacao__leito",
                "prescricao_inicio__profissional",
            )
            .order_by("-criado_em", "internacao__paciente__nome", "id")
        )
        status_param = (request.query_params.get("status") or "").strip().upper()
        if not status_param:
            qs = qs.filter(
                status=StatusTratamentoAntimicrobiano.ATIVO,
                suspenso_em__isnull=True,
                internacao__status=StatusInternacao.ATIVA,
            )
        elif status_param != "TODOS":
            qs = qs.filter(status=status_param)

        paciente = (request.query_params.get("paciente") or "").strip()
        if paciente:
            qs = qs.filter(internacao__paciente__nome__icontains=paciente)

        busca = (request.query_params.get("busca") or "").strip()
        if busca:
            qs = qs.filter(Q(internacao__paciente__nome__icontains=busca) | Q(produto__nome__icontains=busca))

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request)
        dados = [
            {
                "id": t.id,
                "paciente": t.internacao.paciente.nome if t.internacao and t.internacao.paciente else "",
                "num_ficha": t.internacao.num_ficha if t.internacao else 0,
                "setor": t.internacao.setor.nome if t.internacao and t.internacao.setor else None,
                "leito": t.internacao.leito.numero if t.internacao and t.internacao.leito else None,
                "nome": t.produto.nome if t.produto else "",
                "inicio": (t.prescricao_inicio.vigencia_inicio if t.prescricao_inicio else t.criado_em),
                "dia": min(t.dia_atual, t.duracao_prevista_dias),
                "duracao": t.duracao_prevista_dias,
                "status": t.status,
                "suspenso_em": t.suspenso_em,
                "motivo_suspensao": t.motivo_suspensao,
                "profissional": (
                    t.prescricao_inicio.profissional.nome
                    if t.prescricao_inicio and t.prescricao_inicio.profissional
                    else ""
                ),
            }
            for t in page
        ]
        return paginator.get_paginated_response(dados)

    @action(detail=False, methods=["get"], url_path=r"tratamentos/internacao/(?P<internacao_id>\d+)")
    def tratamentos_por_internacao(self, request, internacao_id=None):
        return self.tratamentos_antimicrobianos(request, internacao_id=internacao_id)

    @action(detail=False, methods=["get"], url_path=r"tratamentos/(?P<tratamento_id>\d+)")
    def consultar_tratamento(self, request, tratamento_id=None):
        TratamentoAntimicrobianoService.suspender_vencidos(tratamento_id=int(tratamento_id))
        trat = (
            TratamentoAntimicrobiano.objects.select_related(
                "produto__unidade",
                "prescricao_inicio__profissional",
            )
            .filter(id=tratamento_id)
            .first()
        )
        if not trat:
            raise NotFound("Tratamento antimicrobiano não encontrado.")
        data = self._serializar_tratamento(trat)

        from apps.estoque.models import MovimentacaoEstoqueItem, PedidoEstoqueItem

        itens_presc = list(
            PrescricaoItem.objects.select_related("prescricao__profissional")
            .filter(tratamento_id=trat.id)
            .order_by("id")
        )
        presc_info: dict[int, tuple[int | None, str]] = {}
        dia_inicial = 1
        for idx, pi in enumerate(itens_presc):
            if idx == 0:
                dia_inicial = TratamentoAntimicrobianoService._extrair_dia_inicial(pi)
            prof_nome = pi.prescricao.profissional.nome if pi.prescricao and pi.prescricao.profissional else ""
            if pi.prescricao_id not in presc_info:
                presc_info[pi.prescricao_id] = (pi.dia_tratamento, prof_nome)

        unidade_obj = trat.produto.unidade if trat.produto_id else None
        unidade_label = (
            getattr(unidade_obj, "sigla", None) or getattr(unidade_obj, "nome", None)
            if unidade_obj
            else None
        )

        pedido_item_ids = list(
            PedidoEstoqueItem.objects.filter(tratamento_id=trat.id).values_list("id", flat=True)
        )
        mov_itens = (
            MovimentacaoEstoqueItem.objects.select_related(
                "movimentacao__usuario",
                "lote",
                "pedido_item__pedido__usuario",
            )
            .filter(pedido_item_id__in=pedido_item_ids)
            .order_by("-movimentacao__data_movimentacao", "-id")
            if pedido_item_ids
            else []
        )

        liberacoes = []
        for mi in mov_itens:
            pedido = mi.pedido_item.pedido if mi.pedido_item else None
            presc_id = pedido.prescricao_id if pedido else None
            dia_trat = None
            solicitante = ""

            if presc_id and presc_id in presc_info:
                dia_trat, solicitante = presc_info[presc_id]

            if not solicitante and pedido and pedido.usuario:
                solicitante = pedido.usuario.nome

            if dia_trat is None and mi.movimentacao and mi.movimentacao.data_movimentacao and trat.data_inicio:
                data_mov = timezone.localtime(mi.movimentacao.data_movimentacao).date()
                dia_calc = (data_mov - trat.data_inicio).days + dia_inicial
                dia_trat = max(1, dia_calc)

            dispensador = mi.movimentacao.usuario.nome if mi.movimentacao and mi.movimentacao.usuario else ""
            liberacoes.append(
                {
                    "movimentacao_id": mi.movimentacao_id,
                    "data": mi.movimentacao.data_movimentacao,
                    "dia_tratamento": dia_trat,
                    "solicitante": solicitante,
                    "usuario": dispensador,
                    "dispensado_por": dispensador,
                    "quantidade": str(mi.quantidade),
                    "unidade": unidade_label,
                    "lote": mi.lote.numero_lote if mi.lote else None,
                    "codigo_pedido": pedido.codigo_pedido if pedido else None,
                }
            )

        data["liberacoes"] = liberacoes
        return Response(data)

    @action(detail=False, methods=["get"], url_path=r"tratamentos/(?P<tratamento_id>\d+)/carta")
    def carta_tratamento(self, request, tratamento_id=None):
        trat = (
            TratamentoAntimicrobiano.objects.select_related(
                "produto",
                "internacao__paciente",
                "internacao__leito",
                "internacao__setor",
                "prescricao_inicio__profissional__conselho",
            )
            .prefetch_related("prescricao_inicio__profissional__especialidades_vinculadas__especialidade")
            .filter(id=tratamento_id)
            .first()
        )
        if not trat:
            raise NotFound("Tratamento antimicrobiano não encontrado.")
        item_orig = (
            PrescricaoItem.objects.select_related("prescricao__profissional__conselho")
            .prefetch_related("prescricao__profissional__especialidades_vinculadas__especialidade")
            .filter(tratamento_id=trat.id)
            .order_by("id")
            .first()
        )
        presc = trat.prescricao_inicio or (item_orig.prescricao if item_orig else None)
        if not presc:
            raise NotFound("Carta original não encontrada.")
        prof = presc.profissional
        internacao = trat.internacao
        paciente = internacao.paciente
        carta_json = dict(item_orig.detalhes_json or {}) if item_orig else {}
        item_nome = (item_orig.item_nome if item_orig and item_orig.item_nome else None) or (
            trat.produto.nome if trat.produto else ""
        )

        return Response(
            {
                "prescricao": {
                    "id": presc.id,
                    "criado_em": presc.criado_em,
                    "profissional": {
                        "nome": prof.nome if prof else "",
                        "registro_conselho": prof.registro_conselho if prof else None,
                        "conselho": {"sigla": prof.conselho.sigla} if prof and prof.conselho else None,
                        "especialidades": [
                            {"nome": vinc.especialidade.nome}
                            for vinc in prof.especialidades_vinculadas.all()
                            if vinc.especialidade
                        ]
                        if prof
                        else [],
                    },
                    "itens": [
                        {
                            "item_nome": item_nome,
                            "produto_id": trat.produto_id,
                            "detalhes_json": carta_json,
                        }
                    ],
                },
                "internacao": {
                    "id": internacao.id,
                    "data_internacao": internacao.data_internacao,
                    "paciente": {
                        "id": paciente.id,
                        "nome": paciente.nome,
                        "data_nascimento": paciente.data_nascimento,
                        "numero_prontuario": paciente.numero_prontuario,
                    },
                    "leito": {"numero": internacao.leito.numero} if internacao.leito else None,
                    "setor": {"nome": internacao.setor.nome} if internacao.setor else None,
                },
            }
        )


# ==========================================
# Inter-Consultas
# ==========================================

class InterConsultaViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in ["list", "por_especialidade", "especialidades_ativas"]:
            return [require_permission("inter_consulta:listar")()]
        if self.action == "por_internacao":
            if self.request.method == "POST":
                return [require_permission("inter_consulta:criar")()]
            return [require_permission("inter_consulta:listar")()]
        if self.action == "retrieve":
            return [require_permission("inter_consulta:visualizar")()]
        if self.action == "create":
            return [require_permission("inter_consulta:criar")()]
        if self.action in ["responder", "parecer"]:
            return [require_permission("inter_consulta:parecer")()]
        if self.action == "cancelar":
            return [require_permission("inter_consulta:cancelar")()]
        if self.action == "atualizar_status":
            return [require_permission("inter_consulta:editar")()]
        return [require_permission("inter_consulta:listar")()]

    def _get_queryset(self):
        return (
            InterConsulta.objects.select_related(
                "especialidade_solicitada",
                "profissional_solicitante__conselho",
                "profissional_respondente__conselho",
                "internacao__paciente",
                "internacao__setor",
                "internacao__leito",
            )
            .prefetch_related("internacao__transferencias", "internacao__prescricoes")
            .order_by("-data_solicitacao", "-id")
        )

    def list(self, request):
        qs = self._get_queryset()
        internacao_id = request.query_params.get("internacao_id")
        especialidade_id = request.query_params.get("especialidade_id")
        status_param = request.query_params.get("status")
        prioridade = request.query_params.get("prioridade")
        if internacao_id:
            qs = qs.filter(internacao_id=internacao_id)
        if especialidade_id:
            qs = qs.filter(especialidade_solicitada_id=especialidade_id)
        if status_param:
            qs = qs.filter(status=status_param)
        if prioridade:
            qs = qs.filter(prioridade=prioridade)
        return _paginate_queryset(request, qs, InterConsultaResponseSerializer)

    def retrieve(self, request, pk=None):
        ic = self._get_queryset().filter(pk=pk).first()
        if not ic:
            raise NotFound("Inter-consulta não encontrada.")
        return Response(InterConsultaResponseSerializer(ic).data)

    def create(self, request):
        if not request.user.profissional_id:
            raise ValidationError({"detail": "Apenas usuários vinculados a um profissional podem solicitar inter-consulta."})
        dados = request.data
        internacao = Internacao.objects.filter(id=dados.get("internacao_id")).first()
        if not internacao:
            raise NotFound("Internação não encontrada.")
        if internacao.status != StatusInternacao.ATIVA:
            raise ValidationError({"detail": "Internação encerrada não permite solicitar inter-consulta."})
        esp = Especialidade.objects.filter(id=dados.get("especialidade_solicitada_id"), ativo=True).first()
        if not esp:
            raise NotFound("Especialidade solicitada não encontrada ou inativa.")
        motivo = (dados.get("motivo") or "").strip()
        if not motivo:
            raise ValidationError({"motivo": "Motivo é obrigatório."})

        ic = InterConsulta.objects.create(
            internacao=internacao,
            especialidade_solicitada=esp,
            profissional_solicitante_id=request.user.profissional_id,
            prioridade=dados.get("prioridade") or PrioridadeInterConsulta.ROTINA,
            motivo=motivo,
            hipotese_diagnostica=dados.get("hipotese_diagnostica"),
            status=StatusInterConsulta.PENDENTE,
        )
        ic = self._get_queryset().get(pk=ic.pk)
        return Response(InterConsultaResponseSerializer(ic).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["put", "post"], url_path="responder")
    def responder(self, request, pk=None):
        if not request.user.profissional_id:
            raise ValidationError({"detail": "Apenas usuários vinculados a um profissional podem responder inter-consulta."})
        ic = self._get_queryset().filter(pk=pk).first()
        if not ic:
            raise NotFound("Inter-consulta não encontrada.")
        if ic.status in (StatusInterConsulta.RESPONDIDA, StatusInterConsulta.CANCELADA):
            raise ValidationError({"detail": f"Inter-consulta já está {ic.status}."})
        parecer = (request.data.get("parecer") or "").strip()
        if not parecer:
            raise ValidationError({"parecer": "O parecer é obrigatório."})

        ic.parecer = parecer
        ic.conduta_sugerida = request.data.get("conduta_sugerida")
        ic.profissional_respondente_id = request.user.profissional_id
        ic.status = StatusInterConsulta.RESPONDIDA
        ic.data_resposta = timezone.now()
        ic.save()
        ic = self._get_queryset().get(pk=ic.pk)
        return Response(InterConsultaResponseSerializer(ic).data)

    @action(detail=True, methods=["put", "post"], url_path="parecer")
    def parecer(self, request, pk=None):
        return self.responder(request, pk=pk)

    @action(detail=True, methods=["patch", "put"], url_path="status")
    def atualizar_status(self, request, pk=None):
        ic = self._get_queryset().filter(pk=pk).first()
        if not ic:
            raise NotFound("Inter-consulta não encontrada.")
        novo_status = request.data.get("status")
        if novo_status == StatusInterConsulta.CANCELADA:
            return self.cancelar(request, pk=pk)
        if novo_status in StatusInterConsulta.values:
            ic.status = novo_status
            ic.save(update_fields=["status", "atualizado_em"])
        return Response(InterConsultaResponseSerializer(ic).data)

    @action(detail=False, methods=["get"], url_path="especialidades")
    def especialidades_ativas(self, request):
        esps = Especialidade.objects.filter(ativo=True).order_by("nome")
        return Response([{"id": e.id, "nome": e.nome} for e in esps])

    @action(detail=False, methods=["get", "post"], url_path=r"internacao/(?P<internacao_id>\d+)")
    def por_internacao(self, request, internacao_id=None):
        if request.method == "POST":
            mutable = dict(request.data) if isinstance(request.data, dict) else request.data.copy()
            mutable["internacao_id"] = int(internacao_id)
            request._full_data = mutable
            return self.create(request)
        qs = self._get_queryset().filter(internacao_id=internacao_id)
        status_param = request.query_params.get("status")
        esp_id = request.query_params.get("especialidade_id")
        if status_param:
            qs = qs.filter(status=status_param)
        if esp_id:
            qs = qs.filter(especialidade_solicitada_id=esp_id)
        return _paginate_queryset(request, qs, InterConsultaResponseSerializer)

    @action(detail=False, methods=["get"], url_path=r"especialidade/(?P<especialidade_id>\d+)")
    def por_especialidade(self, request, especialidade_id=None):
        qs = self._get_queryset().filter(especialidade_solicitada_id=especialidade_id)
        status_param = request.query_params.get("status")
        if status_param:
            qs = qs.filter(status=status_param)
        return _paginate_queryset(request, qs, InterConsultaResponseSerializer)

    @action(detail=True, methods=["put", "post"], url_path="cancelar")
    def cancelar(self, request, pk=None):
        ic = self._get_queryset().filter(pk=pk).first()
        if not ic:
            raise NotFound("Inter-consulta não encontrada.")
        if ic.status == StatusInterConsulta.RESPONDIDA:
            raise ValidationError({"detail": "Não é possível cancelar uma inter-consulta já respondida."})
        ic.status = StatusInterConsulta.CANCELADA
        ic.save(update_fields=["status", "atualizado_em"])
        return Response(InterConsultaResponseSerializer(ic).data)


# ==========================================
# Banco de Sangue
# ==========================================

class HemocomponenteViewSet(viewsets.ModelViewSet):
    queryset = Hemocomponente.objects.order_by("id")
    serializer_class = HemocomponenteSerializer
    ordering_fields = [
        "id",
        "codigo",
        "descricao",
        "tipo_hemocomponente",
        "unidade_validade",
        "valor_validade",
        "temperatura",
        "ativo",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_permission("banco_sangue:hemocomponente:ler")()]
        if self.action == "create":
            return [require_permission("banco_sangue:hemocomponente:criar")()]
        if self.action in ["update", "partial_update"]:
            return [require_permission("banco_sangue:hemocomponente:atualizar")()]
        if self.action == "destroy":
            return [require_permission("banco_sangue:hemocomponente:excluir")()]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        ativo = self.request.query_params.get("ativo")
        busca = self.request.query_params.get("busca")
        if ativo is not None and ativo != "":
            qs = qs.filter(ativo=ativo.lower() in ("true", "1"))
        if busca:
            qs = qs.filter(Q(codigo__icontains=busca) | Q(descricao__icontains=busca))
        return qs

    def perform_destroy(self, instance):
        instance.ativo = False
        instance.save(update_fields=["ativo"])


class BolsaSangueViewSet(viewsets.ModelViewSet):
    queryset = BolsaSangue.objects.select_related("hemocomponente").prefetch_related("movimentacoes__usuario").order_by("-id")
    serializer_class = BolsaSangueSerializer
    ordering_fields = [
        "id",
        "codigo_externo",
        "tipo_sanguineo",
        "hemocomponente__descricao",
        "volume_ml",
        "data_coleta",
        "data_validade",
        "status",
        "criado_em",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_permission("banco_sangue:bolsa:ler")()]
        if self.action == "create":
            return [require_permission("banco_sangue:bolsa:criar")()]
        if self.action == "descartar":
            return [require_permission("banco_sangue:bolsa:descartar")()]
        return [require_permission("banco_sangue:bolsa:movimentar")()]

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get("status")
        tipo_sanguineo = self.request.query_params.get("tipo_sanguineo")
        hemocomponente_id = self.request.query_params.get("hemocomponente_id")
        busca = self.request.query_params.get("busca")
        if status_param:
            qs = qs.filter(status=status_param)
        if tipo_sanguineo:
            qs = qs.filter(tipo_sanguineo=tipo_sanguineo)
        if hemocomponente_id:
            qs = qs.filter(hemocomponente_id=hemocomponente_id)
        if busca:
            qs = qs.filter(codigo_externo__icontains=busca)
        return qs

    def perform_create(self, serializer):
        with transaction.atomic():
            bolsa = serializer.save(status=StatusBolsa.DISPONIVEL)
            MovimentacaoBolsaSangue.objects.create(
                bolsa=bolsa,
                tipo_movimentacao=TipoMovimentacaoBolsa.ENTRADA,
                usuario=self.request.user,
                observacao="Entrada inicial no banco de sangue.",
            )

    @action(detail=True, methods=["post"], url_path="descartar")
    def descartar(self, request, pk=None):
        with transaction.atomic():
            bolsa = BolsaSangue.objects.select_for_update().filter(pk=pk).first()
            if not bolsa:
                raise NotFound("Bolsa de sangue não encontrada.")
            if bolsa.status == StatusBolsa.DESCARTADA:
                raise ValidationError({"detail": "A bolsa já foi descartada."})
            motivo = request.data.get("observacao") or request.data.get("motivo") or "Descarte de bolsa de sangue."
            bolsa.status = StatusBolsa.DESCARTADA
            bolsa.save(update_fields=["status", "atualizado_em"])
            MovimentacaoBolsaSangue.objects.create(
                bolsa=bolsa,
                tipo_movimentacao=TipoMovimentacaoBolsa.DESCARTE,
                usuario=request.user,
                observacao=motivo,
            )
            bolsa = self.get_queryset().get(pk=bolsa.pk)
            return Response(BolsaSangueSerializer(bolsa).data)

    @action(detail=True, methods=["post"], url_path="movimentar")
    def movimentar(self, request, pk=None):
        with transaction.atomic():
            bolsa = BolsaSangue.objects.select_for_update().filter(pk=pk).first()
            if not bolsa:
                raise NotFound("Bolsa de sangue não encontrada.")
            tipo_mov = request.data.get("tipo_movimentacao") or TipoMovimentacaoBolsa.DESCARTE
            obs = request.data.get("observacao") or ""
            status_map = {
                TipoMovimentacaoBolsa.RESERVA: StatusBolsa.RESERVADA,
                TipoMovimentacaoBolsa.LIBERACAO: StatusBolsa.LIBERADA,
                TipoMovimentacaoBolsa.DESCARTE: StatusBolsa.DESCARTADA,
                TipoMovimentacaoBolsa.DEVOLUCAO: StatusBolsa.DISPONIVEL,
            }
            if tipo_mov in status_map:
                bolsa.status = status_map[tipo_mov]
                bolsa.save(update_fields=["status", "atualizado_em"])
            MovimentacaoBolsaSangue.objects.create(
                bolsa=bolsa,
                tipo_movimentacao=tipo_mov,
                usuario=request.user,
                observacao=obs,
            )
            bolsa = self.get_queryset().get(pk=bolsa.pk)
            return Response(BolsaSangueSerializer(bolsa).data)


class PedidoBolsaSangueViewSet(viewsets.ViewSet):
    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [require_permission("banco_sangue:pedido:ler")()]
        if self.action == "create":
            return [require_permission("banco_sangue:pedido:criar")()]
        if self.action in ["atender", "atender_por_body"]:
            return [require_permission("banco_sangue:pedido:atender")()]
        if self.action == "cancelar":
            return [require_permission("banco_sangue:pedido:cancelar")()]
        return [require_permission("banco_sangue:pedido:atualizar")()]

    def _get_queryset(self):
        return (
            PedidoBolsaSangue.objects.select_related(
                "internacao__paciente",
                "internacao__setor",
                "internacao__leito",
                "usuario",
            )
            .prefetch_related("itens__hemocomponente")
            .order_by("-data_pedido", "-id")
        )

    def list(self, request):
        qs = self._get_queryset()
        internacao_id = request.query_params.get("internacao_id")
        status_param = request.query_params.get("status")
        if internacao_id:
            qs = qs.filter(internacao_id=internacao_id)
        if status_param:
            qs = qs.filter(status=status_param)
        return _paginate_queryset(request, qs, PedidoBolsaResponseSerializer)

    def retrieve(self, request, pk=None):
        pedido = self._get_queryset().filter(pk=pk).first()
        if not pedido:
            raise NotFound("Pedido de bolsa de sangue não encontrado.")
        return Response(PedidoBolsaResponseSerializer(pedido).data)

    def create(self, request):
        serializer = PedidoBolsaCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data
        with transaction.atomic():
            internacao = Internacao.objects.filter(id=dados["internacao_id"]).first()
            if not internacao:
                raise NotFound("Internação não encontrada.")
            codigo = f"SANG-{timezone.now().strftime('%Y%m%d')}-{random.randint(1000, 9999)}"
            pedido = PedidoBolsaSangue.objects.create(
                codigo_pedido=codigo,
                internacao=internacao,
                prescricao_id=dados.get("prescricao_id"),
                usuario=request.user,
                tipo_sanguineo_paciente=dados["tipo_sanguineo_paciente"],
                observacao=dados.get("observacao"),
                status=StatusPedidoBolsa.PENDENTE,
            )
            for item_data in dados["itens"]:
                PedidoBolsaSangueItem.objects.create(
                    pedido=pedido,
                    hemocomponente_id=item_data["hemocomponente_id"],
                    quantidade_solicitada=item_data["quantidade_solicitada"],
                    quantidade_atendida=0,
                    status=StatusPedidoBolsa.PENDENTE,
                )
            pedido = self._get_queryset().get(pk=pedido.pk)
            return Response(PedidoBolsaResponseSerializer(pedido).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["post"], url_path="atender")
    def atender_por_body(self, request):
        pedido_id = request.data.get("pedido_id")
        if not pedido_id:
            raise ValidationError({"pedido_id": "Informe pedido_id."})
        return self.atender(request, pk=pedido_id)

    @action(detail=True, methods=["patch"], url_path="status")
    def atualizar_status(self, request, pk=None):
        novo_status = request.query_params.get("status_in") or request.data.get("status")
        if novo_status == StatusPedidoBolsa.CANCELADO:
            return self.cancelar(request, pk=pk)
        pedido = self._get_queryset().filter(pk=pk).first()
        if not pedido:
            raise NotFound("Pedido de bolsa de sangue não encontrado.")
        if novo_status in StatusPedidoBolsa.values:
            pedido.status = novo_status
            pedido.save(update_fields=["status"])
        return Response(PedidoBolsaResponseSerializer(pedido).data)

    @action(detail=True, methods=["post"], url_path="atender")
    def atender(self, request, pk=None):
        serializer = AtendimentoPedidoBolsaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data

        with transaction.atomic():
            pedido = PedidoBolsaSangue.objects.select_for_update().filter(pk=pk).first()
            if not pedido:
                raise NotFound("Pedido de bolsa de sangue não encontrado.")
            if pedido.status in (StatusPedidoBolsa.ATENDIDO, StatusPedidoBolsa.CANCELADO):
                raise ValidationError({"detail": f"Pedido já está com status {pedido.status}."})

            itens_map = {item.id: item for item in pedido.itens.select_for_update().all()}
            for atend_item in dados["itens"]:
                item_obj = itens_map.get(atend_item["item_id"])
                if not item_obj:
                    raise NotFound(f"Item ID {atend_item['item_id']} não pertence ao pedido.")
                bolsa_ids = atend_item["bolsa_ids"]
                for bid in bolsa_ids:
                    bolsa = BolsaSangue.objects.select_for_update().filter(id=bid).first()
                    if not bolsa:
                        raise NotFound(f"Bolsa ID {bid} não encontrada.")
                    if bolsa.status != StatusBolsa.DISPONIVEL:
                        raise ValidationError({"detail": f"Bolsa '{bolsa.codigo_externo}' não está disponível."})
                    if bolsa.hemocomponente_id != item_obj.hemocomponente_id:
                        raise ValidationError({"detail": f"Bolsa '{bolsa.codigo_externo}' é de outro hemocomponente."})
                    bolsa.status = StatusBolsa.LIBERADA
                    bolsa.save(update_fields=["status", "atualizado_em"])
                    MovimentacaoBolsaSangue.objects.create(
                        bolsa=bolsa,
                        tipo_movimentacao=TipoMovimentacaoBolsa.LIBERACAO,
                        usuario=request.user,
                        observacao=dados.get("observacao") or f"Liberada para o pedido {pedido.codigo_pedido}",
                    )
                item_obj.quantidade_atendida += len(bolsa_ids)
                if item_obj.quantidade_atendida >= item_obj.quantidade_solicitada:
                    item_obj.status = StatusPedidoBolsa.ATENDIDO
                else:
                    item_obj.status = StatusPedidoBolsa.PARCIAL
                item_obj.save(update_fields=["quantidade_atendida", "status"])

            todos_itens = list(pedido.itens.all())
            if all(i.status == StatusPedidoBolsa.ATENDIDO for i in todos_itens):
                pedido.status = StatusPedidoBolsa.ATENDIDO
            elif any(i.quantidade_atendida > 0 for i in todos_itens):
                pedido.status = StatusPedidoBolsa.PARCIAL
            pedido.save(update_fields=["status"])

            pedido = self._get_queryset().get(pk=pedido.pk)
            return Response(PedidoBolsaResponseSerializer(pedido).data)

    @action(detail=True, methods=["post"], url_path="cancelar")
    def cancelar(self, request, pk=None):
        with transaction.atomic():
            pedido = PedidoBolsaSangue.objects.select_for_update().filter(pk=pk).first()
            if not pedido:
                raise NotFound("Pedido de bolsa de sangue não encontrado.")
            if pedido.status == StatusPedidoBolsa.ATENDIDO:
                raise ValidationError({"detail": "Não é possível cancelar um pedido já atendido."})
            pedido.status = StatusPedidoBolsa.CANCELADO
            pedido.save(update_fields=["status"])
            pedido.itens.update(status=StatusPedidoBolsa.CANCELADO)
            pedido = self._get_queryset().get(pk=pedido.pk)
            return Response(PedidoBolsaResponseSerializer(pedido).data)
