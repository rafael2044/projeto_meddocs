'use client';

import { ReactNode } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import { Icon } from '@iconify/react';

interface ProtectedModalProps {
  permission?: string;
  permissions?: string[];
  matchAll?: boolean;
  children: ReactNode;
  onClose?: () => void;
  zIndex?: number;
}

export function ProtectedModal({
  permission,
  permissions: requiredPermissionsArray,
  matchAll = false,
  children,
  onClose,
  zIndex = 70,
}: ProtectedModalProps) {
  const { permissions: userPermissions, user } = useAuth();

  let hasPermission = false;

  if (userPermissions?.includes('admin:tudo')) {
    hasPermission = true;
  } else if (permission) {
    hasPermission = userPermissions?.includes(permission) || false;
  } else if (requiredPermissionsArray && requiredPermissionsArray.length > 0) {
    if (matchAll) {
      hasPermission = requiredPermissionsArray.every((p) => userPermissions?.includes(p));
    } else {
      hasPermission = requiredPermissionsArray.some((p) => userPermissions?.includes(p));
    }
  }

  if (!hasPermission) {
    const missingPermsText = permission
      ? permission
      : requiredPermissionsArray?.join(matchAll ? ' E ' : ' OU ');

    const swissBorder = 'border.subtle';
    const swissBorderStrong = 'border.strong';
    const swissSurface = 'bg.surface';
    const swissSubtle = 'bg.subtle';
    const swissFgPrimary = 'fg.primary';
    const swissFgSecondary = 'fg.secondary';
    const swissFgMuted = 'fg.muted';
    const swissDangerAccent = { base: 'rose.600', _dark: 'rose.400' };

    return (
      <Flex
        position="fixed"
        inset="0"
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
        style={{ zIndex }}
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
                CONTROLE DE ACESSO • MEDDOCS
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Acesso Restrito
              </Heading>
            </Box>
            {onClose && (
              <IconButton
                type="button"
                onClick={onClose}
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
            )}
          </Flex>

          {/* Corpo */}
          <Stack px={6} py={5} gap={4}>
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
                <Icon icon="lucide:shield-alert" width={16} height={16} />
              </Box>
              <Text fontSize="sm" color={swissFgSecondary} lineHeight="1.55">
                Olá,{' '}
                <Text as="span" fontWeight="600" color={swissFgPrimary}>
                  {user?.nome}
                </Text>
                . Você não tem as permissões necessárias para esta ação.
              </Text>
            </HStack>

            <Box
              bg={swissSubtle}
              borderWidth="1px"
              borderColor={swissBorder}
              rounded="sm"
              px={3.5}
              py={2.5}
            >
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color={swissFgMuted}
                mb={1}
              >
                Permissão necessária
              </Text>
              <Text fontFamily="mono" fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                Requer: {missingPermsText}
              </Text>
            </Box>
          </Stack>

          {/* Rodapé Editorial */}
          {onClose && (
            <Flex
              px={6}
              py={3.5}
              bg={swissSubtle}
              borderTopWidth="1px"
              borderColor={swissBorder}
              justify="flex-end"
              flexShrink={0}
            >
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                h="36px"
                px={5}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                Fechar
              </Button>
            </Flex>
          )}
        </Flex>
      </Flex>
    );
  }

  return <>{children}</>;
}
