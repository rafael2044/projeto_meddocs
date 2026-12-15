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
  Checkbox,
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
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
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
        maxW="md"
        maxH="90vh"
        overflow="hidden"
        direction="column"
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
              CATÁLOGO DE ESTOQUE • MEDDOCS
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
              {paraEditar ? 'Editar Unidade' : 'Nova Unidade'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Unidades de medida de produtos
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
          <Stack gap={4}>
            {erro && (
              <HStack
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

            <chakra.form id="unidade-medida-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={3.5}>
                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      mb={1.5}
                    >
                      Nome <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                      placeholder="Ex: Comprimido, Caixa..."
                      h="38px"
                      px={3}
                      fontSize="sm"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </GridItem>

                  <GridItem>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      mb={1.5}
                    >
                      Sigla <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Input
                      type="text"
                      value={sigla}
                      onChange={(e) => setSigla(e.target.value.toUpperCase())}
                      required
                      maxLength={10}
                      placeholder="Ex: CPR"
                      h="38px"
                      px={3}
                      fontSize="sm"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      textTransform="uppercase"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </GridItem>
                </Grid>

                <Box>
                  <chakra.label
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                    mb={1.5}
                  >
                    Descrição (Opcional)
                  </chakra.label>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    rows={3}
                    placeholder="Detalhes sobre a unidade de medida..."
                    px={3}
                    py={2}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    resize="none"
                  />
                </Box>

                {paraEditar && (
                  <chakra.label
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSubtle}
                    _hover={{ borderColor: swissBorderStrong }}
                    transition="border-color 0.15s"
                    cursor="pointer"
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(ativo)} onCheckedChange={(details) => setAtivo(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Text fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                      Unidade de medida ativa no sistema
                    </Text>
                  </chakra.label>
                )}
              </Stack>
            </chakra.form>
          </Stack>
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
              form="unidade-medida-form"
              disabled={loading || !nome.trim() || !sigla.trim()}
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
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            >
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={14} height={14} />
              )}
              {paraEditar ? 'Salvar alterações' : 'Cadastrar unidade'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
