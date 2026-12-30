import { Internacao } from "./internacao";
import { Profissional } from "@/types/accounts/profissional";

export enum TipoPrescricao {
    ATUAL = 'ATUAL',
    EXTRA = 'EXTRA',
    FUTURA = 'FUTURA',
    AMBULATORIAL = 'AMBULATORIAL'
}

export enum StatusPrescricaoClinica {
    RASCUNHO = 'RASCUNHO',
    ATIVA = 'ATIVA',
    SUBSTITUIDA = 'SUBSTITUIDA',
    SUSPENSA = 'SUSPENSA',
    CANCELADA = 'CANCELADA',
    EXPIRADA = 'EXPIRADA',
    ENCERRADA = 'ENCERRADA'
}

export enum ItemTipo {
    MEDICACAO = 'MEDICACAO',
    SORO = 'SORO',
    DIETA = 'DIETA',
    DIETA_ENTERAL = 'DIETA_ENTERAL',
    INALACAO = 'INALACAO',
    EXAME = 'EXAME',
    PROCEDIMENTO = 'PROCEDIMENTO',
    MONITORIZACAO = 'MONITORIZACAO',
    INTER_CONSULTA = 'INTER_CONSULTA',
    HEMOTERAPIA = 'HEMOTERAPIA'
}

export interface CulturaAntimicrobiano {
    cultura?: string;
    data?: string;
    material?: string;
    microorganismo?: string;
    sensibilidade?: string;
}

export interface DetalhesMedicacao {
    dose?: string;
    via?: string;
    frequencia?: string;
    orientacao?: string;
    dose_quantidade: string;
    dose_unidade: string;
    tipo_dosagem_id?: number;
    via_original?: string;
    frequencia_tipo?: string;
    frequencia_valor?: string;
    horario_inicio?: string;
    prioridade?: string;
    reconstituicao?: string;
    diluicao?: string;
    diluicao_configurada?: {
      produto_id: number;
      volume: string;
      tipo_dosagem_id: number;
      nome?: string;
      unidade?: string;
      observacoes: string;
    } | null;
    velocidade?: string;
    orientacao_original?: string;
    frequencia_original?: string;
    justificativa?: string;
    duracao_tratamento_dias?: number;
    total_dias?: string;
    inicia_dia?: string;
    peso?: string;
    creatinina?: string;
    creatinina_ignorado?: boolean;
    indicacao?: string;
    indicacao_sub_opcao?: string;
    foco_infeccioso?: string;
    informacoes_clinicas?: string;
    antibioticoprofilaxia?: boolean;
    uso_previo?: boolean;
    uso_previo_especificar?: string;
    culturas?: CulturaAntimicrobiano[];
    is_antimicrobiano?: boolean;
    is_psicotropico?: boolean;
}

export interface DetalhesHemoterapia {
    quantidade: string;
    volume?: string;
    tipo_sanguineo: string;
    nivel_urgencia: string;
    data_programada?: string;
    hora_programada?: string;
    utilizar_frequencia?: boolean;
    frequencia_tipo?: string;
    frequencia_valor?: string;
    horario_inicio?: string;
    diagnostico?: string;
    peso?: string;
    indicacoes?: string[];
    termo_assinado?: boolean;
    show_anemia?: boolean;
    exame_hb?: string;
    exame_ht?: string;
    ignorar_hb_ht?: boolean;
    observacoes_originais?: string;
    show_coagulopatia?: boolean;
    exame_inr?: string;
    exame_tp?: string;
    exame_ttpa?: string;
    exame_fibrinogenio?: string;
    ignorar_coagulopatia?: boolean;
    show_trombocitopenia?: boolean;
    exame_plaquetas?: string;
    disfuncao_plaquetaria?: string;
    ignorar_plaquetas?: boolean;
}

export interface ComponenteSolucao {
    produto_id: number;
    nome: string;
    dose_quantidade: string;
    tipo_dosagem_id: number;
    dose_unidade: string;
}

export type UnidadeVelocidadeSoro = 'MICROGOTAS_PESO' | 'MICROGRAMA_PESO_KG' | 'ML_HORA';

export interface DetalhesSoro {
    componentes_solucao?: ComponenteSolucao[];
    dose_quantidade: string;
    dose_unidade: string;
    tipo_dosagem_id?: number;
    qsp?: boolean;
    via_original?: string;
    frequencia_tipo?: string;
    frequencia_valor?: string;
    horario_inicio?: string;
    prioridade?: string;
    orientacao_original?: string;
    via_peridural?: boolean;
    infusao_volume_ml?: string;
    infusao_horas?: string;
    infusao_minutos?: string;
    bomba_infusao?: boolean;
    velocidade?: string;
    velocidade_valor?: string;
    velocidade_unidade?: UnidadeVelocidadeSoro;
    somente_hoje?: boolean;
    frequencia_original?: string;
    is_antimicrobiano?: boolean;
    is_psicotropico?: boolean;
}

