import { api } from '@/services/api';
import type { AcompanhanteAdmissao, AcompanhanteInternacao, InternacaoAcompanhantes, TipoPessoaInternacao, VisitanteInternacao } from '@/types/internacao/internacao';
import type { PaginatedResponse } from '@/types/core/paginacao';

export const acompanhanteService = {
  async listarInternacoesAtivas(busca: string, skip: number, limit: number, signal: AbortSignal) {
    const { data } = await api.get<PaginatedResponse<InternacaoAcompanhantes>>('/api/v1/acompanhantes/internacoes/ativas', {
      params: { busca, skip, limit }, signal,
    });
    return data;
  },

  async listarVinculos(signal: AbortSignal) {
    const { data } = await api.get<{ id: number; nome: string }[]>('/api/v1/acompanhantes/vinculos', { signal });
    return data;
  },

  async listar(internacaoId: number, signal: AbortSignal) {
    const { data } = await api.get<AcompanhanteInternacao[]>(`/api/v1/internacoes/${internacaoId}/acompanhantes`, { signal });
    return data;
  },

  async listarVisitantes(internacaoId: number, signal: AbortSignal) {
    const { data } = await api.get<VisitanteInternacao[]>(`/api/v1/internacoes/${internacaoId}/visitantes`, { signal });
    return data;
  },

  async registrarEntrada(internacaoId: number, tipo: TipoPessoaInternacao, dados: AcompanhanteAdmissao & { motivo_troca?: string }) {
    await api.post(`/api/v1/internacoes/${internacaoId}/${tipo}s`, dados);
  },

  async registrarSaida(registroId: number, tipo: TipoPessoaInternacao) {
    await api.patch(`/api/v1/${tipo}s/${registroId}/registrar-saida`);
  },
};
