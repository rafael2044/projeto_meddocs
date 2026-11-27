import { api } from '@/services/api';
import {
    InterConsulta,
    InterConsultaCreate,
    InterConsultaListResponse,
    InterConsultaParecer,
    InterConsultaUpdateStatus,
    StatusInterConsulta,
} from '@/types/internacao/interConsulta';

export const interConsultaService = {
    solicitar: async (internacaoId: number, dados: InterConsultaCreate): Promise<InterConsulta> => {
        const { data } = await api.post(`/api/v1/inter-consultas/internacao/${internacaoId}`, dados);
        return data;
    },

    especialidadesAtivas: async (signal: AbortSignal): Promise<{ id: number; nome: string }[]> => {
        const { data } = await api.get('/api/v1/inter-consultas/especialidades', { signal });
        return data;
    },
    listarPorInternacao: async (
        internacaoId: number,
        skip = 0,
        limit = 20,
        status?: StatusInterConsulta,
        especialidadeId?: number,
        signal?: AbortSignal
    ): Promise<InterConsultaListResponse> => {
        const response = await api.get(`/api/v1/inter-consultas/internacao/${internacaoId}`, {
            params: { skip, limit, status, especialidade_id: especialidadeId }, signal,
        });
        return response.data;
    },

    listarPorEspecialidade: async (
        especialidadeId: number,
        skip = 0,
        limit = 20,
        status?: StatusInterConsulta
    ): Promise<InterConsultaListResponse> => {
        const response = await api.get(`/api/v1/inter-consultas/especialidade/${especialidadeId}`, {
            params: { skip, limit, status },
        });
        return response.data;
    },

    buscarPorId: async (id: number): Promise<InterConsulta> => {
        const response = await api.get(`/api/v1/inter-consultas/${id}`);
        return response.data;
    },

    registrarParecer: async (id: number, data: InterConsultaParecer): Promise<InterConsulta> => {
        const response = await api.put(`/api/v1/inter-consultas/${id}/parecer`, data);
        return response.data;
    },

    atualizarStatus: async (id: number, data: InterConsultaUpdateStatus): Promise<InterConsulta> => {
        const response = await api.patch(`/api/v1/inter-consultas/${id}/status`, data);
        return response.data;
    },
};
