import { api, getAccessToken, refreshSession, iniciarTrocaCargo } from './api';
import { AuthResponse } from '@/types/accounts/auth';

export const authService = {
  login: async (identificador: string, password: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/api/v1/auth/token/', {
      identificador,
      password,
    });
    return data;
  },
  trocarCargo: async (roleId: number): Promise<AuthResponse> => {
    await iniciarTrocaCargo();
    const { data } = await api.post<AuthResponse>('/api/v1/auth/trocar-cargo/', { role_id: roleId });
    return data;
  },
  session: async (): Promise<AuthResponse> => {
    const { data } = await api.get<AuthResponse>('/api/v1/auth/session/');
    return {
      ...data,
      access_token: data.access_token || getAccessToken() || '',
    };
  },
  definePassword: async (senha: string): Promise<void> => {
    await api.post('/api/v1/auth/definir-senha/', { senha });
  },
  logout: async (): Promise<void> => {
    await api.post('/api/v1/auth/token/blacklist/', {});
  },
  refresh: refreshSession,
};
