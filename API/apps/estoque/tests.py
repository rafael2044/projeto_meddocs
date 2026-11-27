from decimal import Decimal
import pytest
from rest_framework.test import APIClient

from apps.accounts.models import Conselho, Especialidade, Profissional, Role, Setor, Usuario
from apps.assistencial.models import Paciente
from apps.core.models import LogAuditoria
from apps.estoque.models import (
    CategoriaProduto,
    Estoque,
    FormaFarmaceutica,
    PrincipioAtivo,
    Produto,
    SaldoEstoque,
    TipoDosagem,
    UnidadeMedida,
    ViaAdministracao,
)


@pytest.fixture
def admin_client(db):
    admin_role = Role.objects.create(nome="ADMINISTRADOR", descricao="Administrador")
    admin_user = Usuario.objects.create_user(
        cpf="11122233344",
        email="admin@meddocs.com",
        nome="Admin MedDocs",
        password="AdminPassword123",
        role=admin_role,
    )
    client = APIClient()
    client.force_authenticate(user=admin_user)
    return client


@pytest.mark.django_db
def test_hierarquia_categorias_enriquecimento_medicamento_e_reconstituicao(admin_client):
    un_cx = UnidadeMedida.objects.create(nome="Caixa", sigla="CX")
    un_amp = UnidadeMedida.objects.create(nome="Ampola", sigla="AMP")
    forma_po = FormaFarmaceutica.objects.create(nome="Pó Liofilizado", permite_reconstituicao=True)
    pa = PrincipioAtivo.objects.create(nome="Ceftriaxona")
    td = TipoDosagem.objects.create(nome="mg")
    via = ViaAdministracao.objects.create(nome="Endovenosa", habilita_diluicao=True)

    # 1. Categoria Pai com is_antimicrobiano=True e exige_cadastro_completo=True
    cat_pai = CategoriaProduto.objects.create(
        nome="Medicamentos Controlados",
        sigla="MED",
        rastreia_lote_validade=True,
        is_antimicrobiano=True,
        exige_cadastro_completo=True,
    )
    cat_filha = CategoriaProduto.objects.create(
        nome="Cefalosporinas",
        sigla="CEF",
        categoria_pai=cat_pai,
        rastreia_lote_validade=False,
        is_antimicrobiano=False,
        exige_cadastro_completo=False,
    )

    # Anti-ciclo: categoria pai não pode apontar para a própria subcategoria
    resp_ciclo = admin_client.patch(
        f"/api/v1/categorias-produto/{cat_pai.id}/",
        {"categoria_pai_id": cat_filha.id},
        format="json",
    )
    assert resp_ciclo.status_code == 400

    # 2. Cria produto diluente completo
    cat_dil = CategoriaProduto.objects.create(
        nome="Diluentes",
        sigla="DIL",
        exige_cadastro_completo=False,
    )
    prod_dil = Produto.objects.create(
        nome="Água para Injeção 10mL",
        unidade=un_amp,
        fator_conversao=Decimal("1"),
        valor_unitario=Decimal("2.50"),
        categoria=cat_dil,
    )
    resp_med_dil = admin_client.post(
        "/api/v1/medicamentos/",
        {
            "produto_id": prod_dil.id,
            "is_diluente": True,
            "nome": "Água para Injeção",
            "dosagens": [{"tipo_dosagem_id": td.id, "fator_conversao": "1.0"}],
        },
        format="json",
    )
    assert resp_med_dil.status_code == 201
    med_dil_id = resp_med_dil.data["id"]

    # 3. Cria produto na subcategoria -> deve herdar is_antimicrobiano=True e iniciar como PENDENTE
    resp_prod = admin_client.post(
        "/api/v1/produtos/",
        {
            "nome": "Ceftriaxona 1g Injetável",
            "unidade_id": un_cx.id,
            "unidade_dispensacao_id": un_amp.id,
            "fator_conversao": "10.0",
            "valor_unitario": "150.00",
            "categoria_id": cat_filha.id,
        },
        format="json",
    )
    assert resp_prod.status_code == 201
    prod_id = resp_prod.data["id"]
    assert resp_prod.data["status_cadastro"] == "PENDENTE"
    assert resp_prod.data["is_antimicrobiano"] is True
    assert Decimal(resp_prod.data["valor_dispensacao"]) == Decimal("15.00")

    # 4. Enriquece como Medicamento com reconstituição e diluente -> muda status_cadastro para COMPLETO
    resp_med = admin_client.post(
        "/api/v1/medicamentos/",
        {
            "produto_id": prod_id,
            "nome": "Ceftriaxona 1g",
            "forma_farmaceutica_id": forma_po.id,
            "exige_reconstituicao": True,
            "volume_reconstituicao": "10.0",
            "concentracao_resultante_reconstituicao": "100mg/mL",
            "solvente_reconstituicao_id": med_dil_id,
            "permite_diluicao": True,
            "diluentes_ids": [med_dil_id],
            "principios_ativos_ids": [pa.id],
            "dosagens": [{"tipo_dosagem_id": td.id, "fator_conversao": "1000.0"}],
            "vias_administracao": [{"via_administracao_id": via.id}],
        },
        format="json",
    )
    assert resp_med.status_code == 201
    assert resp_med.data["forma_farmaceutica"] == "Pó Liofilizado"
    assert len(resp_med.data["diluentes"]) == 1

    prod_atualizado = Produto.objects.get(pk=prod_id)
    assert prod_atualizado.status_cadastro == "COMPLETO"


