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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="md"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* CABEÇALHO */}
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
          <HStack gap={3}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'rose.100', _dark: 'rgba(136, 19, 55, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'rose.600', _dark: 'rose.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:alert-triangle" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Confirmar Descarte
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Baixa por perda de lote
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{
              color: 'rose.500',
              bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
            }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Stack p={6} gap={4}>
          <Text fontSize="sm" color="fg.secondary" lineHeight="relaxed">
            Você está prestes a descartar todo o saldo do lote abaixo. Esta ação gerará uma movimentação do tipo{' '}
            <Text as="span" fontWeight="bold" color={{ base: 'rose.600', _dark: 'rose.400' }}>
              PERDA
            </Text>{' '}
            e zerará o saldo físico deste lote no almoxarifado selecionado.
          </Text>

          <Stack
            bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
            p={4}
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            gap={3}
          >
            <Box>
              <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                Produto
              </Text>
              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                {saldoInfo.produto_nome}
              </Text>
            </Box>
            <Flex justify="space-between" gap={4}>
              <Box>
                <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                  Lote
                </Text>
                <Text fontSize="sm" fontWeight="bold" fontFamily="mono" color="fg.primary">
                  {saldoInfo.numero_lote}
                </Text>
              </Box>
              <Box textAlign="right">
                <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                  Saldo a Zerar
                </Text>
                <Text fontSize="sm" fontWeight="bold" color={{ base: 'rose.600', _dark: 'rose.400' }}>
                  {Number(saldoInfo.quantidade).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {saldoInfo.unidade}
                </Text>
              </Box>
            </Flex>
            <Box>
              <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                Almoxarifado
              </Text>
              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                {saldoInfo.estoque_nome}
              </Text>
            </Box>
          </Stack>

          <Text fontSize="xs" fontWeight="semibold" color={{ base: 'rose.600', _dark: 'rose.400' }} textAlign="center">
            Esta ação não pode ser desfeita.
          </Text>
        </Stack>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={loading}
            px={4}
            py={2.5}
            h="auto"
            color="fg.secondary"
            fontWeight="semibold"
            fontSize="xs"
            rounded="xl"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleDescartar}
            disabled={loading}
            px={5}
            py={2.5}
            h="auto"
            bg="rose.600"
            _hover={{ bg: 'rose.700' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="sm"
            _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
          >
            <HStack gap={2}>
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:trash-2" width={16} height={16} />
              )}
              <Text as="span">Zerar Lote</Text>
            </HStack>
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
}
