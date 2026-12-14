import { api } from '@/services/api';
import { MovimentacaoEstoque, MovimentacaoEstoqueCreate, MovimentacaoEstoqueUpdate, TipoMovimentacao } from '@/types/estoque/estoque';
import { PaginatedResponse } from '@/types/core/paginacao';

export const movimentacaoService = {
  lists: async (skip = 0, limit = 10, setor_id?: number, produto_id?: number, estoque_origem_id?: number, tipo?: TipoMovimentacao, data_inicio?: string, data_fim?: string, codigo_pedido?: string, ordering?: string): Promise<PaginatedResponse<MovimentacaoEstoque>> => {
    const response = await api.get('/api/v1/movimentacoes-estoque/', { 
      params: { skip, limit, setor_id, produto_id, estoque_origem_id, tipo, data_inicio, data_fim, codigo_pedido, ordering: ordering || undefined } 
    });
    return response.data;
  },
  getById: async (id: number): Promise<MovimentacaoEstoque> => {
    const response = await api.get(`/api/v1/movimentacoes-estoque/${id}`);
    return response.data;
  },
  create: async (dados: MovimentacaoEstoqueCreate): Promise<MovimentacaoEstoque> => {
    const response = await api.post('/api/v1/movimentacoes-estoque/', dados);
    return response.data;
  },
  update: async (id: number, dados: MovimentacaoEstoqueUpdate): Promise<MovimentacaoEstoque> => {
    const response = await api.put(`/api/v1/movimentacoes-estoque/${id}`, dados);
    return response.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/movimentacoes-estoque/${id}`);
  },
  devolucao: async (dados: { itens: { movimentacao_origem_id: number; quantidade: number }[] }): Promise<MovimentacaoEstoque> => {
    const response = await api.post('/api/v1/movimentacoes-estoque/devolucao', dados);
    return response.data;
  },
  descartarLote: async (dados: { estoque_id: number; produto_id: number; lote_id: number }): Promise<void> => {
    await api.post('/api/v1/movimentacoes-estoque/descartar-lote', null, { params: dados });
  },
  getForReport: async (setor_id?: number, produto_id?: number, tipo?: TipoMovimentacao, data_inicio?: string, data_fim?: string): Promise<MovimentacaoEstoque[]> => {
    const response = await api.get('/api/v1/movimentacoes-estoque/relatorio/', { 
      params: { setor_id, produto_id, tipo, data_inicio, data_fim } 
    });
    return response.data;
  },
  getForDevolucao: async (setor_id?: number, produto_id?: number, codigo_pedido?: string): Promise<MovimentacaoEstoque[]> => {
    const response = await api.get('/api/v1/movimentacoes-estoque/devolucao/', { 
      params: { setor_id, produto_id, codigo_pedido } 
    });
    return response.data;
  }
};