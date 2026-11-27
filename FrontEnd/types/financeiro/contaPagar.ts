import { Profissional } from '@/types/accounts/profissional';
import { BeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';

export type StatusContaPagar = 'RASCUNHO' | 'PENDENTE' | 'PARCIALMENTE_PAGA' | 'PAGA' | 'CANCELADA';
export type TipoBeneficiario = 'FORNECEDOR' | 'PROFISSIONAL' | 'FUNCIONARIO' | 'ORGAO_PUBLICO' | 'OUTRO';

export interface CadastroFinanceiro { id:number; nome:string; ativo:boolean }
export interface RateioConta { id?:number; centro_custo_id:number; percentual:number; valor?:number; centro_custo?:CadastroFinanceiro }
export interface PagamentoConta { id:number; data_pagamento:string; valor:number; forma_pagamento:string; conta_bancaria?:string; numero_transacao?:string; observacoes?:string; comprovante_nome_original?:string; estornado:boolean; estornado_em?:string; estornado_por_usuario_id?:number; motivo_estorno?:string; pagamento_origem_id?:number; criado_em:string }

export interface ContaPagar {
  id:number;
  descricao:string;
  tipo_beneficiario:TipoBeneficiario;
  fornecedor_id?:number;
  profissional_id?:number;
  beneficiario_id?:number;
  beneficiario_nome?:string;
  beneficiario_documento?:string;
  categoria_id:number;
  centro_custo_id:number;
  nota_fiscal_id?:number;
  boleto_id?:number;
  numero_documento?:string;
  competencia:string;
  data_emissao?:string;
  data_vencimento:string;
  valor_original:number;
  desconto:number;
  juros:number;
  multa:number;
  valor_liquido:number;
  valor_pago:number;
  saldo_aberto:number;
  status:StatusContaPagar;
  observacoes?:string;
  serie_id?:string;
  parcela_numero?:number;
  total_parcelas?:number;
  recorrencia_id?:number;
  categoria:CadastroFinanceiro;
  centro_custo:CadastroFinanceiro;
  profissional?:Pick<Profissional,'id'|'nome'|'cpf'>;
  beneficiario?:BeneficiarioFinanceiro;
  pagamentos:PagamentoConta[];
  rateios:RateioConta[];
  criado_em:string;
}

export interface ContaPagarCreate {
  descricao:string;
  tipo_beneficiario:TipoBeneficiario;
  fornecedor_id?:number;
  profissional_id?:number;
  beneficiario_id?:number;
  beneficiario_nome?:string;
  beneficiario_documento?:string;
  categoria_id:number;
  centro_custo_id:number;
  nota_fiscal_id?:number;
  boleto_id?:number;
  numero_documento?:string;
  competencia:string;
  data_emissao?:string;
  data_vencimento:string;
  valor_original:number;
  desconto:number;
  juros:number;
  multa:number;
  status:StatusContaPagar;
  observacoes?:string;
  quantidade_parcelas:number;
  intervalo_meses:number;
  rateios:RateioConta[];
}
export type ContaPagarUpdate = Partial<Omit<ContaPagarCreate,'quantidade_parcelas'|'intervalo_meses'|'status'|'fornecedor_id'|'profissional_id'|'beneficiario_id'|'nota_fiscal_id'|'boleto_id'>> & {fornecedor_id?:number|null;profissional_id?:number|null;beneficiario_id?:number|null;nota_fiscal_id?:number|null;boleto_id?:number|null};

export interface AuxiliaresFinanceiros { categorias:CadastroFinanceiro[]; centros_custo:CadastroFinanceiro[] }

export interface RecorrenciaFinanceira {
  id:number;
  descricao:string;
  tipo_beneficiario:TipoBeneficiario;
  fornecedor_id?:number;
  profissional_id?:number;
  beneficiario_id?:number;
  beneficiario_nome?:string;
  beneficiario_documento?:string;
  categoria_id:number;
  centro_custo_id:number;
  valor:number;
  data_inicio:string;
  data_fim?:string;
  proxima_competencia:string;
  periodicidade_meses:number;
  dia_vencimento:number;
  reativar_canceladas_automaticamente:boolean;
  ativo:boolean;
  observacoes?:string;
  categoria:CadastroFinanceiro;
  centro_custo:CadastroFinanceiro;
  profissional?:Pick<Profissional,'id'|'nome'|'cpf'>;
  beneficiario?:BeneficiarioFinanceiro;
  criado_em:string;
}
export type RecorrenciaCreate = Omit<RecorrenciaFinanceira,'id'|'proxima_competencia'|'ativo'|'categoria'|'centro_custo'|'profissional'|'criado_em'>;

export interface AlertaRecorrencia {
  recorrencia_id:number;
  descricao:string;
  competencia:string;
  tipo:'RECORRENCIA_ATRASADA'|'CONFIGURACAO_INVALIDA'|string;
  mensagem:string;
}

export interface ExecucaoRecorrencias {
  id:number;
  data_referencia:string;
  status:'EXECUTANDO'|'SUCESSO'|'SEM_ALTERACOES'|'ALERTA'|'PARCIAL'|'FALHA'|string;
  contas_geradas:number;
  contas_reativadas:number;
  quantidade_alertas:number;
  quantidade_falhas:number;
  detalhes?:string;
  iniciado_em:string;
  finalizado_em?:string;
}

export interface ContratoProfissional {
  id:number;
  profissional_id:number;
  data_inicio:string;
  data_fim?:string;
  valor_por_consulta:number;
  incluir_procedimentos:boolean;
  categoria_id:number;
  centro_custo_id:number;
  dia_vencimento:number;
  meses_apos_competencia:number;
  ativo:boolean;
  observacoes?:string;
  profissional:Pick<Profissional,'id'|'nome'|'cpf'>;
  categoria:CadastroFinanceiro;
  centro_custo:CadastroFinanceiro;
  criado_em:string;
}
export type ContratoProfissionalCreate = Omit<ContratoProfissional,'id'|'ativo'|'profissional'|'categoria'|'centro_custo'|'criado_em'>;

export interface ApuracaoContrato {
  id:number;
  contrato_id:number;
  competencia:string;
  periodo_inicio:string;
  periodo_fim:string;
  quantidade_consultas:number;
  quantidade_procedimentos:number;
  valor_unitario:number;
  valor_procedimentos:number;
  valor_bruto:number;
  descontos:number;
  acrescimos:number;
  valor_liquido:number;
  conta_pagar_id:number;
  status_conta:StatusContaPagar;
  criado_em:string;
}
