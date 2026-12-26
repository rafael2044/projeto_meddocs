'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Flex } from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import { Header } from '@/components/Header';
import { LoadingOverlay } from '@/components/LoadingOverlay';
import { RouteTransition } from '@/components/RouteTransition';
import { Sidebar } from '@/components/Sidebar';

export default function PainelLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, isSessionExpired, user, trocandoCargo } = useAuth();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(() =>
    typeof window === 'undefined' ? true : window.localStorage.getItem('sidebar-expanded') !== 'false'
  );
  const toggleSidebar = () => {
    setIsSidebarExpanded((current) => {
      const next = !current;
      window.localStorage.setItem('sidebar-expanded', String(next));
      return next;
    });
  };

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isSessionExpired) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, isSessionExpired, user, trocandoCargo, router]);

  if ((isLoading || !isAuthenticated) && !isSessionExpired) {
    return <LoadingOverlay />;
  }

  return (
    <Flex h="100vh" overflow="hidden" bg="bg.canvas">
      <RouteTransition />
      <Sidebar
        isExpanded={isSidebarExpanded}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onToggleExpanded={toggleSidebar}
      />
      <Flex minW={0} flex="1" direction="column">
        <Header onOpenMenu={() => setIsMobileMenuOpen(true)} />
        <Box
          as="main"
          flex="1"
          overflow="auto"
          px={{ base: 4, md: 6 }}
          pb={{ base: 4, md: 6 }}
          pt={{ base: 3, md: 4 }}
        >
          <Box key={`${user?.id}-${user?.role_id}`}>{trocandoCargo ? <LoadingOverlay /> : children}</Box>
        </Box>
      </Flex>
    </Flex>
  );
}
