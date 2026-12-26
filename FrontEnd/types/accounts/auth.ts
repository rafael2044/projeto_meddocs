import { Profissional } from "./profissional";

export interface Permissao {
  id: number;
  nome: string;
  descricao: string;
  ativo: boolean;
}

export interface PermissaoFormData {
  nome: string;
  descricao?: string;
  ativo?: boolean;
}

export interface Role {
  id: number;
  nome: string;
  descricao: string;
  permissoes: Permissao[];
}

export interface RoleCreate {
  nome: string;
  descricao?: string;
}

export interface RoleUpdate {
  nome?: string;
  descricao?: string;
}

export interface CargoVinculado { id: number; nome: string; }

export interface Usuario {
  roles?: CargoVinculado[];
  id: number;
  nome: string;
  cpf: string;
  email: string;
  role_id: number;
  todas_permissoes: string[];
  permissoes_diretas: Permissao[];
  permissoes_negadas?: Permissao[];
  ativo: boolean;
  profissional_id?: number;
  profissional?: Profissional;
  role: Role;
}

export interface UsuarioFormData {
  roles_ids?: number[];
  nome: string;
  cpf: string;
  email: string;
  role_id: number;
  ativo: boolean;
  password?: string;
  profissional_id: number | null;
}

export interface User {
  roles?: CargoVinculado[];
  role_principal_id?: number;
  id?: number;
  nome: string;
  cpf?: string;
  email?: string;
  role_id: number;
  role_nome: string;
}

export interface AuthResponse {
  access?: string;
  refresh?: string;
  access_token: string;
  token_type: string;
  requires_password_change?: boolean;
  permissions: string[];
  user?: User;
}

export interface JWTPayload {
  sid?: string;
  sv?: number;
  nome: string;
  sub: string;
  user_id?: number;
  role_id: number;
  role_nome: string;
  tv?: number;
  exp: number;
}
