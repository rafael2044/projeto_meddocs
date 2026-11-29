import { api } from '@/services/api';
import { Prescricao, PrescricaoCreate } from '@/types/internacao/prescricao';
import { PaginatedResponse } from '@/types/core/paginacao';

const normalizarDataPrescricao = (data?: string, fimDoDia = false) => {
  if (!data) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return `${data}T${fimDoDia ? '23:59:59.999' : '00:00:00.000'}`;
  }
  return data;
};

export const prescricaoService = {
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
        data_inicio: normalizarDataPrescricao(data_inicio),
        data_fim: normalizarDataPrescricao(data_fim, true)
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
