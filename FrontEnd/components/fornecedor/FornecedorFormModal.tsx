'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { FornecedorCreate } from '@/types/estoque/fornecedor';
import { fornecedorService } from '@/services/fornecedorService';
import { maskCNPJ, maskTelefone, removerMascara } from '@/utils/masks';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface FornecedorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  fornecedorParaEditar?: any | null;
  simpleMode?: boolean;
  onCreated?: (id: number) => void;
  zIndex?: number;
}

export function FornecedorFormModal({
  isOpen,
  onClose,
  onSuccess,
  fornecedorParaEditar,
  simpleMode = false,
  onCreated,
  zIndex = 70,
}: FornecedorFormModalProps) {
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const resetarFormulario = () => {
    setRazaoSocial('');
    setNomeFantasia('');
    setCnpj('');
    setTelefone('');
    setEmail('');
    setErro('');
  };

  useEffect(() => {
    if (isOpen) {
      if (fornecedorParaEditar) {
        setRazaoSocial(fornecedorParaEditar.razao_social);
        setNomeFantasia(fornecedorParaEditar.nome_fantasia || '');
        setCnpj(maskCNPJ(fornecedorParaEditar.cnpj));
        setTelefone(maskTelefone(fornecedorParaEditar.telefone || ''));
        setEmail(fornecedorParaEditar.email || '');
      } else {
        resetarFormulario();
      }
    }
  }, [isOpen, fornecedorParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (razaoSocial.length < 3) return setErro('Razão Social muito curta.');
    if (removerMascara(cnpj).length !== 14) return setErro('CNPJ inválido.');

    setLoading(true);
    setErro('');

    try {
      const payload = {
        razao_social: razaoSocial,
        nome_fantasia: nomeFantasia ? nomeFantasia : undefined,
        cnpj: removerMascara(cnpj),
        telefone: telefone ? removerMascara(telefone) : undefined,
        email: email ? email.toLowerCase() : undefined,
      };

      if (fornecedorParaEditar) {
        await fornecedorService.update(fornecedorParaEditar.id, payload);
        toast.success('Fornecedor atualizado!');
        onSuccess();
        onClose();
      } else {
        const novo = await fornecedorService.create(payload as FornecedorCreate);
        toast.success('Fornecedor cadastrado!');
        if (simpleMode && onCreated) {
          onCreated(novo.id);
          onClose();
          return;
        }
        onSuccess();
        resetarFormulario();
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao processar fornecedor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset="0"
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
      zIndex={zIndex}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="xl"
        overflow="hidden"
        direction="column"
        maxH="92vh"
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
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:truck" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {simpleMode ? 'Novo Fornecedor' : fornecedorParaEditar ? 'Editar Fornecedor' : 'Novo Fornecedor'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {simpleMode ? 'Cadastro rápido de parceiro comercial' : 'Dados fiscais e contato comercial do fornecedor'}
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
        <Box p={6} overflowY="auto">
          <Stack gap={6}>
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

            <chakra.form id="fornecedor-form" onSubmit={handleSubmit}>
              <Stack gap={6}>
                {/* Seção 1: Dados Cadastrais */}
                <Stack gap={4}>
                  <HStack gap={2}>
                    <Flex
                      w={6}
                      h={6}
                      rounded="md"
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                      fontSize="xs"
                      fontWeight="bold"
                    >
                      1
                    </Flex>
                    <Heading
                      as="h3"
                      fontSize="xs"
                      fontWeight="bold"
                      color="fg.secondary"
                      textTransform="uppercase"
                      letterSpacing="wider"
                    >
                      Dados Cadastrais
                    </Heading>
                  </HStack>

                  <Stack gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Razão Social <Text as="span" color="red.500">*</Text>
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
                          <Icon icon="lucide:building-2" width={16} height={16} />
                        </Box>
                        <Input
                          type="text"
                          value={razaoSocial}
                          onChange={(e) => setRazaoSocial(e.target.value)}
                          required
                          autoFocus={simpleMode}
                          placeholder="Ex: Distribuidora Médica Ltda"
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
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                      </Box>
                    </Box>

                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={4}>
                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Nome Fantasia
                        </Text>
                        <Input
                          type="text"
                          value={nomeFantasia}
                          onChange={(e) => setNomeFantasia(e.target.value)}
                          placeholder="Nome comercial (opcional)"
                          px={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _focus={{
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          CNPJ <Text as="span" color="red.500">*</Text>
                        </Text>
                        <Input
                          type="text"
                          value={cnpj}
                          onChange={(e) => setCnpj(maskCNPJ(e.target.value))}
                          required
                          placeholder="00.000.000/0000-00"
                          px={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          fontFamily="mono"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _focus={{
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                      </Box>
                    </Grid>
                  </Stack>
                </Stack>

                {/* Seção 2: Contato Comercial */}
                <Stack gap={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
                  <HStack gap={2}>
                    <Flex
                      w={6}
                      h={6}
                      rounded="md"
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                      fontSize="xs"
                      fontWeight="bold"
                    >
                      2
                    </Flex>
                    <Heading
                      as="h3"
                      fontSize="xs"
                      fontWeight="bold"
                      color="fg.secondary"
                      textTransform="uppercase"
                      letterSpacing="wider"
                    >
                      Contato Comercial
                    </Heading>
                  </HStack>

                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Telefone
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
                          <Icon icon="lucide:phone" width={16} height={16} />
                        </Box>
                        <Input
                          type="text"
                          value={telefone}
                          onChange={(e) => setTelefone(maskTelefone(e.target.value))}
                          placeholder="(00) 00000-0000"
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
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                      </Box>
                    </Box>

                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        E-mail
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
                          <Icon icon="lucide:mail" width={16} height={16} />
                        </Box>
                        <Input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="contato@empresa.com.br"
                          pl={10}
                          pr={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          textTransform="lowercase"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _focus={{
                            borderColor: 'brand.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                        />
                      </Box>
                    </Box>
                  </Grid>
                </Stack>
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
            form="fornecedor-form"
            disabled={loading}
            px={5}
            py={2.5}
            h="auto"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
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
              <Text>{fornecedorParaEditar ? 'Salvar Alterações' : 'Cadastrar Fornecedor'}</Text>
            </HStack>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
