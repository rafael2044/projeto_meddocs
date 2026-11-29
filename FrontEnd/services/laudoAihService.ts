import { api } from './api';
import type {
  LaudoAih,
  LaudoAihCreate,
  LaudoAihPaginatedResponse,
  StatusLaudoAih,
} from '@/types/internacao/laudoAih';

export const laudoAihService = {
  listar: async (params?: {
    skip?: number;
    limit?: number;
    status?: StatusLaudoAih;
    paciente_id?: number;
    atendimento_id?: number;
    busca?: string;
  }): Promise<LaudoAihPaginatedResponse> => {
    const response = await api.get<LaudoAihPaginatedResponse>('/api/v1/laudos-aih/', {
      params,
    });
    return response.data;
  },

  obterPorId: async (id: number): Promise<LaudoAih> => {
    const response = await api.get<LaudoAih>(`/api/v1/laudos-aih/${id}/`);
    return response.data;
  },

  criar: async (payload: LaudoAihCreate): Promise<LaudoAih> => {
    const response = await api.post<LaudoAih>('/api/v1/laudos-aih/', payload);
    return response.data;
  },

  cancelar: async (id: number, motivo_cancelamento: string): Promise<LaudoAih> => {
    const response = await api.post<LaudoAih>(`/api/v1/laudos-aih/${id}/cancelar/`, {
      motivo_cancelamento,
    });
    return response.data;
  },
};
