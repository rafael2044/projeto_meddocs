import pytest
from decimal import Decimal
from rest_framework.exceptions import ValidationError

from apps.accounts.models import Conselho, Profissional
from apps.estoque.models import (
    CategoriaProduto, Estoque, Medicamento, MedicamentoDosagem,
    MedicamentoViaAdministracao, Produto, TipoDosagem, UnidadeMedida, ViaAdministracao,
)
from apps.internacao.models import Inalador, Prescricao
from apps.internacao.serializers import PrescricaoItemWriteSerializer
from apps.internacao.services import PrescricaoService
from apps.internacao.terapia_inalatoria import validar_terapia
from apps.internacao.test_escala_maddox import contexto
from apps.internacao.test_permissoes_altas import permitir


@pytest.fixture
def catalogo(db):
    unidade = UnidadeMedida.objects.create(nome="Frasco teste inalação", sigla="FR")
    categoria = CategoriaProduto.objects.create(nome="Respiratórios teste", sigla="RESP")
    estoque = Estoque.objects.create(nome="Farmácia respiratória")
    ml = TipoDosagem.objects.create(nome="ML")
    via = ViaAdministracao.objects.create(nome="INALATÓRIA")
    medicamentos = []
    for nome, diluente in (("Medicamento teste", False), ("Diluente teste", True)):
        produto = Produto.objects.create(nome=nome, unidade=unidade, categoria=categoria, estoque_padrao=estoque)
        med = Medicamento.objects.create(produto=produto, is_diluente=diluente, apresentacao="Solução", concentracao="Cadastro teste")
        MedicamentoDosagem.objects.create(medicamento=med, tipo_dosagem=ml, fator_conversao=Decimal("1"))
        MedicamentoViaAdministracao.objects.create(medicamento=med, via_administracao=via)
        medicamentos.append(med)
    o2 = Inalador.objects.create(nome="Cateter teste", modalidade="OXIGENOTERAPIA")
    nbz = Inalador.objects.create(nome="Nebulizador teste", modalidade="NEBULIZACAO")
    return o2, nbz, medicamentos, ml


def dados_nebulizacao(catalogo):
    _, _, medicamentos, ml = catalogo
    return {"modalidade": "NEBULIZACAO", "fonte": "ELETRICO", "frequencia_tipo": "DE", "frequencia_valor": "8",
            "drogas_selecionadas_inalacao": [{"produto_id": medicamentos[0].produto_id, "dosagem": "2", "tipo_dosagem_id": ml.pk}],
            "diluente": {"produto_id": medicamentos[1].produto_id, "dosagem": "3", "tipo_dosagem_id": ml.pk}}


def test_catalogo_filtra_modalidade_e_valida_cadastro(contexto, catalogo):
    client, usuario, role, _, _ = contexto
    permitir(usuario, role, "inalador:ler", "inalador:criar", "inalador:atualizar")
    resposta = client.get("/api/v1/inaladores/?modalidade=NEBULIZACAO&nome=Nebulizador")
    assert resposta.status_code == 200 and resposta.data["total"] == 1
    assert resposta.data["dados"][0]["id"] == catalogo[1].pk
    assert client.get("/api/v1/inaladores/?modalidade=INVALIDA").status_code == 400
    assert client.post("/api/v1/inaladores/", {"nome": "Dispositivo", "modalidade": "INVALIDA"}, format="json").status_code == 400


@pytest.mark.parametrize("alteracao", [
    {"modalidade": "NEBULIZACAO"}, {"fluxo_l_min": "0"}, {"fluxo_l_min": "NaN"},
    {"fio2": "101"}, {"spo2_min": 95}, {"spo2_min": 96, "spo2_max": 90},
    {"frequencia_tipo": "DE", "frequencia_valor": "0"}, {"fonte": "ELETRICO"},
    {"frequencia_tipo": "DE", "frequencia_valor": "8"}, {"condicao": "SE_NECESSARIO"},
])
def test_rejeita_oxigenoterapia_inconsistente(catalogo, alteracao):
    d = {"modalidade": "OXIGENOTERAPIA", "fluxo_l_min": "2", "frequencia_tipo": "CONTINUA", **alteracao}
    s = PrescricaoItemWriteSerializer(data={"item_tipo": "INALACAO", "inalador_id": catalogo[0].pk, "item_nome": "Cateter", "detalhes_json": d})
    assert not s.is_valid()


