from django.db import migrations


GRANULAR_PERMISSIONS = [
    ("role:gerenciar_permissoes", "Gerenciar permissões vinculadas a cargos"),
    ("usuario:gerenciar_permissoes", "Gerenciar permissões diretas de usuários"),
    ("usuario:resetar_senha", "Resetar senha de outros usuários"),
    ("sala_atendimento:ler", "Visualizar salas e consultórios"),
    ("sala_atendimento:criar", "Criar salas e consultórios"),
    ("sala_atendimento:atualizar", "Editar salas e consultórios"),
    ("sala_atendimento:excluir", "Excluir salas e consultórios"),
    ("modelo_laudo:ler", "Visualizar modelos de laudo"),
    ("modelo_laudo:criar", "Criar modelos de laudo"),
    ("modelo_laudo:atualizar", "Editar modelos de laudo"),
    ("modelo_laudo:excluir", "Excluir modelos de laudo"),
    ("internacao:transferir", "Transferir paciente de leito ou setor"),
    ("internacao:cancelar_alta", "Cancelar alta hospitalar"),
    ("prescricao:cancelar", "Cancelar prescrições ou itens de prescrição"),
    ("prescricao:suspender_tratamento", "Suspender tratamento antimicrobiano"),
    ("laudo_aih:cancelar", "Cancelar laudo de AIH"),
    ("inter_consulta:cancelar", "Cancelar interconsulta"),
    ("banco_sangue:bolsa:descartar", "Descartar bolsas de sangue"),
    ("banco_sangue:pedido:atender", "Atender pedidos de bolsa de sangue"),
    ("banco_sangue:pedido:cancelar", "Cancelar pedidos de bolsa de sangue"),
    ("nota_fiscal:cancelar", "Cancelar notas fiscais"),
    ("boleto:cancelar", "Cancelar boletos"),
    ("conta_pagar:gerenciar_recorrencias", "Gerenciar recorrências de contas a pagar"),
    ("conta_pagar:gerenciar_contratos", "Gerenciar contratos profissionais e apurações"),
    ("movimentacao_estoque:devolver", "Registrar devoluções de estoque"),
    ("configuracao:notificacoes", "Configurar credenciais de notificações"),
]


def seed_granular_permissions(apps, schema_editor):
    Permission = apps.get_model("accounts", "Permission")
    Role = apps.get_model("accounts", "Role")
    RolePermission = apps.get_model("accounts", "RolePermission")

    perms = []
    for nome, descricao in GRANULAR_PERMISSIONS:
        perm, _ = Permission.objects.get_or_create(
            nome=nome,
            defaults={"descricao": descricao},
        )
        perms.append(perm)

    admin_role = Role.objects.filter(nome="ADMINISTRADOR").first()
    if admin_role:
        for perm in perms:
            RolePermission.objects.get_or_create(role=admin_role, permission=perm)


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0002_setor_unificado"),
    ]

    operations = [
        migrations.RunPython(seed_granular_permissions, migrations.RunPython.noop),
    ]
