'use client';

import { ReactNode } from 'react';
import { Box, Button, Flex, Heading, Text } from '@chakra-ui/react';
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

    return (
      <Flex
        position="fixed"
        inset="0"
        align="center"
        justify="center"
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p={4}
        style={{ zIndex }}
      >
        <Box
          bg="bg.surface"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="md"
          overflow="hidden"
        >
          <Flex p={8} direction="column" align="center" justify="center" textAlign="center">
            <Flex
              w={16}
              h={16}
              bg={{ base: 'red.100', _dark: 'rgba(127, 29, 29, 0.3)' }}
              color={{ base: 'red.500', _dark: 'red.400' }}
              rounded="2xl"
              align="center"
              justify="center"
              mb={4}
            >
              <Icon icon="lucide:shield-alert" width={32} height={32} />
            </Flex>
            <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" mb={2}>
              Acesso Restrito
            </Heading>
            <Text fontSize="sm" color="fg.muted" mb={4} maxW="sm">
              Olá, {user?.nome}. Você não tem as permissões necessárias para esta ação.
            </Text>
            <Box
              as="span"
              fontFamily="mono"
              bg={{ base: 'slate.100', _dark: 'slate.800' }}
              px={3}
              py={1.5}
              rounded="lg"
              fontSize="xs"
              color="fg.secondary"
              fontWeight="semibold"
            >
              Requer: {missingPermsText}
            </Box>
            {onClose && (
              <Button
                type="button"
                onClick={onClose}
                mt={6}
                px={6}
                py={2.5}
                h="auto"
                bg={{ base: 'slate.200', _dark: 'slate.700' }}
                color={{ base: 'slate.700', _dark: 'slate.200' }}
                _hover={{ bg: { base: 'slate.300', _dark: 'slate.600' } }}
                rounded="xl"
                fontSize="xs"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="widest"
              >
                Fechar
              </Button>
            )}
          </Flex>
        </Box>
      </Flex>
    );
  }

  return <>{children}</>;
}
