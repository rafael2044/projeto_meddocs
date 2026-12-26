'use client';

import { Box, Flex, Heading, SimpleGrid, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmailConfigForm } from '@/components/configuracao/EmailConfigForm';
import { WhatsAppConfigForm } from '@/components/configuracao/WhatsAppConfigForm';

export default function NotificacoesPage() {
  return (
    <ProtectedRoute permissions={['configuracao:pagina', 'configuracao:ler']} matchAll>
      <Flex as="main" direction="column" h="calc(100vh - 5.5rem)" minH={0} bg="bg.surface" color="fg.primary"
        borderWidth="1px" borderColor="border.subtle" rounded="md" overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
        <Flex as="header" px={{ base: 5, md: 7 }} py={{ base: 4, md: 5 }} borderBottomWidth="1px" borderColor="border.subtle"
          justify="space-between" align="center" gap={4} flexShrink={0}>
          <Box minW={0}>
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.18em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>
              CONFIGURAÇÕES • MEDDOCS
            </Text>
            <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} fontWeight="700" letterSpacing="-0.03em" lineHeight={1.1}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Notificações</Heading>
            <Text fontSize="xs" color="fg.muted" mt={2}>Configure o envio de e-mail e WhatsApp dos agendamentos da unidade.</Text>
          </Box>
          <Box display={{ base: 'none', md: 'flex' }} p={3} rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" color={{ base: 'brand.600', _dark: 'brand.400' }}>
            <Icon icon="lucide:bell" width={22} height={22} />
          </Box>
        </Flex>
        <Box minH={0} flex={1} overflowY="auto" px={{ base: 4, md: 7 }} py={6}>
          <SimpleGrid mx="auto" maxW="6xl" alignItems="start" gap={6} columns={{ base: 1, xl: 2 }}>
            <EmailConfigForm />
            <WhatsAppConfigForm />
          </SimpleGrid>
        </Box>
      </Flex>
    </ProtectedRoute>
  );
}
