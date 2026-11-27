import { api } from '@/services/api';
import { PaginatedResponse } from '@/types/core/paginacao';

export interface DietaCadastro {
  tipo: 'ORAL' | 'ENTERAL';
}

export interface DietaCatalogo {
  produto_id: number;
  nome: string;
  unidade_dispensacao: string;
  ativo: boolean;
  status_cadastro: 'PENDENTE' | 'COMPLETO';
  dieta: DietaCadastro | null;
}

export interface TipoDietaMedica {
  id: number;
  nome: string;
  ativo: boolean;
}

export const dietaService = {
  async listar(skip: number, limit: number, busca: string) {
    const { data } = await api.get<PaginatedResponse<DietaCatalogo>>('/api/v1/dietas/', {
      params: { skip, limit, busca },
    });
    return data;
  },

  async listarTipos(skip: number, limit: number, busca: string, gerenciar = false) {
    const rota = gerenciar ? '/api/v1/dietas/tipos/gerenciar' : '/api/v1/dietas/tipos';
    const { data } = await api.get<PaginatedResponse<TipoDietaMedica>>(rota, { params: { skip, limit, busca } });
    return data;
  },

  async salvarTipo(ficha: Omit<TipoDietaMedica, 'id'>, id?: number) {
    const { data } = id
      ? await api.put<TipoDietaMedica>(`/api/v1/dietas/tipos/${id}`, ficha)
      : await api.post<TipoDietaMedica>('/api/v1/dietas/tipos', ficha);
    return data;
  },

  async salvar(produtoId: number, ficha: DietaCadastro) {
    const { data } = await api.put<DietaCatalogo>(`/api/v1/dietas/${produtoId}`, ficha);
    return data;
  },
};
