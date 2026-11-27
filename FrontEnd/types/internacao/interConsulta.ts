export enum StatusInterConsulta {
    PENDENTE = 'PENDENTE',
    EM_ANDAMENTO = 'EM_ANDAMENTO',
    CONCLUIDA = 'CONCLUIDA',
    RECUSADA = 'RECUSADA',
}

export interface PacienteSimplificado {
    id: number;
    nome: string;
    data_nascimento?: string | null;
    numero_prontuario?: string | null;
    cpf?: string | null;
}

export interface EnfermariaSimplificada {
    id: number;
    nome: string;
}

export interface LeitoSimplificado {
    id: number;
    numero: string;
}

export interface InternacaoSimplificada {
    id: number;
    num_ficha: number;
    data_internacao: string;
    status: string;
    quant_dias?: number | null;
    paciente?: PacienteSimplificado | null;
    enfermaria?: EnfermariaSimplificada | null;
    leito?: LeitoSimplificado | null;
}

export interface InterConsulta {
    id: number;
    internacao_id: number;
    especialidade_id: number;
    profissional_solicitante_id: number;
    tipo_interconsulta: string;
    acompanhamento_especializado: boolean;
    orientacao_original: string;
    status: StatusInterConsulta;
    parecer?: string | null;
    profissional_parecer_id?: number | null;
    parecer_em?: string | null;
    criado_em: string;
    atualizado_em?: string | null;
    especialidade?: { id: number; nome: string } | null;
    profissional_solicitante?: { id: number; nome: string } | null;
    profissional_parecer?: { id: number; nome: string } | null;
    internacao?: InternacaoSimplificada | null;
}

export interface InterConsultaListResponse {
    items: InterConsulta[];
    total: number;
    page: number;
    per_page: number;
    pages: number;
}

export interface InterConsultaParecer {
    parecer: string;
}

export interface InterConsultaCreate {
    especialidade_id: number;
    tipo_interconsulta: 'EMERGENCIA' | 'ELETIVA';
    acompanhamento_especializado: boolean;
    orientacao_original: string;
}

export interface InterConsultaUpdateStatus {
    status: StatusInterConsulta;
}
