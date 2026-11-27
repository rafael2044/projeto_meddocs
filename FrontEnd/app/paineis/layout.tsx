'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Box } from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingOverlay } from '@/components/LoadingOverlay';

export default function PaineisLayout({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace('/login');
  }, [isLoading, isAuthenticated, router]);
  if (isLoading || !isAuthenticated) return <LoadingOverlay />;
  return (
    <Box minH="100vh" bg="#020617" color="white" overflow="hidden">
      {children}
    </Box>
  );
}
