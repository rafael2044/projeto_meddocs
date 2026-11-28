import { api } from '@/services/api';

export const saldoEstoqueService = {
  listarLotesDisponiveis: async (estoqueId: number, produtoId: number) => {
    const response = await api.get(`/api/v1/saldos-estoque/almoxarifados/${estoqueId}/produtos/${produtoId}/lotes`);
    return response.data;
  },

  listarLotesPorProduto: async (produtoId: number) => {
    const response = await api.get(`/api/v1/saldos-estoque/produtos/${produtoId}/lotes`);
    return response.data;
  },

  listar_saldos: async (skip: number, limit: number, estoqueId?: number, produtoId?: number, loteId?: string, apenas_positivos?: boolean) => {
    const response = await api.get(`/api/v1/saldos-estoque`, { params: { skip, limit, estoque_id: estoqueId, produto_id: produtoId, lote_id: loteId, apenas_positivos } });
    return response.data;
  }
};
