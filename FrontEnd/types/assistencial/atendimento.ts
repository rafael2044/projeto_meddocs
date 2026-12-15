import { CID, Exame } from "@/types/assistencial/clinico";
import { FilaSenha } from "@/types/assistencial/filaSenha";
import type { EnderecoPaciente } from './paciente';

export enum StatusAtendimento {
  CANCELADA = 'CANCELADA',
  AGUARDANDO = 'AGUARDANDO',
  AGUARDANDO_TRIAGEM = 'AGUARDANDO_TRIAGEM',
  EM_TRIAGEM = 'EM_TRIAGEM',
  TRIAGEM_FINALIZADA = 'TRIAGEM_FINALIZADA',
  AGUARDANDO_ATENDIMENTO = 'AGUARDANDO_ATENDIMENTO',
  EM_ATENDIMENTO = 'EM_ATENDIMENTO',
  AGUARDANDO_REAVALIACAO = 'AGUARDANDO_REAVALIACAO',
  EM_REAVALIACAO = 'EM_REAVALIACAO',
  FATURAMENTO_PENDENTE = 'FATURAMENTO_PENDENTE',
  FATURAMENTO_FINALIZADO = 'FATURAMENTO_FINALIZADO',
  ATENDIMENTO_FINALIZADO = 'ATENDIMENTO_FINALIZADO',
}

export enum ModalidadeAtendimento {
  PARTICULAR = 'PARTICULAR',
  SUS = 'SUS',
  PACOTE = 'PACOTE',
}

export const PROCEDENCIAS_ATENDIMENTO = [
  { value: 'CORPO_BOMBEIRO', label: 'Corpo de Bombeiro' },
  { value: 'DEFESA_CIVIL', label: 'Defesa Civil' },
  { value: 'MEIOS_PROPRIOS', label: 'Meios próprios' },
  { value: 'POLICIA', label: 'Polícia' },
  { value: 'RESGATE', label: 'Resgate' },
  { value: 'RESIDENCIA', label: 'Residência' },
] as const;

export type ProcedenciaAtendimento = typeof PROCEDENCIAS_ATENDIMENTO[number]['value'];

import type { LaudoAih } from '@/types/internacao/laudoAih';

export type { LaudoAih };

export type TipoTriagem = 'AMBULATORIAL' | 'EMERGENCIA' | 'OBSTETRICA';

export interface DadosObstetricosTriagem {
  dum?: string | null;
  idade_gestacional_semanas?: number | null;
  idade_gestacional_dias?: number | null;
  gestacoes?: number | null;
  partos?: number | null;
  abortos?: number | null;
  bcf?: number | null;
  dinamica_uterina?: string | null;
  movimentos_fetais?: string | null;
  perda_liquido?: boolean;
  sangramento_vaginal?: boolean;
  cefaleia_escotomas?: boolean;
  edema_importante?: boolean;
  observacoes?: string | null;
}

export type ClassificacaoRisco =
  | 'EMERGENCIA'
  | 'MUITO_URGENTE'
  | 'URGENTE'
  | 'POUCO_URGENTE'
  | 'NAO_URGENTE'
  | 'FLUXO_BRANCO';

export type PrioridadeLegal =
  | 'NENHUMA'
  | 'IDOSO_80'
  | 'IDOSO_60'
  | 'AUTISMO'
  | 'PCD'
  | 'CRIANCA_COLO'
  | 'GESTANTE_LACTANTE';

export interface Atendimento {
  procedencia: ProcedenciaAtendimento | null;
  id: number;
  num_ficha: number;
  agendamento_id: number;
  profissional_id: number;
  paciente_id: number;
  especialidade_id: number;
  cid_id: number;
  pacote_paciente_id?: number;
  data_inicio?: string;
  data_termino?: string;
  anamnese?: string;
  conduta?: string;
  desfecho?: 'ALTA_MELHORADA' | 'REAVALIACAO' | 'INTERNACAO' | null;
  tipo_triagem?: TipoTriagem | null;
  queixa_principal?: string;
  fluxograma_triagem?: string | null;
  pressao_arterial?: string;
  pressao_sistolica?: number | null;
  pressao_diastolica?: number | null;
  pam?: number | null;
  frequencia_card?: number;
  frequencia_respiratoria?: number;
  saturacao_oxigenio?: number;
  temperatura?: number;
  peso?: number | null;
  altura?: number | null;
  glicemia?: number | null;
  escala_de_dor?: number;
  glasgow_ocular?: number | null;
  glasgow_verbal?: number | null;
  glasgow_motora?: number | null;
  glasgow_total?: number | null;
  classificacao_risco?: ClassificacaoRisco | null;
  prioridade_legal?: PrioridadeLegal | null;
  dados_obstetricos?: DadosObstetricosTriagem | null;
  data_inicio_triagem?: string;
  data_termino_triagem?: string;
  laudo_aih?: LaudoAih | null;
  profissional?: {
    nome: string;
    registro_conselho: string;
    cpf: string;
    conselho_id: number;
    conselho: {
      nome: string;
      sigla: string;
      criado_em: string;
    };
    criado_em: string;
  };

