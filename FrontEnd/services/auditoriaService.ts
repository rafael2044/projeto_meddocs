import { api } from '@/services/api';
import { PaginatedResponse } from '@/types/core/paginacao';
import { AuditoriaLog, AcaoAuditoria, EntidadeAuditoria } from '@/types/core/auditoria';

export const auditoriaService = {
  listar: async (
    skip = 0,
    limit = 10,
    filtros?: {
      entidade?: EntidadeAuditoria;
      acao?: AcaoAuditoria;
      usuario_id?: number;
      data_inicio?: string;
      data_fim?: string;
      ordering?: string;
    }
  ): Promise<PaginatedResponse<AuditoriaLog>> => {
    const params: Record<string, unknown> = { skip, limit };
    if (filtros?.entidade) params.entidade = filtros.entidade;
    if (filtros?.acao) params.acao = filtros.acao;
    if (filtros?.usuario_id) params.usuario_id = filtros.usuario_id;
    if (filtros?.data_inicio) params.data_inicio = filtros.data_inicio;
    if (filtros?.data_fim) params.data_fim = filtros.data_fim;
    if (filtros?.ordering) params.ordering = filtros.ordering;
    const response = await api.get('/api/v1/auditoria/logs', { params });
    return response.data;
  },

  buscarPorEntidade: async (entidade: string, entidadeId: number): Promise<AuditoriaLog[]> => {
    const response = await api.get(`/api/v1/auditoria/${entidade}/${entidadeId}`);
    return response.data;
  },
};
