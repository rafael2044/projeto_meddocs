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

  const tamanhoOk = novaSenha.length >= 6;
  const confirmacaoOk = confirmarSenha.length > 0 && novaSenha === confirmarSenha;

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
      setSucesso('Senha alterada com sucesso. Faça login novamente.');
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
      bg="rgba(15, 23, 42, 0.55)"
      backdropFilter="blur(4px)"
      zIndex={200}
      align="center"
      justify="center"
      p={4}
    >
      <Box
        bg="bg.surface"
        rounded="2xl"
        shadow="xl"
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
              w={9}
              h={9}
              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.14)' }}
              rounded="lg"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:key-round" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                Alterar Senha
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Você será desconectado após salvar
              </Text>
            </Box>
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
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Formulário */}
        <chakra.form onSubmit={handleSubmit} p={6}>
          <Stack gap={4}>
            <Box>
              <chakra.label
                htmlFor="alterar-senha-atual"
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                Senha atual
              </chakra.label>
              <Box position="relative">
                <Input
                  id="alterar-senha-atual"
                  type={showSenhaAtual ? 'text' : 'password'}
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  required
                  h="42px"
                  pr={10}
                  borderColor="border.input"
                  rounded="lg"
                  bg="bg.surface"
                  fontSize="sm"
                  color="fg.primary"
                  _focus={{ borderColor: 'brand.500' }}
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

            <Box>
              <chakra.label
                htmlFor="alterar-nova-senha"
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                Nova senha
              </chakra.label>
              <Box position="relative">
                <Input
                  id="alterar-nova-senha"
                  type={showNovaSenha ? 'text' : 'password'}
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  required
                  minLength={6}
                  h="42px"
                  pr={10}
                  borderColor="border.input"
                  rounded="lg"
                  bg="bg.surface"
                  fontSize="sm"
                  color="fg.primary"
                  _focus={{ borderColor: 'brand.500' }}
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

            <Box>
              <chakra.label
                htmlFor="alterar-confirmar-senha"
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb={1.5}
              >
                Confirmar nova senha
              </chakra.label>
              <Input
                id="alterar-confirmar-senha"
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                required
                h="42px"
                borderColor="border.input"
                rounded="lg"
                bg="bg.surface"
                fontSize="sm"
                color="fg.primary"
                _focus={{ borderColor: 'brand.500' }}
                placeholder="Repita a nova senha"
              />
            </Box>

            {/* Checklist rápido de validação */}
            <HStack gap={4} fontSize="xs" color="fg.muted">
              <HStack gap={1.5} color={tamanhoOk ? 'emerald.600' : 'fg.muted'}>
                <Icon icon={tamanhoOk ? 'lucide:check-circle-2' : 'lucide:circle'} width={14} height={14} />
                <Text>Mín. 6 caracteres</Text>
              </HStack>
              <HStack gap={1.5} color={confirmacaoOk ? 'emerald.600' : 'fg.muted'}>
                <Icon icon={confirmacaoOk ? 'lucide:check-circle-2' : 'lucide:circle'} width={14} height={14} />
                <Text>Senhas conferem</Text>
              </HStack>
            </HStack>

            {erro && (
              <HStack
                gap={2}
                p={3}
                bg={{ base: 'red.50', _dark: 'rgba(239, 68, 68, 0.14)' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(239, 68, 68, 0.3)' }}
                rounded="lg"
              >
                <Box color="red.500" flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text fontSize="xs" fontWeight="medium" color={{ base: 'red.700', _dark: 'red.300' }}>
                  {erro}
                </Text>
              </HStack>
            )}

            {sucesso && (
              <HStack
                gap={2}
                p={3}
                bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' }}
                borderWidth="1px"
                borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                rounded="lg"
              >
                <Box color="emerald.500" flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:check-circle" width={16} height={16} />
                </Box>
                <Text fontSize="xs" fontWeight="medium" color={{ base: 'emerald.700', _dark: 'emerald.300' }}>
                  {sucesso}
                </Text>
              </HStack>
            )}

            <HStack gap={3} pt={2} justify="flex-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                h="40px"
                px={4}
                borderColor="border.input"
                color="fg.secondary"
                rounded="lg"
                fontSize="sm"
                fontWeight="medium"
                _hover={{ bg: 'bg.subtle' }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                h="40px"
                px={5}
                bg="brand.600"
                color="white"
                rounded="lg"
                fontSize="sm"
                fontWeight="semibold"
                _hover={{ bg: 'brand.700' }}
                gap={2}
              >
                {loading ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <>
                    <Icon icon="lucide:save" width={15} height={15} />
                    Salvar nova senha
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
