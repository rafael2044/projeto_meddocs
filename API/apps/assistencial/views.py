from datetime import datetime
from django.db import transaction
from django.db.models import Case, IntegerField, Prefetch, Q, When
from django.db.models.deletion import ProtectedError
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.assistencial.prontuario_filtros import FiltrosProntuarioSerializer, filtrar_ordenar_prontuario, opcoes_filtros_prontuario
from apps.accounts.models import Especialidade, Profissional
from apps.accounts.permissions import HasMedDocsPermission, require_any_permission, require_permission
from apps.assistencial.models import (
    CID,
    Agendamento,
    Atendimento,
    AtendimentoExame,
    AtendimentoProcedimento,
    AtendimentoProduto,
    CategoriaAlergia,
    ClassificacaoRisco,
    Exame,
    FichaExame,
    FilaSenha,
    GravidadeAlergia,
    Guiche,
    LaudoExame,
    ModalidadeAtendimento,
    ModeloLaudo,
    Paciente,
    PacienteAlergia,
    PacienteHistoricoSaude,
    PacienteMedicamentoUso,
    Pacote,
    PacotePaciente,
    Procedimento,
    SalaAtendimento,
    StatusAgendamento,
    StatusAtendimento,
    StatusFichaExame,
    StatusSenha,
    TipoExame,
    TipoHistoricoSaude,
    TipoSenha,
    TipoSenhaPrioridade,
)
from apps.assistencial.serializers import (
    AgendamentoSerializer,
    AgendamentoUpdateSerializer,
    BuscaAgendamentosSenhaSerializer,
    ConfirmarAgendamentoSenhaSerializer,
    AtendimentoCreateSerializer,
    AtendimentoResponseSerializer,
    AtendimentoUpdateSerializer,
    CIDSerializer,
    ExameSerializer,
    FichaExameCreateSerializer,
    FichaExameResponseSerializer,
    FichaExameUpdateSerializer,
    FilaSenhaChamarSerializer,
    FilaSenhaCreateSerializer,
    FilaSenhaResponseSerializer,
    GuicheSerializer,
    LaudoExameSerializer,
    ModeloLaudoSerializer,
    PacienteAlergiaSerializer,
    PacienteHistoricoSaudeSerializer,
    PacienteListagemSerializer,
    PacienteMedicamentoUsoSerializer,
    PacienteSerializer,
    PacoteAtivoPacienteSerializer,
    PacotePacienteSerializer,
    PacotePacienteUpdateSerializer,
    PacoteSerializer,
    ProcedimentoSerializer,
    SalaAtendimentoSerializer,
    TipoExameSerializer,
    gerar_num_ficha_unico,
)
from apps.assistencial.services import NotificacaoAgendamentoService
from apps.core.pagination import MedDocsPagination
from apps.core.services import checkin_obrigatorio, get_config_valor


class ConflictError(APIException):
    status_code = 409
    default_detail = "Conflito de estado na operação."
    default_code = "conflict"


def validar_agendamento_para_abertura(agendamento):
    if agendamento.status not in {StatusAgendamento.AGENDADO, StatusAgendamento.EM_ANDAMENTO}:
        raise ConflictError("Este agendamento já foi encerrado ou cancelado.")
    if checkin_obrigatorio() and agendamento.status != StatusAgendamento.EM_ANDAMENTO:
        raise ConflictError("É necessário registrar o check-in do agendamento antes de abrir a ficha.")


def validar_senha_para_ficha(senha, tipo_esperado=None):
    if senha.status != StatusSenha.CHAMADA:
        raise ValidationError({"detail": "A senha precisa estar chamada para abrir ou vincular uma ficha."})
    if tipo_esperado and senha.tipo != tipo_esperado:
        raise ValidationError({"detail": "O tipo da senha não corresponde ao tipo da ficha ou do agendamento."})
    if senha.atendimento_id or senha.ficha_exame_id or Atendimento.objects.filter(senha=senha).exists() or FichaExame.objects.filter(senha=senha).exists():
        raise ConflictError("Esta senha já está vinculada a uma ficha.")


