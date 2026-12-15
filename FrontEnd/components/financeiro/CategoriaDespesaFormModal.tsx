'use client';

import { FormEvent, useState } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { contaPagarService } from '@/services/contaPagarService';
import type { CadastroFinanceiro } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

interface CategoriaDespesaFormModalProps {
  open: boolean;
  item?: CadastroFinanceiro | null;
  onClose: () => void;
  onSaved: () => void;
}

const swissBorder = 'border.subtle';
const swissBorderStrong = 'border.strong';
const swissSurface = 'bg.surface';
const swissSubtle = 'bg.subtle';
const swissFgPrimary = 'fg.primary';
const swissFgSecondary = 'fg.secondary';
const swissFgMuted = 'fg.muted';
const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
const swissInk = { base: 'brand.600', _dark: 'brand.500' };
const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

export function CategoriaDespesaFormModal({
  open,
  item,
  onClose,
  onSaved,
}: CategoriaDespesaFormModalProps) {
  const [erro, setErro] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const form = new FormData(event.currentTarget);
    const nome = String(form.get('nome') ?? '').trim();

    if (nome.length < 2 || nome.length > 100) {
      setErro('O nome deve ter entre 2 e 100 caracteres.');
      return;
    }

    setErro('');
    setSaving(true);
    try {
      if (item) {
        await contaPagarService.updateCategory(item.id, { nome });
      } else {
        await contaPagarService.createCategory(nome);
      }
      toast.success(item ? 'Categoria atualizada!' : 'Categoria cadastrada!');
      onSaved();
      onClose();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Não foi possível salvar a categoria.');
      setErro(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={260}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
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
        maxW="md"
        direction="column"
        overflow="hidden"
        maxH="90vh"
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
              color={swissAccent}
              mb={1}
            >
              FINANCEIRO • MEDDOCS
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
              {item ? 'Editar Categoria' : 'Nova Categoria'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Classificação de despesas e contas a pagar
            </Text>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            onClick={onClose}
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
          <chakra.form
            key={item?.id ?? 'novo'}
            id="categoria-despesa-form"
            onSubmit={handleSubmit}
          >
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
                  px={3.5}
                  py={2.5}
                  bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                  fontSize="xs"
                  gap={2.5}
                >
                  <Box flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              <Box as="label" display="block">
                <Text
                  as="span"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Nome <Box as="span" color={swissAccent}>*</Box>
                </Text>
                <Input
                  autoFocus
                  name="nome"
                  required
                  minLength={2}
                  maxLength={100}
                  defaultValue={item?.nome ?? ''}
                  placeholder="Ex: Energia elétrica, Material hospitalar..."
                  w="full"
                  h="38px"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  px={3}
                  fontSize="sm"
                  outline="none"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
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
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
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
              form="categoria-despesa-form"
              disabled={saving}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
            >
              {saving ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {saving ? 'Salvando...' : 'Salvar categoria'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
