import { api } from '@/services/api';
import type { PaginatedResponse } from '@/types/core/paginacao';

export type StatusDispensacaoFiltro = 'EM_ABERTO' | 'PENDENTE' | 'VALIDADO' | 'ATENDIDO' | 'TODOS';

export interface PedidoGeradoResumo {
  id: number;
  codigo_pedido: string;
  status: string;
}

export interface PrescricaoParaDispensacao {
  id: number;
  internacao_id: number | null;
  atendimento_id?: number | null;
  origem?: 'INTERNACAO' | 'AMBULATORIAL';
  num_ficha: number | null;
  paciente: string;
  setor: string | null;
  leito: string | null;
  profissional: string;
  tipo: string;
  status: string;
  dispensacao_status: 'PENDENTE' | 'DISPENSADA' | 'NAO_APLICAVEL';
  dispensada_em: string | null;
  dispensada_por: string | null;
  observacao_dispensacao: string | null;
  vigencia_inicio: string | null;
  vigencia_fim: string | null;
  criado_em: string;
  total_itens_farmacia: number;
  pedido_gerado: PedidoGeradoResumo | null;
}

export interface PosologiaItemDispensacao {
  dosagem: string | null;
  tipo_dosagem: string | null;
  via: string | null;
  frequencia: string | null;
  se_necessario: boolean;
  observacoes: string | null;
}

export interface ItemParaDispensacao {
  chave: string;
  prescricao_item_id: number;
  terapia_respiratoria?: {
    finalidade: string;
    modalidade: 'OXIGENOTERAPIA' | 'NEBULIZACAO';
    dispositivo: string;
    componente: 'MEDICAMENTO' | 'DILUENTE';
  };
  categoria_item: 'MEDICACAO' | 'SOLUCAO' | 'DILUENTE' | 'RECONSTITUINTE' | 'COMPONENTE_SOLUCAO' | 'INALACAO';
  produto_id: number;
  produto_nome: string;
  unidade: string;
  estoque_padrao_id: number | null;
  quantidade_sugerida: number;
  dose_solicitada: number | null;
  tipo_dosagem_id: number | null;
  diluente_de_item_id: number | null;
  diluente_de_nome: string | null;
  is_antimicrobiano: boolean;
  is_psicotropico: boolean;
  tratamento_id: number | null;
  tratamento_dia: number | null;
  tratamento_duracao: number | null;
  tratamento_suspenso: boolean;
  tratamento_periodo_encerrado: boolean;
  posologia: PosologiaItemDispensacao;
}

export interface PrescricaoDetalheDispensacao extends Omit<PrescricaoParaDispensacao, 'total_itens_farmacia'> {
  orientacoes_gerais: string | null;
  estoque_origem_sugerido_id: number | null;
  itens: ItemParaDispensacao[];
}

export interface DispensarPrescricaoPayload {
  estoque_origem_id?: number | null;
  observacao_dispensacao?: string;
  itens: {
    produto_id: number;
    quantidade: number;
    tratamento_id?: number | null;
    diluente_de_item_id?: number | null;
    diluente_de_nome?: string | null;
    dose_solicitada?: number | null;
    tipo_dosagem_id?: number | null;
  }[];
}

export interface DispensarPrescricaoResponse {
  id: number;
  dispensacao_status: string;
  dispensada_em: string | null;
  dispensada_por: string | null;
  pedido_gerado: PedidoGeradoResumo | null;
}

export const dispensacaoPrescricaoService = {
  async listar(
    skip: number,
    limit: number,
    dispensacao_status: StatusDispensacaoFiltro = 'EM_ABERTO',
    paciente = '',
  ): Promise<PaginatedResponse<PrescricaoParaDispensacao>> {
    const { data } = await api.get<PaginatedResponse<PrescricaoParaDispensacao>>(
      '/api/v1/prescricoes/para-dispensacao/',
      {
        params: {
          skip,
          limit,
          dispensacao_status,
          paciente: paciente || undefined,
        },
      },
    );
    return data;
  },

  async obterDetalhe(prescricaoId: number): Promise<PrescricaoDetalheDispensacao> {
    const { data } = await api.get<PrescricaoDetalheDispensacao>(
      `/api/v1/prescricoes/${prescricaoId}/detalhe-dispensacao/`,
    );
    return data;
  },

  async dispensar(
    prescricaoId: number,
    payload: DispensarPrescricaoPayload,
  ): Promise<DispensarPrescricaoResponse> {
    const { data } = await api.post<DispensarPrescricaoResponse>(
      `/api/v1/prescricoes/${prescricaoId}/dispensar/`,
      payload,
    );
    return data;
  },
};
