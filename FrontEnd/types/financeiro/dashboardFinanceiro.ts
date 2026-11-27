import { StatusContaPagar } from '@/types/financeiro/contaPagar';

export interface FluxoFinanceiroMensal {
  competencia: string;
  previsto: number;
  pago: number;
}

export interface DespesaPorCategoria {
  categoria: string;
  valor: number;
}

export interface ContaPrioritaria {
  id: number;
  descricao: string;
  beneficiario: string;
  categoria: string;
  data_vencimento: string;
  saldo: number;
  status: StatusContaPagar;
  vencida: boolean;
}

export interface DashboardFinanceiro {
  referencia: string;
  saldo_aberto: number;
  valor_vencido: number;
  quantidade_vencida: number;
  pago_no_mes: number;
  valor_proximos_7_dias: number;
  quantidade_proximos_7_dias: number;
  fluxo_mensal: FluxoFinanceiroMensal[];
  despesas_por_categoria: DespesaPorCategoria[];
  proximas_contas: ContaPrioritaria[];
  documentos: {
    notas_fiscais_no_mes: number;
    valor_notas_no_mes: number;
    boletos_abertos: number;
    boletos_vencidos: number;
  };
}
