import { api } from '@/services/api';
import {
  SalaAtendimento,
  SalaAtendimentoCreate,
  SalaAtendimentoUpdate,
  TipoSalaAtendimento,
} from '@/types/assistencial/salaAtendimento';

export const salaAtendimentoService = {
  criar: async (dados: SalaAtendimentoCreate): Promise<SalaAtendimento> => {
    const response = await api.post('/api/v1/salas-atendimento/', dados);
    return response.data;
  },

  listar: async (ativoOnly?: boolean, tipo?: TipoSalaAtendimento): Promise<SalaAtendimento[]> => {
    const params: Record<string, unknown> = {};
    if (ativoOnly !== undefined) params.ativo = ativoOnly;
    if (tipo) params.tipo = tipo;
    const response = await api.get('/api/v1/salas-atendimento/', { params });
    return response.data;
  },

  obterPorId: async (id: number): Promise<SalaAtendimento> => {
    const response = await api.get(`/api/v1/salas-atendimento/${id}/`);
    return response.data;
  },

  atualizar: async (id: number, dados: SalaAtendimentoUpdate): Promise<SalaAtendimento> => {
    const response = await api.patch(`/api/v1/salas-atendimento/${id}/`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/salas-atendimento/${id}/`);
  },
};
