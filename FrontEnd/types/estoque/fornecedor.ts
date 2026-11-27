export interface Fornecedor {
  id: number;
  razao_social: string;
  nome_fantasia?: string;
  cnpj: string;
  telefone?: string;
  email?: string;
  ativo: boolean;
}

export interface FornecedorCreate {
  razao_social: string;
  nome_fantasia?: string;
  cnpj: string;
  telefone?: string;
  email?: string;
}

export interface FornecedorUpdate {
    razao_social?: string;
    nome_fantasia?: string;
    cnpj?: string;
    telefone?: string;
    email?: string;
    ativo?: boolean;
}