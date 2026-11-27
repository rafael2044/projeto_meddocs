import { api } from './api';
import { PaginatedResponse } from '@/types/core/paginacao';
import { AlertaRecorrencia, ApuracaoContrato, AuxiliaresFinanceiros, ContaPagar, ContaPagarCreate, ContaPagarUpdate, ContratoProfissional, ContratoProfissionalCreate, ExecucaoRecorrencias, RecorrenciaCreate, RecorrenciaFinanceira } from '@/types/financeiro/contaPagar';

export const contaPagarService = {
  list: async(params:Record<string,unknown>={}):Promise<PaginatedResponse<ContaPagar>> => (await api.get('/api/v1/contas-pagar/',{params})).data,
  get: async(id:number):Promise<ContaPagar> => (await api.get(`/api/v1/contas-pagar/${id}`)).data,
  auxiliaries: async(incluirInativos=false):Promise<AuxiliaresFinanceiros> => (await api.get('/api/v1/contas-pagar/auxiliares',{params:{incluir_inativos:incluirInativos}})).data,
  createCategory: async(nome:string) => (await api.post('/api/v1/contas-pagar/categorias',{nome})).data,
  createCostCenter: async(nome:string) => (await api.post('/api/v1/contas-pagar/centros-custo',{nome})).data,
  updateCategory: async(id:number,data:{nome?:string;ativo?:boolean}) => (await api.put(`/api/v1/contas-pagar/categorias/${id}`,data)).data,
  updateCostCenter: async(id:number,data:{nome?:string;ativo?:boolean}) => (await api.put(`/api/v1/contas-pagar/centros-custo/${id}`,data)).data,
  create: async(data:ContaPagarCreate):Promise<ContaPagar> => (await api.post('/api/v1/contas-pagar/',data)).data,
  update: async(id:number,data:ContaPagarUpdate):Promise<ContaPagar> => (await api.put(`/api/v1/contas-pagar/${id}`,data)).data,
  cancel: async(id:number):Promise<ContaPagar> => (await api.patch(`/api/v1/contas-pagar/${id}/cancelar`)).data,
  remove: async(id:number):Promise<void> => { await api.delete(`/api/v1/contas-pagar/${id}`); },
  pay: async(id:number,payload:Record<string,unknown>,receipt?:File):Promise<ContaPagar> => { const data=new FormData(); data.append('payload',JSON.stringify(payload)); if(receipt)data.append('comprovante',receipt); return (await api.post(`/api/v1/contas-pagar/${id}/pagamentos`,data,{headers:{'Content-Type':'multipart/form-data'}})).data; },
  reversePayment: async(contaId:number,pagamentoId:number,motivo:string):Promise<ContaPagar> => (await api.post(`/api/v1/contas-pagar/${contaId}/pagamentos/${pagamentoId}/estornar`,{motivo})).data,
  correctPayment: async(contaId:number,pagamentoId:number,payload:Record<string,unknown>,receipt?:File):Promise<ContaPagar> => { const data=new FormData(); data.append('payload',JSON.stringify(payload)); if(receipt)data.append('comprovante',receipt); return (await api.post(`/api/v1/contas-pagar/${contaId}/pagamentos/${pagamentoId}/corrigir`,data,{headers:{'Content-Type':'multipart/form-data'}})).data; },
  printPaymentReceipt: async(contaId:number,pagamentoId:number):Promise<void> => {
    const printWindow=window.open('about:blank','_blank');
    if(!printWindow)throw new Error('O navegador bloqueou a janela de impressão.');
    try{
      const response=await api.get(`/api/v1/contas-pagar/${contaId}/pagamentos/${pagamentoId}/comprovante`,{responseType:'blob'});
      const url=URL.createObjectURL(response.data);
      printWindow.addEventListener('load',()=>{printWindow.focus();printWindow.print();window.setTimeout(()=>URL.revokeObjectURL(url),60000)},{once:true});
      printWindow.location.replace(url);
    }catch(error){
      printWindow.close();
      throw error;
    }
  },
  listRecurrences: async(ativo?:boolean):Promise<RecorrenciaFinanceira[]> => (await api.get('/api/v1/contas-pagar/recorrencias/',{params:{ativo}})).data,
  createRecurrence: async(data:RecorrenciaCreate):Promise<RecorrenciaFinanceira> => (await api.post('/api/v1/contas-pagar/recorrencias/',data)).data,
  updateRecurrence: async(id:number,data:Partial<Omit<RecorrenciaCreate,'data_fim'|'fornecedor_id'|'profissional_id'>>&{data_fim?:string|null;fornecedor_id?:number|null;profissional_id?:number|null;ativo?:boolean}):Promise<RecorrenciaFinanceira> => (await api.patch(`/api/v1/contas-pagar/recorrencias/${id}`,data)).data,
  setRecurrenceStatus: async(id:number,ativo:boolean):Promise<RecorrenciaFinanceira> => (await api.patch(`/api/v1/contas-pagar/recorrencias/${id}/status`,undefined,{params:{ativo}})).data,
  generateRecurrences: async(ate_competencia:string,reativar_canceladas=false):Promise<{geradas:number;contas_geradas:number;contas_reativadas:number;ate_competencia:string}> => (await api.post('/api/v1/contas-pagar/recorrencias/gerar',{ate_competencia,reativar_canceladas})).data,
  listRecurrenceAlerts: async():Promise<AlertaRecorrencia[]> => (await api.get('/api/v1/contas-pagar/recorrencias/alertas')).data,
  listRecurrenceExecutions: async(limite=15):Promise<ExecucaoRecorrencias[]> => (await api.get('/api/v1/contas-pagar/recorrencias/execucoes',{params:{limite}})).data,
  runAutomaticRecurrences: async(forcar=false) => (await api.post('/api/v1/contas-pagar/recorrencias/executar-automatico',undefined,{params:{forcar}})).data,
  listProfessionalContracts: async(ativo?:boolean):Promise<ContratoProfissional[]> => (await api.get('/api/v1/contas-pagar/contratos-profissionais/',{params:{ativo}})).data,
  createProfessionalContract: async(data:ContratoProfissionalCreate):Promise<ContratoProfissional> => (await api.post('/api/v1/contas-pagar/contratos-profissionais/',data)).data,
  updateProfessionalContract: async(id:number,data:Partial<Omit<ContratoProfissionalCreate,'data_fim'>>&{data_fim?:string|null;ativo?:boolean}):Promise<ContratoProfissional> => (await api.patch(`/api/v1/contas-pagar/contratos-profissionais/${id}`,data)).data,
  listContractCalculations: async(id:number):Promise<ApuracaoContrato[]> => (await api.get(`/api/v1/contas-pagar/contratos-profissionais/${id}/apuracoes`)).data,
  calculateProfessionalContract: async(id:number,data:{competencia:string;descontos:number;acrescimos:number}):Promise<ApuracaoContrato> => (await api.post(`/api/v1/contas-pagar/contratos-profissionais/${id}/apuracoes`,data)).data,
  cancelContractCalculation: async(contractId:number,calculationId:number):Promise<ApuracaoContrato> => (await api.patch(`/api/v1/contas-pagar/contratos-profissionais/${contractId}/apuracoes/${calculationId}/cancelar`)).data,
};
