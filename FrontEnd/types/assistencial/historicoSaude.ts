export type CategoriaAlergia = 'MEDICAMENTO' | 'ALIMENTO' | 'MATERIAL' | 'AMBIENTAL';
export type GravidadeAlergia = 'LEVE' | 'MODERADA' | 'GRAVE';
export type TipoHistoricoSaude =
  | 'CONDICAO_PRE_EXISTENTE'
  | 'ANTECEDENTE_FAMILIAR'
  | 'VULNERABILIDADE'
  | 'VACINA';

export interface PacienteAlergia {
  id: number;
  paciente_id: number;
  categoria: CategoriaAlergia;
  principio_ativo_id?: number | null;
  principio_ativo_nome?: string | null;
  descricao: string;
  gravidade: GravidadeAlergia;
  reacao?: string | null;
  observacoes?: string | null;
  ativo: boolean;
  criado_por_nome?: string | null;
  criado_em: string;
  atualizado_em?: string | null;
}

export interface PacienteAlergiaInput {
  categoria: CategoriaAlergia;
  principio_ativo_id?: number | null;
  descricao: string;
  gravidade: GravidadeAlergia;
  reacao?: string | null;
  observacoes?: string | null;
}

export interface PacienteMedicamentoUso {
  id: number;
  paciente_id: number;
  nome: string;
  dose?: string | null;
  unidade?: string | null;
  via?: string | null;
  intervalo?: string | null;
  ativo: boolean;
  criado_por_nome?: string | null;
  criado_em: string;
  atualizado_em?: string | null;
}

export interface PacienteMedicamentoUsoInput {
  nome: string;
  dose?: string | null;
  unidade?: string | null;
  via?: string | null;
  intervalo?: string | null;
}

export interface PacienteHistoricoSaudeRegistro {
  id: number;
  paciente_id: number;
  tipo: TipoHistoricoSaude;
  itens: string[];
  outros?: string | null;
  criado_por_nome?: string | null;
  criado_em: string;
}

export interface ResumoHistoricoSaude {
  paciente_id: number;
  nega_alergias: boolean;
  alergias: PacienteAlergia[];
  medicamentos_uso: PacienteMedicamentoUso[];
  condicoes_pre_existentes: PacienteHistoricoSaudeRegistro | null;
  antecedentes_familiares: PacienteHistoricoSaudeRegistro | null;
  vulnerabilidades: PacienteHistoricoSaudeRegistro | null;
  vacinas: PacienteHistoricoSaudeRegistro | null;
}
