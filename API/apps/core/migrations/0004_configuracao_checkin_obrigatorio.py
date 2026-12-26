from django.db import migrations


def cadastrar_configuracao(apps, schema_editor):
    Configuracao = apps.get_model("core", "Configuracao")
    Configuracao.objects.using(schema_editor.connection.alias).get_or_create(
        chave="checkin_obrigatorio",
        defaults={"valor": "true", "descricao": "Exigir check-in antes da abertura de fichas agendadas de atendimento e exame (true/false)"},
    )


class Migration(migrations.Migration):
    dependencies = [("core", "0003_logauditoria_cargo_id_logauditoria_cargo_nome")]
    operations = [migrations.RunPython(cadastrar_configuracao, migrations.RunPython.noop)]
