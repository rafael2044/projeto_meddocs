import { api } from '@/services/api';
import { TipoDosagem } from '@/types/estoque/medicamento';
import { PaginatedResponse } from '@/types/core/paginacao';

export const tipoDosagemService = {
  listar: async (skip: number = 0, limit: number = 10, nome?: string, ativo?: boolean, ordering?: string): Promise<PaginatedResponse<TipoDosagem>> => {
    const response = await api.get('/api/v1/tipos-dosagem/', {
      params: { skip, limit, nome, ativo, ordering: ordering || undefined }
    });
    return response.data;
  },

  criar: async (dados: { nome: string }): Promise<TipoDosagem> => {
    const response = await api.post('/api/v1/tipos-dosagem/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: { nome?: string; ativo?: boolean }): Promise<TipoDosagem> => {
    const response = await api.patch(`/api/v1/tipos-dosagem/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/tipos-dosagem/${id}`);
  }
};
