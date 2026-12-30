from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import Role, Usuario
from apps.core.models import LogAuditoria
from apps.estoque.models import (
    CategoriaProduto, Estoque, Fornecedor, MovimentacaoEstoque,
    MovimentacaoEstoqueItem, Produto, SaldoEstoque, UnidadeMedida,
)


@pytest.fixture
def contexto(db):
    role = Role.objects.create(nome="ADMINISTRADOR")
    usuario = Usuario.objects.create(nome="Operador teste", role=role, cpf="12345678909")
    client = APIClient()
    client.force_authenticate(usuario)
    a, b = [Estoque.objects.create(nome=n) for n in ("Principal teste", "Satélite teste")]
    unidade = UnidadeMedida.objects.create(nome="Unidade teste", sigla="UN")
    categoria = CategoriaProduto.objects.create(nome="Categoria teste", sigla="TESTE", rastreia_lote_validade=True)
    produtos = [Produto.objects.create(nome=f"Produto teste {i}", categoria=categoria, unidade=unidade) for i in range(3)]
    fornecedor = Fornecedor.objects.create(razao_social="Fornecedor teste", cnpj="12345678000199")
    entrada = client.post("/api/v1/movimentacoes-estoque/", {
        "tipo": "ENTRADA", "fornecedor_id": fornecedor.pk, "numero_nota_fiscal": "NF-TESTE",
        "itens": [{"produto_id": p.pk, "quantidade": "100", "valor_unitario": str(2 + i),
                   "estoque_destino_id": a.pk, "lote_info": {"numero_lote": f"LOTE-{i}", "data_validade": "2030-01-01"}}
                  for i, p in enumerate(produtos[:2])],
    }, format="json")
    assert entrada.status_code == 201, entrada.data
    return client, usuario, a, b, produtos, fornecedor, entrada.data


def atualizar(contexto, itens, **campos):
    client, *_, mov = contexto
    return client.put(f"/api/v1/movimentacoes-estoque/{mov['id']}/", {"itens": itens, **campos}, format="json")


def consumir(contexto, tipo="TRANSFERENCIA"):
    client, _, a, b, _, _, mov = contexto
    item = mov["itens"][0]
    entrada = {"produto_id": item["produto_id"], "lote_id": item["lote_id"], "quantidade": "60", "estoque_origem_id": a.pk}
    if tipo == "TRANSFERENCIA":
        entrada["estoque_destino_id"] = b.pk
    resposta = client.post("/api/v1/movimentacoes-estoque/", {"tipo": tipo, "itens": [entrada]}, format="json")
    assert resposta.status_code == 201, resposta.data
    return resposta.data


def novo_item(contexto):
    return {"produto_id": contexto[4][2].pk, "quantidade": "10", "valor_unitario": "5", "estoque_destino_id": contexto[2].pk,
            "lote_info": {"numero_lote": "NOVO-LOTE", "data_validade": "2030-01-01"}}


def test_adiciona_novo_item_sem_estornar_entrada_ja_transferida_e_dispensada(contexto):
    transferencia = consumir(contexto)
    client, _, a, b, produtos, _, original = contexto
    resp = client.post("/api/v1/movimentacoes-estoque/", {"tipo": "SAIDA", "prescricao_id": 123,
        "itens": [{"produto_id": produtos[0].pk, "lote_id": original["itens"][0]["lote_id"], "quantidade": "20", "estoque_origem_id": b.pk}]}, format="json")
    assert resp.status_code == 201
    antes = MovimentacaoEstoque.objects.get(pk=original["id"])
    data_original = antes.data_movimentacao
    response = atualizar(contexto, [*original["itens"], novo_item(contexto)])
    assert response.status_code == 200, response.data
    ids = {i["id"] for i in response.data["itens"]}
    assert {i["id"] for i in original["itens"]} <= ids
    assert SaldoEstoque.objects.get(estoque=a, produto=produtos[0]).quantidade == 40
    assert SaldoEstoque.objects.get(estoque=b, produto=produtos[0]).quantidade == 40
    assert SaldoEstoque.objects.get(estoque=a, produto=produtos[2]).quantidade == 10
    antes.refresh_from_db()
    assert antes.data_movimentacao == data_original
    assert MovimentacaoEstoque.objects.filter(pk=transferencia["id"]).exists()
    assert response.data["itens"][0]["editavel"] is False
    assert response.data["itens"][1]["editavel"] is True
    assert not LogAuditoria.objects.filter(entidade="movimentacoes_estoque_itens", entidade_id=original["itens"][0]["id"], acao="UPDATE").exists()
    novo_id = next(i["id"] for i in response.data["itens"] if i["produto_id"] == produtos[2].pk)
    assert LogAuditoria.objects.filter(entidade="movimentacoes_estoque_itens", entidade_id=novo_id, acao="CREATE").exists()


