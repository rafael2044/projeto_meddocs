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
  chakra,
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

const filtroAtivoCollection = createListCollection({
  items: [
    { value: 'true', label: 'Status: Ativos' },
    { value: 'false', label: 'Status: Inativos' },
    { value: 'all', label: 'Status: Todos' },
  ],
});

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
        h={simpleMode ? 'auto' : '85vh'}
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
            <HStack gap={2.5} mb={1} flexWrap="wrap">
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
              >
                CATÁLOGO ASSISTENCIAL • MEDDOCS
              </Text>
              {!simpleMode && (
                <Badge
                  px={2}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  fontVariantNumeric="tabular-nums"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  bg={{ base: 'brand.50', _dark: 'brand.900/40' }}
                  color={swissAccent}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                >
                  {totalRegistros} {totalRegistros === 1 ? 'tipo' : 'tipos'}
                </Badge>
              )}
            </HStack>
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
                  ? 'Editar Tipo de Exame'
                  : 'Novo Tipo de Exame'
                : 'Gestão de Tipos de Exame'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {simpleMode
                ? 'Preencha os dados para cadastrar ou atualizar o tipo de exame'
                : 'Cadastro e organização de categorias de exames laboratoriais e clínicos'}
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
          direction={simpleMode ? 'column' : { base: 'column', md: 'row' }}
          minH={0}
        >
          {/* Formulário */}
          <Box
            flex={simpleMode ? 1 : undefined}
            w={simpleMode ? 'full' : { base: 'full', md: '41.666667%' }}
            p={6}
            borderBottomWidth={simpleMode ? 0 : { base: '1px', md: 0 }}
            borderRightWidth={simpleMode ? 0 : { base: 0, md: '1px' }}
            borderColor={swissBorder}
            bg={swissSurface}
            overflowY="auto"
          >
            <Box>
              {!simpleMode && (
                <Flex align="center" justify="space-between" mb={5}>
                  <Heading
                    as="h3"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.14em"
                    color={swissAccent}
                  >
                    {tipoEditando ? '01 / EDITAR TIPO DE EXAME' : '01 / NOVO TIPO DE EXAME'}
                  </Heading>
                  {tipoEditando && (
                    <Badge
                      fontSize="10px"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontWeight="700"
                      px={2}
                      py={0.5}
                      rounded="sm"
                      bg={{ base: 'brand.50', _dark: 'brand.900/40' }}
                      color={swissAccent}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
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
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              <chakra.form id="tipo-exame-form" onSubmit={handleSubmit}>
                <Stack gap={4}>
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
                      Nome do tipo de exame <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      autoFocus={simpleMode}
                      required
                      placeholder="Ex: Hematologia, Bioquímica..."
                      w="full"
                      h="38px"
                      px={3}
                      fontSize="sm"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>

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
                      Descrição <Box as="span" fontWeight="500" opacity={0.75}>(opcional)</Box>
                    </chakra.label>
                    <Textarea
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      rows={simpleMode ? 3 : 4}
                      placeholder="Detalhes sobre o tipo de exame..."
                      w="full"
                      px={3}
                      py={2.5}
                      fontSize="sm"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      resize="none"
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>

                  {!simpleMode && (
                    <Stack pt={2} gap={2}>
                      {tipoEditando && (
                        <Button
                          type="button"
                          onClick={resetarFormulario}
                          disabled={loadingForm}
                          variant="outline"
                          w="full"
                          h="36px"
                          px={4}
                          fontSize="xs"
                          fontWeight="600"
                          color={swissFgSecondary}
                          bg={swissSurface}
                          borderColor={swissBorder}
                          cursor="pointer"
                          _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                          rounded="sm"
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
                        gap={1.5}
                        cursor="pointer"
                        _hover={{ bg: swissInkHover }}
                        _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                      >
                        {loadingForm ? (
                          <Spinner size="xs" color="white" />
                        ) : tipoEditando ? (
                          <>
                            <Icon icon="lucide:check" width={14} height={14} />
                            Salvar alterações
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={14} height={14} />
                            Cadastrar tipo
                          </>
                        )}
                      </Button>
                    </Stack>
                  )}
                </Stack>
              </chakra.form>
            </Box>
          </Box>

          {/* Listagem — apenas no modo completo */}
          {!simpleMode && (
            <Flex
              w={{ base: 'full', md: '58.333333%' }}
              p={6}
              bg={swissSubtle}
              direction="column"
              minH={0}
              flex="1"
            >
              <Flex align="center" justify="space-between" mb={4} flexShrink={0}>
                <Heading
                  as="h3"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.14em"
                  color={swissAccent}
                >
                  02 / TIPOS DE EXAME CADASTRADOS
                </Heading>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2} mb={4} flexShrink={0}>
                <chakra.form
                  onSubmit={handleBusca}
                  position="relative"
                  flex="1"
                  display="flex"
                  alignItems="center"
                  gap={2}
                >
                  <Box position="relative" flex="1">
                    <Flex
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color={swissFgMuted}
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={14} height={14} />
                    </Flex>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      w="full"
                      pl={8.5}
                      pr={8}
                      h="36px"
                      fontSize="sm"
                      bg={swissSurface}
                      borderWidth="1px"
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
                        onClick={limparBusca}
                        position="absolute"
                        right={1.5}
                        top="50%"
                        transform="translateY(-50%)"
                        size="xs"
                        h="24px"
                        w="24px"
                        variant="ghost"
                        rounded="sm"
                        color={swissFgMuted}
                        cursor="pointer"
                        _hover={{ color: swissFgPrimary }}
                      >
                        <Icon icon="lucide:x" width={13} height={13} />
                      </IconButton>
                    )}
                  </Box>
                  <IconButton
                    type="submit"
                    aria-label="Buscar tipos de exame"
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

                <Select.Root
                  collection={filtroAtivoCollection}
                  value={String(filtroAtivo ?? '') !== '' ? [String(filtroAtivo)] : []}
                  onValueChange={(details) => {
                    setFiltroAtivo(details.value[0] ?? '');
                    setPaginaAtual(1);
                  }}
                  size="sm"
                  w={{ base: 'full', sm: 'auto' }}
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      px={3}
                      pr={8}
                      h="36px"
                      fontSize="xs"
                      fontWeight="600"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      rounded="sm"
                      color={swissFgSecondary}
                      cursor="pointer"
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    >
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator color={swissFgMuted} />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        rounded="md"
                        shadow="lg"
                        p={1}
                        minW="var(--reference-width)"
                        maxW="min(440px, calc(100vw - 24px))"
                        maxH="260px"
                        overflowY="auto"
                      >
                        {filtroAtivoCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="sm"
                            px={2.5}
                            py={2}
                            fontSize="sm"
                            cursor="pointer"
                            _highlighted={{
                              bg: { base: 'brand.50', _dark: 'brand.900/45' },
                              color: { base: 'brand.700', _dark: 'brand.200' },
                            }}
                          >
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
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
                  <TableSkeleton rows={4} cols={2} />
                ) : tiposExame.length === 0 ? (
                  <EmptyState
                    title="Nenhum tipo encontrado"
                    description="Ainda não há tipos de exame cadastrados no sistema."
                    icon="material-symbols:radiology-outline"
                  />
                ) : tiposExameFiltrados.length === 0 ? (
                  <Flex
                    p={8}
                    textAlign="center"
                    fontSize="11px"
                    fontFamily="mono"
                    textTransform="uppercase"
                    letterSpacing="0.1em"
                    color={swissFgMuted}
                    h="full"
                    align="center"
                    justify="center"
                  >
                    Nenhum resultado encontrado para os filtros atuais.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                    {tiposExameFiltrados.map((tipo) => (
                      <Flex
                        key={tipo.id}
                        w="full"
                        px={4}
                        py={3}
                        textAlign="left"
                        justify="space-between"
                        align="center"
                        gap={3}
                        bg={
                          tipoEditando?.id === tipo.id
                            ? { base: 'brand.50', _dark: 'brand.900/30' }
                            : 'transparent'
                        }
                        opacity={!tipo.ativo ? 0.6 : 1}
                        _hover={{ bg: swissSubtle }}
                        transition="background 0.15s ease"
                      >
                        <Box minW={0} flex="1">
                          <HStack gap={2}>
                            <Text fontWeight="600" fontSize="sm" color={swissFgPrimary} truncate>
                              {tipo.nome}
                            </Text>
                            {!tipo.ativo && (
                              <Badge
                                fontSize="9px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.06em"
                                textTransform="uppercase"
                                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.15)' }}
                                color={{ base: 'rose.700', _dark: 'rose.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                flexShrink={0}
                              >
                                Inativo
                              </Badge>
                            )}
                          </HStack>
                          {tipo.descricao && (
                            <Text fontSize="xs" color={swissFgMuted} mt={0.5} lineClamp={1}>
                              {tipo.descricao}
                            </Text>
                          )}
                        </Box>

                        <HStack
                          gap={0.5}
                          bg={swissSubtle}
                          p={0.5}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          flexShrink={0}
                        >
                          <IconButton
                            type="button"
                            aria-label="Gerenciar Exames"
                            title="Gerenciar Exames"
                            size="xs"
                            h="28px"
                            w="28px"
                            variant="ghost"
                            rounded="sm"
                            color={swissFgMuted}
                            cursor="pointer"
                            _hover={{ color: swissAccent, bg: swissSurface }}
                            onClick={() => setTipoParaExames(tipo)}
                          >
                            <Icon icon="lucide:list" width={14} height={14} />
                          </IconButton>
                          <Can permission="tipo_exame:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              size="xs"
                              h="28px"
                              w="28px"
                              variant="ghost"
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{ color: swissAccent, bg: swissSurface }}
                              onClick={() => handleEditarClick(tipo)}
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={tipo.ativo ? 'Desativar' : 'Ativar'}
                              title={tipo.ativo ? 'Desativar' : 'Ativar'}
                              size="xs"
                              h="28px"
                              w="28px"
                              variant="ghost"
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: tipo.ativo
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: swissSurface,
                              }}
                              onClick={() => setTipoParaAlternarStatus(tipo)}
                            >
                              <Icon icon={tipo.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'} width={14} height={14} />
                            </IconButton>
                          </Can>
                          <Can permission="tipo_exame:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              size="xs"
                              h="28px"
                              w="28px"
                              variant="ghost"
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{ color: { base: 'rose.600', _dark: 'rose.400' }, bg: swissSurface }}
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

        {/* Rodapé Editorial para simpleMode */}
        {simpleMode && (
          <Flex
            px={6}
            py={3.5}
            bg={swissSubtle}
            borderTopWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="center"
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
                disabled={loadingForm}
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
                form="tipo-exame-form"
                disabled={loadingForm || !nome.trim()}
                h="36px"
                px={5}
                bg={swissInk}
                color="white"
                rounded="sm"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                gap={1.5}
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
              >
                {loadingForm ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
                {tipoEditando ? 'Salvar alterações' : 'Cadastrar tipo'}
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
