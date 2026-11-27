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
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { contaPagarService } from '@/services/contaPagarService';
import type { CadastroFinanceiro } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

interface CentroCustoFormModalProps {
  open: boolean;
  item?: CadastroFinanceiro | null;
  onClose: () => void;
  onSaved: () => void;
}

export function CentroCustoFormModal({
  open,
  item,
  onClose,
  onSaved,
}: CentroCustoFormModalProps) {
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
        await contaPagarService.updateCostCenter(item.id, { nome });
      } else {
        await contaPagarService.createCostCenter(nome);
      }
      toast.success(item ? 'Centro de custo atualizado!' : 'Centro de custo cadastrado!');
      onSaved();
      onClose();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Não foi possível salvar o centro de custo.');
      setErro(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box
      position="fixed"
      inset={0}
      zIndex={260}
      display="flex"
      alignItems="center"
      justifyContent="center"
      bg="blackAlpha.600"
      p={4}
      backdropFilter="blur(4px)"
    >
      <Flex
        direction="column"
        maxH="94vh"
        w="full"
        maxW="md"
        overflow="hidden"
        rounded="2xl"
        bg="bg.surface"
        shadow="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Header */}
        <Flex
          as="header"
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:building-2" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {item ? 'Editar centro de custo' : 'Novo centro de custo'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Centros de Custo
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar"
            color="fg.muted"
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box overflowY="auto" p={6}>
          <chakra.form
            key={item?.id ?? 'novo'}
            id="centro-custo-form"
            onSubmit={handleSubmit}
          >
            <Stack gap={4}>
              {erro && (
                <Flex
                  role="alert"
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'red.950' }}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  align="center"
                  gap={2}
                >
                  <Box flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text>{erro}</Text>
                </Flex>
              )}

              <Box as="label" display="block">
                <Text as="span" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Nome *
                </Text>
                <Input
                  autoFocus
                  name="nome"
                  required
                  minLength={2}
                  maxLength={100}
                  defaultValue={item?.nome ?? ''}
                  placeholder="Ex: Administrativo, Enfermaria, Farmácia..."
                  w="full"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  px={3.5}
                  h={10}
                  fontSize="sm"
                  _focus={{ bg: 'bg.surface', borderColor: 'blue.500' }}
                />
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Footer */}
        <Flex
          as="footer"
          justify="flex-end"
          align="center"
          gap={2.5}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={saving}
            rounded="xl"
            px={4}
            h={9}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="centro-custo-form"
            disabled={saving}
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            rounded="xl"
            px={5}
            h={9}
            fontSize="xs"
            fontWeight="semibold"
            gap={1.5}
          >
            <Icon icon="lucide:check" width={15} height={15} />
            {saving ? 'Salvando...' : 'Salvar centro de custo'}
          </Button>
        </Flex>
      </Flex>
    </Box>
  );
}
