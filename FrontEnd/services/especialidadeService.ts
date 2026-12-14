import { api } from '@/services/api';
import { Especialidade } from '@/types/accounts/profissional';
import { PaginatedResponse } from '@/types/core/paginacao';

export const especialidadeService = {
  listar: async (
    skip: number = 0,
    limit: number = 10,
    nome?: string,
    ativo?: boolean,
    ordering?: string,
  ): Promise<PaginatedResponse<Especialidade>> => {
    const response = await api.get('/api/v1/especialidades/', {
      params: { skip, limit, nome, ativo, ordering: ordering || undefined },
    });
    return response.data;
  },

  criar: async (dados: { nome: string; descricao?: string }): Promise<Especialidade> => {
    const response = await api.post('/api/v1/especialidades/', dados);
    return response.data;
  },

  update: async (id: number, dados: { nome?: string; descricao?: string, ativo?: boolean }): Promise<Especialidade> => {
    const response = await api.patch(`/api/v1/especialidades/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/especialidades/${id}`);
  }

};