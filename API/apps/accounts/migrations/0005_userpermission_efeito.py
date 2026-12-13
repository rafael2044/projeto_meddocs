from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0004_permission_ativo"),
    ]

    operations = [
        migrations.AddField(
            model_name="userpermission",
            name="efeito",
            field=models.CharField(
                choices=[("ALLOW", "Permitir"), ("DENY", "Negar")],
                db_index=True,
                default="ALLOW",
                max_length=10,
            ),
        ),
        migrations.AlterField(
            model_name="userpermission",
            name="usuario",
            field=models.ForeignKey(
                db_column="usuario_id",
                on_delete=django.db.models.deletion.CASCADE,
                related_name="vinculos_permissoes",
                to="accounts.usuario",
            ),
        ),
    ]
