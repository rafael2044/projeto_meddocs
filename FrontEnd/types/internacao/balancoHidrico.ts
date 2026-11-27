export type TipoRegistroBalanco = 'GANHO' | 'PERDA';
export type ClassificacaoBalanco = TipoRegistroBalanco | 'AMBOS';

export interface ItemBalancoHidrico {
  id: number;
  descricao: string;
  classificacao: ClassificacaoBalanco;
  ativo: boolean;
}
