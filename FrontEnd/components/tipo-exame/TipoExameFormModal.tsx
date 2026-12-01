'use client';

import { useState, useEffect, FormEvent } from 'react';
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
  Textarea,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { TipoExame } from '@/types/assistencial/fichaExame';
import { tipoExameService } from '@/services/tipoExameService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { TableSkeleton, EmptyState } from '../Skeleton';
import { ExamesTipoExameModal } from './ExamesTipoExameModal';

interface TipoExameFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  onCreated?: (id: number) => void;
  zIndex?: number;
  tipoParaEditar?: TipoExame | null;
}

export function TipoExameFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  onCreated,
  zIndex = 60,
  tipoParaEditar,
}: TipoExameFormModalProps) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');

  const [tiposExame, setTiposExame] = useState<TipoExame[]>([]);
  const [busca, setBusca] = useState('');
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  const [tipoEditando, setTipoEditando] = useState<TipoExame | null>(null);
  const [tipoParaExcluir, setTipoParaExcluir] = useState<TipoExame | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [tipoParaAlternarStatus, setTipoParaAlternarStatus] = useState<TipoExame | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);
  const [tipoParaExames, setTipoParaExames] = useState<TipoExame | null>(null);

  useEffect(() => {
    if (!isOpen) {
      resetarFormulario();
      setBusca('');
      setBuscaInput('');
      setErro('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && tipoParaEditar) {
      handleEditarClick(tipoParaEditar);
    }
  }, [isOpen, tipoParaEditar]);

  useEffect(() => {
    if (isOpen && !simpleMode) {
      carregarTiposExame(buscaInput, paginaAtual, filtroAtivo);
    }
  }, [isOpen, paginaAtual, filtroAtivo]);

  const resetarFormulario = () => {
    setTipoEditando(null);
    setNome('');
    setDescricao('');
    setErro('');
  };

  async function carregarTiposExame(termo: string, pagina: number, ativo?: string) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await tipoExameService.listar(skip, limit, ativoBool, termo || undefined);
      setTiposExame(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : axiosError.message;
      setErro('Não foi possível carregar a lista de tipos de exame. ' + msg);
    } finally {
      setLoadingList(false);
    }
  }

  const handleEditarClick = (tipo: TipoExame) => {
    setTipoEditando(tipo);
    setNome(tipo.nome);
    setDescricao(tipo.descricao || '');
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.length < 3 || nome.length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }

    if (descricao && (descricao.length < 10 || descricao.length > 500)) {
      setErro('A descrição deve ter entre 10 e 500 caracteres.');
      return;
    }

    setLoadingForm(true);

    try {
      const payload = {
        nome,
        descricao: descricao || undefined,
      };

      if (tipoEditando) {
        await tipoExameService.atualizar(tipoEditando.id, payload);
        toast.success('O tipo de exame foi atualizado com sucesso.');
      } else {
        const novo = await tipoExameService.criar(payload);
        toast.success('O tipo de exame foi cadastrado com sucesso.');
        if (simpleMode && onCreated) {
          onCreated(novo.id);
          resetarFormulario();
          onClose();
          return;
        }
      }

      resetarFormulario();
      await carregarTiposExame(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
      if (simpleMode) onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagemAPI = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Erro ao salvar o tipo de exame.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!tipoParaExcluir) return;

    setIsExcluindo(true);
    try {
      await tipoExameService.excluir(tipoParaExcluir.id);
      toast.success('Tipo de exame excluído com sucesso!');
      setTipoParaExcluir(null);
      await carregarTiposExame(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Não é possível excluir este tipo de exame (pode estar vinculado a exames).';
      toast.error(msg);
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
      await tipoExameService.atualizar(tipoParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Tipo de exame ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setTipoParaAlternarStatus(null);
      await carregarTiposExame(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Não foi possível alterar o status.';
      toast.error(msg);
      setTipoParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBusca(buscaInput);
    carregarTiposExame(buscaInput, 1, filtroAtivo);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setBusca('');
    setPaginaAtual(1);
    carregarTiposExame('', 1, filtroAtivo);
  };

  const tiposExameFiltrados = tiposExame.filter((tipo) => {
    return (
      tipo.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (tipo.descricao && tipo.descricao.toLowerCase().includes(busca.toLowerCase()))
    );
  });

  if (!isOpen) return null;

  const content = (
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
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW={simpleMode ? 'md' : '5xl'}
        h={simpleMode ? 'auto' : '85vh'}
        maxH={simpleMode ? undefined : '860px'}
        overflow="hidden"
      >
        {/* Cabeçalho */}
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
              <Icon icon="material-symbols:radiology-outline" width={24} height={24} />
            </Flex>
            <Box>
              <HStack gap={2.5} flexWrap="wrap">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {simpleMode
                    ? tipoEditando
                      ? 'Editar Tipo de Exame'
                      : 'Novo Tipo de Exame'
                    : 'Gestão de Tipos de Exame'}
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
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    textTransform="none"
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                    {totalRegistros} {totalRegistros === 1 ? 'tipo' : 'tipos'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {simpleMode
                  ? 'Preencha os dados para cadastrar ou atualizar o tipo de exame'
                  : 'Cadastro e organização de categorias de exames laboratoriais e clínicos'}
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
          direction={simpleMode ? 'column' : { base: 'column', md: 'row' }}
          minH={0}
        >
          {/* Formulário */}
          <Box
            w={simpleMode ? 'full' : { base: 'full', md: '41.666667%' }}
            p={6}
            borderBottomWidth={simpleMode ? 0 : { base: '1px', md: 0 }}
            borderRightWidth={simpleMode ? 0 : { base: 0, md: '1px' }}
            borderColor="border.subtle"
            bg="bg.surface"
            overflowY={simpleMode ? 'visible' : 'auto'}
          >
            <Box>
              {!simpleMode && (
                <Flex align="center" justify="space-between" mb={5}>
                  <HStack gap={2}>
                    <Flex
                      w={6}
                      h={6}
                      rounded="lg"
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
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
                      {tipoEditando ? 'Editar Tipo de Exame' : 'Novo Tipo de Exame'}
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
                      bg={{ base: 'brand.50', _dark: 'rgba(23, 37, 84, 0.4)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                    >
                      #{tipoEditando.id}
                    </Badge>
                  )}
                </Flex>
              )}

              {erro && (
                <HStack
                  mb={5}
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.3)' }}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="medium"
                  gap={2.5}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text>{erro}</Text>
                </HStack>
              )}

              <form id="tipo-exame-form" onSubmit={handleSubmit}>
                <Stack gap={4}>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Nome do Tipo de Exame{' '}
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
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="material-symbols:radiology-outline" width={16} height={16} />
                      </Flex>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        autoFocus={simpleMode}
                        required
                        placeholder="Ex: Hematologia, Bioquímica..."
                        w="full"
                        pl={10}
                        pr={3.5}
                        py={2.5}
                        h="auto"
                        fontSize="sm"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg={{ base: 'white', _dark: 'slate.800' }}
                        color="fg.primary"
                        _placeholder={{ color: 'fg.muted' }}
                        _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Descrição{' '}
                      <Text as="span" color="fg.muted" fontWeight="normal">
                        (Opcional)
                      </Text>
                    </Text>
                    <Box position="relative">
                      <Flex
                        position="absolute"
                        left={3.5}
                        top={3}
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:file-text" width={16} height={16} />
                      </Flex>
                      <Textarea
                        value={descricao}
                        onChange={(e) => setDescricao(e.target.value)}
                        rows={simpleMode ? 3 : 4}
                        placeholder="Detalhes sobre o tipo de exame..."
                        w="full"
                        pl={10}
                        pr={3.5}
                        py={2.5}
                        fontSize="sm"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg={{ base: 'white', _dark: 'slate.800' }}
                        color="fg.primary"
                        resize="none"
                        _placeholder={{ color: 'fg.muted' }}
                        _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                      />
                    </Box>
                  </Box>

                  {!simpleMode && (
                    <Stack pt={3} gap={2.5}>
                      {tipoEditando && (
                        <Button
                          type="button"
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
                        bg="brand.600"
                        color="white"
                        shadow="md"
                        _hover={{ bg: 'brand.700' }}
                        _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                      >
                        <HStack gap={2}>
                          {loadingForm ? (
                            <Spinner size="xs" color="white" />
                          ) : tipoEditando ? (
                            <>
                              <Icon icon="lucide:check" width={16} height={16} />
                              <Text>Salvar Alterações</Text>
                            </>
                          ) : (
                            <>
                              <Icon icon="lucide:plus" width={16} height={16} />
                              <Text>Cadastrar Tipo</Text>
                            </>
                          )}
                        </HStack>
                      </Button>
                    </Stack>
                  )}
                </Stack>
              </form>
            </Box>
          </Box>

          {/* Listagem — apenas no modo completo */}
          {!simpleMode && (
            <Flex
              w={{ base: 'full', md: '58.333333%' }}
              p={6}
              bg="bg.subtle"
              direction="column"
              minH={0}
              flex="1"
            >
              <Flex align="center" justify="space-between" mb={4} flexShrink={0}>
                <HStack gap={2}>
                  <Flex
                    w={6}
                    h={6}
                    rounded="lg"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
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
                    Tipos de Exame Cadastrados
                  </Heading>
                </HStack>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5} mb={4} flexShrink={0}>
                <Box as="form" onSubmit={handleBusca} position="relative" flex="1" display="flex" alignItems="center" gap={2}>
                  <Box position="relative" flex="1">
                    <Flex
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
                    </Flex>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      w="full"
                      pl={9}
                      pr={8}
                      py={2}
                      h="auto"
                      fontSize="sm"
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="xl"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        onClick={limparBusca}
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        size="xs"
                        variant="ghost"
                        rounded="lg"
                        color="fg.muted"
                        _hover={{ color: 'fg.primary' }}
                      >
                        <Icon icon="lucide:x" width={14} height={14} />
                      </IconButton>
                    )}
                  </Box>
                  <Button
                    type="submit"
                    px={3}
                    py={2}
                    h="auto"
                    bg={{ base: 'slate.900', _dark: 'slate.800' }}
                    _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                    color="white"
                    fontSize="xs"
                    fontWeight="semibold"
                    rounded="xl"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:search" width={14} height={14} />
                  </Button>
                </Box>

                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Status: Ativos" }, { value: "false", label: "Status: Inativos" }, { value: "all", label: "Status: Todos" }] });
                  return (
                    <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} size="sm" w={{ base: 'full', sm: 'auto' }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger px={3} pr={8} py={2} h="auto" fontSize="xs" fontWeight="semibold" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" rounded="xl" color="fg.secondary" cursor="pointer" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
                          <Select.ValueText placeholder='Selecione...' truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator color="fg.muted" />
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
                  <TableSkeleton rows={4} cols={2} />
                ) : tiposExame.length === 0 ? (
                  <EmptyState
                    title="Nenhum tipo encontrado"
                    description="Ainda não há tipos de exame cadastrados no sistema."
                    icon="material-symbols:radiology-outline"
                  />
                ) : tiposExameFiltrados.length === 0 ? (
                  <Flex p={8} textAlign="center" fontSize="xs" color="fg.muted" h="full" align="center" justify="center">
                    Nenhum resultado encontrado para os filtros atuais.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor="border.subtle">
                    {tiposExameFiltrados.map((tipo) => (
                      <Flex
                        key={tipo.id}
                        w="full"
                        px={4}
                        py={3.5}
                        textAlign="left"
                        justify="space-between"
                        align="center"
                        gap={3}
                        bg={
                          tipoEditando?.id === tipo.id
                            ? { base: 'rgba(239, 246, 255, 0.6)', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : 'transparent'
                        }
                        opacity={!tipo.ativo ? 0.6 : 1}
                        _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                        transition="background 0.15s"
                      >
                        <HStack gap={3} minW={0} flex="1">
                          <Flex
                            w={8}
                            h={8}
                            rounded="lg"
                            bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="material-symbols:radiology-outline" width={16} height={16} />
                          </Flex>
                          <Box minW={0} flex="1">
                            <HStack gap={2}>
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
                                  flexShrink={0}
                                  textTransform="none"
                                >
                                  Inativo
                                </Badge>
                              )}
                            </HStack>
                            {tipo.descricao && (
                              <Text fontSize="xs" color="fg.muted" mt={0.5} lineClamp={1}>
                                {tipo.descricao}
                              </Text>
                            )}
                          </Box>
                        </HStack>

                        <HStack
                          gap={1}
                          bg="bg.subtle"
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          flexShrink={0}
                        >
                          <IconButton
                            type="button"
                            aria-label="Gerenciar Exames"
                            title="Gerenciar Exames"
                            size="xs"
                            variant="ghost"
                            rounded="lg"
                            color="fg.muted"
                            _hover={{ color: { base: 'brand.600', _dark: 'brand.400' }, bg: 'bg.surface' }}
                            onClick={() => setTipoParaExames(tipo)}
                          >
                            <Icon icon="lucide:list" width={16} height={16} />
                          </IconButton>
                          <Can permission="tipo_exame:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              size="xs"
                              variant="ghost"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{ color: { base: 'brand.600', _dark: 'brand.400' }, bg: 'bg.surface' }}
                              onClick={() => handleEditarClick(tipo)}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={tipo.ativo ? 'Desativar' : 'Ativar'}
                              title={tipo.ativo ? 'Desativar' : 'Ativar'}
                              size="xs"
                              variant="ghost"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: tipo.ativo
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: 'bg.surface',
                              }}
                              onClick={() => setTipoParaAlternarStatus(tipo)}
                            >
                              <Icon icon={tipo.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'} width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="tipo_exame:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              size="xs"
                              variant="ghost"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{ color: { base: 'red.600', _dark: 'red.400' }, bg: 'bg.surface' }}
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

              {!loadingList && !erro && tiposExame.length > 0 && (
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
            py={4}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="flex-end"
            align="center"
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
              rounded="xl"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="tipo-exame-form"
              disabled={loadingForm || !nome.trim()}
              px={5}
              py={2.5}
              h="auto"
              bg="brand.600"
              color="white"
              rounded="xl"
              fontWeight="semibold"
              fontSize="sm"
              shadow="md"
              _hover={{ bg: 'brand.700' }}
              _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
            >
              <HStack gap={2}>
                {loadingForm ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
                <Text>{tipoEditando ? 'Salvar Alterações' : 'Cadastrar Tipo'}</Text>
              </HStack>
            </Button>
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
        <ProtectedModal onClose={onClose} zIndex={zIndex} permission="tipo_exame:ler">
          {content}
          <ConfirmDeleteModal
            isOpen={!!tipoParaExcluir}
            title="Excluir Tipo de Exame?"
            itemName={tipoParaExcluir?.nome || ''}
            isLoading={isExcluindo}
            onClose={() => setTipoParaExcluir(null)}
            onConfirm={confirmarExclusao}
          />

          <InfoModal
            isOpen={!!tipoParaAlternarStatus}
            onClose={() => setTipoParaAlternarStatus(null)}
            title={tipoParaAlternarStatus?.ativo ? 'Desativar Tipo de Exame?' : 'Reativar Tipo de Exame?'}
            icon={
              tipoParaAlternarStatus?.ativo ? (
                <Box color="red.500">
                  <Icon icon="lucide:alert-circle" width={48} height={48} />
                </Box>
              ) : (
                <Box color="emerald.500">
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
              Tem certeza que deseja {tipoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o tipo de exame{' '}
              <Text as="strong" color="fg.primary" textTransform="uppercase">
                {tipoParaAlternarStatus?.nome}
              </Text>
              ?
            </Text>
          </InfoModal>

          <ExamesTipoExameModal
            isOpen={!!tipoParaExames}
            onClose={() => setTipoParaExames(null)}
            tipoExame={tipoParaExames}
          />
        </ProtectedModal>
      )}
    </>
  );
}