export interface DetalhesDieta {
    tipo_dieta_id?: number;
    gr_sal?: string;
    kcal?: string;
    gr_proteinas?: string;
    restricao_hidrica?: string;
    dose_quantidade?: string;
    dose_unidade?: string;
    tipo_dosagem_id?: number;
    orientacao_original?: string;
    is_antimicrobiano?: boolean;
    is_psicotropico?: boolean;
}

export interface DetalhesDietaEnteral {
    dose_quantidade: string;
    dose_unidade: string;
    tipo_dosagem_id?: number;
    via_original?: string;
    frequencia_tipo?: string;
    frequencia_valor?: string;
    horario_inicio?: string;
    prioridade?: string;
    orientacao_original?: string;
    frequencia_original?: string;
    is_antimicrobiano?: boolean;
    is_psicotropico?: boolean;
}

export interface DetalhesExame {
    quantidade_exame: string;
    hr_coleta?: string;
    urgencia?: boolean;
    realiza_no_leito?: boolean;
    contraste?: boolean;
    cid_selecionado?: Record<string, unknown>;
    orientacao_original?: string;
    frequencia_original?: string;
}

export interface DrogaInalacao {
    nome: string;
    dosagem: string;
    tipo_dosagem: string;
    produto_id?: number;
    tipo_dosagem_id?: number;
}

export interface DetalhesInalacao {
    dose_quantidade: string;
    dose_unidade?: string;
    via_original?: string;
    frequencia_tipo?: string;
    frequencia_valor?: string;
    prioridade?: string;
    orientacao_original?: string;
    somente_hoje?: boolean;
    drogas_selecionadas_inalacao?: DrogaInalacao[];
    frequencia_original?: string;
    is_antimicrobiano?: boolean;
    is_psicotropico?: boolean;
}

export interface DetalhesProcedimento {
    orientacao_original?: string;
}

export interface DetalhesMonitorizacao {
    orientacao_original?: string;
}

export interface DetalhesInterConsulta {
    tipo_interconsulta: string;
    acompanhamento_especializado?: boolean;
    orientacao_original?: string;
}

export type DetalhesPrescricaoItem = 
    | DetalhesMedicacao 
    | DetalhesHemoterapia 
    | DetalhesSoro 
    | DetalhesDieta
    | DetalhesDietaEnteral 
    | DetalhesExame 
    | DetalhesInalacao 
    | DetalhesProcedimento 
    | DetalhesMonitorizacao
    | DetalhesInterConsulta 
    ;

export interface PrescricaoItem {
    tratamento_id?: number | null;
    dia_tratamento?: number | null;
    continuacao_antimicrobiano?: boolean;
    id?: number;
    item_tipo: ItemTipo;
    ordem?: number;
    produto_id?: number;
    exame_id?: number;
    procedimento_id?: number;
    monitorizacao_id?: number;
    especialidade_id?: number;
    inalador_id?: number;
    hemocomponente_id?: number;

    item_nome: string;
    horario_inicio?: string;
    
    detalhes_json?: DetalhesPrescricaoItem;
    cancelado?: boolean;
    cancelado_em?: string | null;
    cancelado_por_usuario_id?: number | null;
    cancelado_por_nome?: string | null;
    motivo_cancelamento?: string | null;
}

export interface Prescricao {
    id: number;
    internacao_id: number;
    profissional_id: number;
    itens: PrescricaoItem[];
    orientacoes_gerais?: string;
    criado_em: string;
    atualizado_em?: string;
    profissional?: Profissional;
    internacao?: Internacao;
    tipo: TipoPrescricao;
    status: StatusPrescricaoClinica;
    readonly situacao?: StatusPrescricaoClinica | 'PROGRAMADA';
    readonly vigente?: boolean;
    vigencia_inicio?: string;
    vigencia_fim?: string;
    assinada_em?: string;
    cancelada_em?: string;
    motivo_cancelamento?: string;
    prescricao_origem_id?: number;
    versao?: number;
}

export interface PrescricaoCreate {
    internacao_id?: number;
    itens: PrescricaoItem[];
    orientacoes_gerais?: string;
    tipo?: TipoPrescricao;
}


export interface CartaAntimicrobianoDados {
    prescricao: Pick<Prescricao, 'id' | 'criado_em'> & {
        profissional?: {
            nome: string;
            registro_conselho: string;
            conselho?: { sigla: string } | null;
            especialidades?: { nome: string }[];
        } | null;
        itens: Pick<PrescricaoItem, 'produto_id' | 'item_nome' | 'detalhes_json' | 'continuacao_antimicrobiano' | 'cancelado'>[];
    };
    internacao: Pick<Internacao, 'id' | 'data_internacao'> & {
        paciente?: { id: number; nome: string; numero_prontuario?: string | null; data_nascimento?: string | null } | null;
        leito?: { numero: string } | null;
        setor?: { nome: string } | null;
    };
}
