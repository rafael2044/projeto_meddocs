import type { PontuacoesMaddox } from '@/types/internacao/maddox';
import { api } from '@/services/api';
import type { PaginatedResponse } from '@/types/core/paginacao';

export interface PontuacoesGlasgow {
  abertura_ocular: number;
  resposta_verbal: number;
  resposta_motora: number;
  reatividade_pupilar: number;
}

export interface PontuacoesBraden {
  percepcao_sensorial: number;
  umidade: number;
  atividade: number;
  mobilidade: number;
  nutricao: number;
  friccao_cisalhamento: number;
}

export interface PontuacoesNews {
  frequencia_respiratoria: number;
  frequencia_cardiaca: number;
  pressao_sistolica: number;
  temperatura: number;
  nivel_consciencia: number;
}

export interface PontuacoesFugulin {
  estado_mental: number;
  oxigenacao: number;
  sinais_vitais: number;
  motilidade: number;
  deambulacao: number;
  alimentacao: number;
  cuidado_corporal: number;
  eliminacoes: number;
  terapeutica: number;
  integridade_cutanea: number;
  curativo: number;
  tempo_curativo: number;
}

type Pontuacoes = {
  maddox: PontuacoesMaddox;
  glasgow: PontuacoesGlasgow;
  braden: PontuacoesBraden;
  news: PontuacoesNews;
  fugulin: PontuacoesFugulin;
};
export type TipoEscala = keyof Pontuacoes;
export type ScoreEscala = number | 'NT';
export type PontuacoesEscala<T extends TipoEscala> = Pontuacoes[T];

export type RegistroEscala<T extends TipoEscala> = {
  [Campo in keyof Pontuacoes[T]]: Campo extends 'temperatura' ? string : Pontuacoes[T][Campo];
} & {
  id: number;
  internacao_id: number;
  usuario_id: number;
  usuario: { id: number; nome: string };
  data_hora_registro: string;
  score_total: ScoreEscala;
} & (T extends 'news' ? { pontos_parciais: Record<keyof PontuacoesNews, number> } : unknown) &
  (T extends 'fugulin' ? { classificacao: string } : unknown) &
  (T extends 'maddox' ? { descricao: string } : unknown);

const rota = (internacaoId: number, escala: TipoEscala) =>
  `/api/v1/internacoes/${internacaoId}/escalas-assistenciais/${escala}`;

export const escalaAssistencialService = {
  async listar<T extends TipoEscala>(internacaoId: number, escala: T, skip: number, limit: number, signal: AbortSignal) {
    const { data } = await api.get<PaginatedResponse<RegistroEscala<T>>>(rota(internacaoId, escala), {
      params: { skip, limit },
      signal,
    });
    return data;
  },
  async criar<T extends TipoEscala>(
    internacaoId: number,
    escala: T,
    pontos: Pontuacoes[T] & { data_hora_registro?: string },
  ) {
    const { data } = await api.post<RegistroEscala<T>>(rota(internacaoId, escala), pontos);
    return data;
  },
};
