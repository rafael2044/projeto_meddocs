import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0002_setor_unificado"),
        ("financeiro", "0001_initial"),
    ]

    operations = [
        migrations.AlterField(
            model_name="recorrenciacontapagar",
            name="centro_custo",
            field=models.ForeignKey(
                db_column="centro_custo_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="+",
                to="accounts.setor",
            ),
        ),
        migrations.AlterField(
            model_name="contapagar",
            name="centro_custo",
            field=models.ForeignKey(
                db_column="centro_custo_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="contas_pagar",
                to="accounts.setor",
            ),
        ),
        migrations.AlterField(
            model_name="contapagarrateio",
            name="centro_custo",
            field=models.ForeignKey(
                db_column="centro_custo_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="+",
                to="accounts.setor",
            ),
        ),
        migrations.AlterField(
            model_name="contratoprofissional",
            name="centro_custo",
            field=models.ForeignKey(
                db_column="centro_custo_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="+",
                to="accounts.setor",
            ),
        ),
        migrations.DeleteModel(
            name="CentroCusto",
        ),
    ]
