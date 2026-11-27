'use client';

import { FormEvent, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  SimpleGrid,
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
    <Box
      position="fixed"
      inset={0}
      zIndex={220}
      display="flex"
      alignItems="center"
      justifyContent="center"
      bg="blackAlpha.600"
      p={4}
      backdropFilter="blur(4px)"
      role="dialog"
      aria-modal="true"
      aria-labelledby="estorno-pagamento-title"
    >
      <Box
        w="full"
        maxW="lg"
        overflow="hidden"
        rounded="2xl"
        bg="bg.surface"
        shadow="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        <Flex
          as="header"
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={5}
        >
          <Flex align="center" gap={3}>
            <Flex
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'amber.100', _dark: 'amber.950' }}
              p={2.5}
              color={{ base: 'amber.700', _dark: 'amber.300' }}
            >
              <Icon icon="lucide:undo-2" width={20} height={20} />
            </Flex>
            <Box>
              <Heading id="estorno-pagamento-title" as="h2" size="md" fontWeight="bold" color="fg.primary">
                Estornar pagamento
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                {conta.descricao}
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={close}
            disabled={saving}
            aria-label="Fechar"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <chakra.form onSubmit={submit}>
          <Stack gap={5} p={6}>
            <SimpleGrid
              columns={2}
              gap={3}
              rounded="xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              p={4}
            >
              <Box>
                <Text
                  fontSize="10px"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="wider"
                  color="fg.muted"
                >
                  Valor
                </Text>
                <Text mt={1} fontWeight="bold" color="fg.primary">
                  {money(pagamento.valor)}
                </Text>
              </Box>
              <Box>
                <Text
                  fontSize="10px"
                  fontWeight="black"
                  textTransform="uppercase"
                  letterSpacing="wider"
                  color="fg.muted"
                >
                  Pagamento
                </Text>
                <Text mt={1} fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {new Date(`${pagamento.data_pagamento}T00:00:00`).toLocaleDateString('pt-BR')}
                </Text>
              </Box>
            </SimpleGrid>

            <Flex
              gap={3}
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'amber.200', _dark: 'amber.900' }}
              bg={{ base: 'amber.50', _dark: 'amber.950' }}
              p={4}
              color={{ base: 'amber.800', _dark: 'amber.200' }}
            >
              <Box mt={0.5} flexShrink={0}>
                <Icon icon="lucide:triangle-alert" width={20} height={20} />
              </Box>
              <Text fontSize="sm">
                O lançamento continuará visível no histórico como estornado. O saldo e o status da conta serão
                recalculados automaticamente.
              </Text>
            </Flex>

            <Box as="label" display="block">
              <Text
                as="span"
                mb={1.5}
                ml={1}
                display="block"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="wider"
                color="fg.muted"
              >
                Motivo do estorno *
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
                rounded="xl"
                borderWidth="1px"
                borderColor={erro ? { base: 'red.400', _dark: 'red.500' } : 'border.input'}
                bg="bg.surface"
                color="fg.primary"
                px={4}
                py={3}
                fontSize="sm"
                outline="none"
                _focus={{
                  borderColor: erro ? 'red.500' : 'amber.500',
                  boxShadow: erro
                    ? '0 0 0 2px rgba(239, 68, 68, 0.15)'
                    : '0 0 0 2px rgba(245, 158, 11, 0.15)',
                }}
              />
              <Flex mt={1} justify="space-between" px={1} fontSize="xs">
                <Text as="span" id="motivo-estorno-erro" color={{ base: 'red.600', _dark: 'red.400' }}>
                  {erro}
                </Text>
                <Text as="span" ml="auto" color="fg.muted">
                  {motivo.length}/500
                </Text>
              </Flex>
            </Box>
          </Stack>

          <Flex
            as="footer"
            justify="flex-end"
            align="center"
            gap={3}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            px={6}
            py={5}
          >
            <Button
              type="button"
              variant="ghost"
              onClick={close}
              disabled={saving}
              px={5}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              color="fg.secondary"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              colorPalette="amber"
              disabled={saving}
              rounded="xl"
              px={6}
              py={2.5}
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
            >
              {saving ? 'Estornando...' : 'Confirmar estorno'}
            </Button>
          </Flex>
        </chakra.form>
      </Box>
    </Box>
  );
}
