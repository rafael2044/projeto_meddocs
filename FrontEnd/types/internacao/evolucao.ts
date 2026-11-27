import { Conselho, Profissional } from "@/types/accounts/profissional";

export interface Evolucao {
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
