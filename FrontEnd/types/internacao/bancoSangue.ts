import { Hemocomponente } from './hemocomponente';
import { Internacao } from './internacao';

export type TipoSanguineo = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type StatusBolsa = 'DISPONIVEL' | 'UTILIZADA' | 'DESCARTADA' | 'RESERVADA';

export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'DESCARTE' | 'RESERVA';

export type StatusPedido = 'PENDENTE' | 'PARCIALMENTE_ATENDIDO' | 'ATENDIDO' | 'CANCELADO';

export interface MovimentacaoBolsa {
  id: number;
  bolsa_id: number;
  tipo_movimentacao: TipoMovimentacao;
  usuario_id: number;
  data_movimentacao: string;
  observacao?: string;
  usuario?: { nome: string };
}

export interface BolsaSangue {
  id: number;
  codigo_externo: string;
  tipo_sanguineo: TipoSanguineo;
  hemocomponente_id: number;
  hemocomponente?: Hemocomponente;
  volume_ml: number;
  status: StatusBolsa;
  data_coleta: string;
  data_validade: string;
  criado_em: string;
  atualizado_em: string | null;
  movimentacoes: MovimentacaoBolsa[];
}

export interface CreateBolsaDTO {
  codigo_externo: string;
  tipo_sanguineo: TipoSanguineo;
  hemocomponente_id: number;
  volume_ml: number;
  data_coleta: string;
  data_validade: string;
}

export interface MovimentarBolsaDTO {
  tipo_movimentacao: Exclude<TipoMovimentacao, 'ENTRADA'>;
  observacao: string;
}

export interface PedidoSangueItem {
  id: number;
  pedido_id: number;
  hemocomponente_id: number;
  hemocomponente?: Hemocomponente;
  quantidade_solicitada: number;
  quantidade_atendida: number;
}

export interface PedidoSangue {
  id: number;
  codigo_pedido: string;
  status: StatusPedido;
  internacao_id: number;
  internacao?: Internacao;
  tipo_sanguineo_paciente: TipoSanguineo;
  observacao?: string;
  prescricao_id: number | null;
  usuario_id: number;
  data_pedido: string;
  itens: PedidoSangueItem[];
  usuario?: { nome: string };
}

export interface CreatePedidoItemDTO {
  hemocomponente_id: number;
  quantidade_solicitada: number;
}

export interface CreatePedidoDTO {
  internacao_id: number;
  tipo_sanguineo_paciente: TipoSanguineo;
  observacao?: string;
  prescricao_id: number | null;
  itens: CreatePedidoItemDTO[];
}

export interface AtenderPedidoItemDTO {
  item_id: number;
  bolsa_ids: number[];
}

export interface AtenderPedidoDTO {
  pedido_id: number;
  observacao?: string;
  itens: AtenderPedidoItemDTO[];
}
