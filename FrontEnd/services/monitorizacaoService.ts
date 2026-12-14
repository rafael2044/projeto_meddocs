import { api } from '@/services/api';
import { Monitorizacao } from '@/types/internacao/monitorizacao';
import { PaginatedResponse } from '@/types/core/paginacao';

export const monitorizacaoService = {
  listar: async (skip: number = 0, limit: number = 10, nome?: string, ativo?: boolean, ordering?: string): Promise<PaginatedResponse<Monitorizacao>> => {
    const response = await api.get('/api/v1/monitorizacoes/', {
      params: { skip, limit, nome, ativo, ordering }
    });
    return response.data;
  },

  criar: async (dados: { nome: string; descricao?: string; ativo?: boolean }): Promise<Monitorizacao> => {
    const response = await api.post('/api/v1/monitorizacoes/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: { nome?: string; descricao?: string; ativo?: boolean }): Promise<Monitorizacao> => {
    const response = await api.patch(`/api/v1/monitorizacoes/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/monitorizacoes/${id}`);
  }
};
