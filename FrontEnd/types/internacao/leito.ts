import { Enfermaria } from "@/types/internacao/enfermaria";

export enum TipoLeito {
    ENFERMARIA = 'ENFERMARIA',
    UTI = 'UTI',
    EMERGENCIA = 'EMERGENCIA',
    CIRURGIA = 'CIRURGIA',
    ISOLAMENTO = 'ISOLAMENTO',
    OBSERVACAO = 'OBSERVACAO',
}
export enum StatusLeito {
    LIVRE = 'LIVRE',
    OCUPADO = 'OCUPADO',
    EM_MANUTENCAO = 'EM_MANUTENCAO',
}

export interface Leito {
    id: number;
    numero: string;
    tipo: string;
    status: StatusLeito;
    enfermaria_id: number;
    enfermaria: Enfermaria;
    tipo_id: number;
    status_id: number;
    quarto_id: number | null;
    atributo_leito_id: number | null;
    tipo_leito: TipoLeitoCadastro;
    status_leito: StatusLeitoCadastro;
    quarto: Quarto | null;
    atributo_leito: AtributoLeito | null;
    disponivel: boolean;
}

interface CadastroLeito {
    id: number;
    status: boolean;
    criado_em: string;
    atualizado_em: string | null;
}
export interface TipoLeitoCadastro extends CadastroLeito {
    descricao: string;
}
export interface StatusLeitoCadastro extends CadastroLeito {
    descricao: string;
    bloqueia_leito: boolean;
}
export interface AtributoLeito extends CadastroLeito {
    nome: string;
    descricao: string | null;
}
export interface Quarto {
    id: number;
    nome: string;
    is_isolamento: boolean;
    enfermaria_id: number;
}
export interface CatalogosLeito {
    tipos: TipoLeitoCadastro[];
    status: StatusLeitoCadastro[];
    quartos: Quarto[];
    atributos: AtributoLeito[];
}
export interface LeitoCreate {
    numero: string;
    tipo_id: number;
    status_id: number;
    enfermaria_id: number;
    quarto_id?: number | null;
    atributo_leito_id?: number | null;
}
export type LeitoUpdate = Partial<LeitoCreate>;
