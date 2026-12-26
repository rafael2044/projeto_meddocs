from datetime import datetime, time
from zoneinfo import ZoneInfo

from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import HasMedDocsPermission, require_any_permission, require_permission
from apps.core.models import ENTIDADES_AUDITAVEIS, Configuracao, LogAuditoria
from apps.core.pagination import MedDocsPagination
from apps.core.serializers import (
    CabecalhoDocumentoUpdateSerializer,
    ConfiguracaoClinicaSerializer,
    ConfiguracaoImpressaoSerializer,
    ConfiguracaoNotificacaoUpdateSerializer,
    ConfiguracaoSerializer,
    ConfiguracaoUpdateSerializer,
    LogAuditoriaSerializer,
    RegrasFuncionamentoSerializer,
    TestarEmailSerializer,
    TestarWhatsAppSerializer,
)
from apps.core.services import (
    CabecalhoDocumentoService,
    CHAVES_SECRETAS,
    ConfiguracaoClinicaService,
    ConfiguracaoNotificacaoService,
    EmailService,
    RegrasFuncionamentoService,
    WhatsAppService,
)
from apps.core.utils import apply_ordering

BR_TZ = ZoneInfo("America/Sao_Paulo")


class AuditoriaLogsView(APIView):
    permission_classes = [require_permission("auditoria:ler")]

    def get(self, request):
        entidade = request.query_params.get("entidade")
        entidade_id = request.query_params.get("entidade_id")
        acao = request.query_params.get("acao")
        usuario_id = request.query_params.get("usuario_id")
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")

        if entidade and entidade not in ENTIDADES_AUDITAVEIS:
            raise ValidationError(
                {
                    "detail": (
                        f"Entidade '{entidade}' não é auditável. "
                        f"Use uma das: {', '.join(sorted(ENTIDADES_AUDITAVEIS))}"
                    )
                }
            )

        qs = LogAuditoria.objects.select_related("usuario").all()
        if entidade:
            qs = qs.filter(entidade=entidade)
        if entidade_id:
            qs = qs.filter(entidade_id=int(entidade_id))
        if acao:
            qs = qs.filter(acao=acao)
        if usuario_id:
            qs = qs.filter(usuario_id=int(usuario_id))
        if data_inicio:
            dt_ini = datetime.combine(datetime.fromisoformat(data_inicio).date(), time.min).replace(tzinfo=BR_TZ)
            qs = qs.filter(criado_em__gte=dt_ini)
        if data_fim:
            dt_fim = datetime.combine(datetime.fromisoformat(data_fim).date(), time.max).replace(tzinfo=BR_TZ)
            qs = qs.filter(criado_em__lte=dt_fim)

        qs = apply_ordering(
            qs,
            request,
            {
                "id": "id",
                "criado_em": "criado_em",
                "acao": "acao",
                "tabela": "entidade",
                "entidade": "entidade",
                "usuario__nome": "usuario__nome",
            },
        )

        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = LogAuditoriaSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class AuditoriaHistoricoEntidadeView(APIView):
    permission_classes = [require_permission("auditoria:ler")]

    def get(self, request, entidade: str, entidade_id: int):
        if entidade not in ENTIDADES_AUDITAVEIS:
            raise ValidationError(
                {
                    "detail": (
                        f"Entidade '{entidade}' não é auditável. "
                        f"Use uma das: {', '.join(sorted(ENTIDADES_AUDITAVEIS))}"
                    )
                }
            )
        logs = (
            LogAuditoria.objects.select_related("usuario")
            .filter(entidade=entidade, entidade_id=entidade_id)
            .order_by("-criado_em", "-id")
        )
        return Response(LogAuditoriaSerializer(logs, many=True).data)


class RegrasFuncionamentoView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [require_permission("configuracao:ler")()]
        return [require_permission("configuracao:atualizar")()]

    def get(self, request):
        return Response(RegrasFuncionamentoService.obter())

    def put(self, request):
        serializer = RegrasFuncionamentoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(RegrasFuncionamentoService.atualizar(serializer.validated_data))


