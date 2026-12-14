import { api } from '@/services/api';
import { Procedimento } from '@/types/assistencial/procedimento';
import { PaginatedResponse } from '@/types/core/paginacao';

export const procedimentoService = {
  listar: async (
    skip = 0,
    limit = 500,
    nome?: string,
    descricao?: string,
    ativo?: boolean,
    ordering?: string,
  ): Promise<PaginatedResponse<Procedimento>> => {
    const response = await api.get('/api/v1/procedimentos/', {
      params: { skip, limit, nome, descricao, ativo, ordering: ordering || undefined },
    });
    return response.data;
  },
  criar: async (dados: Partial<Procedimento>): Promise<Procedimento> => {
    const response = await api.post('/api/v1/procedimentos/', {
      codigo: dados.codigo || null,
      nome: dados.nome,
      descricao: dados.descricao || null,
      ativo: dados.ativo ?? true,
      valor: dados.valor ?? 0
    });
    return response.data;
  },
  atualizar: async (id: number, dados: Partial<Procedimento>) => {
    const response = await api.patch(`/api/v1/procedimentos/${id}`, {
      codigo: dados.codigo,
      nome: dados.nome,
      descricao: dados.descricao,
      ativo: dados.ativo,
      valor: dados.valor
    });
    return response.data;
  },
  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/procedimentos/${id}`);
  }
};