@pytest.mark.parametrize("tipo", ["TRANSFERENCIA", "SAIDA", "PERDA"])
@pytest.mark.parametrize("remover", [False, True])
def test_bloqueia_alteracao_e_remocao_de_item_utilizado(contexto, tipo, remover):
    consumir(contexto, tipo)
    itens = [{**i} for i in contexto[-1]["itens"]]
    if remover:
        itens = itens[1:]
    else:
        itens[0]["quantidade"] = "101"
    response = atualizar(contexto, [*itens, novo_item(contexto)])
    assert response.status_code == 409, response.data
    assert MovimentacaoEstoqueItem.objects.filter(movimentacao_id=contexto[-1]["id"]).count() == 2
    assert not SaldoEstoque.objects.filter(produto=contexto[4][2]).exists()


def test_altera_item_nao_usado_preservando_item_bloqueado(contexto):
    consumir(contexto)
    itens = [{**i} for i in contexto[-1]["itens"]]
    itens[1].update(quantidade="50", valor_unitario="4")
    response = atualizar(contexto, itens)
    assert response.status_code == 200, response.data
    saldo = SaldoEstoque.objects.get(produto=contexto[4][1], estoque=contexto[2])
    assert saldo.quantidade == 50 and saldo.custo_medio == 4
    assert response.data["itens"][1]["id"] == itens[1]["id"]
    assert MovimentacaoEstoqueItem.objects.get(pk=itens[0]["id"]).quantidade == 100


def test_remove_somente_item_livre(contexto):
    consumir(contexto)
    response = atualizar(contexto, contexto[-1]["itens"][:1])
    assert response.status_code == 200, response.data
    assert SaldoEstoque.objects.get(produto=contexto[4][1], estoque=contexto[2]).quantidade == 0


def test_reabastecimento_nao_desbloqueia_item_historico(contexto):
    consumir(contexto)
    client, _, a, _, _, fornecedor, mov = contexto
    response = client.post("/api/v1/movimentacoes-estoque/", {"tipo": "ENTRADA", "fornecedor_id": fornecedor.pk,
        "numero_nota_fiscal": "NF-REPOSICAO", "itens": [{"produto_id": mov["itens"][0]["produto_id"], "quantidade": "100", "valor_unitario": "3", "lote_id": mov["itens"][0]["lote_id"], "estoque_destino_id": a.pk}]}, format="json")
    assert response.status_code == 201, response.data
    itens = [{**i} for i in mov["itens"]]
    itens[0]["valor_unitario"] = "5"
    assert atualizar(contexto, itens).status_code == 409
    assert client.delete(f"/api/v1/movimentacoes-estoque/{mov['id']}/").status_code == 409


def test_falha_novo_item_desfaz_todas_alteracoes_da_requisicao(contexto):
    itens = [{**i} for i in contexto[-1]["itens"]]
    itens[0]["quantidade"] = "20"
    invalido = {**novo_item(contexto), "lote_id": itens[0]["lote_id"]}
    antes = LogAuditoria.objects.count()
    response = atualizar(contexto, [*itens, invalido])
    assert response.status_code == 400, response.data
    assert SaldoEstoque.objects.get(produto=contexto[4][0], estoque=contexto[2]).quantidade == 100
    assert MovimentacaoEstoqueItem.objects.get(pk=itens[0]["id"]).quantidade == 100
    assert LogAuditoria.objects.count() == antes


def test_ids_de_outra_movimentacao_e_ids_duplicados_sao_rejeitados(contexto):
    outro = consumir(contexto)
    itens = contexto[-1]["itens"]
    assert atualizar(contexto, [itens[0], itens[0], itens[1]]).status_code == 400
    assert atualizar(contexto, [*itens, {**novo_item(contexto), "id": outro["itens"][0]["id"]}]).status_code == 400
    assert atualizar(contexto, []).status_code == 400


def test_tipo_imutavel_data_bloqueada_e_erro_de_campo(contexto):
    assert atualizar(contexto, contexto[-1]["itens"], tipo="SAIDA").status_code == 400
    assert atualizar(contexto, contexto[-1]["itens"], data_movimentacao=None).status_code == 400
    consumir(contexto)
    assert atualizar(contexto, contexto[-1]["itens"], data_movimentacao="2020-01-01T10:00:00Z").status_code == 409
    item = {**novo_item(contexto), "quantidade": "inválida"}
    response = atualizar(contexto, [*contexto[-1]["itens"], item])
    assert response.status_code == 400 and "itens" in response.data


