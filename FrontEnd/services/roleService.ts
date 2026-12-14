import { api } from '@/services/api';
import { Role, RoleCreate, RoleUpdate } from '@/types/accounts/auth';
import { PaginatedResponse } from '@/types/core/paginacao';

export const roleService = {
  listar: async (
    skip = 0,
    limit = 10,
    nome?: string,
    descricao?: string,
    ordering?: string,
  ): Promise<PaginatedResponse<Role>> => {
    const response = await api.get('/api/v1/roles/', {
      params: { skip, limit, nome, descricao, ordering: ordering || undefined },
    });
    return response.data;
  },

  criar: async (dados: RoleCreate): Promise<Role> => {
    const response = await api.post('/api/v1/roles/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: RoleUpdate): Promise<Role> => {
    const response = await api.patch(`/api/v1/roles/${id}`, dados);
    return response.data;
  },

  atualizarPermissoes: async (roleId: number, permissoesIds: number[]) => {
    const response = await api.put(`/api/v1/roles/${roleId}/permissoes`, { permissoes_ids: permissoesIds });
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/roles/${id}`);
  }
};