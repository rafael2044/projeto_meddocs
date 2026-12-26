from django.conf import settings
from django.db import transaction
from django.db.models.deletion import ProtectedError
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.accounts.models import (
    ADMIN_ROLE_NAMES,
    Conselho,
    EfeitoPermissao,
    Especialidade,
    Permission,
    Profissional,
    Role,
    Setor,
    UserPermission,
    Usuario,
)
from apps.accounts.permissions import HasMedDocsPermission, require_permission
from apps.accounts.serializers import (
    AlterarSenhaSerializer,
    ConselhoSerializer,
    EspecialidadeSerializer,
    MedDocsTokenObtainPairSerializer,
    NovaSenhaSerializer,
    PermissionSerializer,
    ProfissionalResponseSerializer,
    ProfissionalWriteSerializer,
    RolePermissoesUpdateSerializer,
    RoleSerializer,
    SetorSerializer,
    UsuarioCreateSerializer,
    UsuarioPermissoesUpdateSerializer,
    UsuarioResponseSerializer,
    UsuarioUpdateSerializer,
)
from apps.core.utils import normalize_cpf


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=settings.REFRESH_COOKIE_SECURE,
        samesite=settings.REFRESH_COOKIE_SAMESITE,
        path=settings.REFRESH_COOKIE_PATH,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        path=settings.REFRESH_COOKIE_PATH,
        samesite=settings.REFRESH_COOKIE_SAMESITE,
    )


class MedDocsTokenObtainPairView(TokenObtainPairView):
    serializer_class = MedDocsTokenObtainPairSerializer
    throttle_scope = "login"

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200 and isinstance(response.data, dict):
            refresh_token = response.data.get("refresh")
            if refresh_token:
                _set_refresh_cookie(response, refresh_token)
        return response


class MedDocsTokenRefreshView(TokenRefreshView):
    @transaction.atomic
    def post(self, request, *args, **kwargs):
        from apps.accounts.sessoes import validar_sessao, gerar_tokens, resposta_tokens
        raw = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        if not raw and isinstance(request.data, dict):
            raw = request.data.get("refresh")
        try:
            if not raw:
                raise InvalidToken("Refresh token ausente.")
            anterior = RefreshToken(raw)
            user = Usuario.objects.select_for_update(of=("self",)).select_related("role").get(pk=anterior.get("user_id"), ativo=True)
            sessao = validar_sessao(user, anterior, bloquear=True)
            anterior.blacklist()
            refresh = gerar_tokens(user, sessao)
            response = Response(resposta_tokens(user, refresh))
            _set_refresh_cookie(response, str(refresh))
            return response
        except (TokenError, InvalidToken, Usuario.DoesNotExist):
            response = Response({"detail": "Sessão inválida ou expirada. Entre novamente."}, status=401)
            _clear_refresh_cookie(response)
            return response


class MedDocsLogoutView(APIView):
    permission_classes = []
    authentication_classes = []

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        if not refresh_token and isinstance(request.data, dict):
            refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
                from apps.accounts.models import SessaoUsuario
                SessaoUsuario.objects.filter(pk=token.get("sid"), usuario_id=token.get("user_id")).update(revogada=True)
            except TokenError:
                pass
        response = Response({"detail": "Logout realizado com sucesso"})
        _clear_refresh_cookie(response)
        return response


class SessionView(APIView):
    permission_classes = [IsAuthenticated]
    allow_password_change_pending = True

    def get(self, request):
        user: Usuario = request.user
        from apps.accounts.sessoes import dados_sessao
        return Response(dados_sessao(user))


