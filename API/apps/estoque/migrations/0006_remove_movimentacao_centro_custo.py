from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("estoque", "0005_permissao_pedido_estoque_devolver"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="movimentacaoestoque",
            name="centro_custo_id",
        ),
    ]
