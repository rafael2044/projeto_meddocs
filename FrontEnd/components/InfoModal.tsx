'use client';

import { ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  confirmButtonColor?: string;
}

interface SemanticTone {
  eyebrow: string;
  accent: { base: string; _dark: string };
  bg: { base: string; _dark: string };
  hoverBg: { base: string; _dark: string };
}

function resolveSemanticTone(colorHint?: string): SemanticTone {
  if (colorHint?.includes('red') || colorHint?.includes('rose')) {
    return {
      eyebrow: 'AVISO CRÍTICO • MEDDOCS',
      accent: { base: 'rose.600', _dark: 'rose.400' },
      bg: { base: 'rose.600', _dark: 'rose.500' },
      hoverBg: { base: 'rose.700', _dark: 'rose.400' },
    };
  }
  if (colorHint?.includes('emerald') || colorHint?.includes('green')) {
    return {
      eyebrow: 'CONFIRMAÇÃO • MEDDOCS',
      accent: { base: 'emerald.600', _dark: 'emerald.400' },
      bg: { base: 'emerald.600', _dark: 'emerald.500' },
      hoverBg: { base: 'emerald.700', _dark: 'emerald.400' },
    };
  }
  if (colorHint?.includes('amber') || colorHint?.includes('orange')) {
    return {
      eyebrow: 'ATENÇÃO • MEDDOCS',
      accent: { base: 'amber.600', _dark: 'amber.400' },
      bg: { base: 'amber.600', _dark: 'amber.500' },
      hoverBg: { base: 'amber.700', _dark: 'amber.400' },
    };
  }
  if (colorHint?.includes('purple') || colorHint?.includes('violet')) {
    return {
      eyebrow: 'INFORMAÇÃO • MEDDOCS',
      accent: { base: 'purple.600', _dark: 'purple.400' },
      bg: { base: 'purple.600', _dark: 'purple.500' },
      hoverBg: { base: 'purple.700', _dark: 'purple.400' },
    };
  }
  return {
    eyebrow: 'INFORMAÇÃO • MEDDOCS',
    accent: { base: 'brand.600', _dark: 'brand.400' },
    bg: { base: 'brand.600', _dark: 'brand.500' },
    hoverBg: { base: 'brand.700', _dark: 'brand.400' },
  };
}

export function InfoModal({
  isOpen,
  onClose,
  title,
  children,
  icon,
  onConfirm,
  confirmText = 'Entendido',
  cancelText,
  isLoading = false,
  confirmButtonColor = 'bg-blue-600 hover:bg-blue-700',
}: InfoModalProps) {
  if (!isOpen) return null;

  const tone = resolveSemanticTone(confirmButtonColor);

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={tone.accent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="md"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={tone.accent}
              mb={1}
            >
              {tone.eyebrow}
            </Text>
            <Heading
              as="h3"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {title}
            </Heading>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box px={6} py={5}>
          <Flex align="flex-start" gap={3.5}>
            <Box color={tone.accent} flexShrink={0} mt={0.5}>
              {icon || <Icon icon="lucide:info" width={20} height={20} />}
            </Box>
            <Stack gap={2} color={swissFgSecondary} fontSize="sm" lineHeight="1.55" flex={1} minW={0}>
              {children}
            </Stack>
          </Flex>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify="flex-end"
          gap={2}
          flexShrink={0}
        >
          {cancelText && (
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              {cancelText}
            </Button>
          )}

          <Button
            type="button"
            onClick={onConfirm || onClose}
            disabled={isLoading}
            h="36px"
            px={5}
            minW="120px"
            rounded="sm"
            bg={tone.bg}
            color="white"
            fontSize="xs"
            fontWeight="600"
            letterSpacing="0.02em"
            gap={1.5}
            cursor="pointer"
            _hover={{ bg: tone.hoverBg }}
          >
            {isLoading && <Spinner size="xs" color="white" />}
            <Text as="span">{isLoading ? 'Aguarde...' : confirmText}</Text>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
