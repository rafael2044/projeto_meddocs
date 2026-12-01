'use client';

import { useState, FormEvent, useEffect } from 'react';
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
import {
  admissaoService,
  cadastrosInternacao,
  OpcaoInternacao,
  TipoCadastroInternacao,
} from '@/services/admissaoService';
import { getApiErrorMessage } from '@/utils/apiError';

interface OpcaoInternacaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tipo: TipoCadastroInternacao;
  paraEditar?: OpcaoInternacao | null;
}

export function OpcaoInternacaoFormModal({
  isOpen,
  onClose,
  onSuccess,
  tipo,
  paraEditar,
}: OpcaoInternacaoFormModalProps) {
  const [nome, setNome] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNome(paraEditar?.nome || '');
      setErro('');
    }
  }, [isOpen, paraEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 1 || nome.trim().length > 150) {
      setErro('O nome deve ter entre 1 e 150 caracteres.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        nome: nome.trim(),
        ativo: paraEditar?.ativo ?? true,
      };

      if (paraEditar) {
        await admissaoService.salvar(tipo, payload, paraEditar.id);
        toast.success('Opção atualizada!');
        onSuccess();
        onClose();
      } else {
        await admissaoService.salvar(tipo, payload);
        toast.success('Opção cadastrada!');
        setNome('');
        onSuccess();
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao salvar a opção.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="md"
        overflow="hidden"
        direction="column"
      >
        {/* Header */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.950' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:list-checks" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {paraEditar ? 'Editar Opção' : 'Nova Opção'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Categoria:{' '}
                <Text as="span" fontWeight="semibold" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  {cadastrosInternacao[tipo]}
                </Text>
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            onClick={onClose}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Stack p={6} gap={5}>
          {erro && (
            <HStack
              p={3.5}
              bg={{ base: 'red.50', _dark: 'red.950' }}
              color={{ base: 'red.600', _dark: 'red.400' }}
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'red.800' }}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              gap={2.5}
            >
              <Box flexShrink={0} display="flex">
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text>{erro}</Text>
            </HStack>
          )}

          <chakra.form id="opcao-internacao-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Box>
                <chakra.label
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Nome da Opção{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </chakra.label>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                    display="flex"
                  >
                    <Icon icon="lucide:tag" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    maxLength={150}
                    placeholder="Digite o nome da opção..."
                    pl={10}
                    pr={3.5}
                    h={10}
                    fontSize="sm"
                    rounded="xl"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    _focus={{ borderColor: 'brand.500' }}
                  />
                </Box>
              </Box>
            </Stack>
          </chakra.form>
        </Stack>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            rounded="xl"
            px={4}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="opcao-internacao-form"
            disabled={loading || !nome.trim()}
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            rounded="xl"
            px={5}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
            {paraEditar ? 'Salvar Alterações' : 'Cadastrar Opção'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
