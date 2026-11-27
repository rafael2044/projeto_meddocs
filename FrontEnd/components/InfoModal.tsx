'use client';

import { ReactNode } from 'react';
import { Box, Button, Flex, Heading, HStack, Spinner, Stack, Text } from '@chakra-ui/react';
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

function resolveButtonColors(colorHint?: string): { bg: string; hoverBg: string } {
  if (!colorHint) return { bg: 'blue.600', hoverBg: 'blue.700' };
  if (colorHint.includes('red')) return { bg: 'red.600', hoverBg: 'red.700' };
  if (colorHint.includes('emerald') || colorHint.includes('green')) return { bg: 'green.600', hoverBg: 'green.700' };
  if (colorHint.includes('amber') || colorHint.includes('orange')) return { bg: 'orange.500', hoverBg: 'orange.600' };
  if (colorHint.includes('purple') || colorHint.includes('violet')) return { bg: 'purple.600', hoverBg: 'purple.700' };
  return { bg: 'blue.600', hoverBg: 'blue.700' };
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

  const { bg, hoverBg } = resolveButtonColors(confirmButtonColor);

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg={{ base: 'white', _dark: '#1e293b' }}
        rounded="xl"
        shadow="xl"
        w="full"
        maxW="sm"
        overflow="hidden"
        p={6}
        textAlign="center"
      >
        <Flex justify="center" mb={4} color="blue.500">
          {icon || <Icon icon="lucide:info" width={48} height={48} />}
        </Flex>

        <Heading as="h3" fontSize="xl" fontWeight="bold" color="fg.primary" mb={2}>
          {title}
        </Heading>

        <Stack gap={2} color="fg.secondary" fontSize="sm" mb={6} textAlign="center">
          {children}
        </Stack>

        <HStack justify="center" gap={3}>
          {cancelText && (
            <Button
              type="button"
              variant="subtle"
              onClick={onClose}
              disabled={isLoading}
              rounded="lg"
              px={4}
              bg={{ base: '#f1f5f9', _dark: 'rgba(2, 6, 23, 0.5)' }}
              color="fg.primary"
              _hover={{ bg: { base: '#e2e8f0', _dark: 'rgba(15, 23, 42, 0.6)' } }}
            >
              {cancelText}
            </Button>
          )}

          <Button
            type="button"
            onClick={onConfirm || onClose}
            disabled={isLoading}
            rounded="lg"
            px={4}
            minW="120px"
            bg={bg}
            color="white"
            _hover={{ bg: hoverBg }}
          >
            <HStack gap={2}>
              {isLoading && <Spinner size="xs" color="white" />}
              <Text>{isLoading ? 'Aguarde...' : confirmText}</Text>
            </HStack>
          </Button>
        </HStack>
      </Box>
    </Flex>
  );
}
