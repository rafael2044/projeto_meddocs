import axios from 'axios';

interface ViaCepResponse {
  erro?: boolean | string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

export interface EnderecoViaCep {
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export const cepService = {
  async consultar(cep: string, signal: AbortSignal): Promise<EnderecoViaCep | null> {
    if (!/^[0-9]{8}$/.test(cep)) throw new Error('O CEP deve conter 8 dígitos.');
    // Consulta externa independente do cliente autenticado da API hospitalar.
    const { data } = await axios.get<ViaCepResponse>(`https://viacep.com.br/ws/${cep}/json/`, {
      signal,
      timeout: 8000,
      withCredentials: false,
    });
    if (data.erro === true || data.erro === 'true') return null;
    if (typeof data.localidade !== 'string' || typeof data.uf !== 'string') {
      throw new Error('Resposta inválida do ViaCEP.');
    }
    return {
      endereco: data.logradouro || '',
      bairro: data.bairro || '',
      cidade: data.localidade,
      uf: data.uf,
    };
  },
};
