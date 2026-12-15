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
  Spinner,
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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={180}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <chakra.form
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-senha-titulo"
        onSubmit={salvar}
        w="full"
        maxW="md"
        overflow="hidden"
        rounded="md"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        bg={swissSurface}
        shadow="xl"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          as="header"
          align="flex-start"
          justify="space-between"
          gap={4}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          px={6}
          py={4.5}
        >
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              SEGURANÇA DE CONTA • MEDDOCS
            </Text>
            <Heading
              as="h2"
              id="reset-senha-titulo"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Resetar Senha
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5} truncate>
              {nome}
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
            onClick={onClose}
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Stack gap={4} p={6}>
          <HStack
            align="flex-start"
            px={3.5}
            py={2.5}
            bg={swissSubtle}
            borderWidth="1px"
            borderColor={swissBorder}
            borderLeftWidth="3px"
            borderLeftColor={swissAccent}
            rounded="sm"
            gap={2.5}
          >
            <Box color={swissAccent} mt={0.5} flexShrink={0}>
              <Icon icon="lucide:key-round" width={15} height={15} />
            </Box>
            <Text fontSize="xs" color={swissFgSecondary} lineHeight="1.5">
              O reset encerra as sessões ativas da conta. O usuário deverá definir uma nova senha no próximo login.
            </Text>
          </HStack>

          <Box>
            <chakra.label
              htmlFor="reset-senha-temporaria"
              display="block"
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color={swissFgMuted}
              mb={1.5}
            >
              Senha temporária <Box as="span" color={swissAccent}>*</Box>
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
                h="38px"
                pr={10}
                rounded="sm"
                borderColor={swissBorder}
                bg={swissSurface}
                fontSize="sm"
                color={swissFgPrimary}
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              <IconButton
                type="button"
                aria-label="Mostrar ou ocultar senha"
                variant="ghost"
                size="xs"
                h="28px"
                w="28px"
                rounded="sm"
                onClick={() => setMostrarSenha((prev) => !prev)}
                position="absolute"
                right={1.5}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                cursor="pointer"
                _hover={{ bg: swissSubtle, color: swissFgPrimary }}
              >
                <Icon icon={mostrarSenha ? 'lucide:eye-off' : 'lucide:eye'} width={15} height={15} />
              </IconButton>
            </Box>
          </Box>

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
              <Icon icon="lucide:alert-circle" width={15} height={15} />
              <Text fontWeight="medium">{erro}</Text>
            </HStack>
          )}
        </Stack>

        {/* Rodapé Editorial */}
        <Flex
          as="footer"
          align="center"
          justify="flex-end"
          gap={2}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          px={6}
          py={3.5}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={salvando}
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
            disabled={salvando}
            h="36px"
            px={5}
            rounded="sm"
            bg={swissInk}
            _hover={{ bg: swissInkHover }}
            fontSize="xs"
            fontWeight="600"
            letterSpacing="0.02em"
            color="white"
            gap={1.5}
            cursor="pointer"
          >
            {salvando ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={14} height={14} />
            )}
            {salvando ? 'Salvando...' : 'Definir senha temporária'}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
