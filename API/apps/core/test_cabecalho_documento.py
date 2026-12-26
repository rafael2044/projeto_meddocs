import base64
from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import Permission, Role, Usuario
from apps.core.models import CabecalhoDocumento, Configuracao

URL = "/api/v1/configuracoes/cabecalho-documentos/"


def imagem(nome="logo.png", formato="PNG", tamanho=(64, 32), extra=b""):
    buffer = BytesIO()
    Image.new("RGB", tamanho, "red").save(buffer, format=formato)
    return SimpleUploadedFile(nome, buffer.getvalue() + extra, content_type="image/" + formato.lower())


@pytest.fixture
def contexto(db):
    role = Role.objects.create(nome="CABECALHO_TESTE")
    user = Usuario.objects.create(nome="Cabeçalho", cpf="12312312312", role=role, ativo=True)
    client = APIClient()
    client.force_authenticate(user=user)
    return client, role, user


def autorizar(role):
    permissao, _ = Permission.objects.get_or_create(nome="configuracao:atualizar")
    role.permissoes.add(permissao)


@pytest.mark.django_db
def test_cabecalho_leitura_clinica_padrao_e_permissoes(contexto):
    client, _, user = contexto
    Configuracao.objects.create(chave="clinica_nome_fantasia", valor="Hospital de Teste")
    assert client.get(URL).data == {"nome_instituicao": "Hospital de Teste", "imagem_esquerda": "", "imagem_direita": ""}
    assert not CabecalhoDocumento.objects.exists()
    assert client.put(URL, {"nome_instituicao": "Novo nome"}, format="multipart").status_code == 403
    user.password_change_required = True
    user.save(update_fields=["password_change_required"])
    assert client.get(URL).status_code == 403
    client.force_authenticate(user=None)
    assert client.get(URL).status_code == 401


@pytest.mark.django_db
def test_cabecalho_duas_imagens_preservacao_remocao_e_nome(contexto):
    client, role, _ = contexto
    autorizar(role)
    resposta = client.put(URL, {"nome_instituicao": "Hospital Regional", "imagem_esquerda": imagem(), "imagem_direita": imagem("direita.jpg", "JPEG")}, format="multipart")
    assert resposta.status_code == 200, resposta.data
    esquerda, direita = resposta.data["imagem_esquerda"], resposta.data["imagem_direita"]
    assert esquerda.startswith("data:image/png;base64,")
    assert direita.startswith("data:image/png;base64,")
    assert client.get(URL).data == resposta.data
    resposta = client.put(URL, {"nome_instituicao": "Hospital Atualizado"}, format="multipart")
    assert resposta.status_code == 200
    assert resposta.data == {"nome_instituicao": "Hospital Atualizado", "imagem_esquerda": esquerda, "imagem_direita": direita}
    resposta = client.put(URL, {"nome_instituicao": "Hospital Atualizado", "remover_imagem_esquerda": "true"}, format="multipart")
    assert resposta.data["imagem_esquerda"] == ""
    assert resposta.data["imagem_direita"] == direita
    resposta = client.put(URL, {"nome_instituicao": "Hospital Atualizado", "remover_imagem_direita": "true"}, format="multipart")
    assert resposta.data["imagem_direita"] == ""
    assert CabecalhoDocumento.objects.count() == 1


@pytest.mark.django_db
def test_cabecalho_normaliza_tamanho_e_formato(contexto):
    client, role, _ = contexto
    autorizar(role)
    resposta = client.put(URL, {"nome_instituicao": "Hospital", "imagem_esquerda": imagem(tamanho=(2048, 512))}, format="multipart")
    assert resposta.status_code == 200
    data = base64.b64decode(resposta.data["imagem_esquerda"].split(",", 1)[1])
    with Image.open(BytesIO(data)) as logo:
        assert logo.format == "PNG"
        assert logo.size == (1024, 256)


@pytest.mark.django_db
@pytest.mark.parametrize("caso", ["arquivo_invalido", "gif", "grande", "nome_vazio", "remover_e_enviar"])
def test_cabecalho_rejeita_dados_invalidos_sem_alterar_configuracao(contexto, caso):
    client, role, _ = contexto
    autorizar(role)
    CabecalhoDocumento.objects.create(pk=1, nome_instituicao="Anterior", imagem_direita="imagem anterior")
    dados = {"nome_instituicao": "Novo"}
    if caso == "arquivo_invalido":
        dados["imagem_esquerda"] = SimpleUploadedFile("logo.png", b"imagem invalida", content_type="image/png")
    elif caso == "gif":
        dados["imagem_esquerda"] = imagem("logo.gif", "GIF")
    elif caso == "grande":
        dados["imagem_esquerda"] = imagem(extra=b"\0" * (2 * 1024 * 1024))
    elif caso == "nome_vazio":
        dados["nome_instituicao"] = " "
    else:
        dados.update(imagem_esquerda=imagem(), remover_imagem_esquerda="true")
    assert client.put(URL, dados, format="multipart").status_code == 400
    config = CabecalhoDocumento.objects.get(pk=1)
    assert config.nome_instituicao == "Anterior"
    assert config.imagem_direita == "imagem anterior"
    assert config.imagem_esquerda == ""
