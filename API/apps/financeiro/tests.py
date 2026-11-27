import json
import pytest
from decimal import Decimal
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Conselho, Especialidade, Permission, Profissional, Role, RolePermission, Usuario
from apps.assistencial.models import Atendimento, AtendimentoProcedimento, Paciente, Procedimento, StatusAtendimento
from apps.estoque.models import Fornecedor
from apps.financeiro.models import Boleto, ContaPagar, NotaFiscal


@pytest.fixture
def auth_financeiro_client(db):
    role = Role.objects.create(nome="Gestor Financeiro", descricao="Acesso total ao modulo financeiro")
    perms = [
        "beneficiario_financeiro:ler", "beneficiario_financeiro:criar", "beneficiario_financeiro:atualizar",
        "nota_fiscal:ler", "nota_fiscal:criar", "nota_fiscal:atualizar", "nota_fiscal:excluir",
        "boleto:ler", "boleto:criar", "boleto:atualizar", "boleto:excluir",
        "conta_pagar:ler", "conta_pagar:criar", "conta_pagar:atualizar", "conta_pagar:cancelar",
        "conta_pagar:pagar", "conta_pagar:estornar", "conta_pagar:pagina",
        "faturamento:ler", "faturamento:finalizar", "faturamento:configurar",
        "dashboard:admin", "dashboard:recepcao", "dashboard:atendimento", "dashboard:triagem",
        "dashboard:internacao", "dashboard:estoque", "dashboard:financeiro",
        "relatorio:atendimento", "relatorio:financeiro", "relatorio:internacao", "relatorio:estoque",
        "setor:ler",
    ]
    for p_name in perms:
        perm, _ = Permission.objects.get_or_create(nome=p_name, defaults={"descricao": p_name})
        RolePermission.objects.get_or_create(role=role, permission=perm)

    conselho = Conselho.objects.create(nome="Conselho Regional de Medicina", sigla="CRM")
    esp = Especialidade.objects.create(nome="Ortopedia", ativo=True)
    prof = Profissional.objects.create(
        nome="Dra. Helena Financeiro",
        cpf="25252525252",
        conselho=conselho,
        registro_conselho="99887-SP",
        tipo_de_profissional="MEDICO",
        nivel_profissional="SUPERIOR",
    )
    user = Usuario.objects.create_user(
        cpf="25252525252",
        email="helena.financeiro@meddocs.com",
        nome="Dra. Helena Financeiro",
        password="Password123!",
        role=role,
        profissional=prof,
        ativo=True,
        password_change_required=False,
    )
    client = APIClient()
    client.force_authenticate(user=user)
    return client, user, prof, esp


