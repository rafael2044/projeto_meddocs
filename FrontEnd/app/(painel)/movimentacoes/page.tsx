'use client';

import { useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import dynamic from 'next/dynamic';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { Can } from '@/components/Can';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useMovimentacoes } from './useMovimentacoes';
import { MovimentacaoEstoque } from '@/types/estoque/estoque';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { movimentacaoService } from '@/services/movimentacaoService';

const SetorFormModal = dynamic(() =>
  import('@/components/setor/SetorFormModal').then((m) => m.SetorFormModal)
);
const MovimentacaoFormModal = dynamic(() =>
  import('@/components/movimentacao_estoque/MovimentacaoFormModal').then(
    (m) => m.MovimentacaoFormModal
  )
);
const DevolucaoFormModal = dynamic(() =>
  import('@/components/movimentacao_estoque/DevolucaoFormModal').then((m) => m.DevolucaoFormModal)
);
const MovimentacaoViewModal = dynamic(() =>
  import('@/components/movimentacao_estoque/MovimentacaoViewModal').then(
    (m) => m.MovimentacaoViewModal
  )
);
const MovimentacaoEditModal = dynamic(() =>
  import('@/components/movimentacao_estoque/MovimentacaoEditModal').then(
    (m) => m.MovimentacaoEditModal
  )
);
const RelatorioEstoqueViewModal = dynamic(() =>
  import('@/components/relatorio/RelatorioEstoqueViewModal').then(
    (m) => m.RelatorioEstoqueViewModal
  )
);
const EspelhoMovimentacaoModal = dynamic(() =>
  import('@/components/movimentacao_estoque/EspelhoMovimentacaoModal').then(
    (m) => m.EspelhoMovimentacaoModal
  )
);
const ConfirmDeleteModal = dynamic(() =>
  import('@/components/ConfirmDeleteModal').then((m) => m.ConfirmDeleteModal)
);

type FiltroRapido = 'TODOS' | 'ENTRADAS' | 'SAIDAS' | 'OUTROS';

