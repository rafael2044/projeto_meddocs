export enum TipoProfissional {
  MEDICO = "MEDICO",
  NAO_MEDICO = "NAO_MEDICO"
}

export enum NivelProfissional {
  TECNICO = "TECNICO",
  SUPERIOR = "SUPERIOR"
}

export interface Conselho {
  id: number;
  nome: string;
  sigla: string;
}

export interface Especialidade {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
}

export interface Profissional {
  id: number;
  nome: string;
  registro_conselho: string;
  cpf: string;
  cartao_sus?: string;
  telefone?: string;
  email?: string;
  tipo_de_profissional: TipoProfissional;
  nivel_profissional: NivelProfissional;
  conselho_id: number;
  conselho?: Conselho;
  especialidades: Especialidade[];
}

export interface ProfissionalUsuarioPayload {
  role_id: number;
  password: string;
}

export interface ProfissionalFormData {
  nome: string;
  registro_conselho: string;
  cpf: string;
  cartao_sus?: string;
  telefone?: string;
  email?: string;
  tipo_de_profissional: TipoProfissional;
  nivel_profissional: NivelProfissional;
  conselho_id: string | number;
  especialidade_ids: number[];
  usuario?: ProfissionalUsuarioPayload;
}
