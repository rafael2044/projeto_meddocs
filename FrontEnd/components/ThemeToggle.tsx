'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Box, Button, Flex, Skeleton, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface ThemeToggleProps {
  isExpanded: boolean;
  onBrandBg?: boolean;
}

export function ThemeToggle({ isExpanded, onBrandBg = false }: ThemeToggleProps) {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Skeleton
        h="36px"
        w={isExpanded ? 'full' : '36px'}
        rounded="sm"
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
      h="36px"
      w={isExpanded ? 'full' : '36px'}
      minW={isExpanded ? undefined : '36px'}
      px={isExpanded ? 3 : 0}
      justifyContent={isExpanded ? 'flex-start' : 'center'}
      rounded="sm"
      fontWeight="medium"
      fontSize="xs"
      color={onBrandBg ? 'whiteAlpha.900' : 'fg.secondary'}
      _hover={
        onBrandBg
          ? { color: 'white', bg: 'whiteAlpha.200' }
          : { color: 'fg.primary', bg: 'bg.subtle' }
      }
      transition="background-color 0.15s, color 0.15s"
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
