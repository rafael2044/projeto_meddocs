import { api } from '@/services/api';
import type { CatalogosLeito, Leito, LeitoCreate, LeitoUpdate } from '@/types/internacao/leito';
import type { PaginatedResponse } from '@/types/core/paginacao';

const rota = '/api/v1/leitos/';

export const leitoService = {
  listar: async (
    skip = 0,
    limit = 10,
    setor_id?: number,
    numero?: string,
    tipo?: string | number,
    status?: string | number,
    opcoes?: { quartoId?: number; signal?: AbortSignal; ordering?: string }
  ): Promise<PaginatedResponse<Leito>> => {
    const response = await api.get(rota, {
      params: {
        skip,
        limit,
        setor_id,
        numero,
        quarto_id: opcoes?.quartoId,
        ordering: opcoes?.ordering,
        ...(typeof tipo === 'number' ? { tipo_id: tipo } : { tipo }),
        ...(typeof status === 'number' ? { status_id: status } : { status }),
      },
      signal: opcoes?.signal,
    });
    return response.data;
  },
  async listarDisponiveis(setorId: number, signal?: AbortSignal) {
    const { data } = await api.get<PaginatedResponse<Leito>>(rota, {
      params: { setor_id: setorId, limit: 100, disponivel: true },
      signal,
    });
    return data;
  },
  async catalogos(signal?: AbortSignal) {
    const { data } = await api.get<CatalogosLeito>(`${rota}catalogos`, { signal });
    return data;
  },
  criar: async (dados: LeitoCreate): Promise<Leito> => {
    const response = await api.post('/api/v1/leitos/', dados);
    return response.data;
  },
  atualizar: async (id: number, dados: LeitoUpdate): Promise<Leito> => {
    const response = await api.patch(`/api/v1/leitos/${id}`, dados);
    return response.data;
  },
  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/leitos/${id}`);
  },
};
