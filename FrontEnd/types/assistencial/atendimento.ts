import { CID, Exame } from "@/types/assistencial/clinico";
import { FilaSenha } from "@/types/assistencial/filaSenha";

export enum StatusAtendimento {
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

export interface LaudoAih {
  sinais_sintomas: string;
  condicoes_justificam: string;
  resultados_provas: string;
  procedimento_solicitado: string;
  clinica: string;
  carater_internacao: string;
}

export interface Atendimento {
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
  queixa_principal?: string;
  pressao_arterial?: string;
  frequencia_card?: number;
  frequencia_respiratoria?: number;
  saturacao_oxigenio?: number;
  temperatura?: number;
  escala_de_dor?: number;
  data_inicio_triagem?: string;
  data_termino_triagem?: string;
  dados_laudo_aih?: LaudoAih;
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

  paciente?: {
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
    endereco?: string;
    criado_em: string;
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
    id: number;
    nome: string;
    produto_id?: number;
    dosagem?: string;
    tipo_dosagem?: string;
    via?: string;
    observacoes?: string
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
  produto_id: number;
  dosagem: string;
  tipo_dosagem: string;
  via: string;
  observacoes?: string;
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
  queixa_principal?: string;
  pressao_arterial?: string;
  frequencia_card?: number;
  frequencia_respiratoria?: number;
  saturacao_oxigenio?: number;
  temperatura?: number;
  escala_de_dor?: number;
  data_inicio_triagem?: string;
  data_termino_triagem?: string;
  procedimentos?: ProcedimentoRealizadoCreate[];
  exames?: ExameSolicitadoCreate[];
  produtos?: ProdutoPrescritoCreate[];
  valor?: number;
  status?: StatusAtendimento;
  dados_laudo_aih?: LaudoAih;
}
