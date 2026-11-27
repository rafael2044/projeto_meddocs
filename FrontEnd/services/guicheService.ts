import { api } from "@/services/api";
import { Guiche, GuicheCreate, GuicheUpdate } from "@/types/assistencial/guiche";

export const guicheService = {
  criar: async (dados: GuicheCreate): Promise<Guiche> => {
    const response = await api.post("/api/v1/guiches/", dados);
    return response.data;
  },

  listar: async (ativoOnly?: boolean): Promise<Guiche[]> => {
    const params: Record<string, unknown> = {};
    if (ativoOnly !== undefined) params.ativo = ativoOnly;
    const response = await api.get("/api/v1/guiches/", { params });
    return response.data;
  },

  obterPorId: async (id: number): Promise<Guiche> => {
    const response = await api.get(`/api/v1/guiches/${id}`);
    return response.data;
  },

  atualizar: async (id: number, dados: GuicheUpdate): Promise<Guiche> => {
    const response = await api.patch(`/api/v1/guiches/${id}`, dados);
    return response.data;
  },

  excluir: async (id: number): Promise<void> => {
    await api.delete(`/api/v1/guiches/${id}`);
  },
};
