export interface Configuracao {
  id: number;
  chave: string;
  valor: string;
  descricao?: string;
  atualizado_em?: string;
}

export interface ConfiguracaoUpdate {
  valor: string;
  descricao?: string;
}

export interface TestarEmailRequest {
  email_destino: string;
}

export interface ConfiguracaoClinica {
  tipo_estabelecimento: string;
  tipo_gestao: string;
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  inscricao_estadual: string;
  inscricao_municipal: string;
  cnes: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  telefone: string;
  email: string;
}
