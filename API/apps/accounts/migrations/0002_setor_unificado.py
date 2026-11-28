from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="setor",
            name="centro_custo_id",
        ),
        migrations.AddField(
            model_name="setor",
            name="is_centro_de_custo",
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name="setor",
            name="possui_leitos",
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name="setor",
            name="capacidade_leitos",
            field=models.IntegerField(default=0),
        ),
    ]
