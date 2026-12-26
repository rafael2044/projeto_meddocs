from django.db import migrations


def cadastrar_permissoes(apps, schema_editor):
    Permission = apps.get_model("accounts", "Permission")
    Role = apps.get_model("accounts", "Role")
    RolePermission = apps.get_model("accounts", "RolePermission")
    escalas = {"glasgow": "Glasgow", "braden": "Braden", "news": "NEWS", "fugulin": "Fugulin", "maddox": "Maddox"}
    acoes = {"pagina": "Acessar o modal da escala de", "ler": "Consultar registros da escala de", "criar": "Registrar avaliações da escala de", "atualizar": "Atualizar registros da escala de", "excluir": "Excluir registros da escala de"}
    admins = Role.objects.filter(nome__in=["ADMINISTRADOR", "SUPERADMIN"])
    for escala, nome in escalas.items():
        for acao, descricao in acoes.items():
            permissao, _ = Permission.objects.get_or_create(nome=f"escala_{escala}:{acao}", defaults={"descricao": f"{descricao} {nome}"})
            for admin in admins:
                RolePermission.objects.get_or_create(role=admin, permission=permissao)
    # Preserva os vínculos antigos para auditoria, mas eles não concedem acesso às escalas.
    Permission.objects.filter(nome__in=["escala_assistencial:pagina", "escala_assistencial:ler", "escala_assistencial:criar"]).update(ativo=False)


class Migration(migrations.Migration):
    dependencies = [("accounts", "0005_userpermission_efeito")]
    operations = [migrations.RunPython(cadastrar_permissoes, migrations.RunPython.noop)]
