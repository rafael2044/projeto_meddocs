export interface Procedimento {
  id: number;
  codigo: string;
  nome: string;
  descricao?: string;
  ativo: boolean;
  valor: number;
}
