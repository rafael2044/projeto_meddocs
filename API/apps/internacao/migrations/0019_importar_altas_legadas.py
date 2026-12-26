from django.db import migrations


def importar_altas(apps, schema_editor):
    Internacao = apps.get_model("internacao", "Internacao")
    RegistroAlta = apps.get_model("internacao", "RegistroAlta")
    banco = schema_editor.connection.alias
    registros = RegistroAlta.objects.using(banco)
    for internacao in Internacao.objects.using(banco).select_related("cid_alta", "alta_cancelada_por").iterator():
        if internacao.data_alta_medica:
            registros.get_or_create(
                internacao_id=internacao.pk, tipo="MEDICA", cancelado_em=None,
                defaults={
                    "legado": True, "registrado_em": None,
                    "data_efetiva": internacao.data_alta_medica,
                    "cid_codigo": internacao.cid_alta.codigo if internacao.cid_alta_id else "",
                    "diagnostico": internacao.diagnostico_alta or "",
                    "resumo": internacao.resumo_alta or "",
                    "orientacoes": internacao.orientacoes_alta or "",
                    "condicao": internacao.condicao_alta or "",
                },
            )
        if internacao.alta_cancelada_em:
            # A data original da saída cancelada já foi apagada pelo fluxo antigo.
            # Não atribuir à alta anterior a data de uma saída posterior.
            registros.get_or_create(
                internacao_id=internacao.pk, tipo="HOSPITALAR", cancelado_em=internacao.alta_cancelada_em,
                defaults={
                    "legado": True, "registrado_em": None, "data_efetiva": None,
                    "cancelado_por_id": internacao.alta_cancelada_por_id,
                    "cancelado_por_nome": internacao.alta_cancelada_por.nome if internacao.alta_cancelada_por_id else "",
                    "motivo_cancelamento": internacao.motivo_cancelamento_alta or "",
                },
            )
        if internacao.data_alta:
            registros.get_or_create(
                internacao_id=internacao.pk, tipo="HOSPITALAR", cancelado_em=None,
                defaults={"legado": True, "registrado_em": None, "data_efetiva": internacao.data_alta, "condicao": internacao.condicao_alta or ""},
            )


class Migration(migrations.Migration):
    dependencies = [("internacao", "0018_registro_alta")]
    operations = [migrations.RunPython(importar_altas, migrations.RunPython.noop)]
