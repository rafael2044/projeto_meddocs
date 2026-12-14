import { api } from '@/services/api';
import { CID, CIDFormData } from '@/types/assistencial/clinico';
import { PaginatedResponse } from '@/types/core/paginacao';

export const cidService = {
  listar: async (
    skip = 0,
    limit = 10,
    descricao?: string,
    ordering?: string,
  ): Promise<PaginatedResponse<CID>> => {
    const response = await api.get('/api/v1/cids/', {
      params: { skip, limit, descricao, ordering: ordering || undefined },
    });
    return response.data;
  },

  criar: async (dados: CIDFormData): Promise<CID> => {
    const response = await api.post('/api/v1/cids/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<CIDFormData>): Promise<CID> => {
    const response = await api.patch(`/api/v1/cids/${id}`, dados);
    return response.data;
  },
  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/cids/${id}`);
  }
};