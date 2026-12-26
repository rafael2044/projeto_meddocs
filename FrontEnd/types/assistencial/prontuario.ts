import type { Paciente } from './paciente';

export type ProntuarioAbaId =
  | 'dados'
  | 'atendimentos'
  | 'exames'
  | 'agendamentos'
  | 'internacoes'
  | 'prescricoes'
  | 'evolucoes'
  | 'interconsultas'
  | 'sinais_vitais'
  | 'hemoterapia'
  | 'pacotes';

export type ProntuarioRegistroTipo = Exclude<ProntuarioAbaId, 'dados'>;

export interface PacienteProntuario extends Paciente {
  criado_em?: string | null;
  atualizado_em?: string | null;
}

export interface ProntuarioAbaResumo {
  id: ProntuarioRegistroTipo;
  titulo: string;
  total: number;
}

export interface ProntuarioFiltros {
  data_inicio?: string;
  data_fim?: string;
  ficha?: string;
  especialidade_id?: string;
  profissional_id?: string;
  conselho_id?: string;
  categoria_profissional?: string;
  tipo_evolucao?: string;
  ordering?: string;
}

export interface ProntuarioFiltrosOpcoes {
  especialidades: { id: number; nome: string }[];
  medicos: { id: number; nome: string }[];
  conselhos: { id: number; nome: string; sigla: string }[];
  tipos_evolucao: { valor: string; nome: string }[];
}

export interface ProntuarioResumo {
  paciente: PacienteProntuario;
  abas: ProntuarioAbaResumo[];
  filtros?: ProntuarioFiltrosOpcoes;
}

export interface ProntuarioRegistro {
  id: number;
  data: string;
  ficha: string | number | null;
  profissional: string | null;
  status: string | null;
  descricao: string | null;
  data_internacao: string | null;
  leito: string | null;
  setor: string | null;

  // Atendimentos / Exames / Agendamentos
  especialidade?: string | null;
  especialidades?: string[];
  modalidade?: string | null;
  desfecho?: string | null;
  cid?: string | null;
  procedimentos?: string[];
  exame?: string | null;
  tipo_exame?: string | null;
  laudo_id?: number | null;
  tem_laudo?: boolean;
  tipo?: string | null;

  // Internações
  data_alta?: string | null;
  condicao_alta?: string | null;

  // Evoluções
  subjetivo?: string | null;
  objetivo?: string | null;
  avaliacao?: string | null;
  plano?: string | null;
  descricao_livre?: string | null;

  // Interconsultas
  prioridade?: string | null;
  profissional_respondente?: string | null;
  parecer?: string | null;

  // Sinais Vitais
  temperatura?: number | null;
  frequencia_cardiaca?: number | null;
  pas?: number | null;
  pad?: number | null;
  pam?: number | null;
  frequencia_respiratoria?: number | null;
  saturacao_o2?: number | null;
  glicemia?: number | null;
  escala_dor?: number | null;

  // Hemoterapia
  tipo_sanguineo?: string | null;
  itens?: string[];

  // Pacotes
  pacote?: string | null;
  sessoes_totais?: number | null;
  sessoes_restantes?: number | null;
  valor_final?: number | null;
  ativo?: boolean;
}
