import { Fornecedor } from '@/types/estoque/fornecedor';
import { BeneficiarioFinanceiro } from './beneficiarioFinanceiro';

export type StatusNotaFiscal = 'PENDENTE'|'RECEBIDA'|'PAGA'|'CANCELADA';
export type StatusBoleto = 'PENDENTE'|'PAGO'|'VENCIDO'|'CANCELADO';
export interface TipoMaterialNota { id:number; nome:string; ativo:boolean }

export interface NotaFiscal { id:number; numero:string; serie?:string; chave_acesso?:string; modelo?:string; fornecedor_id?:number; fornecedor?:Fornecedor; emitente_nome:string; emitente_cnpj_cpf?:string; destinatario_nome?:string; destinatario_cnpj_cpf?:string; tipo_material_id?:number; tipo_material?:TipoMaterialNota; data_emissao:string; data_entrada?:string; valor_produtos:number; valor_frete:number; valor_desconto:number; valor_impostos:number; valor_total:number; status:StatusNotaFiscal; observacoes?:string; anexo_nome_original?:string; quantidade_boletos:number; boletos?:Boleto[]; criado_em:string }
export type NotaFiscalCreate = Omit<NotaFiscal,'id'|'fornecedor'|'quantidade_boletos'|'boletos'|'anexo_nome_original'|'criado_em'>;

export interface Boleto { id:number; nota_fiscal_id?:number; nota_fiscal?:Pick<NotaFiscal,'id'|'numero'|'serie'>; fornecedor_id?:number; fornecedor?:Fornecedor; beneficiario_id?:number; beneficiario?:BeneficiarioFinanceiro; numero_documento:string; nosso_numero?:string; linha_digitavel?:string; codigo_barras?:string; beneficiario_nome:string; beneficiario_cnpj_cpf?:string; data_emissao?:string; data_vencimento:string; valor:number; status:StatusBoleto; data_pagamento?:string; valor_pago?:number; juros:number; multa:number; desconto:number; observacoes?:string; anexo_nome_original?:string; comprovante_nome_original?:string; criado_em:string }
export type BoletoCreate = Omit<Boleto,'id'|'fornecedor'|'nota_fiscal'|'anexo_nome_original'|'criado_em'> & { gerar_conta_pagar?:boolean; categoria_despesa_id?:number; centro_custo_id?:number; competencia?:string };
