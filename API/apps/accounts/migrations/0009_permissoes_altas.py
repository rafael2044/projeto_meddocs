from django.db import migrations


def cadastrar_permissoes(apps, schema_editor):
    Permission = apps.get_model("accounts", "Permission")
    Role = apps.get_model("accounts", "Role")
    RolePermission = apps.get_model("accounts", "RolePermission")
    tipos = {"alta_medica": "alta médica", "alta_hospitalar": "alta hospitalar"}
    acoes = {"pagina": "Acessar página/modal de", "ler": "Consultar", "criar": "Registrar", "atualizar": "Atualizar", "excluir": "Cancelar/excluir"}
    for tipo, nome in tipos.items():
        for acao, descricao in acoes.items():
            permissao, _ = Permission.objects.get_or_create(nome=f"{tipo}:{acao}", defaults={"descricao": f"{descricao} {nome}"})
            for admin in Role.objects.filter(nome__in=["ADMINISTRADOR", "SUPERADMIN"]):
                RolePermission.objects.get_or_create(role=admin, permission=permissao)
    Permission.objects.filter(nome__in=["internacao:realizar_alta", "internacao:cancelar_alta"]).update(ativo=False)


class Migration(migrations.Migration):
    dependencies = [("accounts", "0008_vincular_cargos_principais")]
    operations = [migrations.RunPython(cadastrar_permissoes, migrations.RunPython.noop)]
