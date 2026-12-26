from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models
import uuid
from apps.core.utils import normalize_cpf, normalize_email, normalize_name


ADMIN_ROLE_NAMES = frozenset({"ADMINISTRADOR", "SUPERADMIN"})


class Permission(models.Model):
    nome = models.CharField(max_length=100, unique=True, db_index=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True, db_index=True)

    class Meta:
        db_table = "permissions"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class Role(models.Model):
    nome = models.CharField(max_length=50, unique=True, db_index=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    permissoes = models.ManyToManyField(
        Permission,
        through="RolePermission",
        related_name="roles",
        blank=True,
    )

    class Meta:
        db_table = "roles"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class RolePermission(models.Model):
    role = models.ForeignKey(Role, on_delete=models.CASCADE, db_column="role_id")
    permission = models.ForeignKey(Permission, on_delete=models.CASCADE, db_column="permission_id")

    class Meta:
        db_table = "role_permissions"
        constraints = [
            models.UniqueConstraint(fields=["role", "permission"], name="uq_role_permission"),
        ]


class EfeitoPermissao(models.TextChoices):
    ALLOW = "ALLOW", "Permitir"
    DENY = "DENY", "Negar"


class UserPermission(models.Model):
    usuario = models.ForeignKey(
        "accounts.Usuario",
        on_delete=models.CASCADE,
        db_column="usuario_id",
        related_name="vinculos_permissoes",
    )
    permission = models.ForeignKey(Permission, on_delete=models.CASCADE, db_column="permission_id")
    efeito = models.CharField(
        max_length=10,
        choices=EfeitoPermissao.choices,
        default=EfeitoPermissao.ALLOW,
        db_index=True,
    )

    class Meta:
        db_table = "user_permissions"
        constraints = [
            models.UniqueConstraint(fields=["usuario", "permission"], name="uq_user_permission"),
        ]


class Conselho(models.Model):
    nome = models.CharField(max_length=100, unique=True, db_index=True)
    sigla = models.CharField(max_length=20)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "conselhos"
        ordering = ["nome"]

    def __str__(self):
        return f"{self.sigla} - {self.nome}"


class Especialidade(models.Model):
    nome = models.CharField(max_length=100, unique=True, db_index=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "especialidades"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class TipoProfissional(models.TextChoices):
    MEDICO = "MEDICO", "MEDICO"
    NAO_MEDICO = "NAO_MEDICO", "NAO_MEDICO"


class NivelProfissional(models.TextChoices):
    TECNICO = "TECNICO", "TECNICO"
    SUPERIOR = "SUPERIOR", "SUPERIOR"


class Profissional(models.Model):
    nome = models.CharField(max_length=100)
    registro_conselho = models.CharField(max_length=50, db_index=True)
    cpf = models.CharField(max_length=11, unique=True, db_index=True)
    cartao_sus = models.CharField(max_length=15, unique=True, db_index=True, null=True, blank=True)
    telefone = models.CharField(max_length=20, null=True, blank=True)
    email = models.EmailField(max_length=100, null=True, blank=True)
    tipo_de_profissional = models.CharField(
        max_length=20,
        choices=TipoProfissional.choices,
        default=TipoProfissional.NAO_MEDICO,
    )
    nivel_profissional = models.CharField(
        max_length=20,
        choices=NivelProfissional.choices,
        default=NivelProfissional.SUPERIOR,
    )
    conselho = models.ForeignKey(
        Conselho,
        on_delete=models.PROTECT,
        db_column="conselho_id",
        related_name="profissionais",
    )
    especialidades_m2m = models.ManyToManyField(
        Especialidade,
        through="ProfissionalEspecialidade",
        related_name="profissionais",
        blank=True,
    )
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "profissionais"
        ordering = ["nome", "id"]

    def __str__(self):
        return f"{self.nome} ({self.registro_conselho})"

    @property
    def especialidades(self):
        return [v.especialidade for v in self.especialidades_vinculadas.select_related("especialidade").all()]


class ProfissionalEspecialidade(models.Model):
    profissional = models.ForeignKey(
        Profissional,
        on_delete=models.CASCADE,
        db_column="profissional_id",
        related_name="especialidades_vinculadas",
    )
    especialidade = models.ForeignKey(
        Especialidade,
        on_delete=models.CASCADE,
        db_column="especialidade_id",
        related_name="profissionais_vinculados",
    )
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "profissional_especialidade"
        constraints = [
            models.UniqueConstraint(
                fields=["profissional", "especialidade"],
                name="uq_profissional_especialidade",
            ),
        ]


class Setor(models.Model):
    nome = models.CharField(max_length=100, unique=True)
    descricao = models.CharField(max_length=255, null=True, blank=True)
    ativo = models.BooleanField(default=True)
    is_centro_de_custo = models.BooleanField(default=False, db_index=True)
    possui_leitos = models.BooleanField(default=False, db_index=True)
    capacidade_leitos = models.IntegerField(default=0)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    class Meta:
        db_table = "setores"
        ordering = ["nome"]

    def __str__(self):
        return self.nome

    @property
    def total_leitos(self) -> int:
        if hasattr(self, "_prefetched_objects_cache") and "leitos" in self._prefetched_objects_cache:
            return len(self.leitos.all())
        return self.leitos.count()

    @property
    def leitos_disponiveis(self) -> int:
        if hasattr(self, "_prefetched_objects_cache") and "leitos" in self._prefetched_objects_cache:
            return sum(1 for leito in self.leitos.all() if leito.disponivel)
        return sum(1 for leito in self.leitos.select_related("status").all() if leito.disponivel)


class UsuarioManager(BaseUserManager):
    def create_user(self, cpf: str, email: str, nome: str, password: str | None = None, **extra_fields):
        cpf_norm = normalize_cpf(cpf)
        email_norm = normalize_email(email)
        nome_norm = normalize_name(nome)

        user = self.model(cpf=cpf_norm, email=email_norm, nome=nome_norm, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, cpf: str, email: str, nome: str = "Administrador", password: str | None = None, **extra_fields):
        extra_fields.setdefault("ativo", True)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("password_change_required", False)

        role, _ = Role.objects.get_or_create(
            nome="ADMINISTRADOR",
            defaults={"descricao": "Administrador da Instituição"},
        )
        extra_fields.setdefault("role", role)
        return self.create_user(cpf=cpf, email=email, nome=nome, password=password, **extra_fields)


class Usuario(AbstractBaseUser, PermissionsMixin):
    roles = models.ManyToManyField(Role, related_name="usuarios_vinculados", blank=True)
    nome = models.CharField(max_length=150, db_index=True)
    cpf = models.CharField(max_length=11, unique=True, db_index=True, null=True, blank=True)
    email = models.EmailField(max_length=254, unique=True, db_index=True, null=True, blank=True)
    role = models.ForeignKey(
        Role,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        db_column="role_id",
        related_name="usuarios",
    )
    ativo = models.BooleanField(default=True)
    profissional = models.OneToOneField(
        Profissional,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="profissional_id",
        related_name="usuario",
    )
    token_version = models.IntegerField(default=0)
    password_change_required = models.BooleanField(default=False)

    is_staff = models.BooleanField(default=False)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True, null=True)

    permissoes_diretas = models.ManyToManyField(
        Permission,
        through=UserPermission,
        related_name="usuarios_diretos",
        blank=True,
    )

    objects = UsuarioManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["cpf", "nome"]

    class Meta:
        db_table = "usuarios"
        ordering = ["nome", "id"]

    def __str__(self):
        return f"{self.nome} ({self.email or self.cpf})"

    @property
    def is_active(self) -> bool:
        return bool(self.ativo)

    @is_active.setter
    def is_active(self, value: bool):
        self.ativo = bool(value)

    @property
    def is_admin(self) -> bool:
        if hasattr(self, "_cargo_ativo"):
            return bool(self._cargo_ativo and self._cargo_ativo.nome.upper() in ADMIN_ROLE_NAMES)
        return bool(self.is_superuser or (self.role and self.role.nome.upper() in ADMIN_ROLE_NAMES))

    @property
    def cargos_vinculados(self):
        return Role.objects.filter(models.Q(usuarios_vinculados=self) | models.Q(pk=self.role_id)).distinct().order_by("nome", "id")

    @property
    def possui_cargo_administrativo(self):
        return self.is_superuser or any(cargo.nome.upper() in ADMIN_ROLE_NAMES for cargo in self.cargos_vinculados)

    def possui_cargo(self, role_id):
        return bool(role_id and (role_id == self.role_id or self.roles.filter(pk=role_id).exists()))

    def invalidate_permissions_cache(self) -> None:
        self.__dict__.pop("_cached_todas_permissoes", None)
        self.__dict__.pop("_cached_permissoes_sessao", None)

    @property
    def todas_permissoes(self) -> list[str]:
        """Mescla permissões ativas do cargo com exceções ALLOW/DENY do usuário (com cache por instância)."""
        if hasattr(self, "_cargo_ativo"):
            if "_cached_permissoes_sessao" not in self.__dict__:
                herdadas = {p.nome for p in self._cargo_ativo.permissoes.all() if p.ativo} if self._cargo_ativo else set()
                # Uma restrição direta pode retirar acesso; permissões ALLOW não ampliam o cargo ativo.
                negadas = {v.permission.nome for v in self.vinculos_permissoes.select_related("permission").all() if v.efeito == EfeitoPermissao.DENY and v.permission.ativo}
                self._cached_permissoes_sessao = sorted(herdadas - negadas)
            return self._cached_permissoes_sessao
        cached = self.__dict__.get("_cached_todas_permissoes")
        if cached is not None:
            return cached

        permissoes_da_role = (
            {p.nome for p in self.role.permissoes.all() if p.ativo} if self.role_id else set()
        )
        allow_perms: set[str] = set()
        deny_perms: set[str] = set()
        if (
            hasattr(self, "_prefetched_objects_cache")
            and "vinculos_permissoes" in self._prefetched_objects_cache
        ):
            vinculos = self.vinculos_permissoes.all()
        else:
            vinculos = self.vinculos_permissoes.select_related("permission").all()

        for vinculo in vinculos:
            perm = vinculo.permission
            if not perm.ativo:
                continue
            if vinculo.efeito == EfeitoPermissao.DENY:
                deny_perms.add(perm.nome)
            else:
                allow_perms.add(perm.nome)

        resultado = sorted((permissoes_da_role | allow_perms) - deny_perms)
        self._cached_todas_permissoes = resultado
        return resultado

    def has_meddocs_permission(self, permission_name: str) -> bool:
        if not self.ativo:
            return False
        if self.is_admin:
            return True
        return permission_name in self.todas_permissoes


class SessaoUsuario(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name="sessoes")
    cargo_ativo = models.ForeignKey(Role, on_delete=models.SET_NULL, null=True, related_name="sessoes_ativas")
    versao = models.PositiveIntegerField(default=1)
    revogada = models.BooleanField(default=False)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sessoes_usuarios"
