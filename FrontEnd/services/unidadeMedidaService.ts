import { api } from '@/services/api';
import { UnidadeMedida, UnidadeMedidaCreate, UnidadeMedidaUpdate } from '@/types/estoque/unidadeMedida';

export const unidadeMedidaService = {
  listar: async (nome?: string, sigla?: string, ativo?: boolean): Promise<UnidadeMedida[]> => {
    const response = await api.get('/api/v1/unidades-medida/', { params: { nome, sigla, ativo } });
    return response.data?.dados ?? response.data;
  },

  getById: async (id: number): Promise<UnidadeMedida> => {
    const response = await api.get(`/api/v1/unidades-medida/${id}`);
    return response.data;
  },

  criar: async (dados: UnidadeMedidaCreate): Promise<UnidadeMedida> => {
    const response = await api.post('/api/v1/unidades-medida/', dados);
    return response.data;
  },

  update: async (id: number, dados: UnidadeMedidaUpdate): Promise<UnidadeMedida> => {
    const response = await api.patch(`/api/v1/unidades-medida/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/unidades-medida/${id}`);
  }
};
