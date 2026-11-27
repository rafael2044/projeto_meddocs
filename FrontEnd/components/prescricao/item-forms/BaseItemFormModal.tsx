'use client';

import { ReactNode } from 'react';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';

interface BaseItemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (e: React.FormEvent) => void;
  title: string;
  icon: ReactNode;
  itemNome: string;
  itemTipo: string;
  children: ReactNode;
  hideFooter?: boolean;
  confirmLabel?: string;
}

export function BaseItemFormModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  icon,
  itemNome,
  itemTipo,
  children,
  hideFooter = false,
  confirmLabel = 'Confirmar',
}: BaseItemFormModalProps) {
  if (!isOpen) return null;

  return (
    <Box
      position="fixed"
      inset={0}
      zIndex={70}
      display="flex"
      alignItems="center"
      justifyContent="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="3xl"
        maxH="90vh"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          gap={4}
          flexShrink={0}
        >
          <Flex align="center" gap={3} minW={0}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              {icon}
            </Flex>
            <Box minW={0}>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {title}
              </Heading>
              <Flex flexWrap="wrap" align="center" gap={1.5} mt={0.5}>
                <Badge
                  colorPalette="blue"
                  variant="subtle"
                  px={2}
                  py={0.5}
                  rounded="md"
                  fontSize="11px"
                  fontWeight="semibold"
                >
                  {itemTipo}
                </Badge>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" truncate>
                  {itemNome}
                </Text>
              </Flex>
            </Box>
          </Flex>

          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            flexShrink={0}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <chakra.form
          onSubmit={onConfirm}
          flex={1}
          display="flex"
          flexDirection="column"
          minH={0}
          overflow="hidden"
        >
          <Box flex={1} overflowY="auto" p={6} bg="bg.surface">
            <Stack gap={5}>{children}</Stack>
          </Box>

          {!hideFooter && (
            <Flex
              px={6}
              py={4}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              justify="flex-end"
              gap={3}
              flexShrink={0}
            >
              <Button
                type="button"
                onClick={onClose}
                variant="subtle"
                colorPalette="slate"
                size="sm"
                px={4}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={onConfirm}
                colorPalette="blue"
                size="sm"
                px={6}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                gap={2}
              >
                <Icon icon="lucide:check" width={16} height={16} />
                {confirmLabel}
              </Button>
            </Flex>
          )}
        </chakra.form>
      </Flex>
    </Box>
  );
}
