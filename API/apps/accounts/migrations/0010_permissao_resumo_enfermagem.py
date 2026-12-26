from django.db import migrations


def cadastrar_permissao(apps, schema_editor):
    Permission = apps.get_model("accounts", "Permission")
    Role = apps.get_model("accounts", "Role")
    RolePermission = apps.get_model("accounts", "RolePermission")
    banco = schema_editor.connection.alias
    permissao, _ = Permission.objects.using(banco).update_or_create(
        nome="resumo_enfermagem:pagina",
        defaults={"descricao": "Acessar o menu Resumo da Enfermagem", "ativo": True},
    )
    for cargo in Role.objects.using(banco).filter(nome__in=["ADMINISTRADOR", "SUPERADMIN"]):
        RolePermission.objects.using(banco).get_or_create(role_id=cargo.pk, permission_id=permissao.pk)


class Migration(migrations.Migration):
    dependencies = [("accounts", "0009_permissoes_altas")]
    operations = [migrations.RunPython(cadastrar_permissao, migrations.RunPython.noop)]
