'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Box } from '@chakra-ui/react';

export function RouteTransition() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isChanging, setIsChanging] = useState(false);

  useEffect(() => {
    setIsChanging(true);
    const timer = setTimeout(() => setIsChanging(false), 300);
    return () => clearTimeout(timer);
  }, [pathname, searchParams]);

  if (!isChanging) return null;

  return (
    <Box position="fixed" top={0} left={0} right={0} zIndex={200} h="4px">
      <Box
        h="full"
        bg="brand.600"
        transformOrigin="left"
        boxShadow="0 0 10px color-mix(in srgb, var(--chakra-colors-brand-600) 50%, transparent)"
        style={{ animation: 'progress 0.3s ease-in-out infinite' }}
      />
      <style jsx global>{`
        @keyframes progress {
          0% { transform: scaleX(0); }
          50% { transform: scaleX(0.7); }
          100% { transform: scaleX(1); opacity: 0; }
        }
      `}</style>
    </Box>
  );
}
