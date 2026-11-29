import { api } from '@/services/api';

export const cadastrosInternacao = {
  procedencia: 'Procedências',
  carater: 'Caráter da internação',
  clinica: 'Clínicas de atendimento',
  vinculo: 'Vínculos do acompanhante',
};

export type TipoCadastroInternacao = keyof typeof cadastrosInternacao;
export type TipoBuscaInternacao = 'procedimento' | 'cid' | 'medico' | 'especialidade';
export type ReferenciaInternacao = { id: number; nome: string; codigo?: string; descricao?: string };
export type OpcaoInternacao = ReferenciaInternacao & { ativo: boolean };

const base = '/api/v1/internacoes';

export const admissaoService = {
  async listar(tipo: TipoCadastroInternacao, gerenciar = false): Promise<OpcaoInternacao[]> {
    return (await api.get(`${base}/${gerenciar ? 'cadastros' : 'opcoes'}/${tipo}`)).data;
  },

  async salvar(tipo: TipoCadastroInternacao, dados: Omit<OpcaoInternacao, 'id'>, id?: number) {
    const url = `${base}/cadastros/${tipo}`;
    if (id === undefined) await api.post(url, dados);
    else await api.put(`${url}/${id}`, dados);
  },

  async buscar(tipo: TipoBuscaInternacao, busca: string, signal: AbortSignal): Promise<ReferenciaInternacao[]> {
    return (await api.get(`${base}/busca/${tipo}`, { params: { busca }, signal })).data;
  },
};
