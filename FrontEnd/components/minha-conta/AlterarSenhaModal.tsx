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
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      zIndex={200}
      align="center"
      justify="center"
      p={4}
      role="dialog"
      aria-modal="true"
      aria-labelledby="alterar-senha-titulo"
      aria-describedby="alterar-senha-descricao"
    >
      <Flex
        direction="column"
        bg="bg.surface"
        color="fg.primary"
        rounded="md"
        shadow="xl"
        w="full"
        maxW="md"
        maxH="90vh"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="flex-start"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={9}
              h={9}
              bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
              rounded="sm"
              borderWidth="1px"
              borderColor="border.subtle"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:key-round" width={18} height={18} />
            </Flex>
            <Box>
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.18em" textTransform="uppercase" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>SEGURANÇA • MINHA CONTA</Text>
              <Heading id="alterar-senha-titulo" as="h2" fontSize="xl" fontWeight="700" letterSpacing="-0.02em" lineHeight={1.1} color="fg.primary" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>
                Alterar Senha
              </Heading>
              <Text id="alterar-senha-descricao" fontSize="xs" color="fg.muted" mt={1}>
                Você será desconectado após salvar
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            minW="30px"
            onClick={handleClose}
            color="fg.muted"
            rounded="sm"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Formulário */}
        <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
          <chakra.form id="alterar-senha-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Box>
                <chakra.label
                  htmlFor="alterar-senha-atual"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Senha atual <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                </chakra.label>
                <Box position="relative">
                  <Input
                    id="alterar-senha-atual"
                    type={showSenhaAtual ? 'text' : 'password'}
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    required
                    autoComplete="current-password"
                    h="38px"
                    pr={10}
                    borderColor="border.subtle"
                    rounded="sm"
                    bg="bg.surface"
                    fontSize="sm"
                    color="fg.primary"
                    _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                    placeholder="Digite sua senha atual"
                  />
                  <IconButton
                    type="button"
                    aria-label="Mostrar ou ocultar senha atual"
                    variant="ghost"
                    size="xs"
                    rounded="sm"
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
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Nova senha <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                </chakra.label>
                <Box position="relative">
                  <Input
                    id="alterar-nova-senha"
                    type={showNovaSenha ? 'text' : 'password'}
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    required
                    autoComplete="new-password"
                    minLength={6}
                    h="38px"
                    pr={10}
                    borderColor="border.subtle"
                    rounded="sm"
                    bg="bg.surface"
                    fontSize="sm"
                    color="fg.primary"
                    _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                    placeholder="Mínimo 6 caracteres"
                  />
                  <IconButton
                    type="button"
                    aria-label="Mostrar ou ocultar nova senha"
                    variant="ghost"
                    size="xs"
                    rounded="sm"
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
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Confirmar nova senha <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                </chakra.label>
                <Input
                  id="alterar-confirmar-senha"
                  type="password"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  required
                  autoComplete="new-password"
                  h="38px"
                  borderColor="border.subtle"
                  rounded="sm"
                  bg="bg.surface"
                  fontSize="sm"
                  color="fg.primary"
                  _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                  placeholder="Repita a nova senha"
                />
              </Box>

              {/* Checklist rápido de validação */}
              <HStack gap={3} flexWrap="wrap" p={3} bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm" fontSize="11px" color="fg.muted">
                <HStack gap={1.5} color={tamanhoOk ? { base: 'emerald.600', _dark: 'emerald.400' } : 'fg.muted'}>
                  <Icon icon={tamanhoOk ? 'lucide:check-circle-2' : 'lucide:circle'} width={14} height={14} />
                  <Text>Mín. 6 caracteres</Text>
                </HStack>
                <HStack gap={1.5} color={confirmacaoOk ? { base: 'emerald.600', _dark: 'emerald.400' } : 'fg.muted'}>
                  <Icon icon={confirmacaoOk ? 'lucide:check-circle-2' : 'lucide:circle'} width={14} height={14} />
                  <Text>Senhas conferem</Text>
                </HStack>
              </HStack>

              {erro && (
                <HStack
                  role="alert"
                  gap={2}
                  p={3}
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text fontSize="xs" fontWeight="medium" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                    {erro}
                  </Text>
                </HStack>
              )}

              {sucesso && (
                <HStack
                  role="status"
                  gap={2}
                  p={3}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  rounded="sm"
                >
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:check-circle" width={16} height={16} />
                  </Box>
                  <Text fontSize="xs" fontWeight="medium" color={{ base: 'emerald.700', _dark: 'emerald.300' }}>
                    {sucesso}
                  </Text>
                </HStack>
              )}

            </Stack>
          </chakra.form>
        </Box>

        <Flex gap={3} px={6} py={3.5} justify="space-between" align="center" flexWrap="wrap" bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
          <Text fontSize="11px" color="fg.muted">* Campos obrigatórios</Text>
          <HStack gap={2} flexWrap="wrap">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              h="36px"
              px={4}
              borderColor="border.subtle"
              color="fg.secondary"
              rounded="sm"
              fontSize="xs"
              fontWeight="medium"
              _hover={{ bg: 'bg.subtle' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="alterar-senha-form"
              disabled={loading}
              h="36px"
              px={5}
              bg={{ base: 'brand.600', _dark: 'brand.500' }}
              color="white"
              rounded="sm"
              fontSize="xs"
              fontWeight="semibold"
              _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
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
        </Flex>
      </Flex>
    </Flex>
  );
}
