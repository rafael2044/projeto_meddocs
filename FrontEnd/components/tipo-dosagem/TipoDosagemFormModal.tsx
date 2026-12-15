'use client';

import { useState, useEffect, FormEvent } from 'react';
import toast from 'react-hot-toast';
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
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { TipoDosagem } from '@/types/estoque/medicamento';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface TipoDosagemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  onCreated?: (id: number) => void;
  zIndex?: number;
  paraEditar?: TipoDosagem | null;
}

export function TipoDosagemFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  onCreated,
  zIndex = 60,
  paraEditar,
}: TipoDosagemFormModalProps) {
  const [nome, setNome] = useState('');
  const [tiposDosagem, setTiposDosagem] = useState<TipoDosagem[]>([]);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');
  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  const [tipoEditando, setTipoEditando] = useState<TipoDosagem | null>(null);
  const [tipoParaExcluir, setTipoParaExcluir] = useState<TipoDosagem | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [tipoParaAlternarStatus, setTipoParaAlternarStatus] = useState<TipoDosagem | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      resetarFormulario();
      setBuscaInput('');
      setErro('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && paraEditar) {
      handleEditarClick(paraEditar);
    }
  }, [isOpen, paraEditar]);

  useEffect(() => {
    if (isOpen && !simpleMode) {
      carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo);
    }
  }, [isOpen, paginaAtual, filtroAtivo]);

  const resetarFormulario = () => {
    setTipoEditando(null);
    setNome('');
    setErro('');
  };

  async function carregarTiposDosagem(termo: string, pagina: number, ativo?: string) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await tipoDosagemService.listar(skip, limit, termo || undefined, ativoBool);
      setTiposDosagem(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      setErro('Não foi possível carregar a lista de tipos de dosagem.');
    } finally {
      setLoadingList(false);
    }
  }

  const handleEditarClick = (tipo: TipoDosagem) => {
    setTipoEditando(tipo);
    setNome(tipo.nome);
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.length < 1 || nome.length > 100) {
      setErro('O nome deve ter entre 1 e 100 caracteres.');
      return;
    }

    setLoadingForm(true);

    try {
      const payload = { nome };

      if (tipoEditando) {
        await tipoDosagemService.atualizar(tipoEditando.id, payload);
        toast.success('O tipo de dosagem foi atualizado com sucesso.');
      } else {
        const novo = await tipoDosagemService.criar(payload);
        toast.success('O tipo de dosagem foi cadastrado com sucesso.');
        if (simpleMode && onCreated) {
          onCreated(novo.id);
          resetarFormulario();
          onClose();
          return;
        }
      }

      resetarFormulario();
      if (!simpleMode) {
        await carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo);
      }
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const mensagemAPI = axiosError.response?.data?.detail || 'Erro ao salvar o tipo de dosagem.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!tipoParaExcluir) return;

    setIsExcluindo(true);
    try {
      await tipoDosagemService.excluir(tipoParaExcluir.id);
      toast.success('Tipo de dosagem excluído com sucesso!');
      setTipoParaExcluir(null);
      await carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este tipo de dosagem.');
      setTipoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const confirmarAlteracaoStatus = async () => {
    if (!tipoParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !tipoParaAlternarStatus.ativo;
      await tipoDosagemService.atualizar(tipoParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Tipo de dosagem ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setTipoParaAlternarStatus(null);
      await carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não foi possível alterar o status.');
      setTipoParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarTiposDosagem(buscaInput, 1, filtroAtivo);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarTiposDosagem('', 1, filtroAtivo);
  };

  if (!isOpen) return null;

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

  const content = (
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
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW={simpleMode ? 'md' : '5xl'}
        h={simpleMode ? undefined : '85vh'}
        maxH={simpleMode ? '90vh' : '860px'}
        overflow="hidden"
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
              FARMÁCIA & ESTOQUE • MEDDOCS
            </Text>
            <HStack gap={2.5} align="baseline">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {simpleMode
                  ? tipoEditando
                    ? 'Editar Tipo de Dosagem'
                    : 'Novo Tipo de Dosagem'
                  : 'Tipos de Dosagem'}
              </Heading>
              {!simpleMode && (
                <Badge
                  px={2}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  fontVariantNumeric="tabular-nums"
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgSecondary}
                  textTransform="uppercase"
                  letterSpacing="0.06em"
                >
                  {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {simpleMode
                ? 'Preencha o nome da forma farmacêutica ou dosagem'
                : 'Cadastro e listagem de tipos de dosagem'}
            </Text>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo do Modal */}
        <Flex
          flex="1"
          overflow="hidden"
          minH={0}
          direction={simpleMode ? 'column' : { base: 'column', md: 'row' }}
        >
          {/* Formulário */}
          <Box
            w={simpleMode ? 'full' : { base: 'full', md: '41.6667%' }}
            p={6}
            borderBottomWidth={simpleMode ? '0' : { base: '1px', md: '0' }}
            borderRightWidth={simpleMode ? '0' : { base: '0', md: '1px' }}
            borderColor={swissBorder}
            bg={swissSurface}
            overflowY="auto"
          >
            {!simpleMode && (
              <Flex align="center" justify="space-between" mb={5} pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                <Heading
                  as="h3"
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.1em"
                  color={swissAccent}
                >
                  {tipoEditando ? '01 / EDITAR TIPO' : '01 / NOVO TIPO'}
                </Heading>
                {tipoEditando && (
                  <Badge
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    fontVariantNumeric="tabular-nums"
                    px={2}
                    py={0.5}
                    rounded="sm"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    color={swissAccent}
                  >
                    #{tipoEditando.id}
                  </Badge>
                )}
              </Flex>
            )}

            {erro && (
              <HStack
                mb={4}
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
                <Text as="span" fontWeight="medium">{erro}</Text>
              </HStack>
            )}

            <chakra.form
              id="tipo-dosagem-form"
              onSubmit={handleSubmit}
              display="flex"
              flexDirection="column"
              gap={4}
            >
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
                  Nome do Tipo de Dosagem <Box as="span" color={swissAccent}>*</Box>
                </chakra.label>
                <Input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  autoFocus
                  required
                  placeholder="Ex: Comprimido, Ampola, Frasco..."
                  h="38px"
                  fontSize="sm"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  _placeholder={{ color: swissFgMuted }}
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              {!simpleMode && (
                <Stack pt={2} gap={2}>
                  {tipoEditando && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetarFormulario}
                      disabled={loadingForm}
                      w="full"
                      h="36px"
                      px={4}
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgSecondary}
                      bg={swissSurface}
                      borderColor={swissBorder}
                      _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                      rounded="sm"
                      cursor="pointer"
                    >
                      Cancelar edição
                    </Button>
                  )}
                  <Button
                    type="submit"
                    disabled={loadingForm || !nome.trim()}
                    w="full"
                    h="36px"
                    px={4}
                    rounded="sm"
                    fontWeight="600"
                    letterSpacing="0.02em"
                    fontSize="xs"
                    bg={swissInk}
                    color="white"
                    _hover={{ bg: swissInkHover }}
                    _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                    cursor="pointer"
                  >
                    {loadingForm ? (
                      <Spinner size="xs" color="white" />
                    ) : tipoEditando ? (
                      <HStack gap={1.5}>
                        <Icon icon="lucide:check" width={14} height={14} />
                        <Text as="span">Salvar alterações</Text>
                      </HStack>
                    ) : (
                      <HStack gap={1.5}>
                        <Icon icon="lucide:plus" width={14} height={14} />
                        <Text as="span">Cadastrar tipo</Text>
                      </HStack>
                    )}
                  </Button>
                </Stack>
              )}
            </chakra.form>
          </Box>

          {/* Listagem — apenas no modo completo */}
          {!simpleMode && (
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.3333%' }}
              p={6}
              bg={swissSubtle}
              minH={0}
            >
              <Flex align="center" justify="space-between" mb={4} pb={2.5} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
                <Heading
                  as="h3"
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.1em"
                  color={swissFgMuted}
                >
                  02 / TIPOS CADASTRADOS
                </Heading>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2} mb={4} flexShrink={0}>
                <chakra.form onSubmit={handleBusca} position="relative" flex="1" display="flex" alignItems="center" gap={2}>
                  <Box position="relative" flex="1">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color={swissFgMuted}
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={14} height={14} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      pl={9}
                      pr={8}
                      h="36px"
                      fontSize="xs"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      rounded="sm"
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        variant="ghost"
                        size="2xs"
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        rounded="sm"
                        color={swissFgMuted}
                        cursor="pointer"
                        _hover={{ color: swissFgPrimary }}
                        onClick={limparBusca}
                      >
                        <Icon icon="lucide:x" width={13} height={13} />
                      </IconButton>
                    )}
                  </Box>
                  <IconButton
                    type="submit"
                    aria-label="Buscar"
                    h="36px"
                    w="36px"
                    bg={swissInk}
                    _hover={{ bg: swissInkHover }}
                    color="white"
                    rounded="sm"
                    cursor="pointer"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:search" width={14} height={14} />
                  </IconButton>
                </chakra.form>

                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Status: Ativos" }, { value: "false", label: "Status: Inativos" }, { value: "all", label: "Status: Todos" }] });
                  return (
                    <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} size="sm" w={{ base: 'full', sm: '155px' }} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="36px" px={3} fontSize="xs" fontWeight="600" borderColor={swissBorder} bg={swissSurface} rounded="sm" color={swissFgSecondary} cursor="pointer">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                            {_col1.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={swissAccent} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                  );
                })()}
              </Flex>

              <Box
                flex="1"
                overflowY="auto"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                rounded="sm"
              >
                {loadingList ? (
                  <VStack p={8} justify="center" align="center" gap={3} h="full">
                    <Spinner size="sm" color={swissAccent} />
                    <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                      Carregando dados...
                    </Text>
                  </VStack>
                ) : tiposDosagem.length === 0 ? (
                  <Flex p={8} textAlign="center" fontSize="xs" color={swissFgMuted} h="full" align="center" justify="center">
                    Nenhum tipo de dosagem encontrado.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                    {tiposDosagem.map((tipo) => (
                      <Flex
                        key={tipo.id}
                        w="full"
                        px={4}
                        py={3}
                        align="center"
                        justify="space-between"
                        gap={3}
                        borderLeftWidth="2px"
                        borderLeftColor={tipoEditando?.id === tipo.id ? swissAccent : 'transparent'}
                        bg={
                          tipoEditando?.id === tipo.id
                            ? { base: 'brand.50', _dark: 'brand.900/30' }
                            : undefined
                        }
                        opacity={!tipo.ativo ? 0.65 : 1}
                        _hover={{ bg: swissSubtle }}
                        transition="background 0.15s"
                      >
                        <HStack gap={2.5} minW={0} flex="1">
                          <Text fontWeight="600" fontSize="sm" color={swissFgPrimary} truncate>
                            {tipo.nome}
                          </Text>
                          {!tipo.ativo && (
                            <Badge
                              fontSize="10px"
                              fontFamily="mono"
                              bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                              color={{ base: 'rose.700', _dark: 'rose.300' }}
                              borderWidth="1px"
                              borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                              px={1.5}
                              py={0.5}
                              rounded="sm"
                              fontWeight="700"
                              textTransform="uppercase"
                              letterSpacing="0.06em"
                              flexShrink={0}
                            >
                              Inativo
                            </Badge>
                          )}
                        </HStack>

                        <HStack
                          gap={0.5}
                          bg={swissSubtle}
                          p={0.5}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          flexShrink={0}
                        >
                          <Can permission="tipo_dosagem:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              rounded="xs"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: swissAccent,
                                bg: swissSurface,
                              }}
                              onClick={() => handleEditarClick(tipo)}
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={tipo.ativo ? 'Desativar' : 'Ativar'}
                              title={tipo.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              rounded="xs"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: tipo.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: swissSurface,
                              }}
                              onClick={() => setTipoParaAlternarStatus(tipo)}
                            >
                              <Icon icon={tipo.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'} width={14} height={14} />
                            </IconButton>
                          </Can>
                          <Can permission="tipo_dosagem:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              rounded="xs"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: { base: 'rose.600', _dark: 'rose.400' },
                                bg: swissSurface,
                              }}
                              onClick={() => setTipoParaExcluir(tipo)}
                            >
                              <Icon icon="lucide:trash-2" width={14} height={14} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Flex>
                    ))}
                  </Stack>
                )}
              </Box>

              {!loadingList && tiposDosagem.length > 0 && (
                <Box mt={3} flexShrink={0}>
                  <Pagination
                    paginaAtual={paginaAtual}
                    totalPaginas={totalPaginas}
                    totalRegistros={totalRegistros}
                    onPageChange={setPaginaAtual}
                  />
                </Box>
              )}
            </Flex>
          )}
        </Flex>

        {/* Footer para simpleMode */}
        {simpleMode && (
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
              * Campo obrigatório
            </Text>
            <HStack gap={2}>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                px={4}
                h="36px"
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                bg={swissSurface}
                borderColor={swissBorder}
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                rounded="sm"
                cursor="pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="tipo-dosagem-form"
                disabled={loadingForm || !nome.trim()}
                px={5}
                h="36px"
                bg={swissInk}
                _hover={{ bg: swissInkHover }}
                color="white"
                rounded="sm"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                gap={1.5}
                cursor="pointer"
                _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
              >
                {loadingForm ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
                <Text as="span">{tipoEditando ? 'Salvar alterações' : 'Cadastrar'}</Text>
              </Button>
            </HStack>
          </Flex>
        )}
      </Flex>
    </Flex>
  );

  return (
    <>
      {simpleMode ? (
        content
      ) : (
        <ProtectedModal onClose={onClose} zIndex={zIndex} permission="tipo_dosagem:pagina">
          {content}
          <ConfirmDeleteModal
            isOpen={!!tipoParaExcluir}
            title="Excluir Tipo de Dosagem?"
            itemName={tipoParaExcluir?.nome || ''}
            isLoading={isExcluindo}
            onClose={() => setTipoParaExcluir(null)}
            onConfirm={confirmarExclusao}
          />
          <InfoModal
            isOpen={!!tipoParaAlternarStatus}
            onClose={() => setTipoParaAlternarStatus(null)}
            title={tipoParaAlternarStatus?.ativo ? 'Desativar Tipo?' : 'Reativar Tipo?'}
            icon={
              tipoParaAlternarStatus?.ativo ? (
                <Box color="red.500">
                  <Icon icon="lucide:alert-circle" width={48} height={48} />
                </Box>
              ) : (
                <Box color="green.500">
                  <Icon icon="lucide:refresh-cw" width={48} height={48} />
                </Box>
              )
            }
            confirmText={tipoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
            cancelText="Voltar"
            confirmButtonColor={tipoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
            onConfirm={confirmarAlteracaoStatus}
            isLoading={isAlterandoStatus}
          >
            <Text color="fg.secondary">
              Tem certeza que deseja {tipoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o tipo de dosagem{' '}
              <Text as="strong" color="fg.primary" textTransform="uppercase">
                {tipoParaAlternarStatus?.nome}
              </Text>
              ?
            </Text>
          </InfoModal>
        </ProtectedModal>
      )}
    </>
  );
}
