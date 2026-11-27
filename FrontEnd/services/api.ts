import axios from 'axios';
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

function clearLegacyStorage() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(legacyTokenKey);
  localStorage.removeItem(legacyRefreshTokenKey);
  sessionStorage.removeItem(legacyTokenKey);
  sessionStorage.removeItem(legacyRefreshTokenKey);
}

export const getAccessToken = () => accessTokenMemory;

export const clearAccessToken = () => {
  accessTokenMemory = null;
  clearLegacyStorage();
};

export function saveSession(data: AuthResponse) {
  const accessToken = data.access_token || data.access;
  if (accessToken) {
    data.access_token = accessToken;
    accessTokenMemory = accessToken;
  }
  clearLegacyStorage();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auth-session-updated', { detail: data }));
  }
}

let refreshPromise: Promise<AuthResponse> | null = null;
export function refreshSession(): Promise<AuthResponse> {
  if (!refreshPromise) {
    const previousToken = getAccessToken();
    refreshPromise = refreshApi
      .post<AuthResponse>('/api/v1/auth/token/refresh/', {})
      .then(({ data }) => {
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
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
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
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (refreshError) {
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
