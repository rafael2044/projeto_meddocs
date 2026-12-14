import { api } from '@/services/api';
import { Exame, ExameFormData } from '@/types/assistencial/clinico';
import { PaginatedResponse } from '@/types/core/paginacao';

export const exameService = {
  listar: async (
    skip = 0,
    limit = 10,
    nome?: string,
    ativo?: boolean,
    tipo_exame_id?: number,
    ordering?: string,
  ): Promise<PaginatedResponse<Exame>> => {
    const response = await api.get('/api/v1/exames/', {
      params: { skip, limit, nome, ativo, tipo_exame_id, ordering: ordering || undefined },
    });
    return response.data;
  },
  criar: async (dados: ExameFormData): Promise<Exame> => {
    const response = await api.post('/api/v1/exames/', dados);
    return response.data;
  },
  atualizar: async (id: number, dados: Partial<ExameFormData>): Promise<Exame> => {
    const response = await api.patch(`/api/v1/exames/${id}`, dados);
    return response.data;
  },
  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/exames/${id}`);
  }
};