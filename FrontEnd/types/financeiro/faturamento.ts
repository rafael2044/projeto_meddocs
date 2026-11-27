export interface FaturamentoPendente {
  id: number;
  num_ficha: number;
  paciente_nome: string;
  profissional_nome: string;
  data_termino?: string;
  status: string;
  valor_total?: number;
  fechado_em?: string;
}

export interface FaturamentoItem {
  id?: number;
  procedimento_id?: number;
  profissional_id?: number;
  codigo_procedimento?: string;
  descricao: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
  origem: 'CLINICO' | 'ADICIONAL';
  observacoes?: string;
}

export interface FaturamentoFicha {
  atendimento_id: number;
  num_ficha: number;
  status: string;
  paciente_id: number;
  paciente_nome: string;
  profissional_id: number;
  profissional_nome: string;
  data_termino?: string;
  competencia: string;
  valor_total: number;
  observacoes?: string;
  fechado_em?: string;
  itens: FaturamentoItem[];
}
