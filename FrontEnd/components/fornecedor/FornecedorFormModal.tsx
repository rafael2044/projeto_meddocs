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

  const labelProps = {
    display: 'block' as const,
    fontSize: '10px',
    fontFamily: 'mono',
    fontWeight: '700',
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    color: swissFgMuted,
    mb: 1.5,
  };

  const inputProps = {
    h: '38px',
    rounded: 'sm' as const,
    borderColor: swissBorder,
    bg: swissSurface,
    color: swissFgPrimary,
    fontSize: 'sm',
    _placeholder: { color: swissFgMuted },
    _focus: { borderColor: swissBorderStrong, boxShadow: 'none' },
  };

  return (
    <Flex
      position="fixed"
      inset="0"
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      zIndex={zIndex}
    >
      <Flex
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              FORNECEDORES • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {simpleMode ? 'Novo Fornecedor' : fornecedorParaEditar ? 'Editar Fornecedor' : 'Novo Fornecedor'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {simpleMode ? 'Cadastro rápido de parceiro comercial' : 'Dados fiscais e contato comercial do fornecedor'}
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
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <chakra.form id="fornecedor-form" onSubmit={handleSubmit}>
            <Stack gap={5}>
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
                  <Box flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              {/* Seção 01: Dados Cadastrais */}
              <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={swissAccent}
                  pb={2.5}
                  mb={3.5}
                  borderBottomWidth="1px"
                  borderColor={swissBorder}
                >
                  01 / DADOS CADASTRAIS
                </Text>

                <Stack gap={4}>
                  <Box>
                    <chakra.label {...labelProps}>
                      Razão Social <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color={swissFgMuted}
                        zIndex={1}
                        display="inline-flex"
                      >
                        <Icon icon="lucide:building-2" width={15} height={15} />
                      </Box>
                      <Input
                        type="text"
                        value={razaoSocial}
                        onChange={(e) => setRazaoSocial(e.target.value)}
                        required
                        autoFocus={simpleMode}
                        placeholder="Ex: Distribuidora Médica Ltda"
                        pl={9}
                        pr={3}
                        {...inputProps}
                      />
                    </Box>
                  </Box>

                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={4}>
                    <Box>
                      <chakra.label {...labelProps}>
                        Nome Fantasia
                      </chakra.label>
                      <Input
                        type="text"
                        value={nomeFantasia}
                        onChange={(e) => setNomeFantasia(e.target.value)}
                        placeholder="Nome comercial (opcional)"
                        px={3}
                        {...inputProps}
                      />
                    </Box>

                    <Box>
                      <chakra.label {...labelProps}>
                        CNPJ <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="text"
                        value={cnpj}
                        onChange={(e) => setCnpj(maskCNPJ(e.target.value))}
                        required
                        placeholder="00.000.000/0000-00"
                        px={3}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputProps}
                      />
                    </Box>
                  </Grid>
                </Stack>
              </Box>

              {/* Seção 02: Contato Comercial */}
              <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={swissAccent}
                  pb={2.5}
                  mb={3.5}
                  borderBottomWidth="1px"
                  borderColor={swissBorder}
                >
                  02 / CONTATO COMERCIAL
                </Text>

                <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={4}>
                  <Box>
                    <chakra.label {...labelProps}>
                      Telefone
                    </chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color={swissFgMuted}
                        zIndex={1}
                        display="inline-flex"
                      >
                        <Icon icon="lucide:phone" width={15} height={15} />
                      </Box>
                      <Input
                        type="text"
                        value={telefone}
                        onChange={(e) => setTelefone(maskTelefone(e.target.value))}
                        placeholder="(00) 00000-0000"
                        pl={9}
                        pr={3}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputProps}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelProps}>
                      E-mail
                    </chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color={swissFgMuted}
                        zIndex={1}
                        display="inline-flex"
                      >
                        <Icon icon="lucide:mail" width={15} height={15} />
                      </Box>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="contato@empresa.com.br"
                        pl={9}
                        pr={3}
                        textTransform="lowercase"
                        {...inputProps}
                      />
                    </Box>
                  </Box>
                </Grid>
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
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
              form="fornecedor-form"
              disabled={loading}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
            >
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={14} height={14} />
              )}
              {fornecedorParaEditar ? 'Salvar alterações' : 'Cadastrar fornecedor'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