@pytest.mark.django_db
def test_movimentacoes_custo_medio_transferencia_devolucao_e_auditoria(admin_client):
    almox_central = Estoque.objects.create(nome="Almoxarifado Central")
    farmacia_satelite = Estoque.objects.create(nome="Farmácia Satélite")
    setor_uti = Setor.objects.create(nome="UTI Adulto", centro_custo_id=10)
    un_cx = UnidadeMedida.objects.create(nome="Caixa", sigla="CX")
    un_un = UnidadeMedida.objects.create(nome="Unidade", sigla="UN")
    cat = CategoriaProduto.objects.create(nome="Materiais", sigla="MAT", rastreia_lote_validade=True)

    # Produto com fator_conversao = 10 (1 Caixa = 10 Unidades)
    prod = Produto.objects.create(
        nome="Seringa 10mL",
        unidade=un_cx,
        unidade_dispensacao_rel=un_un,
        fator_conversao=Decimal("10.0"),
        valor_unitario=Decimal("20.00"),
        categoria=cat,
        estoque_padrao=almox_central,
    )

    # 1. ENTRADA sem lote em categoria que rastreia lote deve falhar
    resp_sem_lote = admin_client.post(
        "/api/v1/movimentacoes-estoque/",
        {
            "tipo": "ENTRADA",
            "itens": [
                {
                    "produto_id": prod.id,
                    "quantidade": "5",
                    "valor_unitario": "20.00",
                    "estoque_destino_id": almox_central.id,
                }
            ],
        },
        format="json",
    )
    assert resp_sem_lote.status_code == 400

    # 2. ENTRADA 1: 5 Caixas a R$ 20,00 com criação automática de lote
    resp_ent1 = admin_client.post(
        "/api/v1/movimentacoes-estoque/",
        {
            "tipo": "ENTRADA",
            "itens": [
                {
                    "produto_id": prod.id,
                    "quantidade": "5",
                    "valor_unitario": "20.00",
                    "estoque_destino_id": almox_central.id,
                    "lote_info": {
                        "numero_lote": "LOTE-2026-A",
                        "data_validade": "2027-12-31",
                    },
                }
            ],
        },
        format="json",
    )
    assert resp_ent1.status_code == 201
    lote_id = resp_ent1.data["itens"][0]["lote_id"]

    # 3. ENTRADA 2: +5 Caixas a R$ 40,00 no mesmo lote -> Custo médio deve ir para R$ 30,00 (10 caixas)
    resp_ent2 = admin_client.post(
        "/api/v1/movimentacoes-estoque/",
        {
            "tipo": "ENTRADA",
            "itens": [
                {
                    "produto_id": prod.id,
                    "quantidade": "5",
                    "valor_unitario": "40.00",
                    "estoque_destino_id": almox_central.id,
                    "lote_id": lote_id,
                }
            ],
        },
        format="json",
    )
    assert resp_ent2.status_code == 201

    saldo_central = SaldoEstoque.objects.get(estoque=almox_central, produto=prod, lote_id=lote_id)
    assert saldo_central.quantidade == Decimal("10.000000")
    assert saldo_central.custo_medio == Decimal("30.000000")
    prod.refresh_from_db()
    assert prod.valor_unitario == Decimal("30.000000")

    # 4. TRANSFERÊNCIA: 20 unidades de dispensação (= 2 Caixas) para a Farmácia Satélite
    resp_transf = admin_client.post(
        "/api/v1/movimentacoes-estoque/",
        {
            "tipo": "TRANSFERENCIA",
            "itens": [
                {
                    "produto_id": prod.id,
                    "quantidade": "20",
                    "lote_id": lote_id,
                    "estoque_origem_id": almox_central.id,
                    "estoque_destino_id": farmacia_satelite.id,
                }
            ],
        },
        format="json",
    )
    assert resp_transf.status_code == 201
    saldo_central.refresh_from_db()
    assert saldo_central.quantidade == Decimal("8.000000")

    saldo_satelite = SaldoEstoque.objects.get(estoque=farmacia_satelite, produto=prod, lote_id=lote_id)
    assert saldo_satelite.quantidade == Decimal("2.000000")
    assert saldo_satelite.custo_medio == Decimal("30.000000")

    # 5. SAÍDA da Farmácia Satélite para o Setor UTI: 10 unidades (= 1 Caixa)
    resp_saida = admin_client.post(
        "/api/v1/movimentacoes-estoque/",
        {
            "tipo": "SAIDA",
            "setor_id": setor_uti.id,
            "itens": [
                {
                    "produto_id": prod.id,
                    "quantidade": "10",
                    "lote_id": lote_id,
                    "estoque_origem_id": farmacia_satelite.id,
                }
            ],
        },
        format="json",
    )
    assert resp_saida.status_code == 201
    assert resp_saida.data["centro_custo_id"] == 10
    item_saida_id = resp_saida.data["itens"][0]["id"]
    saldo_satelite.refresh_from_db()
    assert saldo_satelite.quantidade == Decimal("1.000000")

    # 6. DEVOLUÇÃO parcial: devolve 5 unidades (= 0.5 Caixa) para a Farmácia Satélite
    resp_dev = admin_client.post(
        "/api/v1/movimentacoes-estoque/devolucao/",
        {
            "itens": [
                {
                    "movimentacao_origem_id": item_saida_id,
                    "quantidade": "5",
                }
            ]
        },
        format="json",
    )
    assert resp_dev.status_code == 201
    assert resp_dev.data["tipo"] == "DEVOLUCAO"
    assert resp_dev.data["centro_custo_id"] == 10
    saldo_satelite.refresh_from_db()
    assert saldo_satelite.quantidade == Decimal("1.500000")

    # 7. Verifica logs de auditoria gerados automaticamente pelo AuditableModelMixin
    logs_count = LogAuditoria.objects.filter(entidade="movimentacoes_estoque").count()
    assert logs_count >= 4


