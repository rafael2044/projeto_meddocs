import { Paciente } from "@/types/assistencial/paciente";
import { Especialidade, Profissional } from "@/types/accounts/profissional";
import { TipoExame, ExameResumo } from "@/types/assistencial/fichaExame";

export enum StatusAgendamento {
  AGENDADO = 'AGENDADO',
  EM_ANDAMENTO = 'EM_ANDAMENTO',
  CANCELADO = 'CANCELADO',
  FALTOU = 'FALTOU',
  REALIZADO = 'REALIZADO',
}

export enum TipoAgendamento {
  CONSULTA = 'CONSULTA',
  EXAME = 'EXAME',
}

export interface Agendamento {
  id: number;
  paciente_id: number | null;
  nome_paciente: string;
  telefone_paciente: string;
  cpf_paciente: string;
  profissional_id: number;
  especialidade_id: number;
  data_hora: number;
  status: StatusAgendamento;
  tipo: TipoAgendamento;
  tipo_exame_id?: number;
  exame_id?: number;
  paciente: Paciente | null;
  profissional: Profissional;
  especialidade: Especialidade;
  tipo_exame?: TipoExame;
  exame?: ExameResumo;
  criado_em: string;
}

export interface AgendamentoFormData {
  paciente_id?: number | null;
  nome_paciente?: string;
  telefone_paciente?: string;
  cpf_paciente?: string;
  profissional_id: number;
  especialidade_id: number;
  data_hora: string;
  status: StatusAgendamento;
  tipo: TipoAgendamento;
  tipo_exame_id?: number;
  exame_id?: number;
}

export interface AgendamentoUpdate {
  status: StatusAgendamento;
  observacoes?: string;
}
