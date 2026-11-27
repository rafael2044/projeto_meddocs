import { api } from '@/services/api';
import type { PaginatedResponse } from '@/types/core/paginacao';

export interface SinalVitalCreate {
  data_registro: string;
  hora_registro: string;
  temperatura: string;
  frequencia_cardiaca: number;
  pas: number;
  pad: number;
  frequencia_respiratoria: number;
  saturacao_o2: number;
  glicemia: number;
  escala_dor: number;
  observacoes: string | null;
}

export interface SinalVital extends SinalVitalCreate {
  id: number;
  internacao_id: number;
  profissional_id: number;
  profissional: { id: number; nome: string };
  pam: string;
}

const rota = (internacaoId: number) => `/api/v1/internacoes/${internacaoId}/sinais-vitais/`;

export const sinalVitalService = {
  async listar(internacaoId: number, skip: number, limit: number, signal: AbortSignal) {
    const { data } = await api.get<PaginatedResponse<SinalVital>>(rota(internacaoId), { params: { skip, limit }, signal });
    return data;
  },
  async criar(internacaoId: number, dados: SinalVitalCreate) {
    const { data } = await api.post<SinalVital>(rota(internacaoId), dados);
    return data;
  },
};
