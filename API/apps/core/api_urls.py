from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.accounts.views import (
    ConselhoViewSet,
    DefinirSenhaView,
    EspecialidadeViewSet,
    MedDocsLogoutView,
    MedDocsTokenObtainPairView,
    MedDocsTokenRefreshView,
    PermissionViewSet,
    ProfissionalViewSet,
    RoleViewSet,
    SessionView,
    TrocarCargoView,
    SetorViewSet,
    UsuarioViewSet,
)
from apps.assistencial.views import (
    AgendamentoViewSet,
    AtendimentoViewSet,
    CIDViewSet,
    ExameViewSet,
    FichaExameViewSet,
    FilaSenhaViewSet,
    GuicheViewSet,
    LaudoExameDetailView,
    ModeloLaudoViewSet,
    PacienteViewSet,
    PacotePacienteViewSet,
    PacoteViewSet,
    ProcedimentoViewSet,
    ProntuarioBuscarPacientesView,
    ProntuarioRegistrosView,
    ProntuarioResumoView,
    SalaAtendimentoViewSet,
    TipoExameViewSet,
)
from apps.core.views import (
    CabecalhoDocumentoView,
    AuditoriaHistoricoEntidadeView,
    AuditoriaLogsView,
    ConfiguracaoClinicaDadosView,
    ConfiguracaoImpressaoView,
    ConfiguracaoDetailView,
    ConfiguracaoListView,
    ConfiguracaoNotificacaoView,
    RegrasFuncionamentoView,
    TestarEmailView,
    TestarWhatsAppView,
)
from apps.estoque.views import (
    CategoriaProdutoViewSet,
    EstoqueViewSet,
    FormaFarmaceuticaViewSet,
    FornecedorViewSet,
    GrupoFarmacologicoViewSet,
    LotesDisponiveisProdutoView,
    LotesDisponiveisView,
    LoteViewSet,
    MedicamentoViewSet,
    MovimentacaoEstoqueViewSet,
    PedidoEstoqueViewSet,
    PrincipioAtivoViewSet,
    ProdutoViewSet,
    SaldoEstoqueListView,
    TipoDosagemViewSet,
    UnidadeMedidaViewSet,
    ValidarItemPedidoView,
    ViaAdministracaoViewSet,
)
from apps.internacao.views import (
    AcompanhanteSaidaView,
    AcompanhantesQuadroView,
    AcompanhantesVinculosView,
    AtributoLeitoViewSet,
    BolsaSangueViewSet,
    DietaViewSet,
    HemocomponenteViewSet,
    InaladorViewSet,
    InterConsultaViewSet,
    InternacaoAcompanhantesView,
    InternacaoBalancoHidricoView,
    InternacaoEscalasAssistenciaisView,
    InternacaoEvolucoesView,
    InternacaoSinaisVitaisView,
    InternacaoViewSet,
    InternacaoVisitantesView,
    ItemBalancoHidricoViewSet,
    LaudoAihViewSet,
    LeitoViewSet,
    ModeloEvolucaoViewSet,
    ModeloPrescricaoViewSet,
    MonitorizacaoViewSet,
    PedidoBolsaSangueViewSet,
    PrescricaoViewSet,
    QuartoViewSet,
    StatusLeitoViewSet,
    TipoDietaMedicaViewSet,
    TipoLeitoViewSet,
    VisitanteSaidaView,
)
from apps.financeiro.views import (
    BeneficiarioFinanceiroViewSet,
    BoletoViewSet,
    ContaPagarViewSet,
    DashboardViewSet,
    FaturamentoViewSet,
    NotaFiscalViewSet,
    RelatorioViewSet,
)


class OptionalSlashRouter(DefaultRouter):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.trailing_slash = "/?"


router = OptionalSlashRouter()
# Accounts & Cadastros Profissionais
router.register(r"usuarios", UsuarioViewSet, basename="usuarios")
router.register(r"roles", RoleViewSet, basename="roles")
router.register(r"permissoes", PermissionViewSet, basename="permissoes")
router.register(r"conselhos", ConselhoViewSet, basename="conselhos")
router.register(r"especialidades", EspecialidadeViewSet, basename="especialidades")
router.register(r"profissionais", ProfissionalViewSet, basename="profissionais")
router.register(r"setores", SetorViewSet, basename="setores")