@pytest.mark.django_db
def test_nota_fiscal_boleto_conta_pagar_sincronizacao_rateio_e_estorno(auth_financeiro_client):
    client, user, prof, esp = auth_financeiro_client

    # 1. Criar Categorias de Despesa e Centros de Custo
    cat = client.post("/api/v1/contas-pagar/categorias/", {"nome": "Insumos Hospitalares"}, format="json").data
    cc_1 = client.post("/api/v1/contas-pagar/centros-custo/", {"nome": "UTI Adulto"}, format="json").data
    cc_2 = client.post("/api/v1/contas-pagar/centros-custo/", {"nome": "Pronto Atendimento"}, format="json").data

    res_setor_cc = client.get("/api/v1/setores/centros-custo/")
    assert res_setor_cc.status_code == 200
    assert len(res_setor_cc.data) == 2

    # 2. Criar Fornecedor, Tipo de Material e Nota Fiscal
    forn = Fornecedor.objects.create(
        razao_social="Distribuidora Médica Brasil LTDA",
        nome_fantasia="MedBrasil",
        cnpj="12345678000190",
        ativo=True,
    )
    tm = client.post("/api/v1/notas-fiscais/tipos-material/", {"nome": "Medicamentos e Correlatos"}, format="json").data

    res_nf = client.post(
        "/api/v1/notas-fiscais/",
        {
            "numero": "NF-2026-001",
            "serie": "1",
            "chave_acesso": "35261112345678000190550010000000011000000015",
            "fornecedor_id": forn.id,
            "emitente_nome": forn.razao_social,
            "emitente_cnpj_cpf": forn.cnpj,
            "tipo_material_id": tm["id"],
            "data_emissao": "2026-11-10",
            "valor_produtos": "1500.00",
            "valor_total": "1500.00",
        },
        format="json",
    )
    assert res_nf.status_code == 201
    nf_id = res_nf.data["id"]
    assert res_nf.data["status"] == "PENDENTE"

    # 3. Criar Boleto vinculado à Nota Fiscal com gerar_conta_pagar=True
    res_bol = client.post(
        "/api/v1/boletos/",
        {
            "nota_fiscal_id": nf_id,
            "fornecedor_id": forn.id,
            "numero_documento": "BOL-001/2026",
            "beneficiario_nome": forn.razao_social,
            "beneficiario_cnpj_cpf": forn.cnpj,
            "data_emissao": "2026-11-10",
            "data_vencimento": "2026-12-10",
            "valor": "1500.00",
            "gerar_conta_pagar": True,
            "categoria_despesa_id": cat["id"],
            "centro_custo_id": cc_1["id"],
            "competencia": "2026-11-01",
        },
        format="json",
    )
    assert res_bol.status_code == 201
    bol_id = res_bol.data["id"]

    conta_bol = ContaPagar.objects.filter(boleto_id=bol_id).first()
    assert conta_bol is not None
    assert conta_bol.valor_liquido == Decimal("1500.00")

    # 4. Pagar a conta do boleto e verificar sincronização (Conta PAGA -> Boleto PAGO -> Nota Fiscal PAGA)
    res_pag = client.post(
        f"/api/v1/contas-pagar/{conta_bol.id}/pagamentos/",
        {
            "payload": json.dumps({
                "data_pagamento": "2026-11-20",
                "valor": "1500.00",
                "forma_pagamento": "PIX",
                "conta_bancaria": "Banco do Brasil",
                "numero_transacao": "E2E123456",
            })
        },
    )
    assert res_pag.status_code == 200
    assert res_pag.data["status"] == "PAGA"
    assert Decimal(str(res_pag.data["saldo_aberto"])) == Decimal("0.00")

    assert client.get(f"/api/v1/boletos/{bol_id}/").data["status"] == "PAGO"
    assert client.get(f"/api/v1/notas-fiscais/{nf_id}/").data["status"] == "PAGA"

    # 5. Criar Conta a Pagar com Rateio (60% / 40%), pagar parcialmente, corrigir e estornar
    ben = client.post(
        "/api/v1/beneficiarios-financeiros/",
        {"nome": "Concessionária de Energia", "documento": "98765432000110", "tipo": "CONCESSIONARIA"},
        format="json",
    ).data

    res_cp = client.post(
        "/api/v1/contas-pagar/",
        {
            "descricao": "Fatura de Energia Elétrica",
            "beneficiario_id": ben["id"],
            "categoria_id": cat["id"],
            "centro_custo_id": cc_1["id"],
            "competencia": "2026-11-15",
            "data_vencimento": "2026-11-28",
            "valor_original": "1000.00",
            "rateios": [
                {"centro_custo_id": cc_1["id"], "percentual": "60.0000"},
                {"centro_custo_id": cc_2["id"], "percentual": "40.0000"},
            ],
        },
        format="json",
    )
    assert res_cp.status_code == 201
    cp_id = res_cp.data["id"]
    assert len(res_cp.data["rateios"]) == 2

    res_p1 = client.post(
        f"/api/v1/contas-pagar/{cp_id}/pagamentos/",
        {
            "data_pagamento": "2026-11-21",
            "valor": "400.00",
            "forma_pagamento": "TED",
        },
        format="json",
    )
    assert res_p1.status_code == 200
    assert res_p1.data["status"] == "PARCIALMENTE_PAGA"
    pag_1_id = res_p1.data["pagamentos"][0]["id"]

    # Corrigir pagamento de 400.00 para 1000.00
    res_corr = client.post(
        f"/api/v1/contas-pagar/{cp_id}/pagamentos/{pag_1_id}/corrigir/",
        {
            "data_pagamento": "2026-11-21",
            "valor": "1000.00",
            "forma_pagamento": "TED",
            "motivo": "Valor digitado a menor no lançamento inicial",
        },
        format="json",
    )
    assert res_corr.status_code == 200
    assert res_corr.data["status"] == "PAGA"

    pag_ativo = next(p for p in res_corr.data["pagamentos"] if not p["estornado"])
    res_est = client.post(
        f"/api/v1/contas-pagar/{cp_id}/pagamentos/{pag_ativo['id']}/estornar/",
        {"motivo": "Estorno de teste para auditoria"},
        format="json",
    )
    assert res_est.status_code == 200
    assert res_est.data["status"] == "PENDENTE"