def test_preserva_conversao_de_embalagem_em_edicao_sem_alterar_item(contexto):
    original = MovimentacaoEstoqueItem.objects.get(pk=contexto[-1]["itens"][0]["id"])
    original.unidade_entrada = UnidadeMedida.objects.create(nome="Caixa teste", sigla="CX")
    original.quantidade_embalagem = Decimal("10")
    original.fator_conversao_entrada = Decimal("10")
    original.save()
    consumir(contexto)
    itens = [{k: v for k, v in item.items() if k not in ("unidade_entrada_id", "quantidade_embalagem", "fator_conversao_entrada")}
             for item in contexto[-1]["itens"]]
    response = atualizar(contexto, [*itens, novo_item(contexto)])
    assert response.status_code == 200, response.data
    original.refresh_from_db()
    assert original.quantidade_embalagem == 10 and original.fator_conversao_entrada == 10


def test_restricoes_sao_consultadas_em_detalhe(contexto):
    consumir(contexto)
    response = contexto[0].get(f"/api/v1/movimentacoes-estoque/{contexto[-1]['id']}/")
    assert response.status_code == 200, response.data
    assert response.data["itens"][0]["editavel"] is False
    assert "transferência" in response.data["itens"][0]["motivo_bloqueio_edicao"]
    assert response.data["itens"][1]["editavel"] is True


def test_pode_adicionar_linha_do_mesmo_produto_sem_alterar_item_consumido(contexto):
    consumir(contexto)
    original = contexto[-1]["itens"][0]
    extra = {"produto_id": original["produto_id"], "quantidade": "10", "valor_unitario": "5",
             "lote_id": original["lote_id"], "estoque_destino_id": contexto[2].pk}
    response = atualizar(contexto, [*contexto[-1]["itens"], extra])
    assert response.status_code == 200, response.data
    saldo = SaldoEstoque.objects.get(produto=contexto[4][0], estoque=contexto[2])
    assert saldo.quantidade == 50 and saldo.custo_medio == Decimal("2.6")
    novo = next(i for i in response.data["itens"] if i["id"] not in {item["id"] for item in contexto[-1]["itens"]})
    assert novo["editavel"] is True  # Saída anterior não consumiu o item acrescentado depois.
    assert MovimentacaoEstoqueItem.objects.get(pk=original["id"]).quantidade == 100


def test_item_de_dispensacao_nao_pode_ser_modificado(contexto):
    consumir(contexto, "SAIDA")
    mov = MovimentacaoEstoque.objects.filter(tipo="SAIDA").get()
    mov.prescricao_id = 123
    mov.save()
    client = contexto[0]
    detalhe = client.get(f"/api/v1/movimentacoes-estoque/{mov.pk}/").data
    assert detalhe["itens"][0]["editavel"] is False
    response = client.put(f"/api/v1/movimentacoes-estoque/{mov.pk}/", {"itens": [{**detalhe["itens"][0], "quantidade": "10"}]}, format="json")
    assert response.status_code == 409


def test_compra_invalida_rejeita_preco_zero_sem_alterar_saldos(contexto):
    response = atualizar(contexto, [*contexto[-1]["itens"], {**novo_item(contexto), "valor_unitario": "0"}])
    assert response.status_code == 400
    assert not SaldoEstoque.objects.filter(produto=contexto[4][2]).exists()


def test_edicao_de_doacao_preserva_custo_zero(contexto):
    client, _, a, _, produtos, fornecedor, _ = contexto
    mov = client.post("/api/v1/movimentacoes-estoque/", {"tipo": "ENTRADA", "tipo_entrada": "DOACAO", "fornecedor_id": fornecedor.pk,
        "itens": [{"produto_id": produtos[2].pk, "quantidade": "10", "valor_unitario": "0", "estoque_destino_id": a.pk,
                   "lote_info": {"numero_lote": "DOADO", "data_validade": "2030-01-01"}}]}, format="json")
    assert mov.status_code == 201, mov.data
    response = client.put(f"/api/v1/movimentacoes-estoque/{mov.data['id']}/", {"itens": [{**mov.data["itens"][0], "quantidade": "12"}]}, format="json")
    assert response.status_code == 200, response.data
    saldo = SaldoEstoque.objects.get(produto=produtos[2], estoque=a)
    assert saldo.quantidade == 12 and saldo.custo_medio == 0
