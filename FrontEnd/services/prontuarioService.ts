import { api } from './api';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type {
  ProntuarioRegistro,
  ProntuarioRegistroTipo,
  ProntuarioResumo,
} from '@/types/assistencial/prontuario';

export const prontuarioService = {
  obterResumo: async (
    pacienteId: number,
    signal?: AbortSignal,
  ): Promise<ProntuarioResumo> => {
    const { data } = await api.get<ProntuarioResumo>(
      `/api/v1/prontuario/${pacienteId}`,
      { signal },
    );
    return data;
  },

  listarRegistros: async (
    pacienteId: number,
    tipo: ProntuarioRegistroTipo,
    pagina = 1,
    limite = 15,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<ProntuarioRegistro>> => {
    const { data } = await api.get<PaginatedResponse<ProntuarioRegistro>>(
      `/api/v1/prontuario/${pacienteId}/${tipo}`,
      {
        signal,
        params: {
          skip: (pagina - 1) * limite,
          limit: limite,
        },
      },
    );
    return data;
  },
};
