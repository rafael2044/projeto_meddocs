import type { StatusAgendamento, TipoAgendamento } from '@/types/assistencial/agendamento';

export interface RelatorioAgendamentos {
  periodo: { inicio: string; fim: string };
  filtros: { profissional: string | null; especialidade: string | null; tipo: TipoAgendamento | null };
  fuso_horario: string;
  gerado_em: string;
  agendamentos: {
    id: number;
    nome_paciente: string;
    data_hora: string;
    especialidade: string;
    profissional: string;
    tipo: TipoAgendamento;
    status: StatusAgendamento;
  }[];
  total_agendamentos: number;
}

export interface RelatorioAtendimentoDetalhado {
  id: number;
  data_atendimento: string;
  nome_paciente: string;
  cpf_sus_paciente: string;
  data_nascimento: string;
  procedimento_realizado?: string | null;
  nome_profissional: string;
  registro_conselho: string;
  sigla_conselho: string;
  status_faturamento: string;
}

export interface RelatorioAtendimentos {
  periodo: {
    inicio: string;
    fim: string;
  };
  atendimentos: RelatorioAtendimentoDetalhado[];
  total_atendimentos: number;
}

export interface RelatorioFinanceiro {
  data_inicio: string;
  data_fim: string;
  total_avulsas: number;
  total_pacotes: number;
  total_geral: number;
}

export type AgrupamentoDespesas = 'categoria' | 'centro_custo' | 'beneficiario' | 'status';

export interface RelatorioDespesaGrupo {
  nome: string;
  quantidade: number;
  valor_previsto: number;
  valor_pago: number;
  saldo_aberto: number;
}

export interface RelatorioDespesaItem {
  id: number;
  descricao: string;
  beneficiario: string;
  categoria: string;
  centro_custo: string;
  competencia: string;
  data_vencimento: string;
  status: string;
  valor_previsto: number;
  valor_pago: number;
  saldo_aberto: number;
  atrasada: boolean;
}

export interface RelatorioDespesas {
  data_inicio: string;
  data_fim: string;
  data_referencia: string;
  agrupamento: AgrupamentoDespesas;
  total_contas: number;
  valor_previsto: number;
  valor_pago: number;
  saldo_aberto: number;
  valor_vencido: number;
  quantidade_vencidas: number;
  pagamentos_no_periodo: number;
  grupos: RelatorioDespesaGrupo[];
  contas: RelatorioDespesaItem[];
}

export interface ItemInternacaoRelatorio {
  id: number;
  data_internacao: string;
  data_alta?: string | null;
  dias_internado?: number | null;
  status: string;
  condicao_alta?: string | null;
  diagnostico_alta?: string | null;
  nome_paciente: string;
  cpf_sus_paciente: string;
  data_nascimento?: string | null;
  setor_atual?: string | null;
  leito_atual?: string | null;
  historico_transferencias?: string | null;
  nome_profissional?: string | null;
  registro_conselho?: string | null;
}

export interface RelatorioInternacao {
  periodo: {
    inicio: string;
    fim: string;
  };
  total_internacoes: number;
  internacoes: ItemInternacaoRelatorio[];
}

export interface RelatorioEstoqueItem {
  id: number;
  nome: string;
  categoria_nome?: string;
  unidade_nome: string;
  estoque_atual: number;
  estoque_padrao_nome: string;
  valor_unitario: number;
  valor_total_estoque: number;
  ativo: boolean;
}

export interface RelatorioEstoqueResponse {
  data_geracao: string;
  itens: RelatorioEstoqueItem[];
  valor_total_patrimonial: number;
  quantidade_produtos: number;
}

export interface ItemRelatorioPorPaciente {
  produto_id: number;
  produto_nome: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
  data_movimentacao: string;
  tipo_movimentacao: string;
  prescricao_id?: number;
}

export interface PacienteRelatorioGrupo {
  paciente_id: number;
  paciente_nome: string;
  paciente_cpf: string;
  paciente_prontuario: string;
  num_ficha: string;
  tipo_vinculo: string;
  itens: ItemRelatorioPorPaciente[];
  valor_total: number;
}

export interface RelatorioPorPaciente {
  data_geracao: string;
  pacientes: PacienteRelatorioGrupo[];
  valor_total_geral: number;
  quantidade_pacientes: number;
}
