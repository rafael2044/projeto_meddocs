from datetime import timedelta
from importlib import import_module

import pytest
from django.apps import apps
from django.utils import timezone

from apps.accounts.models import Permission, Role, Usuario
from apps.internacao.permissoes_escalas import PERMISSOES_ESCALAS
from apps.internacao.test_escala_maddox import contexto


def autenticar(client, usuario):
    client.force_authenticate(Usuario.objects.get(pk=usuario.pk))


def dados_escala(tipo):
    if tipo == "glasgow":
        return dict(abertura_ocular=4, resposta_verbal=5, resposta_motora=6, reatividade_pupilar=0)
    if tipo == "braden":
        return dict(percepcao_sensorial=4, umidade=4, atividade=4, mobilidade=4, nutricao=4, friccao_cisalhamento=3)
    if tipo == "news":
        return dict(frequencia_respiratoria=16, frequencia_cardiaca=80, pressao_sistolica=120, temperatura=36.5, nivel_consciencia=0)
    if tipo == "fugulin":
        return {campo: 1 for campo in ["estado_mental", "oxigenacao", "sinais_vitais", "motilidade", "deambulacao", "alimentacao", "cuidado_corporal", "eliminacoes", "terapeutica", "integridade_cutanea", "curativo", "tempo_curativo"]}
    return {"grau": 0, "data_hora_registro": (timezone.now() - timedelta(minutes=1)).isoformat()}


@pytest.mark.parametrize("tipo", ["glasgow", "braden", "news", "fugulin", "maddox"])
def test_pagina_e_operacoes_independentes_e_isoladas_por_escala(contexto, tipo):
    client, usuario, role, internacoes, _ = contexto
    role.permissoes.clear()
    url = f"/api/v1/internacoes/{internacoes[0].pk}/escalas-assistenciais/{tipo}"
    pagina = Permission.objects.get(nome=f"escala_{tipo}:pagina")
    ler = Permission.objects.get(nome=f"escala_{tipo}:ler")
    criar = Permission.objects.get(nome=f"escala_{tipo}:criar")
    role.permissoes.add(ler, criar)
    autenticar(client, usuario)
    assert client.get(url).status_code == 403
    assert client.post(url, dados_escala(tipo), format="json").status_code == 403
    role.permissoes.clear()
    role.permissoes.add(pagina)
    autenticar(client, usuario)
    assert client.get(url).status_code == 403
    assert client.post(url, dados_escala(tipo), format="json").status_code == 403
    role.permissoes.add(ler)
    autenticar(client, usuario)
    assert client.get(url).status_code == 200
    assert client.post(url, dados_escala(tipo), format="json").status_code == 403
    role.permissoes.remove(ler)
    role.permissoes.add(criar)
    autenticar(client, usuario)
    assert client.get(url).status_code == 403
    assert client.post(url, dados_escala(tipo), format="json").status_code == 201
    outra = "braden" if tipo != "braden" else "glasgow"
    outra_url = url.rsplit("/", 1)[0] + "/" + outra
    assert client.get(outra_url).status_code == 403
    assert client.post(outra_url, dados_escala(outra), format="json").status_code == 403


@pytest.mark.parametrize("tipo", ["glasgow", "braden", "news", "fugulin", "maddox"])
def test_permissoes_genericas_nao_liberam_acesso(contexto, tipo):
    client, usuario, role, internacoes, _ = contexto
    role.permissoes.clear()
    for acao in ("pagina", "ler", "criar"):
        perm, _ = Permission.objects.update_or_create(nome=f"escala_assistencial:{acao}", defaults={"ativo": True})
        role.permissoes.add(perm)
    autenticar(client, usuario)
    url = f"/api/v1/internacoes/{internacoes[0].pk}/escalas-assistenciais/{tipo}"
    assert client.get(url).status_code == 403
    assert client.post(url, dados_escala(tipo), format="json").status_code == 403


def test_catalogo_seed_e_migracao_sem_concessao_ampla_a_cargos(contexto):
    from apps.core.management.commands.seed_initial_data import DEFAULT_PERMISSIONS

    _, _, role, _, _ = contexto
    admin = Role.objects.create(nome="ADMINISTRADOR")
    import_module("apps.accounts.migrations.0006_permissoes_por_escala").cadastrar_permissoes(apps, None)
    nomes = {nome for nome, _ in PERMISSOES_ESCALAS}
    assert len(nomes) == 25
    assert set(Permission.objects.filter(nome__in=nomes, ativo=True).values_list("nome", flat=True)) == nomes
    assert nomes.issubset({nome for nome, _ in DEFAULT_PERMISSIONS})
    assert set(admin.permissoes.values_list("nome", flat=True)) == nomes
    assert not role.permissoes.filter(nome__startswith="escala_glasgow:").exists()
