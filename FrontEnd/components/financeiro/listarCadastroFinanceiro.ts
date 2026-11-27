import type { PaginatedResponse } from '@/types/core/paginacao';

export function listarCadastroFinanceiro<T extends { nome: string; ativo: boolean }>(
  carregar: () => Promise<T[]>,
) {
  return async (skip: number, limit: number, nome?: string, ativo?: boolean): Promise<PaginatedResponse<T>> => {
    const termo = nome?.trim().toLocaleLowerCase('pt-BR') ?? '';
    const registros = (await carregar()).filter(registro =>
      (ativo === undefined || registro.ativo === ativo) &&
      registro.nome.toLocaleLowerCase('pt-BR').includes(termo),
    );

    return {
      dados: registros.slice(skip, skip + limit),
      total: registros.length,
      total_paginas: Math.ceil(registros.length / limit),
      pagina_atual: Math.floor(skip / limit) + 1,
      quantidade_por_pagina: limit,
    };
  };
}
