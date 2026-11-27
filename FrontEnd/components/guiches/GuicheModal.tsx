'use client';

import { useState, useEffect, FormEvent } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Box,
  Flex,
  Heading,
  Text,
  Button,
  IconButton,
  Input,
  VStack,
  HStack,
  Spinner,
  chakra,
} from '@chakra-ui/react';
import { guicheService } from '@/services/guicheService';
import { Guiche, GuicheCreate, GuicheUpdate } from '@/types/assistencial/guiche';

interface GuicheModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGuicheSaved: () => void;
  guicheParaEditar?: Guiche | null;
}

export function GuicheModal({ isOpen, onClose, onGuicheSaved, guicheParaEditar }: GuicheModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [ativo, setAtivo] = useState(true);

  const isEdicao = !!guicheParaEditar;

  useEffect(() => {
    if (isOpen) {
      if (guicheParaEditar) {
        setNome(guicheParaEditar.nome);
        setDescricao(guicheParaEditar.descricao || '');
        setAtivo(guicheParaEditar.ativo);
      } else {
        resetForm();
      }
    }
  }, [isOpen, guicheParaEditar]);

  const resetForm = () => {
    setNome('');
    setDescricao('');
    setAtivo(true);
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErro('O nome do guichê é obrigatório.');
      return;
    }

    setLoading(true);
    setErro('');

    try {
      if (isEdicao && guicheParaEditar) {
        const dados: GuicheUpdate = {
          nome: nome.trim(),
          descricao: descricao.trim() || undefined,
          ativo,
        };
        await guicheService.atualizar(guicheParaEditar.id, dados);
        toast.success('Guichê atualizado com sucesso!');
      } else {
        const dados: GuicheCreate = {
          nome: nome.trim(),
          descricao: descricao.trim() || undefined,
        };
        await guicheService.criar(dados);
        toast.success('Guichê criado com sucesso!');
      }
      onGuicheSaved();
      onClose();
    } catch (error: unknown) {
      const message =
        error instanceof Error && 'response' in error
          ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : 'Erro ao salvar guichê.';
      setErro(message || 'Erro ao salvar guichê.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={50}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg="bg.surface"
        rounded="3xl"
        boxShadow="2xl"
        w="full"
        maxW="md"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Header */}
        <Flex
          px={8}
          py={6}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
          bg="bg.subtle"
        >
          <Flex align="center" gap={4}>
            <Flex
              p={2.5}
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              rounded="xl"
              align="center"
              justify="center"
            >
              <Icon icon="lucide:monitor" width={24} height={24} />
            </Flex>
            <Box>
              <Heading size="md" fontWeight="black" color="fg.primary" textTransform="uppercase" letterSpacing="tight">
                {isEdicao ? 'Editar Guichê' : 'Novo Guichê'}
              </Heading>
              <Text fontSize="9px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="0.2em">
                {isEdicao ? 'Atualize os dados do guichê' : 'Cadastre um novo guichê de atendimento'}
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Form */}
        <chakra.form onSubmit={handleSubmit} p={8}>
          <VStack gap={6} align="stretch">
            {erro && (
              <Box
                p={4}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                rounded="xl"
              >
                <Text fontSize="xs" fontWeight="bold" color={{ base: 'red.600', _dark: 'red.400' }}>
                  {erro}
                </Text>
              </Box>
            )}

            {/* Nome */}
            <Box>
              <Text
                as="label"
                display="block"
                fontSize="10px"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="widest"
                mb={2}
              >
                Nome do Guichê *
              </Text>
              <Input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: GUICHÊ 01"
                maxLength={50}
                w="full"
                px={4}
                py={3}
                h="auto"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                fontWeight="bold"
                color="fg.primary"
                _focus={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  outline: 'none',
                }}
                autoFocus
              />
            </Box>

            {/* Descrição */}
            <Box>
              <Text
                as="label"
                display="block"
                fontSize="10px"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="widest"
                mb={2}
              >
                Descrição
              </Text>
              <Input
                type="text"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex: Guichê da recepção principal"
                maxLength={255}
                w="full"
                px={4}
                py={3}
                h="auto"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                fontWeight="bold"
                color="fg.primary"
                _focus={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  outline: 'none',
                }}
              />
            </Box>

            {/* Ativo (apenas na edição) */}
            {isEdicao && (
              <HStack gap={3}>
                <chakra.button
                  type="button"
                  onClick={() => setAtivo(!ativo)}
                  position="relative"
                  w={11}
                  h={6}
                  rounded="full"
                  transition="background 0.2s"
                  bg={ativo ? 'emerald.500' : 'bg.muted'}
                  cursor="pointer"
                >
                  <Box
                    position="absolute"
                    top="2px"
                    left="2px"
                    w={5}
                    h={5}
                    bg="white"
                    rounded="full"
                    boxShadow="sm"
                    transition="transform 0.2s"
                    transform={ativo ? 'translateX(20px)' : 'translateX(0)'}
                  />
                </chakra.button>
                <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                  {ativo ? 'Ativo' : 'Inativo'}
                </Text>
              </HStack>
            )}

            {/* Botões */}
            <Flex gap={3} pt={4}>
              <Button
                type="button"
                onClick={onClose}
                flex="1"
                px={6}
                py={3}
                h="auto"
                bg="bg.subtle"
                color="fg.secondary"
                rounded="xl"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                _hover={{ bg: 'bg.muted' }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                flex="1"
                px={6}
                py={3}
                h="auto"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                boxShadow="md"
                gap={2}
              >
                {loading ? (
                  <Spinner size="xs" />
                ) : (
                  <>
                    <Icon icon="lucide:check" width={16} height={16} />
                    {isEdicao ? 'Salvar' : 'Criar Guichê'}
                  </>
                )}
              </Button>
            </Flex>
          </VStack>
        </chakra.form>
      </Box>
    </Flex>
  );
}
