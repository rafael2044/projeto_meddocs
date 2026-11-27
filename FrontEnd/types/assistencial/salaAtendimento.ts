export type TipoSalaAtendimento = 'CONSULTORIO' | 'TRIAGEM' | 'EXAME';

export interface SalaAtendimento {
  id: number;
  nome: string;
  tipo: TipoSalaAtendimento;
  descricao?: string | null;
  ativo: boolean;
  criado_em: string;
  atualizado_em?: string | null;
}

export interface SalaAtendimentoCreate {
  nome: string;
  tipo: TipoSalaAtendimento;
  descricao?: string;
}

export interface SalaAtendimentoUpdate {
  nome?: string;
  tipo?: TipoSalaAtendimento;
  descricao?: string;
  ativo?: boolean;
}
