import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0002_setor_unificado"),
        ("internacao", "0007_prescricao_dispensacao_status"),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name="quarto",
            name="uq_quartos_enfermaria_nome",
        ),
        migrations.RenameField(
            model_name="quarto",
            old_name="enfermaria",
            new_name="setor",
        ),
        migrations.AlterField(
            model_name="quarto",
            name="setor",
            field=models.ForeignKey(
                db_column="setor_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="quartos",
                to="accounts.setor",
            ),
        ),
        migrations.AddConstraint(
            model_name="quarto",
            constraint=models.UniqueConstraint(
                fields=("setor", "nome"),
                name="uq_quartos_setor_nome",
            ),
        ),
        migrations.RenameField(
            model_name="leito",
            old_name="enfermaria",
            new_name="setor",
        ),
        migrations.AlterField(
            model_name="leito",
            name="setor",
            field=models.ForeignKey(
                db_column="setor_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="leitos",
                to="accounts.setor",
            ),
        ),
        migrations.RenameField(
            model_name="internacao",
            old_name="enfermaria",
            new_name="setor",
        ),
        migrations.AlterField(
            model_name="internacao",
            name="setor",
            field=models.ForeignKey(
                db_column="setor_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="internacoes",
                to="accounts.setor",
            ),
        ),
        migrations.RenameField(
            model_name="transferencialeito",
            old_name="enfermaria_origem",
            new_name="setor_origem",
        ),
        migrations.AlterField(
            model_name="transferencialeito",
            name="setor_origem",
            field=models.ForeignKey(
                db_column="setor_origem_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="+",
                to="accounts.setor",
            ),
        ),
        migrations.RenameField(
            model_name="transferencialeito",
            old_name="enfermaria_destino",
            new_name="setor_destino",
        ),
        migrations.AlterField(
            model_name="transferencialeito",
            name="setor_destino",
            field=models.ForeignKey(
                db_column="setor_destino_id",
                on_delete=django.db.models.deletion.RESTRICT,
                related_name="+",
                to="accounts.setor",
            ),
        ),
        migrations.DeleteModel(
            name="Enfermaria",
        ),
    ]
