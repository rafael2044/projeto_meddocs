from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Permission, Role, Setor, Usuario
from apps.assistencial.models import Paciente
from apps.internacao.models import EscalaMaddox, Internacao, Leito, StatusLeito, TipoLeito


@pytest.fixture
def contexto(db):
    role = Role.objects.create(nome="ENFERMAGEM_MADDOX")
    for nome in ("escala_maddox:pagina", "escala_maddox:ler", "escala_maddox:criar"):
        permissao, _ = Permission.objects.get_or_create(nome=nome)
        role.permissoes.add(permissao)
    usuario = Usuario.objects.create(nome="Responsável", cpf="11122233344", role=role)
    client = APIClient()
    client.force_authenticate(usuario)
    paciente = Paciente.objects.create(numero_prontuario="1234567", nome="Paciente", cpf="22233344455", data_nascimento="1990-01-01", sexo="F", nome_mae="Maria", raca_cor="Parda", religiao="Católica")
    setor = Setor.objects.create(nome="Enfermaria Maddox")
    tipo, _ = TipoLeito.objects.get_or_create(pk=1, defaults={"descricao": "Enfermaria"})
    status, _ = StatusLeito.objects.get_or_create(pk=1, defaults={"descricao": "Livre"})
    leito = Leito.objects.create(numero="01", setor=setor, tipo=tipo, status=status)
    internacoes = [Internacao.objects.create(num_ficha=i, paciente=paciente, setor=setor, leito=leito, data_internacao=timezone.now() - timedelta(days=2)) for i in (100, 101)]
    url = f"/api/v1/internacoes/{internacoes[0].id}/escalas-assistenciais/maddox"
    return client, usuario, role, internacoes, url


@pytest.mark.parametrize("grau", range(6))
def test_registra_cada_grau_inclusive_zero_e_identifica_responsavel(contexto, grau):
    client, usuario, _, internacoes, url = contexto
    instante = timezone.now() - timedelta(minutes=1)
    response = client.post(url, {"grau": grau, "data_hora_registro": instante.isoformat(), "usuario_id": 999, "internacao_id": internacoes[1].id, "score_total": 99, "descricao": "alterada"}, format="json")
    assert response.status_code == 201, response.data
    assert response.data["grau"] == response.data["score_total"] == grau
    assert response.data["usuario"] == {"id": usuario.id, "nome": usuario.nome}
    assert response.data["internacao_id"] == internacoes[0].id
    assert response.data["descricao"] == dict(EscalaMaddox.GRAUS)[grau]
    registro = EscalaMaddox.objects.get(pk=response.data["id"])
    assert registro.data_hora_registro == instante


@pytest.mark.parametrize("dados", [
    {}, {"grau": -1}, {"grau": 6}, {"grau": 99}, {"grau": 1.5}, {"grau": None}, {"grau": "abc"},
])
def test_rejeita_grau_invalido_ou_ausente(contexto, dados):
    client, _, _, _, url = contexto
    response = client.post(url, {"data_hora_registro": (timezone.now() - timedelta(minutes=1)).isoformat(), **dados}, format="json")
    assert response.status_code == 400
    assert not EscalaMaddox.objects.exists()


@pytest.mark.parametrize("instante", [None, "inválido", "futuro", "antes_internacao"])
def test_rejeita_datas_invalidas(contexto, instante):
    client, _, _, _, url = contexto
    if instante == "futuro":
        instante = (timezone.now() + timedelta(days=1)).isoformat()
    if instante == "antes_internacao":
        instante = (timezone.now() - timedelta(days=4)).isoformat()
    response = client.post(url, {"grau": 0, "data_hora_registro": instante}, format="json")
    assert response.status_code == 400


def test_historico_separado_por_internacao_ordenado_e_paginado(contexto):
    client, usuario, _, internacoes, url = contexto
    antigo = EscalaMaddox.objects.create(internacao=internacoes[0], usuario=usuario, grau=1, data_hora_registro=timezone.now() - timedelta(hours=1))
    novo = EscalaMaddox.objects.create(internacao=internacoes[0], usuario=usuario, grau=0)
    EscalaMaddox.objects.create(internacao=internacoes[1], usuario=usuario, grau=5)
    response = client.get(url, {"skip": 0, "limit": 1})
    assert response.status_code == 200
    assert response.data["total"] == 2
    assert response.data["dados"][0]["id"] == novo.id
    assert client.get(url, {"skip": 1, "limit": 1}).data["dados"][0]["id"] == antigo.id
    internacoes[0].status = "ALTA"
    internacoes[0].save(update_fields=["status"])
    assert client.get(url).data["total"] == 2
    assert client.post(url, {"grau": 0, "data_hora_registro": timezone.now().isoformat()}, format="json").status_code == 409


def test_permissoes_independentes_e_internacao_inexistente(contexto):
    client, usuario, role, _, url = contexto
    role.permissoes.remove(Permission.objects.get(nome="escala_maddox:criar"))
    assert client.get(url).status_code == 200
    assert client.get("/api/v1/internacoes/999999/escalas-assistenciais/maddox").status_code == 404
    assert client.post(url, {"grau": 0}, format="json").status_code == 403
    role.permissoes.clear()
    client.force_authenticate(Usuario.objects.get(pk=usuario.pk))
    assert client.get(url).status_code == 403
    role.permissoes.add(Permission.objects.get(nome="escala_maddox:criar"), Permission.objects.get(nome="escala_maddox:pagina"))
    client.force_authenticate(Usuario.objects.get(pk=usuario.pk))
    assert client.get(url).status_code == 403
    assert client.post(url, {"grau": 0, "data_hora_registro": (timezone.now() - timedelta(minutes=1)).isoformat()}, format="json").status_code == 201
    client.force_authenticate(None)
    assert client.get(url).status_code == 401
