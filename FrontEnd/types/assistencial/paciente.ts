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
}

export type PacienteFormData = Omit<Paciente, 'id' | 'numero_prontuario'>;
