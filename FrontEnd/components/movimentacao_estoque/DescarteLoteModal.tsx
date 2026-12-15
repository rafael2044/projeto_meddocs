'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { movimentacaoService } from '@/services/movimentacaoService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface DescarteLoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  saldoInfo: {
    estoque_id: number;
    estoque_nome: string;
    produto_id: number;
    produto_nome: string;
    lote_id: number;
    numero_lote: string;
    quantidade: number;
    unidade: string;
  } | null;
}

export function DescarteLoteModal({ isOpen, onClose, onSuccess, saldoInfo }: DescarteLoteModalProps) {
  const [loading, setLoading] = useState(false);

  if (!isOpen || !saldoInfo) return null;

  const handleDescartar = async () => {
    setLoading(true);
    try {
      await movimentacaoService.descartarLote({
        estoque_id: saldoInfo.estoque_id,
        produto_id: saldoInfo.produto_id,
        lote_id: saldoInfo.lote_id,
      });
      toast.success('Lote descartado com sucesso!');
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao descartar lote.');
    } finally {
      setLoading(false);
    }
  };

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissRose = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg={swissSurface}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="md"
        overflow="hidden"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissRose}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* CABEÇALHO EDITORIAL */}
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
              color={swissRose}
              mb={1}
            >
              DESCARTE DE LOTE • ESTOQUE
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
              Confirmar Descarte
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Baixa por perda de lote
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box p={6}>
          <Stack gap={4}>
            <Text fontSize="sm" color={swissFgSecondary} lineHeight="relaxed">
              Você está prestes a descartar todo o saldo do lote abaixo. Esta ação gerará uma movimentação do tipo{' '}
              <Text as="span" fontWeight="700" fontFamily="mono" color={swissRose}>
                PERDA
              </Text>{' '}
              e zerará o saldo físico deste lote no almoxarifado selecionado.
            </Text>

            <Stack
              bg={swissSubtle}
              p={4}
              rounded="sm"
              borderWidth="1px"
              borderColor={swissBorder}
              gap={3}
            >
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={0.5}
                >
                  Produto
                </Text>
                <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                  {saldoInfo.produto_nome}
                </Text>
              </Box>
              <Flex justify="space-between" gap={4} pt={2} borderTopWidth="1px" borderColor={swissBorder}>
                <Box>
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                    mb={0.5}
                  >
                    Lote
                  </Text>
                  <Text
                    fontSize="sm"
                    fontWeight="700"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    color={swissFgPrimary}
                  >
                    {saldoInfo.numero_lote}
                  </Text>
                </Box>
                <Box textAlign="right">
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                    mb={0.5}
                  >
                    Saldo a Zerar
                  </Text>
                  <Text
                    fontSize="sm"
                    fontWeight="700"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    color={swissRose}
                  >
                    {Number(saldoInfo.quantidade).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {saldoInfo.unidade}
                  </Text>
                </Box>
              </Flex>
              <Box pt={2} borderTopWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={0.5}
                >
                  Almoxarifado
                </Text>
                <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                  {saldoInfo.estoque_nome}
                </Text>
              </Box>
            </Stack>

            <HStack
              px={3.5}
              py={2.5}
              bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
              borderLeftWidth="3px"
              borderLeftColor={swissRose}
              rounded="sm"
              fontSize="xs"
              gap={2.5}
            >
              <Icon icon="lucide:alert-triangle" width={15} height={15} />
              <Text fontWeight="600">Esta ação não pode ser desfeita.</Text>
            </HStack>
          </Stack>
        </Box>

        {/* RODAPÉ EDITORIAL */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          justify="flex-end"
          align="center"
          gap={2}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
            h="36px"
            px={4}
            rounded="sm"
            bg={swissSurface}
            borderColor={swissBorder}
            color={swissFgSecondary}
            fontWeight="600"
            fontSize="xs"
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleDescartar}
            disabled={loading}
            h="36px"
            px={5}
            bg="rose.600"
            _hover={{ bg: 'rose.700' }}
            color="white"
            rounded="sm"
            fontWeight="600"
            letterSpacing="0.02em"
            fontSize="xs"
            gap={1.5}
            cursor="pointer"
            _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:trash-2" width={14} height={14} />
            )}
            <Text as="span">Zerar Lote</Text>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
