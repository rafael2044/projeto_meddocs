import { ItemTipo, PrescricaoItem } from './prescricao';

export interface ModeloPrescricaoItem {
    id?: number;
    modelo_prescricao_id?: number;
    item_tipo: ItemTipo;
    produto_id?: number;
    exame_id?: number;
    procedimento_id?: number;
    monitorizacao_id?: number;
    especialidade_id?: number;
    inalador_id?: number;
    hemocomponente_id?: number;
    inter_consulta_id?: number;

    item_nome: string;
    detalhes_json?: Record<string, any>;
}

export interface ModeloPrescricao {
    id: number;
    nome: string;
    usuario_id?: number;
    orientacoes_gerais?: string;
    itens: ModeloPrescricaoItem[];
    total_itens?: number;
    criado_em: string;
    atualizado_em?: string;
}

export interface ModeloPrescricaoCreate {
    nome: string;
    orientacoes_gerais?: string;
    itens: ModeloPrescricaoItem[];
}

export interface ModeloPrescricaoUpdate {
    nome?: string;
    orientacoes_gerais?: string;
    itens?: ModeloPrescricaoItem[];
}

export interface ModeloPrescricaoListItem {
    id: number;
    nome: string;
    usuario_id?: number;
    orientacoes_gerais?: string;
    total_itens: number;
    criado_em: string;
    atualizado_em?: string;
}