# Assistencial & Ambulatorial
router.register(r"cids", CIDViewSet, basename="cids")
router.register(r"tipos-exames", TipoExameViewSet, basename="tipos-exames")
router.register(r"exames", ExameViewSet, basename="exames")
router.register(r"modelos-laudos", ModeloLaudoViewSet, basename="modelos-laudos")
router.register(r"procedimentos", ProcedimentoViewSet, basename="procedimentos")
router.register(r"pacotes", PacoteViewSet, basename="pacotes")
router.register(r"pacotes-pacientes", PacotePacienteViewSet, basename="pacotes-pacientes")
router.register(r"pacientes", PacienteViewSet, basename="pacientes")
router.register(r"guiches", GuicheViewSet, basename="guiches")
router.register(r"salas-atendimento", SalaAtendimentoViewSet, basename="salas-atendimento")
router.register(r"filas-senhas", FilaSenhaViewSet, basename="filas-senhas")
router.register(r"agendamentos", AgendamentoViewSet, basename="agendamentos")
router.register(r"atendimentos", AtendimentoViewSet, basename="atendimentos")
router.register(r"fichas-exames", FichaExameViewSet, basename="fichas-exames")

# Estoque, Almoxarifado e Farmácia
router.register(r"almoxarifados", EstoqueViewSet, basename="almoxarifados")
router.register(r"estoques", EstoqueViewSet, basename="estoques")
router.register(r"categorias-produto", CategoriaProdutoViewSet, basename="categorias-produto")
router.register(r"unidades-medida", UnidadeMedidaViewSet, basename="unidades-medida")
router.register(r"formas-farmaceuticas", FormaFarmaceuticaViewSet, basename="formas-farmaceuticas")
router.register(r"grupos-farmacologicos", GrupoFarmacologicoViewSet, basename="grupos-farmacologicos")
router.register(r"principios-ativos", PrincipioAtivoViewSet, basename="principios-ativos")
router.register(r"tipos-dosagem", TipoDosagemViewSet, basename="tipos-dosagem")
router.register(r"vias-administracao", ViaAdministracaoViewSet, basename="vias-administracao")
router.register(r"fornecedores", FornecedorViewSet, basename="fornecedores")
router.register(r"produtos", ProdutoViewSet, basename="produtos")
router.register(r"medicamentos", MedicamentoViewSet, basename="medicamentos")
router.register(r"lotes", LoteViewSet, basename="lotes")
router.register(r"movimentacoes-estoque", MovimentacaoEstoqueViewSet, basename="movimentacoes-estoque")
router.register(r"pedidos-estoque", PedidoEstoqueViewSet, basename="pedidos-estoque")

# Internação, Leitos, Cuidados, Prescrição e Banco de Sangue
router.register(r"tipos-leito", TipoLeitoViewSet, basename="tipos-leito")
router.register(r"status-leito", StatusLeitoViewSet, basename="status-leito")
router.register(r"atributos-leito", AtributoLeitoViewSet, basename="atributos-leito")
router.register(r"quartos", QuartoViewSet, basename="quartos")
router.register(r"leitos", LeitoViewSet, basename="leitos")
router.register(r"laudos-aih", LaudoAihViewSet, basename="laudos-aih")
router.register(r"internacoes", InternacaoViewSet, basename="internacoes")
router.register(r"itens-balanco", ItemBalancoHidricoViewSet, basename="itens-balanco")
router.register(r"modelos-evolucao", ModeloEvolucaoViewSet, basename="modelos-evolucao")
router.register(r"dietas/tipos", TipoDietaMedicaViewSet, basename="dietas-tipos")
router.register(r"dietas", DietaViewSet, basename="dietas")
router.register(r"inaladores", InaladorViewSet, basename="inaladores")
router.register(r"monitorizacoes", MonitorizacaoViewSet, basename="monitorizacoes")
router.register(r"modelos-prescricao", ModeloPrescricaoViewSet, basename="modelos-prescricao")
router.register(r"prescricoes", PrescricaoViewSet, basename="prescricoes")
router.register(r"inter-consultas", InterConsultaViewSet, basename="inter-consultas")
router.register(r"banco-sangue/hemocomponente", HemocomponenteViewSet, basename="banco-sangue-hemocomponente")
router.register(r"banco-sangue/bolsas", BolsaSangueViewSet, basename="banco-sangue-bolsas")
router.register(r"banco-sangue/pedidos", PedidoBolsaSangueViewSet, basename="banco-sangue-pedidos")

