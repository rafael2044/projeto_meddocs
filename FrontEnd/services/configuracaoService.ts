import { api } from "@/services/api";
import { Configuracao, ConfiguracaoClinica, ConfiguracaoImpressao, ConfiguracaoUpdate } from "@/types/core/configuracao";
import type { CabecalhoDocumento, CabecalhoDocumentoUpdate } from '@/types/core/configuracao';

type CanalNotificacao = 'email' | 'whatsapp';
type ConfiguracaoNotificacao = { valores: Record<string, string>; credencial_configurada: boolean };

export const configuracaoService = {
  obterCabecalhoDocumento: async (signal?: AbortSignal): Promise<CabecalhoDocumento> => {
    const response = await api.get('/api/v1/configuracoes/cabecalho-documentos/', { signal });
    return response.data;
  },

  atualizarCabecalhoDocumento: async (dados: CabecalhoDocumentoUpdate): Promise<CabecalhoDocumento> => {
    const form = new FormData();
    form.append('nome_instituicao', dados.nome_instituicao);
    for (const lado of ['esquerda', 'direita'] as const) {
      const imagem = dados[`imagem_${lado}`];
      if (imagem) form.append(`imagem_${lado}`, imagem);
      form.append(`remover_imagem_${lado}`, String(!!dados[`remover_imagem_${lado}`]));
    }
    const response = await api.put('/api/v1/configuracoes/cabecalho-documentos/', form);
    return response.data;
  },

  obterImpressao: async (signal?: AbortSignal): Promise<ConfiguracaoImpressao> => {
    const response = await api.get('/api/v1/configuracoes/impressao/', { signal });
    return response.data;
  },

  atualizarImpressao: async (dados: ConfiguracaoImpressao): Promise<ConfiguracaoImpressao> => {
    const response = await api.put('/api/v1/configuracoes/impressao/', dados);
    return response.data;
  },

  obterNotificacao: async (canal: CanalNotificacao, signal: AbortSignal): Promise<ConfiguracaoNotificacao> => {
    const response = await api.get(`/api/v1/configuracoes/notificacoes/${canal}`, { signal });
    return response.data;
  },

  salvarNotificacao: async (canal: CanalNotificacao, valores: Record<string, string>, credencial?: string): Promise<ConfiguracaoNotificacao> => {
    const response = await api.put(`/api/v1/configuracoes/notificacoes/${canal}`, { valores, credencial });
    return response.data;
  },

  obterClinica: async (): Promise<ConfiguracaoClinica> => {
    const response = await api.get("/api/v1/configuracoes/clinica/dados");
    return response.data;
  },

  atualizarClinica: async (dados: ConfiguracaoClinica): Promise<ConfiguracaoClinica> => {
    const response = await api.put("/api/v1/configuracoes/clinica/dados", dados);
    return response.data;
  },

  listar: async (): Promise<Configuracao[]> => {
    const response = await api.get("/api/v1/configuracoes/");
    return response.data;
  },

  obterPorChave: async (chave: string): Promise<Configuracao> => {
    const response = await api.get(`/api/v1/configuracoes/${chave}`);
    return response.data;
  },

  atualizar: async (chave: string, dados: ConfiguracaoUpdate): Promise<Configuracao> => {
    const response = await api.patch(`/api/v1/configuracoes/${chave}`, dados);
    return response.data;
  },

  testarEmail: async (emailDestino: string): Promise<{ mensagem: string; sucesso: boolean }> => {
    const response = await api.post("/api/v1/configuracoes/testar-email", {
      email_destino: emailDestino,
    });
    return response.data;
  },

  testarWhatsApp: async (phone: string): Promise<{ mensagem: string; sucesso: boolean }> => {
    const response = await api.post("/api/v1/configuracoes/testar-whatsapp", {
      phone,
    });
    return response.data;
  },
};
