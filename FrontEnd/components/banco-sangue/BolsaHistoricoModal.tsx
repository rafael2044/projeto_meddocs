'use client';

import { Box, Button, Flex, Heading, IconButton, Stack, Text } from '@chakra-ui/react';
import { BolsaSangue } from '@/types/internacao/bancoSangue';
import { MovimentacaoItem } from './MovimentacaoItem';
import { Icon } from '@iconify/react';

interface BolsaHistoricoModalProps {
  isOpen: boolean;
  onClose: () => void;
  bolsa: BolsaSangue | null;
}

export function BolsaHistoricoModal({ isOpen, onClose, bolsa }: BolsaHistoricoModalProps) {
  if (!isOpen || !bolsa) return null;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="2xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Flex align="center" gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:history" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Rastreabilidade Clínica
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Bolsa {bolsa.codigo_externo}
              </Text>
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
            _hover={{ color: 'red.500', bg: { base: 'slate.100', _dark: 'slate.800' } }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box p={6} flex={1} overflowY="auto">
          {bolsa.movimentacoes.length === 0 ? (
            <Box textAlign="center" py={12}>
              <Flex
                w={14}
                h={14}
                rounded="2xl"
                bg="bg.subtle"
                align="center"
                justify="center"
                color="fg.muted"
                mx="auto"
                mb={3}
              >
                <Icon icon="lucide:info" width={28} height={28} />
              </Flex>
              <Text fontSize="sm" fontWeight="medium" color="fg.secondary">
                Nenhuma movimentação registrada para esta bolsa.
              </Text>
            </Box>
          ) : (
            <Stack gap={6}>
              {[...bolsa.movimentacoes]
                .sort((a, b) => new Date(b.data_movimentacao).getTime() - new Date(a.data_movimentacao).getTime())
                .map((mov, index, array) => (
                  <MovimentacaoItem
                    key={mov.id}
                    movimentacao={mov}
                    isLast={index === array.length - 1}
                  />
                ))}
            </Stack>
          )}
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={onClose}
            variant="outline"
            size="sm"
            px={4}
            py={2.5}
            h="auto"
            bg="bg.surface"
            borderColor="border.subtle"
            color="fg.secondary"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' } }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
