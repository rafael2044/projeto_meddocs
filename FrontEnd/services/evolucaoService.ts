import {api} from './api';
import { Evolucao, EvolucaoCreate, TipoEvolucao } from '@/types/internacao/evolucao';
import { PaginatedResponse } from '@/types/core/paginacao';

export const evolucaoService = {
  listar: async (
    internacaoId: number, 
    skip = 0, 
    limit = 100,
    conselhoId?: number,
    dataInicio?: string,
    dataFim?: string,
    especialidadeId?: number,
    tipo?: TipoEvolucao
  ) => {
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
    });

    if (conselhoId) params.append('conselho_id', conselhoId.toString());
    if (dataInicio) params.append('data_inicio', dataInicio);
    if (dataFim) params.append('data_fim', dataFim);
    if (especialidadeId) params.append('especialidade_id', especialidadeId.toString());
    if (tipo) params.append('tipo', tipo);

    const response = await api.get<PaginatedResponse<Evolucao>>(
      `/api/v1/internacoes/${internacaoId}/evolucoes/?${params.toString()}`
    );
    return response.data;
  },

  criar: async (internacaoId: number, dados: EvolucaoCreate) => {
    const response = await api.post<Evolucao>(`/api/v1/internacoes/${internacaoId}/evolucoes/`, 
      dados
    );
    return response.data;
  }
};