class TrocarCargoView(APIView):
    permission_classes = [HasMedDocsPermission]

    @transaction.atomic
    def post(self, request):
        from apps.accounts.sessoes import validar_sessao, gerar_tokens, resposta_tokens
        from apps.core.models import LogAuditoria
        from apps.core.middleware import get_client_ip
        campo = serializers.IntegerField(min_value=1)
        if not isinstance(request.data, dict):
            raise ValidationError({"detail": "Informe um objeto com o cargo selecionado."})
        role_id = campo.run_validation(request.data.get("role_id"))
        user = Usuario.objects.select_for_update(of=("self",)).select_related("role").get(pk=request.user.pk)
        sessao = validar_sessao(user, request.auth, bloquear=True)
        if not user.possui_cargo(role_id):
            raise PermissionDenied("Cargo não vinculado ao usuário.")
        anterior = sessao.cargo_ativo_id
        sessao.cargo_ativo = Role.objects.get(pk=role_id)
        sessao.versao += 1
        sessao.save(update_fields=["cargo_ativo", "versao"])
        refresh = gerar_tokens(user, sessao)
        LogAuditoria.objects.create(entidade="sessao_cargo", entidade_id=user.pk, acao="UPDATE", usuario=user,
            dados_antes={"cargo_id": anterior}, dados_depois={"cargo_id": role_id, "sessao_id": str(sessao.pk)},
            campos_alterados=["cargo_id"], ip_address=get_client_ip(request), cargo_id=role_id, cargo_nome=sessao.cargo_ativo.nome)
        response = Response(resposta_tokens(user, refresh))
        _set_refresh_cookie(response, str(refresh))
        return response


class DefinirSenhaView(APIView):
    permission_classes = [IsAuthenticated]
    allow_password_change_pending = True

    @transaction.atomic
    def post(self, request):
        user = Usuario.objects.select_for_update().get(pk=request.user.pk)
        if not user.password_change_required:
            raise ValidationError({"detail": "Troca de senha obrigatória não está pendente para este usuário."})

        serializer = NovaSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nova_senha = serializer.validated_data["senha"]

        if user.check_password(nova_senha):
            raise ValidationError({"senha": "A nova senha deve ser diferente da senha temporária."})

        user.set_password(nova_senha)
        user.password_change_required = False
        user.token_version += 1
        user.save()
        response = Response({"detail": "Senha definida. Entre com sua nova senha."})
        _clear_refresh_cookie(response)
        return response


