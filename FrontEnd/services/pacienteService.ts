import { api } from '@/services/api';
import { Paciente, PacienteFormData } from '@/types/assistencial/paciente';
import { PacientePacote } from '@/types/assistencial/pacientePacote';
import { PaginatedResponse } from '@/types/core/paginacao';

export const pacienteService = {
  listar: async (skip: number = 0, limit: number = 100, nome?: string, cpf?: string, cartao_sus?: string, data_nascimento?: string, ordering?: string, numero_prontuario?: string): Promise<PaginatedResponse<Paciente>> => {
    const response = await api.get('/api/v1/pacientes/', {
      params: { skip, limit, nome, cpf, cartao_sus, data_nascimento, ordering: ordering || undefined, numero_prontuario }
    });
    return response.data;
  },

  listarPacotesAtivos: async (id: number): Promise<PacientePacote[]> => {
    const response = await api.get(`/api/v1/pacientes/${id}/pacotes-ativos`);
    return response.data;
  },

  obterPorId: async (id: number, signal?: AbortSignal): Promise<Paciente> => {
    const response = await api.get(`/api/v1/pacientes/${id}`, { signal });
    return response.data;
  },

  buscarPorCpf: async (cpf: string): Promise<Paciente> => {
    const cpfLimpo = cpf.replace(/\D/g, '');
    const response = await api.get(`/api/v1/pacientes/cpf/${cpfLimpo}`);
    return response.data;
  },

  criar: async (dados: PacienteFormData): Promise<Paciente> => {
    const response = await api.post('/api/v1/pacientes/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<PacienteFormData>): Promise<Paciente> => {
    const response = await api.patch(`/api/v1/pacientes/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/pacientes/${id}`);
  }
};
