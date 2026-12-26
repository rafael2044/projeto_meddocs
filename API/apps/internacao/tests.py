import pytest
from decimal import Decimal
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Conselho, Especialidade, Permission, Profissional, Role, RolePermission, Setor, Usuario
from apps.assistencial.models import CID, Paciente, Procedimento
from apps.estoque.models import (
    CategoriaProduto,
    Estoque,
    FormaFarmaceutica,
    Medicamento,
    PedidoEstoque,
    Produto,
    TipoDosagem,
    UnidadeMedida,
    ViaAdministracao,
)
from apps.internacao.models import PedidoBolsaSangue, StatusLeitoPadrao


@pytest.fixture
def auth_doctor_client(db):
    role = Role.objects.create(nome="Medico Hospitalar", descricao="Acesso completo internacao")
    perms = [
        "enfermaria:ler", "enfermaria:criar", "enfermaria:atualizar", "enfermaria:excluir",
        "leito:ler", "leito:criar", "leito:atualizar", "leito:excluir",
        "tipo_leito:ler", "tipo_leito:criar", "tipo_leito:atualizar", "tipo_leito:excluir",
        "status_leito:ler", "status_leito:criar", "status_leito:atualizar", "status_leito:excluir",
        "atributo_leito:ler", "atributo_leito:criar", "atributo_leito:atualizar", "atributo_leito:excluir",
        "quarto:ler", "quarto:criar", "quarto:atualizar", "quarto:excluir",
        "internacao:ler", "internacao:criar", "internacao:atualizar",
        "configuracao:atualizar",
        "acompanhante:ler", "acompanhante:criar", "acompanhante:registrar_saida",
        "sinal_vital:ler", "sinal_vital:criar",
        "balanco_hidrico:ler", "balanco_hidrico:criar", "item_balanco:gerenciar",
        "evolucao:ler", "evolucao:criar",
        "modelo_evolucao:ler", "modelo_evolucao:criar", "modelo_evolucao:atualizar", "modelo_evolucao:excluir",
        "dieta:gerenciar",
        "inalador:ler", "inalador:criar", "inalador:atualizar", "inalador:excluir",
        "monitorizacao:ler", "monitorizacao:criar", "monitorizacao:atualizar", "monitorizacao:excluir",
        "modelo_prescricao:ler", "modelo_prescricao:criar", "modelo_prescricao:atualizar", "modelo_prescricao:excluir",
        "prescricao:ler", "prescricao:criar", "prescricao:atualizar", "prescricao:excluir",
        "inter_consulta:listar", "inter_consulta:visualizar", "inter_consulta:criar", "inter_consulta:parecer", "inter_consulta:editar",
        "banco_sangue:hemocomponente:ler", "banco_sangue:hemocomponente:criar", "banco_sangue:hemocomponente:atualizar", "banco_sangue:hemocomponente:excluir",
        "banco_sangue:bolsa:ler", "banco_sangue:bolsa:criar", "banco_sangue:bolsa:movimentar",
        "banco_sangue:pedido:ler", "banco_sangue:pedido:criar", "banco_sangue:pedido:atualizar",
        "paciente:ler", "atendimento:ler",
    ]
    perms += [f"escala_{escala}:{acao}" for escala in ("glasgow", "braden", "news", "fugulin", "maddox") for acao in ("pagina", "ler", "criar")]
    perms += [f"{tipo}:{acao}" for tipo in ("alta_medica", "alta_hospitalar") for acao in ("pagina", "ler", "criar", "atualizar", "excluir")]
    for p_name in perms:
        perm, _ = Permission.objects.get_or_create(nome=p_name, defaults={"descricao": p_name})
        RolePermission.objects.get_or_create(role=role, permission=perm)

    conselho = Conselho.objects.create(nome="Conselho Regional de Medicina", sigla="CRM")
    esp = Especialidade.objects.create(nome="Clínica Médica", ativo=True)
    prof = Profissional.objects.create(
        nome="Dr. Carlos Internação",
        cpf="61616161616",
        conselho=conselho,
        registro_conselho="12345-SP",
        tipo_de_profissional="MEDICO",
        nivel_profissional="SUPERIOR",
    )
    user = Usuario.objects.create_user(
        cpf="61616161616",
        email="carlos.internacao@meddocs.com",
        nome="Dr. Carlos Internação",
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
def test_fluxo_enfermaria_leito_internacao_acompanhante_transferencia_e_alta(auth_doctor_client):
    client, user, prof, esp = auth_doctor_client
    setor = Setor.objects.create(nome="Internação Adulto", ativo=True)

    # 1. Criar enfermaria, quarto e 2 leitos
    res_enf = client.post(
        "/api/v1/enfermarias/",
        {"nome": "Enfermaria Ala Norte", "setor_id": setor.id, "capacidade_leitos": 10, "ativo": True},
        format="json",
    )
    assert res_enf.status_code == 201
    enf_id = res_enf.data["id"]

    res_cat = client.get("/api/v1/leitos/catalogos/")
    assert res_cat.status_code == 200
    assert len(res_cat.data["tipos"]) >= 6
    assert len(res_cat.data["status"]) >= 3

    res_quarto = client.post(
        "/api/v1/quartos/",
        {"nome": "Quarto 01", "is_isolamento": False, "enfermaria_id": enf_id},
        format="json",
    )
    assert res_quarto.status_code == 201
    quarto_id = res_quarto.data["id"]

    res_l1 = client.post(
        "/api/v1/leitos/",
        {"numero": "101-A", "enfermaria_id": enf_id, "tipo": "ENFERMARIA", "status": "LIVRE", "quarto_id": quarto_id},
        format="json",
    )
    assert res_l1.status_code == 201
    leito_1_id = res_l1.data["id"]
    assert res_l1.data["disponivel"] is True

    res_l2 = client.post(
        "/api/v1/leitos/",
        {"numero": "102-B", "enfermaria_id": enf_id, "tipo": "UTI", "status": "LIVRE", "quarto_id": quarto_id},
        format="json",
    )
    assert res_l2.status_code == 201
    leito_2_id = res_l2.data["id"]

    # 2. Cadastrar opções de internação (procedencia, carater, clinica, vinculo)
    opcoes_ids = {}
    for tipo, nome in [
        ("procedencia", "Pronto Socorro"),
        ("carater", "Urgência"),
        ("clinica", "Médica"),
        ("vinculo", "Cônjuge"),
    ]:
        r_op = client.post(f"/api/v1/internacoes/cadastros/{tipo}/", {"nome": nome, "ativo": True}, format="json")
        assert r_op.status_code == 201
        opcoes_ids[tipo] = r_op.data["id"]

    paciente = Paciente.objects.create(
        nome="João Internado Silva",
        cpf="72727272727",
        data_nascimento="1980-05-10",
        sexo="MASCULINO",
        cartao_sus="898001122334455",
    )
    cid = CID.objects.create(codigo="J18.9", descricao="Pneumonia não especificada")
    proc = Procedimento.objects.create(nome="Tratamento de Pneumonia", valor=Decimal("500.00"), ativo=True)

    # 3. Criar internação com acompanhante inicial
    res_int = client.post(
        "/api/v1/internacoes/",
        {
            "paciente_id": paciente.id,
            "enfermaria_id": enf_id,
            "leito_id": leito_1_id,
            "data_internacao": timezone.now().isoformat(),
            "laudo_aih": True,
            "procedimento_id": proc.id,
            "procedencia_id": opcoes_ids["procedencia"],
            "cid_principal_id": cid.id,
            "carater_id": opcoes_ids["carater"],
            "medico_id": prof.id,
            "clinica_id": opcoes_ids["clinica"],
            "especialidade_id": esp.id,
            "motivo_internacao": "Dispneia e febre alta",
            "acompanhante": {
                "nome": "Maria Esposa Silva",
                "cpf": "83838383838",
                "vinculo_id": opcoes_ids["vinculo"],
                "telefone": "(11) 98888-7777",
            },
        },
        format="json",
    )
    assert res_int.status_code == 201
    internacao_id = res_int.data["id"]
    assert res_int.data["status"] == "ATIVA"
    assert res_int.data["acompanhante"]["nome"] == "Maria Esposa Silva"

    # Verificar que o leito 101-A ficou OCUPADO
    res_l1_check = client.get(f"/api/v1/leitos/{leito_1_id}/")
    assert res_l1_check.data["status"] == "OCUPADO"
    assert res_l1_check.data["disponivel"] is False

    # 4. Trocar acompanhante e registrar visitante
    res_troca = client.post(
        f"/api/v1/internacoes/{internacao_id}/acompanhantes/",
        {
            "nome": "Pedro Irmão Silva",
            "cpf": "94949494949",
            "vinculo_id": opcoes_ids["vinculo"],
            "telefone": "11977776666",
            "motivo_troca": "Revezamento familiar noturno",
        },
        format="json",
    )
    assert res_troca.status_code == 201

    res_vis = client.post(
        f"/api/v1/internacoes/{internacao_id}/visitantes/",
        {
            "nome": "Lucas Visitante",
            "cpf": "51515151515",
            "vinculo_id": opcoes_ids["vinculo"],
            "telefone": "11966665555",
        },
        format="json",
    )
    assert res_vis.status_code == 201
    vis_id = res_vis.data["id"]
    assert res_vis.data["ativo"] is True

    res_saida_vis = client.post(f"/api/v1/visitantes/{vis_id}/registrar-saida/")
    assert res_saida_vis.status_code == 200
    assert res_saida_vis.data["ativo"] is False

    # 5. Transferir de leito (101-A -> 102-B)
    res_transf = client.post(
        f"/api/v1/internacoes/{internacao_id}/transferir/",
        {
            "internacao_id": internacao_id,
            "enfermaria_origem_id": enf_id,
            "leito_origem_id": leito_1_id,
            "enfermaria_destino_id": enf_id,
            "leito_destino_id": leito_2_id,
            "motivo": "Necessidade de monitorização intensiva",
        },
        format="json",
    )
    assert res_transf.status_code == 200
    assert client.get(f"/api/v1/leitos/{leito_1_id}/").data["disponivel"] is True
    assert client.get(f"/api/v1/leitos/{leito_2_id}/").data["disponivel"] is False

    # 6. Realizar alta hospitalar e verificar liberação do leito 102-B
    res_alta = client.post(
        f"/api/v1/internacoes/{internacao_id}/alta/",
        {
            "condicao_alta": "MELHORADO",
            "diagnostico_alta": "Pneumonia comunitária tratada",
            "resumo_alta": "Paciente afebril há 48h",
            "orientacoes_alta": "Retorno ambulatorial em 7 dias",
        },
        format="json",
    )
    assert res_alta.status_code == 200
    assert res_alta.data["status"] == "ALTA"
    assert client.get(f"/api/v1/leitos/{leito_2_id}/").data["disponivel"] is True


@pytest.mark.django_db
def test_cuidados_clinicos_sinais_vitais_balanco_escalas_evolucao_e_interconsulta(auth_doctor_client):
    client, user, prof, esp = auth_doctor_client
    setor = Setor.objects.create(nome="Clínica Cirúrgica", ativo=True)
    enf = client.post(
        "/api/v1/enfermarias/",
        {"nome": "Enfermaria B", "setor_id": setor.id, "capacidade_leitos": 5, "ativo": True},
        format="json",
    ).data
    leito = client.post(
        "/api/v1/leitos/",
        {"numero": "201", "enfermaria_id": enf["id"], "tipo": "ENFERMARIA", "status": "LIVRE"},
        format="json",
    ).data

    proc_op = client.post("/api/v1/internacoes/cadastros/procedencia/", {"nome": "Ambulatório"}).data
    car_op = client.post("/api/v1/internacoes/cadastros/carater/", {"nome": "Eletivo"}).data
    clin_op = client.post("/api/v1/internacoes/cadastros/clinica/", {"nome": "Cirúrgica"}).data

    paciente = Paciente.objects.create(
        nome="Ana Cuidados Clínicos",
        cpf="43434343434",
        data_nascimento="1975-03-15",
        sexo="FEMININO",
    )
    internacao = client.post(
        "/api/v1/internacoes/",
        {
            "paciente_id": paciente.id,
            "enfermaria_id": enf["id"],
            "leito_id": leito["id"],
            "laudo_aih": False,
            "procedencia_id": proc_op["id"],
            "carater_id": car_op["id"],
            "medico_id": prof.id,
            "clinica_id": clin_op["id"],
            "especialidade_id": esp.id,
        },
        format="json",
    ).data
    int_id = internacao["id"]

    # 1. Sinais Vitais (cálculo de PAM = (120 + 2*80)/3 = 93.33)
    res_sv = client.post(
        f"/api/v1/internacoes/{int_id}/sinais-vitais/",
        {
            "data_registro": "2026-11-22",
            "hora_registro": "08:30:00",
            "temperatura": "36.80",
            "frequencia_cardiaca": 78,
            "pas": 120,
            "pad": 80,
            "frequencia_respiratoria": 16,
            "saturacao_o2": 98,
            "glicemia": 95,
            "escala_dor": 2,
            "observacoes": "Paciente estável",
        },
        format="json",
    )
    assert res_sv.status_code == 201
    assert Decimal(str(res_sv.data["pam"])) == Decimal("93.33")

    # 2. Balanço Hídrico (Ganhos - Perdas = Saldo)
    via = ViaAdministracao.objects.create(nome="Endovenosa", ativo=True)
    item_ganho = client.post(
        "/api/v1/itens-balanco/",
        {"descricao": "Soro Fisiológico 0,9%", "tipo": "GANHO", "status": True},
        format="json",
    ).data
    item_perda = client.post(
        "/api/v1/itens-balanco/",
        {"descricao": "Diurese Espontânea", "tipo": "PERDA", "status": True},
        format="json",
    ).data

    r_bh1 = client.post(
        f"/api/v1/internacoes/{int_id}/balanco-hidrico/",
        {
            "tipo_registro": "GANHO",
            "data_registro": "2026-11-22",
            "hora_registro": "09:00:00",
            "item_id": item_ganho["id"],
            "via_id": via.id,
            "volume_ml": "1000.00",
        },
        format="json",
    )
    assert r_bh1.status_code == 201

    r_bh2 = client.post(
        f"/api/v1/internacoes/{int_id}/balanco-hidrico/",
        {
            "tipo_registro": "PERDA",
            "data_registro": "2026-11-22",
            "hora_registro": "11:00:00",
            "item_id": item_perda["id"],
            "via_id": via.id,
            "volume_ml": "650.00",
        },
        format="json",
    )
    assert r_bh2.status_code == 201

    res_bh_list = client.get(f"/api/v1/internacoes/{int_id}/balanco-hidrico/")
    assert res_bh_list.status_code == 200
    assert Decimal(res_bh_list.data["resumo"]["total_ganhos"]) == Decimal("1000.00")
    assert Decimal(res_bh_list.data["resumo"]["total_perdas"]) == Decimal("650.00")
    assert Decimal(res_bh_list.data["resumo"]["saldo_hidrico"]) == Decimal("350.00")

    # 3. Escalas Assistenciais: Glasgow, Braden e NEWS
    res_glasgow = client.post(
        f"/api/v1/internacoes/{int_id}/escalas-assistenciais/glasgow/",
        {"abertura_ocular": 4, "resposta_verbal": 5, "resposta_motora": 6, "reatividade_pupilar": 0},
        format="json",
    )
    assert res_glasgow.status_code == 201
    assert res_glasgow.data["score_total"] == 15

    res_glasgow_nt = client.post(
        f"/api/v1/internacoes/{int_id}/escalas-assistenciais/glasgow/",
        {"abertura_ocular": 99, "resposta_verbal": 5, "resposta_motora": 6, "reatividade_pupilar": 0},
        format="json",
    )
    assert res_glasgow_nt.status_code == 201
    assert res_glasgow_nt.data["score_total"] == "NT"

    res_braden = client.post(
        f"/api/v1/internacoes/{int_id}/escalas-assistenciais/braden/",
        {
            "percepcao_sensorial": 4,
            "umidade": 3,
            "atividade": 3,
            "mobilidade": 3,
            "nutricao": 3,
            "friccao_cisalhamento": 2,
        },
        format="json",
    )
    assert res_braden.status_code == 201
    assert res_braden.data["score_total"] == 18

    res_news = client.post(
        f"/api/v1/internacoes/{int_id}/escalas-assistenciais/news/",
        {
            "frequencia_respiratoria": 22,  # 2 pts
            "frequencia_cardiaca": 95,      # 1 pt
            "pressao_sistolica": 105,       # 1 pt
            "temperatura": "38.5",          # 1 pt
            "nivel_consciencia": 1,         # 3 pts
        },
        format="json",
    )
    assert res_news.status_code == 201
    assert res_news.data["score_total"] == 8

    # 4. Evolução Clínica e Inter-Consulta
    res_ev = client.post(
        f"/api/v1/internacoes/{int_id}/evolucoes/",
        {
            "tipo": "MEDICA",
            "subjetivo": "Paciente refere melhora da dor",
            "objetivo": "BEG, corada, hidratada",
            "avaliacao": "Boa evolução pós-operatória",
            "plano": "Manter analgesia e hidratação",
        },
        format="json",
    )
    assert res_ev.status_code == 201

    esp_cardio = Especialidade.objects.create(nome="Cardiologia Hospitalar", ativo=True)
    res_ic = client.post(
        "/api/v1/inter-consultas/",
        {
            "internacao_id": int_id,
            "especialidade_solicitada_id": esp_cardio.id,
            "prioridade": "URGENTE",
            "motivo": "Avaliação de arritmia no pós-operatório",
            "hipotese_diagnostica": "Fibrilação atrial paroxística",
        },
        format="json",
    )
    assert res_ic.status_code == 201
    ic_id = res_ic.data["id"]

    res_ic_resp = client.put(
        f"/api/v1/inter-consultas/{ic_id}/responder/",
        {
            "parecer": "ECG em ritmo sinusal no momento",
            "conduta_sugerida": "Monitorização contínua por 24h",
        },
        format="json",
    )
    assert res_ic_resp.status_code == 200
    assert res_ic_resp.data["status"] == "RESPONDIDA"


@pytest.mark.django_db
def test_prescricao_antimicrobiano_reconstituicao_pedido_farmacia_e_banco_sangue(auth_doctor_client):
    client, user, prof, esp = auth_doctor_client
    setor = Setor.objects.create(nome="UTI Geral", ativo=True)
    enf = client.post(
        "/api/v1/enfermarias/",
        {"nome": "UTI 01", "setor_id": setor.id, "capacidade_leitos": 8, "ativo": True},
        format="json",
    ).data
    leito = client.post(
        "/api/v1/leitos/",
        {"numero": "UTI-01", "enfermaria_id": enf["id"], "tipo": "UTI", "status": "LIVRE"},
        format="json",
    ).data

    proc_op = client.post("/api/v1/internacoes/cadastros/procedencia/", {"nome": "Emergência"}).data
    car_op = client.post("/api/v1/internacoes/cadastros/carater/", {"nome": "Urgência"}).data
    clin_op = client.post("/api/v1/internacoes/cadastros/clinica/", {"nome": "Intensiva"}).data

    paciente = Paciente.objects.create(
        nome="Roberto UTI Prescrição",
        cpf="32323232323",
        data_nascimento="1965-09-20",
        sexo="MASCULINO",
    )
    internacao = client.post(
        "/api/v1/internacoes/",
        {
            "paciente_id": paciente.id,
            "enfermaria_id": enf["id"],
            "leito_id": leito["id"],
            "laudo_aih": True,
            "procedencia_id": proc_op["id"],
            "carater_id": car_op["id"],
            "medico_id": prof.id,
            "clinica_id": clin_op["id"],
            "especialidade_id": esp.id,
        },
        format="json",
    ).data
    int_id = internacao["id"]

    # Criar estoque farmácia, categoria antimicrobiana, medicamento com reconstituição e diluente
    Estoque.objects.create(nome="Farmácia Central Internação", ativo=True)
    unid = UnidadeMedida.objects.create(nome="Frasco-Ampola", sigla="FA", ativo=True)
    tipo_dos = TipoDosagem.objects.create(nome="Miligrama", ativo=True)
    tipo_dos_ml = TipoDosagem.objects.create(nome="Mililitro", ativo=True)
    forma = FormaFarmaceutica.objects.create(nome="Pó Liófilo Injetável", permite_reconstituicao=True, ativo=True)

    cat_atb = CategoriaProduto.objects.create(
        nome="Cefalosporinas",
        sigla="ATB",
        is_antimicrobiano=True,
        rastreia_lote_validade=True,
        ativo=True,
    )
    cat_dil = CategoriaProduto.objects.create(
        nome="Soluções Parenterais",
        sigla="SOL",
        is_antimicrobiano=False,
        rastreia_lote_validade=True,
        ativo=True,
    )

    solvente = Produto.objects.create(
        nome="Água para Injeção 10mL",
        categoria=cat_dil,
        unidade=unid,
        ativo=True,
    )
    med_solvente = Medicamento.objects.create(
        produto=solvente,
        nome=solvente.nome,
        is_diluente=True,
    )
    diluente = Produto.objects.create(
        nome="Soro Fisiológico 0,9% 100mL",
        categoria=cat_dil,
        unidade=unid,
        ativo=True,
    )
    ceftriaxona = Produto.objects.create(
        nome="Ceftriaxona 1g IV",
        categoria=cat_atb,
        unidade=unid,
        ativo=True,
    )
    Medicamento.objects.create(
        produto=ceftriaxona,
        nome=ceftriaxona.nome,
        forma_farmaceutica_ref=forma,
        exige_reconstituicao=True,
        solvente_reconstituicao=med_solvente,
        volume_reconstituicao=Decimal("10.0000"),
        concentracao_resultante_reconstituicao="100 mg/mL",
    )

    # Criar tipo de dieta médica e dieta nutrição
    res_dieta = client.post("/api/v1/dietas/", {"nome": "Dieta Pastosa Hipossódica", "ativo": True}, format="json")
    assert res_dieta.status_code == 201
    res_tipo_dieta = client.post("/api/v1/dietas/tipos/", {"nome": "Oral Pastosa", "ativo": True}, format="json")
    assert res_tipo_dieta.status_code == 201
    tipo_dieta_id = res_tipo_dieta.data["id"]

    # Criar hemocomponente e bolsa de sangue
    res_hemo = client.post(
        "/api/v1/banco-sangue/hemocomponente/",
        {
            "codigo": "CH-01",
            "descricao": "Concentrado de Hemácias Filtrado",
            "unidade_validade": "Dias",
            "valor_validade": 35,
            "temperatura": "2 a 6 °C",
            "tipo_hemocomponente": "Concentrado de Hemácias (CH)",
            "ativo": True,
        },
        format="json",
    )
    assert res_hemo.status_code == 201
    hemo_id = res_hemo.data["id"]

    res_bolsa = client.post(
        "/api/v1/banco-sangue/bolsas/",
        {
            "codigo_externo": "BOLSA-2026-001",
            "tipo_sanguineo": "O+",
            "hemocomponente_id": hemo_id,
            "volume_ml": 300,
            "data_validade": "2026-12-31T23:59:59Z",
        },
        format="json",
    )
    assert res_bolsa.status_code == 201
    bolsa_id = res_bolsa.data["id"]

    # Criar Prescrição #1 com Antimicrobiano + Diluente, Dieta e Hemoterapia
    res_presc = client.post(
        "/api/v1/prescricoes/",
        {
            "internacao_id": int_id,
            "tipo": "ATUAL",
            "orientacoes_gerais": "Cabeceira elevada a 30 graus",
            "itens": [
                {
                    "item_tipo": "MEDICACAO",
                    "ordem": 1,
                    "produto_id": ceftriaxona.id,
                    "item_nome": ceftriaxona.nome,
                    "horario_inicio": "10:00",
                    "detalhes_json": {
                        "dose_quantidade": "1",
                        "dose_unidade": "g",
                        "tipo_dosagem_id": tipo_dos.id,
                        "frequencia_tipo": "INTERVALO_HORAS",
                        "frequencia_valor": "12",
                        "duracao_tratamento_dias": 7,
                        "diluicao_configurada": {
                            "produto_id": diluente.id,
                            "volume": "100",
                            "tipo_dosagem_id": tipo_dos_ml.id,
                        },
                    },
                },
                {
                    "item_tipo": "DIETA",
                    "ordem": 2,
                    "item_nome": "Dieta Oral Pastosa",
                    "detalhes_json": {
                        "tipo_dieta_id": tipo_dieta_id,
                        "orientacao_original": "Fracionada em 6 refeições",
                    },
                },
                {
                    "item_tipo": "HEMOTERAPIA",
                    "ordem": 3,
                    "hemocomponente_id": hemo_id,
                    "item_nome": "Concentrado de Hemácias",
                    "detalhes_json": {
                        "quantidade": "1",
                        "tipo_sanguineo": "O+",
                        "nivel_urgencia": "URGENTE",
                    },
                },
            ],
        },
        format="json",
    )
    assert res_presc.status_code == 201
    presc_1_id = res_presc.data["id"]

    # Verificar tratamento antimicrobiano e reconstituição automática
    item_med = next(i for i in res_presc.data["itens"] if i["item_tipo"] == "MEDICACAO")
    tratamento_id = item_med["tratamento_id"]
    assert tratamento_id is not None
    assert item_med["dia_tratamento"] == 1
    assert item_med["detalhes_json"]["reconstituicao"]["solvente_id"] == solvente.id

    # Verificar pedido automático gerado na Farmácia (PRESC-...)
    pedido_est = PedidoEstoque.objects.filter(prescricao_id=presc_1_id).first()
    assert pedido_est is not None
    assert pedido_est.codigo_pedido.startswith("PRESC-")
    assert pedido_est.itens.count() == 3  # Ceftriaxona + Solvente de Reconstituição + Diluente

    from apps.estoque.serializers import PedidoEstoqueDetalheSerializer
    ped_data = PedidoEstoqueDetalheSerializer(pedido_est).data
    assert ped_data["internacao"] is not None
    assert ped_data["internacao"]["paciente"]["nome"] == "Roberto UTI Prescrição"
    assert ped_data["prescricao"]["id"] == presc_1_id
    assert len(ped_data["posologias"]) >= 1
    item_atb_ped = next(it for it in ped_data["itens"] if it["tratamento_id"] == tratamento_id)
    assert item_atb_ped["produto"]["is_antimicrobiano"] is True
    assert item_atb_ped["tratamento_suspenso"] is False

    # Verificar pedido automático gerado no Banco de Sangue (SANG-...) e atendê-lo
    pedido_sangue = PedidoBolsaSangue.objects.filter(prescricao_id=presc_1_id).first()
    assert pedido_sangue is not None
    item_pedido_sangue = pedido_sangue.itens.first()

    res_atend_sangue = client.post(
        f"/api/v1/banco-sangue/pedidos/{pedido_sangue.id}/atender/",
        {
            "pedido_id": pedido_sangue.id,
            "itens": [{"item_id": item_pedido_sangue.id, "bolsa_ids": [bolsa_id]}],
            "observacao": "Compatibilidade confirmada",
        },
        format="json",
    )
    assert res_atend_sangue.status_code == 200
    assert res_atend_sangue.data["status"] == "ATENDIDO"
    assert client.get(f"/api/v1/banco-sangue/bolsas/{bolsa_id}/").data["status"] == "LIBERADA"

    # Criar Prescrição #2 continuando o antimicrobiano (dia 2) e substituindo a Prescrição #1
    res_presc_2 = client.post(
        "/api/v1/prescricoes/",
        {
            "internacao_id": int_id,
            "tipo": "ATUAL",
            "itens": [
                {
                    "item_tipo": "MEDICACAO",
                    "ordem": 1,
                    "produto_id": ceftriaxona.id,
                    "tratamento_id": tratamento_id,
                    "dia_tratamento": 2,
                    "item_nome": ceftriaxona.nome,
                    "detalhes_json": {
                        "dose_quantidade": "1",
                        "dose_unidade": "g",
                    },
                }
            ],
        },
        format="json",
    )
    assert res_presc_2.status_code == 201
    assert res_presc_2.data["versao"] == 2
    assert res_presc_2.data["itens"][0]["continuacao_antimicrobiano"] is True
    assert res_presc_2.data["itens"][0]["dia_tratamento"] == 2
    assert client.get(f"/api/v1/prescricoes/{presc_1_id}/").data["status"] == "SUBSTITUIDA"

    # Suspender tratamento antimicrobiano
    res_susp = client.post(
        f"/api/v1/prescricoes/tratamentos/{tratamento_id}/suspender/",
        {"motivo": "Escalonamento para Meropenem após resultado de cultura"},
        format="json",
    )
    assert res_susp.status_code == 200
    assert res_susp.data["status"] == "SUSPENSO"

    # Verificar abas de internações e prescrições no Prontuário do Paciente
    res_pront_int = client.get(f"/api/v1/prontuario/{paciente.id}/internacoes/")
    assert res_pront_int.status_code == 200
    assert res_pront_int.data["total"] == 1

    res_pront_presc = client.get(f"/api/v1/prontuario/{paciente.id}/prescricoes/?internacao_id={int_id}")
    assert res_pront_presc.status_code == 200
    assert res_pront_presc.data["total"] == 2


@pytest.mark.django_db
def test_tratamento_antimicrobiano_suspensao_automatica_por_prazo():
    from datetime import date, timedelta
    from apps.internacao.models import StatusTratamentoAntimicrobiano, TratamentoAntimicrobiano
    from apps.internacao.services import TratamentoAntimicrobianoService

    # Dia inicial = 1, duração = 7 dias -> válido dias 1..7, expira em data_inicio + 7
    trat_d1 = TratamentoAntimicrobiano(
        data_inicio=date(2026, 11, 1),
        duracao_prevista_dias=7,
        dia_atual=1,
        status=StatusTratamentoAntimicrobiano.ATIVO,
    )
    assert TratamentoAntimicrobianoService.calcular_data_expiracao(trat_d1, dia_inicial=1) == date(2026, 11, 8)
    assert TratamentoAntimicrobianoService.esta_vencido(trat_d1, referencia=date(2026, 11, 7), dia_inicial=1) is False
    assert TratamentoAntimicrobianoService.esta_vencido(trat_d1, referencia=date(2026, 11, 8), dia_inicial=1) is True

    # Dia inicial = 3, duração = 7 dias -> restam 5 dias (D3..D7), expira em data_inicio + 5
    trat_d3 = TratamentoAntimicrobiano(
        data_inicio=date(2026, 11, 1),
        duracao_prevista_dias=7,
        dia_atual=3,
        status=StatusTratamentoAntimicrobiano.ATIVO,
    )
    assert TratamentoAntimicrobianoService.calcular_data_expiracao(trat_d3, dia_inicial=3) == date(2026, 11, 6)
    assert TratamentoAntimicrobianoService.esta_vencido(trat_d3, referencia=date(2026, 11, 5), dia_inicial=3) is False
    assert TratamentoAntimicrobianoService.esta_vencido(trat_d3, referencia=date(2026, 11, 6), dia_inicial=3) is True

