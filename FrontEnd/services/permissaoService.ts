import { api } from '@/services/api';
import { Permissao, PermissaoFormData } from '@/types/accounts/auth';
import { PaginatedResponse } from '@/types/core/paginacao';

export const permissaoService = {
  listar: async (skip = 0, limit = 10, nome?: string, descricao?: string): Promise<PaginatedResponse<Permissao>> => {
    const response = await api.get('/api/v1/permissoes/', { params: { skip, limit, nome, descricao } });
    return response.data;
  },

  criar: async (dados: PermissaoFormData): Promise<Permissao> => {
    const response = await api.post('/api/v1/permissoes/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<PermissaoFormData>): Promise<Permissao> => {
    const response = await api.patch(`/api/v1/permissoes/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/permissoes/${id}`);
  }
};