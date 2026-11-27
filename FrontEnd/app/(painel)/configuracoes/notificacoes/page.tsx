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
        {/* TOP HEADER CARD */}
        <Box
          as="header"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderRadius="2xl"
          p={{ base: '4', sm: '5' }}
          boxShadow="xs"
          flexShrink={0}
        >
          <Flex align={{ base: 'flex-start', sm: 'center' }} gap="3.5">
            <Flex
              w="12"
              h="12"
              borderRadius="2xl"
              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:bell" width={24} height={24} />
            </Flex>
            <Box>
              <Flex wrap="wrap" align="center" gap="2.5">
                <Heading
                  as="h1"
                  fontSize="xl"
                  fontWeight="bold"
                  letterSpacing="tight"
                  color="fg.primary"
                >
                  Notificações
                </Heading>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                Configure o envio de e-mail e WhatsApp dos agendamentos da unidade.
              </Text>
            </Box>
          </Flex>
        </Box>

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
