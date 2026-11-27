import { api } from '@/services/api';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type { ClassificacaoBalanco, ItemBalancoHidrico, TipoRegistroBalanco } from '@/types/internacao/balancoHidrico';

export interface RegistroBalancoCreate {
  tipo_registro: TipoRegistroBalanco;
  data_registro: string;
  hora_registro: string;
  item_id: number;
  via_id: number;
  volume_ml: string | null;
  peso_g: string | null;
  ocorrencias: number | null;
  observacoes: string | null;
}

export interface RegistroBalanco extends RegistroBalancoCreate {
  id: number;
  internacao_id: number;
  profissional_id: number;
  profissional: { id: number; nome: string };
  item: Pick<ItemBalancoHidrico, 'id' | 'descricao'>;
  via: { id: number; nome: string };
}

export interface BalancoHidricoResponse extends PaginatedResponse<RegistroBalanco> {
  resumo: {
    total_ganhos: string;
    total_perdas: string;
    saldo_hidrico: string;
  };
}

const rota = (internacaoId: number) => `/api/v1/internacoes/${internacaoId}/balanco-hidrico/`;
const rotaItens = '/api/v1/itens-balanco/';

type ItemBalancoDados = Omit<ItemBalancoHidrico, 'id'>;

export const balancoHidricoService = {
  async listarItens({ classificacao, ativo, signal }: {
    classificacao?: ClassificacaoBalanco;
    ativo?: boolean;
    signal?: AbortSignal;
  } = {}) {
    const { data } = await api.get<ItemBalancoHidrico[]>(rotaItens, {
      params: { classificacao, ativo },
      signal,
    });
    return data;
  },
  async criarItem(dados: ItemBalancoDados) {
    const { data } = await api.post<ItemBalancoHidrico>(rotaItens, dados);
    return data;
  },
  async atualizarItem(id: number, dados: ItemBalancoDados) {
    const { data } = await api.put<ItemBalancoHidrico>(`${rotaItens}${id}`, dados);
    return data;
  },
  async listar(internacaoId: number, skip: number, limit: number, signal: AbortSignal) {
    const { data } = await api.get<BalancoHidricoResponse>(rota(internacaoId), {
      params: { skip, limit },
      signal,
    });
    return data;
  },
  async criarLote(internacaoId: number, registros: RegistroBalancoCreate[]) {
    await api.post(rota(internacaoId), registros);
  },
};
