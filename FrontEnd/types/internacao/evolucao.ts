import { Conselho, Profissional } from "@/types/accounts/profissional";

export type TipoEvolucao = 'MEDICA' | 'ENFERMAGEM' | 'FISIOTERAPIA' | 'NUTRICAO' | 'PSICOLOGIA' | 'SERVICO_SOCIAL' | 'FONOAUDIOLOGIA' | 'FARMACIA' | 'OUTRO';

export interface Evolucao {
    tipo: TipoEvolucao;
    id: number;
    internacao_id: number;
    profissional_id: number;
    descricao: string;
    data_registro: string;
    criado_em: string;
    atualizado_em?: string;
    profissional?: Profissional;
}

export interface EvolucaoCreate {
    tipo?: TipoEvolucao;
    descricao: string;
    data_registro?: string;
}

export interface ModeloEvolucao {
    id: number;
    conselho_id: number;
    titulo: string;
    conteudo: string;
    conselho: Conselho;
    criado_em: string;
    atualizado_em: string;
}

export interface ModeloEvolucaoCreate {
    conselho_id: number;
    titulo: string;
    conteudo: string;
}
