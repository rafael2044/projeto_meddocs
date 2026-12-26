export type AcaoAuditoria = 'CREATE' | 'UPDATE' | 'DELETE';

export type EntidadeAuditoria =
  | 'sessao_cargo'
  | 'estoques'
  | 'produtos'
  | 'lotes'
  | 'saldos_estoque'
  | 'movimentacoes_estoque'
  | 'movimentacoes_estoque_itens'
  | 'pedidos_estoque'
  | 'pedidos_estoque_itens';

export interface AuditoriaLog {
  id: number;
  entidade: EntidadeAuditoria;
  entidade_id: number;
  acao: AcaoAuditoria;
  usuario: {
    id: number;
    nome: string;
  };
  dados_antes: Record<string, unknown> | null;
  dados_depois: Record<string, unknown> | null;
  campos_alterados: string[] | null;
  ip_address: string | null;
  cargo_id?: number | null;
  cargo_nome?: string | null;
  criado_em: string;
}

export const ENTIDADES_AUDITADAS: { value: EntidadeAuditoria; label: string }[] = [
  { value: 'sessao_cargo', label: 'Trocas de cargo da sessão' },
  { value: 'estoques', label: 'Estoques' },
  { value: 'produtos', label: 'Produtos' },
  { value: 'lotes', label: 'Lotes' },
  { value: 'saldos_estoque', label: 'Saldos de Estoque' },
  { value: 'movimentacoes_estoque', label: 'Movimentações de Estoque' },
  { value: 'movimentacoes_estoque_itens', label: 'Itens de Movimentação' },
  { value: 'pedidos_estoque', label: 'Pedidos de Estoque' },
  { value: 'pedidos_estoque_itens', label: 'Itens de Pedido de Estoque' },
];

export const ACOES_AUDITORIA: { value: AcaoAuditoria; label: string }[] = [
  { value: 'CREATE', label: 'Criação' },
  { value: 'UPDATE', label: 'Atualização' },
  { value: 'DELETE', label: 'Exclusão' },
];
