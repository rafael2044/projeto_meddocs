import { api } from './api';
import { Agendamento, AgendamentoFormData } from '@/types/assistencial/agendamento';
import { PaginatedResponse } from '@/types/core/paginacao';
import { PacienteFormData } from '@/types/assistencial/paciente';

export const agendamentoService = {
  buscarParaSenha: async (senhaId: number, filtros: { data: string; tipo_busca: 'nome' | 'cpf' | 'prontuario'; busca: string }, pagina: number, signal?: AbortSignal): Promise<PaginatedResponse<Agendamento> & { checkin_obrigatorio: boolean }> => {
    const { data } = await api.get('/api/v1/agendamentos/para-senha/', { params: { senha_id: senhaId, ...filtros, skip: (pagina - 1) * 5, limit: 5 }, signal });
    return data;
  },
  confirmarParaSenha: async (agendamentoId: number, senhaId: number, registrarChegada: boolean, signal?: AbortSignal): Promise<Agendamento> => {
    const { data } = await api.post(`/api/v1/agendamentos/${agendamentoId}/confirmar-para-senha/`, { senha_id: senhaId, registrar_chegada: registrarChegada }, { signal });
    return data;
  },
  listarParaAberturaFicha: async (data: string): Promise<PaginatedResponse<Agendamento> & { checkin_obrigatorio: boolean }> => {
    const response = await api.get('/api/v1/agendamentos/para-abertura-ficha/', { params: { skip: 0, limit: 100, data } });
    return response.data;
  },
  vincularPaciente: async (id: number, pacienteId: number): Promise<Agendamento> => {
    const { data } = await api.post<Agendamento>(`/api/v1/agendamentos/${id}/vincular-paciente/`, { paciente_id: pacienteId });
    return data;
  },
  cadastrarPaciente: async (id: number, dados: PacienteFormData): Promise<Agendamento> => {
    const { data } = await api.post<Agendamento>(`/api/v1/agendamentos/${id}/cadastrar-paciente/`, dados);
    if (!data.paciente) throw new Error('O paciente não foi vinculado ao agendamento.');
    return data;
  },
  listar: async (
    skip = 0, limit = 10,
    data?: string, status?: string, especialidade_id?: number, paciente_cpf?: string, profissional_id?: number, ordering?: string
  ): Promise<PaginatedResponse<Agendamento>> => {
    const response = await api.get('/api/v1/agendamentos/', {
      params: {
        skip, limit, data, status,
        especialidade_id: especialidade_id === 0 ? undefined : especialidade_id,
        paciente_cpf: paciente_cpf || undefined,
        profissional_id: profissional_id || undefined,
        ordering: ordering || undefined,
      }
    });
    return response.data;
  },

  obterPorId: async (id: number): Promise<Agendamento> => {
    const response = await api.get(`/api/v1/agendamentos/${id}`);
    return response.data;
  },

  criar: async (dados: AgendamentoFormData): Promise<Agendamento> => {
    const response = await api.post('/api/v1/agendamentos/', dados);
    return response.data;
  },

  atualizar: async (id: number, dados: Partial<AgendamentoFormData>): Promise<Agendamento> => {
    const response = await api.patch(`/api/v1/agendamentos/${id}`, dados);
    return response.data;
  },
  cancelar: async (id: number): Promise<Agendamento> => {
    // Note que não enviamos nenhum 'dados' como segundo parâmetro, apenas chamamos a rota
    const response = await api.patch(`/api/v1/agendamentos/${id}/cancelar`);
    return response.data;
  }
};
