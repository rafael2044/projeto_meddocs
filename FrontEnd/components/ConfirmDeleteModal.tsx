'use client';

import { Box, Button, Flex, Heading, HStack, Spinner, Stack, Text } from '@chakra-ui/react';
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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={90}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        role="alertdialog"
        aria-modal="true"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="sm"
        overflow="hidden"
      >
        <Stack p={6} gap={4} align="center" textAlign="center">
          <Flex
            w={12}
            h={12}
            rounded="2xl"
            bg={{ base: 'rose.50', _dark: 'rose.950/60' }}
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
            align="center"
            justify="center"
            color={{ base: 'rose.600', _dark: 'rose.400' }}
          >
            <Icon icon="lucide:trash-2" width={22} height={22} />
          </Flex>

          <Stack gap={1.5}>
            <Heading as="h3" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
              {title}
            </Heading>
            <Text color="fg.muted" fontSize="sm" lineHeight="1.5">
              Tem certeza que deseja remover{' '}
              <Text as="span" fontWeight="semibold" color="fg.primary">
                {itemName}
              </Text>
              ? Esta ação não poderá ser desfeita.
            </Text>
          </Stack>
        </Stack>

        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          gap={2.5}
          justify="flex-end"
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            h="38px"
            px={4}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            fontSize="xs"
            fontWeight="semibold"
            cursor="pointer"
            onClick={onClose}
            disabled={isLoading}
            _hover={{ bg: 'bg.muted', color: 'fg.primary' }}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            size="sm"
            h="38px"
            px={4}
            minW="124px"
            rounded="xl"
            bg="rose.600"
            color="white"
            fontSize="xs"
            fontWeight="semibold"
            cursor="pointer"
            onClick={onConfirm}
            disabled={isLoading}
            _hover={{ bg: 'rose.700' }}
          >
            <HStack gap={2}>
              {isLoading && <Spinner size="xs" color="white" />}
              <Text>{isLoading ? loadingLabel : confirmLabel}</Text>
            </HStack>
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
}
