'use client';

import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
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
  const [mostrarSenha, setMostrarSenha] = useState(false);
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
      zIndex={180}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.55)"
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
        shadow="xl"
      >
        <Flex
          as="header"
          align="center"
          justify="space-between"
          gap={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          px={6}
          py={4}
        >
          <HStack gap={3} minW={0}>
            <Flex
              h={9}
              w={9}
              align="center"
              justify="center"
              rounded="lg"
              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:key-round" width={18} height={18} />
            </Flex>
            <Box minW={0}>
              <Heading as="h2" id="reset-senha-titulo" fontSize="md" fontWeight="bold" color="fg.primary">
                Resetar senha
              </Heading>
              <Text fontSize="xs" color="fg.muted" truncate>
                {nome}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        <Stack gap={4} p={6}>
          <Text fontSize="xs" color="fg.muted" lineHeight={1.5}>
            O reset encerra as sessões ativas da conta. O usuário deverá definir uma nova senha no próximo login.
          </Text>

          <Box>
            <chakra.label
              htmlFor="reset-senha-temporaria"
              display="block"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              mb={1.5}
            >
              Senha temporária
            </chakra.label>
            <Box position="relative">
              <Input
                id="reset-senha-temporaria"
                autoFocus
                required
                type={mostrarSenha ? 'text' : 'password'}
                minLength={6}
                maxLength={72}
                autoComplete="new-password"
                disabled={salvando}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                h="42px"
                pr={10}
                rounded="lg"
                borderColor="border.input"
                bg="bg.surface"
                fontSize="sm"
                color="fg.primary"
                _focus={{ borderColor: 'brand.500' }}
              />
              <IconButton
                type="button"
                aria-label="Mostrar ou ocultar senha"
                variant="ghost"
                size="xs"
                onClick={() => setMostrarSenha((prev) => !prev)}
                position="absolute"
                right={2}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
              >
                <Icon icon={mostrarSenha ? 'lucide:eye-off' : 'lucide:eye'} width={16} height={16} />
              </IconButton>
            </Box>
          </Box>

          {erro && (
            <HStack
              role="alert"
              gap={2}
              p={3}
              rounded="lg"
              bg={{ base: 'red.50', _dark: 'rgba(239, 68, 68, 0.14)' }}
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'rgba(239, 68, 68, 0.3)' }}
            >
              <Box color="red.500" display="inline-flex" flexShrink={0}>
                <Icon icon="lucide:alert-circle" width={15} height={15} />
              </Box>
              <Text fontSize="xs" color={{ base: 'red.700', _dark: 'red.300' }}>
                {erro}
              </Text>
            </HStack>
          )}
        </Stack>

        <Flex
          as="footer"
          justify="flex-end"
          gap={2.5}
          borderTopWidth="1px"
          borderColor="border.subtle"
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={salvando}
            h="38px"
            px={4}
            rounded="lg"
            borderColor="border.input"
            fontSize="xs"
            fontWeight="medium"
            color="fg.secondary"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={salvando}
            h="38px"
            px={4}
            rounded="lg"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            fontSize="xs"
            fontWeight="semibold"
            color="white"
          >
            {salvando ? 'Salvando...' : 'Definir senha temporária'}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