export default function MovimentacoesPage() {
  const {
    movimentacoes,
    loading,
    erro,
    isSetorModalOpen,
    setIsSetorModalOpen,
    isMovimentacaoModalOpen,
    setIsMovimentacaoModalOpen,
    isDevolucaoModalOpen,
    setIsDevolucaoModalOpen,
    isRelatorioModalOpen,
    setIsRelatorioModalOpen,
    isEspelhoOpen,
    setIsEspelhoOpen,
    dadosReimpressao,
    estoques,
    produtos,
    filtroProdutoId,
    setFiltroProdutoId,
    filtroEstoqueId,
    setFiltroEstoqueId,
    filtroTipo,
    setFiltroTipo,
    filtroDataInicio,
    setFiltroDataInicio,
    filtroDataFim,
    setFiltroDataFim,
    filtroCodigoPedido,
    setFiltroCodigoPedido,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    handleFiltrar,
    limparFiltros,
    handleReimprimirEspelho,
    carregarListasFiltro,
    carregarMovimentacoes,
    carregarMovimentacaoPorId,
  } = useMovimentacoes();

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');
  const [pedidoSelecionado, setPedidoSelecionado] = useState<MovimentacaoEstoque | null>(null);
  const [movimentacaoParaEditar, setMovimentacaoParaEditar] = useState<MovimentacaoEstoque | null>(
    null
  );
  const [movimentacaoParaExcluir, setMovimentacaoParaExcluir] =
    useState<MovimentacaoEstoque | null>(null);
  const [loadingDelete, setLoadingDelete] = useState(false);

  const tipoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas operações' },
          { value: 'ENTRADA', label: 'Entrada' },
          { value: 'SAIDA', label: 'Saída' },
          { value: 'DEVOLUCAO', label: 'Devolução' },
          { value: 'TRANSFERENCIA', label: 'Transferência' },
        ],
      }),
    []
  );

  const estoquesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos almoxarifados' },
          ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) })),
        ],
      }),
    [estoques]
  );

  const produtosCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos produtos' },
          ...produtos.map((p) => ({ value: String(p.id), label: String(p.nome) })),
        ],
      }),
    [produtos]
  );

  const resumoPagina = useMemo(() => {
    const entradas = movimentacoes.filter((m) => (m.tipo || '').toUpperCase() === 'ENTRADA').length;
    const saidas = movimentacoes.filter((m) => (m.tipo || '').toUpperCase() === 'SAIDA').length;
    const outros = movimentacoes.filter((m) => {
      const t = (m.tipo || '').toUpperCase();
      return t !== 'ENTRADA' && t !== 'SAIDA';
    }).length;
    return { entradas, saidas, outros };
  }, [movimentacoes]);

  const movimentacoesVisiveis = useMemo(() => {
    if (filtroRapido === 'ENTRADAS') {
      return movimentacoes.filter((m) => (m.tipo || '').toUpperCase() === 'ENTRADA');
    }
    if (filtroRapido === 'SAIDAS') {
      return movimentacoes.filter((m) => (m.tipo || '').toUpperCase() === 'SAIDA');
    }
    if (filtroRapido === 'OUTROS') {
      return movimentacoes.filter((m) => {
        const t = (m.tipo || '').toUpperCase();
        return t !== 'ENTRADA' && t !== 'SAIDA';
      });
    }
    return movimentacoes;
  }, [movimentacoes, filtroRapido]);

  const metricas: { id: FiltroRapido; label: string; valor: number; nota: string }[] = [
    { id: 'TODOS', label: '01 / TOTAL', valor: totalRegistros, nota: 'Lotes registrados' },
    { id: 'ENTRADAS', label: '02 / ENTRADAS', valor: resumoPagina.entradas, nota: 'Nesta página' },
    { id: 'SAIDAS', label: '03 / SAÍDAS', valor: resumoPagina.saidas, nota: 'Requisições e baixas' },
    { id: 'OUTROS', label: '04 / TRANSFER. / DEV.', valor: resumoPagina.outros, nota: 'Devoluções e ajustes' },
  ];

  const handleOpenView = async (mov: MovimentacaoEstoque) => {
    const movCompleta = await carregarMovimentacaoPorId(mov.id);
    if (movCompleta) {
      setPedidoSelecionado(movCompleta);
    }
  };

  const handleOpenEdit = async (mov: MovimentacaoEstoque) => {
    const movCompleta = await carregarMovimentacaoPorId(mov.id);
    if (movCompleta) {
      setMovimentacaoParaEditar(movCompleta);
    }
  };

  const renderBadgeTipo = (tipo: string) => {
    const tipoNorm = (tipo || '').toUpperCase();
    const config: Record<
      string,
      {
        label: string;
        bg: { base: string; _dark: string };
        color: { base: string; _dark: string };
        borderColor: { base: string; _dark: string };
      }
    > = {
      ENTRADA: {
        label: 'ENTRADA',
        bg: { base: 'emerald.50', _dark: 'emerald.950/40' },
        color: { base: 'emerald.700', _dark: 'emerald.300' },
        borderColor: { base: 'emerald.200', _dark: 'emerald.800/60' },
      },
      SAIDA: {
        label: 'SAÍDA',
        bg: { base: 'amber.50', _dark: 'amber.950/40' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        borderColor: { base: 'amber.200', _dark: 'amber.800/60' },
      },
      DEVOLUCAO: {
        label: 'DEVOLUÇÃO',
        bg: { base: 'brand.50', _dark: 'brand.950/40' },
        color: { base: 'brand.700', _dark: 'brand.300' },
        borderColor: { base: 'brand.200', _dark: 'brand.800/60' },
      },
      TRANSFERENCIA: {
        label: 'TRANSFERÊNCIA',
        bg: { base: 'purple.50', _dark: 'purple.950/40' },
        color: { base: 'purple.700', _dark: 'purple.300' },
        borderColor: { base: 'purple.200', _dark: 'purple.800/60' },
      },
      DESCARTE: {
        label: 'DESCARTE',
        bg: { base: 'red.50', _dark: 'red.950/40' },
        color: { base: 'red.700', _dark: 'red.300' },
        borderColor: { base: 'red.200', _dark: 'red.800/60' },
      },
      PERDA: {
        label: 'PERDA',
        bg: { base: 'rose.50', _dark: 'rose.950/40' },
        color: { base: 'rose.700', _dark: 'rose.300' },
        borderColor: { base: 'rose.200', _dark: 'rose.800/60' },
      },
      AJUSTE: {
        label: 'AJUSTE',
        bg: { base: 'indigo.50', _dark: 'indigo.950/40' },
        color: { base: 'indigo.700', _dark: 'indigo.300' },
        borderColor: { base: 'indigo.200', _dark: 'indigo.800/60' },
      },
    };
    const item = config[tipoNorm] || {
      label: tipo,
      bg: { base: 'slate.100', _dark: 'slate.800' },
      color: { base: 'slate.700', _dark: 'slate.300' },
      borderColor: { base: 'slate.200', _dark: 'slate.700' },
    };

    return (
      <Badge
        px={2}
        py={0.5}
        fontSize="10px"
        fontFamily="mono"
        fontWeight="700"
        letterSpacing="0.06em"
        rounded="sm"
        borderWidth="1px"
        bg={item.bg}
        color={item.color}
        borderColor={item.borderColor}
      >
        {item.label}
      </Badge>
    );
  };

  const parseNumber = (val: any) => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return val;
    return Number(String(val).replace(',', '.'));
  };

  const formatarMoeda = (valor: number | string) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
      parseNumber(valor)
    );
  };

  const handleExcluir = async () => {
    if (!movimentacaoParaExcluir) return;

    try {
      setLoadingDelete(true);
      await movimentacaoService.delete(movimentacaoParaExcluir.id);
      toast.success('Movimentação excluída e saldos estornados!');
      setMovimentacaoParaExcluir(null);
      carregarMovimentacoes(paginaAtual);
    } catch (error) {
      toast.error('Erro ao excluir movimentação.');
    } finally {
      setLoadingDelete(false);
    }
  };

  const temFiltrosAtivos = Boolean(
    filtroCodigoPedido ||
      filtroTipo ||
      filtroEstoqueId ||
      filtroProdutoId ||
      filtroDataInicio ||
      filtroDataFim
  );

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
  const swissInkInverse = '#FFFFFF';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="movimentacao_estoque:pagina">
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
              CONTROLE LOGÍSTICO • MEDDOCS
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
              Movimentação de Estoque
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="setor:pagina">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsSetorModalOpen(true)}
              >
                <Icon icon="lucide:building-2" width={14} height={14} />
                Setores
              </Button>
            </Can>

            <Can permission="movimentacao_estoque:devolver">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsDevolucaoModalOpen(true)}
              >
                <Icon icon="lucide:rotate-ccw" width={14} height={14} />
                Devolução
              </Button>
            </Can>

            <Can permission="movimentacao_estoque:criar">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissInk}
                color={swissInkInverse}
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => setIsMovimentacaoModalOpen(true)}
              >
                <Icon icon="lucide:arrow-right-left" width={14} height={14} />
                Novo Lote
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {metricas.map((m, idx) => {
            const active = filtroRapido === m.id;
            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => setFiltroRapido(m.id)}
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
                {active && (
                  <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />
                )}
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
          {/* Toggle Mobile de Filtros */}
          <Flex display={{ base: 'flex', lg: 'none' }} justify="space-between" align="center" gap={2} mb={showMobileFilters ? 3 : 0}>
            <chakra.button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              flex={1}
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              px={3}
              h="34px"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              color={swissFgPrimary}
              cursor="pointer"
            >
              <HStack gap={2} color={swissAccent}>
                <Icon icon="lucide:sliders-horizontal" width={14} height={14} />
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
                {temFiltrosAtivos && <Box as="span" w="2" h="2" rounded="full" bg={swissAccent} />}
              </HStack>
              <Box
                display="inline-flex"
                transition="transform 0.2s"
                transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
              >
                <Icon icon="lucide:chevron-down" width={14} height={14} />
              </Box>
            </chakra.button>

            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              size="xs"
              h="34px"
              w="34px"
              rounded="sm"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              color={swissFgSecondary}
              disabled={loading}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={() => carregarMovimentacoes(paginaAtual)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </Flex>

          {/* Formulário de Filtros */}
          <chakra.form
            onSubmit={(e) => {
              handleFiltrar(e);
              setShowMobileFilters(false);
            }}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            gridTemplateColumns={{
              base: '1fr',
              md: 'repeat(2, 1fr)',
              lg: 'repeat(4, 1fr)',
              xl: 'minmax(120px, 0.9fr) repeat(3, minmax(130px, 1fr)) repeat(2, minmax(130px, 0.95fr)) auto',
            }}
            gap={2}
            alignItems="end"
          >
            {/* Cód. Pedido */}
            <Box position="relative">
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                pointerEvents="none"
                color={swissFgMuted}
                display="inline-flex"
                zIndex={1}
              >
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                type="text"
                value={filtroCodigoPedido}
                onChange={(e) => setFiltroCodigoPedido(e.target.value)}
                placeholder="Cód. REQ..."
                h="36px"
                pl={9}
                pr={3}
                fontSize="xs"
                rounded="sm"
                borderColor={swissBorder}
                bg={swissSurface}
                color={swissFgPrimary}
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
            </Box>

            {/* Operação */}
            <Select.Root
              collection={tipoCollection}
              value={[String(filtroTipo ?? '')]}
              onValueChange={(details) => setFiltroTipo((details.value[0] ?? '') as any)}
              size="sm"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="36px"
                  fontSize="xs"
                  fontWeight="500"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Operação" truncate />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content
                    bg={swissSurface}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    rounded="sm"
                    shadow="md"
                    p={1}
                    minW="var(--reference-width)"
                    maxW="min(440px, calc(100vw - 24px))"
                    maxH="260px"
                    overflowY="auto"
                    className="custom-scrollbar"
                  >
                    {tipoCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="sm"
                        px={2.5}
                        py={1.5}
                        fontSize="xs"
                        cursor="pointer"
                        _highlighted={{ bg: swissActiveBg, color: swissAccent }}
                      >
                        <Select.ItemText>{item.label}</Select.ItemText>
                        <Select.ItemIndicator color={swissAccent} />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>

            {/* Almoxarifado */}
            <Select.Root
              collection={estoquesCollection}
              value={[String(filtroEstoqueId ?? '')]}
              onValueChange={(details) => setFiltroEstoqueId(details.value[0] ?? '')}
              size="sm"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="36px"
                  fontSize="xs"
                  fontWeight="500"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Almoxarifado" truncate />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content
                    bg={swissSurface}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    rounded="sm"
                    shadow="md"
                    p={1}
                    minW="var(--reference-width)"
                    maxW="min(440px, calc(100vw - 24px))"
                    maxH="260px"
                    overflowY="auto"
                    className="custom-scrollbar"
                  >
                    {estoquesCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="sm"
                        px={2.5}
                        py={1.5}
                        fontSize="xs"
                        cursor="pointer"
                        _highlighted={{ bg: swissActiveBg, color: swissAccent }}
                      >
                        <Select.ItemText>{item.label}</Select.ItemText>
                        <Select.ItemIndicator color={swissAccent} />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>

            {/* Produto */}
            <Select.Root
              collection={produtosCollection}
              value={[String(filtroProdutoId ?? '')]}
              onValueChange={(details) => setFiltroProdutoId(details.value[0] ?? '')}
              size="sm"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="36px"
                  fontSize="xs"
                  fontWeight="500"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Produto" truncate />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content
                    bg={swissSurface}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    rounded="sm"
                    shadow="md"
                    p={1}
                    minW="var(--reference-width)"
                    maxW="min(440px, calc(100vw - 24px))"
                    maxH="260px"
                    overflowY="auto"
                    className="custom-scrollbar"
                  >
                    {produtosCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="sm"
                        px={2.5}
                        py={1.5}
                        fontSize="xs"
                        cursor="pointer"
                        _highlighted={{ bg: swissActiveBg, color: swissAccent }}
                      >
                        <Select.ItemText>{item.label}</Select.ItemText>
                        <Select.ItemIndicator color={swissAccent} />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>

            {/* Data Início */}
            <Input
              type="date"
              aria-label="Data início"
              title="Data início"
              value={filtroDataInicio}
              onChange={(e) => setFiltroDataInicio(e.target.value)}
              h="36px"
              px={2.5}
              fontSize="xs"
              fontFamily="mono"
              rounded="sm"
              borderColor={swissBorder}
              bg={swissSurface}
              color={swissFgPrimary}
              _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
            />

            {/* Data Fim */}
            <Input
              type="date"
              aria-label="Data fim"
              title="Data fim"
              value={filtroDataFim}
              onChange={(e) => setFiltroDataFim(e.target.value)}
              h="36px"
              px={2.5}
              fontSize="xs"
              fontFamily="mono"
              rounded="sm"
              borderColor={swissBorder}
              bg={swissSurface}
              color={swissFgPrimary}
              _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
            />

            {/* Botões de ação da barra */}
            <HStack gap={2} justify="flex-end">
              <Button
                type="submit"
                size="xs"
                h="36px"
                px={3.5}
                rounded="sm"
                bg={swissInk}
                color={swissInkInverse}
                fontWeight="600"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
              >
                Filtrar
              </Button>

              {temFiltrosAtivos && (
                <IconButton
                  type="button"
                  onClick={() => {
                    limparFiltros();
                    setFiltroRapido('TODOS');
                    setShowMobileFilters(false);
                  }}
                  aria-label="Limpar filtros"
                  title="Limpar filtros"
                  size="xs"
                  h="36px"
                  w="34px"
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgSecondary}
                  cursor="pointer"
                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                >
                  <Icon icon="lucide:rotate-ccw" width={14} height={14} />
                </IconButton>
              )}

              <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} whiteSpace="nowrap" display={{ base: 'none', xl: 'block' }}>
                {movimentacoesVisiveis.length} exibidos
              </Text>

              <IconButton
                display={{ base: 'none', lg: 'inline-flex' }}
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                size="xs"
                h="36px"
                w="34px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                disabled={loading}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={() => carregarMovimentacoes(paginaAtual)}
              >
                <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
              </IconButton>
            </HStack>
          </chakra.form>
        </Box>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={10} cols={7} />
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
                color={swissInkInverse}
                onClick={() => carregarMovimentacoes(paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : movimentacoesVisiveis.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma movimentação encontrada"
                description="Não há registros de lotes para os filtros aplicados."
                icon={<Icon icon="lucide:arrow-right-left" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="CÓD. MOVIMENTAÇÃO"
                    field="codigo_pedido"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="TIPO"
                    field="tipo"
                    ordering={ordering}
                    onSort={toggleSort}
                    align="center"
                  />
                  <SortableColumnHeader
                    label="DATA/HORA"
                    field="data_movimentacao"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    ORIGEM/DESTINO
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="center">
                    ITENS
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    VALOR TOTAL
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {movimentacoesVisiveis.map((mov) => {
                  const totalMov = mov.itens.reduce((acc, i) => {
                    const val =
                      i.valor_total !== undefined
                        ? parseNumber(i.valor_total)
                        : parseNumber(i.quantidade) * parseNumber(i.valor_unitario);
                    return acc + val;
                  }, 0);

                  return (
                    <Table.Row
                      key={mov.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        {mov.codigo_pedido}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="center">
                        <Flex direction="column" align="center" gap={0.5}>
                          {renderBadgeTipo(mov.tipo)}
                          {mov.tipo === 'ENTRADA' && mov.tipo_entrada && (
                            <Text fontSize="10px" fontFamily="mono" color={swissFgMuted}>
                              {mov.tipo_entrada === 'DOACAO'
                                ? 'Doação'
                                : mov.tipo_entrada === 'EMPRESTIMO'
                                  ? 'Empréstimo'
                                  : 'Compra'}
                            </Text>
                          )}
                        </Flex>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        <Box as="span" color={swissFgPrimary} fontWeight="600">
                          {new Date(mov.data_movimentacao).toLocaleDateString('pt-BR')}
                        </Box>
                        <Box as="span" color={swissFgMuted} ml={2}>
                          {new Date(mov.data_movimentacao).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Box>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontWeight="600" fontSize="xs" color={swissFgPrimary} truncate maxW="240px">
                          {mov.tipo === 'ENTRADA' &&
                            (mov.fornecedor?.razao_social || 'Entrada (Ajuste/Avulsa)')}
                          {mov.tipo === 'SAIDA' &&
                            (mov.internacao?.paciente?.nome ||
                              mov.setor?.nome ||
                              'Saída (Ajuste/Avulsa)')}
                          {mov.tipo === 'DEVOLUCAO' &&
                            (mov.setor?.nome ? `De: ${mov.setor.nome}` : 'Devolução (Avulsa)')}
                          {mov.tipo === 'TRANSFERENCIA' && 'Transferência Interna'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="center" fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        {mov.itens.length} Un.
                      </Table.Cell>

                      <Table.Cell
                        px={4}
                        py={3.5}
                        textAlign="right"
                        fontFamily="mono"
                        fontWeight="700"
                        fontSize="xs"
                        fontVariantNumeric="tabular-nums"
                        color={swissFgPrimary}
                      >
                        {formatarMoeda(totalMov)}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={1}>
                          <IconButton
                            type="button"
                            onClick={() => handleOpenView(mov)}
                            aria-label="Ver Detalhes"
                            title="Ver Detalhes"
                            variant="ghost"
                            size="2xs"
                            rounded="sm"
                            color={swissFgMuted}
                            cursor="pointer"
                            _hover={{ color: swissAccent, bg: swissSubtle }}
                          >
                            <Icon icon="lucide:eye" width={14} height={14} />
                          </IconButton>
                          <Can permission="movimentacao_estoque:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => handleOpenEdit(mov)}
                              aria-label="Editar Movimentação"
                              title="Editar Movimentação"
                              variant="ghost"
                              size="2xs"
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{ color: swissFgPrimary, bg: swissSubtle }}
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                          </Can>
                          <Can permission="movimentacao_estoque:excluir">
                            <IconButton
                              type="button"
                              onClick={() => setMovimentacaoParaExcluir(mov)}
                              aria-label="Excluir Movimentação"
                              title="Excluir Movimentação"
                              variant="ghost"
                              size="2xs"
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{ color: swissDanger, bg: swissSubtle }}
                            >
                              <Icon icon="lucide:trash-2" width={14} height={14} />
                            </IconButton>
                          </Can>
                          <IconButton
                            type="button"
                            onClick={() => handleReimprimirEspelho(mov)}
                            aria-label="Imprimir Espelho"
                            title="Imprimir Espelho"
                            variant="ghost"
                            size="2xs"
                            rounded="sm"
                            color={swissFgMuted}
                            cursor="pointer"
                            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
                          >
                            <Icon icon="lucide:printer" width={14} height={14} />
                          </IconButton>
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
      {isSetorModalOpen && (
        <SetorFormModal
          isOpen
          onClose={() => setIsSetorModalOpen(false)}
          onSuccess={() => carregarListasFiltro()}
        />
      )}

      {isMovimentacaoModalOpen && (
        <MovimentacaoFormModal
          isOpen={isMovimentacaoModalOpen}
          onClose={() => setIsMovimentacaoModalOpen(false)}
          onSuccess={() => carregarMovimentacoes(paginaAtual)}
        />
      )}

      {isDevolucaoModalOpen && (
        <DevolucaoFormModal
          isOpen={isDevolucaoModalOpen}
          onClose={() => setIsDevolucaoModalOpen(false)}
          onSuccess={() => carregarMovimentacoes(paginaAtual)}
        />
      )}

      {movimentacaoParaEditar && (
        <MovimentacaoEditModal
          isOpen={!!movimentacaoParaEditar}
          onClose={() => setMovimentacaoParaEditar(null)}
          onSuccess={() => carregarMovimentacoes(paginaAtual)}
          movimentacao={movimentacaoParaEditar}
        />
      )}

      {pedidoSelecionado && (
        <MovimentacaoViewModal
          isOpen
          onClose={() => setPedidoSelecionado(null)}
          movimentacao={pedidoSelecionado}
        />
      )}

      {movimentacaoParaExcluir && (
        <ConfirmDeleteModal
          isOpen
          onClose={() => setMovimentacaoParaExcluir(null)}
          onConfirm={handleExcluir}
          title="Excluir Movimentação"
          itemName={movimentacaoParaExcluir?.codigo_pedido || ''}
          isLoading={loadingDelete}
        />
      )}

      {isEspelhoOpen && (
        <EspelhoMovimentacaoModal
          isOpen={isEspelhoOpen}
          onClose={() => setIsEspelhoOpen(false)}
          dados={dadosReimpressao}
        />
      )}

      {isRelatorioModalOpen && (
        <RelatorioEstoqueViewModal
          isOpen
          onClose={() => setIsRelatorioModalOpen(false)}
          movimentacoes={movimentacoes}
          filtros={{ dataInicio: filtroDataInicio, dataFim: filtroDataFim, tipo: filtroTipo }}
        />
      )}
    </ProtectedRoute>
  );
}
