import { api } from '@/services/api';
import { Profissional, ProfissionalFormData } from '@/types/accounts/profissional';
import { PaginatedResponse } from '@/types/core/paginacao';

export const profissionalService = {
  listar: async (
    skip: number = 0,
    limit: number = 10,
    nome?: string,
    tipo_de_profissional?: string,
    nivel_profissional?: string,
    ordering?: string,
  ): Promise<PaginatedResponse<Profissional>> => {
    const response = await api.get('/api/v1/profissionais/', {
      params: {
        skip,
        limit,
        nome,
        tipo_de_profissional,
        nivel_profissional,
        ordering: ordering || undefined,
      },
    });
    return response.data;
  },
  criar: async (dados: ProfissionalFormData): Promise<Profissional> => {
    const response = await api.post('/api/v1/profissionais/', dados);
    return response.data;
  },
  buscarPorCpf: async (cpf: string): Promise<Profissional> => {
    const cpfLimpo = cpf.replace(/\D/g, '');
    const response = await api.get(`/api/v1/profissionais/cpf/${cpfLimpo}`);
    return response.data;
  },
  atualizar: async (id: number, dados: Partial<ProfissionalFormData>): Promise<Profissional> => {
    const response = await api.patch(`/api/v1/profissionais/${id}`, dados);
    return response.data;
  },
  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/profissionais/${id}`);
  }
};