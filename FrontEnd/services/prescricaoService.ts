import { isAxiosError } from 'axios';
import { api } from '@/services/api';
import { Prescricao, PrescricaoCreate } from '@/types/internacao/prescricao';
import { PaginatedResponse } from '@/types/core/paginacao';

export const prescricaoService = {
  buscarAtiva: async (internacaoId: number): Promise<Prescricao | null> => {
    try {
      const response = await api.get(`/api/v1/prescricoes/internacao/${internacaoId}/ativa/`);
      return response.data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) return null;
      throw error;
    }
  },

  listar: async (
    internacaoId: number, 
    skip = 0, 
    limit = 10,
    data_inicio?: string,
    data_fim?: string
  ): Promise<PaginatedResponse<Prescricao>> => {
    const response = await api.get(`/api/v1/prescricoes/internacao/${internacaoId}`, {
      params: {
        skip,
        limit,
        data_inicio: data_inicio || undefined,
        data_fim: data_fim || undefined
      }
    });
    return response.data;
  },

  criar: async (internacaoId: number, dados: PrescricaoCreate): Promise<Prescricao> => {
    // Garantindo que o internacao_id vá no corpo se a rota for genérica /prescricoes/
    // ou conforme a implementação do backend. 
    // Geralmente em APIs RESTful, se a rota é /prescricoes/, o internacao_id vai no body.
    const payload = {
      ...dados,
      internacao_id: internacaoId
    };
    const response = await api.post('/api/v1/prescricoes/', payload);
    return response.data;
  },

  buscarPorId: async (id: number): Promise<Prescricao> => {
    const response = await api.get(`/api/v1/prescricoes/${id}`);
    return response.data;
  },

  cancelar: async (id: number, motivo: string): Promise<Prescricao> => {
    const response = await api.post(`/api/v1/prescricoes/${id}/cancelar`, { motivo });
    return response.data;
  },

  cancelarItens: async (id: number, item_ids: number[], motivo: string): Promise<Prescricao> => {
    const response = await api.post(`/api/v1/prescricoes/${id}/cancelar-itens`, {
      item_ids,
      motivo,
    });
    return response.data;
  }
};
