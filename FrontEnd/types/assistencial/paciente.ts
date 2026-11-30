export interface PacienteAlergiaResumo {
  id: number;
  categoria: string;
  principio_ativo_id?: number | null;
  descricao: string;
  gravidade: 'LEVE' | 'MODERADA' | 'GRAVE' | string;
  reacao?: string | null;
}

export interface Paciente {
  id: number;
  numero_prontuario: string;
  nome: string;
  cpf: string;
  data_nascimento: string;
  raca_cor: string;
  religiao: string;
  sexo: string;
  nome_mae: string;
  nome_pai?: string;
  telefone?: string;
  email?: string;
  cartao_sus?: string;
  endereco?: string;
  nega_alergias?: boolean;
  possui_alergias?: boolean;
  alergias_ativas?: PacienteAlergiaResumo[];
}

export type PacienteFormData = Omit<Paciente, 'id' | 'numero_prontuario' | 'possui_alergias' | 'alergias_ativas'>;
