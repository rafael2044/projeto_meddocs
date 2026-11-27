'use client';

import { useState, FormEvent, useEffect } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { unidadeMedidaService } from '@/services/unidadeMedidaService';
import { UnidadeMedida } from '@/types/estoque/unidadeMedida';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface UnidadeMedidaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  paraEditar?: UnidadeMedida | null;
}

export function UnidadeMedidaFormModal({
  isOpen,
  onClose,
  onSuccess,
  paraEditar,
}: UnidadeMedidaFormModalProps) {
  const [nome, setNome] = useState('');
  const [sigla, setSigla] = useState('');
  const [descricao, setDescricao] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNome(paraEditar?.nome || '');
      setSigla(paraEditar?.sigla || '');
      setDescricao(paraEditar?.descricao || '');
      setAtivo(paraEditar?.ativo ?? true);
      setErro('');
    }
  }, [isOpen, paraEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 2 || nome.trim().length > 100) {
      setErro('O nome deve ter entre 2 e 100 caracteres.');
      return;
    }

    if (sigla.trim().length < 1 || sigla.trim().length > 10) {
      setErro('A sigla deve ter entre 1 e 10 caracteres.');
      return;
    }

    if (descricao.trim().length > 0 && descricao.trim().length > 500) {
      setErro('A descrição deve ter no máximo 500 caracteres.');
      return;
    }

    setLoading(true);

    try {
      if (paraEditar) {
        await unidadeMedidaService.update(paraEditar.id, {
          nome: nome.trim(),
          sigla: sigla.trim().toUpperCase(),
          descricao: descricao.trim() || undefined,
          ativo,
        });
        toast.success('Unidade de medida atualizada!');
        onSuccess();
        onClose();
      } else {
        await unidadeMedidaService.criar({
          nome: nome.trim(),
          sigla: sigla.trim().toUpperCase(),
          descricao: descricao.trim() || undefined,
        });
        toast.success('Unidade de medida cadastrada!');
        setNome('');
        setSigla('');
        setDescricao('');
        onSuccess();
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e: any) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Erro ao salvar a unidade de medida.';
      setErro(mensagem);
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
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:ruler" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {paraEditar ? 'Editar Unidade' : 'Nova Unidade'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Unidades de Medida de Produtos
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
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box p={6}>
          <Stack gap={5}>
            {erro && (
              <Flex
                p={3.5}
                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                align="center"
                gap={2.5}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text>{erro}</Text>
              </Flex>
            )}

            <chakra.form id="unidade-medida-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={3.5}>
                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Nome <Text as="span" color="red.500">*</Text>
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:ruler" width={16} height={16} />
                      </Box>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                        placeholder="Ex: Comprimido, Caixa..."
                        pl={10}
                        pr={3.5}
                        py={2.5}
                        h="auto"
                        fontSize="sm"
                        rounded="xl"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.primary"
                        _placeholder={{ color: 'fg.muted' }}
                        _focus={{
                          borderColor: 'blue.500',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                        }}
                      />
                    </Box>
                  </GridItem>

                  <GridItem>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Sigla <Text as="span" color="red.500">*</Text>
                    </Text>
                    <Input
                      type="text"
                      value={sigla}
                      onChange={(e) => setSigla(e.target.value.toUpperCase())}
                      required
                      maxLength={10}
                      placeholder="Ex: CPR"
                      px={3.5}
                      py={2.5}
                      h="auto"
                      fontSize="sm"
                      fontFamily="mono"
                      textTransform="uppercase"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                      }}
                    />
                  </GridItem>
                </Grid>

                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Descrição{' '}
                    <Text as="span" color="fg.muted" fontWeight="normal">
                      (Opcional)
                    </Text>
                  </Text>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    rows={3}
                    placeholder="Detalhes sobre a unidade de medida..."
                    px={3.5}
                    py={2.5}
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}
                    resize="none"
                  />
                </Box>

                {paraEditar && (
                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    _hover={{ borderColor: { base: 'blue.300', _dark: 'blue.700' } }}
                    cursor="pointer"
                  >
                    <chakra.input
                      type="checkbox"
                      checked={ativo}
                      onChange={(e) => setAtivo(e.target.checked)}
                      w={4}
                      h={4}
                      accentColor="blue.600"
                    />
                    <Text fontSize="xs" fontWeight="medium" color="fg.primary">
                      Unidade de medida ativa no sistema
                    </Text>
                  </chakra.label>
                )}
              </Stack>
            </chakra.form>
          </Stack>
        </Box>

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
            form="unidade-medida-form"
            disabled={loading || !nome.trim() || !sigla.trim()}
            px={5}
            py={2.5}
            h="auto"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="md"
          >
            <HStack gap={2}>
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={16} height={16} />
              )}
              <Text>{paraEditar ? 'Salvar Alterações' : 'Cadastrar Unidade'}</Text>
            </HStack>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
