import { api } from '@/services/api';
import { BeneficiarioFinanceiro, BeneficiarioFinanceiroCreate, BeneficiarioFinanceiroUpdate } from '@/types/financeiro/beneficiarioFinanceiro';

export const beneficiarioFinanceiroService = {
  list: async (incluirInativos = false, busca?: string, ordering?: string): Promise<BeneficiarioFinanceiro[]> =>
    (await api.get('/api/v1/beneficiarios-financeiros/', { params: { incluir_inativos: incluirInativos, busca, ordering: ordering || undefined } })).data,
  create: async (data: BeneficiarioFinanceiroCreate): Promise<BeneficiarioFinanceiro> =>
    (await api.post('/api/v1/beneficiarios-financeiros/', data)).data,
  update: async (id: number, data: BeneficiarioFinanceiroUpdate): Promise<BeneficiarioFinanceiro> =>
    (await api.patch(`/api/v1/beneficiarios-financeiros/${id}`, data)).data,
};
