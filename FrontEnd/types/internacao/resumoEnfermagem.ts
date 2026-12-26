import type { SinalVital } from '@/services/sinalVitalService';
import type { RegistroBalanco } from '@/services/balancoHidricoService';
import type { ScoreEscala, TipoEscala } from '@/services/escalaAssistencialService';
import type { Evolucao } from './evolucao';

export type HistoricoEnfermagem = 'sinais_vitais' | 'balanco_hidrico' | 'evolucao_enfermagem' | TipoEscala;
export interface ResumoRegistroEscala {
  id: number;
  data_hora_registro: string;
  usuario: { id: number; nome: string };
  score_total: ScoreEscala;
  classificacao?: string;
  descricao?: string;
  pontos_parciais?: Record<string, number>;
}
export interface ResumoEnfermagem {
  internacao_id: number;
  consultado_em: string;
  acessos: { sinais_vitais: boolean; balanco_hidrico: boolean; evolucao_enfermagem: boolean; escalas: TipoEscala[] };
  sinais_vitais?: SinalVital | null;
  evolucao_enfermagem?: (Evolucao & { subjetivo?: string | null; objetivo?: string | null; avaliacao?: string | null; plano?: string | null }) | null;
  escalas: Partial<Record<TipoEscala, ResumoRegistroEscala | null>>;
  balanco_hidrico?: {
    inicio: string; fim: string; quantidade_registros: number;
    registros_com_volume: number; registros_com_peso: number; registros_sem_medida: number;
    ganhos_ml: string; perdas_ml: string; saldo_ml: string;
    ganhos_g: string; perdas_g: string; saldo_g: string;
    ultimo_registro: RegistroBalanco | null;
  };
}
