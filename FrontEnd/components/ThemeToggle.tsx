'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Box, Button, Flex, Skeleton, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface ThemeToggleProps {
  isExpanded: boolean;
}

export function ThemeToggle({ isExpanded }: ThemeToggleProps) {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Skeleton
        h={10}
        w={isExpanded ? 'full' : 10}
        rounded="xl"
      />
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      title={!isExpanded ? (isDark ? 'Mudar para Claro' : 'Mudar para Escuro') : undefined}
      aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
      h={10}
      w={isExpanded ? 'full' : 10}
      minW={isExpanded ? undefined : 10}
      px={isExpanded ? 4 : 0}
      justifyContent={isExpanded ? 'flex-start' : 'center'}
      rounded="xl"
      fontWeight="medium"
      fontSize="sm"
      color={{ base: '#64748b', _dark: '#94a3b8' }}
      _hover={{
        color: { base: '#0f172a', _dark: 'white' },
        bg: { base: '#f1f5f9', _dark: 'rgba(30, 41, 59, 0.8)' },
      }}
      _active={{ transform: 'scale(0.95)' }}
      transition="all 0.2s"
    >
      <Flex position="relative" align="center" justify="center" w={5} h={5} flexShrink={0} overflow="hidden">
        <Box
          position="absolute"
          inset="0"
          display="flex"
          alignItems="center"
          justifyContent="center"
          transition="all 0.4s"
          transform={isDark ? 'translateY(100%) rotate(90deg)' : 'translateY(0) rotate(0deg)'}
          opacity={isDark ? 0 : 1}
        >
          <Icon icon="lucide:sun" width={18} height={18} />
        </Box>
        <Box
          position="absolute"
          inset="0"
          display="flex"
          alignItems="center"
          justifyContent="center"
          transition="all 0.4s"
          transform={isDark ? 'translateY(0) rotate(0deg)' : 'translateY(-100%) rotate(-90deg)'}
          opacity={isDark ? 1 : 0}
        >
          <Icon icon="lucide:moon" width={18} height={18} />
        </Box>
      </Flex>

      {isExpanded && (
        <Text ml={3} whiteSpace="nowrap">
          {isDark ? 'Modo Claro' : 'Modo Escuro'}
        </Text>
      )}
    </Button>
  );
}
