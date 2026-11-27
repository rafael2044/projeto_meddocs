import { api } from './api';
import { PaginatedResponse } from '@/types/core/paginacao';
import { Boleto, BoletoCreate, NotaFiscal, NotaFiscalCreate } from '@/types/financeiro/financeiroDocumento';

async function upload(path:string,file:File){const data=new FormData();data.append('arquivo',file);return (await api.post(path,data,{headers:{'Content-Type':'multipart/form-data'}})).data}
async function download(path:string,name:string){const response=await api.get(path,{responseType:'blob'});const url=URL.createObjectURL(response.data);const link=document.createElement('a');link.href=url;link.download=name;link.click();URL.revokeObjectURL(url)}
async function preview(path:string){const response=await api.get(path,{responseType:'blob'});const url=URL.createObjectURL(response.data);window.open(url,'_blank','noopener,noreferrer');window.setTimeout(()=>URL.revokeObjectURL(url),60000)}

export const notaFiscalService={
  list:async(params:Record<string,unknown>={}):Promise<PaginatedResponse<NotaFiscal>>=>(await api.get('/api/v1/notas-fiscais/',{params})).data,
  get:async(id:number):Promise<NotaFiscal>=>(await api.get(`/api/v1/notas-fiscais/${id}`)).data,
  create:async(data:NotaFiscalCreate):Promise<NotaFiscal>=>(await api.post('/api/v1/notas-fiscais/',data)).data,
  update:async(id:number,data:Partial<NotaFiscalCreate>):Promise<NotaFiscal>=>(await api.put(`/api/v1/notas-fiscais/${id}`,data)).data,
  cancel:async(id:number):Promise<NotaFiscal>=>(await api.patch(`/api/v1/notas-fiscais/${id}/cancelar`)).data,
  remove:async(id:number)=>api.delete(`/api/v1/notas-fiscais/${id}`),
  upload:async(id:number,file:File):Promise<NotaFiscal>=>upload(`/api/v1/notas-fiscais/${id}/anexo`,file),
  download:(id:number,name:string)=>download(`/api/v1/notas-fiscais/${id}/anexo`,name),
  listMaterialTypes:async(incluirInativos=false)=>(await api.get('/api/v1/notas-fiscais/tipos-material/',{params:{incluir_inativos:incluirInativos}})).data,
  createMaterialType:async(nome:string)=>(await api.post('/api/v1/notas-fiscais/tipos-material/',{nome})).data,
  updateMaterialType:async(id:number,data:{nome?:string;ativo?:boolean})=>(await api.put(`/api/v1/notas-fiscais/tipos-material/${id}`,data)).data,
};
export const boletoService={
  list:async(params:Record<string,unknown>={}):Promise<PaginatedResponse<Boleto>>=>(await api.get('/api/v1/boletos/',{params})).data,
  get:async(id:number):Promise<Boleto>=>(await api.get(`/api/v1/boletos/${id}`)).data,
  create:async(data:BoletoCreate):Promise<Boleto>=>(await api.post('/api/v1/boletos/',data)).data,
  update:async(id:number,data:Partial<BoletoCreate>):Promise<Boleto>=>(await api.put(`/api/v1/boletos/${id}`,data)).data,
  cancel:async(id:number):Promise<Boleto>=>(await api.patch(`/api/v1/boletos/${id}/cancelar`)).data,
  remove:async(id:number)=>api.delete(`/api/v1/boletos/${id}`),
  upload:async(id:number,file:File):Promise<Boleto>=>upload(`/api/v1/boletos/${id}/anexo`,file),
  uploadReceipt:async(id:number,file:File):Promise<Boleto>=>upload(`/api/v1/boletos/${id}/comprovante`,file),
  download:(id:number,name:string)=>download(`/api/v1/boletos/${id}/anexo`,name),
  preview:(id:number)=>preview(`/api/v1/boletos/${id}/anexo`),
  downloadReceipt:(id:number,name:string)=>download(`/api/v1/boletos/${id}/comprovante`,name),
  previewReceipt:(id:number)=>preview(`/api/v1/boletos/${id}/comprovante`),
};
