'use client';

import { Box, Button, Flex, Heading, HStack, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';

interface SessionExpiredModalProps {
  isOpen: boolean;
}

export function SessionExpiredModal({ isOpen }: SessionExpiredModalProps) {
  if (!isOpen) return null;

  const handleLoginRedirect = () => {
    window.location.href = '/login';
  };

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={9999}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(8px)"
      p={4}
    >
      <Box
        bg={{ base: 'white', _dark: '#0f172a' }}
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="md"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        <Box p={8} textAlign="center">
          <Flex
            mx="auto"
            w={16}
            h={16}
            bg={{ base: 'orange.100', _dark: 'rgba(120, 53, 15, 0.3)' }}
            color={{ base: 'orange.600', _dark: 'orange.400' }}
            rounded="full"
            align="center"
            justify="center"
            mb={6}
          >
            <Icon icon="lucide:refresh-cw" width={32} height={32} />
          </Flex>

          <Heading as="h2" fontSize="2xl" fontWeight="bold" color="fg.primary" mb={2}>
            Sessão Expirada
          </Heading>
          <Text color="fg.muted" mb={8} fontSize="sm">
            Seu tempo de acesso expirou por inatividade ou o token de segurança não é mais válido. Por favor, realize o
            login novamente para continuar.
          </Text>

          <Button
            type="button"
            onClick={handleLoginRedirect}
            w="full"
            py={6}
            bg="blue.600"
            color="white"
            fontWeight="bold"
            rounded="xl"
            shadow="lg"
            _hover={{ bg: 'blue.700' }}
            _active={{ transform: 'scale(0.98)' }}
          >
            <HStack gap={2}>
              <Icon icon="lucide:log-out" width={20} height={20} />
              <Text>Ir para Tela de Login</Text>
            </HStack>
          </Button>
        </Box>

        <Box
          bg={{ base: '#f8fafc', _dark: 'rgba(2, 6, 23, 0.5)' }}
          px={8}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          textAlign="center"
        >
          <Text fontSize="0.625rem" color="fg.muted" textTransform="uppercase" fontWeight="black" letterSpacing="widest">
            Segurança CBI MedDocs
          </Text>
        </Box>
      </Box>
    </Flex>
  );
}
