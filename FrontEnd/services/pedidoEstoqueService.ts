import { api } from '@/services/api';
import { 
  PedidoEstoque, 
  PedidoEstoqueCreate, 
  PedidoEstoqueFinalizar, 
  PedidoEstoqueValidarFarmacia,
  StatusPedido,
  TipoPedidoEstoque,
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
    dispensacao = false,
    entre_estoques?: boolean,
    tipo_pedido?: TipoPedidoEstoque,
    estoque_origem_id?: number,
    estoque_destino_id?: number,
    ordering?: string
  ): Promise<PaginatedResponse<PedidoEstoque>> => {
    const response = await api.get('/api/v1/pedidos-estoque/', { 
      params: {
        skip,
        limit,
        status,
        setor_id,
        internacao_id,
        atendimento_id,
        data_inicio,
        data_fim,
        num_ficha,
        dispensacao,
        entre_estoques,
        tipo_pedido,
        estoque_origem_id,
        estoque_destino_id,
        ordering,
      } 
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

  validarFarmacia: async (id: number, dados: PedidoEstoqueValidarFarmacia): Promise<PedidoEstoque> => {
    const response = await api.post(`/api/v1/pedidos-estoque/${id}/validar-farmacia`, dados, {
      params: { dispensacao: true },
    });
    return response.data;
  },

  finalizar: async (id: number, dados?: PedidoEstoqueFinalizar, dispensacao = false): Promise<PedidoEstoque> => {
    const response = await api.post(`/api/v1/pedidos-estoque/${id}/finalizar`, dados, { params: { dispensacao } });
    return response.data;
  },

  cancelar: async (id: number, dispensacao = false): Promise<PedidoEstoque> => {
    const response = await api.post(`/api/v1/pedidos-estoque/${id}/cancelar`, undefined, { params: { dispensacao } });
    return response.data;
  },

  listarItensDevolucao: async (
    id: number,
    dispensacao = true
  ): Promise<ItensDevolucaoPedidoResponse> => {
    const response = await api.get(`/api/v1/pedidos-estoque/${id}/itens-devolucao`, {
      params: { dispensacao },
    });
    return response.data;
  },

  devolver: async (
    id: number,
    dados: {
      itens: { movimentacao_origem_id: number; quantidade: number }[];
      observacao?: string;
    },
    dispensacao = true
  ) => {
    const response = await api.post(`/api/v1/pedidos-estoque/${id}/devolver`, dados, {
      params: { dispensacao },
    });
    return response.data;
  },
};

export interface ItemDevolucaoDispensacao {
  movimentacao_origem_id: number;
  data_dispensacao?: string | null;
  produto_id: number;
  produto_nome: string;
  unidade_sigla: string;
  lote_id?: number | null;
  numero_lote?: string | null;
  data_validade?: string | null;
  estoque_id?: number | null;
  estoque_nome?: string | null;
  estoque_solicitante_id?: number | null;
  estoque_solicitante_nome?: string | null;
  quantidade_dispensada: number;
  quantidade_devolvida: number;
  quantidade_disponivel: number;
}

export interface HistoricoDevolucaoDispensacao {
  id: number;
  codigo_pedido: string;
  data_movimentacao?: string | null;
  usuario_nome?: string | null;
  observacao?: string | null;
  itens: { produto_nome: string; quantidade: number }[];
}

export interface ItensDevolucaoPedidoResponse {
  pedido_id: number;
  codigo_pedido: string;
  tipo_pedido?: TipoPedidoEstoque;
  prescricao_id?: number | null;
  itens: ItemDevolucaoDispensacao[];
  devolucoes: HistoricoDevolucaoDispensacao[];
}
