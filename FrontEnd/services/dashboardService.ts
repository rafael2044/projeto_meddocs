import { api } from '@/services/api';
import { DashboardData } from '@/types/core/dashboard';
import { DashboardFinanceiro } from '@/types/financeiro/dashboardFinanceiro';

export const dashboardService = {

  obterStatsAdmin: async (): Promise<DashboardData> => {
    const response = await api.get('/api/v1/dashboard/admin');
    return response.data;
  },

  obterStatsRecepcao: async (): Promise<DashboardData> => {
    const response = await api.get('/api/v1/dashboard/recepcao');
    return response.data;
  },
  obterStatsProfissional: async (): Promise<DashboardData> => {
    const response = await api.get('/api/v1/dashboard/profissional');
    return response.data;
  },

  obterStatsTriagem: async (): Promise<DashboardData> => {
    const response = await api.get('/api/v1/dashboard/triagem');
    return response.data;
  },
  obterStatsInternacao: async (): Promise<DashboardData> => {
    const response = await api.get('/api/v1/dashboard/internacao');
    return response.data;
  },

  obterStatsEstoque: async (): Promise<DashboardData> => {
    const response = await api.get('/api/v1/dashboard/estoque');
    return response.data;
  },

  obterStatsComercial: async (): Promise<DashboardData> => {
    const response = await api.get('/api/v1/dashboard/financeiro');
    return response.data;
  },

  obterGestaoFinanceira: async (): Promise<DashboardFinanceiro> => {
    const response = await api.get('/api/v1/dashboard/financeiro/gestao');
    return response.data;
  },

};