@pytest.mark.django_db
def test_recorrencias_faturamento_contrato_profissional_dashboard_e_relatorios(auth_financeiro_client):
    client, user, prof, esp = auth_financeiro_client

    cat = client.post("/api/v1/contas-pagar/categorias/", {"nome": "Honorários e Serviços"}, format="json").data
    cc = client.post("/api/v1/contas-pagar/centros-custo/", {"nome": "Ambulatório Geral"}, format="json").data

    # 1. Criar recorrência financeira e executar geração automática + management command
    hoje = timezone.localdate()
    inicio_mes = hoje.replace(day=1)
    res_rec = client.post(
        "/api/v1/contas-pagar/recorrencias/",
        {
            "descricao": "Aluguel do Prédio Anexo",
            "tipo_beneficiario": "OUTRO",
            "beneficiario_nome": "Imobiliária Central",
            "categoria_id": cat["id"],
            "centro_custo_id": cc["id"],
            "valor": "5000.00",
            "data_inicio": inicio_mes.isoformat(),
            "periodicidade_meses": 1,
            "dia_vencimento": 15,
        },
        format="json",
    )
    assert res_rec.status_code == 201

    call_command("processar_recorrencias", "--forcar")
    res_execs = client.get("/api/v1/contas-pagar/recorrencias/execucoes/")
    assert res_execs.status_code == 200
    assert len(res_execs.data) >= 1
    assert res_execs.data[0]["contas_geradas"] == 1

    # 2. Criar Atendimento finalizado com Procedimento e Contrato Profissional
    paciente = Paciente.objects.create(
        nome="Fernanda Faturamento",
        cpf="19191919191",
        data_nascimento="1990-04-12",
        sexo="FEMININO",
    )
    proc = Procedimento.objects.create(
        codigo="0301010072",
        nome="Consulta Médica em Atenção Especializada",
        valor=Decimal("150.00"),
        ativo=True,
    )
    agora = timezone.now()
    atendimento = Atendimento.objects.create(
        num_ficha=1001,
        paciente=paciente,
        profissional=prof,
        especialidade=esp,
        status=StatusAtendimento.ATENDIMENTO_FINALIZADO,
        data_inicio=agora,
        data_termino=agora,
        valor=Decimal("200.00"),
    )
    AtendimentoProcedimento.objects.create(
        atendimento=atendimento,
        procedimento=proc,
        observacoes="Procedimento clínico ambulatorial",
    )

    res_contrato = client.post(
        "/api/v1/contas-pagar/contratos-profissionais/",
        {
            "profissional_id": prof.id,
            "data_inicio": inicio_mes.isoformat(),
            "valor_por_consulta": "120.00",
            "incluir_procedimentos": True,
            "categoria_id": cat["id"],
            "centro_custo_id": cc["id"],
            "dia_vencimento": 10,
            "meses_apos_competencia": 1,
        },
        format="json",
    )
    assert res_contrato.status_code == 201
    contrato_id = res_contrato.data["id"]

    # Tentar apurar o contrato antes de faturar o atendimento -> deve bloquear (400)
    res_apur_bloqueada = client.post(
        f"/api/v1/contas-pagar/contratos-profissionais/{contrato_id}/apuracoes/",
        {"competencia": inicio_mes.isoformat(), "descontos": "0.00", "acrescimos": "0.00"},
        format="json",
    )
    assert res_apur_bloqueada.status_code == 400
    assert "aguardando faturamento" in str(res_apur_bloqueada.data)

    # 3. Iniciar e Finalizar o Faturamento do Atendimento
    res_fat_ini = client.post(f"/api/v1/faturamento/atendimentos/{atendimento.id}/iniciar/")
    assert res_fat_ini.status_code == 200
    assert res_fat_ini.data["status"] == StatusAtendimento.FATURAMENTO_PENDENTE

    res_fat_fim = client.post(
        f"/api/v1/faturamento/atendimentos/{atendimento.id}/finalizar/",
        {
            "competencia": inicio_mes.isoformat(),
            "observacoes": "Faturamento conferido",
            "itens": [
                {
                    "procedimento_id": proc.id,
                    "profissional_id": prof.id,
                    "quantidade": "1.00",
                    "valor_unitario": "150.00",
                }
            ],
        },
        format="json",
    )
    assert res_fat_fim.status_code == 200
    assert res_fat_fim.data["status"] == StatusAtendimento.FATURAMENTO_FINALIZADO
    assert Decimal(str(res_fat_fim.data["valor_total"])) == Decimal("150.00")

    # 4. Apurar o contrato profissional após o faturamento (1 consulta = 120.00 + 1 proc = 150.00 -> 270.00)
    res_apur = client.post(
        f"/api/v1/contas-pagar/contratos-profissionais/{contrato_id}/apuracoes/",
        {"competencia": inicio_mes.isoformat(), "descontos": "20.00", "acrescimos": "0.00"},
        format="json",
    )
    assert res_apur.status_code == 201
    assert res_apur.data["quantidade_consultas"] == 1
    assert Decimal(str(res_apur.data["valor_bruto"])) == Decimal("270.00")
    assert Decimal(str(res_apur.data["valor_liquido"])) == Decimal("250.00")

    # 5. Validar endpoints de Dashboard e Relatórios
    for dash_url in (
        "/api/v1/dashboard/admin/",
        "/api/v1/dashboard/recepcao/",
        "/api/v1/dashboard/profissional/",
        "/api/v1/dashboard/triagem/",
        "/api/v1/dashboard/internacao/",
        "/api/v1/dashboard/estoque/",
        "/api/v1/dashboard/financeiro",
    ):
        res_dash = client.get(dash_url)
        assert res_dash.status_code == 200

    res_dash_admin = client.get("/api/v1/dashboard/admin/")
    assert res_dash_admin.status_code == 200
    assert res_dash_admin.data["total_pacientes"] >= 1

    res_dash_gestao = client.get("/api/v1/dashboard/financeiro/gestao/")
    assert res_dash_gestao.status_code == 200
    assert Decimal(str(res_dash_gestao.data["saldo_aberto"])) == Decimal("5250.00")

    res_rel_atend = client.get(
        f"/api/v1/relatorios/?data_inicio={inicio_mes.isoformat()}&data_fim={hoje.isoformat()}&situacao_faturamento=FATURADO"
    )
    assert res_rel_atend.status_code == 200
    assert res_rel_atend.data["total_atendimentos"] == 1

    res_rel_desp = client.get(
        f"/api/v1/relatorios/financeiro/despesas/?data_inicio={inicio_mes.isoformat()}&data_fim=2027-12-31&agrupamento=categoria"
    )
    assert res_rel_desp.status_code == 200
    assert res_rel_desp.data["total_contas"] >= 2
