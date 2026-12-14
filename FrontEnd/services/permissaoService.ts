import { api } from '@/services/api';
import { Permissao, PermissaoFormData } from '@/types/accounts/auth';
import { PaginatedResponse } from '@/types/core/paginacao';

export const permissaoService = {
  listar: async (
    skip = 0,
    limit = 10,
    nome?: string,
    descricao?: string,
    ativo?: boolean,
    ordering?: string,
  ): Promise<PaginatedResponse<Permissao>> => {
    const response = await api.get('/api/v1/permissoes/', {
      params: {
        skip,
        limit,
        nome,
        descricao,
        ativo: typeof ativo === 'boolean' ? String(ativo) : undefined,
        ordering: ordering || undefined,
      },
    });
    return response.data;
  },

  atualizarStatus: async (id: number, ativo: boolean): Promise<Permissao> => {
    const response = await api.patch(`/api/v1/permissoes/${id}/`, { ativo });
    return response.data;
  },

  // Mantido por compatibilidade com componentes legados não mais usados na tela
  criar: async (dados: PermissaoFormData): Promise<Permissao> => {
    const response = await api.post('/api/v1/permissoes/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<PermissaoFormData>): Promise<Permissao> => {
    const response = await api.patch(`/api/v1/permissoes/${id}/`, dados);
    return response.data;
  },
};