class PermissionViewSet(viewsets.ModelViewSet):
    queryset = Permission.objects.all().order_by("id")
    serializer_class = PermissionSerializer
    http_method_names = ["get", "patch", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "ativo"]

    def get_permissions(self):
        action_map = {
            "list": "permissao:ler",
            "retrieve": "permissao:ler",
            "partial_update": "permissao:atualizar",
        }
        perm = action_map.get(self.action, "permissao:ler")
        return [require_permission(perm)()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        descricao = self.request.query_params.get("descricao")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if descricao:
            qs = qs.filter(descricao__icontains=descricao)
        if ativo is not None and ativo != "":
            ativo_norm = ativo.strip().lower()
            if ativo_norm in {"true", "1", "sim"}:
                qs = qs.filter(ativo=True)
            elif ativo_norm in {"false", "0", "nao", "não"}:
                qs = qs.filter(ativo=False)
        return qs


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.prefetch_related("permissoes").all().order_by("id")
    serializer_class = RoleSerializer
    http_method_names = ["get", "post", "patch", "put", "delete", "head", "options"]
    ordering_fields = ["id", "nome"]
    ordering = ["id"]

    def get_permissions(self):
        action_map = {
            "list": "role:ler",
            "retrieve": "role:ler",
            "create": "role:criar",
            "partial_update": "role:atualizar",
            "permissoes": "role:gerenciar_permissoes",
            "destroy": "role:excluir",
        }
        perm = action_map.get(self.action, "role:ler")
        return [require_permission(perm)()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        return qs

    def perform_update(self, serializer):
        instance: Role = serializer.instance
        if instance.nome.upper() in ADMIN_ROLE_NAMES and not self.request.user.is_admin:
            raise PermissionDenied("Apenas administradores podem alterar o cargo ADMINISTRADOR.")
        serializer.save()

    def perform_destroy(self, instance: Role):
        if instance.nome.upper() in ADMIN_ROLE_NAMES:
            raise PermissionDenied("O cargo ADMINISTRADOR é protegido e não pode ser excluído.")
        if Usuario.objects.filter(role=instance).exists():
            raise ValidationError(
                {"detail": "Não é possível deletar, pois existem usuários vinculados a este role."}
            )
        instance.delete()

    @action(detail=True, methods=["put"], url_path="permissoes")
    @transaction.atomic
    def permissoes(self, request, pk=None):
        role = self.get_object()
        actor: Usuario = request.user
        if role.nome.upper() in ADMIN_ROLE_NAMES and not actor.is_admin:
            raise PermissionDenied("Apenas administradores podem alterar permissões do cargo ADMINISTRADOR.")

        serializer = RolePermissoesUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ids = serializer.validated_data["permissoes_ids"]

        permissoes = list(Permission.objects.filter(id__in=ids))
        encontrados = {p.id for p in permissoes}
        for pid in ids:
            if pid not in encontrados:
                return Response(
                    {"detail": f"Permissão com ID {pid} não encontrada."},
                    status=status.HTTP_404_NOT_FOUND,
                )

        if not actor.is_admin:
            atuais = {p.nome for p in role.permissoes.all()}
            novas = {p.nome for p in permissoes}
            adicionadas = novas - atuais
            permissoes_actor = set(actor.todas_permissoes)
            nao_possuidas = adicionadas - permissoes_actor
            if nao_possuidas:
                raise PermissionDenied("Você não pode conceder permissões que não possui.")

        role.permissoes.set(permissoes)
        return Response({"message": "Permissões atualizadas com sucesso"})


class ConselhoViewSet(viewsets.ModelViewSet):
    queryset = Conselho.objects.all().order_by("id")
    serializer_class = ConselhoSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "sigla", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "conselho:ler",
            "retrieve": "conselho:ler",
            "create": "conselho:criar",
            "partial_update": "conselho:atualizar",
            "destroy": "conselho:excluir",
        }
        return [require_permission(action_map.get(self.action, "conselho:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        return qs

    def perform_destroy(self, instance: Conselho):
        if instance.profissionais.exists():
            raise ValidationError(
                {"detail": "Não é possível excluir o conselho, pois existem profissionais vinculados."}
            )
        instance.delete()


class EspecialidadeViewSet(viewsets.ModelViewSet):
    queryset = Especialidade.objects.all().order_by("id")
    serializer_class = EspecialidadeSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "ativo", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "especialidade:ler",
            "retrieve": "especialidade:ler",
            "create": "especialidade:criar",
            "partial_update": "especialidade:atualizar",
            "destroy": "especialidade:excluir",
        }
        return [require_permission(action_map.get(self.action, "especialidade:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: Especialidade):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {"detail": "Não é possível excluir a especialidade, pois possui registros vinculados."}
            ) from exc


class ProfissionalViewSet(viewsets.ModelViewSet):
    queryset = (
        Profissional.objects.select_related("conselho")
        .prefetch_related("especialidades_vinculadas__especialidade")
        .all()
        .order_by("id")
    )
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = [
        "id",
        "nome",
        "cpf",
        "registro_conselho",
        "tipo_de_profissional",
        "nivel_profissional",
        "conselho__nome",
        "criado_em",
    ]

    def get_serializer_class(self):
        if self.action in {"create", "partial_update"}:
            return ProfissionalWriteSerializer
        return ProfissionalResponseSerializer

    def get_permissions(self):
        action_map = {
            "list": "profissional:ler",
            "retrieve": "profissional:ler",
            "por_cpf": "profissional:ler",
            "create": "profissional:criar",
            "partial_update": "profissional:atualizar",
            "destroy": "profissional:excluir",
        }
        return [require_permission(action_map.get(self.action, "profissional:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        tipo = self.request.query_params.get("tipo_de_profissional")
        nivel = self.request.query_params.get("nivel_profissional")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if tipo:
            qs = qs.filter(tipo_de_profissional=tipo)
        if nivel:
            qs = qs.filter(nivel_profissional=nivel)
        return qs

    def create(self, request, *args, **kwargs):
        if isinstance(request.data, dict) and request.data.get("usuario"):
            if not request.user.has_meddocs_permission("usuario:criar"):
                raise PermissionDenied("Permissão insuficiente. Requer: usuario:criar")
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        prof = serializer.save()
        return Response(ProfissionalResponseSerializer(prof).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        prof = serializer.save()
        return Response(ProfissionalResponseSerializer(prof).data)

    @action(detail=False, methods=["get"], url_path=r"cpf/(?P<cpf>[^/]+)")
    def por_cpf(self, request, cpf=None):
        digits = "".join(filter(str.isdigit, str(cpf or "")))
        prof = get_object_or_404(self.get_queryset(), cpf=digits)
        return Response(ProfissionalResponseSerializer(prof).data)

    def perform_destroy(self, instance: Profissional):
        if hasattr(instance, "usuario") and instance.usuario is not None:
            raise ValidationError(
                {
                    "detail": (
                        "Não é possível excluir o profissional, pois o profissional possui um usuário de acesso. "
                        "Para exclui-lo, exclua primeiro o usuário associado."
                    )
                }
            )
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {"detail": "Não é possível excluir o profissional, pois existem registros clínicos vinculados."}
            ) from exc


class SetorViewSet(viewsets.ModelViewSet):
    queryset = Setor.objects.prefetch_related("leitos__status").order_by("nome")
    serializer_class = SetorSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "descricao", "ativo", "possui_leitos", "capacidade_leitos", "criado_em"]

    def get_permissions(self):
        action_map = {
            "list": "setor:ler",
            "retrieve": "setor:ler",
            "create": "setor:criar",
            "partial_update": "setor:atualizar",
            "destroy": "setor:excluir",
        }
        return [require_permission(action_map.get(self.action, "setor:ler"))()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        ativo = self.request.query_params.get("ativo")
        possui_leitos = self.request.query_params.get("possui_leitos")
        is_centro_de_custo = self.request.query_params.get("is_centro_de_custo")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        if ativo is not None:
            qs = qs.filter(ativo=ativo.lower() in {"true", "1"})
        if possui_leitos is not None:
            qs = qs.filter(possui_leitos=possui_leitos.lower() in {"true", "1"})
        if is_centro_de_custo is not None:
            qs = qs.filter(is_centro_de_custo=is_centro_de_custo.lower() in {"true", "1"})
        return qs

    def perform_destroy(self, instance: Setor):
        from django.db.models.deletion import RestrictedError

        try:
            instance.delete()
        except (ProtectedError, RestrictedError) as exc:
            raise ValidationError(
                {
                    "detail": (
                        "Não é possível deletar, pois existem movimentações, pedidos, "
                        "contas financeiras, quartos ou leitos vinculados a este setor."
                    )
                }
            ) from exc


class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = (
        Usuario.objects.select_related("role", "profissional__conselho")
        .prefetch_related(
            "role__permissoes",
            "vinculos_permissoes__permission",
            "profissional__especialidades_vinculadas__especialidade",
        )
        .all()
        .order_by("id")
    )
    http_method_names = ["get", "post", "patch", "put", "delete", "head", "options"]
    ordering_fields = ["id", "nome", "email", "cpf", "role__nome", "ativo", "criado_em"]
    ordering = ["id"]

    def get_serializer_class(self):
        if self.action == "create":
            return UsuarioCreateSerializer
        if self.action in {"partial_update", "update"}:
            return UsuarioUpdateSerializer
        return UsuarioResponseSerializer

    def get_permissions(self):
        if self.action == "me":
            return [HasMedDocsPermission()]
        action_map = {
            "list": "usuario:ler",
            "retrieve": "usuario:ler",
            "create": "usuario:criar",
            "partial_update": "usuario:atualizar",
            "update": "usuario:atualizar",
            "resetar_senha": "usuario:resetar_senha",
            "permissoes": "usuario:gerenciar_permissoes",
            "alterar_minha_senha": "usuario:alterar_senha",
            "destroy": "usuario:excluir",
        }
        perm = action_map.get(self.action, "usuario:ler")
        return [require_permission(perm)()]

    def get_queryset(self):
        qs = super().get_queryset()
        nome = self.request.query_params.get("nome")
        if nome:
            qs = qs.filter(nome__icontains=nome)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UsuarioResponseSerializer(user).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        return self.partial_update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UsuarioResponseSerializer(user).data)

    @action(detail=False, methods=["get"], url_path="me")
    def me(self, request):
        return Response(UsuarioResponseSerializer(request.user).data)

    @action(detail=False, methods=["patch"], url_path="me/senha")
    @transaction.atomic
    def alterar_minha_senha(self, request):
        serializer = AlterarSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = Usuario.objects.select_for_update().get(pk=request.user.pk)

        senha_atual = serializer.validated_data["senha_atual"]
        nova_senha = serializer.validated_data["nova_senha"]

        if not user.check_password(senha_atual):
            raise ValidationError({"detail": "Senha atual incorreta."})

        user.set_password(nova_senha)
        user.token_version += 1
        user.save()
        return Response({"message": "Senha alterada com sucesso."})

    @action(detail=True, methods=["post"], url_path="resetar-senha")
    @transaction.atomic
    def resetar_senha(self, request, pk=None):
        actor: Usuario = request.user
        if not actor.is_admin:
            raise PermissionDenied("Apenas administradores podem resetar senhas.")

        target = self.get_object()
        if target.id == actor.id:
            raise ValidationError({"detail": "Use Minha conta para alterar a própria senha."})

        serializer = NovaSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nova_senha = serializer.validated_data["senha"]

        if target.check_password(nova_senha):
            raise ValidationError({"senha": "A senha temporária deve ser diferente da senha atual."})

        target.set_password(nova_senha)
        target.password_change_required = True
        target.token_version += 1
        target.save()
        return Response(status=status.HTTP_204_NO_CONTENT)

    def perform_destroy(self, instance: Usuario):
        actor: Usuario = self.request.user
        if instance.pk == actor.pk:
            raise ValidationError({"detail": "Você não pode excluir sua própria conta."})
        if instance.possui_cargo_administrativo and not actor.is_admin:
            raise PermissionDenied("Apenas administradores podem excluir contas de administrador.")
        instance.delete()

    @action(detail=True, methods=["put"], url_path="permissoes")
    @transaction.atomic
    def permissoes(self, request, pk=None):
        target = self.get_object()
        actor: Usuario = request.user
        if not actor.is_admin:
            if target.pk == actor.pk:
                raise PermissionDenied("Você não pode alterar suas próprias permissões.")
            if target.possui_cargo_administrativo:
                raise PermissionDenied("Apenas administradores podem alterar permissões de um administrador.")

        serializer = UsuarioPermissoesUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        allow_ids = set(serializer.validated_data["permissoes_ids"])
        deny_ids = set(serializer.validated_data.get("permissoes_negadas_ids", []))
        allow_ids -= deny_ids

        all_ids = allow_ids | deny_ids
        perms_by_id = {p.id: p for p in Permission.objects.filter(id__in=all_ids)}
        allow_perms = [perms_by_id[pid] for pid in allow_ids if pid in perms_by_id]
        deny_perms = [perms_by_id[pid] for pid in deny_ids if pid in perms_by_id]

        if not actor.is_admin:
            atuais_allow = {
                v.permission.nome
                for v in target.vinculos_permissoes.select_related("permission").filter(
                    efeito=EfeitoPermissao.ALLOW
                )
            }
            novas_allow = {p.nome for p in allow_perms}
            adicionadas = novas_allow - atuais_allow
            permissoes_actor = set(actor.todas_permissoes)
            if adicionadas - permissoes_actor:
                raise PermissionDenied("Você não pode conceder permissões que não possui.")

        UserPermission.objects.filter(usuario=target).delete()
        UserPermission.objects.bulk_create(
            [
                UserPermission(usuario=target, permission=p, efeito=EfeitoPermissao.ALLOW)
                for p in allow_perms
            ]
            + [
                UserPermission(usuario=target, permission=p, efeito=EfeitoPermissao.DENY)
                for p in deny_perms
            ]
        )
        target.invalidate_permissions_cache()
        return Response({"message": "Permissões atualizadas com sucesso"})
