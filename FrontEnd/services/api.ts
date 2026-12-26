import axios, { CanceledError } from 'axios';
import { jwtDecode } from 'jwt-decode';
import { AuthResponse, JWTPayload } from '@/types/accounts/auth';

const options = {
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  withCredentials: true,
};
export const refreshApi = axios.create(options);
export const api = axios.create(options);

const legacyTokenKey = 'clinica.token';
const legacyRefreshTokenKey = 'clinica.refresh_token';

// Access token mantido exclusivamente em memória (não exposto em localStorage/sessionStorage).
// O refresh token fica em cookie HttpOnly gerenciado pela API Django.
let accessTokenMemory: string | null = null;
let sessionEpoch = 0;

function clearLegacyStorage() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(legacyTokenKey);
  localStorage.removeItem(legacyRefreshTokenKey);
  sessionStorage.removeItem(legacyTokenKey);
  sessionStorage.removeItem(legacyRefreshTokenKey);
}

export const getAccessToken = () => accessTokenMemory;

export const clearAccessToken = () => {
  sessionEpoch++;
  accessTokenMemory = null;
  clearLegacyStorage();
};

export function saveSession(data: AuthResponse) {
  const accessToken = data.access_token || data.access;
  if (accessToken) {
    if (accessTokenMemory) {
      try {
        const anterior = jwtDecode<JWTPayload>(accessTokenMemory);
        const proximo = jwtDecode<JWTPayload>(accessToken);
        if (anterior.sid !== proximo.sid || anterior.sv !== proximo.sv || anterior.role_id !== proximo.role_id) sessionEpoch++;
      } catch { sessionEpoch++; }
    }
    data.access_token = accessToken;
    accessTokenMemory = accessToken;
  }
  clearLegacyStorage();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth-session-updated', { detail: data }));
  }
}

export async function iniciarTrocaCargo() {
  if (refreshPromise) await refreshPromise;
  sessionEpoch++;
}

let refreshPromise: Promise<AuthResponse> | null = null;
export function refreshSession(): Promise<AuthResponse> {
  if (!refreshPromise) {
    const previousToken = getAccessToken();
    const epoch = sessionEpoch;
    refreshPromise = refreshApi
      .post<AuthResponse>('/api/v1/auth/token/refresh/', {})
      .then(({ data }) => {
        if (epoch !== sessionEpoch) throw new CanceledError('Sessão atualizada.');
        const nextAccessToken = data.access_token || data.access || '';
        if (previousToken && nextAccessToken) {
          const previous = jwtDecode<JWTPayload>(previousToken);
          const next = jwtDecode<JWTPayload>(nextAccessToken);
          if ((previous.sub || String(previous.user_id)) !== (next.sub || String(next.user_id))) {
            throw new Error('A sessão mudou em outra aba. Entre novamente para continuar.');
          }
        }
        saveSession(data);
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.request.use((config) => {
  (config as typeof config & { _sessionEpoch: number })._sessionEpoch = sessionEpoch;
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => {
    if ((response.config as typeof response.config & { _sessionEpoch?: number })._sessionEpoch !== sessionEpoch) throw new CanceledError('Sessão atualizada.');
    return response;
  },
  async (error) => {
    const original = error.config;
    if (original && original._sessionEpoch !== sessionEpoch) return Promise.reject(new CanceledError('Sessão atualizada.'));
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !['/auth/token', '/auth/login', '/auth/logout', '/auth/definir-senha'].some((path) =>
        original.url?.includes(path)
      )
    ) {
      original._retry = true;
      try {
        const data = await refreshSession();
        const accessToken = data.access_token || data.access;
        const anterior = String(original.headers?.Authorization || '').replace(/^Bearer /, '');
        if (anterior && accessToken) {
          const antes = jwtDecode<JWTPayload>(anterior);
          const depois = jwtDecode<JWTPayload>(accessToken);
          if (antes.sid !== depois.sid || antes.sv !== depois.sv || antes.role_id !== depois.role_id) throw new CanceledError('O cargo da sessão foi atualizado.');
        }
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (refreshError) {
        if (axios.isCancel(refreshError)) return Promise.reject(refreshError);
        clearAccessToken();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('session-expired'));
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);
