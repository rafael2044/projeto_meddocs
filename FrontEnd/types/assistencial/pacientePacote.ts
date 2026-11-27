import { Atendimento } from "@/types/assistencial/atendimento";

export interface PacientePacote {
    id: number;
    pacote_id: number;
    paciente_id: number;
    desconto: number;
    valor_final: number;
    sessoes_totais: number;
    sessoes_restantes: number;
    ativo: boolean;
    pacote?: {
        id: number
        nome: string
        especialidade_id: number
        quant_sessoes: number
        valor_base: number
        ativo: boolean
    }
    atendimentos?: [Atendimento]
    criado_em: string
    atualizado_em: string
}

export interface PacientePacoteCreate {
    pacote_id: number;
    paciente_id: number;
    desconto: number;
}