import pytest
from rest_framework.test import APIClient

from apps.accounts.models import Permission, Role, Usuario
from apps.core.models import Configuracao


URL = "/api/v1/configuracoes/impressao/"


@pytest.fixture
def cliente_impressao(db):
    role = Role.objects.create(nome="CONFIG_IMPRESSAO_TESTE")
    usuario = Usuario.objects.create(nome="Configuração", cpf="12312312312", role=role, ativo=True)
    client = APIClient()
    client.force_authenticate(user=usuario)
    return client, role


def permitir(role, *nomes):
    for nome in nomes:
        permissao, _ = Permission.objects.get_or_create(nome=nome)
        role.permissoes.add(permissao)


@pytest.mark.django_db
def test_impressao_padrao_retrato_e_leitura_por_prescritor(cliente_impressao):
    client, role = cliente_impressao
    permitir(role, "prescricao:ler")
    resposta = client.get(URL)
    assert resposta.status_code == 200
    assert resposta.data == {"prescricao_orientacao": "portrait"}
    assert not Configuracao.objects.filter(chave="prescricao_orientacao_impressao").exists()
    assert client.put(URL, {"prescricao_orientacao": "landscape"}, format="json").status_code == 403


@pytest.mark.django_db
def test_impressao_persistencia_e_alternancia(cliente_impressao):
    client, role = cliente_impressao
    permitir(role, "configuracao:ler", "configuracao:atualizar")
    for orientacao in ["landscape", "portrait", "landscape"]:
        resposta = client.put(URL, {"prescricao_orientacao": orientacao}, format="json")
        assert resposta.status_code == 200
        assert client.get(URL).data == {"prescricao_orientacao": orientacao}
        assert Configuracao.objects.get(chave="prescricao_orientacao_impressao").valor == orientacao
    assert Configuracao.objects.filter(chave="prescricao_orientacao_impressao").count() == 1


@pytest.mark.django_db
@pytest.mark.parametrize("dados", [{}, {"prescricao_orientacao": ""}, {"prescricao_orientacao": "horizontal"}, {"prescricao_orientacao": None}])
def test_impressao_rejeita_orientacao_invalida_sem_alterar_configuracao(cliente_impressao, dados):
    client, role = cliente_impressao
    permitir(role, "configuracao:atualizar")
    Configuracao.objects.create(chave="prescricao_orientacao_impressao", valor="landscape")
    assert client.put(URL, dados, format="json").status_code == 400
    assert Configuracao.objects.get(chave="prescricao_orientacao_impressao").valor == "landscape"


@pytest.mark.django_db
def test_impressao_exige_permissoes_e_autenticacao(cliente_impressao):
    client, _ = cliente_impressao
    assert client.get(URL).status_code == 403
    assert client.put(URL, {"prescricao_orientacao": "landscape"}, format="json").status_code == 403
    client.force_authenticate(user=None)
    assert client.get(URL).status_code == 401
