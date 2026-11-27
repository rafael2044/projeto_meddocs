export interface Inalador {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
}

export interface InaladorCreate {
  nome: string;
  descricao?: string;
}

export interface InaladorUpdate {
  nome?: string;
  descricao?: string;
  ativo?: boolean;
}