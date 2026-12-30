import { api } from '@/services/api';
import { Inalador, InaladorCreate, InaladorUpdate, ModalidadeInalacao } from '@/types/internacao/inalador';
import { PaginatedResponse } from '@/types/core/paginacao';

export const inaladorService = {
  listar: async (skip: number = 0, limit: number = 10, nome?: string, ativo?: boolean, ordering?: string, modalidade?: ModalidadeInalacao): Promise<PaginatedResponse<Inalador>> => {
    const response = await api.get('/api/v1/inaladores/', {
      params: { skip, limit, nome, ativo, ordering, modalidade }
    });
    return response.data;
  },

  criar: async (dados: InaladorCreate): Promise<Inalador> => {
    const response = await api.post('/api/v1/inaladores/', dados);
    return response.data;
  },

  update: async (id: number, dados: InaladorUpdate): Promise<Inalador> => {
    const response = await api.patch(`/api/v1/inaladores/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/inaladores/${id}`);
  }
};