@pytest.mark.django_db
def test_pedidos_de_estoque_e_geracao_automatica_no_atendimento(admin_client):
    almox = Estoque.objects.create(nome="Farmácia Ambulatorial")
    un = UnidadeMedida.objects.create(nome="Comprimido", sigla="COMP")
    cat = CategoriaProduto.objects.create(nome="Analgésicos", sigla="ANALG", rastreia_lote_validade=False)
    prod = Produto.objects.create(
        nome="Dipirona 500mg",
        unidade=un,
        fator_conversao=Decimal("1"),
        valor_unitario=Decimal("1.00"),
        categoria=cat,
        estoque_padrao=almox,
    )

    # Abastece 100 comprimidos
    admin_client.post(
        "/api/v1/movimentacoes-estoque/",
        {
            "tipo": "ENTRADA",
            "itens": [
                {
                    "produto_id": prod.id,
                    "quantidade": "100",
                    "valor_unitario": "1.00",
                    "estoque_destino_id": almox.id,
                }
            ],
        },
        format="json",
    )

    # 1. Finaliza um atendimento com Dipirona prescrita -> gera PedidoEstoque automaticamente
    crm = Conselho.objects.create(nome="CRM", sigla="CRM")
    esp = Especialidade.objects.create(nome="Clínica")
    prof = Profissional.objects.create(
        nome="Dr. Pedro",
        registro_conselho="11223",
        cpf="66677788899",
        tipo_de_profissional="MEDICO",
        nivel_profissional="SUPERIOR",
        conselho=crm,
    )
    pac = Paciente.objects.create(
        numero_prontuario="7654321",
        nome="Lucas Lima",
        cpf="55544433322",
        data_nascimento="1995-03-10",
        raca_cor="Branca",
        religiao="Católica",
        sexo="M",
        nome_mae="Marta Lima",
    )

    resp_at = admin_client.post(
        "/api/v1/atendimentos/",
        {"paciente_id": pac.id, "profissional_id": prof.id, "especialidade_id": esp.id},
        format="json",
    )
    atendimento_id = resp_at.data["id"]

    resp_fin_at = admin_client.patch(
        f"/api/v1/atendimentos/{atendimento_id}/",
        {
            "status": "ATENDIMENTO_FINALIZADO",
            "produtos": [
                {
                    "produto_id": prod.id,
                    "dosagem": "1",
                    "tipo_dosagem": "COMP",
                    "via": "Oral",
                }
            ],
        },
        format="json",
    )
    assert resp_fin_at.status_code == 200

    # Verifica que o pedido foi criado automaticamente para o atendimento
    resp_pedidos = admin_client.get(f"/api/v1/pedidos-estoque/?atendimento_id={atendimento_id}")
    assert resp_pedidos.status_code == 200
    assert resp_pedidos.data["total"] == 1
    pedido = resp_pedidos.data["dados"][0]
    pedido_id = pedido["id"]
    item_id = pedido["itens"][0]["id"]

    # 2. Valida e finaliza o pedido -> baixa automática no saldo de estoque
    resp_val = admin_client.patch(
        f"/api/v1/pedidos-estoque/item/{item_id}/validar/",
        {"quantidade_atendida": "1", "status": "ATENDIDO"},
        format="json",
    )
    assert resp_val.status_code == 200

    resp_fin_ped = admin_client.post(f"/api/v1/pedidos-estoque/{pedido_id}/finalizar/", format="json")
    assert resp_fin_ped.status_code == 200
    assert resp_fin_ped.data["status"] == "ATENDIDO"

    saldo = SaldoEstoque.objects.get(estoque=almox, produto=prod)
    assert saldo.quantidade == Decimal("99.000000")
