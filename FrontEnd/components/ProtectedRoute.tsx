'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Button, Flex, Heading, Spinner, Text } from '@chakra-ui/react';
import { useAuth } from '@/contexts/AuthContext';
import { Icon } from '@iconify/react';

interface ProtectedRouteProps {
  permission?: string;
  permissions?: string[];
  matchAll?: boolean;
  children: ReactNode;
}

export function ProtectedRoute({
  permission,
  permissions: requiredPermissionsArray,
  matchAll = false,
  children,
}: ProtectedRouteProps) {
  const { permissions: userPermissions, user } = useAuth();
  const [isChecking, setIsChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (userPermissions !== undefined) {
      setIsChecking(false);
    }
  }, [userPermissions]);

  if (isChecking) {
    return (
      <Flex
        h="100vh"
        w="full"
        align="center"
        justify="center"
        bg="bg.canvas"
        transition="background-color 0.2s"
      >
        <Spinner size="lg" color={{ base: 'blue.600', _dark: 'blue.500' }} borderWidth="2px" />
      </Flex>
    );
  }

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
        direction="column"
        h="80vh"
        w="full"
        align="center"
        justify="center"
        color="fg.secondary"
        transition="color 0.2s"
      >
        <Box color={{ base: 'red.500', _dark: 'red.400' }} mb={4} opacity={0.8}>
          <Icon icon="lucide:shield-alert" width={80} height={80} />
        </Box>

        <Heading as="h1" fontSize="3xl" fontWeight="bold" color="fg.primary" mb={2}>
          Acesso Restrito
        </Heading>

        <Text mb={6} textAlign="center" maxW="md">
          Olá, {user?.nome}. Você não tem as permissões necessárias para visualizar esta página.
          <br />
          <Box
            as="span"
            fontFamily="mono"
            bg={{ base: 'slate.200', _dark: 'slate.800' }}
            px={2}
            py={1}
            rounded="md"
            fontSize="xs"
            color={{ base: 'slate.700', _dark: 'slate.300' }}
            mt={3}
            display="inline-block"
            fontWeight="semibold"
          >
            Requer: {missingPermsText}
          </Box>
        </Text>

        <Button
          type="button"
          onClick={() => router.push('/dashboard')}
          bg={{ base: 'blue.600', _dark: 'blue.500' }}
          _hover={{ bg: { base: 'blue.700', _dark: 'blue.600' } }}
          color="white"
          px={6}
          py={2}
          rounded="lg"
          shadow="md"
        >
          Voltar para o Início
        </Button>
      </Flex>
    );
  }

  return <>{children}</>;
}
