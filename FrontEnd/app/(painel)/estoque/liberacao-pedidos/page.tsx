'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { Can } from '@/components/Can';
import { ErrorResponse } from '@/types/core/error';
import { PedidoEstoque, Setor, StatusPedido, TipoPedidoEstoque } from '@/types/estoque/estoque';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import { setorService } from '@/services/setorService';

const PedidoEstoqueBaixaModal = dynamic(() =>
  import('@/components/pedido/PedidoEstoqueBaixaModal').then((m) => m.PedidoEstoqueBaixaModal)
);
const PedidoEstoqueViewModal = dynamic(() =>
  import('@/components/pedido/PedidoEstoqueViewModal').then((m) => m.PedidoEstoqueViewModal)
);
const EspelhoPedidoEstoqueModal = dynamic(() =>
  import('@/components/pedido/EspelhoPedidoEstoqueModal').then((m) => m.EspelhoPedidoEstoqueModal)
);
const DevolucaoPedidoEstoqueModal = dynamic(() =>
  import('@/components/pedido/DevolucaoPedidoEstoqueModal').then((m) => m.DevolucaoPedidoEstoqueModal)
);
const InfoModal = dynamic(() => import('@/components/InfoModal').then((m) => m.InfoModal));

const LIMIT = 10;

export default function BaixaPedidosEstoquePage() {
  const [pedidos, setPedidos] = useState<PedidoEstoque[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Filtros
  const [setores, setSetores] = useState<Setor[]>([]);
  const [filtroStatus, setFiltroStatus] = useState<StatusPedido | ''>('');
  const [filtroSetorId, setFiltroSetorId] = useState('');
  const [filtroNumFicha, setFiltroNumFicha] = useState('');
  const [filtroDataInicio, setFiltroDataInicio] = useState('');
  const [filtroDataFim, setFiltroDataFim] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  // Modais
  const [pedidoSelecionado, setPedidoSelecionado] = useState<PedidoEstoque | null>(null);
  const [isBaixaModalOpen, setIsBaixaModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [pedidoParaCancelar, setPedidoParaCancelar] = useState<PedidoEstoque | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [devolucaoModal, setDevolucaoModal] = useState<{
    pedidoId: number;
    codigoPedido: string;
    subtitulo?: string;
  } | null>(null);

  useEffect(() => {
    async function carregarSetores() {
      try {
        const res = await setorService.lists(0, 500);
        setSetores(res.dados || []);
      } catch (error) {
        const axiosError = error as AxiosError<ErrorResponse>;
        console.error('Erro ao carregar setores', axiosError.response?.data?.detail || axiosError.message);
      }
    }
    carregarSetores();
  }, []);

  const carregarPedidos = useCallback(
    async (
      pagina = paginaAtual,
      filtros?: {
        status?: StatusPedido | '';
        setorId?: string;
        numFicha?: string;
        dataInicio?: string;
        dataFim?: string;
      }
    ) => {
      const statusAtual = filtros ? filtros.status : filtroStatus;
      const setorAtual = filtros ? filtros.setorId : filtroSetorId;
      const fichaAtual = filtros ? filtros.numFicha : filtroNumFicha;
      const inicioAtual = filtros ? filtros.dataInicio : filtroDataInicio;
      const fimAtual = filtros ? filtros.dataFim : filtroDataFim;

      try {
        setLoading(true);
        const skip = (pagina - 1) * LIMIT;
        const resposta = await pedidoEstoqueService.list(
          skip,
          LIMIT,
          statusAtual || undefined,
          setorAtual ? Number(setorAtual) : undefined,
          undefined,
          undefined,
          inicioAtual || undefined,
          fimAtual || undefined,
          fichaAtual ? Number(fichaAtual) : undefined,
          false,
          false,
          TipoPedidoEstoque.SETOR
        );
        setPedidos(resposta.dados);
        setTotalPaginas(resposta.total_paginas);
        setTotalRegistros(resposta.total);
        setErro('');
      } catch (error) {
        const axiosError = error as AxiosError<ErrorResponse>;
        setErro(
          'Erro ao buscar pedidos de estoque: ' + (axiosError.response?.data?.detail || axiosError.message)
        );
      } finally {
        setLoading(false);
      }
    },
    [paginaAtual, filtroStatus, filtroSetorId, filtroNumFicha, filtroDataInicio, filtroDataFim]
  );

  useEffect(() => {
    carregarPedidos(paginaAtual);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginaAtual]);

  const carregarPedidoPorId = async (id: number): Promise<PedidoEstoque | null> => {
    try {
      return await pedidoEstoqueService.getById(id, false);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar pedido: ' + (axiosError.response?.data?.detail || axiosError.message));
      return null;
    }
  };

  const handleFiltrar = (e: FormEvent) => {
    e.preventDefault();
    setShowMobileFilters(false);
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarPedidos(1);
    }
  };

  const limparFiltros = () => {
    setFiltroStatus('');
    setFiltroSetorId('');
    setFiltroNumFicha('');
    setFiltroDataInicio('');
    setFiltroDataFim('');
    setShowMobileFilters(false);
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarPedidos(1, { status: '', setorId: '', numFicha: '', dataInicio: '', dataFim: '' });
    }
  };

  const handleOpenView = async (pedido: PedidoEstoque) => {
    const completo = await carregarPedidoPorId(pedido.id);
    if (completo) {
      setPedidoSelecionado(completo);
      setIsViewModalOpen(true);
    }
  };

  const handleOpenPrint = async (pedido: PedidoEstoque) => {
    const completo = await carregarPedidoPorId(pedido.id);
    if (completo) {
      setPedidoSelecionado(completo);
      setIsPrintModalOpen(true);
    }
  };

  const handleOpenBaixa = async (pedido: PedidoEstoque) => {
    const completo = await carregarPedidoPorId(pedido.id);
    if (completo) {
      setPedidoSelecionado(completo);
      setIsBaixaModalOpen(true);
    }
  };

  const handleCloseModals = () => {
    setIsViewModalOpen(false);
    setIsPrintModalOpen(false);
    setIsBaixaModalOpen(false);
    setPedidoSelecionado(null);
  };

  const handleCancelarPedido = (pedido: PedidoEstoque) => {
    setPedidoParaCancelar(pedido);
    setIsCancelModalOpen(true);
  };

  const confirmarCancelamento = async () => {
    if (!pedidoParaCancelar) return;
    try {
      setIsCancelling(true);
      await pedidoEstoqueService.cancelar(pedidoParaCancelar.id, false);
      toast.success('Pedido cancelado com sucesso!');
      setIsCancelModalOpen(false);
      setPedidoParaCancelar(null);
      carregarPedidos();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao cancelar o pedido.');
    } finally {
      setIsCancelling(false);
    }
  };

  const renderBadgeStatus = (status: StatusPedido) => {
    const config: Record<
      StatusPedido,
      {
        bg: { base: string; _dark: string };
        color: { base: string; _dark: string };
        borderColor: { base: string; _dark: string };
        dot: string;
      }
    > = {
      [StatusPedido.PENDENTE]: {
        bg: { base: '#fffbeb', _dark: 'rgba(120, 53, 15, 0.3)' },
        color: { base: '#b45309', _dark: '#fcd34d' },
        borderColor: { base: 'rgba(253, 230, 138, 0.8)', _dark: 'rgba(146, 64, 14, 0.6)' },
        dot: '#f59e0b',
      },
      [StatusPedido.VALIDADO]: {
        bg: { base: '#eef2ff', _dark: 'rgba(49, 46, 129, 0.35)' },
        color: { base: '#4338ca', _dark: '#a5b4fc' },
        borderColor: { base: 'rgba(199, 210, 254, 0.9)', _dark: 'rgba(67, 56, 202, 0.6)' },
        dot: '#6366f1',
      },
      [StatusPedido.PARCIALMENTE_ATENDIDO]: {
        bg: { base: '#eff6ff', _dark: 'rgba(30, 58, 138, 0.3)' },
        color: { base: '#1d4ed8', _dark: '#93c5fd' },
        borderColor: { base: 'rgba(191, 219, 254, 0.8)', _dark: 'rgba(30, 64, 175, 0.6)' },
        dot: '#3b82f6',
      },
      [StatusPedido.ATENDIDO]: {
        bg: { base: '#ecfdf5', _dark: 'rgba(6, 78, 59, 0.3)' },
        color: { base: '#047857', _dark: '#6ee7b7' },
        borderColor: { base: 'rgba(167, 243, 208, 0.8)', _dark: 'rgba(6, 95, 70, 0.6)' },
        dot: '#10b981',
      },
      [StatusPedido.CANCELADO]: {
        bg: { base: '#fff1f2', _dark: 'rgba(136, 19, 55, 0.3)' },
        color: { base: '#be123c', _dark: '#fda4af' },
        borderColor: { base: 'rgba(254, 205, 211, 0.8)', _dark: 'rgba(159, 18, 57, 0.6)' },
        dot: '#f43f5e',
      },
    };
    const item = config[status] || {
      bg: { base: '#f1f5f9', _dark: '#1e293b' },
      color: { base: '#334155', _dark: '#cbd5e1' },
      borderColor: { base: '#e2e8f0', _dark: '#334155' },
      dot: '#94a3b8',
    };

    return (
      <Flex
        as="span"
        display="inline-flex"
        align="center"
        gap={1.5}
        px={2.5}
        py={1}
        fontSize="xs"
        fontWeight="semibold"
        rounded="full"
        borderWidth="1px"
        bg={item.bg}
        color={item.color}
        borderColor={item.borderColor}
      >
        <Box as="span" w={1.5} h={1.5} rounded="full" bg={item.dot} />
        {status}
      </Flex>
    );
  };

  const temFiltrosAtivos = Boolean(
    filtroStatus || filtroSetorId || filtroNumFicha || filtroDataInicio || filtroDataFim
  );

  const inputStyles = {
    pl: 10,
    pr: 3.5,
    py: 2,
    fontSize: 'sm',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: { base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.5)' },
    color: 'fg.primary',
    _focus: { bg: 'bg.surface', borderColor: 'blue.500' },
  };

  return (
    <ProtectedRoute permission="pedido_estoque:finalizar">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO E FILTROS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'center' }} justify="space-between" gap={4}>
            <Flex align="center" gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:package-check" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Liberação de Pedidos de Materiais
                  </Heading>
                  {!loading && (
                    <Flex
                      as="span"
                      display="inline-flex"
                      align="center"
                      gap={1.5}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Box as="span" w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Flex>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Separação de lotes e baixa física de requisições para setores
                </Text>
              </Box>
            </Flex>
          </Flex>

          {/* Botão Mobile de Filtros */}
          <Box display={{ base: 'block', lg: 'none' }} mt={4} pt={3} borderTopWidth="1px" borderColor="border.subtle">
            <chakra.button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              px={3.5}
              py={2}
              bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.6)' }}
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              cursor="pointer"
            >
              <HStack gap={2}>
                <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  <Icon icon="lucide:sliders-horizontal" width={16} height={16} />
                </Box>
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
                {temFiltrosAtivos && <Box as="span" w={2} h={2} rounded="full" bg="blue.600" />}
              </HStack>
              <Box transition="transform 0.2s" transform={showMobileFilters ? 'rotate(180deg)' : 'none'}>
                <Icon icon="lucide:chevron-down" width={16} height={16} />
              </Box>
            </chakra.button>
          </Box>

          {/* Formulário de Filtros */}
          <chakra.form
            onSubmit={handleFiltrar}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(6, 1fr)' }}
            gap={3}
            alignItems="end"
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
          >
            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Status
              </Text>
              <Box position="relative">
                <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                  <Icon icon="lucide:activity" width={16} height={16} />
                </Flex>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todos" }, { value: String(StatusPedido.PENDENTE), label: "Pendente" }, { value: String(StatusPedido.PARCIALMENTE_ATENDIDO), label: "Parcial" }, { value: String(StatusPedido.ATENDIDO), label: "Atendido" }, { value: String(StatusPedido.CANCELADO), label: "Cancelado" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((filtroStatus) ?? '')]} onValueChange={(details) => setFiltroStatus((details.value[0] ?? '') as StatusPedido | '')} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl={10} pr={8} h="38px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.5)' }} color="fg.primary">
                          <Select.ValueText placeholder="Todos" truncate />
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
              </Box>
            </Box>

            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Setor
              </Text>
              <Box position="relative">
                <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                  <Icon icon="lucide:building-2" width={16} height={16} />
                </Flex>
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: '', label: "Todos os Setores" }, ...setores.map((s) => ({ value: String(s.id), label: String(s.nome) }))] });
                  return (
                    <Select.Root collection={_col2} value={[String((filtroSetorId) ?? '')]} onValueChange={(details) => setFiltroSetorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl={10} pr={8} h="38px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.5)' }} color="fg.primary">
                          <Select.ValueText placeholder="Todos os Setores" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {_col2.items.map((item) => (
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
              </Box>
            </Box>

            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Ficha Nº
              </Text>
              <Box position="relative">
                <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                  <Icon icon="lucide:hash" width={16} height={16} />
                </Flex>
                <Input
                  type="number"
                  size="sm"
                  h="38px"
                  value={filtroNumFicha}
                  onChange={(e) => setFiltroNumFicha(e.target.value)}
                  placeholder="Nº da Ficha"
                  {...inputStyles}
                />
              </Box>
            </Box>

            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Data Início
              </Text>
              <Box position="relative">
                <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                  <Icon icon="lucide:calendar" width={16} height={16} />
                </Flex>
                <Input
                  type="date"
                  size="sm"
                  h="38px"
                  value={filtroDataInicio}
                  onChange={(e) => setFiltroDataInicio(e.target.value)}
                  {...inputStyles}
                />
              </Box>
            </Box>

            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Data Fim
              </Text>
              <Box position="relative">
                <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                  <Icon icon="lucide:calendar" width={16} height={16} />
                </Flex>
                <Input
                  type="date"
                  size="sm"
                  h="38px"
                  value={filtroDataFim}
                  onChange={(e) => setFiltroDataFim(e.target.value)}
                  {...inputStyles}
                />
              </Box>
            </Box>

            <HStack gap={2}>
              <Button
                type="submit"
                flex="1"
                size="sm"
                h="38px"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: '#0f172a', _dark: '#f1f5f9' }}
                color={{ base: 'white', _dark: '#0f172a' }}
                _hover={{ bg: { base: '#1e293b', _dark: 'white' } }}
              >
                <Icon icon="lucide:search" width={14} height={14} />
                Filtrar
              </Button>
              <IconButton
                type="button"
                aria-label="Limpar filtros"
                title="Limpar filtros"
                size="sm"
                h="38px"
                rounded="xl"
                bg="bg.subtle"
                color="fg.secondary"
                _hover={{ bg: 'bg.muted' }}
                onClick={limparFiltros}
              >
                <Icon icon="lucide:rotate-ccw" width={16} height={16} />
              </IconButton>
            </HStack>
          </chakra.form>
        </Box>

        {/* CARD PRINCIPAL DA TABELA */}
        <Flex
          direction="column"
          flex="1"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <TableSkeleton rows={10} cols={6} />
            ) : erro ? (
              <Box p={8} textAlign="center" fontSize="xs" fontWeight="semibold" color="red.500">
                {erro}
              </Box>
            ) : pedidos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum pedido encontrado"
                  description="Não há solicitações de setores para os filtros aplicados."
                  icon={<Icon icon="lucide:clipboard-list" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(4px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Código
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="center">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Paciente / Origem
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Data
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="center">
                      Solicitante
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={32}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {pedidos.map((pedido) => (
                    <Table.Row
                      key={pedido.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5}>
                        <Box
                          as="span"
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          rounded="lg"
                          bg="bg.subtle"
                          color="fg.secondary"
                          fontSize="xs"
                          fontWeight="semibold"
                          fontFamily="mono"
                        >
                          {pedido.codigo_pedido}
                        </Box>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} textAlign="center">
                        {renderBadgeStatus(pedido.status)}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5}>
                        {pedido.internacao ? (
                          <Flex direction="column" gap={0.5}>
                            <HStack gap={1.5} fontWeight="semibold" fontSize="sm" color="fg.primary">
                              <Box color="blue.500" flexShrink={0}>
                                <Icon icon="lucide:user-circle" width={16} height={16} />
                              </Box>
                              <Text>{pedido.internacao.paciente?.nome}</Text>
                            </HStack>
                            <HStack gap={2}>
                              <Text fontSize="xs" color="fg.muted">
                                Leito: {pedido.internacao.leito?.numero}
                              </Text>
                              {pedido.atendimento && (
                                <Box
                                  as="span"
                                  px={2}
                                  py={0.5}
                                  bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                                  fontSize="11px"
                                  fontWeight="semibold"
                                  rounded="md"
                                  borderWidth="1px"
                                  borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                                >
                                  Ficha #{pedido.atendimento.num_ficha || pedido.atendimento.id}
                                </Box>
                              )}
                            </HStack>
                          </Flex>
                        ) : pedido.atendimento ? (
                          <Flex direction="column" gap={0.5}>
                            <HStack gap={1.5} fontWeight="semibold" fontSize="sm" color="fg.primary">
                              <Box color="blue.500" flexShrink={0}>
                                <Icon icon="lucide:user-circle" width={16} height={16} />
                              </Box>
                              <Text>{pedido.atendimento.paciente?.nome}</Text>
                            </HStack>
                            <Box
                              as="span"
                              px={2}
                              py={0.5}
                              bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              fontSize="11px"
                              fontWeight="semibold"
                              rounded="md"
                              borderWidth="1px"
                              borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                              w="fit-content"
                            >
                              Ficha #{pedido.atendimento.num_ficha || pedido.atendimento.id}
                            </Box>
                          </Flex>
                        ) : (
                          <Text fontWeight="medium" fontSize="sm" color="fg.secondary">
                            Pedido Avulso • {pedido.setor?.nome || 'Geral'}
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5}>
                        <HStack gap={1.5} color="fg.secondary" fontSize="sm">
                          <Box color="fg.muted" flexShrink={0}>
                            <Icon icon="lucide:calendar" width={16} height={16} />
                          </Box>
                          <Text>{new Date(pedido.criado_em).toLocaleDateString('pt-BR')}</Text>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5}>
                        <Flex direction="column" align="center">
                          <HStack gap={1} fontSize="xs" fontWeight="semibold" color="fg.primary">
                            <Box color="fg.muted">
                              <Icon icon="lucide:user" width={14} height={14} />
                            </Box>
                            <Text>{pedido.usuario?.nome?.split(' ')[0]}</Text>
                          </HStack>
                          <Text fontSize="11px" color="fg.muted">
                            {pedido.setor?.nome || ''}
                          </Text>
                        </Flex>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5}>
                        <HStack justify="flex-end" gap={1}>
                          <IconButton
                            type="button"
                            aria-label="Visualizar"
                            title="Visualizar"
                            variant="ghost"
                            size="sm"
                            rounded="xl"
                            color="fg.muted"
                            _hover={{
                              color: { base: 'blue.600', _dark: 'blue.400' },
                              bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' },
                            }}
                            onClick={() => handleOpenView(pedido)}
                          >
                            <Icon icon="lucide:eye" width={16} height={16} />
                          </IconButton>
                          <IconButton
                            type="button"
                            aria-label="Imprimir Pedido"
                            title="Imprimir Pedido"
                            variant="ghost"
                            size="sm"
                            rounded="xl"
                            color="fg.muted"
                            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                            onClick={() => handleOpenPrint(pedido)}
                          >
                            <Icon icon="lucide:printer" width={16} height={16} />
                          </IconButton>
                          {(pedido.status === StatusPedido.ATENDIDO ||
                            pedido.status === StatusPedido.PARCIALMENTE_ATENDIDO) && (
                            <Can permission="pedido_estoque:devolver">
                              <IconButton
                                type="button"
                                aria-label="Devolução ao estoque"
                                title="Devolução ao estoque"
                                variant="ghost"
                                size="sm"
                                rounded="xl"
                                color={{ base: 'amber.600', _dark: 'amber.400' }}
                                _hover={{ bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.25)' } }}
                                onClick={() =>
                                  setDevolucaoModal({
                                    pedidoId: pedido.id,
                                    codigoPedido: pedido.codigo_pedido,
                                    subtitulo: pedido.setor?.nome
                                      ? `Setor solicitante: ${pedido.setor.nome}`
                                      : undefined,
                                  })
                                }
                              >
                                <Icon icon="lucide:undo-2" width={16} height={16} />
                              </IconButton>
                            </Can>
                          )}
                          {(pedido.status === StatusPedido.PENDENTE ||
                            pedido.status === StatusPedido.VALIDADO ||
                            pedido.status === StatusPedido.PARCIALMENTE_ATENDIDO) && (
                            <>
                              <Can permission="pedido_estoque:finalizar">
                                <IconButton
                                  type="button"
                                  aria-label="Finalizar / Baixa"
                                  title="Finalizar / Baixa"
                                  variant="ghost"
                                  size="sm"
                                  rounded="xl"
                                  color={{ base: '#059669', _dark: '#34d399' }}
                                  _hover={{ bg: { base: '#ecfdf5', _dark: 'rgba(6, 78, 59, 0.2)' } }}
                                  onClick={() => handleOpenBaixa(pedido)}
                                >
                                  <Icon icon="lucide:check" width={16} height={16} />
                                </IconButton>
                              </Can>
                              {pedido.status !== StatusPedido.PARCIALMENTE_ATENDIDO && (
                                <Can permission="pedido_estoque:cancelar">
                                  <IconButton
                                    type="button"
                                    aria-label="Cancelar Pedido"
                                    title="Cancelar Pedido"
                                    variant="ghost"
                                    size="sm"
                                    rounded="xl"
                                    color="red.500"
                                    _hover={{ bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
                                    onClick={() => handleCancelarPedido(pedido)}
                                  >
                                    <Icon icon="lucide:x" width={16} height={16} />
                                  </IconButton>
                                </Can>
                              )}
                            </>
                          )}
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && (
            <Box
              px={5}
              py={3.5}
              bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.4)' }}
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
            >
              <Pagination
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                totalRegistros={totalRegistros}
                onPageChange={setPaginaAtual}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      {/* MODAIS */}
      {isBaixaModalOpen && (
        <PedidoEstoqueBaixaModal
          isOpen
          dispensacao={false}
          onClose={handleCloseModals}
          onSuccess={() => carregarPedidos()}
          pedido={pedidoSelecionado}
        />
      )}

      {isViewModalOpen && (
        <PedidoEstoqueViewModal isOpen onClose={handleCloseModals} pedido={pedidoSelecionado} />
      )}

      {isPrintModalOpen && (
        <EspelhoPedidoEstoqueModal isOpen onClose={handleCloseModals} pedido={pedidoSelecionado} />
      )}

      {devolucaoModal && (
        <DevolucaoPedidoEstoqueModal
          isOpen
          entreEstoques={false}
          onClose={() => setDevolucaoModal(null)}
          onSuccess={() => carregarPedidos()}
          pedidoId={devolucaoModal.pedidoId}
          codigoPedido={devolucaoModal.codigoPedido}
          subtitulo={devolucaoModal.subtitulo}
        />
      )}

      {isCancelModalOpen && (
        <InfoModal
          isOpen
          onClose={() => setIsCancelModalOpen(false)}
          title="Cancelar Pedido"
          icon={
            <Box color="red.500">
              <Icon icon="lucide:alert-triangle" width={48} height={48} />
            </Box>
          }
          confirmText="Sim, Cancelar"
          cancelText="Voltar"
          confirmButtonColor="red"
          onConfirm={confirmarCancelamento}
          isLoading={isCancelling}
        >
          <Text>
            Tem certeza que deseja cancelar o pedido <strong>#{pedidoParaCancelar?.codigo_pedido}</strong>?
          </Text>
          <Text mt={2} fontSize="xs" opacity={0.7}>
            Esta ação não pode ser desfeita e os itens retornarão à solicitação original (se houver).
          </Text>
        </InfoModal>
      )}
    </ProtectedRoute>
  );
}