def test_nebulizacao_normaliza_nomes_e_rejeita_produto_sem_via(catalogo):
    d = dados_nebulizacao(catalogo)
    d["drogas_selecionadas_inalacao"][0]["nome"] = "Nome falsificado"
    normalizado = validar_terapia(catalogo[1].pk, d)
    assert normalizado["drogas_selecionadas_inalacao"][0]["nome"] == "Medicamento teste"
    assert normalizado["diluente"]["nome"] == "Diluente teste"
    catalogo[2][0].vias_administracao.all().delete()
    with pytest.raises(ValidationError):
        validar_terapia(catalogo[1].pk, d)


@pytest.mark.parametrize("alteracao", [
    {"frequencia_tipo": "CONTINUA"}, {"fonte": "OXIGENIO"},
    {"fluxo_l_min": "2"}, {"drogas_selecionadas_inalacao": []},
    {"frequencia_tipo": "AS", "frequencia_valor": "25:00"},
    {"frequencia_tipo": "AS", "frequencia_valor": "08:00,08:00"},
])
def test_rejeita_nebulizacao_inconsistente(catalogo, alteracao):
    with pytest.raises(ValidationError):
        validar_terapia(catalogo[1].pk, {**dados_nebulizacao(catalogo), **alteracao})


def test_gera_prescricao_e_dispensacao_por_modalidade(contexto, catalogo):
    _, usuario, _, internacoes, _ = contexto
    conselho = Conselho.objects.create(nome="Conselho teste", sigla="CT")
    usuario.profissional = Profissional.objects.create(nome="Prescritor teste", cpf="12345678909", registro_conselho="123", conselho=conselho, tipo_de_profissional="MEDICO")
    usuario.save(update_fields=["profissional"])
    o2, nbz, medicamentos, _ = catalogo
    gotas = TipoDosagem.objects.create(nome="GOTAS")
    MedicamentoDosagem.objects.create(medicamento=medicamentos[1], tipo_dosagem=gotas, fator_conversao=20)
    preparo = dados_nebulizacao(catalogo)
    preparo["diluente"]["tipo_dosagem_id"] = gotas.pk
    itens = [
        {"item_tipo": "INALACAO", "inalador_id": o2.pk, "item_nome": o2.nome,
         "detalhes_json": {"modalidade": "OXIGENOTERAPIA", "fluxo_l_min": "2", "frequencia_tipo": "CONTINUA"}},
        {"item_tipo": "INALACAO", "inalador_id": nbz.pk, "item_nome": nbz.nome, "detalhes_json": preparo},
    ]
    prescricao = PrescricaoService.criar_prescricao({"internacao_id": internacoes[0].pk, "itens": itens}, usuario)
    assert prescricao.itens.count() == 2
    dados = PrescricaoService.extrair_itens_para_dispensacao(prescricao)
    # O₂ não vira medicamento. Dose x 3 administrações / fator: medicação 6; diluente 9/20 arredondado para 1.
    itens_dispensacao = dados["itens"]
    assert len(itens_dispensacao) == 2
    quantidades = {i["produto_id"]: i["quantidade_sugerida"] for i in itens_dispensacao}
    assert quantidades[medicamentos[0].produto_id] == pytest.approx(6)
    assert quantidades[medicamentos[1].produto_id] == pytest.approx(1)
    por_produto = {i["produto_id"]: i for i in itens_dispensacao}
    med_triagem = por_produto[medicamentos[0].produto_id]
    dil_triagem = por_produto[medicamentos[1].produto_id]
    assert med_triagem["terapia_respiratoria"]["componente"] == "MEDICAMENTO"
    assert dil_triagem["terapia_respiratoria"]["componente"] == "DILUENTE"
    assert "oxigenoterapia" in dil_triagem["terapia_respiratoria"]["finalidade"]
    assert dil_triagem["terapia_respiratoria"]["dispositivo"] == nbz.nome
    assert dil_triagem["diluente_de_item_id"] == dil_triagem["prescricao_item_id"]
    assert dil_triagem["diluente_de_nome"] == nbz.nome
    assert dil_triagem["dose_solicitada"] == 3
    assert dil_triagem["posologia"]["tipo_dosagem"] == "GOTAS"
    permitir(usuario, usuario.role, "dispensacao:pagina")
    response = contexto[0].get(f"/api/v1/prescricoes/{prescricao.pk}/detalhe-dispensacao/")
    assert response.status_code == 200, response.data
    assert len(response.data["itens"]) == 2
    assert {i["terapia_respiratoria"]["componente"] for i in response.data["itens"]} == {"MEDICAMENTO", "DILUENTE"}
    antes = Prescricao.objects.count()
    with pytest.raises(ValidationError):
        PrescricaoService.criar_prescricao({"internacao_id": internacoes[0].pk, "itens": [{**itens[0], "detalhes_json": {}}]}, usuario)
    assert Prescricao.objects.count() == antes
    prescricao.refresh_from_db()
    assert prescricao.status == "ATIVA"


