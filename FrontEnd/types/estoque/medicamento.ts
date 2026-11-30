import type { ClassificacaoBalanco } from '@/types/internacao/balancoHidrico';

export interface TipoDosagem {
  id: number;
  nome: string;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface ViaAdministracao {
  habilita_diluicao: boolean;
  aplica_balanco: boolean;
  classificacao_balanco: ClassificacaoBalanco | null;
  id: number;
  nome: string;
  ativo: boolean;
  criado_em: string;
  atualizado_em: string;
}

export interface GrupoFarmacologico {
  id: number;
  nome: string;
  criado_em: string;
  atualizado_em: string;
}

export interface PrincipioAtivo {
  id: number;
  nome: string;
  classe_terapeutica?: string | null;
  descricao?: string | null;
  status: boolean;
  ativo: boolean;
  criado_em: string;
  atualizado_em?: string | null;
}

export interface PrincipioAtivoPayload {
  nome: string;
  classe_terapeutica?: string | null;
  descricao?: string | null;
  status?: boolean;
}

export interface MedicamentoDosagemCreate {
  tipo_dosagem_id: number;
  fator_conversao?: number;
}

export interface MedicamentoDosagemResponse {
  id: number;
  medicamento_id: number;
  tipo_dosagem_id: number;
  fator_conversao: number;
  tipo_dosagem?: TipoDosagem | null;
}

export interface MedicamentoViaAdministracaoCreate {
  via_administracao_id: number;
}

export interface MedicamentoViaAdministracaoResponse {
  id: number;
  medicamento_id: number;
  via_administracao_id: number;
  via_administracao?: ViaAdministracao | null;
}

export type Diluente = Pick<Medicamento, 'id' | 'produto_id' | 'nome' | 'produto' | 'dosagens' | 'is_diluente'>;

export interface Medicamento {
  permite_diluicao: boolean;
  diluentes: Diluente[];
  is_solucao_base: boolean;
  is_diluente: boolean;
  id: number;
  produto: {
    id: number;
    nome: string;
    is_antimicrobiano: boolean;
    is_psicotropico: boolean;
  };
  produto_id: number;
  sigla?: string | null;
  codigo_barras?: string | null;
  material_referencia?: string | null;
  descricao_etiqueta?: string | null;
  nome?: string | null;
  fabricante?: string | null;
  grupo_terapeutico_id?: number | null;
  apresentacao?: string | null;
  concentracao?: string | null;
  etiqueta_frasco?: string | null;
  etiqueta_seringa?: string | null;
  tipo_apresentacao?: string | null;
  forma_farmaceutica?: string | null;
  solvente_reconstituicao?: Diluente | null;
  forma_farmaceutica_id?: number | null;
  exige_reconstituicao?: boolean;
  volume_reconstituicao?: string | null;
  concentracao_resultante_reconstituicao?: string | null;
  solvente_reconstituicao_id?: number | null;
  potencia?: string | null;
  composicao?: string | null;
  descricao?: string | null;
  is_alta_vigilancia?: boolean;
  is_dupla_checagem?: boolean;
  is_refrigerado?: boolean;
  is_fotossensivel?: boolean;
  is_padronizado?: boolean;
  permite_dose_fracionada?: boolean;
  gera_dispensacao?: boolean;
  permite_prescricao_ambulatorial?: boolean;
  dose_maxima_mg_kg?: string | number | null;
  validade_dias?: number | null;
  condicoes_armazenamento?: string | null;
  avisos_clinicos?: string | null;
  detalhes_json?: Record<string, unknown> | null;
  grupo_terapeutico?: GrupoFarmacologico | null;
  principios_ativos?: PrincipioAtivo[];
  dosagens?: MedicamentoDosagemResponse[];
  vias_administracao?: MedicamentoViaAdministracaoResponse[];
  criado_em: string;
  atualizado_em?: string | null;
}

export interface MedicamentoCreate {
  permite_diluicao?: boolean;
  diluentes_ids?: number[];
  is_solucao_base?: boolean;
  is_diluente?: boolean;
  produto_id: number;
  sigla?: string;
  codigo_barras?: string;
  material_referencia?: string;
  descricao_etiqueta?: string;
  nome?: string;
  fabricante?: string;
  grupo_terapeutico_id?: number;
  apresentacao?: string;
  concentracao?: string;
  etiqueta_frasco?: string;
  etiqueta_seringa?: string;
  tipo_apresentacao?: string;
  forma_farmaceutica_id?: number | null;
  exige_reconstituicao?: boolean;
  volume_reconstituicao?: string | null;
  concentracao_resultante_reconstituicao?: string | null;
  solvente_reconstituicao_id?: number | null;
  potencia?: string;
  composicao?: string;
  descricao?: string;
  is_alta_vigilancia?: boolean;
  is_dupla_checagem?: boolean;
  is_refrigerado?: boolean;
  is_fotossensivel?: boolean;
  is_padronizado?: boolean;
  permite_dose_fracionada?: boolean;
  gera_dispensacao?: boolean;
  permite_prescricao_ambulatorial?: boolean;
  dose_maxima_mg_kg?: string | number | null;
  validade_dias?: number | null;
  condicoes_armazenamento?: string | null;
  avisos_clinicos?: string | null;
  detalhes_json?: Record<string, unknown>;
  principios_ativos_ids?: number[];
  dosagens?: MedicamentoDosagemCreate[];
  vias_administracao?: MedicamentoViaAdministracaoCreate[];
}

export interface MedicamentoUpdate {
  permite_diluicao?: boolean;
  diluentes_ids?: number[];
  is_solucao_base?: boolean;
  is_diluente?: boolean;
  sigla?: string;
  codigo_barras?: string;
  material_referencia?: string;
  descricao_etiqueta?: string;
  nome?: string;
  fabricante?: string;
  grupo_terapeutico_id?: number;
  apresentacao?: string;
  concentracao?: string;
  etiqueta_frasco?: string;
  etiqueta_seringa?: string;
  tipo_apresentacao?: string;
  forma_farmaceutica_id?: number | null;
  exige_reconstituicao?: boolean;
  volume_reconstituicao?: string | null;
  concentracao_resultante_reconstituicao?: string | null;
  solvente_reconstituicao_id?: number | null;
  potencia?: string;
  composicao?: string;
  descricao?: string;
  is_alta_vigilancia?: boolean;
  is_dupla_checagem?: boolean;
  is_refrigerado?: boolean;
  is_fotossensivel?: boolean;
  is_padronizado?: boolean;
  permite_dose_fracionada?: boolean;
  gera_dispensacao?: boolean;
  permite_prescricao_ambulatorial?: boolean;
  dose_maxima_mg_kg?: string | number | null;
  validade_dias?: number | null;
  condicoes_armazenamento?: string | null;
  avisos_clinicos?: string | null;
  detalhes_json?: Record<string, unknown>;
  principios_ativos_ids?: number[];
  dosagens?: MedicamentoDosagemCreate[];
  vias_administracao?: MedicamentoViaAdministracaoCreate[];
}
