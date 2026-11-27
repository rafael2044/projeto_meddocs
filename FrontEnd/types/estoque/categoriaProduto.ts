export type ModalidadeCadastro = 'FARMACIA' | 'NUTRICAO';

export interface CategoriaProduto {
  id: number;
  nome: string;
  sigla: string;
  descricao?: string | null;
  categoria_pai_id?: number | null;
  almoxarifado_padrao_id?: number | null;
  rastreia_lote_validade: boolean;
  is_antimicrobiano: boolean;
  is_psicotropico: boolean;
  exige_cadastro_completo: boolean;
  ativo: boolean;
  criado_em: string;
  atualizado_em?: string | null;
}

export interface CategoriaProdutoResumo {
  id: number;
  nome: string;
  sigla: string;
  categoria_pai_id?: number | null;
  exige_cadastro_completo: boolean;
}

export interface CategoriaProdutoCreate {
  nome: string;
  sigla: string;
  descricao?: string;
  categoria_pai_id?: number;
  almoxarifado_padrao_id?: number;
  rastreia_lote_validade: boolean;
  is_antimicrobiano: boolean;
  is_psicotropico: boolean;
  exige_cadastro_completo: boolean;
  ativo: boolean;
}

export interface CategoriaProdutoUpdate {
  nome?: string;
  sigla?: string;
  descricao?: string | null;
  categoria_pai_id?: number | null;
  almoxarifado_padrao_id?: number | null;
  rastreia_lote_validade?: boolean;
  is_antimicrobiano?: boolean;
  is_psicotropico?: boolean;
  exige_cadastro_completo?: boolean;
  ativo?: boolean;
}
