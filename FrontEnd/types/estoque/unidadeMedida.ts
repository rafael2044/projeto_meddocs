export interface UnidadeMedida {
  id: number;
  nome: string;
  sigla: string;
  descricao?: string;
  ativo: boolean;
}

export interface UnidadeMedidaResumo {
  id: number;
  nome: string;
  sigla: string;
}

export interface UnidadeMedidaCreate {
  nome: string;
  sigla: string;
  descricao?: string;
}

export interface UnidadeMedidaUpdate {
  nome?: string;
  sigla?: string;
  descricao?: string;
  ativo?: boolean;
}
