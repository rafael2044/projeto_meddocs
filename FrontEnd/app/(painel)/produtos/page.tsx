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
  Stack,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import dynamic from 'next/dynamic';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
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

  // Categorias raiz e subcategorias da raiz selecionada no filtro
  const categoriasRaiz = useMemo(() => categorias.filter((c) => !c.categoria_pai_id), [categorias]);
  const subcategoriasFiltro = useMemo(
    () => (filtroCategoria ? categorias.filter((c) => c.categoria_pai_id === Number(filtroCategoria)) : []),
    [categorias, filtroCategoria]
  );

  // Exibe "pai / filho" quando a categoria do produto tem pai
  const formatarCategoria = (prod: (typeof produtos)[number]) => {
    if (!prod.categoria) return '—';
    const pai = prod.categoria.categoria_pai_id
      ? categorias.find((c) => c.id === prod.categoria!.categoria_pai_id)
      : undefined;
    return pai ? `${pai.nome} / ${prod.categoria.nome}` : prod.categoria.nome;
  };

  return (
    <ProtectedRoute permission="produto:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* --- CARD DE CABEÇALHO E FILTROS --- */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* Título & Contador */}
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
                <Icon icon="lucide:package" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Catálogo de Produtos
                  </Heading>
                  {!loadingList && (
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
                      borderWidth="1px"
                      borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                      textTransform="none"
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg="blue.500" />
                      {totalRegistros} {totalRegistros === 1 ? 'produto' : 'produtos'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerenciamento completo de itens, insumos, medicamentos e saldo global
                </Text>
              </Box>
            </Flex>

            {/* Botões de Ação */}
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              wrap="wrap"
              align={{ base: 'stretch', sm: 'center' }}
              gap={2.5}
              w={{ base: 'full', lg: 'auto' }}
            >
              <Button
                type="button"
                variant="outline"
                onClick={reloadProdutos}
                disabled={loadingList}
                title="Atualizar lista"
                px={3}
                py={2.5}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                bg="bg.subtle"
                _hover={{ bg: 'bg.muted' }}
                borderColor="border.subtle"
              >
                <HStack gap={1.5}>
                  <Box
                    display="inline-flex"
                    animation={loadingList ? 'spin 1s linear infinite' : undefined}
                  >
                    <Icon icon="lucide:refresh-cw" width={14} height={14} />
                  </Box>
                  <Text display={{ base: 'inline', sm: 'none', xl: 'inline' }}>Atualizar</Text>
                </HStack>
              </Button>

              <Can permission="estoque:pagina">
                <Button
                  type="button"
                  onClick={() => setIsEstoqueModalOpen(true)}
                  px={3.5}
                  py={2.5}
                  h="auto"
                  bg={{ base: 'rgba(219, 234, 254, 0.7)', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  _hover={{ bg: { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.5)' } }}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="xs"
                  w={{ base: 'full', sm: 'auto' }}
                >
                  <HStack gap={2}>
                    <Icon icon="lucide:warehouse" width={16} height={16} />
                    <Text>Almoxarifados</Text>
                  </HStack>
                </Button>
              </Can>

              <Can permission="grupo_farmacologico:pagina">
                <Button
                  type="button"
                  onClick={() => setIsGrupoFarmacologicoModalOpen(true)}
                  px={3.5}
                  py={2.5}
                  h="auto"
                  bg={{ base: 'rgba(219, 234, 254, 0.7)', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  _hover={{ bg: { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.5)' } }}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="xs"
                  w={{ base: 'full', sm: 'auto' }}
                >
                  <HStack gap={2}>
                    <Icon icon="lucide:library" width={16} height={16} />
                    <Text>Grupos Farmacológicos</Text>
                  </HStack>
                </Button>
              </Can>

              <Can permissions={['produto:atualizar', 'produto:criar']}>
                <Button
                  type="button"
                  onClick={() => {
                    setProdutoEditando(null);
                    setIsModalOpen(true);
                  }}
                  px={4}
                  py={2.5}
                  h="auto"
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="sm"
                  shadow="md"
                  w={{ base: 'full', sm: 'auto' }}
                  flexShrink={0}
                >
                  <HStack gap={2}>
                    <Icon icon="lucide:plus" width={16} height={16} />
                    <Text>Novo Produto</Text>
                  </HStack>
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* Toggle de Filtros Mobile */}
          <Box display={{ base: 'block', md: 'none' }} mt={4} pt={3} borderTopWidth="1px" borderColor="border.subtle">
            <chakra.button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              px={3.5}
              py={2}
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.primary"
              cursor="pointer"
            >
              <HStack gap={2} color={{ base: 'blue.600', _dark: 'blue.400' }}>
                <Icon icon="lucide:filter" width={16} height={16} />
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
              </HStack>
              <Box
                display="inline-flex"
                transition="transform 0.2s"
                transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
              >
                <Icon icon="lucide:chevron-down" width={16} height={16} />
              </Box>
            </chakra.button>
          </Box>

          {/* Barra de Filtros */}
          <Grid
            display={{ base: showMobileFilters ? 'grid' : 'none', md: 'grid' }}
            mt={{ base: 3, md: 4 }}
            pt={{ base: 0, md: 4 }}
            borderTopWidth={{ base: '0', md: '1px' }}
            borderColor="border.subtle"
            templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(5, 1fr)' }}
            gap={3}
            alignItems="end"
          >
            {/* Buscar */}
            <Box>
              <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Buscar Produto
              </Text>
              <chakra.form
                onSubmit={(e) => {
                  handleBuscaSubmit(e);
                  setShowMobileFilters(false);
                }}
                position="relative"
              >
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Nome do produto..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  pl={10}
                  pr={3.5}
                  py={2}
                  h="auto"
                  fontSize="xs"
                  fontWeight="medium"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
                />
              </chakra.form>
            </Box>

            {/* Almoxarifado */}
            <Box>
              <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Almoxarifado
              </Text>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: '', label: "Todos os Locais" }, ...estoques.map((est) => ({ value: String(est.id), label: String(est.nome) }))] });
                return (
                  <Select.Root collection={_col1} value={[String((filtroEstoque) ?? '')]} onValueChange={(details) => {
                    setFiltroEstoque((details.value[0] ?? ''));
                    setPaginaAtual(1);
                  }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger fontSize="xs" fontWeight="medium" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                        <Select.ValueText placeholder="Todos os Locais" truncate />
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

            {/* Categoria */}
            <Box>
              <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Categoria
              </Text>
              {(() => {
                const _col2 = createListCollection({ items: [{ value: '', label: "Todas as Categorias" }, ...categoriasRaiz.map((cat) => ({ value: String(cat.id), label: String(cat.nome) }))] });
                return (
                  <Select.Root collection={_col2} value={[String((filtroCategoria) ?? '')]} onValueChange={(details) => {
                    setFiltroCategoria((details.value[0] ?? ''));
                    setFiltroSubcategoria('');
                    setPaginaAtual(1);
                  }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger fontSize="xs" fontWeight="medium" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                        <Select.ValueText placeholder="Todas as Categorias" truncate />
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

            {/* Subcategoria */}
            <Box>
              <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Subcategoria
              </Text>
              {(() => {
                const _col3 = createListCollection({ items: [{ value: '', label: "Todas as Subcategorias" }, ...subcategoriasFiltro.map((cat) => ({ value: String(cat.id), label: String(cat.nome) }))] });
                return (
                  <Select.Root collection={_col3} value={[String((filtroSubcategoria) ?? '')]} onValueChange={(details) => {
                    setFiltroSubcategoria((details.value[0] ?? ''));
                    setPaginaAtual(1);
                  }} disabled={!filtroCategoria || subcategoriasFiltro.length === 0} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger fontSize="xs" fontWeight="medium" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                        <Select.ValueText placeholder="Todas as Subcategorias" truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                          {_col3.items.map((item) => (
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

            {/* Status */}
            <Box>
              <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Status
              </Text>
              {(() => {
                const _col4 = createListCollection({ items: [{ value: '', label: "Todos os Status" }, { value: "true", label: "Somente Ativos" }, { value: "false", label: "Somente Inativos" }] });
                return (
                  <Select.Root collection={_col4} value={[String((filtroAtivo) ?? '')]} onValueChange={(details) => {
                    setFiltroAtivo((details.value[0] ?? ''));
                    setPaginaAtual(1);
                  }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger fontSize="xs" fontWeight="medium" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                        <Select.ValueText placeholder="Todos os Status" truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                          {_col4.items.map((item) => (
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
          </Grid>
        </Box>

        {/* --- CARD DA TABELA --- */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loadingList ? (
              <TableSkeleton rows={10} cols={6} />
            ) : erro ? (
              <Flex
                h="full"
                direction="column"
                align="center"
                justify="center"
                p={8}
                textAlign="center"
              >
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                  align="center"
                  justify="center"
                  color="red.500"
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={reloadProdutos}
                  mt={3}
                  px={4}
                  py={2}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  rounded="xl"
                  bg="bg.subtle"
                  _hover={{ bg: 'bg.muted' }}
                  color="fg.primary"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : produtos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum produto encontrado"
                  description="Tente ajustar seus filtros ou termos de busca."
                  icon={<Icon icon="lucide:package-open" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" w="full">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                  zIndex={10}
                >
                  <Table.Row borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Produto
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Categoria
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Almoxarifado
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Unid.
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Saldo Global
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="28">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {produtos.map((prod) => (
                    <Table.Row
                      key={prod.id}
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background-color 0.15s"
                      opacity={!prod.ativo ? 0.65 : 1}
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={3}>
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
                            <Icon icon="lucide:package" width={16} height={16} />
                          </Flex>
                          <Flex align="center" gap={2} wrap="wrap">
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {prod.nome}
                            </Text>
                            <HStack gap={1}>
                              {prod.status_cadastro === 'PENDENTE' && (
                                <Badge
                                  px={2}
                                  py={0.5}
                                  bg={{ base: 'orange.50', _dark: 'rgba(120, 53, 15, 0.3)' }}
                                  color={{ base: 'orange.700', _dark: 'orange.300' }}
                                  fontSize="2xs"
                                  fontWeight="semibold"
                                  textTransform="uppercase"
                                  rounded="md"
                                  borderWidth="1px"
                                  borderColor={{ base: 'orange.200', _dark: 'rgba(146, 64, 14, 0.5)' }}
                                  title="Pendente de cadastro"
                                >
                                  Pendente
                                </Badge>
                              )}
                              {prod.gerenciado_por && (
                                <Badge
                                  px={2}
                                  py={0.5}
                                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                                  fontSize="2xs"
                                  fontWeight="semibold"
                                  textTransform="uppercase"
                                  rounded="md"
                                  borderWidth="1px"
                                  borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                                  title={`Gerenciado pela ${prod.gerenciado_por === 'FARMACIA' ? 'farmácia' : 'nutrição'}`}
                                >
                                  {prod.gerenciado_por === 'FARMACIA' ? 'Farmácia' : 'Nutrição'}
                                </Badge>
                              )}
                              {prod.is_antimicrobiano && (
                                <Badge
                                  px={2}
                                  py={0.5}
                                  bg={{ base: 'purple.50', _dark: 'rgba(88, 28, 135, 0.3)' }}
                                  color={{ base: 'purple.700', _dark: 'purple.300' }}
                                  fontSize="2xs"
                                  fontWeight="semibold"
                                  textTransform="uppercase"
                                  rounded="md"
                                  borderWidth="1px"
                                  borderColor={{ base: 'purple.200', _dark: 'rgba(107, 33, 168, 0.5)' }}
                                  title="Antimicrobiano"
                                >
                                  ATM
                                </Badge>
                              )}
                              {prod.is_psicotropico && (
                                <Badge
                                  px={2}
                                  py={0.5}
                                  bg={{ base: 'orange.50', _dark: 'rgba(120, 53, 15, 0.3)' }}
                                  color={{ base: 'orange.700', _dark: 'orange.300' }}
                                  fontSize="2xs"
                                  fontWeight="semibold"
                                  textTransform="uppercase"
                                  rounded="md"
                                  borderWidth="1px"
                                  borderColor={{ base: 'orange.200', _dark: 'rgba(146, 64, 14, 0.5)' }}
                                  title="Psicotrópico"
                                >
                                  PSI
                                </Badge>
                              )}
                            </HStack>
                          </Flex>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          bg="bg.subtle"
                          color="fg.secondary"
                          fontSize="xs"
                          fontWeight="medium"
                          rounded="lg"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          textTransform="none"
                        >
                          <Box color="fg.muted">
                            <Icon icon="lucide:tag" width={12} height={12} />
                          </Box>
                          {formatarCategoria(prod)}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} fontSize="sm" fontWeight="medium" color="fg.secondary" whiteSpace="nowrap">
                        <HStack gap={1.5}>
                          <Box color="fg.muted" flexShrink={0}>
                            <Icon icon="lucide:warehouse" width={14} height={14} />
                          </Box>
                          <Text>{prod.estoque_padrao?.nome || 'N/A'}</Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          px={2}
                          py={0.5}
                          rounded="md"
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="semibold"
                          bg="bg.subtle"
                          color="fg.secondary"
                          textTransform="none"
                        >
                          {prod.unidade?.sigla || prod.unidade_nome || '—'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          rounded="lg"
                          fontFamily="mono"
                          fontWeight="bold"
                          fontSize="xs"
                          borderWidth="1px"
                          bg={
                            prod.estoque_atual <= 0
                              ? { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' }
                              : { base: 'green.50', _dark: 'rgba(6, 78, 59, 0.25)' }
                          }
                          color={
                            prod.estoque_atual <= 0
                              ? { base: 'red.600', _dark: 'red.400' }
                              : { base: 'green.700', _dark: 'green.400' }
                          }
                          borderColor={
                            prod.estoque_atual <= 0
                              ? { base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }
                              : { base: 'green.200', _dark: 'rgba(6, 95, 70, 0.5)' }
                          }
                          textTransform="none"
                        >
                          {Number(prod.estoque_atual).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack
                          display="inline-flex"
                          justify="flex-end"
                          gap={1}
                          bg="bg.subtle"
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Can permission="produto:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar Produto"
                              title="Editar Produto"
                              variant="ghost"
                              size="xs"
                              onClick={async () => {
                                const produtoCompleto = await carregarProdutoPorId(prod.id);
                                if (produtoCompleto) {
                                  setProdutoEditando(produtoCompleto);
                                  setIsModalOpen(true);
                                }
                              }}
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="produto:atualizar">
                            <IconButton
                              type="button"
                              aria-label={prod.ativo ? 'Desativar Produto' : 'Ativar Produto'}
                              title={prod.ativo ? 'Desativar Produto' : 'Ativar Produto'}
                              variant="ghost"
                              size="xs"
                              onClick={() => setProdutoParaAlternarStatus(prod)}
                              color={
                                prod.ativo
                                  ? { base: 'green.600', _dark: 'green.400' }
                                  : 'fg.muted'
                              }
                              _hover={{
                                color: prod.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'green.600', _dark: 'green.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon
                                icon={prod.ativo ? 'lucide:toggle-right' : 'lucide:toggle-left'}
                                width={20}
                                height={20}
                              />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loadingList && !erro && (
            <Box
              px={5}
              py={3.5}
              bg="bg.subtle"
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
