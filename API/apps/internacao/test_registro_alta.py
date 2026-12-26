from importlib import import_module
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.db import IntegrityError, connection, transaction
from django.db.models.deletion import ProtectedError
from django.utils import timezone

from apps.accounts.models import Role
from apps.internacao.models import RegistroAlta
from apps.internacao.test_escala_maddox import contexto
from apps.internacao.test_permissoes_altas import permitir


def test_grava_autoria_cargo_ativo_e_snapshot_medico(contexto):
    client, usuario, role, internacoes, _ = contexto
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:criar")
    ativo = Role.objects.create(nome="CARGO_ATIVO_ALTA")
    ativo.permissoes.set(role.permissoes.all())
    usuario._cargo_ativo = ativo
    usuario.invalidate_permissions_cache()
    url = f"/api/v1/internacoes/{internacoes[0].pk}/alta/"
    resposta = client.post(url, {"diagnostico_alta": "Diagnóstico inicial", "resumo_alta": "Resumo original", "orientacoes_alta": "Repouso", "registrado_por_id": 999, "cargo_nome": "FALSO"}, format="json")
    assert resposta.status_code == 200, resposta.data
    registro = RegistroAlta.objects.get()
    assert registro.registrado_por == usuario
    assert registro.responsavel_nome == usuario.nome
    assert registro.cargo_id == ativo.pk and registro.cargo_nome == ativo.nome
    assert registro.registrado_em and registro.data_efetiva and not registro.legado
    internacoes[0].resumo_alta = "Alterado posteriormente"
    internacoes[0].save(update_fields=["resumo_alta"])
    registro.refresh_from_db()
    assert registro.resumo == "Resumo original"
    assert client.post(url, {}, format="json").status_code == 409
    assert RegistroAlta.objects.count() == 1


def test_cancelamento_preserva_saida_e_nova_alta_cria_outro_registro(contexto):
    client, usuario, role, internacoes, _ = contexto
    internacoes[1].delete()
    permitir(usuario, role, *[f"{tipo}:{acao}" for tipo in ("alta_medica", "alta_hospitalar") for acao in ("pagina", "ler", "criar", "excluir")])
    url = f"/api/v1/internacoes/{internacoes[0].pk}"
    assert client.post(url + "/alta/", {}, format="json").status_code == 200
    saida = timezone.now().isoformat()
    assert client.post(url + "/alta-hospitalar/", {"data_alta": saida}, format="json").status_code == 200
    registro = RegistroAlta.objects.get(tipo="HOSPITALAR")
    data_original = registro.data_efetiva
    assert client.post(url + "/cancelar-alta-hospitalar/", {"motivo": "Correção da saída"}, format="json").status_code == 200
    registro.refresh_from_db()
    assert registro.data_efetiva == data_original
    assert registro.cancelado_em and registro.cancelado_por == usuario
    assert registro.cancelado_por_nome == usuario.nome
    assert registro.cancelamento_cargo_id == role.pk
    assert registro.motivo_cancelamento == "Correção da saída"
    internacoes[0].refresh_from_db()
    assert internacoes[0].data_alta is None and internacoes[0].data_alta_medica
    assert client.post(url + "/alta-hospitalar/", {"data_alta": timezone.now().isoformat()}, format="json").status_code == 200
    assert RegistroAlta.objects.filter(tipo="HOSPITALAR").count() == 2
    assert RegistroAlta.objects.filter(tipo="HOSPITALAR", cancelado_em__isnull=True).count() == 1
    historico = client.get(url + "/historico-altas/?limit=1")
    assert historico.status_code == 200 and historico.data["total"] == 3
    assert len(historico.data["dados"]) == 1


def test_historico_filtra_tipo_por_permissao_e_nao_permite_mutacao(contexto):
    client, usuario, role, internacoes, _ = contexto
    internacao = internacoes[0]
    for tipo in ("MEDICA", "HOSPITALAR"):
        RegistroAlta.objects.create(internacao=internacao, tipo=tipo, legado=True, resumo="Segredo médico" if tipo == "MEDICA" else "")
    url = f"/api/v1/internacoes/{internacao.pk}/historico-altas/"
    permitir(usuario, role, "internacao:ler", "alta_medica:ler")
    assert client.get(url).status_code == 403
    permitir(usuario, role, "internacao:ler", "alta_hospitalar:pagina", "alta_hospitalar:ler")
    dados = client.get(url).data
    assert dados["total"] == 1 and dados["dados"][0]["tipo"] == "HOSPITALAR"
    assert "Segredo médico" not in str(dados)
    assert client.post(url, {}, format="json").status_code == 405
    assert client.delete(url).status_code == 405
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:ler")
    assert client.get(url).data["dados"][0]["resumo"] == "Segredo médico"
    assert client.get("/api/v1/internacoes/999999/historico-altas/").status_code == 404


def test_constraint_impede_duas_altas_vigentes(contexto):
    _, _, _, internacoes, _ = contexto
    RegistroAlta.objects.create(internacao=internacoes[0], tipo="MEDICA", legado=True)
    with pytest.raises(IntegrityError), transaction.atomic():
        RegistroAlta.objects.create(internacao=internacoes[0], tipo="MEDICA", legado=True)


def test_conflito_no_historico_reverte_alteracoes_na_internacao(contexto):
    client, usuario, role, internacoes, _ = contexto
    internacao = internacoes[0]
    RegistroAlta.objects.create(internacao=internacao, tipo="MEDICA", legado=True)
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:criar")
    resposta = client.post(f"/api/v1/internacoes/{internacao.pk}/alta/", {"resumo_alta": "Não deve persistir"}, format="json")
    assert resposta.status_code == 409
    internacao.refresh_from_db()
    assert internacao.data_alta_medica is None
    assert internacao.resumo_alta is None
    assert RegistroAlta.objects.count() == 1


def test_historico_impede_exclusao_da_internacao_e_responsavel(contexto):
    _, usuario, _, internacoes, _ = contexto
    RegistroAlta.objects.create(internacao=internacoes[0], tipo="MEDICA", data_efetiva=timezone.now(), registrado_por=usuario)
    with pytest.raises(ProtectedError):
        internacoes[0].delete()
    with pytest.raises(ProtectedError):
        usuario.delete()


def test_migracao_preserva_legados_sem_inventar_data_ou_autoria(contexto):
    _, usuario, _, internacoes, _ = contexto
    internacao = internacoes[0]
    internacao.data_alta_medica = timezone.now()
    internacao.data_alta = timezone.now()
    internacao.alta_cancelada_em = timezone.now()
    internacao.alta_cancelada_por = usuario
    internacao.motivo_cancelamento_alta = "Cancelamento legado"
    internacao.resumo_alta = "Resumo legado"
    internacao.save()
    migracao = import_module("apps.internacao.migrations.0019_importar_altas_legadas")
    for _ in range(2):
        migracao.importar_altas(apps, SimpleNamespace(connection=connection))
    assert RegistroAlta.objects.count() == 3
    assert not RegistroAlta.objects.filter(legado=False).exists()
    assert not RegistroAlta.objects.filter(registrado_por__isnull=False).exists()
    assert not RegistroAlta.objects.filter(registrado_em__isnull=False).exists()
    cancelada = RegistroAlta.objects.get(cancelado_em__isnull=False)
    assert cancelada.data_efetiva is None
    assert cancelada.cancelado_por == usuario
    assert cancelada.cancelamento_cargo_id is None
    assert RegistroAlta.objects.get(tipo="MEDICA").resumo == "Resumo legado"
