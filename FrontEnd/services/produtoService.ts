import { api } from '@/services/api';
import { Produto, ProdutoCreate, ProdutoUpdate, StatusCadastro } from '@/types/estoque/estoque';
import { PaginatedResponse } from '@/types/core/paginacao';

export const produtoService = {
  listarParaPedido: async (skip: number, limit: number, medicamento: boolean, estoqueId?: number): Promise<PaginatedResponse<Produto>> => {
    const response = await api.get('/api/v1/produtos/', {
      params: { skip, limit, medicamento, ativo: true, saldo_estoque_id: estoqueId, apenas_com_saldo: estoqueId === undefined },
    });
    return response.data;
  },
  listarSemMedicamentoFarmacia: async (): Promise<PaginatedResponse<Produto>> => {
    const response = await api.get('/api/v1/produtos/', {
      params: { skip: 0, limit: 5000, medicamento: false, gerenciado_por: 'FARMACIA', ativo: true },
    });
    return response.data;
  },
  lists: async (skip = 0, limit = 10, nome?: string, categoria_id?: number, estoque_id?: number, apenas_com_saldo?: boolean, ativo?: boolean, status_cadastro?: StatusCadastro, grupo_farmacologico_id?: number, para_pedido_material?: boolean, saldo_estoque_id?: number, ordering?: string): Promise<PaginatedResponse<Produto>> => {
    const response = await api.get('/api/v1/produtos/', { params: { skip, limit, nome, categoria_id, estoque_id, apenas_com_saldo, ativo, status_cadastro, grupo_farmacologico_id, para_pedido_material, saldo_estoque_id, ordering: ordering || undefined } });
    return response.data;
  },
  getById: async (id: number): Promise<Produto> => {
    const response = await api.get(`/api/v1/produtos/${id}`);
    return response.data;
  },
  create: async (dados: ProdutoCreate): Promise<Produto> => {
    const response = await api.post('/api/v1/produtos/', dados);
    return response.data;
  },
  update: async (id: number, dados: Partial<ProdutoUpdate>): Promise<Produto> => {
    const response = await api.patch(`/api/v1/produtos/${id}`, dados);
    return response.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/produtos/${id}`);
  }
};
