from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0003_granular_permissions"),
    ]

    operations = [
        migrations.AddField(
            model_name="permission",
            name="ativo",
            field=models.BooleanField(db_index=True, default=True),
        ),
    ]
