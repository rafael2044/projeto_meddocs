import { api } from '@/services/api';

import { 
  Hemocomponente, 
  HemocomponenteCreate, 
  HemocomponenteUpdate, 
  HemocomponentePaginatedResponse,
  HemocomponenteFiltros
} from '@/types/internacao/hemocomponente';

export const hemocomponenteService = {
  
  listar: async (
    skip: number, 
    limit: number, 
    filtros?: HemocomponenteFiltros
  ): Promise<HemocomponentePaginatedResponse> => {
    
    const params = new URLSearchParams({ 
      skip: skip.toString(), 
      limit: limit.toString() 
    });
    
    // Adiciona os parâmetros apenas se eles existirem e não forem vazios
    if (filtros?.codigo) params.append('codigo', filtros.codigo);
    if (filtros?.descricao) params.append('descricao', filtros.descricao);
    if (filtros?.tipo && filtros.tipo !== 'all') params.append('tipo', filtros.tipo);
    if (filtros?.ativo !== undefined) params.append('ativo', filtros.ativo.toString());
    
    const { data } = await api.get<HemocomponentePaginatedResponse>('/api/v1/banco-sangue/hemocomponente/', { params });
    return data;
  },

  criar: async (payload: HemocomponenteCreate): Promise<Hemocomponente> => {
    const { data } = await api.post<Hemocomponente>('/api/v1/banco-sangue/hemocomponente/', payload);
    return data;
  },

  update: async (id: number, payload: HemocomponenteUpdate): Promise<Hemocomponente> => {
    const { data } = await api.patch<Hemocomponente>(`/api/v1/banco-sangue/hemocomponente/${id}`, payload);
    return data;
  },

  excluir: async (id: number): Promise<void> => {
    const { data } = await api.delete(`/api/v1/banco-sangue/hemocomponente/${id}`);
    return data;
  }
};