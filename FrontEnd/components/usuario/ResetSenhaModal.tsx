'use client';

import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  Text,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '@/utils/apiError';

export function ResetSenhaModal({
  nome,
  onClose,
  onReset,
}: {
  nome: string;
  onClose: () => void;
  onReset: (senha: string) => Promise<void>;
}) {
  const [senha, setSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  async function salvar(event: FormEvent) {
    event.preventDefault();
    if (salvando) return;
    setSalvando(true);
    setErro('');
    try {
      await onReset(senha);
      toast.success('Senha temporária definida.');
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível resetar a senha.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      p={4}
      backdropFilter="blur(4px)"
    >
      <chakra.form
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-senha-titulo"
        onSubmit={salvar}
        w="full"
        maxW="md"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="2xl"
      >
        <Flex
          as="header"
          align="center"
          gap={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: '#020617' }}
          px={6}
          py={4}
        >
          <Flex
            as="span"
            h={11}
            w={11}
            align="center"
            justify="center"
            rounded="xl"
            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
            color={{ base: 'blue.600', _dark: 'blue.400' }}
          >
            <Icon icon="lucide:key-round" width={20} height={20} />
          </Flex>
          <Box>
            <Heading as="h2" id="reset-senha-titulo" fontSize="md" fontWeight="bold" color="fg.primary">
              Resetar senha
            </Heading>
            <Text fontSize="xs" color="fg.muted">
              {nome}
            </Text>
          </Box>
        </Flex>

        <VStack align="stretch" gap={4} p={6}>
          <Text fontSize="sm" color="fg.secondary">
            O reset encerra as sessões da conta em todas as unidades. O usuário deverá definir outra senha no próximo acesso.
          </Text>
          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
            Senha temporária
            <Input
              autoFocus
              required
              type="password"
              minLength={6}
              maxLength={72}
              autoComplete="new-password"
              disabled={salvando}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              mt={1.5}
              w="full"
              rounded="xl"
              borderWidth="1px"
              borderColor="border.strong"
              bg="transparent"
              px={4}
              py={2.5}
              h="auto"
              fontSize="sm"
              color="fg.primary"
              _focus={{
                borderColor: 'blue.500',
                boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                outline: 'none',
              }}
            />
          </chakra.label>
          {erro && (
            <Text role="alert" fontSize="sm" color={{ base: 'red.600', _dark: 'red.400' }}>
              {erro}
            </Text>
          )}
        </VStack>

        <Flex
          as="footer"
          justify="flex-end"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: '#020617' }}
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={salvando}
            px={3}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={salvando}
            rounded="xl"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            px={4}
            py={2.5}
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            color="white"
            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
          >
            {salvando ? 'Salvando...' : 'Definir senha temporária'}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