class CIDViewSet(viewsets.ModelViewSet):
    queryset = CID.objects.all().order_by("id")
    serializer_class = CIDSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "codigo", "descricao", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "cid:ler",
            "retrieve": "cid:ler",
            "create": "cid:criar",
            "partial_update": "cid:atualizar",
            "destroy": "cid:excluir",
        }
        return [require_permission(action_map.get(self.action, "cid:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        descricao = self.request.query_params.get("descricao")
        if descricao:
            qs = qs.filter(Q(descricao__icontains=descricao) | Q(codigo__icontains=descricao))
        return qs

    def perform_destroy(self, instance: CID):
        if instance.atendimentos.exists():
            raise ValidationError({"detail": "Não é possível excluir CID vinculado a atendimentos."})
        instance.delete()


class TipoExameViewSet(viewsets.ModelViewSet):
    queryset = TipoExame.objects.all().order_by("id")
    serializer_class = TipoExameSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "tipo_exame:ler",
            "retrieve": "tipo_exame:ler",
            "create": "tipo_exame:criar",
            "partial_update": "tipo_exame:atualizar",
            "destroy": "tipo_exame:deletar",
        }
        return [require_permission(action_map.get(self.action, "tipo_exame:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: TipoExame):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError({"detail": "Não é possível excluir tipo de exame com registros vinculados."}) from exc


class ExameViewSet(viewsets.ModelViewSet):
    queryset = Exame.objects.all().order_by("id")
    serializer_class = ExameSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "tipo_exame__nome", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "exame:ler",
            "retrieve": "exame:ler",
            "create": "exame:criar",
            "partial_update": "exame:atualizar",
            "destroy": "exame:excluir",
        }
        return [require_permission(action_map.get(self.action, "exame:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        tipo_exame_id = self.request.query_params.get("tipo_exame_id")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        if tipo_exame_id:
            qs = qs.filter(tipo_exame_id=int(tipo_exame_id))
        return qs

    def perform_destroy(self, instance: Exame):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError({"detail": "Não é possível excluir exame com registros vinculados."}) from exc


class ModeloLaudoViewSet(viewsets.ModelViewSet):
    queryset = ModeloLaudo.objects.all().order_by("id")
    serializer_class = ModeloLaudoSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "tipo_exame__nome", "ativo", "criado_em"]

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [require_any_permission("modelo_laudo:ler", "ficha_exame:ler", "laudo:criar")()]
        action_map = {
            "create": "modelo_laudo:criar",
            "partial_update": "modelo_laudo:atualizar",
            "destroy": "modelo_laudo:excluir",
        }
        return [require_permission(action_map.get(self.action, "modelo_laudo:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        tipo_exame_id = self.request.query_params.get("tipo_exame_id")
        ativo = self.request.query_params.get("ativo")
        if tipo_exame_id:
            qs = qs.filter(tipo_exame_id=int(tipo_exame_id))
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs


class ProcedimentoViewSet(viewsets.ModelViewSet):
    queryset = Procedimento.objects.all().order_by("id")
    serializer_class = ProcedimentoSerializer
    http_method_names = ["get", "post", "patch", "put", "delete", "head", "options"]
    ordering_fields = ["id", "codigo", "nome", "valor", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "procedimento:ler",
            "retrieve": "procedimento:ler",
            "create": "procedimento:criar",
            "update": "procedimento:atualizar",
            "partial_update": "procedimento:atualizar",
            "destroy": "procedimento:excluir",
        }
        return [require_permission(action_map.get(self.action, "procedimento:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        descricao = self.request.query_params.get("descricao")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if descricao:
            qs = qs.filter(descricao__icontains=descricao)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: Procedimento):
        if instance.atendimentos_vinculados.exists():
            raise ValidationError({"detail": "Não é possível excluir procedimento vinculado a atendimentos."})
        instance.delete()


class PacoteViewSet(viewsets.ModelViewSet):
    queryset = Pacote.objects.select_related("especialidade").all().order_by("id")
    serializer_class = PacoteSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "especialidade__nome", "quant_sessoes", "valor_sessao", "valor_base", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "pacote:ler",
            "retrieve": "pacote:ler",
            "create": "pacote:criar",
            "partial_update": "pacote:atualizar",
            "destroy": "pacote:excluir",
        }
        return [require_permission(action_map.get(self.action, "pacote:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        especialidade_id = self.request.query_params.get("especialidade_id")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if especialidade_id:
            qs = qs.filter(especialidade_id=int(especialidade_id))
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: Pacote):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError({"detail": "Não é possível excluir pacote vinculado a pacientes."}) from exc


class PacienteViewSet(viewsets.ModelViewSet):
    queryset = Paciente.objects.all().order_by("id")
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "numero_prontuario", "nome", "cpf", "data_nascimento", "telefone", "email", "criado_em"]

    def get_serializer_class(self):
        if self.action == "list":
            return PacienteListagemSerializer
        return PacienteSerializer

    def get_permissions(self):
        if self.action in [
            "historico_saude",
            "historico_saude_versoes",
            "historico_saude_checklist",
            "historico_saude_alergias",
            "historico_saude_alergia_remover",
            "historico_saude_medicamentos",
            "historico_saude_medicamento_remover",
        ]:
            return [
                require_any_permission(
                    "atendimento:triagem:pagina",
                    "atendimento:ler",
                    "atendimento:atualizar",
                    "paciente:ler",
                    "paciente:atualizar",
                    "internacao:ler",
                    "evolucao:criar",
                    "prescricao:criar",
                )()
            ]
        action_map = {
            "list": "paciente:ler",
            "retrieve": "paciente:ler",
            "por_cpf": "paciente:ler",
            "pacotes_ativos": "paciente:ler",
            "create": "paciente:criar",
            "partial_update": "paciente:atualizar",
            "destroy": "paciente:excluir",
        }
        return [require_permission(action_map.get(self.action, "paciente:ler"))()]

    def get_queryset(self):
        from apps.internacao.models import Internacao, StatusInternacao

        qs = super().get_queryset().prefetch_related(
            Prefetch(
                "internacoes",
                queryset=Internacao.objects.select_related("setor", "leito")
                .filter(status=StatusInternacao.ATIVA)
                .order_by("-data_internacao", "-id"),
                to_attr="_internacoes_ativas",
            )
        )
        nome = self.request.query_params.get("nome")
        cpf = self.request.query_params.get("cpf")
        numero_prontuario = self.request.query_params.get("numero_prontuario")
        cartao_sus = self.request.query_params.get("cartao_sus")
        data_nascimento = self.request.query_params.get("data_nascimento")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if cpf:
            digits = "".join(filter(str.isdigit, cpf))
            qs = qs.filter(cpf__icontains=digits or cpf)
        if numero_prontuario:
            qs = qs.filter(numero_prontuario__icontains=numero_prontuario.strip())
        if cartao_sus:
            qs = qs.filter(cartao_sus__icontains=cartao_sus)
        if data_nascimento:
            qs = qs.filter(data_nascimento=data_nascimento)
        return qs

    @action(detail=False, methods=["get"], url_path=r"cpf/(?P<cpf>[^/]+)")
    def por_cpf(self, request, cpf=None):
        digits = "".join(filter(str.isdigit, str(cpf or "")))
        paciente = get_object_or_404(Paciente, cpf=digits)
        return Response(PacienteSerializer(paciente).data)

    @staticmethod
    def _resumo_historico_saude(paciente: Paciente) -> dict:
        alergias = (
            PacienteAlergia.objects.select_related("principio_ativo", "criado_por")
            .filter(paciente_id=paciente.id, ativo=True)
            .order_by("-criado_em", "-id")
        )
        medicamentos = (
            PacienteMedicamentoUso.objects.select_related("criado_por")
            .filter(paciente_id=paciente.id, ativo=True)
            .order_by("-criado_em", "-id")
        )
        ultimo_por_tipo = {}
        for tipo in TipoHistoricoSaude.values:
            reg = (
                PacienteHistoricoSaude.objects.select_related("criado_por")
                .filter(paciente_id=paciente.id, tipo=tipo)
                .order_by("-criado_em", "-id")
                .first()
            )
            ultimo_por_tipo[tipo] = PacienteHistoricoSaudeSerializer(reg).data if reg else None

        return {
            "paciente_id": paciente.id,
            "nega_alergias": bool(paciente.nega_alergias),
            "alergias": PacienteAlergiaSerializer(alergias, many=True).data,
            "medicamentos_uso": PacienteMedicamentoUsoSerializer(medicamentos, many=True).data,
            "condicoes_pre_existentes": ultimo_por_tipo[TipoHistoricoSaude.CONDICAO_PRE_EXISTENTE],
            "antecedentes_familiares": ultimo_por_tipo[TipoHistoricoSaude.ANTECEDENTE_FAMILIAR],
            "vulnerabilidades": ultimo_por_tipo[TipoHistoricoSaude.VULNERABILIDADE],
            "vacinas": ultimo_por_tipo[TipoHistoricoSaude.VACINA],
        }

    @action(detail=True, methods=["get"], url_path="historico-saude")
    def historico_saude(self, request, pk=None):
        paciente = get_object_or_404(Paciente, pk=pk)
        return Response(self._resumo_historico_saude(paciente))

    @action(detail=True, methods=["get"], url_path="historico-saude/versoes")
    def historico_saude_versoes(self, request, pk=None):
        paciente = get_object_or_404(Paciente, pk=pk)
        tipo = (request.query_params.get("tipo") or "").strip().upper()
        if tipo == "ALERGIA":
            qs = PacienteAlergia.objects.select_related("principio_ativo", "criado_por").filter(paciente_id=paciente.id)
            return Response(PacienteAlergiaSerializer(qs, many=True).data)
        if tipo == "MEDICAMENTO_USO":
            qs = PacienteMedicamentoUso.objects.select_related("criado_por").filter(paciente_id=paciente.id)
            return Response(PacienteMedicamentoUsoSerializer(qs, many=True).data)
        if tipo not in TipoHistoricoSaude.values:
            raise ValidationError({"tipo": "Tipo de histórico de saúde inválido."})
        qs = PacienteHistoricoSaude.objects.select_related("criado_por").filter(paciente_id=paciente.id, tipo=tipo)
        return Response(PacienteHistoricoSaudeSerializer(qs, many=True).data)

    @action(detail=True, methods=["post"], url_path="historico-saude/checklist")
    def historico_saude_checklist(self, request, pk=None):
        paciente = get_object_or_404(Paciente, pk=pk)
        tipo = (request.data.get("tipo") or "").strip().upper()
        if tipo not in TipoHistoricoSaude.values:
            raise ValidationError({"tipo": "Tipo de histórico inválido."})
        itens = request.data.get("itens") or []
        if not isinstance(itens, list):
            raise ValidationError({"itens": "Deve ser uma lista."})
        itens_limpos = [str(i).strip() for i in itens if str(i).strip()]
        outros = (request.data.get("outros") or "").strip() or None
        PacienteHistoricoSaude.objects.create(
            paciente=paciente,
            tipo=tipo,
            itens=itens_limpos,
            outros=outros,
            criado_por=request.user,
        )
        return Response(self._resumo_historico_saude(paciente), status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="historico-saude/alergias")
    @transaction.atomic
    def historico_saude_alergias(self, request, pk=None):
        paciente = get_object_or_404(Paciente, pk=pk)
        nega_alergias = request.data.get("nega_alergias")
        itens = request.data.get("itens") or []

        if nega_alergias is True:
            paciente.nega_alergias = True
            paciente.save(update_fields=["nega_alergias", "atualizado_em"])
            PacienteAlergia.objects.filter(paciente_id=paciente.id, ativo=True).update(ativo=False)
            return Response(self._resumo_historico_saude(paciente), status=status.HTTP_200_OK)

        if not isinstance(itens, list) or not itens:
            if nega_alergias is False:
                paciente.nega_alergias = False
                paciente.save(update_fields=["nega_alergias", "atualizado_em"])
                return Response(self._resumo_historico_saude(paciente), status=status.HTTP_200_OK)
            raise ValidationError({"itens": "Informe ao menos uma alergia ou marque que o paciente nega alergias."})

        paciente.nega_alergias = False
        paciente.save(update_fields=["nega_alergias", "atualizado_em"])

        for item in itens:
            categoria = str(item.get("categoria") or CategoriaAlergia.MEDICAMENTO).strip().upper()
            if categoria not in CategoriaAlergia.values:
                categoria = CategoriaAlergia.MEDICAMENTO
            gravidade = str(item.get("gravidade") or GravidadeAlergia.LEVE).strip().upper()
            if gravidade not in GravidadeAlergia.values:
                gravidade = GravidadeAlergia.LEVE
            principio_ativo_id = item.get("principio_ativo_id") or None
            descricao = str(item.get("descricao") or "").strip()
            if not descricao and principio_ativo_id:
                from apps.estoque.models import PrincipioAtivo

                pa = PrincipioAtivo.objects.filter(id=int(principio_ativo_id)).first()
                descricao = pa.nome if pa else ""
            if not descricao:
                raise ValidationError({"descricao": "Informe o princípio ativo ou descrição da alergia."})
            PacienteAlergia.objects.create(
                paciente=paciente,
                categoria=categoria,
                principio_ativo_id=int(principio_ativo_id) if principio_ativo_id else None,
                descricao=descricao,
                gravidade=gravidade,
                reacao=(item.get("reacao") or "").strip() or None,
                observacoes=(item.get("observacoes") or "").strip() or None,
                ativo=True,
                criado_por=request.user,
            )

        return Response(self._resumo_historico_saude(paciente), status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path=r"historico-saude/alergias/(?P<item_id>\d+)")
    def historico_saude_alergia_remover(self, request, pk=None, item_id=None):
        paciente = get_object_or_404(Paciente, pk=pk)
        alergia = get_object_or_404(PacienteAlergia, pk=item_id, paciente_id=paciente.id)
        alergia.ativo = False
        alergia.save(update_fields=["ativo", "atualizado_em"])
        return Response(self._resumo_historico_saude(paciente))

    @action(detail=True, methods=["post"], url_path="historico-saude/medicamentos-uso")
    @transaction.atomic
    def historico_saude_medicamentos(self, request, pk=None):
        paciente = get_object_or_404(Paciente, pk=pk)
        itens = request.data.get("itens") or []
        if not isinstance(itens, list) or not itens:
            raise ValidationError({"itens": "Informe ao menos um medicamento em uso."})

        for item in itens:
            nome = str(item.get("nome") or "").strip()
            if not nome:
                raise ValidationError({"nome": "Informe o nome do medicamento."})
            PacienteMedicamentoUso.objects.create(
                paciente=paciente,
                nome=nome,
                dose=str(item.get("dose") or "").strip() or None,
                unidade=str(item.get("unidade") or "").strip() or None,
                via=str(item.get("via") or "").strip() or None,
                intervalo=str(item.get("intervalo") or "").strip() or None,
                ativo=True,
                criado_por=request.user,
            )

        return Response(self._resumo_historico_saude(paciente), status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path=r"historico-saude/medicamentos-uso/(?P<item_id>\d+)")
    def historico_saude_medicamento_remover(self, request, pk=None, item_id=None):
        paciente = get_object_or_404(Paciente, pk=pk)
        med = get_object_or_404(PacienteMedicamentoUso, pk=item_id, paciente_id=paciente.id)
        med.ativo = False
        med.save(update_fields=["ativo", "atualizado_em"])
        return Response(self._resumo_historico_saude(paciente))

    @action(detail=True, methods=["get"], url_path="pacotes-ativos")
    def pacotes_ativos(self, request, pk=None):
        paciente = self.get_object()
        pacotes = PacotePaciente.objects.select_related("pacote").filter(
            paciente=paciente, ativo=True, sessoes_restantes__gt=0
        )
        return Response(PacoteAtivoPacienteSerializer(pacotes, many=True).data)

    def perform_destroy(self, instance: Paciente):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {"detail": "Não é possível excluir paciente com registros clínicos ou pacotes vinculados."}
            ) from exc


class ProntuarioBuscarPacientesView(APIView):
    permission_classes = [require_permission("paciente:ler")]

    def get(self, request):
        busca = (request.query_params.get("busca") or "").strip()
        if not busca:
            raise ValidationError({"busca": "Informe um termo de busca."})

        q = Q(nome__icontains=busca) | Q(numero_prontuario__icontains=busca)
        cpf_digits = busca.replace(".", "").replace("-", "")
        if len(cpf_digits) == 11 and cpf_digits.isdigit():
            q |= Q(cpf=cpf_digits)

        qs = Paciente.objects.filter(q).order_by("nome", "id")
        paginator = MedDocsPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        dados = [
            {
                "id": p.id,
                "nome": p.nome,
                "numero_prontuario": p.numero_prontuario,
                "data_nascimento": p.data_nascimento,
            }
            for p in page
        ]
        return paginator.get_paginated_response(dados)


ABAS_PRONTUARIO = {
    "atendimentos": ("Atendimentos", "atendimento:ler"),
    "exames": ("Exames e Laudos", "ficha_exame:ler"),
    "agendamentos": ("Agendamentos", "agendamento:ler"),
    "internacoes": ("Internações", "internacao:ler"),
    "prescricoes": ("Prescrições", "prescricao:ler"),
    "evolucoes": ("Evoluções", "evolucao:ler"),
    "interconsultas": ("Interconsultas", "inter_consulta:listar"),
    "sinais_vitais": ("Sinais Vitais", "sinal_vital:ler"),
    "hemoterapia": ("Hemoterapia", "banco_sangue:pedido:ler"),
    "pacotes": ("Pacotes", "pacote_paciente:ler"),
}


TIPOS_PRONTUARIO_INTERNACAO = {"prescricoes", "evolucoes", "interconsultas", "sinais_vitais", "hemoterapia"}


def _internacao_prontuario(request, paciente_id):
    valor = request.query_params.get("internacao_id")
    if valor is None:
        return None
    from apps.internacao.models import Internacao
    if not valor.isdecimal() or int(valor) <= 0:
        raise ValidationError({"internacao_id": "Informe uma internação válida."})
    return get_object_or_404(Internacao, pk=int(valor), paciente_id=paciente_id).pk


def _contar_registros_prontuario(paciente_id: int, tipo: str, internacao_id=None) -> int:
    if tipo in TIPOS_PRONTUARIO_INTERNACAO and internacao_id is None:
        return 0
    if tipo == "atendimentos":
        return Atendimento.objects.filter(paciente_id=paciente_id).count()
    if tipo == "exames":
        return FichaExame.objects.filter(paciente_id=paciente_id).count()
    if tipo == "agendamentos":
        return Agendamento.objects.filter(paciente_id=paciente_id).count()
    if tipo == "pacotes":
        return PacotePaciente.objects.filter(paciente_id=paciente_id).count()

    from apps.internacao.models import (
        Evolucao,
        InterConsulta,
        Internacao,
        PedidoBolsaSangue,
        Prescricao,
        SinalVital,
    )

    if tipo == "internacoes":
        return Internacao.objects.filter(paciente_id=paciente_id).count()
    if tipo == "prescricoes":
        return Prescricao.objects.filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id).count()
    if tipo == "evolucoes":
        return Evolucao.objects.filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id).count()
    if tipo == "interconsultas":
        return InterConsulta.objects.filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id).count()
    if tipo == "sinais_vitais":
        return SinalVital.objects.filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id).count()
    if tipo == "hemoterapia":
        return PedidoBolsaSangue.objects.filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id).count()
    return 0


class ProntuarioResumoView(APIView):
    permission_classes = [require_permission("paciente:ler")]

    def get(self, request, paciente_id: int):
        paciente = get_object_or_404(Paciente, pk=paciente_id)
        user = request.user
        internacao_id = _internacao_prontuario(request, paciente.id)
        abas = [
            {
                "id": tipo,
                "titulo": titulo,
                "total": _contar_registros_prontuario(paciente.id, tipo, internacao_id),
            }
            for tipo, (titulo, perm) in ABAS_PRONTUARIO.items()
            if user.has_meddocs_permission(perm)
        ]
        return Response(
            {
                "paciente": PacienteSerializer(paciente).data,
                "abas": abas,
                "filtros": opcoes_filtros_prontuario(user),
            }
        )


class ProntuarioRegistrosView(APIView):
    permission_classes = [require_permission("paciente:ler")]

    def get(self, request, paciente_id: int, tipo: str):
        aba = ABAS_PRONTUARIO.get(tipo)
        if aba is None:
            return Response({"detail": "Tipo de registro não encontrado."}, status=status.HTTP_404_NOT_FOUND)
        if not request.user.has_meddocs_permission(aba[1]):
            raise PermissionDenied(f"Permissão insuficiente. Requer: {aba[1]}")

        get_object_or_404(Paciente, pk=paciente_id)
        filtros_serializer = FiltrosProntuarioSerializer(data=request.query_params)
        filtros_serializer.is_valid(raise_exception=True)
        filtros = filtros_serializer.validated_data
        paginator = MedDocsPagination()
        internacao_id = _internacao_prontuario(request, paciente_id)
        if tipo in TIPOS_PRONTUARIO_INTERNACAO and internacao_id is None:
            paginator.paginate_queryset([], request, view=self)
            return paginator.get_paginated_response([])

        if tipo == "atendimentos":
            qs = (
                Atendimento.objects.select_related("profissional", "especialidade", "cid")
                .prefetch_related("procedimentos_vinculados__procedimento")
                .filter(paciente_id=paciente_id)
                .order_by("-criado_em", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": a.id,
                    "data": a.criado_em,
                    "ficha": a.num_ficha,
                    "status": a.status,
                    "profissional": a.profissional.nome if a.profissional else None,
                    "especialidade": a.especialidade.nome if a.especialidade else None,
                    "modalidade": a.modalidade,
                    "desfecho": a.desfecho,
                    "cid": f"{a.cid.codigo} - {a.cid.descricao}" if a.cid else None,
                    "procedimentos": [
                        ap.procedimento.nome
                        for ap in a.procedimentos_vinculados.all()
                        if ap.procedimento_id
                    ],
                    "descricao": a.queixa_principal or a.anamnese,
                    "data_internacao": None,
                    "setor": None,
                    "leito": None,
                }
                for a in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "exames":
            qs = (
                FichaExame.objects.select_related("profissional", "especialidade", "tipo_exame", "exame")
                .prefetch_related("laudos")
                .filter(paciente_id=paciente_id)
                .order_by("-criado_em", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = []
            for f in page:
                laudos_list = list(f.laudos.all())
                laudo_atual = laudos_list[0] if laudos_list else None
                dados.append(
                    {
                        "id": f.id,
                        "data": f.data_abertura or f.criado_em,
                        "ficha": f.num_ficha,
                        "status": f.status,
                        "profissional": f.profissional.nome if f.profissional else None,
                        "especialidade": f.especialidade.nome if f.especialidade else None,
                        "exame": f.exame.nome if f.exame else None,
                        "tipo_exame": f.tipo_exame.nome if f.tipo_exame else None,
                        "modalidade": f.modalidade,
                        "laudo_id": laudo_atual.id if laudo_atual else None,
                        "tem_laudo": laudo_atual is not None,
                        "descricao": f.indicacao_clinica or f.observacoes,
                        "data_internacao": None,
                        "setor": None,
                        "leito": None,
                    }
                )
            return paginator.get_paginated_response(dados)

        if tipo == "agendamentos":
            qs = (
                Agendamento.objects.select_related("profissional", "especialidade", "exame", "tipo_exame")
                .filter(paciente_id=paciente_id)
                .order_by("-data_hora", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": ag.id,
                    "data": ag.data_hora,
                    "ficha": None,
                    "status": ag.status,
                    "tipo": ag.tipo,
                    "profissional": ag.profissional.nome if ag.profissional else None,
                    "especialidade": ag.especialidade.nome if ag.especialidade else None,
                    "exame": ag.exame.nome if ag.exame else (ag.tipo_exame.nome if ag.tipo_exame else None),
                    "descricao": ag.observacoes,
                    "data_internacao": None,
                    "setor": None,
                    "leito": None,
                }
                for ag in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "internacoes":
            from apps.internacao.models import Internacao

            qs = (
                Internacao.objects.select_related("profissional", "medico", "setor", "leito")
                .filter(paciente_id=paciente_id)
                .order_by("-data_internacao", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": i.id,
                    "data": i.data_internacao,
                    "ficha": str(i.num_ficha),
                    "status": i.status,
                    "profissional": (i.medico.nome if i.medico else (i.profissional.nome if i.profissional else None)),
                    "descricao": i.motivo_internacao,
                    "data_internacao": i.data_internacao,
                    "data_alta": i.data_alta,
                    "condicao_alta": i.condicao_alta,
                    "setor": i.setor.nome if i.setor else None,
                    "leito": i.leito.numero if i.leito else None,
                }
                for i in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "prescricoes":
            from apps.internacao.models import Prescricao

            qs = (
                Prescricao.objects.select_related("profissional", "internacao__setor", "internacao__leito")
                .filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id)
                .order_by("-criado_em", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": p.id,
                    "data": p.criado_em,
                    "ficha": str(p.internacao.num_ficha) if p.internacao else None,
                    "status": p.status,
                    "tipo": p.tipo,
                    "profissional": p.profissional.nome if p.profissional else None,
                    "descricao": p.orientacoes_gerais,
                    "especialidades": [e.nome for e in p.profissional.especialidades_m2m.all()] if p.profissional else [],
                    "data_internacao": p.internacao.data_internacao if p.internacao else None,
                    "setor": p.internacao.setor.nome if p.internacao and p.internacao.setor else None,
                    "leito": p.internacao.leito.numero if p.internacao and p.internacao.leito else None,
                }
                for p in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "evolucoes":
            from apps.internacao.models import Evolucao

            qs = (
                Evolucao.objects.select_related("profissional", "internacao__setor", "internacao__leito")
                .filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id)
                .order_by("-data_evolucao", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": e.id,
                    "data": e.data_evolucao,
                    "ficha": str(e.internacao.num_ficha) if e.internacao else None,
                    "status": e.tipo,
                    "tipo": e.tipo,
                    "profissional": e.profissional.nome if e.profissional else None,
                    "descricao": e.descricao_livre or e.avaliacao or e.subjetivo,
                    "subjetivo": e.subjetivo,
                    "objetivo": e.objetivo,
                    "avaliacao": e.avaliacao,
                    "plano": e.plano,
                    "descricao_livre": e.descricao_livre,
                    "data_internacao": e.internacao.data_internacao if e.internacao else None,
                    "setor": e.internacao.setor.nome if e.internacao and e.internacao.setor else None,
                    "leito": e.internacao.leito.numero if e.internacao and e.internacao.leito else None,
                }
                for e in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "interconsultas":
            from apps.internacao.models import InterConsulta

            qs = (
                InterConsulta.objects.select_related(
                    "internacao__setor",
                    "internacao__leito",
                    "especialidade_solicitada",
                    "profissional_solicitante",
                    "profissional_respondente",
                )
                .filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id)
                .order_by("-data_solicitacao", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": ic.id,
                    "data": ic.data_solicitacao,
                    "ficha": str(ic.internacao.num_ficha) if ic.internacao else None,
                    "status": ic.status,
                    "prioridade": ic.prioridade,
                    "especialidade": ic.especialidade_solicitada.nome if ic.especialidade_solicitada else None,
                    "profissional": ic.profissional_solicitante.nome if ic.profissional_solicitante else None,
                    "profissional_respondente": (
                        ic.profissional_respondente.nome if ic.profissional_respondente else None
                    ),
                    "descricao": ic.motivo,
                    "parecer": ic.parecer,
                    "data_internacao": ic.internacao.data_internacao if ic.internacao else None,
                    "setor": ic.internacao.setor.nome if ic.internacao and ic.internacao.setor else None,
                    "leito": ic.internacao.leito.numero if ic.internacao and ic.internacao.leito else None,
                }
                for ic in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "sinais_vitais":
            from apps.internacao.models import SinalVital

            qs = (
                SinalVital.objects.select_related("profissional", "internacao__setor", "internacao__leito")
                .filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id)
                .order_by("-data_registro", "-hora_registro", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": sv.id,
                    "data": datetime.combine(sv.data_registro, sv.hora_registro).isoformat(),
                    "ficha": str(sv.internacao.num_ficha) if sv.internacao else None,
                    "status": None,
                    "profissional": sv.profissional.nome if sv.profissional else None,
                    "temperatura": float(sv.temperatura),
                    "frequencia_cardiaca": sv.frequencia_cardiaca,
                    "pas": sv.pas,
                    "pad": sv.pad,
                    "pam": float(sv.pam),
                    "frequencia_respiratoria": sv.frequencia_respiratoria,
                    "saturacao_o2": sv.saturacao_o2,
                    "glicemia": sv.glicemia,
                    "escala_dor": sv.escala_dor,
                    "descricao": sv.observacoes,
                    "data_internacao": sv.internacao.data_internacao if sv.internacao else None,
                    "setor": sv.internacao.setor.nome if sv.internacao and sv.internacao.setor else None,
                    "leito": sv.internacao.leito.numero if sv.internacao and sv.internacao.leito else None,
                }
                for sv in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "hemoterapia":
            from apps.internacao.models import PedidoBolsaSangue

            qs = (
                PedidoBolsaSangue.objects.select_related(
                    "usuario",
                    "internacao__setor",
                    "internacao__leito",
                )
                .prefetch_related("itens__hemocomponente")
                .filter(internacao__paciente_id=paciente_id, internacao_id=internacao_id)
                .order_by("-data_pedido", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": pb.id,
                    "data": pb.data_pedido,
                    "ficha": pb.codigo_pedido,
                    "status": pb.status,
                    "profissional": pb.usuario.nome if pb.usuario else None,
                    "tipo_sanguineo": pb.tipo_sanguineo_paciente,
                    "itens": [
                        f"{item.hemocomponente.nome} ({item.quantidade_atendida}/{item.quantidade_solicitada})"
                        for item in pb.itens.all()
                        if item.hemocomponente_id
                    ],
                    "descricao": pb.observacao,
                    "data_internacao": pb.internacao.data_internacao if pb.internacao else None,
                    "setor": pb.internacao.setor.nome if pb.internacao and pb.internacao.setor else None,
                    "leito": pb.internacao.leito.numero if pb.internacao and pb.internacao.leito else None,
                }
                for pb in page
            ]
            return paginator.get_paginated_response(dados)

        if tipo == "pacotes":
            qs = (
                PacotePaciente.objects.select_related("pacote__especialidade")
                .filter(paciente_id=paciente_id)
                .order_by("-criado_em", "-id")
            )
            page = paginator.paginate_queryset(filtrar_ordenar_prontuario(qs, tipo, filtros), request, view=self)
            dados = [
                {
                    "id": pp.id,
                    "data": pp.criado_em,
                    "ficha": None,
                    "status": "ATIVO" if pp.ativo else "INATIVO",
                    "profissional": None,
                    "pacote": pp.pacote.nome if pp.pacote else None,
                    "especialidade": (
                        pp.pacote.especialidade.nome if pp.pacote and pp.pacote.especialidade else None
                    ),
                    "sessoes_totais": pp.sessoes_totais,
                    "sessoes_restantes": pp.sessoes_restantes,
                    "valor_final": float(pp.valor_final),
                    "ativo": pp.ativo,
                    "descricao": None,
                    "data_internacao": None,
                    "setor": None,
                    "leito": None,
                }
                for pp in page
            ]
            return paginator.get_paginated_response(dados)

        page = paginator.paginate_queryset([], request, view=self)
        return paginator.get_paginated_response([])


class PacotePacienteViewSet(viewsets.ModelViewSet):
    queryset = (
        PacotePaciente.objects.select_related("pacote__especialidade", "paciente")
        .prefetch_related("atendimentos")
        .all()
        .order_by("criado_em", "-ativo")
    )
    http_method_names = ["get", "post", "patch", "head", "options"]
    ordering_fields = ["id", "pacote__nome", "paciente__nome", "valor_final", "sessoes_restantes", "ativo", "criado_em"]

    def get_serializer_class(self):
        if self.action == "partial_update":
            return PacotePacienteUpdateSerializer
        return PacotePacienteSerializer

    def get_permissions(self):
        action_map = {
            "list": "pacote_paciente:ler",
            "retrieve": "pacote_paciente:ler",
            "create": "pacote_paciente:criar",
            "partial_update": "pacote_paciente:atualizar",
            "desativar": "pacote_paciente:desativar",
        }
        return [require_permission(action_map.get(self.action, "pacote_paciente:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        cpf = self.request.query_params.get("cpf")
        if cpf:
            digits = "".join(filter(str.isdigit, cpf))
            qs = qs.filter(paciente__cpf=digits or cpf)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        return Response(PacotePacienteSerializer(instance).data, status=status.HTTP_200_OK)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        return Response(PacotePacienteSerializer(instance).data)

    @action(detail=False, methods=["patch"], url_path=r"desativar/(?P<pacote_paciente_id>\d+)")
    def desativar(self, request, pacote_paciente_id=None):
        pp = get_object_or_404(PacotePaciente, pk=pacote_paciente_id)
        if not pp.ativo:
            raise ValidationError({"detail": "Pacote paciente já desativado."})
        pp.ativo = False
        pp.save()
        return Response(PacotePacienteSerializer(pp).data)


class GuicheViewSet(viewsets.ModelViewSet):
    queryset = Guiche.objects.all().order_by("id")
    serializer_class = GuicheSerializer
    pagination_class = None
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "guiche:ler",
            "retrieve": "guiche:ler",
            "create": "guiche:criar",
            "partial_update": "guiche:atualizar",
            "destroy": "guiche:excluir",
        }
        return [require_permission(action_map.get(self.action, "guiche:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        ativo = self.request.query_params.get("ativo")
        if ativo and ativo.lower() in {"true", "1"}:
            qs = qs.filter(ativo=True)
        return qs


class SalaAtendimentoViewSet(viewsets.ModelViewSet):
    queryset = SalaAtendimento.objects.all().order_by("nome")
    serializer_class = SalaAtendimentoSerializer
    pagination_class = None
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "tipo", "ativo", "criado_em"]

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [HasMedDocsPermission()]
        action_map = {
            "create": "sala_atendimento:criar",
            "update": "sala_atendimento:atualizar",
            "partial_update": "sala_atendimento:atualizar",
            "destroy": "sala_atendimento:excluir",
        }
        return [require_permission(action_map.get(self.action, "sala_atendimento:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        ativo = self.request.query_params.get("ativo")
        if ativo and ativo.lower() in {"true", "1"}:
            qs = qs.filter(ativo=True)
        tipo = self.request.query_params.get("tipo")
        if tipo:
            qs = qs.filter(tipo=tipo.upper())
        return qs


class FilaSenhaViewSet(viewsets.ViewSet):
    def get_permissions(self):
        action_map = {
            "list": "fila:ler",
            "retrieve": "fila:ler",
            "create": "fila:criar",
            "chamar": "fila:chamar",
            "cancelar": "fila:cancelar",
            "resetar": "fila:resetar",
        }
        return [require_permission(action_map.get(self.action, "fila:ler"))()]

    def _gerar_codigo(self, tipo_senha: str) -> str:
        prefixo = "A" if tipo_senha == TipoSenhaPrioridade.NORMAL else "P"
        hoje = timezone.localdate()
        ultima = (
            FilaSenha.objects.filter(tipo_senha=tipo_senha, criado_em__date=hoje)
            .order_by("-id")
            .first()
        )
        if ultima and "-" in ultima.codigo:
            try:
                novo_num = int(ultima.codigo.split("-")[1]) + 1
            except (ValueError, IndexError):
                novo_num = 1
        else:
            novo_num = 1
        return f"{prefixo}-{str(novo_num).zfill(3)}"

    @transaction.atomic
    def create(self, request):
        serializer = FilaSenhaCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tipo = serializer.validated_data["tipo"]
        tipo_senha = serializer.validated_data["tipo_senha"]
        codigo = self._gerar_codigo(tipo_senha)
        senha = FilaSenha.objects.create(codigo=codigo, tipo=tipo, tipo_senha=tipo_senha)
        return Response(FilaSenhaResponseSerializer(senha).data, status=status.HTTP_201_CREATED)

    def list(self, request):
        hoje = timezone.localdate()
        status_filtro = request.query_params.get("status")
        tipo = request.query_params.get("tipo")
        qs = FilaSenha.objects.select_related("guiche").filter(criado_em__date=hoje)
        if status_filtro == "TODAS_HOJE":
            qs = qs.order_by("-criado_em", "-id")
        else:
            qs = qs.filter(status__in=[StatusSenha.AGUARDANDO, StatusSenha.CHAMADA])
            if tipo:
                qs = qs.filter(tipo=tipo)
            qs = qs.order_by("criado_em", "id")
        return Response(FilaSenhaResponseSerializer(qs, many=True).data)

    def retrieve(self, request, pk=None):
        senha = get_object_or_404(FilaSenha.objects.select_related("guiche"), pk=pk)
        return Response(FilaSenhaResponseSerializer(senha).data)

    @action(detail=True, methods=["patch"], url_path="chamar")
    @transaction.atomic
    def chamar(self, request, pk=None):
        senha = get_object_or_404(FilaSenha.objects.select_for_update(), pk=pk)
        if senha.status not in {StatusSenha.AGUARDANDO, StatusSenha.CHAMADA}:
            raise ValidationError({"detail": f"Senha não pode ser chamada. Status atual: {senha.status}"})

        serializer = FilaSenhaChamarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        guiche = get_object_or_404(Guiche, pk=serializer.validated_data["guiche_id"])
        if not guiche.ativo:
            raise ValidationError({"detail": "Guichê inativo."})

        senha.status = StatusSenha.CHAMADA
        senha.guiche = guiche
        senha.local = guiche.nome
        senha.chamada_por = request.user
        senha.chamada_em = timezone.now()
        senha.save()
        return Response(FilaSenhaResponseSerializer(senha).data)

    @action(detail=True, methods=["patch"], url_path="cancelar")
    @transaction.atomic
    def cancelar(self, request, pk=None):
        senha = get_object_or_404(FilaSenha.objects.select_for_update(), pk=pk)
        if senha.status in {StatusSenha.ATENDIDA, StatusSenha.CANCELADA}:
            raise ValidationError({"detail": f"Senha não pode ser cancelada. Status atual: {senha.status}"})
        senha.status = StatusSenha.CANCELADA
        senha.save()
        return Response(FilaSenhaResponseSerializer(senha).data)

    @action(detail=False, methods=["post"], url_path="resetar")
    @transaction.atomic
    def resetar(self, request):
        hoje = timezone.localdate()
        qs = FilaSenha.objects.filter(
            criado_em__date=hoje,
            status__in=[StatusSenha.AGUARDANDO, StatusSenha.CHAMADA],
        )
        canceladas = qs.update(status=StatusSenha.CANCELADA)
        return Response({"mensagem": f"{canceladas} senhas canceladas.", "canceladas": canceladas})


class AgendamentoViewSet(viewsets.ModelViewSet):
    queryset = (
        Agendamento.objects.select_related(
            "paciente",
            "profissional__conselho",
            "especialidade",
            "tipo_exame",
            "exame",
        )
        .prefetch_related("profissional__especialidades_vinculadas__especialidade")
        .all()
        .order_by("-data_hora", "-id")
    )
    http_method_names = ["get", "post", "patch", "head", "options"]
    ordering_fields = [
        "id",
        "data_hora",
        "status",
        "tipo",
        "paciente__nome",
        "profissional__nome",
        "especialidade__nome",
        "criado_em",
    ]

    def get_serializer_class(self):
        if self.action == "partial_update":
            return AgendamentoUpdateSerializer
        return AgendamentoSerializer

    @action(detail=False, methods=["get"], url_path="para-abertura-ficha")
    def para_abertura_ficha(self, request):
        exige_checkin = checkin_obrigatorio()
        estados = [StatusAgendamento.EM_ANDAMENTO] if exige_checkin else [StatusAgendamento.AGENDADO, StatusAgendamento.EM_ANDAMENTO]
        qs = self.filter_queryset(self.get_queryset()).filter(status__in=estados, atendimento__isnull=True, ficha_exame__isnull=True)
        pagina = self.paginate_queryset(qs)
        resposta = self.get_paginated_response(AgendamentoSerializer(pagina, many=True).data)
        resposta.data["checkin_obrigatorio"] = exige_checkin
        return resposta

    @action(detail=False, methods=["get"], url_path="para-senha")
    def para_senha(self, request):
        filtros = BuscaAgendamentosSenhaSerializer(data=request.query_params)
        filtros.is_valid(raise_exception=True)
        dados = filtros.validated_data
        senha = get_object_or_404(FilaSenha, pk=dados["senha_id"])
        validar_senha_para_ficha(senha)
        tipo = "EXAME" if senha.tipo == TipoSenha.EXAME else "CONSULTA"
        qs = self.queryset.filter(tipo=tipo, status__in=[StatusAgendamento.AGENDADO, StatusAgendamento.EM_ANDAMENTO], data_hora__date=dados["data"], atendimento__isnull=True, ficha_exame__isnull=True).order_by("data_hora", "id")
        busca = dados.get("busca", "")
        if busca:
            if dados["tipo_busca"] == "cpf":
                cpf = "".join(filter(str.isdigit, busca))
                if not cpf:
                    raise ValidationError({"busca": "Informe os dígitos do CPF."})
                qs = qs.filter(Q(paciente__cpf__icontains=cpf) | Q(paciente__isnull=True, cpf_paciente__icontains=cpf))
            elif dados["tipo_busca"] == "prontuario":
                qs = qs.filter(paciente__numero_prontuario__icontains=busca)
            else:
                qs = qs.filter(Q(paciente__nome__icontains=busca) | Q(paciente__isnull=True, nome_paciente__icontains=busca))
        pagina = self.paginate_queryset(qs)
        resposta = self.get_paginated_response(AgendamentoSerializer(pagina, many=True).data)
        resposta.data["checkin_obrigatorio"] = checkin_obrigatorio()
        return resposta

    @action(detail=True, methods=["post"], url_path="confirmar-para-senha")
    @transaction.atomic
    def confirmar_para_senha(self, request, pk=None):
        entrada = ConfirmarAgendamentoSenhaSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)
        agendamento = self._agendamento_para_vinculo()
        senha = get_object_or_404(FilaSenha.objects.select_for_update(), pk=entrada.validated_data["senha_id"])
        tipo_senha = TipoSenha.EXAME if agendamento.tipo == "EXAME" else TipoSenha.ATENDIMENTO
        validar_senha_para_ficha(senha, tipo_senha)
        if agendamento.status == StatusAgendamento.AGENDADO:
            if entrada.validated_data["registrar_chegada"]:
                if not request.user.has_meddocs_permission("agendamento:atualizar_status"):
                    raise PermissionDenied("É necessária a permissão de registrar chegada do agendamento.")
                agendamento.status = StatusAgendamento.EM_ANDAMENTO
                agendamento.save(update_fields=["status", "atualizado_em"])
            elif checkin_obrigatorio():
                raise ConflictError("Registre a chegada para vincular este agendamento à abertura da ficha.")
        return Response(AgendamentoSerializer(agendamento).data)

    def get_permissions(self):
        if self.action == "cadastrar_paciente":
            return [require_permission("agendamento:atualizar")(), require_permission("paciente:criar")()]
        if self.action == "vincular_paciente":
            return [require_permission("agendamento:atualizar")(), require_permission("paciente:ler")()]
        action_map = {
            "list": "agendamento:ler",
            "para_abertura_ficha": "agendamento:ler",
            "para_senha": "agendamento:ler",
            "confirmar_para_senha": "agendamento:ler",
            "retrieve": "agendamento:ler",
            "create": "agendamento:criar",
            "partial_update": "agendamento:atualizar",
            "atualizar_status": "agendamento:atualizar_status",
            "cancelar": "agendamento:cancelar",
        }
        return [require_permission(action_map.get(self.action, "agendamento:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        data = self.request.query_params.get("data")
        status_param = self.request.query_params.get("status")
        especialidade_id = self.request.query_params.get("especialidade_id")
        paciente_cpf = self.request.query_params.get("paciente_cpf")
        profissional_id = self.request.query_params.get("profissional_id")

        if data:
            qs = qs.filter(data_hora__date=data)
        if status_param:
            qs = qs.filter(status__in=[s.strip() for s in status_param.split(",") if s.strip()])
        if especialidade_id:
            qs = qs.filter(especialidade_id=int(especialidade_id))
        if paciente_cpf:
            digits = "".join(filter(str.isdigit, paciente_cpf))
            qs = qs.filter(Q(paciente__cpf=digits or paciente_cpf) | Q(paciente__isnull=True, cpf_paciente=digits or paciente_cpf))
        if profissional_id:
            qs = qs.filter(profissional_id=int(profissional_id))
        if self.request.method == "PATCH":
            qs = qs.select_for_update(of=("self",))
        return qs

    def perform_create(self, serializer):
        agendamento = serializer.save()
        NotificacaoAgendamentoService.enviar_confirmacao(agendamento)

    def _agendamento_para_vinculo(self):
        agendamento = get_object_or_404(self.get_queryset().select_for_update(of=("self",)), pk=self.kwargs["pk"])
        self.check_object_permissions(self.request, agendamento)
        if agendamento.status not in {StatusAgendamento.AGENDADO, StatusAgendamento.EM_ANDAMENTO}:
            raise ConflictError("Não é possível vincular paciente a um agendamento encerrado ou cancelado.")
        if Atendimento.objects.filter(agendamento=agendamento).exists() or FichaExame.objects.filter(agendamento=agendamento).exists():
            raise ConflictError("Este agendamento já possui uma ficha aberta.")
        return agendamento

    @action(detail=True, methods=["post"], url_path="vincular-paciente")
    @transaction.atomic
    def vincular_paciente(self, request, pk=None):
        agendamento = self._agendamento_para_vinculo()
        campo = serializers.IntegerField(min_value=1)
        paciente_id = campo.run_validation(request.data.get("paciente_id"))
        paciente = get_object_or_404(Paciente, pk=paciente_id)
        if agendamento.paciente_id and agendamento.paciente_id != paciente.id:
            raise ConflictError("Este agendamento já está vinculado a outro paciente. Atualize a página.")
        agendamento.paciente = paciente
        agendamento.save(update_fields=["paciente", "atualizado_em"])
        return Response(AgendamentoSerializer(agendamento).data)

    @action(detail=True, methods=["post"], url_path="cadastrar-paciente")
    @transaction.atomic
    def cadastrar_paciente(self, request, pk=None):
        agendamento = self._agendamento_para_vinculo()
        if agendamento.paciente_id:
            raise ConflictError("Este agendamento já possui paciente vinculado. Atualize a página.")
        cadastro = PacienteSerializer(data=request.data)
        cadastro.is_valid(raise_exception=True)
        agendamento.paciente = cadastro.save()
        agendamento.save(update_fields=["paciente", "atualizado_em"])
        return Response(AgendamentoSerializer(agendamento).data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        return Response(AgendamentoSerializer(instance).data)

    @action(detail=True, methods=["patch"], url_path="status")
    @transaction.atomic
    def atualizar_status(self, request, pk=None):
        agendamento = self.get_object()
        novo_status = request.query_params.get("status") or request.data.get("status")
        if novo_status not in StatusAgendamento.values:
            raise ValidationError({"status": "Status de agendamento inválido."})
        agendamento.status = novo_status
        agendamento.save()
        return Response(AgendamentoSerializer(agendamento).data)

    @action(detail=True, methods=["patch"], url_path="cancelar")
    @transaction.atomic
    def cancelar(self, request, pk=None):
        agendamento = self.get_object()
        if agendamento.status == StatusAgendamento.CANCELADO:
            raise ValidationError({"detail": "Este agendamento já se encontra cancelado."})
        agendamento.status = StatusAgendamento.CANCELADO
        agendamento.save()
        NotificacaoAgendamentoService.enviar_cancelamento(agendamento)
        return Response(AgendamentoSerializer(agendamento).data)


class AtendimentoViewSet(viewsets.ModelViewSet):
    queryset = (
        Atendimento.objects.select_related(
            "paciente",
            "profissional__conselho",
            "especialidade",
            "agendamento",
            "cid",
            "senha__guiche",
        )
        .prefetch_related(
            "profissional__especialidades_vinculadas__especialidade",
            "exames_vinculados__exame",
            "procedimentos_vinculados__procedimento",
            "produtos_vinculados",
        )
        .all()
        .order_by("-criado_em", "-id")
    )
    serializer_class = AtendimentoResponseSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]
    ordering_fields = [
        "id",
        "num_ficha",
        "data_inicio",
        "status",
        "modalidade",
        "paciente__nome",
        "profissional__nome",
        "especialidade__nome",
        "criado_em",
    ]

    def get_permissions(self):
        if self.action == "partial_update":
            return [require_any_permission("atendimento:atualizar", "atendimento:triagem:pagina")()]
        action_map = {
            "list": "atendimento:ler",
            "retrieve": "atendimento:ler",
            "por_agendamento": "atendimento:ler",
            "create": "atendimento:criar",
            "cancelar": "atendimento:criar",
            "atualizar_status": "atendimento:atualizar_status",
        }
        return [require_permission(action_map.get(self.action, "atendimento:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        criado_em = (self.request.query_params.get("criado_em") or "").strip()
        paciente_id = self.request.query_params.get("paciente_id")
        paciente_cpf = self.request.query_params.get("paciente_cpf")
        profissional_id = self.request.query_params.get("profissional_id")
        status_param = self.request.query_params.get("status")
        num_ficha = self.request.query_params.get("num_ficha")

        if criado_em:
            from django.utils.dateparse import parse_date

            data_filtro = parse_date(criado_em[:10])
            if data_filtro:
                qs = qs.filter(criado_em__date=data_filtro)
        if paciente_id:
            qs = qs.filter(paciente_id=int(paciente_id))
        if paciente_cpf:
            digits = "".join(filter(str.isdigit, paciente_cpf))
            qs = qs.filter(paciente__cpf=digits or paciente_cpf)
        if profissional_id:
            qs = qs.filter(profissional_id=int(profissional_id))
        if status_param:
            statuses = [s.strip() for s in status_param.split(",") if s.strip()]
            qs = qs.filter(status__in=statuses)
            if StatusAtendimento.AGUARDANDO_ATENDIMENTO in statuses:
                qs = qs.annotate(
                    risco_ordem=Case(
                        When(classificacao_risco=ClassificacaoRisco.EMERGENCIA, then=1),
                        When(classificacao_risco=ClassificacaoRisco.MUITO_URGENTE, then=2),
                        When(classificacao_risco=ClassificacaoRisco.URGENTE, then=3),
                        When(classificacao_risco=ClassificacaoRisco.POUCO_URGENTE, then=4),
                        When(classificacao_risco=ClassificacaoRisco.NAO_URGENTE, then=5),
                        When(classificacao_risco=ClassificacaoRisco.FLUXO_BRANCO, then=6),
                        default=7,
                        output_field=IntegerField(),
                    )
                ).order_by("risco_ordem", "criado_em", "id")
        if num_ficha:
            qs = qs.filter(num_ficha=int(num_ficha))
        if self.request.method == "PATCH":
            qs = qs.select_for_update(of=("self",))
        return qs

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = AtendimentoCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        paciente = get_object_or_404(Paciente, pk=data["paciente_id"])
        from apps.internacao.models import Internacao, StatusInternacao

        internacao_ativa = (
            Internacao.objects.select_related("setor", "leito")
            .filter(paciente_id=paciente.id, status=StatusInternacao.ATIVA)
            .first()
        )
        if internacao_ativa:
            partes_local = [
                internacao_ativa.setor.nome if internacao_ativa.setor_id else None,
                f"Leito {internacao_ativa.leito.numero}" if internacao_ativa.leito_id else None,
            ]
            local_txt = " • ".join(p for p in partes_local if p)
            detalhe_local = f" ({local_txt})" if local_txt else ""
            raise ConflictError(
                f"Este paciente encontra-se internado{detalhe_local} e não pode receber atendimento ambulatorial. "
                "O acompanhamento médico deve ser realizado diretamente pelo módulo de Internações e Evoluções."
            )

        profissional = get_object_or_404(Profissional, pk=data["profissional_id"])
        agendamento = None

        if data.get("agendamento_id"):
            agendamento = get_object_or_404(Agendamento.objects.select_for_update(), pk=data["agendamento_id"])
            validar_agendamento_para_abertura(agendamento)
            if agendamento.tipo != "CONSULTA":
                raise ValidationError({"detail": "O agendamento selecionado não é de consulta."})
            if agendamento.paciente_id != paciente.id or agendamento.profissional_id != profissional.id:
                raise ValidationError(
                    {"detail": "Os dados de paciente ou profissional não correspondem ao agendamento original."}
                )
            if Atendimento.objects.filter(agendamento=agendamento).exists():
                raise ValidationError({"detail": "Já existe um atendimento registrado para este agendamento."})
            especialidade = agendamento.especialidade
            agendamento.status = StatusAgendamento.REALIZADO
            agendamento.save()
        else:
            if not data.get("especialidade_id"):
                raise ValidationError({"detail": "Especialidade é obrigatória para atendimentos sem agendamento."})
            especialidade = get_object_or_404(Especialidade, pk=data["especialidade_id"])

        modalidade = data.get("modalidade", ModalidadeAtendimento.PARTICULAR)
        pacote_paciente = None
        if data.get("pacote_paciente_id"):
            modalidade = ModalidadeAtendimento.PACOTE
            pacote_paciente = get_object_or_404(
                PacotePaciente.objects.select_for_update(),
                pk=data["pacote_paciente_id"],
            )
            if not pacote_paciente.ativo:
                raise ValidationError({"detail": "Pacote do paciente inativo."})
            if pacote_paciente.sessoes_restantes <= 0:
                raise ValidationError({"detail": "Pacote do paciente sem sessões restantes."})
            pacote_paciente.sessoes_restantes -= 1
            if pacote_paciente.sessoes_restantes == 0:
                pacote_paciente.ativo = False
            pacote_paciente.save()

        senha = None
        if data.get("senha_id"):
            senha = get_object_or_404(FilaSenha.objects.select_for_update(), pk=data["senha_id"])
            validar_senha_para_ficha(senha, TipoSenha.ATENDIMENTO)

        triagem_obrigatoria = get_config_valor("triagem_obrigatoria", "true").lower() != "false"
        status_inicial = (
            StatusAtendimento.AGUARDANDO_TRIAGEM
            if triagem_obrigatoria
            else StatusAtendimento.AGUARDANDO_ATENDIMENTO
        )

        atendimento = Atendimento.objects.create(
            num_ficha=gerar_num_ficha_unico(Atendimento),
            procedencia=data["procedencia"],
            agendamento=agendamento,
            paciente=paciente,
            profissional=profissional,
            especialidade=especialidade,
            modalidade=modalidade,
            valor=data.get("valor"),
            pacote_paciente=pacote_paciente,
            senha=senha,
            status=status_inicial,
        )

        if senha:
            senha.atendimento = atendimento
            senha.status = StatusSenha.ATENDIDA
            senha.save()

        return Response(AtendimentoResponseSerializer(atendimento).data, status=status.HTTP_201_CREATED)

    def _aplicar_update(self, atendimento: Atendimento, data: dict):
        if atendimento.status == StatusAtendimento.CANCELADA:
            raise ConflictError("Não é possível alterar uma ficha cancelada.")
        if data.get("status") == StatusAtendimento.CANCELADA:
            raise ValidationError({"detail": "Utilize a ação Cancelar Ficha para cancelar o atendimento."})
        status_encerrados = {
            StatusAtendimento.ATENDIMENTO_FINALIZADO,
            StatusAtendimento.FATURAMENTO_PENDENTE,
            StatusAtendimento.FATURAMENTO_FINALIZADO,
        }
        novo_status = data.get("status")
        if novo_status is not None and atendimento.status in status_encerrados:
            raise ConflictError("O status de uma ficha encerrada só pode ser alterado pelo faturamento.")

        if data.get("pacote_paciente_id"):
            pp = get_object_or_404(PacotePaciente.objects.select_for_update(), pk=data["pacote_paciente_id"])
            if not pp.ativo:
                raise ValidationError({"detail": "Pacote do paciente inativo."})
            if pp.sessoes_restantes <= 0:
                raise ValidationError({"detail": "Pacote do paciente sem sessões restantes."})
            pp.sessoes_restantes -= 1
            if pp.sessoes_restantes == 0:
                pp.ativo = False
            pp.save()
            atendimento.pacote_paciente = pp

        agora = timezone.now().replace(microsecond=0)
        if novo_status == StatusAtendimento.EM_TRIAGEM:
            data.setdefault("data_inicio_triagem", agora)
        elif novo_status == StatusAtendimento.TRIAGEM_FINALIZADA:
            data.setdefault("data_termino_triagem", agora)
        elif novo_status == StatusAtendimento.AGUARDANDO_ATENDIMENTO and atendimento.status in {
            StatusAtendimento.AGUARDANDO_TRIAGEM,
            StatusAtendimento.EM_TRIAGEM,
        }:
            data.setdefault("data_termino_triagem", agora)
        elif novo_status == StatusAtendimento.EM_ATENDIMENTO:
            data.setdefault("data_inicio", agora)
        elif novo_status == StatusAtendimento.ATENDIMENTO_FINALIZADO:
            if not data.get("data_termino") and not atendimento.data_termino:
                data["data_termino"] = agora

        # Cálculos automáticos de Triagem (PA / PAM / Glasgow)
        pas = data.get("pressao_sistolica", atendimento.pressao_sistolica)
        pad = data.get("pressao_diastolica", atendimento.pressao_diastolica)
        if pas is not None and pad is not None:
            data["pam"] = round((float(pas) + 2.0 * float(pad)) / 3.0, 1)
            if not data.get("pressao_arterial"):
                data["pressao_arterial"] = f"{pas}/{pad}"

        g_oc = data.get("glasgow_ocular", atendimento.glasgow_ocular)
        g_vb = data.get("glasgow_verbal", atendimento.glasgow_verbal)
        g_mt = data.get("glasgow_motora", atendimento.glasgow_motora)
        if g_oc is not None and g_vb is not None and g_mt is not None:
            data["glasgow_total"] = int(g_oc) + int(g_vb) + int(g_mt)

        if "cid_id" in data:
            atendimento.cid = get_object_or_404(CID, pk=data.pop("cid_id")) if data["cid_id"] else None
            data.pop("cid_id", None)

        exames = data.pop("exames", None)
        procedimentos = data.pop("procedimentos", None)
        produtos = data.pop("produtos", None)
        data.pop("pacote_paciente_id", None)

        for attr, val in data.items():
            setattr(atendimento, attr, val)
        atendimento.save()

        if exames is not None:
            atendimento.exames_vinculados.all().delete()
            for item in exames:
                AtendimentoExame.objects.create(
                    atendimento=atendimento,
                    exame_id=item["exame_id"],
                    observacoes=item.get("observacoes"),
                )

        if procedimentos is not None:
            atendimento.procedimentos_vinculados.all().delete()
            for item in procedimentos:
                AtendimentoProcedimento.objects.create(
                    atendimento=atendimento,
                    procedimento_id=item["procedimento_id"],
                    observacoes=item.get("observacoes"),
                )

        if produtos is not None:
            locked_ids = set(
                atendimento.produtos_vinculados.filter(prescricao__isnull=False).values_list("id", flat=True)
            )
            atendimento.produtos_vinculados.filter(prescricao__isnull=True).delete()
            for item in produtos:
                reg_id = item.get("registro_id")
                if (reg_id and reg_id in locked_ids) or item.get("prescricao_id"):
                    continue
                AtendimentoProduto.objects.create(
                    atendimento=atendimento,
                    produto_id=item["produto_id"],
                    dosagem=item["dosagem"],
                    tipo_dosagem=item["tipo_dosagem"],
                    tipo_dosagem_id=item.get("tipo_dosagem_id"),
                    via=item["via"],
                    frequencia=(item.get("frequencia") or "").strip() or None,
                    se_necessario=bool(item.get("se_necessario", False)),
                    observacoes=(item.get("observacoes") or "").strip() or None,
                )

        self._gerar_prescricao_ambulatorial_atendimento(atendimento)
        return atendimento

    def _gerar_prescricao_ambulatorial_atendimento(self, atendimento: Atendimento):
        if atendimento.status not in {
            StatusAtendimento.AGUARDANDO_REAVALIACAO,
            StatusAtendimento.FATURAMENTO_PENDENTE,
            StatusAtendimento.FATURAMENTO_FINALIZADO,
            StatusAtendimento.ATENDIMENTO_FINALIZADO,
        }:
            return
        pendentes = list(
            atendimento.produtos_vinculados.select_related("produto")
            .filter(prescricao__isnull=True)
            .order_by("id")
        )
        if not pendentes:
            return
        from apps.internacao.services import PrescricaoService

        PrescricaoService.criar_prescricao_ambulatorial(
            atendimento=atendimento,
            itens_atendimento=pendentes,
            usuario=self.request.user,
        )

    @transaction.atomic
    def partial_update(self, request, *args, **kwargs):
        atendimento = self.get_object()
        serializer = AtendimentoUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        atendimento = self._aplicar_update(atendimento, dict(serializer.validated_data))
        return Response(AtendimentoResponseSerializer(atendimento).data)

    @action(detail=True, methods=["patch"], url_path="status")
    @transaction.atomic
    def atualizar_status(self, request, pk=None):
        atendimento = self.get_object()
        serializer = AtendimentoUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        novo_status = serializer.validated_data.get("status")
        permitidos = {
            StatusAtendimento.EM_TRIAGEM,
            StatusAtendimento.TRIAGEM_FINALIZADA,
            StatusAtendimento.EM_ATENDIMENTO,
            StatusAtendimento.ATENDIMENTO_FINALIZADO,
        }
        if novo_status not in permitidos:
            raise ValidationError({"status": "Status de atendimento inválido."})
        atendimento = self._aplicar_update(atendimento, dict(serializer.validated_data))
        return Response(AtendimentoResponseSerializer(atendimento).data)

    @action(detail=True, methods=["patch"], url_path="cancelar")
    @transaction.atomic
    def cancelar(self, request, pk=None):
        atendimento = self.get_object()
        if atendimento.status in {
            StatusAtendimento.ATENDIMENTO_FINALIZADO,
            StatusAtendimento.FATURAMENTO_PENDENTE,
            StatusAtendimento.FATURAMENTO_FINALIZADO,
            StatusAtendimento.CANCELADA,
        }:
            raise ConflictError("Esta ficha já foi cancelada, finalizada ou encaminhada ao faturamento.")
        atendimento.status = StatusAtendimento.CANCELADA
        atendimento.save(update_fields=["status", "atualizado_em"])
        return Response(AtendimentoResponseSerializer(atendimento).data)

    @action(detail=False, methods=["get"], url_path=r"agendamento/(?P<agendamento_id>\d+)")
    def por_agendamento(self, request, agendamento_id=None):
        atendimento = self.get_queryset().filter(agendamento_id=agendamento_id).first()
        if not atendimento:
            return Response(
                {"detail": "Atendimento não encontrado. O Profissional precisa iniciar a consulta na fila primeiro."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(AtendimentoResponseSerializer(atendimento).data)


class FichaExameViewSet(viewsets.ModelViewSet):
    queryset = (
        FichaExame.objects.select_related(
            "paciente",
            "profissional__conselho",
            "especialidade",
            "agendamento",
            "tipo_exame",
            "exame",
            "senha__guiche",
        )
        .prefetch_related(
            "profissional__especialidades_vinculadas__especialidade",
            "laudos__profissional__conselho",
        )
        .all()
        .order_by("-criado_em", "-id")
    )
    serializer_class = FichaExameResponseSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = [
        "id",
        "num_ficha",
        "status",
        "modalidade",
        "valor",
        "paciente__nome",
        "profissional__nome",
        "exame__nome",
        "tipo_exame__nome",
        "criado_em",
    ]

    def get_permissions(self):
        action_map = {
            "list": "ficha_exame:ler",
            "retrieve": "ficha_exame:ler",
            "por_agendamento": "ficha_exame:ler",
            "create": "ficha_exame:criar",
            "cancelar": "ficha_exame:criar",
            "partial_update": "ficha_exame:atualizar",
            "atualizar_status": "ficha_exame:status",
            "laudos": "laudo:criar" if self.request.method == "POST" else "laudo:ler",
        }
        return [require_permission(action_map.get(self.action, "ficha_exame:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        paciente_id = self.request.query_params.get("paciente_id")
        profissional_id = self.request.query_params.get("profissional_id")
        status_param = self.request.query_params.get("status")
        tipo_exame_id = self.request.query_params.get("tipo_exame_id")
        num_ficha = self.request.query_params.get("num_ficha")

        if paciente_id:
            qs = qs.filter(paciente_id=int(paciente_id))
        if profissional_id:
            qs = qs.filter(profissional_id=int(profissional_id))
        if status_param:
            qs = qs.filter(status__in=[s.strip() for s in status_param.split(",") if s.strip()])
        if tipo_exame_id:
            qs = qs.filter(tipo_exame_id=int(tipo_exame_id))
        if num_ficha:
            qs = qs.filter(num_ficha=int(num_ficha))
        if self.request.method == "PATCH" or (self.action == "laudos" and self.request.method == "POST"):
            qs = qs.select_for_update(of=("self",))
        return qs

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = FichaExameCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        paciente = get_object_or_404(Paciente, pk=data["paciente_id"])
        profissional = get_object_or_404(Profissional, pk=data["profissional_id"])
        tipo_exame = get_object_or_404(TipoExame, pk=data["tipo_exame_id"])
        exame = get_object_or_404(Exame, pk=data["exame_id"])
        agendamento = None

        if data.get("agendamento_id"):
            agendamento = get_object_or_404(Agendamento.objects.select_for_update(), pk=data["agendamento_id"])
            validar_agendamento_para_abertura(agendamento)
            if agendamento.tipo != "EXAME":
                raise ValidationError({"detail": "O agendamento selecionado não é de exame."})
            if agendamento.paciente_id != paciente.id or agendamento.profissional_id != profissional.id:
                raise ValidationError({"detail": "Dados de paciente ou profissional não correspondem ao agendamento."})
            if FichaExame.objects.filter(agendamento=agendamento).exists():
                raise ValidationError({"detail": "Já existe uma ficha de exame para este agendamento."})
            especialidade = agendamento.especialidade
            agendamento.status = StatusAgendamento.REALIZADO
            agendamento.save()
        else:
            if not data.get("especialidade_id"):
                raise ValidationError({"detail": "Especialidade é obrigatória para exames sem agendamento."})
            especialidade = get_object_or_404(Especialidade, pk=data["especialidade_id"])

        senha = None
        if data.get("senha_id"):
            senha = get_object_or_404(FilaSenha.objects.select_for_update(), pk=data["senha_id"])
            validar_senha_para_ficha(senha, TipoSenha.EXAME)

        ficha = FichaExame.objects.create(
            num_ficha=gerar_num_ficha_unico(FichaExame),
            agendamento=agendamento,
            paciente=paciente,
            profissional=profissional,
            especialidade=especialidade,
            tipo_exame=tipo_exame,
            exame=exame,
            modalidade=data.get("modalidade"),
            valor=data.get("valor"),
            observacoes=data.get("observacoes"),
            indicacao_clinica=data.get("indicacao_clinica"),
            senha=senha,
        )

        if senha:
            senha.ficha_exame = ficha
            senha.status = StatusSenha.ATENDIDA
            senha.save()

        return Response(FichaExameResponseSerializer(ficha).data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def partial_update(self, request, *args, **kwargs):
        ficha = self.get_object()
        if ficha.status == StatusFichaExame.CANCELADA:
            raise ConflictError("Não é possível alterar uma ficha cancelada.")
        serializer = FichaExameUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)

        if data.get("status") == StatusFichaExame.CANCELADA:
            raise ValidationError({"detail": "Utilize a ação Cancelar Ficha para cancelar o exame."})

        if "tipo_exame_id" in data:
            ficha.tipo_exame = get_object_or_404(TipoExame, pk=data.pop("tipo_exame_id"))
        if "exame_id" in data:
            ficha.exame = get_object_or_404(Exame, pk=data.pop("exame_id"))
        for attr, val in data.items():
            setattr(ficha, attr, val)
        ficha.save()
        return Response(FichaExameResponseSerializer(ficha).data)

    @action(detail=True, methods=["patch"], url_path="status")
    @transaction.atomic
    def atualizar_status(self, request, pk=None):
        ficha = self.get_object()
        if ficha.status == StatusFichaExame.CANCELADA:
            raise ConflictError("Não é possível alterar uma ficha cancelada.")
        serializer = FichaExameUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        novo_status = serializer.validated_data.get("status")

        agora = timezone.now().replace(microsecond=0)
        if novo_status == StatusFichaExame.EM_ANDAMENTO:
            ficha.data_inicio_exame = agora
        elif novo_status == StatusFichaExame.FINALIZADA:
            ficha.data_finalizacao = agora
        elif novo_status == StatusFichaExame.CANCELADA:
            return self._cancelar_ficha(ficha)
        else:
            raise ValidationError({"status": "Status inválido para transição."})

        ficha.status = novo_status
        ficha.save()
        return Response(FichaExameResponseSerializer(ficha).data)

    def _cancelar_ficha(self, ficha):
        if ficha.status in {StatusFichaExame.FINALIZADA, StatusFichaExame.CANCELADA}:
            raise ConflictError("Esta ficha de exame já foi finalizada ou cancelada.")
        ficha.status = StatusFichaExame.CANCELADA
        ficha.save(update_fields=["status", "atualizado_em"])
        return Response(FichaExameResponseSerializer(ficha).data)

    @action(detail=True, methods=["patch"], url_path="cancelar")
    @transaction.atomic
    def cancelar(self, request, pk=None):
        return self._cancelar_ficha(self.get_object())

    @action(detail=False, methods=["get"], url_path=r"agendamento/(?P<agendamento_id>\d+)")
    def por_agendamento(self, request, agendamento_id=None):
        ficha = self.get_queryset().filter(agendamento_id=agendamento_id).first()
        if not ficha:
            return Response(
                {"detail": "Ficha não encontrada para este agendamento."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(FichaExameResponseSerializer(ficha).data)

    @action(detail=True, methods=["get", "post"], url_path="laudos")
    @transaction.atomic
    def laudos(self, request, pk=None):
        ficha = self.get_object()
        if request.method == "GET":
            laudos = ficha.laudos.select_related("profissional__conselho").all()
            return Response(LaudoExameSerializer(laudos, many=True).data)

        if ficha.status == StatusFichaExame.CANCELADA:
            raise ValidationError({"detail": "Não é possível criar laudo para ficha cancelada."})

        serializer = LaudoExameSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        laudo = LaudoExame.objects.create(
            ficha_exame=ficha,
            profissional=serializer.validated_data["profissional"],
            conteudo=serializer.validated_data.get("conteudo"),
        )
        ficha.status = StatusFichaExame.LAUDO_EMITIDO
        ficha.save()
        return Response(LaudoExameSerializer(laudo).data, status=status.HTTP_201_CREATED)


class LaudoExameDetailView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [require_permission("laudo:ler")()]
        if self.request.method == "PATCH":
            return [require_permission("laudo:atualizar")()]
        return [require_permission("laudo:excluir")()]

    def get(self, request, laudo_id: int):
        laudo = get_object_or_404(LaudoExame.objects.select_related("profissional__conselho"), pk=laudo_id)
        return Response(LaudoExameSerializer(laudo).data)

    @transaction.atomic
    def patch(self, request, laudo_id: int):
        laudo = get_object_or_404(LaudoExame.objects.select_related("profissional__conselho"), pk=laudo_id)
        if "conteudo" in request.data:
            laudo.conteudo = request.data.get("conteudo")
            laudo.save()
        return Response(LaudoExameSerializer(laudo).data)

    @transaction.atomic
    def delete(self, request, laudo_id: int):
        laudo = get_object_or_404(LaudoExame.objects.select_related("ficha_exame"), pk=laudo_id)
        ficha = laudo.ficha_exame
        laudo.delete()
        if ficha and ficha.status == StatusFichaExame.LAUDO_EMITIDO and not ficha.laudos.exists():
            ficha.status = StatusFichaExame.EM_ANDAMENTO
            ficha.save()
        return Response(status=status.HTTP_204_NO_CONTENT)
