'use client';

import { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import dynamic from 'next/dynamic';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useProduto } from './useProduto';

const InfoModal = dynamic(() => import('@/components/InfoModal').then((m) => m.InfoModal));
const ProdutoFormModal = dynamic(() =>
  import('@/components/produto/ProdutoFormModal').then((m) => m.ProdutoFormModal)
);
const GrupoFarmacologicoFormModal = dynamic(() =>
  import('@/components/grupo-farmacologico/GrupoFarmacologicoFormModal').then(
    (m) => m.GrupoFarmacologicoFormModal
  )
);
const AlmoxarifadoFormModal = dynamic(() =>
  import('@/components/almoxarifado/AlmoxarifadoFormModal').then((m) => m.AlmoxarifadoFormModal)
);

type FiltroRapido = 'TODOS' | 'ATIVOS' | 'SEM_ESTOQUE' | 'CONTROLADOS';

export default function ProdutosPage() {
  const {
    produtos,
    estoques,
    categorias,
    buscaInput,
    setBuscaInput,
    filtroCategoria,
    setFiltroCategoria,
    filtroSubcategoria,
    setFiltroSubcategoria,
    filtroEstoque,
    setFiltroEstoque,
    filtroAtivo,
    setFiltroAtivo,
    loadingList,
    erro,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    isModalOpen,
    setIsModalOpen,
    isEstoqueModalOpen,
    setIsEstoqueModalOpen,
    isGrupoFarmacologicoModalOpen,
    setIsGrupoFarmacologicoModalOpen,
    produtoEditando,
    setProdutoEditando,
    produtoParaAlternarStatus,
    setProdutoParaAlternarStatus,
    isAlterandoStatus,
    confirmarAlteracaoStatus,
    handleBuscaSubmit,
    reloadProdutos,
    carregarEstoques,
    carregarProdutoPorId,
  } = useProduto();

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');

  const categoriasRaiz = useMemo(() => categorias.filter((c) => !c.categoria_pai_id), [categorias]);
  const subcategoriasFiltro = useMemo(
    () => (filtroCategoria ? categorias.filter((c) => c.categoria_pai_id === Number(filtroCategoria)) : []),
    [categorias, filtroCategoria]
  );

  const estoquesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os Locais' },
          ...estoques.map((est) => ({ value: String(est.id), label: String(est.nome) })),
        ],
      }),
    [estoques]
  );

  const categoriasCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas as Categorias' },
          ...categoriasRaiz.map((cat) => ({ value: String(cat.id), label: String(cat.nome) })),
        ],
      }),
    [categoriasRaiz]
  );

  const subcategoriasCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas as Subcategorias' },
          ...subcategoriasFiltro.map((cat) => ({ value: String(cat.id), label: String(cat.nome) })),
        ],
      }),
    [subcategoriasFiltro]
  );

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os Status' },
          { value: 'true', label: 'Somente Ativos' },
          { value: 'false', label: 'Somente Inativos' },
        ],
      }),
    []
  );

  const formatarCategoria = (prod: (typeof produtos)[number]) => {
    if (!prod.categoria) return '—';
    const pai = prod.categoria.categoria_pai_id
      ? categorias.find((c) => c.id === prod.categoria!.categoria_pai_id)
      : undefined;
    return pai ? `${pai.nome} / ${prod.categoria.nome}` : prod.categoria.nome;
  };

  const resumoPagina = useMemo(() => {
    const ativos = produtos.filter((p) => p.ativo).length;
    const semEstoque = produtos.filter((p) => Number(p.estoque_atual) <= 0).length;
    const controlados = produtos.filter((p) => p.is_antimicrobiano || p.is_psicotropico).length;
    return { ativos, semEstoque, controlados };
  }, [produtos]);

  const produtosVisiveis = useMemo(() => {
    if (filtroRapido === 'ATIVOS') return produtos.filter((p) => p.ativo);
    if (filtroRapido === 'SEM_ESTOQUE') return produtos.filter((p) => Number(p.estoque_atual) <= 0);
    if (filtroRapido === 'CONTROLADOS') return produtos.filter((p) => p.is_antimicrobiano || p.is_psicotropico);
    return produtos;
  }, [produtos, filtroRapido]);

  const metricas: { id: FiltroRapido; label: string; valor: number; nota: string }[] = [
    { id: 'TODOS', label: '01 / TOTAL', valor: totalRegistros, nota: 'Catálogo geral' },
    { id: 'ATIVOS', label: '02 / ATIVOS', valor: resumoPagina.ativos, nota: 'Nesta página' },
    { id: 'SEM_ESTOQUE', label: '03 / SEM ESTOQUE', valor: resumoPagina.semEstoque, nota: 'Saldo zerado' },
    { id: 'CONTROLADOS', label: '04 / CONTROLADOS', valor: resumoPagina.controlados, nota: 'ATM / Psicotrópicos' },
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
  const swissInkInverse = '#FFFFFF';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="produto:pagina">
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
              CATÁLOGO DE ESTOQUE • MEDDOCS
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
              Catálogo de Produtos
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="estoque:pagina">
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
                onClick={() => setIsEstoqueModalOpen(true)}
              >
                <Icon icon="lucide:warehouse" width={14} height={14} />
                Almoxarifados
              </Button>
            </Can>

            <Can permission="grupo_farmacologico:pagina">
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
                onClick={() => setIsGrupoFarmacologicoModalOpen(true)}
              >
                <Icon icon="lucide:library" width={14} height={14} />
                Grupos Farmacológicos
              </Button>
            </Can>

            <Can permissions={['produto:atualizar', 'produto:criar']}>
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
                onClick={() => {
                  setProdutoEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Novo Produto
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

        {/* Barra de Busca e Filtros Minimalista */}
        <Box
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          flexShrink={0}
        >
          {/* Toggle de Filtros Mobile */}
          <Flex display={{ base: 'flex', md: 'none' }} justify="space-between" align="center" gap={2} mb={showMobileFilters ? 3 : 0}>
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
                <Icon icon="lucide:filter" width={14} height={14} />
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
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
              disabled={loadingList}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={reloadProdutos}
            >
              <Box display="inline-flex" animation={loadingList ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </Flex>

          <Flex
            display={{ base: showMobileFilters ? 'flex' : 'none', md: 'flex' }}
            direction={{ base: 'column', xl: 'row' }}
            align={{ base: 'stretch', xl: 'center' }}
            justify="space-between"
            gap={3}
          >
            <Grid
              flex={1}
              templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'minmax(200px, 1.4fr) repeat(4, minmax(130px, 1fr))' }}
              gap={2}
              alignItems="center"
            >
              {/* Buscar */}
              <chakra.form
                onSubmit={(e) => {
                  handleBuscaSubmit(e);
                  setShowMobileFilters(false);
                }}
                position="relative"
              >
                <Box
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  pointerEvents="none"
                  display="inline-flex"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={14} height={14} />
                </Box>
                <Input
                  type="text"
                  placeholder="Filtrar por nome do produto..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  h="36px"
                  pl={9}
                  pr={3}
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  fontSize="xs"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </chakra.form>

              {/* Almoxarifado */}
              <Select.Root
                collection={estoquesCollection}
                value={[String(filtroEstoque ?? '')]}
                onValueChange={(details) => {
                  setFiltroEstoque(details.value[0] ?? '');
                  setPaginaAtual(1);
                }}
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
                    <Select.ValueText placeholder="Todos os Locais" truncate />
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

              {/* Categoria */}
              <Select.Root
                collection={categoriasCollection}
                value={[String(filtroCategoria ?? '')]}
                onValueChange={(details) => {
                  setFiltroCategoria(details.value[0] ?? '');
                  setFiltroSubcategoria('');
                  setPaginaAtual(1);
                }}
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
                    <Select.ValueText placeholder="Todas as Categorias" truncate />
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
                      {categoriasCollection.items.map((item) => (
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

              {/* Subcategoria */}
              <Select.Root
                collection={subcategoriasCollection}
                value={[String(filtroSubcategoria ?? '')]}
                onValueChange={(details) => {
                  setFiltroSubcategoria(details.value[0] ?? '');
                  setPaginaAtual(1);
                }}
                disabled={!filtroCategoria || subcategoriasFiltro.length === 0}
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
                    <Select.ValueText placeholder="Todas as Subcategorias" truncate />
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
                      {subcategoriasCollection.items.map((item) => (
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

              {/* Status */}
              <Select.Root
                collection={statusCollection}
                value={[String(filtroAtivo ?? '')]}
                onValueChange={(details) => {
                  setFiltroAtivo(details.value[0] ?? '');
                  setPaginaAtual(1);
                }}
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
                    <Select.ValueText placeholder="Todos os Status" truncate />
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
                      {statusCollection.items.map((item) => (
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
            </Grid>

            <HStack gap={2.5} justify="flex-end" flexShrink={0}>
              <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                {produtosVisiveis.length} exibidos
              </Text>
              <IconButton
                display={{ base: 'none', md: 'inline-flex' }}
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
                disabled={loadingList}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={reloadProdutos}
              >
                <Box display="inline-flex" animation={loadingList ? 'spin 1s linear infinite' : undefined}>
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
              </IconButton>
            </HStack>
          </Flex>
        </Box>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loadingList ? (
            <Box p={6}>
              <TableSkeleton rows={10} cols={6} />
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
                onClick={reloadProdutos}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : produtosVisiveis.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum produto encontrado"
                description="Tente ajustar seus filtros ou termos de busca."
                icon={<Icon icon="lucide:package-open" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="PRODUTO"
                    field="nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="CATEGORIA"
                    field="categoria__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="ALMOXARIFADO"
                    field="estoque_padrao__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="UNID."
                    field="unidade__sigla"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    SALDO GLOBAL
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {produtosVisiveis.map((prod) => (
                  <Table.Row
                    key={prod.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!prod.ativo ? 0.6 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={prod.ativo ? '#10B981' : swissDanger}
                          flexShrink={0}
                        />
                        <Flex align="center" gap={2} wrap="wrap">
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {prod.nome}
                          </Text>
                          <HStack gap={1}>
                            {prod.status_cadastro === 'PENDENTE' && (
                              <Badge
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
                                color={{ base: 'amber.700', _dark: 'amber.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
                                title="Pendente de cadastro"
                              >
                                PENDENTE
                              </Badge>
                            )}
                            {prod.gerenciado_por && (
                              <Badge
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                bg={swissSubtle}
                                color={swissAccent}
                                borderWidth="1px"
                                borderColor={swissBorder}
                                title={`Gerenciado pela ${prod.gerenciado_por === 'FARMACIA' ? 'farmácia' : 'nutrição'}`}
                              >
                                {prod.gerenciado_por === 'FARMACIA' ? 'FARMÁCIA' : 'NUTRIÇÃO'}
                              </Badge>
                            )}
                            {prod.is_antimicrobiano && (
                              <Badge
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                bg={{ base: 'purple.50', _dark: 'purple.950/40' }}
                                color={{ base: 'purple.700', _dark: 'purple.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'purple.200', _dark: 'purple.800/60' }}
                                title="Antimicrobiano"
                              >
                                ATM
                              </Badge>
                            )}
                            {prod.is_psicotropico && (
                              <Badge
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                bg={{ base: 'orange.50', _dark: 'orange.950/40' }}
                                color={{ base: 'orange.700', _dark: 'orange.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'orange.200', _dark: 'orange.800/60' }}
                                title="Psicotrópico"
                              >
                                PSI
                              </Badge>
                            )}
                          </HStack>
                        </Flex>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                      {formatarCategoria(prod)}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                      {prod.estoque_padrao?.nome || '—'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                      {prod.unidade?.sigla || prod.unidade_nome || '—'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontFamily="mono"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                        color={
                          Number(prod.estoque_atual) <= 0
                            ? swissDanger
                            : { base: 'emerald.700', _dark: 'emerald.400' }
                        }
                      >
                        {Number(prod.estoque_atual).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <Can permission="produto:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissFgPrimary}
                            textDecoration="underline"
                            textUnderlineOffset="3px"
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            onClick={async () => {
                              const produtoCompleto = await carregarProdutoPorId(prod.id);
                              if (produtoCompleto) {
                                setProdutoEditando(produtoCompleto);
                                setIsModalOpen(true);
                              }
                            }}
                          >
                            Editar
                          </chakra.button>
                        </Can>
                        <Can permission="produto:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={prod.ativo ? swissFgMuted : { base: 'emerald.700', _dark: 'emerald.400' }}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ color: prod.ativo ? swissDanger : { base: 'emerald.800', _dark: 'emerald.300' } }}
                            onClick={() => setProdutoParaAlternarStatus(prod)}
                          >
                            {prod.ativo ? 'Desativar' : 'Ativar'}
                          </chakra.button>
                        </Can>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Paginação Fixa no Rodapé */}
        {!loadingList && !erro && (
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
      {isModalOpen && (
        <ProdutoFormModal
          isOpen
          onClose={() => {
            setIsModalOpen(false);
            setProdutoEditando(null);
          }}
          onSuccess={reloadProdutos}
          produtoParaEditar={produtoEditando}
        />
      )}

      {isEstoqueModalOpen && (
        <AlmoxarifadoFormModal
          isOpen
          onClose={() => setIsEstoqueModalOpen(false)}
          onSuccess={() => carregarEstoques()}
        />
      )}

      {isGrupoFarmacologicoModalOpen && (
        <GrupoFarmacologicoFormModal
          isOpen
          onClose={() => setIsGrupoFarmacologicoModalOpen(false)}
          onSuccess={() => {}}
        />
      )}

      {produtoParaAlternarStatus && (
        <InfoModal
          isOpen
          onClose={() => setProdutoParaAlternarStatus(null)}
          title={produtoParaAlternarStatus?.ativo ? 'Desativar Produto?' : 'Reativar Produto?'}
          icon={
            produtoParaAlternarStatus?.ativo ? (
              <Box color="red.500">
                <Icon icon="lucide:alert-circle" width={48} height={48} />
              </Box>
            ) : (
              <Box color="green.500">
                <Icon icon="lucide:refresh-cw" width={48} height={48} />
              </Box>
            )
          }
          confirmText={produtoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
          cancelText="Voltar"
          confirmButtonColor={produtoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
          onConfirm={confirmarAlteracaoStatus}
          isLoading={isAlterandoStatus}
        >
          <Stack gap={4} textAlign={{ base: 'center', sm: 'left' }}>
            <Text color="fg.secondary">
              Tem certeza que deseja {produtoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o produto{' '}
              <Text as="strong" color="fg.primary" textTransform="uppercase">
                {produtoParaAlternarStatus?.nome}
              </Text>
              ?
            </Text>
            {produtoParaAlternarStatus?.ativo && (
              <Box
                fontSize="sm"
                fontWeight="medium"
                color={{ base: 'orange.600', _dark: 'orange.400' }}
                bg={{ base: 'orange.50', _dark: 'rgba(120, 53, 15, 0.2)' }}
                p={3}
                rounded="lg"
                borderWidth="1px"
                borderColor={{ base: 'orange.200', _dark: 'rgba(146, 64, 14, 0.5)' }}
              >
                Produtos inativos não podem ser selecionados para novas movimentações de estoque.
              </Box>
            )}
          </Stack>
        </InfoModal>
      )}
    </ProtectedRoute>
  );
}
