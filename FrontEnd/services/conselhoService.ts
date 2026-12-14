import { api } from './api';
import { Conselho } from '@/types/accounts/profissional';
import { PaginatedResponse } from '@/types/core/paginacao';

export const conselhoService = {
  listar: async (
    skip: number = 0,
    limit: number = 10,
    nome?: string,
    ordering?: string,
  ): Promise<PaginatedResponse<Conselho>> => {
    const response = await api.get('/api/v1/conselhos/', {
      params: { skip, limit, nome, ordering: ordering || undefined },
    });
    return response.data;
  },

  criar: async (dados: { nome: string; sigla: string }): Promise<Conselho> => {
    const response = await api.post('/api/v1/conselhos/', dados);
    return response.data;
  },

  update: async (id: number, dados: { nome: string; sigla: string }): Promise<Conselho> => {
    const response = await api.patch(`/api/v1/conselhos/${id}`, dados);
    return response.data;
  },

  deletar: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/conselhos/${id}`);
  }
};