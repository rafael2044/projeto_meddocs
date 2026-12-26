from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import (
    ADMIN_ROLE_NAMES,
    Conselho,
    EfeitoPermissao,
    Especialidade,
    NivelProfissional,
    Permission,
    Profissional,
    ProfissionalEspecialidade,
    Role,
    Setor,
    TipoProfissional,
    Usuario,
)
from apps.core.utils import normalize_cpf, normalize_email, normalize_name


def validate_password_length(password: str):
    if len(password) < 6 or len(password.encode()) > 72:
        raise serializers.ValidationError("Informe uma senha com pelo menos 6 caracteres e no máximo 72 bytes.")
    return password


class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ["id", "nome", "descricao", "ativo"]
        read_only_fields = ["id", "nome", "descricao"]


class RoleSerializer(serializers.ModelSerializer):
    permissoes = PermissionSerializer(many=True, read_only=True)

    class Meta:
        model = Role
        fields = ["id", "nome", "descricao", "permissoes"]

    def validate_nome(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("O nome do cargo deve ter ao menos 2 caracteres.")

        upper_name = cleaned.upper()
        if self.instance:
            current_upper = self.instance.nome.upper()
            if current_upper in ADMIN_ROLE_NAMES and upper_name != current_upper:
                raise PermissionDenied("O cargo ADMINISTRADOR é protegido e não pode ser renomeado.")
            if upper_name in ADMIN_ROLE_NAMES and current_upper not in ADMIN_ROLE_NAMES:
                raise PermissionDenied("Não é permitido renomear um cargo para um nome de administrador reservado.")
        else:
            if upper_name in ADMIN_ROLE_NAMES:
                request = self.context.get("request")
                actor = getattr(request, "user", None)
                if actor and actor.is_authenticated and not getattr(actor, "is_admin", False):
                    raise PermissionDenied("Apenas administradores podem criar cargos de administrador.")

        qs = Role.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Já existe um cargo com este nome.")

        return cleaned


class RolePermissoesUpdateSerializer(serializers.Serializer):
    permissoes_ids = serializers.ListField(
        child=serializers.IntegerField(),
        allow_empty=True,
    )


class UsuarioPermissoesUpdateSerializer(serializers.Serializer):
    permissoes_ids = serializers.ListField(
        child=serializers.IntegerField(),
        allow_empty=True,
        default=list,
    )
    permissoes_negadas_ids = serializers.ListField(
        child=serializers.IntegerField(),
        allow_empty=True,
        default=list,
        required=False,
    )


class ConselhoSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=3, max_length=100)
    sigla = serializers.CharField(min_length=2, max_length=20)

    class Meta:
        model = Conselho
        fields = ["id", "nome", "sigla", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = Conselho.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este conselho já está cadastrado.")
        return cleaned


class EspecialidadeSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=3, max_length=100)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = Especialidade
        fields = ["id", "nome", "descricao", "ativo", "criado_em", "atualizado_em"]
        read_only_fields = ["id", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = Especialidade.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Esta especialidade já está cadastrada.")
        return cleaned


class ProfissionalUsuarioInlineSerializer(serializers.Serializer):
    role_id = serializers.IntegerField()
    password = serializers.CharField(min_length=6, max_length=72, write_only=True)


class ProfissionalResponseSerializer(serializers.ModelSerializer):
    conselho_id = serializers.IntegerField(source="conselho.id", read_only=True)
    conselho = ConselhoSerializer(read_only=True)
    especialidades = EspecialidadeSerializer(many=True, read_only=True)

    class Meta:
        model = Profissional
        fields = [
            "id",
            "nome",
            "registro_conselho",
            "cpf",
            "cartao_sus",
            "telefone",
            "email",
            "tipo_de_profissional",
            "nivel_profissional",
            "conselho_id",
            "conselho",
            "especialidades",
            "criado_em",
            "atualizado_em",
        ]


class ProfissionalWriteSerializer(serializers.ModelSerializer):
    conselho_id = serializers.PrimaryKeyRelatedField(
        queryset=Conselho.objects.all(),
        source="conselho",
        error_messages={"does_not_exist": "Conselho não existe."},
    )
    especialidade_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        default=list,
        write_only=True,
    )
    usuario = ProfissionalUsuarioInlineSerializer(required=False, allow_null=True, write_only=True)
    nivel_profissional = serializers.ChoiceField(
        choices=NivelProfissional.choices,
        required=False,
        allow_null=True,
        default=NivelProfissional.SUPERIOR,
    )

    class Meta:
        model = Profissional
        fields = [
            "nome",
            "registro_conselho",
            "cpf",
            "cartao_sus",
            "telefone",
            "email",
            "tipo_de_profissional",
            "nivel_profissional",
            "conselho_id",
            "especialidade_ids",
            "usuario",
        ]

    def validate_cpf(self, value):
        try:
            cpf = normalize_cpf(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc
        qs = Profissional.objects.filter(cpf=cpf)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este CPF já está cadastrado para outro profissional.")
        return cpf

    def validate_cartao_sus(self, value):
        if not value:
            return None
        digits = "".join(filter(str.isdigit, str(value)))
        if len(digits) != 15:
            raise serializers.ValidationError("O Cartão SUS deve conter 15 dígitos.")
        qs = Profissional.objects.filter(cartao_sus=digits)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este Cartão SUS já está cadastrado.")
        return digits

    def validate(self, attrs):
        conselho = attrs.get("conselho") or (self.instance.conselho if self.instance else None)
        registro = attrs.get("registro_conselho") or (self.instance.registro_conselho if self.instance else None)
        tipo = attrs.get("tipo_de_profissional") or (
            self.instance.tipo_de_profissional if self.instance else TipoProfissional.NAO_MEDICO
        )
        nivel = attrs.get("nivel_profissional")
        if nivel is None:
            nivel = self.instance.nivel_profissional if self.instance else NivelProfissional.SUPERIOR
            attrs["nivel_profissional"] = nivel

        if conselho and registro:
            qs = Profissional.objects.filter(conselho=conselho, registro_conselho=registro)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {"registro_conselho": "Este Registro de Conselho já está cadastrado no sistema."}
                )

        especialidade_ids = attrs.get("especialidade_ids")
        if tipo == TipoProfissional.NAO_MEDICO and nivel != NivelProfissional.SUPERIOR:
            if especialidade_ids:
                raise serializers.ValidationError(
                    {"especialidade_ids": "Profissionais não médicos de nível técnico não podem possuir especialidades."}
                )

        usuario_data = attrs.get("usuario")
        if usuario_data:
            email = attrs.get("email")
            cpf = attrs.get("cpf")
            if not email:
                raise serializers.ValidationError(
                    {"email": "Informe um e-mail para o profissional para criar o usuário de acesso."}
                )
            if not Role.objects.filter(pk=usuario_data["role_id"]).exists():
                raise serializers.ValidationError({"usuario": "Cargo não encontrado."})
            actor = getattr(self.context.get("request"), "user", None)
            if not actor or not actor.has_meddocs_permission("usuario:criar"):
                raise PermissionDenied("Permissão insuficiente para criar um usuário vinculado ao profissional.")
            validar_cargos_usuario(self, {"role": Role.objects.get(pk=usuario_data["role_id"])})
            if Usuario.objects.filter(cpf=cpf).exists() or Usuario.objects.filter(email__iexact=email).exists():
                raise serializers.ValidationError(
                    {"usuario": "CPF ou e-mail já cadastrado para um usuário nesta unidade."}
                )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        especialidade_ids = validated_data.pop("especialidade_ids", [])
        usuario_data = validated_data.pop("usuario", None)

        profissional = Profissional.objects.create(**validated_data)

        if especialidade_ids:
            especialidades = Especialidade.objects.filter(id__in=especialidade_ids)
            for esp in especialidades:
                ProfissionalEspecialidade.objects.get_or_create(profissional=profissional, especialidade=esp)

        if usuario_data:
            role = Role.objects.get(pk=usuario_data["role_id"])
            usuario = Usuario.objects.create_user(
                cpf=profissional.cpf,
                email=profissional.email,
                nome=profissional.nome,
                password=usuario_data["password"],
                role=role,
                profissional=profissional,
                ativo=True,
                password_change_required=True,
            )
            usuario.roles.add(role)

        return profissional

    @transaction.atomic
    def update(self, instance, validated_data):
        validated_data.pop("usuario", None)
        has_esp_key = "especialidade_ids" in self.initial_data
        especialidade_ids = validated_data.pop("especialidade_ids", None)

        tipo = validated_data.get("tipo_de_profissional", instance.tipo_de_profissional)
        nivel = validated_data.get("nivel_profissional", instance.nivel_profissional)

        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        if tipo == TipoProfissional.NAO_MEDICO and nivel != NivelProfissional.SUPERIOR:
            instance.especialidades_vinculadas.all().delete()
        elif has_esp_key and especialidade_ids is not None:
            instance.especialidades_vinculadas.all().delete()
            especialidades = Especialidade.objects.filter(id__in=especialidade_ids)
            for esp in especialidades:
                ProfissionalEspecialidade.objects.get_or_create(profissional=instance, especialidade=esp)

        return instance


