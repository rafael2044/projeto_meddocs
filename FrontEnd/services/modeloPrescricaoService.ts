import { api } from '@/services/api';
import { ModeloPrescricao, ModeloPrescricaoCreate, ModeloPrescricaoUpdate, ModeloPrescricaoListItem } from '@/types/internacao/modeloPrescricao';
import { PaginatedResponse } from '@/types/core/paginacao';

export const modeloPrescricaoService = {
    listar: async (
        skip = 0,
        limit = 100,
        nome?: string,
        apenasGlobal = false,
        ordering?: string
    ): Promise<PaginatedResponse<ModeloPrescricaoListItem>> => {
        const params: any = { skip, limit, apenas_global: apenasGlobal, ordering: ordering || undefined };
        if (nome) params.nome = nome;
        const response = await api.get('/api/v1/modelos-prescricao/', { params });
        return response.data;
    },

    buscarPorId: async (id: number): Promise<ModeloPrescricao> => {
        const response = await api.get(`/api/v1/modelos-prescricao/${id}`);
        return response.data;
    },

    criar: async (dados: ModeloPrescricaoCreate): Promise<ModeloPrescricao> => {
        const response = await api.post('/api/v1/modelos-prescricao/', dados);
        return response.data;
    },

    criarGlobal: async (dados: ModeloPrescricaoCreate): Promise<ModeloPrescricao> => {
        const response = await api.post('/api/v1/modelos-prescricao/global', dados);
        return response.data;
    },

    atualizar: async (id: number, dados: ModeloPrescricaoUpdate): Promise<ModeloPrescricao> => {
        const response = await api.put(`/api/v1/modelos-prescricao/pessoal/${id}`, dados);
        return response.data;
    },

    atualizarGlobal: async (id: number, dados: ModeloPrescricaoUpdate): Promise<ModeloPrescricao> => {
        const response = await api.put(`/api/v1/modelos-prescricao/global/${id}`, dados);
        return response.data;
    },

    excluir: async (id: number): Promise<void> => {
        await api.delete(`/api/v1/modelos-prescricao/pessoal/${id}`);
    },

    excluirGlobal: async (id: number): Promise<void> => {
        await api.delete(`/api/v1/modelos-prescricao/global/${id}`);
    },
};
