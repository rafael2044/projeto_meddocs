import { api } from "@/services/api";
import {
  Atendimento,
  AtendimentoCreate,
  AtendimentoUpdate,
  LaudoAih,
  StatusAtendimento,
} from "@/types/assistencial/atendimento";

export const atendimentoService = {
  listar: async (
    skip: number,
    limit: number,
    criado_em?: string,
    paciente_id?: number,
    paciente_cpf?: string,
    profissional_id?: number,
    status?: string,
    num_ficha?: number,
  ): Promise<{
    dados: Atendimento[];
    total: number;
    total_paginas: number;
  }> => {
    const response = await api.get("/api/v1/atendimentos/", {
      params: {
        skip,
        limit,
        criado_em,
        paciente_id,
        paciente_cpf,
        profissional_id,
        status,
        num_ficha,
      },
    });
    return response.data;
  },

  get_by_id: async (id: number): Promise<Atendimento> => {
    const response = await api.get(`/api/v1/atendimentos/${id}`);
    return response.data;
  },

  create: async (dados: AtendimentoCreate): Promise<Atendimento> => {
    const response = await api.post("/api/v1/atendimentos/", dados);
    return response.data;
  },

  update: async (
    id: number,
    dados: AtendimentoUpdate,
  ): Promise<Atendimento> => {
    const response = await api.patch(`/api/v1/atendimentos/${id}`, dados);
    return response.data;
  },

  update_status: async (
    id: number,
    dados: AtendimentoUpdate,
  ): Promise<Atendimento> => {
    const response = await api.patch(
      `/api/v1/atendimentos/${id}/status`,
      dados,
    );
    return response.data;
  },
  // Busca o atendimento ativo baseado no agendamento para podermos vincular o prontuário
  buscarPorAgendamento: async (agendamentoId: number): Promise<Atendimento> => {
    const response = await api.get(
      `/api/v1/atendimentos/agendamento/${agendamentoId}`,
    );
    return response.data;
  },

  salvarDadosLaudoAih: async (id: number, dadosLaudo: LaudoAih) => {
    const payload = {
      dados_laudo_aih: dadosLaudo,
    };
    const response = await api.patch(`/api/v1/atendimentos/${id}`, payload);
    return response.data;
  },
};
