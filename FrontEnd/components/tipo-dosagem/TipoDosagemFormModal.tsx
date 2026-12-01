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

  const content = (
    <Flex
      position="fixed"
      inset="0"
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(2px)"
      p={4}
      zIndex={zIndex}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW={simpleMode ? 'md' : '5xl'}
        h={simpleMode ? undefined : '85vh'}
        maxH={simpleMode ? undefined : '860px'}
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.5)' }}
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
              <Icon icon="lucide:pipette" width={24} height={24} />
            </Flex>
            <Box>
              <HStack gap={2.5}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {simpleMode
                    ? tipoEditando
                      ? 'Editar Tipo de Dosagem'
                      : 'Novo Tipo de Dosagem'
                    : 'Tipos de Dosagem'}
                </Heading>
                {!simpleMode && (
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    textTransform="none"
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                    {totalRegistros} {totalRegistros === 1 ? 'tipo' : 'tipos'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {simpleMode
                  ? 'Preencha o nome da forma farmacêutica ou dosagem'
                  : 'Cadastro e listagem de tipos de dosagem'}
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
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
            borderColor="border.subtle"
            bg="bg.surface"
            overflowY={simpleMode ? undefined : 'auto'}
          >
            {!simpleMode && (
              <Flex align="center" justify="space-between" mb={5}>
                <HStack gap={2}>
                  <Flex
                    w={6}
                    h={6}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    fontSize="xs"
                    fontWeight="bold"
                    align="center"
                    justify="center"
                  >
                    1
                  </Flex>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="fg.muted"
                  >
                    {tipoEditando ? 'Editar Tipo' : 'Novo Tipo'}
                  </Heading>
                </HStack>
                {tipoEditando && (
                  <Badge
                    fontSize="xs"
                    fontFamily="mono"
                    fontWeight="semibold"
                    px={2}
                    py={0.5}
                    rounded="md"
                    bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.4)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                  >
                    #{tipoEditando.id}
                  </Badge>
                )}
              </Flex>
            )}

            {erro && (
              <Flex
                mb={5}
                p={3.5}
                bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.3)' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                align="center"
                gap={2.5}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </Flex>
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
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Nome do Tipo de Dosagem{' '}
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
                  >
                    <Icon icon="lucide:pipette" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoFocus
                    required
                    placeholder="Ex: Comprimido, Ampola, Frasco..."
                    pl={10}
                    pr={3.5}
                    py={2.5}
                    h="auto"
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                  />
                </Box>
              </Box>

              {!simpleMode && (
                <Stack pt={3} gap={2.5}>
                  {tipoEditando && (
                    <Button
                      type="button"
                      variant="subtle"
                      onClick={resetarFormulario}
                      disabled={loadingForm}
                      w="full"
                      py={2.5}
                      px={4}
                      h="auto"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      bg="bg.subtle"
                      _hover={{ bg: 'bg.muted' }}
                      rounded="xl"
                    >
                      Cancelar Edição
                    </Button>
                  )}
                  <Button
                    type="submit"
                    disabled={loadingForm || !nome.trim()}
                    w="full"
                    py={2.5}
                    px={4}
                    h="auto"
                    rounded="xl"
                    fontWeight="semibold"
                    fontSize="sm"
                    bg="blue.600"
                    color="white"
                    shadow="md"
                    _hover={{ bg: 'blue.700' }}
                    _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                  >
                    {loadingForm ? (
                      <Spinner size="xs" color="white" />
                    ) : tipoEditando ? (
                      <HStack gap={2}>
                        <Icon icon="lucide:check" width={16} height={16} />
                        <Text as="span">Salvar Alterações</Text>
                      </HStack>
                    ) : (
                      <HStack gap={2}>
                        <Icon icon="lucide:plus" width={16} height={16} />
                        <Text as="span">Cadastrar Tipo</Text>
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
              bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.3)' }}
              minH={0}
            >
              <Flex align="center" justify="space-between" mb={4} flexShrink={0}>
                <HStack gap={2}>
                  <Flex
                    w={6}
                    h={6}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    fontSize="xs"
                    fontWeight="bold"
                    align="center"
                    justify="center"
                  >
                    2
                  </Flex>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="fg.muted"
                  >
                    Tipos Cadastrados
                  </Heading>
                </HStack>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5} mb={4} flexShrink={0}>
                <chakra.form onSubmit={handleBusca} position="relative" flex="1" display="flex" alignItems="center" gap={2}>
                  <Box position="relative" flex="1">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      pl={9}
                      pr={8}
                      py={2}
                      h="auto"
                      fontSize="sm"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        variant="ghost"
                        size="2xs"
                        position="absolute"
                        right={2.5}
                        top="50%"
                        transform="translateY(-50%)"
                        rounded="lg"
                        color="fg.muted"
                        _hover={{ color: 'fg.primary' }}
                        onClick={limparBusca}
                      >
                        <Icon icon="lucide:x" width={14} height={14} />
                      </IconButton>
                    )}
                  </Box>
                  <IconButton
                    type="submit"
                    aria-label="Buscar"
                    px={3}
                    py={2}
                    h="auto"
                    bg={{ base: '#0f172a', _dark: '#1e293b' }}
                    _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
                    color="white"
                    rounded="xl"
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
                    }} size="sm" w={{ base: 'full', sm: '150px' }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger px={3} py={2} h="auto" fontSize="xs" fontWeight="semibold" borderColor="border.subtle" bg="bg.surface" rounded="xl" color="fg.secondary" cursor="pointer">
                          <Select.ValueText placeholder='Selecione...' truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {_col1.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                shadow="xs"
              >
                {loadingList ? (
                  <VStack p={8} justify="center" align="center" gap={3} h="full">
                    <Spinner size="md" color="blue.600" />
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      Carregando dados...
                    </Text>
                  </VStack>
                ) : tiposDosagem.length === 0 ? (
                  <Flex p={8} textAlign="center" fontSize="xs" color="fg.muted" h="full" align="center" justify="center">
                    Nenhum tipo de dosagem encontrado.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor="border.subtle">
                    {tiposDosagem.map((tipo) => (
                      <Flex
                        key={tipo.id}
                        w="full"
                        px={4}
                        py={3.5}
                        align="center"
                        justify="space-between"
                        gap={3}
                        bg={
                          tipoEditando?.id === tipo.id
                            ? { base: 'rgba(239, 246, 255, 0.6)', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : undefined
                        }
                        opacity={!tipo.ativo ? 0.6 : 1}
                        _hover={{
                          bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' },
                        }}
                        transition="background 0.15s"
                      >
                        <HStack gap={3} minW={0} flex="1">
                          <Flex
                            w={8}
                            h={8}
                            rounded="lg"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:pipette" width={16} height={16} />
                          </Flex>
                          <HStack gap={2} minW={0}>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary" truncate>
                              {tipo.nome}
                            </Text>
                            {!tipo.ativo && (
                              <Badge
                                fontSize="10px"
                                bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
                                color={{ base: 'red.600', _dark: 'red.400' }}
                                borderWidth="1px"
                                borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                                px={1.5}
                                py={0.5}
                                rounded="full"
                                fontWeight="semibold"
                                textTransform="none"
                                flexShrink={0}
                              >
                                Inativo
                              </Badge>
                            )}
                          </HStack>
                        </HStack>

                        <HStack
                          gap={1}
                          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          flexShrink={0}
                        >
                          <Can permission="tipo_dosagem:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: { base: 'white', _dark: '#334155' },
                              }}
                              onClick={() => handleEditarClick(tipo)}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={tipo.ativo ? 'Desativar' : 'Ativar'}
                              title={tipo.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: tipo.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'green.600', _dark: 'green.400' },
                                bg: { base: 'white', _dark: '#334155' },
                              }}
                              onClick={() => setTipoParaAlternarStatus(tipo)}
                            >
                              <Icon icon={tipo.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'} width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="tipo_dosagem:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'red.600', _dark: 'red.400' },
                                bg: { base: 'white', _dark: '#334155' },
                              }}
                              onClick={() => setTipoParaExcluir(tipo)}
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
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
          <HStack
            px={6}
            py={4}
            bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="flex-end"
            gap={2.5}
          >
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              px={4}
              py={2}
              h="auto"
              fontSize="sm"
              fontWeight="medium"
              color="fg.secondary"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
              rounded="xl"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="tipo-dosagem-form"
              disabled={loadingForm || !nome.trim()}
              px={5}
              py={2.5}
              h="auto"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              color="white"
              rounded="xl"
              fontWeight="semibold"
              fontSize="sm"
              shadow="md"
              _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
            >
              {loadingForm ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
              <Text as="span">{tipoEditando ? 'Salvar Alterações' : 'Cadastrar'}</Text>
            </Button>
          </HStack>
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
