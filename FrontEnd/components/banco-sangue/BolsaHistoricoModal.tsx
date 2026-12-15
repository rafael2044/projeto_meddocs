'use client';

import { Badge, Box, Button, Flex, Heading, HStack, IconButton, Stack, Text } from '@chakra-ui/react';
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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="2xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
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
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              BANCO DE SANGUE • RASTREABILIDADE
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
              Rastreabilidade Clínica
            </Heading>
            <HStack gap={2} mt={1} flexWrap="wrap">
              <Text
                fontSize="xs"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                color={swissFgMuted}
              >
                BOLSA {bolsa.codigo_externo}
              </Text>
              <Badge
                px={2}
                py={0.5}
                rounded="xs"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                fontVariantNumeric="tabular-nums"
                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
              >
                {bolsa.tipo_sanguineo}
              </Badge>
            </HStack>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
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
        </Flex>

        {/* Corpo */}
        <Box p={6} flex={1} overflowY="auto">
          {bolsa.movimentacoes.length === 0 ? (
            <Box
              textAlign="center"
              py={12}
              px={6}
              rounded="sm"
              bg={swissSubtle}
              borderWidth="1px"
              borderColor={swissBorder}
            >
              <Flex
                w={12}
                h={12}
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                align="center"
                justify="center"
                color={swissFgMuted}
                mx="auto"
                mb={3}
              >
                <Icon icon="lucide:history" width={22} height={22} />
              </Flex>
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                Nenhuma movimentação registrada
              </Text>
              <Text fontSize="xs" color={swissFgMuted} mt={1}>
                O histórico de eventos desta bolsa aparecerá aqui conforme for movimentada.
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

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Text
            fontSize="11px"
            fontFamily="mono"
            fontVariantNumeric="tabular-nums"
            color={swissFgMuted}
          >
            {bolsa.movimentacoes.length}{' '}
            {bolsa.movimentacoes.length === 1 ? 'movimentação registrada' : 'movimentações registradas'}
          </Text>
          <Button
            type="button"
            onClick={onClose}
            variant="outline"
            h="36px"
            px={4}
            bg={swissSurface}
            borderColor={swissBorder}
            color={swissFgSecondary}
            rounded="sm"
            fontSize="xs"
            fontWeight="600"
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
