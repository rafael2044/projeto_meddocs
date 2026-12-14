'use client';

import { useMemo } from 'react';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  chakra,
  createListCollection,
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
} from '@chakra-ui/react';
import { CategoriaProdutoFormModal } from '@/components/categoria-produto/CategoriaProdutoFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useCategoriaProdutos, FiltroStatusCategoria } from './useCategoriaProdutos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';

const statusCollection = createListCollection({
  items: [
    { value: 'ATIVAS', label: 'Somente Ativas' },
    { value: 'INATIVAS', label: 'Somente Inativas' },
    { value: 'TODAS', label: 'Todas' },
  ],
});

export default function CategoriasProdutoPage() {
  const {
    categoriasFiltradas,
    loading,
    erro,
    categoriaParaExcluir,
    setCategoriaParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    categoriaEditando,
    setCategoriaEditando,
    buscaInput,
    setBuscaInput,
    filtroStatus,
    setFiltroStatus,
    ordering,
    toggleSort,
    handleBusca,
    nomeCategoriaPai,
    alternarStatus,
    confirmarExclusao,
    carregarCategorias,
  } = useCategoriaProdutos();

  const metricas = useMemo(() => {
    const ativas = categoriasFiltradas.filter((c) => c.ativo).length;
    const controladas = categoriasFiltradas.filter((c) => c.is_antimicrobiano || c.is_psicotropico).length;
    const rastreiaLote = categoriasFiltradas.filter((c) => c.rastreia_lote_validade).length;
    return { ativas, controladas, rastreiaLote };
  }, [categoriasFiltradas]);

  const kpis = [
    { label: '01 / TOTAL CATEGORIAS', valor: categoriasFiltradas.length, nota: 'No filtro atual' },
    { label: '02 / ATIVAS', valor: metricas.ativas, nota: 'Em operação' },
    { label: '03 / CONTROLADAS', valor: metricas.controladas, nota: 'Antimicr. / Psicotr.' },
    { label: '04 / RASTREIA LOTE', valor: metricas.rastreiaLote, nota: 'Validade obrigatória' },
  ];

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };
  const swissSuccess = { base: 'emerald.600', _dark: 'emerald.400' };

  return (
    <ProtectedRoute permission="categoria_produto:pagina">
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
              CATÁLOGO DE PRODUTOS • MEDDOCS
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
              Categorias de Produtos
            </Heading>
          </Box>

          <Can permission="categoria_produto:criar">
            <Button
              type="button"
              size="sm"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
              onClick={() => {
                setCategoriaEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Nova Categoria
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 2, md: 4 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
              borderColor={swissBorder}
            >
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" color={swissFgMuted}>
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
            </Box>
          ))}
        </SimpleGrid>

        {/* Barra de Busca e Filtros Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <chakra.form
            onSubmit={handleBusca}
            display="flex"
            alignItems="center"
            gap={2}
            flex={1}
            maxW="700px"
            flexWrap="wrap"
          >
            <Box position="relative" flex={1} minW="220px">
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                pointerEvents="none"
                display="inline-flex"
              >
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                type="text"
                placeholder="Filtrar por nome ou sigla da categoria..."
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                h="36px"
                pl={9}
                pr={8}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              {buscaInput && (
                <IconButton
                  type="button"
                  aria-label="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={() => {
                    setBuscaInput('');
                    carregarCategorias();
                  }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Select.Root
              collection={statusCollection}
              value={String(filtroStatus ?? '') !== '' ? [String(filtroStatus)] : []}
              onValueChange={(details) => setFiltroStatus((details.value[0] ?? '') as FiltroStatusCategoria)}
              size="sm"
              w="160px"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  aria-label="Filtrar por status"
                  h="36px"
                  fontSize="xs"
                  fontWeight="500"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                >
                  <Select.ValueText placeholder="Status..." truncate />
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
                  >
                    {statusCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="xs"
                        px={2.5}
                        py={1.5}
                        fontSize="xs"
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

            <Button
              type="submit"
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
              Pesquisar
            </Button>
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {categoriasFiltradas.length} exibidos
            </Text>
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
              onClick={() => carregarCategorias()}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={5} />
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
                onClick={() => carregarCategorias()}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : categoriasFiltradas.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma categoria encontrada"
                description="Não há categorias cadastradas para o termo de busca solicitado."
                icon={<Icon icon="lucide:tags" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SIGLA" field="sigla" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    CATEGORIA PAI
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    REGRAS DE CONTROLE
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {categoriasFiltradas.map((categoria: CategoriaProduto) => {
                  const pai = nomeCategoriaPai(categoria);
                  return (
                    <Table.Row
                      key={categoria.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      opacity={!categoria.ativo ? 0.65 : 1}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box
                            w={2}
                            h={2}
                            rounded="full"
                            bg={categoria.ativo ? '#10B981' : swissFgMuted}
                            flexShrink={0}
                          />
                          <Box>
                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                              {categoria.nome}
                            </Text>
                            {!categoria.ativo && (
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                color={swissFgMuted}
                                letterSpacing="0.08em"
                              >
                                INATIVO
                              </Text>
                            )}
                          </Box>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="xs" fontFamily="mono" fontWeight="700" color={swissAccent}>
                          {categoria.sigla}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                        {pai !== '—' ? (
                          <HStack gap={1.5} display="inline-flex">
                            <Box color={swissFgMuted} display="inline-flex">
                              <Icon icon="lucide:folder-tree" width={13} height={13} />
                            </Box>
                            <Text as="span">{pai}</Text>
                          </HStack>
                        ) : (
                          <Text as="span" color={swissFgMuted}>
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Flex flexWrap="wrap" gap={1.5}>
                          {categoria.is_antimicrobiano && (
                            <Text
                              as="span"
                              px={2}
                              py={0.5}
                              rounded="sm"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.05em"
                              bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                              color={swissDanger}
                              borderWidth="1px"
                              borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                            >
                              ANTIMICROBIANO
                            </Text>
                          )}
                          {categoria.is_psicotropico && (
                            <Text
                              as="span"
                              px={2}
                              py={0.5}
                              rounded="sm"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.05em"
                              bg={{ base: 'purple.50', _dark: 'purple.950/40' }}
                              color={{ base: 'purple.700', _dark: 'purple.300' }}
                              borderWidth="1px"
                              borderColor={{ base: 'purple.200', _dark: 'purple.800/60' }}
                            >
                              PSICOTRÓPICO
                            </Text>
                          )}
                          {categoria.rastreia_lote_validade && (
                            <Text
                              as="span"
                              px={2}
                              py={0.5}
                              rounded="sm"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.05em"
                              bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                              color={swissSuccess}
                              borderWidth="1px"
                              borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
                            >
                              RASTREIA LOTE
                            </Text>
                          )}
                          {!categoria.is_antimicrobiano &&
                            !categoria.is_psicotropico &&
                            !categoria.rastreia_lote_validade && (
                              <Text as="span" fontSize="xs" color={swissFgMuted}>
                                —
                              </Text>
                            )}
                        </Flex>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={2.5}>
                          <Can permission="categoria_produto:atualizar">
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
                              onClick={() => {
                                setCategoriaEditando(categoria);
                                setIsModalOpen(true);
                              }}
                            >
                              Editar
                            </chakra.button>
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={categoria.ativo ? swissFgMuted : swissSuccess}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ color: categoria.ativo ? swissFgPrimary : swissSuccess }}
                              onClick={() => alternarStatus(categoria)}
                            >
                              {categoria.ativo ? 'Desativar' : 'Ativar'}
                            </chakra.button>
                          </Can>
                          <Can permission="categoria_produto:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ opacity: 0.8 }}
                              onClick={() => setCategoriaParaExcluir(categoria)}
                            >
                              Excluir
                            </chakra.button>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>
      </Flex>

      <CategoriaProdutoFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paraEditar={categoriaEditando}
        onSuccess={() => carregarCategorias()}
      />

      <ConfirmDeleteModal
        isOpen={!!categoriaParaExcluir}
        onClose={() => setCategoriaParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Categoria"
        itemName={categoriaParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />
    </ProtectedRoute>
  );
}
