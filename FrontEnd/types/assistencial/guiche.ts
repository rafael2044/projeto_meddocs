export interface Guiche {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
  criado_em: string;
  atualizado_em?: string;
}

export interface GuicheCreate {
  nome: string;
  descricao?: string;
}

export interface GuicheUpdate {
  nome?: string;
  descricao?: string;
  ativo?: boolean;
}
