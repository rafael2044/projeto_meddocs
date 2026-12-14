import { api } from '@/services/api';
import { GrupoFarmacologico } from '@/types/estoque/medicamento';
import { PaginatedResponse } from '@/types/core/paginacao';

export const grupoFarmacologicoService = {
  listar: async (skip: number = 0, limit: number = 10, nome?: string, ordering?: string): Promise<PaginatedResponse<GrupoFarmacologico>> => {
    const response = await api.get('/api/v1/grupos-farmacologicos/', {
      params: { skip, limit, nome, ordering: ordering || undefined }
    });
    return response.data;
  },

  criar: async (dados: { nome: string }): Promise<GrupoFarmacologico> => {
    const response = await api.post('/api/v1/grupos-farmacologicos/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: { nome: string }): Promise<GrupoFarmacologico> => {
    const response = await api.patch(`/api/v1/grupos-farmacologicos/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/grupos-farmacologicos/${id}`);
  }
};
