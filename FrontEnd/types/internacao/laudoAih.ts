import type { Paciente } from '@/types/assistencial/paciente';

export type StatusLaudoAih = 'SOLICITADA' | 'INTERNADA' | 'CANCELADA';

export interface LaudoAih {
  id: number;
  paciente_id: number;
  atendimento_id?: number | null;
  internacao_id?: number | null;
  medico_solicitante_id: number;
  especialidade_id?: number | null;
  cid_principal_id?: number | null;
  cid_secundario_id?: number | null;
  cid_causas_associadas_id?: number | null;
  procedimento_id?: number | null;
  carater_id?: number | null;
  clinica_id?: number | null;
  setor_sugerido_id?: number | null;
  sinais_sintomas: string;
  condicoes_justificam: string;
  resultados_provas?: string | null;
  mesmo_estabelecimento_executante?: boolean;
  status: StatusLaudoAih;
  motivo_cancelamento?: string | null;
  paciente?: Paciente | null;
  medico_solicitante?: {
    id: number;
    nome: string;
    cpf?: string;
    registro_conselho?: string;
    conselho?: {
      nome: string;
      sigla: string;
    } | null;
  } | null;
  especialidade?: { id: number; nome: string } | null;
  cid_principal?: { id: number; codigo: string; descricao: string } | null;
  cid_secundario?: { id: number; codigo: string; descricao: string } | null;
  cid_causas_associadas?: { id: number; codigo: string; descricao: string } | null;
  procedimento?: { id: number; codigo?: string; nome: string } | null;
  carater?: { id: number; nome: string } | null;
  clinica?: { id: number; nome: string } | null;
  setor_sugerido?: { id: number; nome: string } | null;
  estabelecimento?: { nome?: string; cnes?: string } | null;
  criado_em?: string;
  atualizado_em?: string;
}

export interface LaudoAihCreate {
  paciente_id?: number | null;
  atendimento_id?: number | null;
  internacao_id?: number | null;
  medico_solicitante_id?: number | null;
  especialidade_id?: number | null;
  cid_principal_id?: number | null;
  cid_secundario_id?: number | null;
  cid_causas_associadas_id?: number | null;
  procedimento_id?: number | null;
  carater_id?: number | null;
  clinica_id?: number | null;
  setor_sugerido_id?: number | null;
  sinais_sintomas: string;
  condicoes_justificam: string;
  resultados_provas?: string | null;
  mesmo_estabelecimento_executante?: boolean;
}

export interface LaudoAihPaginatedResponse {
  total: number;
  dados: LaudoAih[];
}
