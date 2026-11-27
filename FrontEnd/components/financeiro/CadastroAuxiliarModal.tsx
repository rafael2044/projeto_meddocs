'use client';

import { FormEvent, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  IconButton,
  Input,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { CadastroFinanceiro } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

export function CadastroAuxiliarModal({
  open,
  title,
  onClose,
  onSave,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSave: (nome: string) => Promise<CadastroFinanceiro>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const nome = String(new FormData(event.currentTarget).get('nome'));
    try {
      await onSave(nome);
      toast.success(`${title} cadastrado!`);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível realizar o cadastro.'));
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
      <Box
        w="full"
        maxW="md"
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
          <Box>
            <Heading as="h2" size="md" fontWeight="bold" color="fg.primary">
              Novo cadastro
            </Heading>
            <Text
              fontSize="10px"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
              color="fg.muted"
            >
              {title}
            </Text>
          </Box>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Fechar"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <chakra.form onSubmit={submit} p={6}>
          <Stack gap={4}>
            {error && (
              <Text
                rounded="xl"
                bg={{ base: 'red.50', _dark: 'red.950' }}
                p={3}
                fontSize="sm"
                fontWeight="bold"
                color={{ base: 'red.600', _dark: 'red.300' }}
              >
                {error}
              </Text>
            )}

            <Box as="label">
              <Text
                as="span"
                mb={1.5}
                display="block"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                color="fg.muted"
              >
                Nome *
              </Text>
              <Input
                autoFocus
                required
                minLength={2}
                maxLength={100}
                name="nome"
                w="full"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.input"
                bg="bg.surface"
                color="fg.primary"
                px={4}
                py={2.5}
                fontSize="sm"
              />
            </Box>

            <Flex justify="flex-end" align="center" gap={3} pt={2}>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                px={4}
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                color="fg.secondary"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                colorPalette="blue"
                disabled={saving}
                rounded="xl"
                px={5}
                py={2.5}
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
              >
                {saving ? 'Salvando...' : 'Cadastrar'}
              </Button>
            </Flex>
          </Stack>
        </chakra.form>
      </Box>
    </Box>
  );
}
