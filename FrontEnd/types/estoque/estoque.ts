import { Usuario } from "@/types/accounts/auth";
import { Fornecedor } from "@/types/estoque/fornecedor";
import { CategoriaProduto, ModalidadeCadastro } from "@/types/estoque/categoriaProduto";
import { TipoDosagem, ViaAdministracao } from "@/types/estoque/medicamento";
import { Internacao } from "@/types/internacao/internacao";
import { Atendimento } from "@/types/assistencial/atendimento";
import { Prescricao } from "@/types/internacao/prescricao";
import { UnidadeMedidaResumo } from "@/types/estoque/unidadeMedida";

export interface Setor {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
  is_centro_de_custo?: boolean;
  possui_leitos?: boolean;
  capacidade_leitos?: number;
  total_leitos?: number;
  leitos_disponiveis?: number;
}

export interface SetorCreate {
  nome: string;
  descricao?: string;
  is_centro_de_custo?: boolean;
  possui_leitos?: boolean;
  capacidade_leitos?: number;
}

export interface SetorUpdate {
  nome?: string;
  descricao?: string;
  ativo?: boolean;
  is_centro_de_custo?: boolean;
  possui_leitos?: boolean;
  capacidade_leitos?: number;
}

export interface Estoque {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
}

export interface EstoqueCreate {
  nome: string;
  descricao?: string;
}

export interface EstoqueUpdate {
  nome?: string;
  descricao?: string;
  ativo?: boolean;
}

// NOVO: Adicionado para tipar as validades atreladas à movimentação
export interface Lote {
  id: number;
  produto_id: number;
  numero_lote: string;
  data_validade: string;
  data_fabricacao?: string;
  produto?: Produto;
}

export interface LoteCreate {
  numero_lote: string;
  data_validade: string;
  data_fabricacao?: string;
}

export type StatusCadastro = 'PENDENTE' | 'COMPLETO';

// ATUALIZADO: Removidos os campos físicos (estoque/lote) do catálogo
export interface Produto {
  id: number;
  estoque_padrao_id?: number;
  nome: string;
  unidade: UnidadeMedidaResumo;
  unidade_nome: string;
  valor_unitario?: number;
  /** Somente leitura: derivado da cadeia de `categoria`. */
  is_antimicrobiano?: boolean;
  /** Somente leitura: derivado da cadeia de `categoria`. */
  is_psicotropico?: boolean;
  categoria_id?: number;
  categoria?: CategoriaProduto;
  codigo_procedimento_sus?: string | null;
  codigo_barras?: string | null;
  is_alto_custo?: boolean;
  status_cadastro?: StatusCadastro;
  gerenciado_por?: ModalidadeCadastro | null;
  estoque_atual: number;
  estoque_padrao?: Estoque;
  ativo: boolean;
}

export interface ProdutoCreate {
  nome: string;
  unidade_id: number;
  estoque_padrao_id?: number;
  valor_unitario?: number;
  categoria_id: number;
  codigo_procedimento_sus?: string;
  codigo_barras?: string;
  is_alto_custo?: boolean;
  status_cadastro?: StatusCadastro;
  gerenciado_por?: ModalidadeCadastro | null;
  ativo?: boolean;
}

export interface ProdutoUpdate {
  nome?: string;
  unidade_id?: number;
  valor_unitario?: number;
  estoque_padrao_id?: number;
  categoria_id?: number;
  codigo_procedimento_sus?: string;
  codigo_barras?: string;
  is_alto_custo?: boolean;
  status_cadastro?: StatusCadastro;
  gerenciado_por?: ModalidadeCadastro | null;
  ativo?: boolean;
}

export enum TipoMovimentacao {
  ENTRADA = 'ENTRADA',
  SAIDA = 'SAIDA',
  DEVOLUCAO = 'DEVOLUCAO',
  TRANSFERENCIA = 'TRANSFERENCIA',
  PERDA = 'PERDA'
}

export enum TipoEntradaMaterial {
  COMPRA = 'COMPRA',
  DOACAO = 'DOACAO',
  EMPRESTIMO = 'EMPRESTIMO'
}

export enum TipoPedidoEstoque {
  SETOR = 'SETOR',
  ENTRE_ESTOQUES = 'ENTRE_ESTOQUES',
  PRESCRICAO = 'PRESCRICAO'
}

export enum StatusPedido {
  PENDENTE = 'PENDENTE',
  VALIDADO = 'VALIDADO',
  PARCIALMENTE_ATENDIDO = 'PARCIALMENTE_ATENDIDO',
  ATENDIDO = 'ATENDIDO',
  CANCELADO = 'CANCELADO'
}

export enum StatusItemPedido {
  PENDENTE = 'PENDENTE',
  ATENDIDO = 'ATENDIDO',
  CANCELADO = 'CANCELADO'
}

export interface PedidoEstoqueItem {
  diluente_de_nome?: string | null;
  tratamento_id?: number | null;
  tratamento_dia?: number | null;
  tratamento_duracao?: number | null;
  tratamento_suspenso?: boolean;
  tratamento_periodo_encerrado?: boolean;
  id: number;
  pedido_id: number;
  produto_id: number;
  quantidade_solicitada: number;
  quantidade_liberada?: number | null;
  quantidade_atendida: number;
  quantidade_devolvida?: number;
  lote_id?: number;
  tipo_dosagem_id?: number;
  dose_solicitada?: number;
  status: StatusItemPedido;
  produto?: Produto;
  lote?: Lote;
  tipo_dosagem?: TipoDosagem;
}

