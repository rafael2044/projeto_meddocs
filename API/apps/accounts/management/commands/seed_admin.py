import getpass
import os
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.accounts.models import Permission, Role, Usuario
from apps.core.utils import normalize_cpf, normalize_email, normalize_name

DEFAULT_PERMISSIONS = [
    ("usuario:ler", "Visualizar usuários"),
    ("usuario:criar", "Criar usuários"),
    ("usuario:atualizar", "Atualizar usuários"),
    ("usuario:excluir", "Excluir usuários"),
    ("usuario:alterar_senha", "Alterar a própria senha"),
    ("usuario:resetar_senha", "Resetar senha de outros usuários"),
    ("usuario:gerenciar_permissoes", "Gerenciar permissões diretas de usuários"),
    ("role:ler", "Visualizar cargos"),
    ("role:criar", "Criar cargos"),
    ("role:atualizar", "Atualizar cargos"),
    ("role:gerenciar_permissoes", "Gerenciar permissões vinculadas a cargos"),
    ("role:excluir", "Excluir cargos"),
    ("permissao:ler", "Visualizar permissões"),
    ("permissao:criar", "Criar permissões"),
    ("permissao:atualizar", "Atualizar permissões"),
    ("permissao:excluir", "Excluir permissões"),
    ("auditoria:ler", "Visualizar logs de auditoria"),
    ("configuracao:ler", "Visualizar configurações da instituição"),
    ("configuracao:atualizar", "Atualizar configurações da instituição"),
    ("configuracao:notificacoes", "Configurar credenciais de notificações"),
    ("configuracao:testar", "Testar integrações de notificação"),
]


class Command(BaseCommand):
    help = "Inicializa as permissões base, o cargo ADMINISTRADOR e cria ou atualiza o administrador da instituição."

    def add_arguments(self, parser):
        parser.add_argument("--nome", default=os.getenv("SEED_ADMIN_NOME", "Administrador"))
        parser.add_argument("--cpf", required=True, help="CPF do administrador (11 dígitos)")
        parser.add_argument("--email", required=True, help="E-mail do administrador")
        parser.add_argument(
            "--password",
            default=os.getenv("SEED_ADMIN_PASSWORD"),
            help="Senha inicial (se omitida, será solicitada no terminal)",
        )
        parser.add_argument(
            "--require-password-change",
            action="store_true",
            help="Exigir redefinição de senha no primeiro login",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        try:
            nome = normalize_name(options["nome"])
            cpf = normalize_cpf(options["cpf"])
            email = normalize_email(options["email"])
        except ValueError as exc:
            raise CommandError(str(exc)) from exc

        password = options.get("password")
        if not password:
            password = getpass.getpass("Senha inicial do Administrador: ")
        if not 6 <= len(password.encode()) <= 72:
            raise CommandError("A senha deve ter entre 6 e 72 bytes.")

        perms = []
        for perm_nome, perm_desc in DEFAULT_PERMISSIONS:
            perm, _ = Permission.objects.get_or_create(
                nome=perm_nome,
                defaults={"descricao": perm_desc},
            )
            perms.append(perm)

        admin_role, _ = Role.objects.get_or_create(
            nome="ADMINISTRADOR",
            defaults={"descricao": "Administrador da Instituição"},
        )
        admin_role.permissoes.add(*perms)

        user = Usuario.objects.filter(cpf=cpf).first() or Usuario.objects.filter(email=email).first()
        if user:
            if (user.cpf and user.cpf != cpf) or (user.email and user.email != email):
                raise CommandError("CPF ou e-mail já vinculado a outra conta com identificadores diferentes.")
            user.nome = nome
            user.cpf = cpf
            user.email = email
            user.role = admin_role
            user.ativo = True
            user.is_staff = True
            user.is_superuser = True
            user.set_password(password)
            user.password_change_required = bool(options["require_password_change"])
            user.token_version += 1
            user.save()
            self.stdout.write(self.style.SUCCESS(f"Administrador atualizado com sucesso: {user.nome} ({user.email})"))
        else:
            user = Usuario.objects.create_user(
                cpf=cpf,
                email=email,
                nome=nome,
                password=password,
                role=admin_role,
                ativo=True,
                is_staff=True,
                is_superuser=True,
                password_change_required=bool(options["require_password_change"]),
            )
            self.stdout.write(self.style.SUCCESS(f"Administrador criado com sucesso: {user.nome} ({user.email})"))
