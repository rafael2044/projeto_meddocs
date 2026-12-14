import { api } from './api';
import { ModeloEvolucao, ModeloEvolucaoCreate } from '@/types/internacao/evolucao';
import { PaginatedResponse } from '@/types/core/paginacao';

export const modeloEvolucaoService = {
  listar: async (
    skip = 0,
    limit = 100,
    conselhoId?: number,
    titulo?: string,
    ordering?: string
  ) => {
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
    });

    if (conselhoId) params.append('conselho_id', conselhoId.toString());
    if (titulo) params.append('titulo', titulo);
    if (ordering) params.append('ordering', ordering);

    const response = await api.get<PaginatedResponse<ModeloEvolucao>>(
      `/api/v1/modelos-evolucao/?${params.toString()}`
    );
    return response.data;
  },

  buscarPorId: async (id: number) => {
    const response = await api.get<ModeloEvolucao>(`/api/v1/modelos-evolucao/${id}`);
    return response.data;
  },

  criar: async (dados: ModeloEvolucaoCreate) => {
    const response = await api.post<ModeloEvolucao>('/api/v1/modelos-evolucao/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<ModeloEvolucaoCreate>) => {
    const response = await api.put<ModeloEvolucao>(`/api/v1/modelos-evolucao/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number) => {
    const response = await api.delete(`/api/v1/modelos-evolucao/${id}`);
    return response.data;
  }
};