# Financeiro, Faturamento, Dashboard e Relatórios
router.register(r"beneficiarios-financeiros", BeneficiarioFinanceiroViewSet, basename="beneficiarios-financeiros")
router.register(r"notas-fiscais", NotaFiscalViewSet, basename="notas-fiscais")
router.register(r"boletos", BoletoViewSet, basename="boletos")
router.register(r"contas-pagar", ContaPagarViewSet, basename="contas-pagar")
router.register(r"faturamento", FaturamentoViewSet, basename="faturamento")
router.register(r"dashboard", DashboardViewSet, basename="dashboard")
router.register(r"relatorios", RelatorioViewSet, basename="relatorios")

urlpatterns = [
    # Auth (SimpleJWT + MedDocs Auth)
    path("auth/token/", MedDocsTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", MedDocsTokenRefreshView.as_view(), name="token_refresh"),
    path("auth/token/blacklist/", MedDocsLogoutView.as_view(), name="token_blacklist"),
    path("auth/login", MedDocsTokenObtainPairView.as_view(), name="auth_login"),
    path("auth/login/", MedDocsTokenObtainPairView.as_view(), name="auth_login_slash"),
    path("auth/refresh", MedDocsTokenRefreshView.as_view(), name="auth_refresh"),
    path("auth/refresh/", MedDocsTokenRefreshView.as_view(), name="auth_refresh_slash"),
    path("auth/logout", MedDocsLogoutView.as_view(), name="auth_logout"),
    path("auth/logout/", MedDocsLogoutView.as_view(), name="auth_logout_slash"),
    path("auth/trocar-cargo/", TrocarCargoView.as_view(), name="auth_trocar_cargo"),
    path("auth/session", SessionView.as_view(), name="auth_session"),
    path("auth/session/", SessionView.as_view(), name="auth_session_slash"),
    path("auth/definir-senha", DefinirSenhaView.as_view(), name="auth_definir_senha"),
    path("auth/definir-senha/", DefinirSenhaView.as_view(), name="auth_definir_senha_slash"),
    # Auditoria
    path("auditoria/logs", AuditoriaLogsView.as_view(), name="auditoria_logs"),
    path("auditoria/logs/", AuditoriaLogsView.as_view(), name="auditoria_logs_slash"),
    path(
        "auditoria/<str:entidade>/<int:entidade_id>",
        AuditoriaHistoricoEntidadeView.as_view(),
        name="auditoria_historico",
    ),
    path(
        "auditoria/<str:entidade>/<int:entidade_id>/",
        AuditoriaHistoricoEntidadeView.as_view(),
        name="auditoria_historico_slash",
    ),
    # Configurações
    path(
        "configuracoes/clinica/regras-funcionamento",
        RegrasFuncionamentoView.as_view(),
        name="config_regras_funcionamento",
    ),
    path(
        "configuracoes/clinica/regras-funcionamento/",
        RegrasFuncionamentoView.as_view(),
        name="config_regras_funcionamento_slash",
    ),
    path("configuracoes/clinica/dados", ConfiguracaoClinicaDadosView.as_view(), name="config_clinica_dados"),
    path("configuracoes/clinica/dados/", ConfiguracaoClinicaDadosView.as_view(), name="config_clinica_dados_slash"),
    path("configuracoes/notificacoes/<str:canal>", ConfiguracaoNotificacaoView.as_view(), name="config_notificacao"),
    path(
        "configuracoes/notificacoes/<str:canal>/",
        ConfiguracaoNotificacaoView.as_view(),
        name="config_notificacao_slash",
    ),
    path("configuracoes/testar-email", TestarEmailView.as_view(), name="config_testar_email"),
    path("configuracoes/testar-email/", TestarEmailView.as_view(), name="config_testar_email_slash"),
    path("configuracoes/testar-whatsapp", TestarWhatsAppView.as_view(), name="config_testar_whatsapp"),
    path("configuracoes/testar-whatsapp/", TestarWhatsAppView.as_view(), name="config_testar_whatsapp_slash"),
    path("configuracoes/impressao", ConfiguracaoImpressaoView.as_view(), name="config_impressao"),
    path("configuracoes/impressao/", ConfiguracaoImpressaoView.as_view(), name="config_impressao_slash"),
    path("configuracoes/cabecalho-documentos/", CabecalhoDocumentoView.as_view(), name="config_cabecalho_documentos"),
    path("configuracoes/", ConfiguracaoListView.as_view(), name="config_list"),
    path("configuracoes/<str:chave>", ConfiguracaoDetailView.as_view(), name="config_detail"),
    path("configuracoes/<str:chave>/", ConfiguracaoDetailView.as_view(), name="config_detail_slash"),
    # Prontuário Eletrônico
    path("prontuario/pacientes", ProntuarioBuscarPacientesView.as_view(), name="prontuario_pacientes"),
    path("prontuario/pacientes/", ProntuarioBuscarPacientesView.as_view(), name="prontuario_pacientes_slash"),
    path("prontuario/<int:paciente_id>", ProntuarioResumoView.as_view(), name="prontuario_resumo"),
    path("prontuario/<int:paciente_id>/", ProntuarioResumoView.as_view(), name="prontuario_resumo_slash"),
    path("prontuario/<int:paciente_id>/<str:tipo>", ProntuarioRegistrosView.as_view(), name="prontuario_registros"),
    path(
        "prontuario/<int:paciente_id>/<str:tipo>/",
        ProntuarioRegistrosView.as_view(),
        name="prontuario_registros_slash",
    ),
    # Laudos de Exame
    path("fichas-exames/laudos/<int:laudo_id>", LaudoExameDetailView.as_view(), name="laudo_exame_detail"),
    path("fichas-exames/laudos/<int:laudo_id>/", LaudoExameDetailView.as_view(), name="laudo_exame_detail_slash"),
    # Saldos de Estoque & Validação de Item de Pedido
    path("saldos-estoque", SaldoEstoqueListView.as_view(), name="saldos_estoque"),
    path("saldos-estoque/", SaldoEstoqueListView.as_view(), name="saldos_estoque_slash"),
    path(
        "saldos-estoque/produtos/<int:produto_id>/lotes",
        LotesDisponiveisProdutoView.as_view(),
        name="saldos_lotes_produto",
    ),
    path(
        "saldos-estoque/produtos/<int:produto_id>/lotes/",
        LotesDisponiveisProdutoView.as_view(),
        name="saldos_lotes_produto_slash",
    ),
    path(
        "saldos-estoque/almoxarifados/<int:estoque_id>/produtos/<int:produto_id>/lotes",
        LotesDisponiveisView.as_view(),
        name="saldos_lotes_almoxarifados",
    ),
    path(
        "saldos-estoque/almoxarifados/<int:estoque_id>/produtos/<int:produto_id>/lotes/",
        LotesDisponiveisView.as_view(),
        name="saldos_lotes_almoxarifados_slash",
    ),
    path(
        "saldos-estoque/estoques/<int:estoque_id>/produtos/<int:produto_id>/lotes",
        LotesDisponiveisView.as_view(),
        name="saldos_lotes_estoques",
    ),
    path(
        "saldos-estoque/estoques/<int:estoque_id>/produtos/<int:produto_id>/lotes/",
        LotesDisponiveisView.as_view(),
        name="saldos_lotes_estoques_slash",
    ),
    path(
        "pedidos-estoque/item/<int:item_id>/validar",
        ValidarItemPedidoView.as_view(),
        name="pedido_item_validar",
    ),
    path(
        "pedidos-estoque/item/<int:item_id>/validar/",
        ValidarItemPedidoView.as_view(),
        name="pedido_item_validar_slash",
    ),
    # Acompanhantes, Visitantes e Sub-rotas de Internação
    path("acompanhantes/internacoes", AcompanhantesQuadroView.as_view(), name="acompanhantes_internacoes"),
    path("acompanhantes/internacoes/", AcompanhantesQuadroView.as_view(), name="acompanhantes_internacoes_slash"),
    path("acompanhantes/internacoes/ativas", AcompanhantesQuadroView.as_view(), name="acompanhantes_internacoes_ativas"),
    path("acompanhantes/internacoes/ativas/", AcompanhantesQuadroView.as_view(), name="acompanhantes_internacoes_ativas_slash"),
    path("acompanhantes/vinculos", AcompanhantesVinculosView.as_view(), name="acompanhantes_vinculos"),
    path("acompanhantes/vinculos/", AcompanhantesVinculosView.as_view(), name="acompanhantes_vinculos_slash"),
    path(
        "acompanhantes/<int:acompanhante_id>/registrar-saida",
        AcompanhanteSaidaView.as_view(),
        name="acompanhante_registrar_saida",
    ),
    path(
        "acompanhantes/<int:acompanhante_id>/registrar-saida/",
        AcompanhanteSaidaView.as_view(),
        name="acompanhante_registrar_saida_slash",
    ),
    path(
        "acompanhantes/cadastros/<str:tipo>",
        InternacaoViewSet.as_view({"get": "listar_ou_criar_cadastro", "post": "listar_ou_criar_cadastro"}),
        name="acompanhantes_cadastros",
    ),
    path(
        "acompanhantes/cadastros/<str:tipo>/",
        InternacaoViewSet.as_view({"get": "listar_ou_criar_cadastro", "post": "listar_ou_criar_cadastro"}),
        name="acompanhantes_cadastros_slash",
    ),
    path(
        "acompanhantes/cadastros/<str:tipo>/<int:item_id>",
        InternacaoViewSet.as_view({"patch": "atualizar_cadastro"}),
        name="acompanhantes_cadastros_detail",
    ),
    path(
        "acompanhantes/cadastros/<str:tipo>/<int:item_id>/",
        InternacaoViewSet.as_view({"patch": "atualizar_cadastro"}),
        name="acompanhantes_cadastros_detail_slash",
    ),
    path(
        "internacoes/<int:internacao_id>/acompanhantes",
        InternacaoAcompanhantesView.as_view(),
        name="internacao_acompanhantes",
    ),
    path(
        "internacoes/<int:internacao_id>/acompanhantes/",
        InternacaoAcompanhantesView.as_view(),
        name="internacao_acompanhantes_slash",
    ),
    path(
        "internacoes/<int:internacao_id>/visitantes",
        InternacaoVisitantesView.as_view(),
        name="internacao_visitantes",
    ),
    path(
        "internacoes/<int:internacao_id>/visitantes/",
        InternacaoVisitantesView.as_view(),
        name="internacao_visitantes_slash",
    ),
    path(
        "visitantes/<int:visitante_id>/registrar-saida",
        VisitanteSaidaView.as_view(),
        name="visitante_registrar_saida",
    ),
    path(
        "visitantes/<int:visitante_id>/registrar-saida/",
        VisitanteSaidaView.as_view(),
        name="visitante_registrar_saida_slash",
    ),
    path(
        "internacoes/<int:internacao_id>/sinais-vitais",
        InternacaoSinaisVitaisView.as_view(),
        name="internacao_sinais_vitais",
    ),
    path(
        "internacoes/<int:internacao_id>/sinais-vitais/",
        InternacaoSinaisVitaisView.as_view(),
        name="internacao_sinais_vitais_slash",
    ),
    path(
        "internacoes/<int:internacao_id>/balanco-hidrico",
        InternacaoBalancoHidricoView.as_view(),
        name="internacao_balanco_hidrico",
    ),
    path(
        "internacoes/<int:internacao_id>/balanco-hidrico/",
        InternacaoBalancoHidricoView.as_view(),
        name="internacao_balanco_hidrico_slash",
    ),
    path(
        "internacoes/<int:internacao_id>/escalas-assistenciais/<str:tipo_escala>",
        InternacaoEscalasAssistenciaisView.as_view(),
        name="internacao_escalas_assistenciais",
    ),
    path(
        "internacoes/<int:internacao_id>/escalas-assistenciais/<str:tipo_escala>/",
        InternacaoEscalasAssistenciaisView.as_view(),
        name="internacao_escalas_assistenciais_slash",
    ),
    path(
        "internacoes/<int:internacao_id>/evolucoes",
        InternacaoEvolucoesView.as_view(),
        name="internacao_evolucoes",
    ),
    path(
        "internacoes/<int:internacao_id>/evolucoes/",
        InternacaoEvolucoesView.as_view(),
        name="internacao_evolucoes_slash",
    ),
    path(
        "internacoes/<int:internacao_id>/evolucoes/<int:evolucao_id>",
        InternacaoEvolucoesView.as_view(),
        name="internacao_evolucao_detail",
    ),
    path(
        "internacoes/<int:internacao_id>/evolucoes/<int:evolucao_id>/",
        InternacaoEvolucoesView.as_view(),
        name="internacao_evolucao_detail_slash",
    ),
    # ViewSets
    path("", include(router.urls)),
]
