import { api } from '@/services/api';
import { FaturamentoFicha, FaturamentoItem, FaturamentoPendente } from '@/types/financeiro/faturamento';
import { Procedimento } from '@/types/assistencial/procedimento';
import { PaginatedResponse } from '@/types/core/paginacao';

export type SituacaoFaturamento = 'PENDENTE' | 'FATURADA' | 'TODAS';

export const faturamentoService = {
  pendentes: async (busca?: string): Promise<{total:number; dados:FaturamentoPendente[]}> =>
    (await api.get('/api/v1/faturamento/atendimentos-pendentes', { params: { busca } })).data,
  fichas: async (pagina = 1, limite = 25, busca?: string, situacao: SituacaoFaturamento = 'PENDENTE'): Promise<PaginatedResponse<FaturamentoPendente>> =>
    (await api.get('/api/v1/faturamento/atendimentos', { params: { skip: (pagina - 1) * limite, limit: limite, busca: busca || undefined, situacao } })).data,
  ficha: async (id: number): Promise<FaturamentoFicha> =>
    (await api.get(`/api/v1/faturamento/atendimentos/${id}`)).data,
  iniciar: async (id: number): Promise<FaturamentoFicha> =>
    (await api.post(`/api/v1/faturamento/atendimentos/${id}/iniciar`)).data,
  finalizar: async (id: number, competencia: string, itens: FaturamentoItem[], observacoes?: string): Promise<FaturamentoFicha> =>
    (await api.post(`/api/v1/faturamento/atendimentos/${id}/finalizar`, {
      competencia: `${competencia}-01`, observacoes: observacoes || null,
      itens: itens.map(item => ({
        procedimento_id: item.procedimento_id || null,
        profissional_id: item.profissional_id || null,
        descricao: item.descricao,
        quantidade: Number(item.quantidade),
        valor_unitario: Number(item.valor_unitario),
        observacoes: item.observacoes || null,
      })),
    })).data,
  procedimentos: async (pagina = 1, limite = 25, busca?: string): Promise<PaginatedResponse<Procedimento>> =>
    (await api.get('/api/v1/faturamento/procedimentos', { params: { skip: (pagina - 1) * limite, limit: limite, busca: busca || undefined } })).data,
  atualizarValor: async (id: number, valor: number): Promise<Procedimento> =>
    (await api.patch(`/api/v1/faturamento/procedimentos/${id}/valor`, { valor })).data,
};
