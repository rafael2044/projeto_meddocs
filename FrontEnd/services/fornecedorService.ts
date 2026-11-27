import { api } from '@/services/api';
import { Fornecedor, FornecedorCreate, FornecedorUpdate } from '@/types/estoque/fornecedor';
import { PaginatedResponse } from '@/types/core/paginacao';

export const fornecedorService = {
  lists: async (skip = 0, limit = 10, razao_social?: string, cnpj?: string, ativo?: boolean): Promise<PaginatedResponse<Fornecedor>> => {
    const response = await api.get('/api/v1/fornecedores/', { params: { skip, limit, razao_social, cnpj, ativo } });
    return response.data;
  },

  findById: async (id: number): Promise<Fornecedor> => {
    const response = await api.get(`/api/v1/fornecedores/${id}`);
    return response.data;
  },
  create: async (dados: FornecedorCreate): Promise<Fornecedor> => {
    const response = await api.post('/api/v1/fornecedores/', dados);
    return response.data;
  },
  update: async (id: number, dados: FornecedorUpdate): Promise<Fornecedor> => {
    const response = await api.patch(`/api/v1/fornecedores/${id}`, dados);
    return response.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/fornecedores/${id}`);
  }
};