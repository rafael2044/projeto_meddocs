import type { ModalidadeInalacao } from './inalador';

export interface ComponenteInalacao {
  produto_id: number;
  nome: string;
  dosagem: string;
  tipo_dosagem_id: number;
  tipo_dosagem: string;
  apresentacao?: string;
  concentracao?: string;
}

export interface TerapiaInalatoria {
  modalidade: ModalidadeInalacao;
  fluxo_l_min?: string;
  fio2?: string;
  spo2_min?: number;
  spo2_max?: number;
  duracao_minutos?: number;
  fonte?: 'AR_COMPRIMIDO' | 'OXIGENIO' | 'ELETRICO';
  frequencia_tipo: 'CONTINUA' | 'DE' | 'VEZES' | 'AS' | 'UNICA';
  frequencia_valor: string;
  frequencia_original?: string;
  condicao: 'ROTINA' | 'IMEDIATO' | 'ATENCAO' | 'SE_NECESSARIO' | 'ACM' | 'CONTINUA';
  indicacao: string;
  orientacao_original: string;
  somente_hoje: boolean;
  drogas_selecionadas_inalacao: ComponenteInalacao[];
  diluente: ComponenteInalacao | null;
}
