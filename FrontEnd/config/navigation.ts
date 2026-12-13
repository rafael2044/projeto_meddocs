export interface NavigationItem {
  name: string;
  icon: string;
  path: string;
  requiredPermission: string;
}

export interface NavigationGroup {
  title: string;
  icon: string;
  items: NavigationItem[];
  subgroups?: Omit<NavigationGroup, "subgroups">[];
  standalone?: boolean;
  pinToBottom?: boolean;
}

export const navigationGroups: NavigationGroup[] = [
  {
    title: 'Principal',
    icon: 'lucide:layout-dashboard',
    standalone: true,
    items: [
      { name: 'Dashboard', icon: 'lucide:layout-dashboard', path: '/dashboard', requiredPermission: 'dashboard:pagina' },
    ],
  },
  {
    title: 'Paciente',
    icon: 'mdi:users-outline',
    standalone: true,
    items: [
      { name: 'Pacientes', icon: 'mdi:users-outline', path: '/pacientes', requiredPermission: 'paciente:pagina' },
    ],
  },
  {
    title: 'Atendimento',
    icon: 'lucide:stethoscope',
    items: [
      { name: 'Agendamentos', icon: 'healthicons:calendar', path: '/agendamentos', requiredPermission: 'agendamento:pagina' },
      { name: 'Abertura de ficha', icon: 'material-symbols:clinical-notes-sharp', path: '/abertura-ficha', requiredPermission: 'atendimento:pagina' },
      { name: 'Fila de triagem', icon: 'mdi:clipboard-vitals', path: '/fila_triagem', requiredPermission: 'atendimento:triagem:pagina' },
      { name: 'Fila de atendimento', icon: 'healthicons:stethoscope', path: '/fila_atendimento', requiredPermission: 'atendimento:fila:pagina' },
      { name: 'Fila de exames', icon: 'ic:baseline-queue-play-next', path: '/fila-exames', requiredPermission: 'ficha_exame:pagina' },
      { name: 'Histórico de atendimentos', icon: 'uil:books', path: '/atendimentos', requiredPermission: 'atendimento:pagina' },
      { name: '2ª via de fichas e laudos', icon: 'lucide:printer', path: '/fichas-exames', requiredPermission: 'ficha_exame:pagina' },
      { name: 'Filas e painéis', icon: 'lucide:hash', path: '/gerenciamento-filas', requiredPermission: 'atendimento:fila:pagina' },
    ],
    subgroups:[
      {
        title: 'Utilitários',
        icon: 'lucide:wrench',
        items: [
          { name: 'Modelos de laudo', icon: 'lucide:file-stack', path: '/modelos-laudos', requiredPermission: 'ficha_exame:pagina' },
        ],
      },
    ],

  },
  {
    title: 'Internação',
    icon: 'lucide:bed',
    items: [
      { name: 'Assistência Internos', icon: 'medical-icon:i-inpatient', path: '/assistencia-internos', requiredPermission: 'internacao:pagina' },
      { name: 'Quadro de internações', icon: 'lucide:bed-double', path: '/quadro-internacoes', requiredPermission: 'internacao:pagina' },
      { name: 'Gerenciamento de Acompanhante', icon: 'lucide:users', path: '/gerenciamento-acompanhantes', requiredPermission: 'acompanhante:pagina' },
      { name: 'Banco de sangue', icon: 'healthicons:blood-bag-24px', path: '/banco-sangue', requiredPermission: 'banco_sangue:pagina' },
    ],
    subgroups:[
      {
        title: 'Utilitários',
        icon: 'lucide:wrench',
        items: [
          { name: 'Modelos de evolução', icon: 'fluent:document-text-link-24-regular', path: '/modelos-evolucao', requiredPermission: 'modelo_evolucao:pagina' },
          { name: 'Modelos de prescrição', icon: 'material-symbols-light:prescriptions', path: '/modelos-prescricao', requiredPermission: 'modelo_prescricao:pagina' },
        ],
      },
    ],
  },
  {
    title: 'Administração',
    icon: 'lucide:shield-check',
    items: [
      { name: 'Relatórios', icon: 'material-symbols:chart-data-outline', path: '/relatorios', requiredPermission: 'relatorio:pagina' },
    ],
  },
  {
    title: 'Estoque',
    icon: 'lucide:boxes',
    items: [
      { name: 'Entrada de Materiais', icon: 'lucide:package-plus', path: '/estoque/entrada-materiais', requiredPermission: 'movimentacao_estoque:criar' },
      { name: 'Solicitação de Materiais', icon: 'carbon:material-request', path: '/estoque/pedidos', requiredPermission: 'pedido_estoque:pagina' },
      { name: 'Solicitação entre estoques', icon: 'lucide:arrow-left-right', path: '/estoque/pedidos-estoques', requiredPermission: 'pedido_estoque:pagina' },
      { name: 'Liberação de pedidos', icon: 'lucide:package-check', path: '/estoque/liberacao-pedidos', requiredPermission: 'pedido_estoque:finalizar' },
      { name: 'Liberação de pedidos entre estoques', icon: 'lucide:arrow-right-left', path: '/estoque/liberacao-pedidos-estoques', requiredPermission: 'pedido_estoque:finalizar' },
      { name: 'Movimentações', icon: 'mdi:hand-truck', path: '/movimentacoes', requiredPermission: 'movimentacao_estoque:pagina' },
      { name: 'Inventário', icon: 'fa7-solid:boxes', path: '/estoque/inventario', requiredPermission: 'saldo_estoque:pagina' },
    ],
  },
  {
    title: 'Farmácia',
    icon: 'lucide:pill',
    items: [
      { name: 'Dispensação', icon: 'lucide:package-check', path: '/farmacia/dispensacao', requiredPermission: 'dispensacao:pagina' },
      { name: 'Tratamentos', icon: 'lucide:clipboard-list', path: '/farmacia/tratamentos-ativos', requiredPermission: 'dispensacao:pagina' },
    ],
  },
  {
    title: 'Configuração Assistênciais',
    icon: 'lucide:clipboard-check',
    items: [
      { name: 'Pacotes', icon: 'heroicons:square-3-stack-3d', path: '/pacotes', requiredPermission: 'pacote:pagina' },
    ],
  },
  {
    title: 'Financeiro',
    icon: 'lucide:landmark',
    items: [
      { name: 'Dashboard financeiro', icon: 'lucide:chart-no-axes-combined', path: '/financeiro', requiredPermission: 'conta_pagar:pagina' },
      { name: 'Contas a pagar', icon: 'lucide:circle-dollar-sign', path: '/contas-pagar', requiredPermission: 'conta_pagar:pagina' },
      { name: 'Despesas recorrentes', icon: 'lucide:calendar-sync', path: '/recorrencias-financeiras', requiredPermission: 'conta_pagar:pagina' },
      { name: 'Notas fiscais', icon: 'lucide:receipt-text', path: '/notas-fiscais', requiredPermission: 'nota_fiscal:pagina' },
      { name: 'Boletos', icon: 'lucide:barcode', path: '/boletos', requiredPermission: 'boleto:pagina' },
    ],
  },
  {
    title: 'Faturamento',
    icon: 'lucide:calculator',
    items: [
      { name: 'Valores de procedimentos', icon: 'lucide:badge-dollar-sign', path: '/faturamento/procedimentos', requiredPermission: 'faturamento:pagina' },
      { name: 'Fichas para faturar', icon: 'lucide:clipboard-check', path: '/faturamento', requiredPermission: 'faturamento:pagina' },
      { name: 'Contratos profissionais', icon: 'lucide:hand-coins', path: '/contratos-profissionais', requiredPermission: 'faturamento:pagina' },
    ],
  },
  {
    title: 'Gerenciamento da Unidade',
    pinToBottom: true,
    icon: 'lucide:folder-cog',
    items: [],
    subgroups: [
      {
        title: 'Internação',
        icon: 'lucide:bed',
        items: [
          { name: 'Cadastros da Internação', icon: 'lucide:list-checks', path: '/cadastros-internacao', requiredPermission: 'configuracao:atualizar' },
          { name: 'Leitos', icon: 'lucide:bed', path: '/leitos', requiredPermission: 'leito:pagina' },
          { name: 'Tipos de Leito', icon: 'lucide:list', path: '/tipos-leito', requiredPermission: 'tipo_leito:pagina' },
          { name: 'Status de Leito', icon: 'lucide:activity', path: '/status-leito', requiredPermission: 'status_leito:pagina' },
          { name: 'Atributos de Leito', icon: 'lucide:tags', path: '/atributos-leito', requiredPermission: 'atributo_leito:pagina' },
          { name: 'Quartos / Enfermarias', icon: 'lucide:door-open', path: '/quartos', requiredPermission: 'quarto:pagina' },
        ],
      },
      {
        title: 'Assistencial',
        icon: 'lucide:clipboard-check',
        items: [
          { name: 'CIDs', icon: 'material-symbols:view-list-sharp', path: '/cids', requiredPermission: 'cid:pagina' },
          { name: 'Procedimentos', icon: 'lucide:activity', path: '/procedimentos', requiredPermission: 'procedimento:pagina' },
          { name: 'Exames', icon: 'healthicons:clinical-a', path: '/exames', requiredPermission: 'exame:pagina' },
          { name: 'Tipos de Dosagem', icon: 'lucide:pipette', path: '/tipos-dosagem', requiredPermission: 'tipo_dosagem:pagina' },
          { name: 'Vias de Administração', icon: 'lucide:route', path: '/vias-administracao', requiredPermission: 'via_administracao:pagina' },
          { name: 'Itens do Balanço Hídrico', icon: 'lucide:droplets', path: '/itens-balanco', requiredPermission: 'item_balanco:gerenciar' },
          { name: 'Inaladores', icon: 'fa6-solid:mask-ventilator', path: '/inaladores', requiredPermission: 'inalador:pagina' },
          { name: 'Monitorizações', icon: 'lucide:heart-pulse', path: '/monitorizacoes', requiredPermission: 'monitorizacao:pagina' },
          { name: 'Tipos de Exame', icon: 'material-symbols:radiology-outline', path: '/tipos-exame', requiredPermission: 'tipo_exame:pagina' },
        ],
      },
      {
        title: 'Profissionais',
        icon: 'healthicons:doctor-outline-24px',
        items: [
          { name: 'Profissionais', icon: 'healthicons:doctor-outline-24px', path: '/profissionais', requiredPermission: 'profissional:pagina' },
          { name: 'Especialidades', icon: 'material-symbols:medical-information-outline-rounded', path: '/especialidades', requiredPermission: 'especialidade:pagina' },
          { name: 'Conselhos', icon: 'clarity:employee-group-line', path: '/conselhos', requiredPermission: 'conselho:pagina' },
        ],
      },
      {
        title: 'Estoque',
        icon: 'lucide:boxes',
        items: [
          { name: 'Almoxarifados', icon: 'lucide:warehouse', path: '/almoxarifados', requiredPermission: 'estoque:pagina' },
          { name: 'Setores', icon: 'lucide:building-2', path: '/setores', requiredPermission: 'setor:pagina' },
          { name: 'Categorias de Produtos', icon: 'lucide:tags', path: '/categorias-produto', requiredPermission: 'categoria_produto:pagina' },
          { name: 'Unidades de Medida', icon: 'lucide:ruler', path: '/unidades-medida', requiredPermission: 'unidade_medida:pagina' },
          { name: 'Produtos', icon: 'ant-design:product-filled', path: '/produtos', requiredPermission: 'produto:pagina' },
          { name: 'Fornecedores', icon: 'fa7-solid:truck-fast', path: '/fornecedores', requiredPermission: 'fornecedor:pagina' },

        ],
      },
      {
        title: 'Nutrição',
        icon: 'lucide:utensils',
        items: [
          { name: 'Dietas', icon: 'lucide:utensils', path: '/nutricao/dietas', requiredPermission: 'dieta:gerenciar' },
          { name: 'Tipos de Dieta', icon: 'lucide:list', path: '/nutricao/tipos-dieta', requiredPermission: 'dieta:gerenciar' },
        ],
      },
      {
        title: 'Farmácia',
        icon: 'lucide:pill',
        items: [
          { name: 'Grupo Farmacológico', icon: 'lucide:pill', path: '/grupos-farmacologicos', requiredPermission: 'grupo_farmacologico:pagina' },
          { name: 'Princípios Ativos', icon: 'lucide:atom', path: '/principios-ativos', requiredPermission: 'medicamento:pagina' },
          { name: 'Formas Farmacêuticas', icon: 'lucide:tablets', path: '/formas-farmaceuticas', requiredPermission: 'medicamento:pagina' },
          { name: 'Medicamentos', icon: 'lucide:pill', path: '/medicamentos', requiredPermission: 'medicamento:pagina' },
        ],
      },
      {
        title: 'Faturamento',
        icon: 'lucide:calculator',
        items: [
          { name: 'Categorias de Despesa', icon: 'lucide:tags', path: '/categorias-despesa', requiredPermission: 'conta_pagar:pagina' },
          { name: 'Tipos de Material', icon: 'lucide:package-search', path: '/tipos-material', requiredPermission: 'nota_fiscal:pagina' },
          { name: 'Outros Beneficiários', icon: 'lucide:contact-round', path: '/beneficiarios-financeiros', requiredPermission: 'beneficiario_financeiro:ler' },
        ],
      },
      {
        title: 'Configurações',
        icon: 'lucide:settings-2',
        items: [
          { name: 'Notificações', icon: 'lucide:bell', path: '/configuracoes/notificacoes', requiredPermission: 'configuracao:pagina' },
          { name: 'Instituição Hospitalar', icon: 'lucide:hospital', path: '/configuracoes/instituicao-hospitalar', requiredPermission: 'configuracao:pagina' },
        ],
      },
      {
        title: 'Gerais',
        icon: 'lucide:users-round',
        items: [
          { name: 'Usuários', icon: 'material-symbols:account-circle', path: '/usuarios', requiredPermission: 'usuario:pagina' },
          { name: 'Cargos', icon: 'material-symbols:badge-outline-sharp', path: '/cargos', requiredPermission: 'role:pagina' },
          { name: 'Permissões', icon: 'lucide:key-round', path: '/permissoes', requiredPermission: 'permissao:pagina' },
          { name: 'Auditoria', icon: 'lucide:scroll-text', path: '/auditoria', requiredPermission: 'auditoria:ler' },

        ],
      },
    ],
  },
];

export function navigationSections(group: NavigationGroup) {
  return [...(group.items.length ? [group] : []), ...(group.subgroups ?? [])];
}

export function findNavigationContext(pathname: string) {
  let context: { group: NavigationGroup; item: NavigationItem; subgroup?: NavigationGroup } | undefined;
  for (const group of navigationGroups) {
    for (const section of navigationSections(group)) {
      const item = section.items.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`));
      const subgroup = section === group ? undefined : section;
      if (item?.path === pathname) return { group, item, subgroup };
      if (item && (!context || item.path.length > context.item.path.length)) {
        context = { group, item, subgroup };
      }
    }
  }
  return context;
}
