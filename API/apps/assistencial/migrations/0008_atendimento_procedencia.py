from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("assistencial", "0007_remove_atendimentoproduto_uq_atendimento_produto_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="atendimento",
            name="procedencia",
            field=models.CharField(
                choices=[
                    ("CORPO_BOMBEIRO", "Corpo de Bombeiro"),
                    ("DEFESA_CIVIL", "Defesa Civil"),
                    ("MEIOS_PROPRIOS", "Meios próprios"),
                    ("POLICIA", "Polícia"),
                    ("RESGATE", "Resgate"),
                    ("RESIDENCIA", "Residência"),
                ],
                max_length=20,
                null=True,
            ),
        ),
    ]