def test_diluente_aceita_unidade_vinculada_e_rejeita_unidade_de_outro_produto(catalogo):
    gotas = TipoDosagem.objects.create(nome="GOTAS")
    diluente = catalogo[2][1]
    MedicamentoDosagem.objects.create(medicamento=diluente, tipo_dosagem=gotas, fator_conversao=20)
    d = dados_nebulizacao(catalogo)
    d["diluente"]["tipo_dosagem_id"] = gotas.pk
    normalizado = validar_terapia(catalogo[1].pk, d)
    assert normalizado["diluente"]["tipo_dosagem"] == "GOTAS"
    assert normalizado["diluente"]["tipo_dosagem_id"] == gotas.pk
    d["drogas_selecionadas_inalacao"][0]["tipo_dosagem_id"] = gotas.pk
    with pytest.raises(ValidationError):
        validar_terapia(catalogo[1].pk, d)
    d["drogas_selecionadas_inalacao"][0]["tipo_dosagem_id"] = catalogo[3].pk
    gotas.ativo = False
    gotas.save(update_fields=["ativo"])
    with pytest.raises(ValidationError):
        validar_terapia(catalogo[1].pk, d)


@pytest.mark.parametrize("condicao", ["IMEDIATO", "ATENCAO", "SE_NECESSARIO", "ACM", "CONTINUA"])
def test_condicoes_administracao_sao_preservadas(catalogo, condicao):
    d = {**dados_nebulizacao(catalogo), "condicao": condicao}
    if condicao in ("SE_NECESSARIO", "ACM"):
        d["orientacao_original"] = "Critério definido pelo prescritor nas observações"
    if condicao == "CONTINUA":
        d.update(frequencia_tipo="CONTINUA", frequencia_valor="")
    normalizado = validar_terapia(catalogo[1].pk, d)
    assert normalizado["condicao"] == condicao
    if condicao == "CONTINUA":
        assert normalizado["frequencia_original"] == "CONTÍNUA"


@pytest.mark.parametrize("condicao", ["SE_NECESSARIO", "ACM"])
def test_criterio_pode_ser_descrito_somente_nas_observacoes(catalogo, condicao):
    d = {**dados_nebulizacao(catalogo), "condicao": condicao}
    with pytest.raises(ValidationError) as erro:
        validar_terapia(catalogo[1].pk, d)
    assert "orientacao_original" in erro.value.detail
    observacao = "Administrar conforme o critério descrito pelo prescritor."
    normalizado = validar_terapia(catalogo[1].pk, {**d, "orientacao_original": observacao})
    assert normalizado["orientacao_original"] == observacao
    assert normalizado["indicacao"] == ""


def test_continua_nao_permite_intervalo_contraditorio(catalogo):
    with pytest.raises(ValidationError):
        validar_terapia(catalogo[1].pk, {**dados_nebulizacao(catalogo), "condicao": "CONTINUA"})


def test_frequencia_horarios_aceita_padrao_dos_outros_formularios(catalogo):
    d = {**dados_nebulizacao(catalogo), "frequencia_tipo": "AS", "frequencia_valor": "0, 08, 16:30"}
    normalizado = validar_terapia(catalogo[1].pk, d)
    assert normalizado["frequencia_valor"] == "00:00, 08:00, 16:30"
    with pytest.raises(ValidationError):
        validar_terapia(catalogo[1].pk, {**d, "frequencia_valor": "8,08:00"})
