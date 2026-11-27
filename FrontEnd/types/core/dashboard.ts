export interface DashboardData {
  total_pacientes?: number;
  total_profissionais?: number;
  aguardando_atendimento_medico?: number;
  atendimento_realizados?: number;
  agendamentos_para_hoje?: number;
  aguardando_abertura_de_ficha?: number;
  consultas_profissional_hoje?: number;
  aguardando_triagem?: number;

  // Internação
  total_leitos?: number;
  leitos_ocupados?: number;
  internacoes_ativas?: number;

  // Estoque
  produtos_ativos?: number;
  fornecedores_ativos?: number;

  // Novas Métricas
  tempo_medio_espera?: string;
  taxa_absenteismo?: number;
  estoque_critico_count?: number;
  pacotes_renovacao_count?: number;
  top_diagnosticos?: { nome: string, total: number }[];

  // Comercial
  pacotes_ativos?: number;
}