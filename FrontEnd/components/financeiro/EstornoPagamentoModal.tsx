'use client';

import { FormEvent, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { contaPagarService } from '@/services/contaPagarService';
import { ContaPagar, PagamentoConta } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

interface EstornoPagamentoModalProps {
  conta: ContaPagar | null;
  pagamento: PagamentoConta | null;
  onClose: () => void;
  onReversed: (conta: ContaPagar) => void;
}

const swissBorder = 'border.subtle';
const swissBorderStrong = 'border.strong';
const swissSurface = 'bg.surface';
const swissSubtle = 'bg.subtle';
const swissFgPrimary = 'fg.primary';
const swissFgSecondary = 'fg.secondary';
const swissFgMuted = 'fg.muted';
const swissRoseAccent = { base: 'rose.600', _dark: 'rose.400' };
const swissRoseInk = { base: 'rose.600', _dark: 'rose.500' };
const swissRoseInkHover = { base: 'rose.700', _dark: 'rose.400' };

const money = (value: number) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function EstornoPagamentoModal({
  conta,
  pagamento,
  onClose,
  onReversed,
}: EstornoPagamentoModalProps) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [saving, setSaving] = useState(false);

  if (!conta || !pagamento) return null;
  const contaAtual = conta;
  const pagamentoAtual = pagamento;

  function close() {
    setMotivo('');
    setErro('');
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const motivoNormalizado = motivo.trim();

    if (motivoNormalizado.length < 3) {
      setErro('Informe um motivo com pelo menos 3 caracteres.');
      return;
    }

    setErro('');
    setSaving(true);
    try {
      const contaAtualizada = await contaPagarService.reversePayment(
        contaAtual.id,
        pagamentoAtual.id,
        motivoNormalizado,
      );
      toast.success('Pagamento estornado.');
      setMotivo('');
      setErro('');
      onReversed(contaAtualizada);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível estornar o pagamento.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={220}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      role="dialog"
      aria-modal="true"
      aria-labelledby="estorno-pagamento-title"
    >
      <Flex
        direction="column"
        w="full"
        maxW="lg"
        maxH="90vh"
        overflow="hidden"
        rounded="md"
        bg={swissSurface}
        shadow="xl"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissRoseAccent}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          as="header"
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
              color={swissRoseAccent}
              mb={1}
            >
              FINANCEIRO • ESTORNO DE PAGAMENTO
            </Text>
            <Heading
              id="estorno-pagamento-title"
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Estornar pagamento
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {conta.descricao}
            </Text>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            onClick={close}
            disabled={saving}
            aria-label="Fechar"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <chakra.form id="estorno-pagamento-form" onSubmit={submit}>
            <Stack gap={4}>
              <SimpleGrid
                columns={2}
                gap={4}
                rounded="sm"
                borderWidth="1px"
                borderColor={swissBorder}
                bg={swissSubtle}
                p={4}
              >
                <Box>
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.1em"
                    color={swissFgMuted}
                  >
                    Valor
                  </Text>
                  <Text
                    mt={1}
                    fontSize="md"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="700"
                    color={swissFgPrimary}
                  >
                    {money(pagamento.valor)}
                  </Text>
                </Box>
                <Box>
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.1em"
                    color={swissFgMuted}
                  >
                    Pagamento
                  </Text>
                  <Text
                    mt={1}
                    fontSize="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="600"
                    color={swissFgPrimary}
                  >
                    {new Date(`${pagamento.data_pagamento}T00:00:00`).toLocaleDateString('pt-BR')}
                  </Text>
                </Box>
              </SimpleGrid>

              <HStack
                align="flex-start"
                gap={2.5}
                rounded="sm"
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                borderLeftWidth="3px"
                borderLeftColor={swissRoseAccent}
                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                px={3.5}
                py={3}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
              >
                <Box mt={0.5} flexShrink={0}>
                  <Icon icon="lucide:triangle-alert" width={16} height={16} />
                </Box>
                <Text fontSize="xs" lineHeight="1.5">
                  O lançamento continuará visível no histórico como estornado. O saldo e o status da conta serão
                  recalculados automaticamente.
                </Text>
              </HStack>

              <Box as="label" display="block">
                <Text
                  as="span"
                  mb={1.5}
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.1em"
                  color={swissFgMuted}
                >
                  Motivo do estorno{' '}
                  <Box as="span" color={swissRoseAccent}>
                    *
                  </Box>
                </Text>
                <Textarea
                  autoFocus
                  required
                  minLength={3}
                  maxLength={500}
                  rows={4}
                  value={motivo}
                  onChange={(event) => {
                    setMotivo(event.target.value);
                    if (erro) setErro('');
                  }}
                  placeholder="Descreva por que este pagamento está sendo estornado"
                  aria-invalid={Boolean(erro)}
                  aria-describedby={erro ? 'motivo-estorno-erro' : undefined}
                  w="full"
                  resize="none"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={erro ? swissRoseAccent : swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  px={3}
                  py={2.5}
                  fontSize="sm"
                  outline="none"
                  _focus={{
                    borderColor: erro ? swissRoseAccent : swissBorderStrong,
                    boxShadow: 'none',
                  }}
                />
                <Flex mt={1.5} justify="space-between" align="center" fontSize="xs">
                  <Text
                    as="span"
                    id="motivo-estorno-erro"
                    fontWeight="medium"
                    color={{ base: 'rose.600', _dark: 'rose.400' }}
                  >
                    {erro}
                  </Text>
                  <Text
                    as="span"
                    ml="auto"
                    fontSize="11px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    color={swissFgMuted}
                  >
                    {motivo.length}/500
                  </Text>
                </Flex>
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          as="footer"
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campo obrigatório
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={close}
              disabled={saving}
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="estorno-pagamento-form"
              disabled={saving}
              h="36px"
              px={5}
              bg={swissRoseInk}
              _hover={{ bg: swissRoseInkHover }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
            >
              {saving ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:undo-2" width={14} height={14} />
              )}
              {saving ? 'Estornando...' : 'Confirmar estorno'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
