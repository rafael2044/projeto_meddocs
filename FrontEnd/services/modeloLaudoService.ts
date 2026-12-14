import { api } from '@/services/api';
import { ModeloLaudo, ModeloLaudoFormData } from '@/types/assistencial/fichaExame';
import { PaginatedResponse } from '@/types/core/paginacao';

export const modeloLaudoService = {
  listar: async (
    skip = 0,
    limit = 100,
    tipo_exame_id?: number,
    ativo?: boolean,
    ordering?: string,
  ): Promise<PaginatedResponse<ModeloLaudo>> => {
    const response = await api.get('/api/v1/modelos-laudos/', {
      params: { skip, limit, tipo_exame_id, ativo, ordering: ordering || undefined },
    });
    return response.data;
  },

  get_by_id: async (id: number): Promise<ModeloLaudo> => {
    const response = await api.get(`/api/v1/modelos-laudos/${id}`);
    return response.data;
  },

  criar: async (dados: ModeloLaudoFormData): Promise<ModeloLaudo> => {
    const response = await api.post('/api/v1/modelos-laudos/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<ModeloLaudoFormData>): Promise<ModeloLaudo> => {
    const response = await api.patch(`/api/v1/modelos-laudos/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/modelos-laudos/${id}`);
  }
};
