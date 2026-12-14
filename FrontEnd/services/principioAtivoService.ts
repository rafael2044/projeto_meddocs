import { api } from '@/services/api';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type { PrincipioAtivo, PrincipioAtivoPayload } from '@/types/estoque/medicamento';

export const principioAtivoService = {
  listar: async (nome?: string, status?: boolean): Promise<PrincipioAtivo[]> => {
    const response = await api.get<PrincipioAtivo[]>('/api/v1/principios-ativos/', {
      params: { nome, status },
    });
    return response.data;
  },

  listarPaginado: async (
    skip: number = 0,
    limit: number = 15,
    busca?: string,
    status?: boolean,
    ordering?: string,
  ): Promise<PaginatedResponse<PrincipioAtivo>> => {
    const response = await api.get<PaginatedResponse<PrincipioAtivo>>('/api/v1/principios-ativos/', {
      params: { skip, limit, busca, status, ordering: ordering || undefined },
    });
    return response.data;
  },

  criar: async (dados: PrincipioAtivoPayload): Promise<PrincipioAtivo> => {
    const response = await api.post<PrincipioAtivo>('/api/v1/principios-ativos/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<PrincipioAtivoPayload>): Promise<PrincipioAtivo> => {
    const response = await api.patch<PrincipioAtivo>(`/api/v1/principios-ativos/${id}/`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/principios-ativos/${id}/`);
  },
};
