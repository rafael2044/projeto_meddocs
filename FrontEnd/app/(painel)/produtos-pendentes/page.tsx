'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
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
import { Icon } from '@iconify/react';
import { MedicamentoFormModal } from '@/components/medicamento/MedicamentoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useProdutosPendentes, FiltroStatus, FiltroResponsavel } from './useProdutosPendentes';

type FiltroRapido = 'TODOS' | 'PENDENTES' | 'FARMACIA' | 'NUTRICAO';

export default function ProdutosPendentesPage() {
  const {
    produtos,
    loading,
    erro,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    buscaInput,
    setBuscaInput,
    busca,
    filtroStatus,
    setFiltroStatus,
    filtroResponsavel,
    setFiltroResponsavel,
    isModalOpen,
    setIsModalOpen,
    produtoSelecionado,
    handleBusca,
    abrirMedicamento,
    carregarProdutos,
    categoriaLabel,
  } = useProdutosPendentes();

  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');

  const responsavelCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'TODOS', label: 'Responsável: Todos' },
          { value: 'FARMACIA', label: 'Farmácia' },
          { value: 'NUTRICAO', label: 'Nutrição' },
        ],
      }),
    []
  );

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'TODOS', label: 'Status: Todos' },
          { value: 'PENDENTE', label: 'Pendentes' },
          { value: 'COMPLETO', label: 'Completos' },
        ],
      }),
    []
  );

  const resumoPagina = useMemo(() => {
    const pendentes = produtos.filter((p) => p.status_cadastro === 'PENDENTE').length;
    const farmacia = produtos.filter((p) => p.gerenciado_por === 'FARMACIA').length;
    const nutricao = produtos.filter((p) => p.gerenciado_por === 'NUTRICAO').length;
    return { pendentes, farmacia, nutricao };
  }, [produtos]);

  const produtosVisiveis = useMemo(() => {
    if (filtroRapido === 'PENDENTES') return produtos.filter((p) => p.status_cadastro === 'PENDENTE');
    if (filtroRapido === 'FARMACIA') return produtos.filter((p) => p.gerenciado_por === 'FARMACIA');
    if (filtroRapido === 'NUTRICAO') return produtos.filter((p) => p.gerenciado_por === 'NUTRICAO');
    return produtos;
  }, [produtos, filtroRapido]);

  const metricas: { id: FiltroRapido; label: string; valor: number; nota: string }[] = [
    { id: 'TODOS', label: '01 / TOTAL', valor: totalRegistros, nota: 'Registros encontrados' },
    { id: 'PENDENTES', label: '02 / PENDENTES', valor: resumoPagina.pendentes, nota: 'Nesta página' },
    { id: 'FARMACIA', label: '03 / FARMÁCIA', valor: resumoPagina.farmacia, nota: 'Gestão farmacêutica' },
    { id: 'NUTRICAO', label: '04 / NUTRIÇÃO', valor: resumoPagina.nutricao, nota: 'Gestão nutricional' },
  ];

  const limparBusca = () => {
    setBuscaInput('');
    setFiltroRapido('TODOS');
    setPaginaAtual(1);
    carregarProdutos('');
  };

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

  return (
    <ProtectedRoute permission="medicamento:pagina">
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
              CADASTRO COMPLEMENTAR • MEDDOCS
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
              Produtos Pendentes
            </Heading>
          </Box>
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
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} minW={{ base: 'full', md: '280px' }} maxW="460px">
            <Box position="relative" flex={1}>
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
                placeholder="Buscar produto..."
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
                  onClick={limparBusca}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>
            <Button
              type="submit"
              size="xs"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color={swissInkInverse}
              fontWeight="600"
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
            >
              Pesquisar
            </Button>
          </chakra.form>

          <HStack gap={2} flexWrap="wrap" justify="flex-end">
            <Select.Root
              collection={responsavelCollection}
              value={String(filtroResponsavel ?? '') !== '' ? [String(filtroResponsavel)] : []}
              onValueChange={(details) => {
                setFiltroResponsavel((details.value[0] ?? 'TODOS') as FiltroResponsavel);
                setPaginaAtual(1);
              }}
              size="sm"
              w="auto"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="34px"
                  px={3}
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  fontSize="xs"
                  fontWeight="500"
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Responsável" truncate />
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
                    {responsavelCollection.items.map((item) => (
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

            <Select.Root
              collection={statusCollection}
              value={String(filtroStatus ?? '') !== '' ? [String(filtroStatus)] : []}
              onValueChange={(details) => {
                setFiltroStatus((details.value[0] ?? 'TODOS') as FiltroStatus);
                setPaginaAtual(1);
              }}
              size="sm"
              w="auto"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="34px"
                  px={3}
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  fontSize="xs"
                  fontWeight="500"
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Status" truncate />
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

            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {produtosVisiveis.length} exibidos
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
              onClick={() => carregarProdutos(busca)}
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
              <TableSkeleton rows={8} cols={4} />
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
                onClick={() => carregarProdutos(busca)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : produtosVisiveis.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum medicamento encontrado"
                description="Nenhum produto corresponde aos filtros selecionados."
                icon={<Icon icon="lucide:pill" width={26} height={26} />}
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
                    label="SALDO GLOBAL"
                    field="estoque_atual"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {produtosVisiveis.map((produto) => (
                  <Table.Row
                    key={produto.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={produto.status_cadastro === 'PENDENTE' ? 'amber.500' : '#10B981'}
                          flexShrink={0}
                        />
                        <HStack gap={2} flexWrap="wrap">
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {produto.nome}
                          </Text>
                          {produto.status_cadastro === 'PENDENTE' && (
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
                            >
                              PENDENTE
                            </Badge>
                          )}
                          {produto.gerenciado_por && (
                            <Badge
                              px={1.5}
                              py={0.5}
                              rounded="sm"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              textTransform="uppercase"
                              bg={swissSubtle}
                              color={
                                produto.gerenciado_por === 'FARMACIA'
                                  ? swissAccent
                                  : { base: 'emerald.700', _dark: 'emerald.400' }
                              }
                              borderWidth="1px"
                              borderColor={swissBorder}
                            >
                              {produto.gerenciado_por === 'FARMACIA' ? 'FARMÁCIA' : 'NUTRIÇÃO'}
                            </Badge>
                          )}
                        </HStack>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} whiteSpace="normal">
                      <Text lineClamp={2}>{categoriaLabel(produto)}</Text>
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgSecondary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {Number(produto.estoque_atual || 0).toLocaleString('pt-BR')}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <Flex justify="flex-end" gap={2}>
                        {produto.gerenciado_por === 'NUTRICAO' ? (
                          <Can permission="dieta:gerenciar">
                            <Button
                              asChild
                              size="xs"
                              h="28px"
                              px={2.5}
                              rounded="sm"
                              bg="transparent"
                              color={swissFgPrimary}
                              borderWidth="1px"
                              borderColor={swissBorder}
                              fontSize="xs"
                              fontWeight="600"
                              cursor="pointer"
                              _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                            >
                              <Link href="/nutricao/dietas">
                                <Icon icon="lucide:external-link" width={12} height={12} />
                                Abrir Dietas
                              </Link>
                            </Button>
                          </Can>
                        ) : produto.status_cadastro === 'PENDENTE' ? (
                          <Can permission="medicamento:criar">
                            <Button
                              type="button"
                              size="xs"
                              h="28px"
                              px={2.5}
                              rounded="sm"
                              bg={swissInk}
                              color={swissInkInverse}
                              fontSize="xs"
                              fontWeight="600"
                              cursor="pointer"
                              _hover={{ bg: swissInkHover }}
                              onClick={() => abrirMedicamento(produto)}
                            >
                              <Icon icon="lucide:clipboard-check" width={12} height={12} />
                              Completar
                            </Button>
                          </Can>
                        ) : (
                          <Can permission="medicamento:atualizar">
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
                              onClick={() => abrirMedicamento(produto)}
                            >
                              Editar
                            </chakra.button>
                          </Can>
                        )}
                      </Flex>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Paginação Fixa no Rodapé */}
        {!loading && !erro && produtos.length > 0 && (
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
              onPageChange={setPaginaAtual}
              totalRegistros={totalRegistros}
            />
          </Box>
        )}
      </Flex>

      <MedicamentoFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        produto={produtoSelecionado}
        onSuccess={() => carregarProdutos(busca)}
      />
    </ProtectedRoute>
  );
}
