import { api } from '@/services/api';
import { Medicamento, MedicamentoCreate, MedicamentoUpdate } from '@/types/estoque/medicamento';
import { PaginatedResponse } from '@/types/core/paginacao';

export const medicamentoService = {
  listar: async (skip: number = 0, limit: number = 10, produto_id?: number, busca?: string, categoria_id?: number, apenas_prescritivos: boolean = false, filtrosTipo?: { tipo_apresentacao?: string; excluir_tipo_apresentacao?: string; is_diluente?: boolean; is_solucao_base?: boolean; para_componente_solucao?: boolean; permite_prescricao_ambulatorial?: boolean }): Promise<PaginatedResponse<Medicamento>> => {
    const response = await api.get('/api/v1/medicamentos/', {
      params: { skip, limit, produto_id, busca, categoria_id, apenas_prescritivos, ...filtrosTipo }
    });
    return response.data;
  },

  getById: async (id: number): Promise<Medicamento> => {
    const response = await api.get(`/api/v1/medicamentos/${id}`);
    return response.data;
  },

  criar: async (dados: MedicamentoCreate): Promise<Medicamento> => {
    const response = await api.post('/api/v1/medicamentos/', dados);
    return response.data;
  },

  update: async (id: number, dados: MedicamentoUpdate): Promise<Medicamento> => {
    const response = await api.patch(`/api/v1/medicamentos/${id}`, dados);
    return response.data;
  }
};
