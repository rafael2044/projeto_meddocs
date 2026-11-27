export type TipoBeneficiarioFinanceiro = 'FUNCIONARIO' | 'ORGAO_PUBLICO' | 'PRESTADOR' | 'CONCESSIONARIA' | 'OUTRO';

export interface BeneficiarioFinanceiro {
  id: number;
  nome: string;
  documento?: string;
  tipo: TipoBeneficiarioFinanceiro;
  telefone?: string;
  email?: string;
  observacoes?: string;
  ativo: boolean;
  criado_em: string;
  atualizado_em?: string;
}

export type BeneficiarioFinanceiroCreate = Omit<BeneficiarioFinanceiro, 'id' | 'ativo' | 'criado_em' | 'atualizado_em'>;
export type BeneficiarioFinanceiroUpdate = Partial<BeneficiarioFinanceiroCreate> & { ativo?: boolean };
