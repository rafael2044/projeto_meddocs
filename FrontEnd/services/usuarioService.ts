import { api } from '@/services/api';
import { Usuario, UsuarioFormData } from '@/types/accounts/auth';
import { PaginatedResponse } from '@/types/core/paginacao';

export const usuarioService = {
  resetarSenha: async (id: number, senha: string): Promise<void> => {
    await api.post(`/api/v1/usuarios/${id}/resetar-senha`, { senha });
  },
  listar: async (
    skip = 0,
    limit = 10,
    nome?: string,
    ordering?: string,
  ): Promise<PaginatedResponse<Usuario>> => {
    const response = await api.get('/api/v1/usuarios/', {
      params: { skip, limit, nome, ordering: ordering || undefined },
    });
    return response.data;
  },

  meuPerfil: async (): Promise<Usuario> => {
    const response = await api.get('/api/v1/usuarios/me/');
    return response.data;
  },

  criar: async (dados: UsuarioFormData): Promise<Usuario> => {
    const response = await api.post('/api/v1/usuarios/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<UsuarioFormData>): Promise<Usuario> => {
    const response = await api.patch(`/api/v1/usuarios/${id}`, dados);
    return response.data;
  },

  atualizarPermissoesDiretas: async (
    usuarioId: number,
    permissoesIds: number[],
    permissoesNegadasIds: number[] = [],
  ) => {
    const response = await api.put(`/api/v1/usuarios/${usuarioId}/permissoes/`, {
      permissoes_ids: permissoesIds,
      permissoes_negadas_ids: permissoesNegadasIds,
    });
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/usuarios/${id}`);
  },

  alterarSenha: async (senhaAtual: string, novaSenha: string): Promise<void> => {
    await api.patch('/api/v1/usuarios/me/senha', { senha_atual: senhaAtual, nova_senha: novaSenha });
  }
};
