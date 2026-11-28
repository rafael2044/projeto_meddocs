from django.db import migrations


def criar_permissao_pedido_estoque_devolver(apps, schema_editor):
    Permission = apps.get_model("accounts", "Permission")
    Role = apps.get_model("accounts", "Role")
    RolePermission = apps.get_model("accounts", "RolePermission")

    perm, _ = Permission.objects.get_or_create(
        nome="pedido_estoque:devolver",
        defaults={"descricao": "Registrar devolução de pedidos de estoque"},
    )

    perm_finalizar = Permission.objects.filter(nome="pedido_estoque:finalizar").first()
    role_ids = set(Role.objects.filter(nome__iexact="ADMIN").values_list("id", flat=True))
    if perm_finalizar:
        role_ids.update(
            RolePermission.objects.filter(permission_id=perm_finalizar.id).values_list("role_id", flat=True)
        )

    for role_id in role_ids:
        RolePermission.objects.get_or_create(role_id=role_id, permission_id=perm.id)


def remover_permissao_pedido_estoque_devolver(apps, schema_editor):
    Permission = apps.get_model("accounts", "Permission")
    Permission.objects.filter(nome="pedido_estoque:devolver").delete()


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_initial"),
        ("estoque", "0004_movimentacao_observacao_e_permissao_devolver"),
    ]

    operations = [
        migrations.RunPython(
            criar_permissao_pedido_estoque_devolver,
            remover_permissao_pedido_estoque_devolver,
        ),
    ]
