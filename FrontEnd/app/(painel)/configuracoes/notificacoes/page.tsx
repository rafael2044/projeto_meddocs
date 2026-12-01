'use client';

import { Box, Flex, Heading, SimpleGrid, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmailConfigForm } from '@/components/configuracao/EmailConfigForm';
import { WhatsAppConfigForm } from '@/components/configuracao/WhatsAppConfigForm';

export default function NotificacoesPage() {
  return (
    <ProtectedRoute permissions={['configuracao:pagina', 'configuracao:ler']} matchAll>
      <Flex
        as="main"
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH="0"
        gap="4"
        color="fg.primary"
      >
        {/* Cabeçalho */}
        <Flex
          as="header"
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:bell" width={20} height={20} />
            </Flex>
            <Box>
              <Heading
                as="h1"
                fontSize="xl"
                fontWeight="bold"
                letterSpacing="-0.02em"
                color="fg.primary"
              >
                Notificações
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Configure o envio de e-mail e WhatsApp dos agendamentos da unidade.
              </Text>
            </Box>
          </Flex>
        </Flex>

        {/* CONTEÚDO */}
        <Box minH="0" flex="1" overflowY="auto" pr="1">
          <SimpleGrid
            mx="auto"
            maxW="6xl"
            alignItems="start"
            gap="4"
            columns={{ base: 1, xl: 2 }}
            pb="4"
          >
            <EmailConfigForm />
            <WhatsAppConfigForm />
          </SimpleGrid>
        </Box>
      </Flex>
    </ProtectedRoute>
  );
}
