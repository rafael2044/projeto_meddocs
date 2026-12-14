import { api } from '@/services/api';
import { ViaAdministracao } from '@/types/estoque/medicamento';
import { PaginatedResponse } from '@/types/core/paginacao';
import type { ClassificacaoBalanco } from '@/types/internacao/balancoHidrico';

type ViaDados = Pick<ViaAdministracao, 'nome' | 'ativo' | 'habilita_diluicao' | 'aplica_balanco' | 'classificacao_balanco'>;

interface FiltrosBalanco {
  aplica_balanco?: boolean;
  classificacao?: ClassificacaoBalanco;
}

export const viaAdministracaoService = {
  listar: async (skip: number = 0, limit: number = 10, nome?: string, ativo?: boolean,
    filtros?: FiltrosBalanco, signal?: AbortSignal, ordering?: string): Promise<PaginatedResponse<ViaAdministracao>> => {
    const response = await api.get('/api/v1/vias-administracao/', {
      params: { skip, limit, nome, ativo, ...filtros, ordering: ordering || undefined },
      signal,
    });
    return response.data;
  },

  criar: async (dados: Pick<ViaDados, 'nome'> & Partial<ViaDados>): Promise<ViaAdministracao> => {
    const response = await api.post('/api/v1/vias-administracao/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<ViaDados>): Promise<ViaAdministracao> => {
    const response = await api.patch(`/api/v1/vias-administracao/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/vias-administracao/${id}`);
  }
};
