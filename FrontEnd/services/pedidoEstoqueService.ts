import { api } from '@/services/api';
import { 
  PedidoEstoque, 
  PedidoEstoqueCreate, 
  PedidoEstoqueFinalizar, 
  StatusPedido,
} from '@/types/estoque/estoque';
import { PaginatedResponse } from '@/types/core/paginacao';

export const pedidoEstoqueService = {
  list: async (
    skip = 0, 
    limit = 10, 
    status?: StatusPedido, 
    setor_id?: number,
    internacao_id?: number,
    atendimento_id?: number,
    data_inicio?: string,
    data_fim?: string,
    num_ficha?: number,
    dispensacao = false
  ): Promise<PaginatedResponse<PedidoEstoque>> => {
    const response = await api.get('/api/v1/pedidos-estoque/', { 
      params: { skip, limit, status, setor_id, internacao_id, atendimento_id, data_inicio, data_fim, num_ficha, dispensacao } 
    });
    return response.data;
  },

  getById: async (id: number, dispensacao = false): Promise<PedidoEstoque> => {
    const response = await api.get(`/api/v1/pedidos-estoque/${id}`, { params: { dispensacao } });
    return response.data;
  },

  create: async (dados: PedidoEstoqueCreate): Promise<PedidoEstoque> => {
    const response = await api.post('/api/v1/pedidos-estoque/', dados);
    return response.data;
  },

  finalizar: async (id: number, dados?: PedidoEstoqueFinalizar, dispensacao = false): Promise<PedidoEstoque> => {
    const response = await api.post(`/api/v1/pedidos-estoque/${id}/finalizar`, dados, { params: { dispensacao } });
    return response.data;
  },

  cancelar: async (id: number, dispensacao = false): Promise<PedidoEstoque> => {
    const response = await api.post(`/api/v1/pedidos-estoque/${id}/cancelar`, undefined, { params: { dispensacao } });
    return response.data;
  }
};
