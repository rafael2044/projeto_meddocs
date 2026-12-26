import { api } from '@/services/api';
import type { AltaQuadro, CondicaoAltaOpcao, Internacao, InternacaoCreate, InternacaoTransferivel, InternacaoUpdate, TransferenciaQuadro } from '@/types/internacao/internacao';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type { RegistroAlta } from '@/types/internacao';
import type { ResumoEnfermagem } from '@/types/internacao';

export const internacaoService = {
  resumoEnfermagem: async (id: number, signal?: AbortSignal): Promise<ResumoEnfermagem> => {
    const { data } = await api.get(`/api/v1/internacoes/${id}/resumo-enfermagem/`, { signal });
    return data;
  },
  historicoAltas: async (id: number, skip: number, limit: number, signal?: AbortSignal): Promise<PaginatedResponse<RegistroAlta>> => {
    const { data } = await api.get(`/api/v1/internacoes/${id}/historico-altas/`, { params: { skip, limit }, signal });
    return data;
  },
  listar: async (
    skip: number,
    limit: number,
    paciente_id?: number,
    paciente_cpf?: string,
    status?: string,
    setor_id?: number,
    leito_id?: number
  ): Promise<{ dados: Internacao[]; total: number; total_paginas: number }> => {
    const response = await api.get('/api/v1/internacoes/', {
      params: { skip, limit, paciente_id, paciente_cpf, status, setor_id, leito_id }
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

  listarCondicoesAlta: async (): Promise<CondicaoAltaOpcao[]> => {
    const response = await api.get<CondicaoAltaOpcao[]>('/api/v1/internacoes/condicoes-alta');
    return response.data;
  },

  buscarAltaMedica: async (id: number): Promise<Internacao> => {
    const response = await api.get(`/api/v1/internacoes/${id}/alta`);
    return response.data;
  },

  realizarAlta: async (id: number, dados: InternacaoUpdate): Promise<Internacao> => {
    const response = await api.patch(`/api/v1/internacoes/${id}/alta`, dados);
    return response.data;
  },

  realizarAltaHospitalar: async (id: number, data_alta: string): Promise<Internacao> => {
    const response = await api.post(`/api/v1/internacoes/${id}/alta-hospitalar`, { data_alta });
    return response.data;
  },

  cancelarAltaMedica: async (id: number, motivo: string): Promise<Internacao> => {
    const response = await api.post(`/api/v1/internacoes/${id}/cancelar-alta-medica`, { motivo });
    return response.data;
  },

  cancelarAltaHospitalar: async (id: number, motivo: string): Promise<Internacao> => {
    const response = await api.post(`/api/v1/internacoes/${id}/cancelar-alta-hospitalar`, { motivo });
    return response.data;
  },

  transferirLeito: async (id: number, dados: InternacaoUpdate): Promise<Internacao> => {
    const response = await api.put(`/api/v1/internacoes/${id}/transferir`, dados);
    return response.data;
  }
};
