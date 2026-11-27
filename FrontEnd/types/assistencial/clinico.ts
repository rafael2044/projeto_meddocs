import { TipoExame } from "./fichaExame";

export interface CID {
  id: number;
  codigo: string;
  descricao: string;
}
export type CIDFormData = Omit<CID, 'id'>;

export interface Exame {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
  tipo_exame_id?: number;
  tipo_exame?: TipoExame;
}
export type ExameFormData = {
  nome: string;
  descricao?: string;
  ativo?: boolean;
  tipo_exame_id?: number | null;
};
