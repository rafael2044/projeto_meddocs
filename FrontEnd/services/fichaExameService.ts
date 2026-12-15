import { api } from '@/services/api';
import { FichaExame, FichaExameFormData, LaudoExame, LaudoExameFormData, StatusFichaExame } from '@/types/assistencial/fichaExame';

export const fichaExameService = {
  cancelar: async (id: number): Promise<FichaExame> => {
    const response = await api.patch(`/api/v1/fichas-exames/${id}/cancelar/`);
    return response.data;
  },
  listar: async (
    skip: number = 0,
    limit: number = 10,
    paciente_id?: number,
    profissional_id?: number,
    status?: StatusFichaExame,
    tipo_exame_id?: number,
    num_ficha?: number,
    ordering?: string
  ): Promise<{ dados: FichaExame[]; total: number; total_paginas: number }> => {
    const response = await api.get('/api/v1/fichas-exames/', {
      params: { skip, limit, paciente_id, profissional_id, status, tipo_exame_id, num_ficha, ordering: ordering || undefined }
    });
    return response.data;
  },

  get_by_id: async (id: number): Promise<FichaExame> => {
    const response = await api.get(`/api/v1/fichas-exames/${id}`);
    return response.data;
  },

  criar: async (dados: FichaExameFormData): Promise<FichaExame> => {
    const response = await api.post('/api/v1/fichas-exames/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<FichaExameFormData>): Promise<FichaExame> => {
    const response = await api.patch(`/api/v1/fichas-exames/${id}`, dados);
    return response.data;
  },

  atualizar_status: async (id: number, status: StatusFichaExame): Promise<FichaExame> => {
    const response = await api.patch(`/api/v1/fichas-exames/${id}/status`, { status });
    return response.data;
  },

  // Laudos
  listar_laudos: async (ficha_id: number): Promise<LaudoExame[]> => {
    const response = await api.get(`/api/v1/fichas-exames/${ficha_id}/laudos`);
    return response.data;
  },

  get_laudo_by_id: async (laudo_id: number): Promise<LaudoExame> => {
    const response = await api.get(`/api/v1/fichas-exames/laudos/${laudo_id}`);
    return response.data;
  },

  criar_laudo: async (ficha_id: number, dados: LaudoExameFormData): Promise<LaudoExame> => {
    const response = await api.post(`/api/v1/fichas-exames/${ficha_id}/laudos`, dados);
    return response.data;
  },

  atualizar_laudo: async (laudo_id: number, dados: Partial<LaudoExameFormData>): Promise<LaudoExame> => {
    const response = await api.patch(`/api/v1/fichas-exames/laudos/${laudo_id}`, dados);
    return response.data;
  },

  excluir_laudo: async (laudo_id: number): Promise<void> => {
    await api.delete(`/api/v1/fichas-exames/laudos/${laudo_id}`);
  }
};
