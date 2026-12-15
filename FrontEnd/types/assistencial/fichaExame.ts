import { FilaSenha } from "@/types/assistencial/filaSenha";
import type { EnderecoPaciente } from './paciente';

export interface TipoExame {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
  criado_em: string;
  atualizado_em?: string;
}

export interface TipoExameFormData {
  nome: string;
  descricao?: string;
  ativo?: boolean;
}

export interface ExameResumo {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
  criado_em: string;
  atualizado_em?: string;
}

export interface LaudoExame {
  id: number;
  ficha_exame_id: number;
  profissional_id: number;
  conteudo?: string;
  profissional?: {
    id: number;
    nome: string;
    registro_conselho: string;
  };
  criado_em: string;
  atualizado_em?: string;
}

export interface LaudoExameFormData {
  profissional_id: number;
  conteudo?: string;
}

export type StatusFichaExame =
  | 'ABERTA'
  | 'EM_ANDAMENTO'
  | 'LAUDO_EMITIDO'
  | 'FINALIZADA'
  | 'CANCELADA';

export enum ModalidadeExame {
  PARTICULAR = 'PARTICULAR',
  SUS = 'SUS',
}

export interface FichaExame {
  id: number;
  num_ficha: number;
  agendamento_id?: number;
  paciente_id: number;
  profissional_id: number;
  especialidade_id?: number;
  tipo_exame_id: number;
  exame_id: number;
  status: StatusFichaExame;
  modalidade?: ModalidadeExame;
  valor?: number;
  observacoes?: string;
  indicacao_clinica?: string;
  data_abertura: string;
  data_inicio_exame?: string;
  data_finalizacao?: string;
  criado_em: string;
  atualizado_em?: string;
  paciente?: EnderecoPaciente & {
    id: number;
    nome: string;
    cpf: string;
    data_nascimento: string;
    sexo: string;
    numero_prontuario: string;
    nome_mae?: string;
    nome_pai?: string;
    raca_cor?: string;
    religiao?: string;
    telefone?: string;
    cartao_sus?: string;
  };
  profissional?: {
    id: number;
    nome: string;
    registro_conselho: string;
  };
  especialidade?: {
    id: number;
    nome: string;
  };
  agendamento?: {
    id: number;
    data_hora: string;
    status: string;
  };
  tipo_exame?: TipoExame;
  exame?: ExameResumo;
  laudos?: LaudoExame[];
  senha_id?: number;
  senha?: FilaSenha;
}

export interface FichaExameFormData {
  agendamento_id?: number;
  paciente_id: number;
  profissional_id: number;
  especialidade_id?: number;
  tipo_exame_id: number;
  exame_id: number;
  observacoes?: string;
  indicacao_clinica?: string;
  modalidade?: ModalidadeExame;
  valor?: number;
  senha_id?: number;
}

export interface ModeloLaudo {
  id: number;
  nome: string;
  descricao?: string;
  tipo_exame_id?: number;
  ativo: boolean;
  conteudo?: string;
  criado_em: string;
  atualizado_em?: string;
}

export interface ModeloLaudoFormData {
  nome: string;
  descricao?: string;
  tipo_exame_id?: number;
  conteudo?: string;
}
