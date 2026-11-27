'use client';

import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface CanProps {
  permission?: string;
  permissions?: string[];
  matchAll?: boolean;
  children: ReactNode;
  fallback?: ReactNode;
}

export function useCan({
  permission,
  permissions,
  matchAll = false,
}: Pick<CanProps, 'permission' | 'permissions' | 'matchAll'>) {
  const { permissions: userPermissions, user } = useAuth();

  // Mantém o frontend alinhado ao PermissionChecker do backend, que concede
  // acesso integral ao perfil administrador.
  if (user?.role_nome === 'ADMINISTRADOR') {
    return true;
  }

  let hasPermission = false;

  if (permission) {
    hasPermission = userPermissions.includes(permission);
  } else if (permissions && permissions.length > 0) {
    if (matchAll) {
      hasPermission = permissions.every((p) => userPermissions.includes(p));
    } else {
      hasPermission = permissions.some((p) => userPermissions.includes(p));
    }
  }

  return hasPermission;
}

export function Can({ permission, permissions, matchAll, children, fallback = null }: CanProps) {
  if (!useCan({ permission, permissions, matchAll })) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
