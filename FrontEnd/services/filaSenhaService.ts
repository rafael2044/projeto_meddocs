import { api } from "@/services/api";
import {
  FilaSenha,
  FilaSenhaCreate,
  FilaSenhaChamar,
  TipoSenha,
} from "@/types/assistencial/filaSenha";

export const filaSenhaService = {
  criar: async (dados: FilaSenhaCreate): Promise<FilaSenha> => {
    const response = await api.post("/api/v1/filas-senhas/", dados);
    return response.data;
  },

  listar: async (tipo?: TipoSenha, statusFiltro?: string): Promise<FilaSenha[]> => {
    const params: Record<string, unknown> = {};
    if (tipo) params.tipo = tipo;
    if (statusFiltro) params.status = statusFiltro;
    const response = await api.get("/api/v1/filas-senhas/", { params });
    return response.data;
  },

  obterPorId: async (id: number): Promise<FilaSenha> => {
    const response = await api.get(`/api/v1/filas-senhas/${id}`);
    return response.data;
  },

  chamar: async (id: number, dados: FilaSenhaChamar): Promise<FilaSenha> => {
    const response = await api.patch(`/api/v1/filas-senhas/${id}/chamar`, dados);
    return response.data;
  },

  cancelar: async (id: number): Promise<FilaSenha> => {
    const response = await api.patch(`/api/v1/filas-senhas/${id}/cancelar`);
    return response.data;
  },

  resetar: async (): Promise<{ mensagem: string; canceladas: number }> => {
    const response = await api.post("/api/v1/filas-senhas/resetar");
    return response.data;
  },
};
