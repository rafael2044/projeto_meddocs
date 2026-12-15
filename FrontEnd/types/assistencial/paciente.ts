export interface PacienteAlergiaResumo {
  id: number;
  categoria: string;
  principio_ativo_id?: number | null;
  descricao: string;
  gravidade: 'LEVE' | 'MODERADA' | 'GRAVE' | string;
  reacao?: string | null;
}

export interface PacienteInternacaoAtivaResumo {
  id: number;
  num_ficha?: number | null;
  setor?: string | null;
  leito?: string | null;
  data_internacao?: string | null;
}

export const UFS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export interface EnderecoPaciente {
  endereco?: string | null;
  numero?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  cep?: string | null;
}

export interface Paciente extends EnderecoPaciente {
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
  nega_alergias?: boolean;
  possui_alergias?: boolean;
  alergias_ativas?: PacienteAlergiaResumo[];
  esta_internado?: boolean;
  internacao_ativa?: PacienteInternacaoAtivaResumo | null;
}

export type PacienteFormData = Omit<
  Paciente,
  'id' | 'numero_prontuario' | 'possui_alergias' | 'alergias_ativas' | 'esta_internado' | 'internacao_ativa'
>;
