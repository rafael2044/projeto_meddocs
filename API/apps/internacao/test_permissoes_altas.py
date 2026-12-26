from importlib import import_module

import pytest
from django.apps import apps
from django.utils import timezone

from apps.accounts.models import Permission, Role
from apps.internacao.models import StatusInternacao
from apps.internacao.permissoes_altas import PERMISSOES_ALTAS
from apps.internacao.test_escala_maddox import contexto


def permitir(usuario, role, *nomes):
    role.permissoes.clear()
    for nome in nomes:
        perm, _ = Permission.objects.update_or_create(nome=nome, defaults={"ativo": True})
        role.permissoes.add(perm)
    usuario.invalidate_permissions_cache()


def test_alta_medica_exige_pagina_e_operacao_sem_liberar_hospitalar(contexto):
    client, usuario, role, internacoes, _ = contexto
    url = f"/api/v1/internacoes/{internacoes[0].pk}"
    permitir(usuario, role, "alta_medica:criar", "alta_medica:ler")
    assert client.get(url + "/alta/").status_code == 403
    assert client.post(url + "/alta/", {}, format="json").status_code == 403
    permitir(usuario, role, "alta_medica:pagina")
    assert client.get(url + "/alta/").status_code == 403
    assert client.post(url + "/alta/", {}, format="json").status_code == 403
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:ler")
    assert client.get(url + "/alta/").status_code == 200
    assert client.post(url + "/alta/", {}, format="json").status_code == 403
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:criar")
    response = client.post(url + "/alta/", {"resumo_alta": "Resumo clínico"}, format="json")
    assert response.status_code == 200, response.data
    assert response.data["data_alta_medica"] is not None
    assert response.data["status"] == "ATIVA"
    assert client.get(url + "/alta/").status_code == 403
    assert client.post(url + "/alta-hospitalar/", {"data_alta": timezone.now().isoformat()}, format="json").status_code == 403


def test_alta_hospitalar_leitura_confirmacao_e_cancelamento_independentes(contexto):
    client, usuario, role, internacoes, _ = contexto
    internacoes[1].delete()
    internacao = internacoes[0]
    internacao.data_alta_medica = timezone.now()
    internacao.save(update_fields=["data_alta_medica"])
    url = f"/api/v1/internacoes/{internacao.pk}"
    permitir(usuario, role, "alta_hospitalar:ler", "alta_hospitalar:criar", "alta_hospitalar:excluir")
    assert client.get("/api/v1/internacoes/altas/").status_code == 403
    assert client.post(url + "/alta-hospitalar/", {"data_alta": timezone.now().isoformat()}, format="json").status_code == 403
    permitir(usuario, role, "alta_hospitalar:pagina", "alta_hospitalar:ler")
    assert client.get("/api/v1/internacoes/altas/").data["total"] == 1
    assert client.post(url + "/alta-hospitalar/", {"data_alta": timezone.now().isoformat()}, format="json").status_code == 403
    permitir(usuario, role, "alta_hospitalar:pagina", "alta_hospitalar:criar")
    response = client.post(url + "/alta-hospitalar/", {"data_alta": timezone.now().isoformat()}, format="json")
    assert response.status_code == 200, response.data
    assert response.data["status"] == "ALTA"
    assert client.post(url + "/cancelar-alta-hospitalar/", {"motivo": "Correção"}, format="json").status_code == 403
    permitir(usuario, role, "alta_hospitalar:pagina", "alta_hospitalar:excluir")
    response = client.post(url + "/cancelar-alta-hospitalar/", {"motivo": "Correção"}, format="json")
    assert response.status_code == 200, response.data
    assert response.data["status"] == "ATIVA"
    assert response.data["data_alta"] is None
    assert client.get(url + "/alta/").status_code == 403


@pytest.mark.parametrize("operacao", ["alta", "alta-hospitalar", "cancelar-alta-hospitalar", "altas"])
def test_permissoes_legadas_nao_autorizam_altas(contexto, operacao):
    client, usuario, role, internacoes, _ = contexto
    permitir(usuario, role, "internacao:ler", "internacao:atualizar", "internacao:realizar_alta", "internacao:cancelar_alta")
    if operacao == "altas":
        response = client.get("/api/v1/internacoes/altas/")
    else:
        response = client.post(f"/api/v1/internacoes/{internacoes[0].pk}/{operacao}/", {}, format="json")
    assert response.status_code == 403


@pytest.mark.parametrize("dados", [
    {"data_alta_medica": timezone.now().isoformat()}, {"data_alta": timezone.now().isoformat()},
    {"status": "ALTA"}, {"status": "OBITO"}, {"resumo_alta": "Alteração"}, {"data_alta_medica": None},
])
def test_edicao_generica_nao_contorna_fluxos_de_alta(contexto, dados):
    client, usuario, role, internacoes, _ = contexto
    permitir(usuario, role, "internacao:atualizar")
    response = client.patch(f"/api/v1/internacoes/{internacoes[0].pk}/", dados, format="json")
    assert response.status_code == 400, response.data
    internacoes[0].refresh_from_db()
    assert internacoes[0].status == StatusInternacao.ATIVA
    assert internacoes[0].data_alta_medica is None


def test_catalogo_contem_dez_permissoes_sem_ampliar_cargos_existentes(contexto):
    from apps.core.management.commands.seed_initial_data import DEFAULT_PERMISSIONS

    _, _, role, _, _ = contexto
    admin = Role.objects.create(nome="ADMINISTRADOR")
    import_module("apps.accounts.migrations.0009_permissoes_altas").cadastrar_permissoes(apps, None)
    nomes = {nome for nome, _ in PERMISSOES_ALTAS}
    assert len(nomes) == 10
    assert set(Permission.objects.filter(nome__in=nomes, ativo=True).values_list("nome", flat=True)) == nomes
    assert nomes.issubset({nome for nome, _ in DEFAULT_PERMISSIONS})
    assert nomes.issubset(set(admin.permissoes.values_list("nome", flat=True)))
    assert not role.permissoes.filter(nome__in=nomes).exists()


def test_consulta_generica_nao_expoe_resumo_medico_sem_permissao(contexto):
    client, usuario, role, internacoes, _ = contexto
    internacao = internacoes[0]
    internacao.diagnostico_alta = "Diagnóstico reservado"
    internacao.resumo_alta = "Resumo reservado"
    internacao.orientacoes_alta = "Orientações reservadas"
    internacao.data_alta_medica = timezone.now()
    internacao.save()
    url = f"/api/v1/internacoes/{internacao.pk}/"
    permitir(usuario, role, "internacao:ler", "alta_hospitalar:pagina", "alta_hospitalar:ler")
    detalhe = client.get(url)
    assert detalhe.status_code == 200
    listado = next(item for item in client.get("/api/v1/internacoes/").data["dados"] if item["id"] == internacao.pk)
    for campo in ("diagnostico_alta", "resumo_alta", "orientacoes_alta"):
        assert detalhe.data[campo] is None
        assert listado[campo] is None
    assert client.get("/api/v1/internacoes/altas/").data["dados"][0]["diagnostico_alta"] is None
    permitir(usuario, role, "internacao:ler", "alta_medica:pagina", "alta_medica:ler")
    assert client.get(url).data["resumo_alta"] == "Resumo reservado"
    assert client.get(url + "alta/").data["diagnostico_alta"] == "Diagnóstico reservado"