export interface PosologiaDispensacao {
  produto_id: number;
  produto_nome: string;
  dosagem: string | null;
  tipo_dosagem: string | null;
  via?: string | null;
  frequencia: string | null;
  se_necessario?: boolean;
  observacoes: string | null;
}

export interface PedidoEstoque {
  id: number;
  codigo_pedido: string;
  tipo_pedido?: TipoPedidoEstoque;
  status: StatusPedido;
  setor_id?: number;
  setor?: Setor;
  estoque_origem_id?: number;
  estoque_origem?: Estoque;
  estoque_destino_id?: number;
  estoque_destino?: Estoque;
  internacao_id?: number;
  internacao?: Internacao; 
  atendimento_id?: number;
  atendimento?: Atendimento;
  prescricao_id?: number;
  prescricao?: Prescricao;
  posologias?: PosologiaDispensacao[];
  usuario_id: number;
  usuario?: Usuario;
  validado_por_id?: number | null;
  validado_por?: { id: number; nome: string } | null;
  validado_em?: string | null;
  observacao_farmaceutica?: string | null;
  observacao?: string;
  itens: PedidoEstoqueItem[];
  criado_em: string;
  atualizado_em?: string;
}

export interface PedidoEstoqueValidarFarmacia {
  itens: {
    item_id: number;
    quantidade_liberada: number;
  }[];
  observacao_farmaceutica?: string;
}

export interface PedidoEstoqueCreate {
  tipo_pedido?: TipoPedidoEstoque;
  setor_id?: number;
  estoque_origem_id?: number;
  estoque_destino_id?: number;
  internacao_id?: number;
  atendimento_id?: number;
  observacao?: string;
  itens: {
    produto_id: number;
    quantidade_solicitada: number;
    lote_id?: number;
    tipo_dosagem_id?: number; 
    dose_solicitada?: number;
  }[];
}

export interface PedidoEstoqueFinalizar {
  itens?: {
    item_id: number;
    quantidade_atendida: number;
    lote_id?: number;
    estoque_origem_id?: number;
  }[];
}

export interface MovimentacaoEstoqueItem {
  editavel?: boolean | null;
  motivo_bloqueio_edicao?: string | null;
  tipo_dosagem_id?: number | null;
  dose_solicitada?: number | null;
  tipo_dosagem?: { id: number; nome: string } | null;
  id: number;
  produto_id: number;
  produto: {
    id: number;
    nome: string;
    unidade: UnidadeMedidaResumo;
    unidade_nome: string;
  };
  lote_id?: number;
  lote?: Lote; // <-- Adicionado relacionamento com lote
  quantidade: number;
  quantidade_devolvida?: number; 
  valor_unitario: number;
  valor_total: number;
  unidade_entrada_id?: number | null;
  unidade_entrada?: UnidadeMedidaResumo | null;
  quantidade_embalagem?: number | null;
  fator_conversao_entrada?: number | null;
  estoque_origem_id?: number;
  estoque_origem?: Estoque;
  estoque_destino_id?: number; // <-- Adicionado para suportar transferências
  estoque_destino?: Estoque;
  movimentacao_origem_id?: number;
}

export interface MovimentacaoEstoque {
  id: number;
  tipo: TipoMovimentacao;
  tipo_entrada?: TipoEntradaMaterial | null;
  codigo_pedido: string;
  data_movimentacao: string;
  numero_nota_fiscal?: string;
  setor_id?: number;
  setor?: Setor;
  fornecedor_id?: number;
  fornecedor?: Fornecedor;
  nota_fiscal_id?: number;
  internacao_id?: number;
  internacao?: Internacao;
  atendimento_id?: number;
  atendimento?: Atendimento;
  prescricao_id?: number;
  prescricao?: Prescricao;
  usuario_id: number;
  usuario: Usuario;
  itens: MovimentacaoEstoqueItem[];
  criado_em: string;
}

export interface MovimentacaoEstoqueCreate {
  tipo: TipoMovimentacao;
  tipo_entrada?: TipoEntradaMaterial;
  setor_id?: number;
  fornecedor_id?: number;
  nota_fiscal_id?: number;
  numero_nota_fiscal?: string;
  data_movimentacao?: string;
  codigo_pedido?: string;
  observacao?: string;
  itens: {
    produto_id: number;
    quantidade: number;
    valor_unitario?: number;
    lote_id?: number; // <-- Adicionado
    lote_info?: LoteCreate; // <-- Adicionado para quando for registrar lote novo na entrada
    unidade_entrada_id?: number;
    quantidade_embalagem?: number;
    fator_conversao_entrada?: number;
    estoque_origem_id?: number;
    estoque_destino_id?: number; // <-- Adicionado
    movimentacao_origem_id?: number;
  }[];
}

export interface MovimentacaoEstoqueItemUpdate {
  unidade_entrada_id?: number | null;
  quantidade_embalagem?: number | null;
  fator_conversao_entrada?: number | null;
  movimentacao_origem_id?: number;
  id?: number;
  produto_id: number;
  quantidade: number;
  valor_unitario?: number;
  lote_id?: number;
  lote_info?: {
    numero_lote: string;
    data_validade: string;
  };
  estoque_origem_id?: number;
  estoque_destino_id?: number;
  tipo_dosagem_id?: number;
  dose_solicitada?: number;
}

export interface MovimentacaoEstoqueUpdate {
  tipo_entrada?: TipoEntradaMaterial | null;
  setor_id?: number;
  data_movimentacao?: string;
  numero_nota_fiscal?: string;
  fornecedor_id?: number;
  nota_fiscal_id?: number;
  codigo_pedido?: string;
  internacao_id?: number;
  atendimento_id?: number;
  itens?: MovimentacaoEstoqueItemUpdate[];
}
