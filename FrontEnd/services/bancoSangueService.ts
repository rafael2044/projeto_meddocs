import { api } from '@/services/api';
import { 
  BolsaSangue, 
  CreateBolsaDTO, 
  MovimentarBolsaDTO, 
  PedidoSangue, 
  CreatePedidoDTO,
  StatusBolsa,
  TipoSanguineo,
  StatusPedido,
  AtenderPedidoDTO
} from '@/types/internacao/bancoSangue';
import { PaginatedResponse } from '@/types/core/paginacao';

export const bancoSangueService = {
  // Bolsas
  listarBolsas: async (skip = 0, limit = 10, status?: StatusBolsa, tipo_sanguineo?: TipoSanguineo): Promise<PaginatedResponse<BolsaSangue>> => {
    const response = await api.get('/api/v1/banco-sangue/bolsas/', { 
      params: { skip, limit, status, tipo_sanguineo } 
    });
    return response.data;
  },

  criarBolsa: async (data: CreateBolsaDTO): Promise<BolsaSangue> => {
    const response = await api.post('/api/v1/banco-sangue/bolsas/', data);
    return response.data;
  },

  movimentarBolsa: async (bolsaId: number, data: MovimentarBolsaDTO): Promise<BolsaSangue> => {
    const response = await api.post(`/api/v1/banco-sangue/bolsas/${bolsaId}/movimentar/`, data);
    return response.data;
  },

  // Pedidos
  listarPedidos: async (skip = 0, limit = 10, status?: StatusPedido): Promise<PaginatedResponse<PedidoSangue>> => {
    const response = await api.get('/api/v1/banco-sangue/pedidos/', {
      params: { skip, limit, status }
    });
    return response.data;
  },

  criarPedido: async (data: CreatePedidoDTO): Promise<PedidoSangue> => {
    const response = await api.post('/api/v1/banco-sangue/pedidos/', data);
    return response.data;
  },

  atenderPedido: async (data: AtenderPedidoDTO): Promise<PedidoSangue> => {
    const response = await api.post('/api/v1/banco-sangue/pedidos/atender/', data);
    return response.data;
  },

  atualizarStatusPedido: async (pedidoId: number, status: StatusPedido): Promise<PedidoSangue> => {
    const response = await api.patch(`/api/v1/banco-sangue/pedidos/${pedidoId}/status/`, null, {
      params: { status_in: status }
    });
    return response.data;
  }
};
