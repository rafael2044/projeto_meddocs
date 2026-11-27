export type UnidadeTempo = 'HORAS' | 'DIAS';

export type TipoHemocomponente = 
  | 'CONCENTRADO_HEMACIAS'
  | 'CONCENTRADO_PLAQUETAS'
  | 'PLASMA_FRESCO'
  | 'CRIOPRECIPITADO';

export interface Hemocomponente {
  id: number;
  codigo: string;
  descricao: string;
  unidade_validade: UnidadeTempo;
  valor_validade: number;
  temperatura: string;
  tipo_hemocomponente: TipoHemocomponente;
  ativo: boolean;
}

export interface HemocomponenteCreate {
  codigo: string;
  descricao: string;
  unidade_validade: UnidadeTempo;
  valor_validade: number;
  temperatura: string;
  tipo_hemocomponente: TipoHemocomponente;
  ativo?: boolean;
}

export type HemocomponenteUpdate = Partial<HemocomponenteCreate>;

export interface HemocomponentePaginatedResponse {
  dados: Hemocomponente[];
  total: number;
  total_paginas: number;
}

export interface HemocomponenteFiltros {
  codigo?: string;
  descricao?: string;
  tipo?: TipoHemocomponente | string;
  ativo?: boolean;
}