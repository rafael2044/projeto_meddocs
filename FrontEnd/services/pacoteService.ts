import { PacientePacote, PacientePacoteCreate } from '@/types/assistencial/pacientePacote';
import { api } from '@/services/api';
import { Pacote, CreatePacote } from '@/types/assistencial/pacote';
import { PaginatedResponse } from '@/types/core/paginacao';

export const pacoteService = {
  listar: async (skip = 0, limit = 10, nome?: string, especialidade_id?: number, ativo?: boolean, ordering?: string): Promise<PaginatedResponse<Pacote>> => {
    const response = await api.get('/api/v1/pacotes/', { params: { skip, limit, nome: nome, especialidade_id: especialidade_id, ativo: ativo, ordering: ordering || undefined } });
    return response.data;
  },

  criar: async (dados: CreatePacote): Promise<Pacote> => {
    const response = await api.post('/api/v1/pacotes/', dados);
    return response.data;
  },

  venderPacote: async (dados: PacientePacoteCreate): Promise<PacientePacote> => {
    const response = await api.post('/api/v1/pacotes/vender', dados);
    return response.data;
  },

  listarPacotesVinculados: async (skip: number, limit: number, cpf?: string): Promise<PaginatedResponse<PacientePacote>> => {
    const response = await api.get(`/api/v1/pacotes/pacotes-pacientes`, { params: { skip, limit, cpf: cpf } });
    return response.data;
  },

  desativarPacoteVinculado: async (pacotePacienteId: number): Promise<PacientePacote> => {
    const response = await api.patch(`/api/v1/pacotes/pacotes-pacientes/desativar/${pacotePacienteId}`);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<CreatePacote>): Promise<Pacote> => {
    const response = await api.patch(`/api/v1/pacotes/${id}`, dados);
    return response.data;
  },
  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/pacotes/${id}`);
  }
};