'use client';

import { useState } from 'react';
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
import { usuarioService } from '@/services/usuarioService';
import { clearAccessToken } from '@/services/api';

interface AlterarSenhaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AlterarSenhaModal({ isOpen, onClose }: AlterarSenhaModalProps) {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSenhaAtual, setShowSenhaAtual] = useState(false);
  const [showNovaSenha, setShowNovaSenha] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    setSucesso('');

    if (novaSenha !== confirmarSenha) {
      setErro('A confirmação de senha não confere.');
      return;
    }

    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }

    try {
      setLoading(true);
      await usuarioService.alterarSenha(senhaAtual, novaSenha);
      setSucesso('Senha alterada para todas as instituições. Entre novamente.');
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');
      setTimeout(() => {
        clearAccessToken();
        window.location.assign('/login');
      }, 1500);
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { detail?: string } } };
      setErro(axiosError.response?.data?.detail || 'Erro ao alterar senha.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSenhaAtual('');
    setNovaSenha('');
    setConfirmarSenha('');
    setErro('');
    setSucesso('');
    onClose();
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      zIndex={200}
      align="center"
      justify="center"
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
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
        >
          <HStack gap={3}>
            <Flex
              p={2}
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              rounded="lg"
              color="blue.600"
              align="center"
              justify="center"
            >
              <Icon icon="lucide:lock" width={20} height={20} />
            </Flex>
            <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
              Alterar Senha
            </Heading>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            onClick={handleClose}
            color="fg.muted"
            rounded="lg"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Formulário */}
        <chakra.form onSubmit={handleSubmit} p={6}>
          <Stack gap={5}>
            {/* Senha Atual */}
            <Box>
              <Text
                as="label"
                display="block"
                fontSize="2xs"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="widest"
                mb={2}
              >
                Senha Atual
              </Text>
              <Box position="relative">
                <Input
                  type={showSenhaAtual ? 'text' : 'password'}
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  required
                  w="full"
                  px={4}
                  py={3}
                  pr={10}
                  borderColor="border.input"
                  rounded="xl"
                  bg="bg.surface"
                  fontSize="sm"
                  fontWeight="medium"
                  color="fg.primary"
                  _focus={{ borderColor: 'blue.500' }}
                  placeholder="Digite sua senha atual"
                />
                <IconButton
                  type="button"
                  aria-label="Mostrar ou ocultar senha atual"
                  variant="ghost"
                  size="xs"
                  onClick={() => setShowSenhaAtual(!showSenhaAtual)}
                  position="absolute"
                  right={2}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  _hover={{ color: 'fg.primary' }}
                >
                  <Icon icon={showSenhaAtual ? 'lucide:eye-off' : 'lucide:eye'} width={16} height={16} />
                </IconButton>
              </Box>
            </Box>

            {/* Nova Senha */}
            <Box>
              <Text
                as="label"
                display="block"
                fontSize="2xs"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="widest"
                mb={2}
              >
                Nova Senha
              </Text>
              <Box position="relative">
                <Input
                  type={showNovaSenha ? 'text' : 'password'}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  required
                  minLength={6}
                  w="full"
                  px={4}
                  py={3}
                  pr={10}
                  borderColor="border.input"
                  rounded="xl"
                  bg="bg.surface"
                  fontSize="sm"
                  fontWeight="medium"
                  color="fg.primary"
                  _focus={{ borderColor: 'blue.500' }}
                  placeholder="Mínimo 6 caracteres"
                />
                <IconButton
                  type="button"
                  aria-label="Mostrar ou ocultar nova senha"
                  variant="ghost"
                  size="xs"
                  onClick={() => setShowNovaSenha(!showNovaSenha)}
                  position="absolute"
                  right={2}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  _hover={{ color: 'fg.primary' }}
                >
                  <Icon icon={showNovaSenha ? 'lucide:eye-off' : 'lucide:eye'} width={16} height={16} />
                </IconButton>
              </Box>
            </Box>

            {/* Confirmar Nova Senha */}
            <Box>
              <Text
                as="label"
                display="block"
                fontSize="2xs"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="widest"
                mb={2}
              >
                Confirmar Nova Senha
              </Text>
              <Input
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                required
                w="full"
                px={4}
                py={3}
                borderColor="border.input"
                rounded="xl"
                bg="bg.surface"
                fontSize="sm"
                fontWeight="medium"
                color="fg.primary"
                _focus={{ borderColor: 'blue.500' }}
                placeholder="Repita a nova senha"
              />
            </Box>

            {/* Mensagens */}
            {erro && (
              <HStack
                gap={2}
                p={3}
                bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.25)' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                rounded="xl"
              >
                <Box color="red.500" flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text fontSize="xs" fontWeight="bold" color={{ base: 'red.600', _dark: 'red.400' }}>
                  {erro}
                </Text>
              </HStack>
            )}

            {sucesso && (
              <HStack
                gap={2}
                p={3}
                bg={{ base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.25)' }}
                borderWidth="1px"
                borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                rounded="xl"
              >
                <Box color="emerald.500" flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:check-circle" width={16} height={16} />
                </Box>
                <Text fontSize="xs" fontWeight="bold" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                  {sucesso}
                </Text>
              </HStack>
            )}

            {/* Botões */}
            <HStack gap={3} pt={2}>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                flex={1}
                px={4}
                py={3}
                h="auto"
                borderColor="border.input"
                color="fg.secondary"
                rounded="xl"
                fontWeight="bold"
                fontSize="xs"
                textTransform="uppercase"
                letterSpacing="widest"
                _hover={{ bg: 'bg.subtle' }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                flex={1}
                px={4}
                py={3}
                h="auto"
                bg="blue.600"
                color="white"
                rounded="xl"
                fontWeight="black"
                fontSize="xs"
                textTransform="uppercase"
                letterSpacing="widest"
                shadow="md"
                _hover={{ bg: 'blue.700' }}
              >
                {loading ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <>
                    <Icon icon="lucide:save" width={16} height={16} />
                    Salvar
                  </>
                )}
              </Button>
            </HStack>
          </Stack>
        </chakra.form>
      </Box>
    </Flex>
  );
}
