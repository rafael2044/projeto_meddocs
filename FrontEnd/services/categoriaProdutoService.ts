import { api } from '@/services/api';
import { CategoriaProduto, CategoriaProdutoCreate, CategoriaProdutoUpdate } from '@/types/estoque/categoriaProduto';

export const categoriaProdutoService = {
  listar: async (categoria_pai_id?: number, nome?: string, ativo?: boolean): Promise<CategoriaProduto[]> => {
    const response = await api.get('/api/v1/categorias-produto/', {
      params: { categoria_pai_id, nome, ativo }
    });
    return response.data;
  },

  getById: async (id: number): Promise<CategoriaProduto> => {
    const response = await api.get(`/api/v1/categorias-produto/${id}`);
    return response.data;
  },

  criar: async (dados: CategoriaProdutoCreate): Promise<CategoriaProduto> => {
    const response = await api.post('/api/v1/categorias-produto/', dados);
    return response.data;
  },

  update: async (id: number, dados: CategoriaProdutoUpdate): Promise<CategoriaProduto> => {
    const response = await api.patch(`/api/v1/categorias-produto/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/categorias-produto/${id}`);
  }
};
