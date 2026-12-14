'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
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
  SimpleGrid,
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
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { ErrorResponse } from '@/types/core/error';
import { Estoque, PedidoEstoque, StatusPedido, TipoPedidoEstoque } from '@/types/estoque/estoque';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import { estoqueService } from '@/services/estoqueService';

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

export default function BaixaPedidosEntreEstoquesPage() {
  const [pedidos, setPedidos] = useState<PedidoEstoque[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Filtros
  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [filtroStatus, setFiltroStatus] = useState<StatusPedido | ''>('');
  const [filtroEstoqueSolicitanteId, setFiltroEstoqueSolicitanteId] = useState('');
  const [filtroEstoqueAtendedorId, setFiltroEstoqueAtendedorId] = useState('');
  const [filtroDataInicio, setFiltroDataInicio] = useState('');
  const [filtroDataFim, setFiltroDataFim] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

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
    async function carregarEstoques() {
      try {
        const res = await estoqueService.lists(0, 500, undefined, true);
        setEstoques(res.dados || []);
      } catch (error) {
        const axiosError = error as AxiosError<ErrorResponse>;
        console.error('Erro ao carregar estoques', axiosError.response?.data?.detail || axiosError.message);
      }
    }
    carregarEstoques();
  }, []);

  const carregarPedidos = useCallback(
    async (
      pagina = paginaAtual,
      filtros?: {
        status?: StatusPedido | '';
        estoqueSolicitanteId?: string;
        estoqueAtendedorId?: string;
        dataInicio?: string;
        dataFim?: string;
      }
    ) => {
      const statusAtual = filtros ? filtros.status : filtroStatus;
      const solicitanteAtual = filtros ? filtros.estoqueSolicitanteId : filtroEstoqueSolicitanteId;
      const atendedorAtual = filtros ? filtros.estoqueAtendedorId : filtroEstoqueAtendedorId;
      const inicioAtual = filtros ? filtros.dataInicio : filtroDataInicio;
      const fimAtual = filtros ? filtros.dataFim : filtroDataFim;

      try {
        setLoading(true);
        const skip = (pagina - 1) * LIMIT;
        const resposta = await pedidoEstoqueService.list(
          skip,
          LIMIT,
          statusAtual || undefined,
          undefined,
          undefined,
          undefined,
          inicioAtual || undefined,
          fimAtual || undefined,
          undefined,
          false,
          true,
          TipoPedidoEstoque.ENTRE_ESTOQUES,
          atendedorAtual ? Number(atendedorAtual) : undefined,
          solicitanteAtual ? Number(solicitanteAtual) : undefined,
          ordering
        );
        setPedidos(resposta.dados);
        setTotalPaginas(resposta.total_paginas);
        setTotalRegistros(resposta.total);
        setErro('');
      } catch (error) {
        const axiosError = error as AxiosError<ErrorResponse>;
        setErro(
          'Erro ao buscar pedidos entre estoques: ' + (axiosError.response?.data?.detail || axiosError.message)
        );
      } finally {
        setLoading(false);
      }
    },
    [
      paginaAtual,
      filtroStatus,
      filtroEstoqueSolicitanteId,
      filtroEstoqueAtendedorId,
      filtroDataInicio,
      filtroDataFim,
      ordering,
    ]
  );

  useEffect(() => {
    carregarPedidos(paginaAtual);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginaAtual, ordering]);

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

  const aplicarFiltroStatusRapido = (novoStatus: StatusPedido | '') => {
    setFiltroStatus(novoStatus);
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarPedidos(1, {
        status: novoStatus,
        estoqueSolicitanteId: filtroEstoqueSolicitanteId,
        estoqueAtendedorId: filtroEstoqueAtendedorId,
        dataInicio: filtroDataInicio,
        dataFim: filtroDataFim,
      });
    }
  };

  const limparFiltros = () => {
    setFiltroStatus('');
    setFiltroEstoqueSolicitanteId('');
    setFiltroEstoqueAtendedorId('');
    setFiltroDataInicio('');
    setFiltroDataFim('');
    setShowMobileFilters(false);
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarPedidos(1, {
        status: '',
        estoqueSolicitanteId: '',
        estoqueAtendedorId: '',
        dataInicio: '',
        dataFim: '',
      });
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

  const resumoPagina = useMemo(() => {
    const pendentes = pedidos.filter(
      (p) => p.status === StatusPedido.PENDENTE || p.status === StatusPedido.VALIDADO
    ).length;
    const parciais = pedidos.filter((p) => p.status === StatusPedido.PARCIALMENTE_ATENDIDO).length;
    const atendidos = pedidos.filter((p) => p.status === StatusPedido.ATENDIDO).length;
    return { pendentes, parciais, atendidos };
  }, [pedidos]);

  const kpis: { id: StatusPedido | ''; label: string; valor: number; nota: string }[] = [
    { id: '', label: '01 / TOTAL', valor: totalRegistros, nota: 'Transferências encontradas' },
    { id: StatusPedido.PENDENTE, label: '02 / PENDENTES', valor: resumoPagina.pendentes, nota: 'Aguardando baixa (página)' },
    { id: StatusPedido.PARCIALMENTE_ATENDIDO, label: '03 / PARCIAIS', valor: resumoPagina.parciais, nota: 'Atendimento parcial (página)' },
    { id: StatusPedido.ATENDIDO, label: '04 / ATENDIDOS', valor: resumoPagina.atendidos, nota: 'Transferência concluída (página)' },
  ];

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissActiveBg = { base: 'brand.50/70', _dark: 'brand.950/35' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  const renderBadgeStatus = (status: StatusPedido) => {
    const config: Record<
      StatusPedido,
      {
        color: { base: string; _dark: string };
        dot: string;
        label: string;
      }
    > = {
      [StatusPedido.PENDENTE]: {
        color: { base: 'amber.700', _dark: 'amber.400' },
        dot: '#f59e0b',
        label: 'PENDENTE',
      },
      [StatusPedido.VALIDADO]: {
        color: { base: 'indigo.700', _dark: 'indigo.400' },
        dot: '#6366f1',
        label: 'VALIDADO',
      },
      [StatusPedido.PARCIALMENTE_ATENDIDO]: {
        color: { base: 'brand.700', _dark: 'brand.400' },
        dot: '#3b82f6',
        label: 'PARCIAL',
      },
      [StatusPedido.ATENDIDO]: {
        color: { base: 'emerald.700', _dark: 'emerald.400' },
        dot: '#10b981',
        label: 'ATENDIDO',
      },
      [StatusPedido.CANCELADO]: {
        color: { base: 'rose.600', _dark: 'rose.400' },
        dot: '#f43f5e',
        label: 'CANCELADO',
      },
    };
    const item = config[status] || {
      color: { base: 'slate.700', _dark: 'slate.300' },
      dot: '#94a3b8',
      label: String(status).toUpperCase(),
    };

    return (
      <HStack display="inline-flex" align="center" gap={1.5}>
        <Box as="span" w={1.5} h={1.5} rounded="full" bg={item.dot} flexShrink={0} />
        <Text
          as="span"
          fontSize="11px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.06em"
          color={item.color}
        >
          {item.label}
        </Text>
      </HStack>
    );
  };

  const temFiltrosAtivos = Boolean(
    filtroStatus || filtroEstoqueSolicitanteId || filtroEstoqueAtendedorId || filtroDataInicio || filtroDataFim
  );

  const inputStyles = {
    pl: 9,
    pr: 3,
    h: '36px',
    fontSize: 'xs',
    rounded: 'sm',
    borderWidth: '1px',
    borderColor: swissBorder,
    bg: swissSurface,
    color: swissFgPrimary,
    _focus: { borderColor: swissBorderStrong, boxShadow: 'none' },
  };

  return (
    <ProtectedRoute permission="pedido_estoque:finalizar">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        bg={swissSurface}
        color={swissFgPrimary}
        borderWidth="1px"
        borderColor={swissBorder}
        rounded="md"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'flex-start', lg: 'flex-end' }}
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              ESTOQUE & LOGÍSTICA • MEDDOCS
            </Text>
            <Heading
              as="h1"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="700"
              letterSpacing="-0.03em"
              lineHeight="1.1"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Liberação de Pedidos entre Estoques
            </Heading>
          </Box>

          <HStack gap={2}>
            <Text fontSize="xs" color={swissFgMuted} display={{ base: 'none', xl: 'block' }}>
              Transferência de lotes e baixa física de requisições entre almoxarifados/estoques
            </Text>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 2, md: 4 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => {
            const active = filtroStatus === m.id;
            return (
              <chakra.button
                key={m.label}
                type="button"
                onClick={() => aplicarFiltroStatusRapido(m.id)}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
                borderColor={swissBorder}
                position="relative"
                cursor="pointer"
                transition="background-color 0.15s ease"
                _hover={{ bg: active ? swissActiveBg : swissHover }}
              >
                {active && <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />}
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  color={active ? swissAccent : swissFgMuted}
                >
                  {m.label}
                </Text>
                <Text
                  fontSize="2xl"
                  fontWeight="700"
                  color={swissFgPrimary}
                  mt={0.5}
                  fontVariantNumeric="tabular-nums"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {String(m.valor).padStart(2, '0')}
                </Text>
                <Text fontSize="11px" color={swissFgMuted}>
                  {m.nota}
                </Text>
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* Barra de Filtros Minimalista */}
        <Box
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          flexShrink={0}
        >
          {/* Botão Mobile de Filtros */}
          <Box display={{ base: 'block', lg: 'none' }} mb={showMobileFilters ? 3 : 0}>
            <chakra.button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              px={3.5}
              py={2}
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
            >
              <HStack gap={2}>
                <Box color={swissAccent}>
                  <Icon icon="lucide:sliders-horizontal" width={14} height={14} />
                </Box>
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
                {temFiltrosAtivos && <Box as="span" w={1.5} h={1.5} rounded="full" bg={swissAccent} />}
              </HStack>
              <Box transition="transform 0.2s" transform={showMobileFilters ? 'rotate(180deg)' : 'none'}>
                <Icon icon="lucide:chevron-down" width={14} height={14} />
              </Box>
            </chakra.button>
          </Box>

          {/* Formulário de Filtros */}
          <Flex
            direction={{ base: 'column', xl: 'row' }}
            align={{ base: 'stretch', xl: 'flex-end' }}
            justify="space-between"
            gap={3}
            display={{ base: showMobileFilters ? 'flex' : 'none', lg: 'flex' }}
          >
            <chakra.form
              onSubmit={handleFiltrar}
              display="grid"
              gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(6, 1fr)' }}
              gap={2.5}
              alignItems="end"
              flex={1}
            >
              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Status
                </Text>
                <Box position="relative">
                  <Flex position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color={swissFgMuted}>
                    <Icon icon="lucide:activity" width={14} height={14} />
                  </Flex>
                  {(() => {
                    const _col1 = createListCollection({
                      items: [
                        { value: '', label: 'Todos' },
                        { value: String(StatusPedido.PENDENTE), label: 'Pendente' },
                        { value: String(StatusPedido.PARCIALMENTE_ATENDIDO), label: 'Parcial' },
                        { value: String(StatusPedido.ATENDIDO), label: 'Atendido' },
                        { value: String(StatusPedido.CANCELADO), label: 'Cancelado' },
                      ],
                    });
                    return (
                      <Select.Root
                        collection={_col1}
                        value={[String(filtroStatus ?? '')]}
                        onValueChange={(details) => setFiltroStatus((details.value[0] ?? '') as StatusPedido | '')}
                        size="sm"
                        positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger pl={9} pr={8} h="36px" fontSize="xs" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                            <Select.ValueText placeholder="Todos" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col1.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}>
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
                </Box>
              </Box>

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Estoque Solicitante
                </Text>
                <Box position="relative">
                  <Flex position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color={swissFgMuted}>
                    <Icon icon="lucide:warehouse" width={14} height={14} />
                  </Flex>
                  {(() => {
                    const _col2 = createListCollection({
                      items: [
                        { value: '', label: 'Todos os Estoques' },
                        ...estoques.map((est) => ({ value: String(est.id), label: String(est.nome) })),
                      ],
                    });
                    return (
                      <Select.Root
                        collection={_col2}
                        value={[String(filtroEstoqueSolicitanteId ?? '')]}
                        onValueChange={(details) => setFiltroEstoqueSolicitanteId(details.value[0] ?? '')}
                        size="sm"
                        positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger pl={9} pr={8} h="36px" fontSize="xs" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                            <Select.ValueText placeholder="Todos os Estoques" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col2.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}>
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
                </Box>
              </Box>

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Estoque Atendedor
                </Text>
                <Box position="relative">
                  <Flex position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color={swissFgMuted}>
                    <Icon icon="lucide:boxes" width={14} height={14} />
                  </Flex>
                  {(() => {
                    const _col3 = createListCollection({
                      items: [
                        { value: '', label: 'Todos os Estoques' },
                        ...estoques.map((est) => ({ value: String(est.id), label: String(est.nome) })),
                      ],
                    });
                    return (
                      <Select.Root
                        collection={_col3}
                        value={[String(filtroEstoqueAtendedorId ?? '')]}
                        onValueChange={(details) => setFiltroEstoqueAtendedorId(details.value[0] ?? '')}
                        size="sm"
                        positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger pl={9} pr={8} h="36px" fontSize="xs" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                            <Select.ValueText placeholder="Todos os Estoques" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col3.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}>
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
                </Box>
              </Box>

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Data Início
                </Text>
                <Box position="relative">
                  <Flex position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color={swissFgMuted}>
                    <Icon icon="lucide:calendar" width={14} height={14} />
                  </Flex>
                  <Input
                    type="date"
                    size="sm"
                    value={filtroDataInicio}
                    onChange={(e) => setFiltroDataInicio(e.target.value)}
                    {...inputStyles}
                  />
                </Box>
              </Box>

              <Box>
                <Text
                  as="label"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Data Fim
                </Text>
                <Box position="relative">
                  <Flex position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color={swissFgMuted}>
                    <Icon icon="lucide:calendar" width={14} height={14} />
                  </Flex>
                  <Input
                    type="date"
                    size="sm"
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
                  size="xs"
                  h="36px"
                  px={4}
                  rounded="sm"
                  bg={swissInk}
                  color="white"
                  fontWeight="600"
                  cursor="pointer"
                  _hover={{ bg: swissInkHover }}
                >
                  <Icon icon="lucide:search" width={14} height={14} />
                  Filtrar
                </Button>
                <IconButton
                  type="button"
                  aria-label="Limpar filtros"
                  title="Limpar filtros"
                  size="xs"
                  h="36px"
                  w="36px"
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgSecondary}
                  cursor="pointer"
                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                  onClick={limparFiltros}
                >
                  <Icon icon="lucide:rotate-ccw" width={14} height={14} />
                </IconButton>
              </HStack>
            </chakra.form>

            <HStack gap={2.5} justify="flex-end" flexShrink={0}>
              <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                {pedidos.length} exibidos
              </Text>
              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                size="xs"
                h="36px"
                w="36px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                disabled={loading}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={() => carregarPedidos(paginaAtual)}
              >
                <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
              </IconButton>
            </HStack>
          </Flex>
        </Box>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={10} cols={8} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                _hover={{ bg: swissInkHover }}
                onClick={() => carregarPedidos(paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : pedidos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum pedido encontrado"
                description="Não há requisições entre estoques para os filtros aplicados."
                icon={<Icon icon="lucide:clipboard-list" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="CÓDIGO" field="codigo_pedido" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="ESTOQUE SOLICITANTE" field="estoque_destino__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="ESTOQUE ATENDEDOR" field="estoque_origem__nome" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="center">
                    QTD. ITENS
                  </Table.ColumnHeader>
                  <SortableColumnHeader label="DATA" field="criado_em" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SOLICITANTE" field="usuario__nome" ordering={ordering} onSort={toggleSort} align="center" />
                  <SortableColumnHeader label="STATUS" field="status" ordering={ordering} onSort={toggleSort} align="center" />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {pedidos.map((pedido) => {
                  const qtdItens = pedido.itens?.length ?? 0;
                  return (
                    <Table.Row
                      key={pedido.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        {pedido.codigo_pedido}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {pedido.estoque_destino?.nome || '—'}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="sm" fontWeight="500" color={swissFgSecondary}>
                        {pedido.estoque_origem?.nome || '—'}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="center" fontFamily="mono" fontSize="xs" fontWeight="600" color={swissFgSecondary}>
                        {String(qtdItens).padStart(2, '0')} {qtdItens === 1 ? 'item' : 'itens'}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        {new Date(pedido.criado_em).toLocaleDateString('pt-BR')}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="center" fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        {pedido.usuario?.nome?.split(' ')[0]}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="center">
                        {renderBadgeStatus(pedido.status)}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={1}>
                          <IconButton
                            type="button"
                            aria-label="Visualizar"
                            title="Visualizar"
                            variant="ghost"
                            size="xs"
                            rounded="sm"
                            color={swissFgMuted}
                            _hover={{ color: swissAccent, bg: swissSubtle }}
                            onClick={() => handleOpenView(pedido)}
                          >
                            <Icon icon="lucide:eye" width={15} height={15} />
                          </IconButton>
                          <IconButton
                            type="button"
                            aria-label="Imprimir Pedido"
                            title="Imprimir Pedido"
                            variant="ghost"
                            size="xs"
                            rounded="sm"
                            color={swissFgMuted}
                            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
                            onClick={() => handleOpenPrint(pedido)}
                          >
                            <Icon icon="lucide:printer" width={15} height={15} />
                          </IconButton>
                          {(pedido.status === StatusPedido.ATENDIDO ||
                            pedido.status === StatusPedido.PARCIALMENTE_ATENDIDO) && (
                            <Can permission="pedido_estoque:devolver">
                              <IconButton
                                type="button"
                                aria-label="Devolução entre estoques"
                                title="Devolução entre estoques"
                                variant="ghost"
                                size="xs"
                                rounded="sm"
                                color={{ base: 'amber.600', _dark: 'amber.400' }}
                                _hover={{ bg: swissSubtle }}
                                onClick={() =>
                                  setDevolucaoModal({
                                    pedidoId: pedido.id,
                                    codigoPedido: pedido.codigo_pedido,
                                    subtitulo:
                                      pedido.estoque_destino?.nome && pedido.estoque_origem?.nome
                                        ? `Retorno: ${pedido.estoque_destino.nome} → ${pedido.estoque_origem.nome}`
                                        : undefined,
                                  })
                                }
                              >
                                <Icon icon="lucide:undo-2" width={15} height={15} />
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
                                  size="xs"
                                  rounded="sm"
                                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                                  _hover={{ bg: swissSubtle }}
                                  onClick={() => handleOpenBaixa(pedido)}
                                >
                                  <Icon icon="lucide:check" width={15} height={15} />
                                </IconButton>
                              </Can>
                              {pedido.status !== StatusPedido.PARCIALMENTE_ATENDIDO && (
                                <Can permission="pedido_estoque:cancelar">
                                  <IconButton
                                    type="button"
                                    aria-label="Cancelar Pedido"
                                    title="Cancelar Pedido"
                                    variant="ghost"
                                    size="xs"
                                    rounded="sm"
                                    color={swissDanger}
                                    _hover={{ bg: swissSubtle }}
                                    onClick={() => handleCancelarPedido(pedido)}
                                  >
                                    <Icon icon="lucide:x" width={15} height={15} />
                                  </IconButton>
                                </Can>
                              )}
                            </>
                          )}
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Paginação Fixa no Rodapé */}
        {!loading && !erro && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            flexShrink={0}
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
          entreEstoques={true}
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
