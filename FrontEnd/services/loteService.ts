import { api } from '@/services/api';
import { Lote } from '@/types/estoque/estoque';
import { PaginatedResponse } from '@/types/core/paginacao';

export const loteService = {
  listar: async (skip = 0, limit = 10, produto_id?: number, numero_lote?: string): Promise<PaginatedResponse<Lote>> => {
    const response = await api.get('/api/v1/lotes/', { params: { skip, limit, produto_id, numero_lote } });
    return response.data;
  },
};