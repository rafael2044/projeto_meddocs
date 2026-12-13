from decimal import Decimal

from django.db import migrations


def migrar_unidade_e_saldos(apps, schema_editor):
    Produto = apps.get_model("estoque", "Produto")
    SaldoEstoque = apps.get_model("estoque", "SaldoEstoque")
    MovimentacaoEstoqueItem = apps.get_model("estoque", "MovimentacaoEstoqueItem")

    for produto in Produto.objects.all().iterator():
        alterado = False
        fator = produto.fator_conversao if produto.fator_conversao and produto.fator_conversao > 0 else Decimal("1.0")

        if produto.unidade_dispensacao_rel_id and produto.unidade_id != produto.unidade_dispensacao_rel_id:
            produto.unidade_id = produto.unidade_dispensacao_rel_id
            alterado = True

        if fator != Decimal("1.0"):
            if produto.valor_unitario:
                produto.valor_unitario = produto.valor_unitario / fator
                alterado = True

            for saldo in SaldoEstoque.objects.filter(produto_id=produto.id).iterator():
                saldo.quantidade = saldo.quantidade * fator
                saldo.custo_medio = saldo.custo_medio / fator
                saldo.save(update_fields=["quantidade", "custo_medio"])

            for item in MovimentacaoEstoqueItem.objects.filter(
                produto_id=produto.id,
                movimentacao__tipo="ENTRADA",
            ).iterator():
                item.quantidade = item.quantidade * fator
                item.valor_unitario = item.valor_unitario / fator
                item.save(update_fields=["quantidade", "valor_unitario"])

        if alterado:
            produto.save(update_fields=["unidade_id", "valor_unitario"])


class Migration(migrations.Migration):
    dependencies = [
        ("estoque", "0008_medicamento_avisos_clinicos_and_more"),
    ]

    operations = [
        migrations.RunPython(migrar_unidade_e_saldos, migrations.RunPython.noop),
        migrations.RemoveField(
            model_name="produto",
            name="fator_conversao",
        ),
        migrations.RemoveField(
            model_name="produto",
            name="unidade_dispensacao_rel",
        ),
    ]
