import { PacientePacote, PacientePacoteCreate } from '@/types/assistencial/pacientePacote';
import { api } from '@/services/api';
import { PaginatedResponse } from '@/types/core/paginacao';

export const pacotePacienteService = {
    create: async (dados: PacientePacoteCreate): Promise<PacientePacote> => {
        const response = await api.post('/api/v1/pacotes-pacientes/', dados);
        return response.data;
    },

    lists: async (skip: number, limit: number, cpf?: string): Promise<PaginatedResponse<PacientePacote>> => {
        const response = await api.get(`/api/v1/pacotes-pacientes/`, { params: { skip, limit, cpf: cpf } });
        return response.data;
    },

    disabledPacoteVinculado: async (pacotePacienteId: number): Promise<PacientePacote> => {
        const response = await api.patch(`/api/v1/pacotes-pacientes/desativar/${pacotePacienteId}`);
        return response.data;
    },

    update: async (id: number, dados: Partial<PacientePacoteCreate>): Promise<PacientePacote> => {
        const response = await api.patch(`/api/v1/pacotes-pacientes/${id}`, dados);
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/api/v1/pacotes-pacientes/${id}`);
    }
};