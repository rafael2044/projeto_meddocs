export interface Monitorizacao {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface MonitorizacaoForm {
  nome: string;
  descricao?: string;
  ativo?: boolean;
}