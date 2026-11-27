import { api } from '@/services/api';
import { PrincipioAtivo } from '@/types/estoque/medicamento';

export const principioAtivoService = {
  listar: async (nome?: string): Promise<PrincipioAtivo[]> => {
    const response = await api.get('/api/v1/principios-ativos/', {
      params: { nome }
    });
    return response.data;
  },

  criar: async (dados: { nome: string }): Promise<PrincipioAtivo> => {
    const response = await api.post('/api/v1/principios-ativos/', dados);
    return response.data;
  }
};
