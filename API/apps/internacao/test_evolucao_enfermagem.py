import pytest

from apps.accounts.models import Conselho, Profissional
from apps.internacao.models import Evolucao
from apps.internacao.test_escala_maddox import contexto
from apps.internacao.test_permissoes_altas import permitir


@pytest.fixture
def evolucoes(contexto):
    client, usuario, role, internacoes, _ = contexto
    conselho = Conselho.objects.create(nome="Conselho de Enfermagem Teste", sigla="COREN")
    profissional = Profissional.objects.create(nome="Enfermagem Teste", cpf="55566677788", registro_conselho="12345", conselho=conselho)
    usuario.profissional = profissional
    usuario.save(update_fields=["profissional"])
    permitir(usuario, role, "evolucao:ler", "evolucao:criar")
    registros = [Evolucao.objects.create(internacao=internacoes[0], profissional=profissional, tipo=tipo, descricao_livre=tipo) for tipo in ("MEDICA", "ENFERMAGEM", "ENFERMAGEM", "FISIOTERAPIA")]
    Evolucao.objects.create(internacao=internacoes[1], profissional=profissional, tipo="ENFERMAGEM", descricao_livre="Outra internação")
    return client, internacoes[0], registros


def test_filtra_enfermagem_antes_da_paginacao_sem_misturar_internacoes(evolucoes):
    client, internacao, _ = evolucoes
    url = f"/api/v1/internacoes/{internacao.pk}/evolucoes/"
    resposta = client.get(url, {"tipo": "ENFERMAGEM", "limit": 1})
    assert resposta.status_code == 200
    assert resposta.data["total"] == 2
    assert len(resposta.data["dados"]) == 1
    assert resposta.data["dados"][0]["tipo"] == "ENFERMAGEM"
    assert client.get(url).data["total"] == 4
    assert client.get(url, {"tipo": "INVALIDO"}).status_code == 400


def test_detalhe_respeita_tipo_informado(evolucoes):
    client, internacao, registros = evolucoes
    base = f"/api/v1/internacoes/{internacao.pk}/evolucoes/"
    assert client.get(base + f"{registros[0].pk}/", {"tipo": "ENFERMAGEM"}).status_code == 404
    assert client.get(base + f"{registros[1].pk}/", {"tipo": "ENFERMAGEM"}).status_code == 200


def test_registro_de_enfermagem_aparece_no_historico_filtrado(evolucoes):
    client, internacao, _ = evolucoes
    url = f"/api/v1/internacoes/{internacao.pk}/evolucoes/"
    resposta = client.post(url, {"descricao": "Cuidados registrados", "tipo": "ENFERMAGEM"}, format="json")
    assert resposta.status_code == 201, resposta.data
    registro = Evolucao.objects.get(pk=resposta.data["id"])
    assert registro.tipo == "ENFERMAGEM"
    assert client.get(url, {"tipo": "ENFERMAGEM"}).data["total"] == 3
