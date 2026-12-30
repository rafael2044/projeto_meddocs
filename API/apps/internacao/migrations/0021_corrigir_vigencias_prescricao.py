from django.db import migrations
from django.utils import timezone


def corrigir_historico(apps, schema_editor):
    Prescricao = apps.get_model("internacao", "Prescricao")
    Log = apps.get_model("core", "LogAuditoria")
    banco = schema_editor.connection.alias
    agora = timezone.now()
    qs = Prescricao.objects.using(banco).filter(internacao_id__isnull=False, vigencia_fim__lte=agora)
    candidatas = list(qs.filter(status="SUBSTITUIDA", tipo__in=["ATUAL", "FUTURA"]))
    sucessoras = {}
    for p in Prescricao.objects.using(banco).filter(prescricao_origem_id__in=[p.pk for p in candidatas]):
        sucessoras.setdefault(p.prescricao_origem_id, []).append(p)
    corrigir = list(qs.filter(status="ATIVA"))
    for anterior in candidatas:
        posteriores = sucessoras.get(anterior.pk, [])
        # Não inferir dados ausentes e não desfazer substituições dentro da vigência.
        if not anterior.vigencia_inicio or anterior.vigencia_inicio >= anterior.vigencia_fim:
            continue
        if posteriores and all(
            p.internacao_id == anterior.internacao_id and p.tipo in ("ATUAL", "FUTURA")
            and p.atendimento_id == anterior.atendimento_id
            and p.vigencia_inicio is not None and p.vigencia_fim is not None
            and p.vigencia_inicio < p.vigencia_fim
            and p.vigencia_inicio >= anterior.vigencia_fim
            for p in posteriores
        ):
            corrigir.append(anterior)
    for p in corrigir:
        if p.vigencia_inicio is None or p.vigencia_inicio >= p.vigencia_fim:
            continue
        alteradas = Prescricao.objects.using(banco).filter(pk=p.pk, status=p.status).update(status="EXPIRADA", atualizado_em=agora)
        if alteradas:
            Log.objects.using(banco).create(
                entidade="prescricoes", entidade_id=p.pk, acao="UPDATE",
                dados_antes={"status": p.status},
                dados_depois={"status": "EXPIRADA", "_origem_correcao": "0021_corrigir_vigencias_prescricao"},
                campos_alterados=["status"],
            )


class Migration(migrations.Migration):
    dependencies = [
        ("internacao", "0020_inalador_modalidade"),
        ("core", "0003_logauditoria_cargo_id_logauditoria_cargo_nome"),
    ]
    operations = [migrations.RunPython(corrigir_historico, migrations.RunPython.noop)]
