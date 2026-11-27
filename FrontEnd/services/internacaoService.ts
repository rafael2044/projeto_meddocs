import { api } from '@/services/api';
import type { AltaQuadro, Internacao, InternacaoCreate, InternacaoTransferivel, InternacaoUpdate, TransferenciaQuadro } from '@/types/internacao/internacao';
import type { PaginatedResponse } from '@/types/core/paginacao';

export const internacaoService = {
  listar: async (
    skip: number,
    limit: number,
    paciente_id?: number,
    paciente_cpf?: string,
    status?: string,
    enfermaria_id?: number,
    leito_id?: number
  ): Promise<{ dados: Internacao[]; total: number; total_paginas: number }> => {
    const response = await api.get('/api/v1/internacoes/', {
      params: { skip, limit, paciente_id, paciente_cpf, status, enfermaria_id, leito_id }
    });
    return response.data;
  },

  listarTransferencias: async (skip: number, limit: number, signal: AbortSignal) => {
    const { data } = await api.get<PaginatedResponse<TransferenciaQuadro>>('/api/v1/internacoes/transferencias', {
      params: { skip, limit }, signal
    });
    return data;
  },

  buscarParaTransferencia: async (busca: string, signal: AbortSignal) => {
    const { data } = await api.get<InternacaoTransferivel[]>('/api/v1/internacoes/transferencias/pacientes', {
      params: { busca }, signal
    });
    return data;
  },

  listarAltas: async (skip: number, limit: number, signal: AbortSignal) => {
    const { data } = await api.get<PaginatedResponse<AltaQuadro>>('/api/v1/internacoes/altas', {
      params: { skip, limit }, signal
    });
    return data;
  },

  get_by_id: async (id: number, signal?: AbortSignal): Promise<Internacao> => {
    const response = await api.get(`/api/v1/internacoes/${id}`, { signal });
    return response.data;
  },

  create: async (dados: InternacaoCreate): Promise<Internacao> => {
    const response = await api.post('/api/v1/internacoes/', dados);
    return response.data;
  },

  update: async (id: number, dados: InternacaoUpdate): Promise<Internacao> => {
    const response = await api.patch(`/api/v1/internacoes/${id}`, dados);
    return response.data;
  },

  realizarAlta: async (id: number, dados: InternacaoUpdate): Promise<Internacao> => {
    const response = await api.patch(`/api/v1/internacoes/${id}/alta`, dados);
    return response.data;
  },

  transferirLeito: async (id: number, dados: InternacaoUpdate): Promise<Internacao> => {
    const response = await api.put(`/api/v1/internacoes/${id}/transferir`, dados);
    return response.data;
  }
};
