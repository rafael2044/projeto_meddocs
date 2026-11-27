import { api } from '@/services/api';
import { Enfermaria, EnfermariaCreate, EnfermariaUpdate } from '@/types/internacao/enfermaria';
import { PaginatedResponse } from '@/types/core/paginacao';

async function listar(skip: number, limit: number, nome?: string, signal?: AbortSignal): Promise<PaginatedResponse<Enfermaria>> {
    const response = await api.get('/api/v1/enfermarias/', { params: { skip, limit, nome }, signal });
    return response.data;
}

export const enfermariaService = {
    listar: (skip = 0, limit = 10, nome?: string) => listar(skip, limit, nome),
    listarParaSelecao: (signal: AbortSignal) => listar(0, 5000, undefined, signal),
    criar: async (dados: EnfermariaCreate): Promise<Enfermaria> => {
        const response = await api.post('/api/v1/enfermarias/', dados);
        return response.data;
    },
    atualizar: async (id: number, dados: EnfermariaUpdate): Promise<Enfermaria> => {
        const response = await api.patch(`/api/v1/enfermarias/${id}`, dados);
        return response.data;
    },
    excluir: async (id: number): Promise<void> => {
        await api.delete(`/api/v1/enfermarias/${id}`);
    }
};