  agendamento?: {
    id: number;
    paciente_id: number;
    profissional_id: number;
    especialidade_id: number;
    data_hora: number;
    status: string;
    criado_em: string;
  };

  paciente?: EnderecoPaciente & {
    id: number;
    numero_prontuario?: string;
    nome: string;
    cpf: string
    data_nascimento: string;
    sexo: string;
    raca_cor: string;
    religiao: string;
    nome_mae: string;
    nome_pai: string;
    email?: string;
    telefone?: string;
    cartao_sus?: string;
    criado_em: string;
    possui_alergias?: boolean;
    alergias_ativas?: {
      id: number;
      categoria?: string;
      principio_ativo_id: number | null;
      principio_ativo_nome?: string | null;
      descricao: string;
      gravidade: string;
      reacao?: string | null;
    }[];
  };

  cid?: {
    id: number;
    codigo: string;
    descricao: string;
  };
  exames?: [{
    id: number;
    nome: string;
    observacoes?: string;
    exame_id?: number;
  }];
  produtos?: {
    registro_id?: number;
    id: number;
    nome: string;
    produto_id?: number;
    dosagem?: string;
    tipo_dosagem?: string;
    tipo_dosagem_id?: number | null;
    via?: string;
    frequencia?: string | null;
    se_necessario?: boolean;
    observacoes?: string;
    prescricao_id?: number | null;
    prescricao_status?: string | null;
    criado_em?: string;
  }[];
  procedimentos?: {
    id: number;
    nome: string;
    descricao?: string;
    procedimento_id?: number;
    observacoes?: string;
  }[];
  especialidade?: {
    nome: string;
    descricao?: string;
    conselho_id: number;
    criado_em: string;
  };

  modalidade?: ModalidadeAtendimento;
  valor?: number;
  senha_id?: number;
  senha?: FilaSenha;
  status: StatusAtendimento
  criado_em: string;
  atualizado_em?: string;
}

export interface AtendimentoCreate {
  procedencia: ProcedenciaAtendimento;
  agendamento_id?: number;
  paciente_id: number;
  profissional_id: number;
  especialidade_id: number;
  pacote_paciente_id?: number;
  modalidade: ModalidadeAtendimento;
  valor?: number;
  senha_id?: number;
}

export interface ProdutoPrescritoCreate {
  registro_id?: number | null;
  produto_id: number;
  dosagem: string;
  tipo_dosagem: string;
  tipo_dosagem_id?: number | null;
  via: string;
  frequencia?: string | null;
  se_necessario?: boolean;
  observacoes?: string;
  prescricao_id?: number | null;
}

export interface ExameSolicitadoCreate {
  exame_id: number;
  observacoes?: string;
}

export interface ProcedimentoRealizadoCreate {
  procedimento_id: number;
  observacoes?: string;
}

export interface AtendimentoUpdate {
  pacote_paciente_id?: number;
  cid_id?: number;
  data_inicio?: string;
  data_termino?: string;
  anamnese?: string;
  conduta?: string;
  tipo_triagem?: TipoTriagem | null;
  queixa_principal?: string;
  fluxograma_triagem?: string | null;
  pressao_arterial?: string;
  pressao_sistolica?: number | null;
  pressao_diastolica?: number | null;
  pam?: number | null;
  frequencia_card?: number;
  frequencia_respiratoria?: number;
  saturacao_oxigenio?: number;
  temperatura?: number;
  peso?: number | null;
  altura?: number | null;
  glicemia?: number | null;
  escala_de_dor?: number;
  glasgow_ocular?: number | null;
  glasgow_verbal?: number | null;
  glasgow_motora?: number | null;
  glasgow_total?: number | null;
  classificacao_risco?: ClassificacaoRisco | null;
  prioridade_legal?: PrioridadeLegal | null;
  dados_obstetricos?: DadosObstetricosTriagem | null;
  data_inicio_triagem?: string;
  data_termino_triagem?: string;
  procedimentos?: ProcedimentoRealizadoCreate[];
  exames?: ExameSolicitadoCreate[];
  produtos?: ProdutoPrescritoCreate[];
  valor?: number;
  status?: StatusAtendimento;
}
