import { api } from '@/services/api';
import type { AtributoLeito, Quarto, StatusLeitoCadastro, TipoLeitoCadastro } from '@/types/internacao/leito';
import type { PaginatedResponse } from '@/types/core/paginacao';

export type EnfermariaCatalogoLeito = { id: number; nome: string };
type QuartoCatalogo = Quarto & { enfermaria: EnfermariaCatalogoLeito };

function servicoCatalogo<Registro, Dados>(recurso: string) {
  const rota = `/api/v1/${recurso}/`;
  return {
    async listar(skip: number, limit: number, nome?: string, ativo?: boolean) {
      const { data } = await api.get<PaginatedResponse<Registro>>(rota, { params: { skip, limit, nome, ativo } });
      return data;
    },
    async salvar(dados: Dados, id?: number) {
      if (id === undefined) await api.post(rota, dados);
      else await api.put(`${rota}${id}`, dados);
    },
    async excluir(id: number) {
      await api.delete(`${rota}${id}`);
    },
  };
}

export const catalogoLeitoService = {
  tipos: servicoCatalogo<TipoLeitoCadastro, Pick<TipoLeitoCadastro, 'descricao' | 'status'>>('tipos-leito'),
  status: servicoCatalogo<StatusLeitoCadastro, Pick<StatusLeitoCadastro, 'descricao' | 'bloqueia_leito' | 'status'>>('status-leito'),
  atributos: servicoCatalogo<AtributoLeito, Pick<AtributoLeito, 'nome' | 'descricao' | 'status'>>('atributos-leito'),
  quartos: servicoCatalogo<QuartoCatalogo, Omit<Quarto, 'id'>>('quartos'),
  async enfermarias(signal: AbortSignal) {
    const { data } = await api.get<EnfermariaCatalogoLeito[]>('/api/v1/quartos/enfermarias', { signal });
    return data;
  },
};
