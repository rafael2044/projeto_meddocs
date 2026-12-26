import { api } from './api';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type {
  ProntuarioFiltros,
  ProntuarioRegistro,
  ProntuarioRegistroTipo,
  ProntuarioResumo,
} from '@/types/assistencial/prontuario';

export const prontuarioService = {
  obterResumo: async (
    pacienteId: number,
    signal?: AbortSignal,
    internacaoId?: number,
  ): Promise<ProntuarioResumo> => {
    const { data } = await api.get<ProntuarioResumo>(
      `/api/v1/prontuario/${pacienteId}`,
      { signal, params: { internacao_id: internacaoId } },
    );
    return data;
  },

  listarRegistros: async (
    pacienteId: number,
    tipo: ProntuarioRegistroTipo,
    pagina = 1,
    limite = 15,
    signal?: AbortSignal,
    internacaoId?: number,
    filtros?: ProntuarioFiltros,
  ): Promise<PaginatedResponse<ProntuarioRegistro>> => {
    const { data } = await api.get<PaginatedResponse<ProntuarioRegistro>>(
      `/api/v1/prontuario/${pacienteId}/${tipo}`,
      {
        signal,
        params: {
          ...Object.fromEntries(Object.entries(filtros || {}).filter(([, valor]) => valor !== '' && valor !== undefined)),
          skip: (pagina - 1) * limite,
          limit: limite,
          internacao_id: internacaoId,
        },
      },
    );
    return data;
  },
};
