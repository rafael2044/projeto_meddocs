import { api } from '@/services/api';
import type { PaginatedResponse } from '@/types/core/paginacao';

export interface FormaFarmaceutica {
  id: number;
  nome: string;
  permite_reconstituicao: boolean;
  ativo: boolean;
}

const url = '/api/v1/formas-farmaceuticas';

export const formaFarmaceuticaService = {
  listar: async (skip: number, limit: number, nome?: string, ativo?: boolean, ordering?: string) =>
    (await api.get<PaginatedResponse<FormaFarmaceutica>>(`${url}/`, { params: { skip, limit, nome, ativo, ordering: ordering || undefined } })).data,
  criar: async (dados: Pick<FormaFarmaceutica, 'nome' | 'permite_reconstituicao'>) =>
    (await api.post<FormaFarmaceutica>(`${url}/`, dados)).data,
  atualizar: async (id: number, dados: Partial<Omit<FormaFarmaceutica, 'id'>>) =>
    (await api.patch<FormaFarmaceutica>(`${url}/${id}`, dados)).data,
  excluir: async (id: number) => { await api.delete(`${url}/${id}`); },
};
