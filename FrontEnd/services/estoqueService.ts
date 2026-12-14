import { api } from '@/services/api';
import { Estoque, EstoqueCreate, EstoqueUpdate } from '@/types/estoque/estoque';
import { PaginatedResponse } from '@/types/core/paginacao';

export const estoqueService = {
  lists: async (skip = 0, limit = 10, nome?: string, ativo?: boolean, ordering?: string): Promise<PaginatedResponse<Estoque>> => {
    const response = await api.get('/api/v1/almoxarifados/', { params: { skip, limit, nome, ativo, ordering: ordering || undefined } });
    return response.data;
  },
  listarLotesDisponiveis: async (estoqueId: number, produtoId: number) => {
    const response = await api.get(`/api/v1/saldos-estoque/almoxarifados/${estoqueId}/produtos/${produtoId}/lotes`);
    return response.data;
  },

  create: async (dados: EstoqueCreate): Promise<Estoque> => {
    const response = await api.post('/api/v1/almoxarifados/', dados);
    return response.data;
  },
  update: async (id: number, dados: Partial<EstoqueUpdate>): Promise<Estoque> => {
    const response = await api.patch(`/api/v1/almoxarifados/${id}`, dados);
    return response.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/almoxarifados/${id}`);
  }
};