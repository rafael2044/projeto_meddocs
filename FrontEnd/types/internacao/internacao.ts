export enum StatusInternacao {
    ATIVA = 'ATIVA',
    ALTA = 'ALTA',
    TRANSFERIDO = 'TRANSFERIDO',
    OBITO = 'OBITO'
}

export enum CondicaoAlta {
    MELHORA = 'MELHORA',
    INALTERADO = 'INALTERADO',
    PIORA = 'PIORA',
    OBITO = 'OBITO'
}

export interface CondicaoAltaOpcao {
    id: number;
    nome: string;
    codigo?: string | null;
    gera_obito: boolean;
    ativo?: boolean;
}

export interface CidReferencia {
    id: number;
    codigo: string;
    descricao: string;
}

export enum StatusPrescricao {
    VALIDA = 'VALIDA',
    VENCIDA = 'VENCIDA',
    NAO_EXISTE = 'NAO_EXISTE'
}

export interface TransferenciaLeito {
    id: number;
    internacao_id: number;
    setor_origem_id: number;
    leito_origem_id: number;
    setor_destino_id: number;
    leito_destino_id: number;
    data_transferencia: string;
    setor_origem?: { nome: string };
    leito_origem?: { numero: string };
    setor_destino?: { nome: string };
    leito_destino?: { numero: string };
}

export interface InternacaoQuadro {
    id: number;
    num_ficha: number;
    paciente: { nome: string };
}

export interface InternacaoTransferivel extends InternacaoQuadro {
    setor_id: number;
    leito_id: number;
    setor: { nome: string };
    leito: { numero: string };
}

export interface TransferenciaQuadro extends Pick<TransferenciaLeito,
    'id' | 'data_transferencia' | 'setor_origem' | 'leito_origem' | 'setor_destino' | 'leito_destino'> {
    internacao: InternacaoQuadro;
    motivo: string | null;
}

export interface AltaQuadro extends InternacaoQuadro {
    data_internacao?: string | null;
    data_alta_medica: string | null;
    data_alta: string | null;
    status: StatusInternacao;
    condicao_alta: string | null;
    condicao_alta_opcao?: CondicaoAltaOpcao | null;
    cid_alta?: CidReferencia | null;
    diagnostico_alta?: string | null;
    paciente: {
        id?: number;
        nome: string;
        numero_prontuario?: string;
        cpf?: string;
    };
    setor: { id?: number; nome: string } | null;
    leito: { id?: number; numero: string } | null;
}

import { Paciente } from "@/types/assistencial/paciente";
import type { LaudoAih } from "./laudoAih";

type ReferenciaAdmissao = { id: number; nome: string };

export type AcompanhanteAdmissao = {
    nome: string;
    cpf: string;
    vinculo_id: number;
    telefone: string;
};

export interface AcompanhanteInternacao extends AcompanhanteAdmissao {
    id: number;
    internacao_id: number;
    vinculo: ReferenciaAdmissao;
    data_entrada: string;
    data_saida: string | null;
    ativo: boolean;
    motivo_troca: string | null;
}

export interface VisitanteInternacao extends AcompanhanteInternacao {
    expira_em: string;
}

export type TipoPessoaInternacao = 'acompanhante' | 'visitante';

export interface InternacaoAcompanhantes extends InternacaoTransferivel {
    status: StatusInternacao;
}

export interface DadosAdmissao {
    laudo_aih_id?: number | null;
    data_internacao?: string;
    procedimento_id?: number | null;
    procedencia_id?: number | null;
    carater_id?: number | null;
    cid_principal_id?: number | null;
    setor_origem?: string | null;
    estabelecimento_solicitante?: string | null;
    motivo_internacao?: string | null;
    medico_id?: number | null;
    clinica_id?: number | null;
    especialidade_id?: number | null;
    acompanhante?: AcompanhanteAdmissao | null;
}

export interface Internacao extends DadosAdmissao {
    laudo_aih?: LaudoAih | null;
    procedimento?: ReferenciaAdmissao | null;
    procedencia?: ReferenciaAdmissao | null;
    carater?: ReferenciaAdmissao | null;
    cid_principal?: { codigo: string; descricao: string } | null;
    medico?: ReferenciaAdmissao | null;
    clinica?: ReferenciaAdmissao | null;
    especialidade?: ReferenciaAdmissao | null;
    acompanhante?: AcompanhanteInternacao | null;
    id: number;
    num_ficha: number;
    paciente_id: number;
    setor_id: number;
    leito_id: number;
    atendimento_id?: number;
    profissional_id?: number;
    data_alta_medica?: string | null;
    data_alta?: string | null;
    quant_dias?: number;
    data_internacao: string;
    condicao_alta?: string | null;
    condicao_alta_opcao_id?: number | null;
    condicao_alta_opcao?: CondicaoAltaOpcao | null;
    cid_alta_id?: number | null;
    cid_alta?: CidReferencia | null;
    status: StatusInternacao;
    criado_em?: string;
    atualizado_em?: string;
    paciente?: Paciente;
    setor?: { nome: string };
    leito?: { id?: number; numero: string };
    diagnostico_alta?: string;
    resumo_alta?: string;
    orientacoes_alta?: string;
    transferencias?: TransferenciaLeito[];
    motivo_internacao?: string;
    cid_id?: number;
    cid?: { codigo: string; descricao: string };
    status_prescricao: StatusPrescricao;
    tem_prescricao_valida?: boolean;
    data_ultima_prescricao?: string;
    ultima_prescricao_id?: number;
}

export interface InternacaoCreate extends DadosAdmissao {
    paciente_id: number;
    setor_id: number;
    leito_id: number;
    atendimento_id?: number;
    profissional_id?: number;
}

export interface InternacaoUpdate {
    leito_id?: number;
    setor_id?: number;
    data_alta_medica?: string;
    data_alta?: string;
    status?: StatusInternacao;
    cid_alta_id?: number | null;
    diagnostico_alta?: string;
    resumo_alta?: string;
    orientacoes_alta?: string;
    condicao_alta_opcao_id?: number | null;
    condicao_alta?: string;
}
