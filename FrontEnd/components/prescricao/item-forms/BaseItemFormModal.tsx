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
      backdropFilter="blur(2px)"
      p={{ base: 2, sm: 4 }}
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="md"
        shadow="xl"
        w="full"
        maxW="3xl"
        maxH="90vh"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Flex align="flex-start" gap={3} minW={0}>
            <Flex
              w={9}
              h={9}
              rounded="sm"
              bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
              mt={0.5}
            >
              {icon}
            </Flex>
            <Box minW={0}>
              <Text
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={0.5}
              >
                {itemTipo} • PRESCRIÇÃO
              </Text>
              <Heading
                as="h2"
                fontSize="19px"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                lineHeight="1.2"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {title}
              </Heading>
              <Flex flexWrap="wrap" align="center" gap={1.5} mt={1}>
                <Badge
                  bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                  color={{ base: 'brand.700', _dark: 'brand.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  px={2}
                  py={0.5}
                  rounded="sm"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                >
                  {itemTipo}
                </Badge>
                <Text fontSize="12px" fontWeight="600" color="fg.secondary" truncate>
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
            size="xs"
            w="30px"
            h="30px"
            rounded="sm"
            color="fg.muted"
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            flexShrink={0}
          >
            <Icon icon="lucide:x" width={16} height={16} />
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
          <Box flex={1} minH={0} overflowY="auto" p={6} bg="bg.surface">
            <Stack gap={4}>{children}</Stack>
          </Box>

          {!hideFooter && (
            <Flex
              px={6}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              justify="flex-end"
              gap={2.5}
              flexShrink={0}
            >
              <Button
                type="button"
                onClick={onClose}
                variant="outline"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                size="sm"
                h="36px"
                px={4}
                fontSize="12px"
                fontWeight="600"
                rounded="sm"
                cursor="pointer"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={onConfirm}
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                size="sm"
                h="36px"
                px={5}
                fontSize="12px"
                fontWeight="600"
                rounded="sm"
                cursor="pointer"
                gap={1.5}
              >
                <Icon icon="lucide:check" width={15} height={15} />
                {confirmLabel}
              </Button>
            </Flex>
          )}
        </chakra.form>
      </Flex>
    </Box>
  );
}
