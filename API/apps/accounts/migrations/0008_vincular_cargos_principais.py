from django.db import migrations


def vincular_principais(apps, schema_editor):
    Usuario = apps.get_model("accounts", "Usuario")
    Vinculo = Usuario.roles.through
    Vinculo.objects.bulk_create(
        [Vinculo(usuario_id=usuario.pk, role_id=usuario.role_id) for usuario in Usuario.objects.exclude(role_id=None).iterator()],
        ignore_conflicts=True,
    )


class Migration(migrations.Migration):
    dependencies = [("accounts", "0007_usuario_roles_sessaousuario")]
    operations = [migrations.RunPython(vincular_principais, migrations.RunPython.noop)]