class SetorSerializer(serializers.ModelSerializer):
    nome = serializers.CharField(min_length=2, max_length=100)
    descricao = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    is_centro_de_custo = serializers.BooleanField(required=False, default=False)
    possui_leitos = serializers.BooleanField(required=False, default=False)
    capacidade_leitos = serializers.IntegerField(required=False, default=0, min_value=0)
    total_leitos = serializers.IntegerField(read_only=True)
    leitos_disponiveis = serializers.IntegerField(read_only=True)

    class Meta:
        model = Setor
        fields = [
            "id",
            "nome",
            "descricao",
            "ativo",
            "is_centro_de_custo",
            "possui_leitos",
            "capacidade_leitos",
            "total_leitos",
            "leitos_disponiveis",
            "criado_em",
            "atualizado_em",
        ]
        read_only_fields = ["id", "total_leitos", "leitos_disponiveis", "criado_em", "atualizado_em"]

    def validate_nome(self, value):
        cleaned = value.strip()
        qs = Setor.objects.filter(nome__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Este setor já está cadastrado no sistema.")
        return cleaned

    def validate(self, attrs):
        possui_leitos = attrs.get(
            "possui_leitos",
            self.instance.possui_leitos if self.instance else False,
        )
        capacidade = attrs.get(
            "capacidade_leitos",
            self.instance.capacidade_leitos if self.instance else 0,
        )

        if not possui_leitos:
            if self.instance and (self.instance.leitos.exists() or self.instance.quartos.exists()):
                raise serializers.ValidationError(
                    {
                        "possui_leitos": (
                            "Não é possível desmarcar 'Possui leitos' enquanto houver quartos ou leitos vinculados a este setor."
                        )
                    }
                )
            attrs["capacidade_leitos"] = 0
        else:
            if capacidade < 0:
                raise serializers.ValidationError(
                    {"capacidade_leitos": "A capacidade de leitos deve ser maior ou igual a zero."}
                )
            if self.instance and capacidade > 0:
                qtd_atual = self.instance.leitos.count()
                if capacidade < qtd_atual:
                    raise serializers.ValidationError(
                        {
                            "capacidade_leitos": (
                                f"A capacidade de leitos ({capacidade}) não pode ser menor que a "
                                f"quantidade de leitos já cadastrados ({qtd_atual})."
                            )
                        }
                    )

        return attrs


def validar_cargos_usuario(serializer, attrs, instance=None):
    principal = attrs.get("role", instance.role if instance else None)
    atuais = set(instance.cargos_vinculados.values_list("id", flat=True)) if instance else set()
    if "roles_ids" in attrs:
        ids = {cargo.pk for cargo in attrs["roles_ids"]}
    else:
        ids = set(atuais)
        if instance and "role" in attrs:
            ids.discard(instance.role_id)
        if principal:
            ids.add(principal.pk)
    if not principal or principal.pk not in ids:
        raise serializers.ValidationError({"role_id": "O cargo principal deve estar entre os cargos vinculados."})
    if not ids:
        raise serializers.ValidationError({"roles_ids": "Selecione ao menos um cargo."})
    actor = getattr(serializer.context.get("request"), "user", None)
    if actor and actor.is_authenticated and not actor.is_admin:
        cargos = Role.objects.filter(pk__in=ids)
        if any(cargo.nome.upper() in ADMIN_ROLE_NAMES for cargo in cargos) or (instance and instance.possui_cargo_administrativo):
            raise PermissionDenied("Apenas administradores podem gerenciar vínculos com cargos administrativos.")
        if instance and instance.pk == actor.pk and ids != atuais:
            raise PermissionDenied("Você não pode alterar os próprios cargos.")
        novas = cargos.exclude(pk__in=atuais)
        permissoes = set(actor.todas_permissoes)
        if any(set(cargo.permissoes.filter(ativo=True).values_list("nome", flat=True)) - permissoes for cargo in novas):
            raise PermissionDenied("Você não pode atribuir cargos com permissões que não possui.")
    attrs["roles_ids"] = list(Role.objects.filter(pk__in=ids))
    return attrs


class UsuarioResponseSerializer(serializers.ModelSerializer):
    role_id = serializers.IntegerField(source="role.id", read_only=True, allow_null=True)
    role = RoleSerializer(read_only=True)
    roles = serializers.SerializerMethodField()
    permissoes_diretas = serializers.SerializerMethodField()
    permissoes_negadas = serializers.SerializerMethodField()
    todas_permissoes = serializers.ListField(child=serializers.CharField(), read_only=True)
    profissional_id = serializers.IntegerField(source="profissional.id", read_only=True, allow_null=True)
    profissional = ProfissionalResponseSerializer(read_only=True)

    class Meta:
        model = Usuario
        fields = [
            "id",
            "nome",
            "cpf",
            "email",
            "role_id",
            "role",
            "roles",
            "ativo",
            "profissional_id",
            "profissional",
            "permissoes_diretas",
            "permissoes_negadas",
            "todas_permissoes",
            "password_change_required",
            "criado_em",
            "atualizado_em",
        ]

    def get_roles(self, obj):
        return list(obj.cargos_vinculados.values("id", "nome"))

    def _get_vinculos(self, obj: Usuario):
        if (
            hasattr(obj, "_prefetched_objects_cache")
            and "vinculos_permissoes" in obj._prefetched_objects_cache
        ):
            return obj.vinculos_permissoes.all()
        return obj.vinculos_permissoes.select_related("permission").all()

    def get_permissoes_diretas(self, obj: Usuario):
        perms = [v.permission for v in self._get_vinculos(obj) if v.efeito == EfeitoPermissao.ALLOW]
        return PermissionSerializer(perms, many=True).data

    def get_permissoes_negadas(self, obj: Usuario):
        perms = [v.permission for v in self._get_vinculos(obj) if v.efeito == EfeitoPermissao.DENY]
        return PermissionSerializer(perms, many=True).data


class UsuarioCreateSerializer(serializers.ModelSerializer):
    roles_ids = serializers.PrimaryKeyRelatedField(queryset=Role.objects.all(), many=True, required=False, allow_empty=False, write_only=True)
    role_id = serializers.PrimaryKeyRelatedField(
        queryset=Role.objects.all(),
        source="role",
        error_messages={"does_not_exist": "Cargo não encontrado."},
    )
    profissional_id = serializers.PrimaryKeyRelatedField(
        queryset=Profissional.objects.all(),
        source="profissional",
        required=False,
        allow_null=True,
    )
    password = serializers.CharField(write_only=True, min_length=6, max_length=72)
    cpf = serializers.CharField()
    email = serializers.CharField()

    class Meta:
        model = Usuario
        fields = ["nome", "cpf", "email", "role_id", "roles_ids", "ativo", "profissional_id", "password"]

    def validate_nome(self, value):
        try:
            return normalize_name(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc

    def validate_cpf(self, value):
        try:
            cpf = normalize_cpf(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc
        if Usuario.objects.filter(cpf=cpf).exists():
            raise serializers.ValidationError("CPF já cadastrado.")
        return cpf

    def validate_email(self, value):
        try:
            email = normalize_email(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc
        if Usuario.objects.filter(email=email).exists():
            raise serializers.ValidationError("E-mail já cadastrado.")
        return email

    def validate_password(self, value):
        return validate_password_length(value)

    def validate(self, attrs):
        request = self.context.get("request")
        actor = getattr(request, "user", None)
        role = attrs.get("role")
        if (
            actor
            and actor.is_authenticated
            and not getattr(actor, "is_admin", False)
            and role
            and role.nome.upper() in ADMIN_ROLE_NAMES
        ):
            raise PermissionDenied("Apenas administradores podem criar usuários com cargo de administrador.")
        return validar_cargos_usuario(self, attrs)

    @transaction.atomic
    def create(self, validated_data):
        cargos = validated_data.pop("roles_ids")
        password = validated_data.pop("password")
        user = Usuario(**validated_data)
        user.set_password(password)
        user.save()
        user.roles.set(cargos)
        return user


class UsuarioUpdateSerializer(serializers.ModelSerializer):
    roles_ids = serializers.PrimaryKeyRelatedField(queryset=Role.objects.all(), many=True, required=False, allow_empty=False, write_only=True)
    role_id = serializers.PrimaryKeyRelatedField(
        queryset=Role.objects.all(),
        source="role",
        required=False,
        allow_null=False,
        error_messages={"does_not_exist": "Cargo não encontrado.", "null": "Selecione um cargo válido."},
    )
    profissional_id = serializers.PrimaryKeyRelatedField(
        queryset=Profissional.objects.all(),
        source="profissional",
        required=False,
        allow_null=True,
    )
    cpf = serializers.CharField(required=False)
    email = serializers.CharField(required=False)

    class Meta:
        model = Usuario
        fields = ["nome", "cpf", "email", "role_id", "roles_ids", "ativo", "profissional_id"]

    def validate_nome(self, value):
        try:
            return normalize_name(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc

    def validate_cpf(self, value):
        try:
            cpf = normalize_cpf(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc
        if Usuario.objects.filter(cpf=cpf).exclude(pk=self.instance.pk).exists():
            raise serializers.ValidationError("CPF já cadastrado.")
        return cpf

    def validate_email(self, value):
        try:
            email = normalize_email(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc
        if Usuario.objects.filter(email=email).exclude(pk=self.instance.pk).exists():
            raise serializers.ValidationError("E-mail já cadastrado.")
        return email

    def validate(self, attrs):
        request = self.context.get("request")
        actor = getattr(request, "user", None)
        if not actor or not actor.is_authenticated:
            return validar_cargos_usuario(self, attrs, self.instance)

        is_admin = bool(getattr(actor, "is_admin", False))

        if self.instance.is_admin and not is_admin:
            raise PermissionDenied("Apenas administradores podem alterar contas de administrador.")

        if "ativo" in attrs and attrs["ativo"] is False and self.instance.pk == actor.pk:
            raise serializers.ValidationError({"ativo": "Você não pode desativar sua própria conta."})

        if "role" in attrs and attrs["role"] != self.instance.role:
            if not is_admin:
                if self.instance.pk == actor.pk:
                    raise PermissionDenied("Você não pode alterar o próprio cargo.")
                if attrs["role"] and attrs["role"].nome.upper() in ADMIN_ROLE_NAMES:
                    raise PermissionDenied("Apenas administradores podem atribuir cargo de administrador.")

        cpf_changed = "cpf" in attrs and attrs["cpf"] != self.instance.cpf
        email_changed = "email" in attrs and attrs["email"] != self.instance.email
        if (cpf_changed or email_changed) and not is_admin:
            raise PermissionDenied("Apenas administradores podem alterar CPF ou e-mail de usuários.")

        return validar_cargos_usuario(self, attrs, self.instance)

    @transaction.atomic
    def update(self, instance, validated_data):
        cargos = validated_data.pop("roles_ids")
        cargos_changed = {r.pk for r in cargos} != set(instance.cargos_vinculados.values_list("id", flat=True))
        cpf_changed = "cpf" in validated_data and validated_data["cpf"] != instance.cpf
        email_changed = "email" in validated_data and validated_data["email"] != instance.email
        role_changed = "role" in validated_data and validated_data["role"] != instance.role
        deactivated = "ativo" in validated_data and not validated_data["ativo"] and instance.ativo

        for attr, val in validated_data.items():
            setattr(instance, attr, val)

        if cpf_changed or email_changed or role_changed or deactivated or cargos_changed:
            instance.token_version += 1

        instance.save()
        instance.roles.set(cargos)
        return instance


class AlterarSenhaSerializer(serializers.Serializer):
    senha_atual = serializers.CharField(min_length=6, max_length=72)
    nova_senha = serializers.CharField(min_length=6, max_length=72)

    def validate_nova_senha(self, value):
        return validate_password_length(value)


class NovaSenhaSerializer(serializers.Serializer):
    senha = serializers.CharField(min_length=6, max_length=72)

    def validate_senha(self, value):
        return validate_password_length(value)


class MedDocsTokenObtainPairSerializer(serializers.Serializer):
    identificador = serializers.CharField(required=False, allow_blank=True)
    username = serializers.CharField(required=False, allow_blank=True)
    email = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)

    @classmethod
    def get_token(cls, user: Usuario) -> RefreshToken:
        from apps.accounts.models import SessaoUsuario
        from apps.accounts.sessoes import gerar_tokens
        sessao = SessaoUsuario.objects.create(usuario=user, cargo_ativo=user.role)
        return gerar_tokens(user, sessao)

    def validate(self, attrs):
        raw_identifier = (
            attrs.get("identificador")
            or attrs.get("username")
            or attrs.get("email")
            or ""
        ).strip()
        password = attrs.get("password") or ""

        user = authenticate(
            request=self.context.get("request"),
            identificador=raw_identifier,
            password=password,
        )
        if not user or not user.ativo or (not user.role_id and not user.is_superuser):
            raise AuthenticationFailed("CPF/e-mail ou senha incorretos.")

        refresh = self.get_token(user)
        from apps.accounts.sessoes import resposta_tokens
        return resposta_tokens(user, refresh)
