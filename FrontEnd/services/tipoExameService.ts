import { api } from '@/services/api';
import { TipoExame, TipoExameFormData } from '@/types/assistencial/fichaExame';
import { PaginatedResponse } from '@/types/core/paginacao';

export const tipoExameService = {
  listar: async (
    skip = 0,
    limit = 100,
    ativo?: boolean,
    nome?: string,
    ordering?: string,
  ): Promise<PaginatedResponse<TipoExame>> => {
    const response = await api.get('/api/v1/tipos-exames/', {
      params: { skip, limit, ativo, nome, ordering: ordering || undefined },
    });
    return response.data;
  },

  get_by_id: async (id: number): Promise<TipoExame> => {
    const response = await api.get(`/api/v1/tipos-exames/${id}`);
    return response.data;
  },

  criar: async (dados: TipoExameFormData): Promise<TipoExame> => {
    const response = await api.post('/api/v1/tipos-exames/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<TipoExameFormData>): Promise<TipoExame> => {
    const response = await api.patch(`/api/v1/tipos-exames/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/tipos-exames/${id}`);
  }
};
