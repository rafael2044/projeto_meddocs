export enum TipoSenha {
  ATENDIMENTO = 'ATENDIMENTO',
  EXAME = 'EXAME',
}

export enum TipoSenhaPrioridade {
  NORMAL = 'NORMAL',
  PREFERENCIAL = 'PREFERENCIAL',
}

export enum StatusSenha {
  AGUARDANDO = 'AGUARDANDO',
  CHAMADA = 'CHAMADA',
  ATENDIDA = 'ATENDIDA',
  CANCELADA = 'CANCELADA',
}

export interface GuicheSimples {
  id: number;
  nome: string;
}

export interface FilaSenha {
  id: number;
  codigo: string;
  tipo: TipoSenha;
  tipo_senha: TipoSenhaPrioridade;
  status: StatusSenha;
  local?: string;
  guiche_id?: number;
  chamada_por_id?: number;
  chamada_em?: string;
  atendimento_id?: number;
  ficha_exame_id?: number;
  criado_em: string;
  atualizado_em?: string;
  guiche?: GuicheSimples;
}

export interface FilaSenhaCreate {
  tipo: TipoSenha;
  tipo_senha: TipoSenhaPrioridade;
}

export interface FilaSenhaChamar {
  guiche_id: number;
}
