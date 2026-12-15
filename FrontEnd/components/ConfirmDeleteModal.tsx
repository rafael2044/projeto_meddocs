'use client';

import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  itemName: string;
  isLoading?: boolean;
  confirmLabel?: string;
  loadingLabel?: string;
}

export function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  itemName,
  isLoading = false,
  confirmLabel = 'Sim, excluir',
  loadingLabel = 'Excluindo...',
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissDangerAccent = { base: 'rose.600', _dark: 'rose.400' };
  const swissDangerInk = { base: 'rose.600', _dark: 'rose.500' };
  const swissDangerInkHover = { base: 'rose.700', _dark: 'rose.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        role="alertdialog"
        aria-modal="true"
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissDangerAccent}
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
              color={swissDangerAccent}
              mb={1}
            >
              CONFIRMAÇÃO DESTRUTIVA • MEDDOCS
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
          <HStack
            align="flex-start"
            px={3.5}
            py={3}
            bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
            borderLeftWidth="3px"
            borderLeftColor={swissDangerAccent}
            rounded="sm"
            gap={3}
          >
            <Box color={swissDangerAccent} mt={0.5} flexShrink={0}>
              <Icon icon="lucide:trash-2" width={16} height={16} />
            </Box>
            <Text color={swissFgSecondary} fontSize="sm" lineHeight="1.55">
              Tem certeza que deseja remover{' '}
              <Text as="span" fontWeight="600" color={swissFgPrimary}>
                {itemName}
              </Text>
              ? Esta ação não poderá ser desfeita.
            </Text>
          </HStack>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          gap={2}
          align="center"
          justify="flex-end"
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            h="36px"
            px={4}
            rounded="sm"
            borderColor={swissBorder}
            bg={swissSurface}
            color={swissFgSecondary}
            fontSize="xs"
            fontWeight="600"
            cursor="pointer"
            onClick={onClose}
            disabled={isLoading}
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            h="36px"
            px={5}
            minW="124px"
            rounded="sm"
            bg={swissDangerInk}
            color="white"
            fontSize="xs"
            fontWeight="600"
            letterSpacing="0.02em"
            gap={1.5}
            cursor="pointer"
            onClick={onConfirm}
            disabled={isLoading}
            _hover={{ bg: swissDangerInkHover }}
          >
            {isLoading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:trash-2" width={14} height={14} />
            )}
            <Text as="span">{isLoading ? loadingLabel : confirmLabel}</Text>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
