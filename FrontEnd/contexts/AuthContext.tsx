'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { findNavigationContext } from '@/config/navigation';
import { usePathname, useRouter } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';
import { authService } from '@/services/authService';
import { clearAccessToken, getAccessToken, saveSession } from '@/services/api';
import { AuthResponse, JWTPayload, User } from '@/types/accounts/auth';
import { SessionExpiredModal } from '@/components/SessionExpiredModal';

const ADMIN_ROLE_NAMES = new Set(['ADMINISTRADOR', 'SUPERADMIN']);

type AuthContextType = {
  isAuthenticated: boolean;
  isAdmin: boolean;
  identityNome: string | null;
  user: User | null;
  permissions: string[];
  hasPermission: (permission: string) => boolean;
  hasPermissions: (required: string[], matchAll?: boolean) => boolean;
  requiresPasswordChange: boolean;
  definePassword: (password: string) => Promise<void>;
  isLoading: boolean;
  isSessionExpired: boolean;
  signIn: (identificador: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  trocarCargo: (roleId: number) => Promise<void>;
  trocandoCargo: boolean;
};

const AuthContext = createContext({} as AuthContextType);
let restoration: Promise<AuthResponse> | null = null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const [trocandoCargo, setTrocandoCargo] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const update = (event: Event) => {
      setSession((event as CustomEvent<AuthResponse>).detail);
      setIsSessionExpired(false);
    };
    const expired = () => {
      setSession(null);
      setIsSessionExpired(true);
    };
    window.addEventListener('auth-session-updated', update);
    window.addEventListener('session-expired', expired);

    const hasToken = !!getAccessToken();
    restoration ??= (hasToken ? authService.session() : authService.refresh()).finally(() => {
      restoration = null;
    });
    restoration
      .then((data) => {
        if (!cancelled) {
          saveSession(data);
          setSession(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearAccessToken();
          setSession(null);
          setIsSessionExpired(false);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      window.removeEventListener('auth-session-updated', update);
      window.removeEventListener('session-expired', expired);
    };
  }, []);

  async function signIn(identificador: string, password: string) {
    if (restoration) await restoration.catch(() => undefined);
    const data = await authService.login(identificador, password);
    saveSession(data);
    setSession(data);
    setIsSessionExpired(false);
    if (data.requires_password_change) return;
    router.push('/dashboard');
  }

  async function trocarCargo(roleId: number) {
    if (trocandoCargo) return;
    setTrocandoCargo(true);
    try {
      const data = await authService.trocarCargo(roleId);
      saveSession(data);
      setSession(data);
      const admin = ADMIN_ROLE_NAMES.has(data.user?.role_nome?.toUpperCase() || '');
      const contexto = findNavigationContext(pathname);
      if (pathname !== '/minha-conta' && (!contexto || (!admin && !data.permissions.includes(contexto.item.requiredPermission)))) router.replace('/minha-conta');
    } finally { setTrocandoCargo(false); }
  }

  async function definePassword(password: string) {
    await authService.definePassword(password);
    clearAccessToken();
    setSession(null);
  }

  async function signOut() {
    try {
      await authService.logout();
    } finally {
      clearAccessToken();
      setSession(null);
      setIsSessionExpired(false);
      window.location.assign('/login');
    }
  }

  let decoded: JWTPayload | null = null;
  if (session?.access_token) {
    try {
      decoded = jwtDecode<JWTPayload>(session.access_token);
    } catch {
      decoded = null;
    }
  }

  const user: User | null = session?.user
    ? session.user
    : decoded
      ? {
          nome: decoded.nome,
          role_id: decoded.role_id,
          role_nome: decoded.role_nome,
        }
      : null;

  const permissions = useMemo(() => session?.permissions || [], [session?.permissions]);
  const isAdmin = !!user?.role_nome && ADMIN_ROLE_NAMES.has(user.role_nome.toUpperCase());

  const hasPermission = useCallback(
    (permission: string) => {
      if (isAdmin) return true;
      return permissions.includes(permission);
    },
    [isAdmin, permissions],
  );

  const hasPermissions = useCallback(
    (required: string[], matchAll = false) => {
      if (required.length === 0) return false;
      if (isAdmin) return true;
      return matchAll
        ? required.every((p) => permissions.includes(p))
        : required.some((p) => permissions.includes(p));
    },
    [isAdmin, permissions],
  );

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!session && !session.requires_password_change,
        isAdmin,
        identityNome: user?.nome || decoded?.nome || null,
        user,
        permissions,
        hasPermission,
        hasPermissions,
        requiresPasswordChange: session?.requires_password_change || false,
        definePassword,
        isLoading,
        isSessionExpired,
        signIn,
        signOut,
        trocarCargo,
        trocandoCargo,
      }}
    >
      {children}
      <SessionExpiredModal isOpen={isSessionExpired} />
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
