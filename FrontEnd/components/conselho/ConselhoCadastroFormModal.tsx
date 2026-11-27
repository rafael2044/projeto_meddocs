'use client';

import { useState, FormEvent, useEffect } from 'react';
import {
  Badge,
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
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { conselhoService } from '@/services/conselhoService';
import { Conselho } from '@/types/accounts/profissional';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface ConselhoCadastroFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  paraEditar?: Conselho | null;
}

export function ConselhoCadastroFormModal({
  isOpen,
  onClose,
  onSuccess,
  paraEditar,
}: ConselhoCadastroFormModalProps) {
  const [nome, setNome] = useState('');
  const [sigla, setSigla] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNome(paraEditar?.nome || '');
      setSigla(paraEditar?.sigla || '');
      setErro('');
    }
  }, [isOpen, paraEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 3 || nome.trim().length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }

    if (sigla.trim().length < 2 || sigla.trim().length > 20) {
      setErro('A sigla deve ter entre 2 e 20 caracteres.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        nome: nome.trim(),
        sigla: sigla.trim().toUpperCase(),
      };

      if (paraEditar) {
        await conselhoService.update(paraEditar.id, payload);
        toast.success('Conselho atualizado!');
        onSuccess();
        onClose();
      } else {
        await conselhoService.criar(payload);
        toast.success('Conselho cadastrado!');
        setNome('');
        setSigla('');
        onSuccess();
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e: any) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Erro ao salvar o conselho.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="lg"
        overflow="hidden"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
        >
          <Flex align="center" gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="clarity:employee-group-line" width={24} height={24} />
            </Flex>
            <Box>
              <HStack gap={2}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {paraEditar ? 'Editar Conselho' : 'Novo Conselho'}
                </Heading>
                {paraEditar && (
                  <Badge
                    px={2}
                    py={0.5}
                    rounded="md"
                    fontSize="11px"
                    fontWeight="semibold"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    textTransform="none"
                  >
                    ID #{paraEditar.id}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Cadastro de órgãos e conselhos de classe profissional
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            p={2}
            minW="auto"
            h="auto"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Stack p={6} gap={5}>
          {erro && (
            <Flex
              p={3.5}
              bg={{ base: 'red.50', _dark: 'rgba(76, 5, 25, 0.4)' }}
              color={{ base: 'red.700', _dark: 'red.300' }}
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              align="center"
              gap={2.5}
            >
              <Box color={{ base: 'red.600', _dark: 'red.400' }} flexShrink={0}>
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text as="span">{erro}</Text>
            </Flex>
          )}

          <form id="conselho-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Nome do Conselho{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </Text>
                <Box position="relative">
                  <Flex
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:building-2" width={16} height={16} />
                  </Flex>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    placeholder="Ex.: Conselho Regional de Medicina..."
                    w="full"
                    pl={10}
                    pr={3.5}
                    py={2.5}
                    h="auto"
                    fontSize="sm"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}
                    outline="none"
                  />
                </Box>
              </Box>

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Sigla Oficial{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </Text>
                <Box position="relative">
                  <Flex
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:badge-check" width={16} height={16} />
                  </Flex>
                  <Input
                    type="text"
                    value={sigla}
                    onChange={(e) => setSigla(e.target.value)}
                    required
                    placeholder="Ex.: CRM, COREN, CRF, CRO..."
                    w="full"
                    pl={10}
                    pr={3.5}
                    py={2.5}
                    h="auto"
                    fontSize="sm"
                    textTransform="uppercase"
                    fontFamily="mono"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}
                    outline="none"
                  />
                </Box>
              </Box>
            </Stack>
          </form>
        </Stack>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={3}
        >
          <Button
            type="button"
            onClick={onClose}
            variant="ghost"
            px={4}
            py={2.5}
            h="auto"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="conselho-form"
            disabled={loading || !nome.trim() || sigla.trim().length < 2}
            colorPalette="blue"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            px={6}
            py={2.5}
            h="auto"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="lg"
            gap={2}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {paraEditar ? 'Salvar Alterações' : 'Cadastrar Conselho'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
