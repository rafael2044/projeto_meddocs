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
  const { hasPermission, hasPermissions } = useAuth();

  if (permission) {
    return hasPermission(permission);
  }
  if (permissions && permissions.length > 0) {
    return hasPermissions(permissions, matchAll);
  }

  return false;
}

export function Can({ permission, permissions, matchAll, children, fallback = null }: CanProps) {
  if (!useCan({ permission, permissions, matchAll })) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
