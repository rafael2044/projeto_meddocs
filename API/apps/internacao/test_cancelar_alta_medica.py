from django.utils import timezone

from apps.accounts.models import Role
from apps.internacao.models import RegistroAlta, StatusInternacao
from apps.internacao.test_escala_maddox import contexto
from apps.internacao.test_permissoes_altas import permitir


def registrar_medica(contexto):
    client, usuario, role, internacoes, _ = contexto
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:criar")
    url = f"/api/v1/internacoes/{internacoes[0].pk}"
    assert client.post(url + "/alta/", {"resumo_alta": "Resumo original", "diagnostico_alta": "Diagnóstico"}, format="json").status_code == 200
    return url


def test_cancela_preserva_snapshot_e_permite_nova_alta(contexto):
    client, usuario, role, internacoes, _ = contexto
    url = registrar_medica(contexto)
    ativo = Role.objects.create(nome="CANCELAMENTO_ALTA_MEDICA")
    permitir(usuario, ativo, "alta_medica:pagina", "alta_medica:excluir")
    usuario._cargo_ativo = ativo
    usuario.invalidate_permissions_cache()
    internacao = internacoes[0]
    leito_status = internacao.leito.status_id
    response = client.post(url + "/cancelar-alta-medica/", {"motivo": "Correção da alta", "cancelado_por_id": 999}, format="json")
    assert response.status_code == 200, response.data
    internacao.refresh_from_db()
    assert internacao.status == StatusInternacao.ATIVA
    assert internacao.data_alta_medica is None and internacao.data_alta is None
    assert internacao.resumo_alta is None and internacao.cid_alta_id is None
    internacao.leito.refresh_from_db()
    assert internacao.leito.status_id == leito_status
    registro = RegistroAlta.objects.get()
    assert registro.resumo == "Resumo original" and registro.diagnostico == "Diagnóstico"
    assert registro.data_efetiva and registro.cancelado_em
    assert registro.cancelado_por == usuario and registro.cancelamento_cargo_id == ativo.pk
    assert registro.motivo_cancelamento == "Correção da alta"
    assert client.post(url + "/cancelar-alta-medica/", {"motivo": "Repetição"}, format="json").status_code == 409
    permitir(usuario, ativo, "alta_medica:pagina", "alta_medica:criar")
    assert client.post(url + "/alta/", {"resumo_alta": "Novo resumo"}, format="json").status_code == 200
    assert RegistroAlta.objects.filter(tipo="MEDICA").count() == 2
    assert RegistroAlta.objects.get(cancelado_em__isnull=True).resumo == "Novo resumo"


def test_exige_pagina_exclusao_e_motivo(contexto):
    client, usuario, role, _, _ = contexto
    url = registrar_medica(contexto) + "/cancelar-alta-medica/"
    for permissoes in [("alta_medica:pagina", "alta_medica:criar"), ("alta_medica:excluir",), ("internacao:cancelar_alta",)]:
        permitir(usuario, role, *permissoes)
        assert client.post(url, {"motivo": "Motivo"}, format="json").status_code == 403
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:excluir")
    for dados in ({}, {"motivo": "  "}, {"motivo": "x" * 2001}):
        assert client.post(url, dados, format="json").status_code == 400
    assert not RegistroAlta.objects.filter(cancelado_em__isnull=False).exists()


def test_alta_hospitalar_precisa_ser_cancelada_primeiro(contexto):
    client, usuario, role, internacoes, _ = contexto
    internacoes[1].delete()
    url = registrar_medica(contexto)
    permitir(usuario, role, "alta_hospitalar:pagina", "alta_hospitalar:criar")
    assert client.post(url + "/alta-hospitalar/", {"data_alta": timezone.now().isoformat()}, format="json").status_code == 200
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:excluir")
    assert client.post(url + "/cancelar-alta-medica/", {"motivo": "Correção"}, format="json").status_code == 409
    assert not RegistroAlta.objects.filter(cancelado_em__isnull=False).exists()
    permitir(usuario, role, "alta_hospitalar:pagina", "alta_hospitalar:excluir")
    assert client.post(url + "/cancelar-alta-hospitalar/", {"motivo": "Correção"}, format="json").status_code == 200
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:excluir")
    assert client.post(url + "/cancelar-alta-medica/", {"motivo": "Revisão médica"}, format="json").status_code == 200


def test_cancela_legado_sem_perder_dados_e_sem_inventar_autoria(contexto):
    client, usuario, role, internacoes, _ = contexto
    internacao = internacoes[0]
    internacao.data_alta_medica = timezone.now()
    internacao.resumo_alta = "Resumo anterior ao histórico"
    internacao.save()
    permitir(usuario, role, "alta_medica:pagina", "alta_medica:excluir")
    assert client.post(f"/api/v1/internacoes/{internacao.pk}/cancelar-alta-medica/", {"motivo": "Revisão"}, format="json").status_code == 200
    registro = RegistroAlta.objects.get()
    assert registro.legado and registro.registrado_por is None and registro.registrado_em is None
    assert registro.resumo == "Resumo anterior ao histórico" and registro.cancelado_por == usuario
