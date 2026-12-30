export type ModalidadeInalacao = 'OXIGENOTERAPIA' | 'NEBULIZACAO';

export interface Inalador {
  id: number;
  nome: string;
  modalidade: ModalidadeInalacao;
  descricao?: string;
  ativo: boolean;
}

export interface InaladorCreate {
  nome: string;
  modalidade: ModalidadeInalacao;
  descricao?: string;
}

export interface InaladorUpdate {
  nome?: string;
  modalidade?: ModalidadeInalacao;
  descricao?: string;
  ativo?: boolean;
}