class ConfiguracaoClinicaDadosView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [require_permission("configuracao:ler")()]
        return [require_permission("configuracao:atualizar")()]

    def get(self, request):
        return Response(ConfiguracaoClinicaService.obter())

    def put(self, request):
        serializer = ConfiguracaoClinicaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        raw_keys = set(request.data.keys()) if isinstance(request.data, dict) else set()
        return Response(ConfiguracaoClinicaService.atualizar(serializer.validated_data, raw_keys))


class ConfiguracaoNotificacaoView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [require_permission("configuracao:ler")()]
        return [require_permission("configuracao:notificacoes")()]

    def get(self, request, canal: str):
        return Response(ConfiguracaoNotificacaoService.obter(canal))

    def put(self, request, canal: str):
        serializer = ConfiguracaoNotificacaoUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(
            ConfiguracaoNotificacaoService.salvar(
                canal=canal,
                valores_input=serializer.validated_data.get("valores", {}),
                credencial=serializer.validated_data.get("credencial"),
            )
        )


class TestarEmailView(APIView):
    permission_classes = [require_permission("configuracao:testar")]

    def post(self, request):
        serializer = TestarEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sucesso, erro = EmailService.testar_email(serializer.validated_data["email_destino"])
        if sucesso:
            return Response({"mensagem": "Email de teste enviado com sucesso!", "sucesso": True})
        return Response({"mensagem": f"Falha ao enviar email: {erro}", "sucesso": False})


class TestarWhatsAppView(APIView):
    permission_classes = [require_permission("configuracao:testar")]

    def post(self, request):
        serializer = TestarWhatsAppSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sucesso, erro = WhatsAppService.testar_whatsapp(serializer.validated_data["phone"])
        if sucesso:
            return Response({"mensagem": "WhatsApp de teste enviado com sucesso!", "sucesso": True})
        return Response({"mensagem": f"Falha ao enviar WhatsApp: {erro}", "sucesso": False})


class CabecalhoDocumentoView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [HasMedDocsPermission()]
        return [require_permission("configuracao:atualizar")()]

    def get(self, request):
        return Response(CabecalhoDocumentoService.obter())

    def put(self, request):
        serializer = CabecalhoDocumentoUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(CabecalhoDocumentoService.atualizar(serializer.validated_data))


class ConfiguracaoImpressaoView(APIView):
    CHAVE = "prescricao_orientacao_impressao"

    def get_permissions(self):
        if self.request.method == "GET":
            return [require_any_permission("configuracao:ler", "prescricao:ler", "prescricao:criar")()]
        return [require_permission("configuracao:atualizar")()]

    def get(self, request):
        orientacao = Configuracao.objects.filter(chave=self.CHAVE).values_list("valor", flat=True).first()
        return Response({"prescricao_orientacao": "landscape" if orientacao == "landscape" else "portrait"})

    def put(self, request):
        serializer = ConfiguracaoImpressaoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        Configuracao.objects.update_or_create(
            chave=self.CHAVE,
            defaults={
                "valor": serializer.validated_data["prescricao_orientacao"],
                "descricao": "Orientação da impressão da prescrição (portrait/landscape)",
            },
        )
        return Response(serializer.validated_data)


class ConfiguracaoListView(APIView):
    permission_classes = [require_permission("configuracao:ler")]

    def get(self, request):
        qs = Configuracao.objects.exclude(chave__in=CHAVES_SECRETAS.values())
        return Response(ConfiguracaoSerializer(qs, many=True).data)


class ConfiguracaoDetailView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [require_permission("configuracao:ler")()]
        return [require_permission("configuracao:atualizar")()]

    def get(self, request, chave: str):
        if chave in CHAVES_SECRETAS.values():
            return Response({"detail": "Configuração não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        config = get_object_or_404(Configuracao, chave=chave)
        return Response(ConfiguracaoSerializer(config).data)

    def patch(self, request, chave: str):
        if chave in CHAVES_SECRETAS.values():
            return Response({"detail": "Configuração não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        config = get_object_or_404(Configuracao, chave=chave)
        serializer = ConfiguracaoUpdateSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ConfiguracaoSerializer(config).data)
