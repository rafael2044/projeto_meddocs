import { api } from '@/services/api';
import { Setor, SetorCreate, SetorUpdate } from '@/types/estoque/estoque';
import { PaginatedResponse } from '@/types/core/paginacao';

export const setorService = {
  lists: async (
    skip = 0,
    limit = 10,
    nome?: string,
    ativo?: boolean,
    filtros?: { possui_leitos?: boolean; is_centro_de_custo?: boolean },
    ordering?: string,
  ): Promise<PaginatedResponse<Setor>> => {
    const response = await api.get('/api/v1/setores/', {
      params: {
        skip,
        limit,
        nome,
        ativo,
        possui_leitos: filtros?.possui_leitos,
        is_centro_de_custo: filtros?.is_centro_de_custo,
        ordering: ordering || undefined,
      },
    });
    return response.data;
  },
  create: async (dados: SetorCreate): Promise<Setor> => {
    const response = await api.post('/api/v1/setores/', dados);
    return response.data;
  },
  update: async (id: number, dados: Partial<SetorUpdate>): Promise<Setor> => {
    const response = await api.patch(`/api/v1/setores/${id}`, dados);
    return response.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/setores/${id}`);
  },
};
