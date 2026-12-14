'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Table,
  Text,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SortableColumnHeader, useTableSort, sortClientRows } from '@/components/SortableColumnHeader';

import { estoqueService } from '@/services/estoqueService';
import { produtoService } from '@/services/produtoService';
import { saldoEstoqueService } from '@/services/saldoEstoqueService';
import { loteService } from '@/services/loteService';
import { DescarteLoteModal } from '@/components/movimentacao_estoque/DescarteLoteModal';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Estoque, Lote, Produto } from '@/types/estoque/estoque';

export default function InventarioPage() {
  const [saldos, setSaldos] = useState<any[]>([]);
  const { ordering, toggleSort } = useTableSort();
  const saldosOrdenados = useMemo(() => sortClientRows(saldos, ordering), [saldos, ordering]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Filtros
  const [filtroEstoqueId, setFiltroEstoqueId] = useState('');
  const [filtroProdutoId, setFiltroProdutoId] = useState('');
  const [filtroLoteId, setFiltroLoteId] = useState('');
  const [filtroApenasPositivos, setFiltroApenasPositivos] = useState(true);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Estados para Descarte de Lote
  const [isDescarteModalOpen, setIsDescarteModalOpen] = useState(false);
  const [saldoParaDescartar, setSaldoParaDescartar] = useState<any>(null);

  // Apoio
  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [lotesApoio, setLotesApoio] = useState<Lote[]>([]);

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limitePorPagina = 50;

  useEffect(() => {
    carregarListasApoio();
  }, []);

  useEffect(() => {
    carregarSaldos();
  }, [paginaAtual, filtroApenasPositivos]);

  async function carregarListasApoio() {
    try {
      const [resEstoques, resProdutos, resLotes] = await Promise.all([
        estoqueService.lists(0, 100, undefined, true),
        produtoService.lists(0, 1000, undefined, undefined, undefined, true),
        loteService.listar(0, 1000),
      ]);

      setEstoques(resEstoques.dados || resEstoques);
      setProdutos(resProdutos.dados || resProdutos);
      setLotesApoio(resLotes.dados || resLotes);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro('Erro ao carregar dados dos filtros: ' + axiosError.response?.data.detail);
      console.error('Erro ao carregar listas de apoio', error);
    }
  }

  async function carregarSaldos() {
    setLoading(true);
    setErro('');
    try {
      const skip = (paginaAtual - 1) * limitePorPagina;

      const response = await saldoEstoqueService.listar_saldos(
        skip,
        limitePorPagina,
        filtroEstoqueId ? Number(filtroEstoqueId) : undefined,
        filtroProdutoId ? Number(filtroProdutoId) : undefined,
        filtroLoteId ? filtroLoteId : undefined,
        filtroApenasPositivos
      );

      setSaldos(response.dados || []);
      setTotalPaginas(response.total_paginas || 1);
      setTotalRegistros(response.total || 0);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro('Erro ao carregar saldos: ' + axiosError.response?.data.detail);
    } finally {
      setLoading(false);
    }
  }

  const handleFiltrar = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarSaldos();
  };

  const limparFiltros = () => {
    setFiltroEstoqueId('');
    setFiltroProdutoId('');
    setFiltroLoteId('');
    setFiltroApenasPositivos(true);
    setPaginaAtual(1);
  };

  const verificarVencimento = (dataValidade: string | null) => {
    if (!dataValidade) return null;
    const hoje = new Date();
    const validade = new Date(dataValidade);
    const diasRestantes = Math.ceil((validade.getTime() - hoje.getTime()) / (1000 * 3600 * 24));

    if (diasRestantes < 0) {
      return {
        status: 'VENCIDO',
        dot: '#E11D48',
        color: { base: 'rose.700', _dark: 'rose.400' },
        dias: diasRestantes,
      };
    }
    if (diasRestantes <= 30) {
      return {
        status: 'VENCE EM BREVE',
        dot: '#F59E0B',
        color: { base: 'amber.700', _dark: 'amber.400' },
        dias: diasRestantes,
      };
    }
    return {
      status: 'OK',
      dot: '#10B981',
      color: { base: 'emerald.700', _dark: 'emerald.400' },
      dias: diasRestantes,
    };
  };

  const resumoPagina = useMemo(() => {
    let vencidos = 0;
    let venceBreve = 0;
    let regulares = 0;
    for (const saldo of saldos) {
      const st = verificarVencimento(saldo.lote?.data_validade);
      if (st?.status === 'VENCIDO') vencidos++;
      else if (st?.status === 'VENCE EM BREVE') venceBreve++;
      else regulares++;
    }
    return { vencidos, venceBreve, regulares };
  }, [saldos]);

  const estoqueCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os almoxarifados' },
          ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) })),
        ],
      }),
    [estoques]
  );

  const produtoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os Produtos' },
          ...produtos.map((p) => ({ value: String(p.id), label: String(p.nome) })),
        ],
      }),
    [produtos]
  );

  const loteCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os Lotes' },
          ...lotesApoio.map((l) => ({
            value: String(l.id),
            label: `${l.numero_lote}${l.produto ? ` (${l.produto.nome})` : ''}`,
          })),
        ],
      }),
    [lotesApoio]
  );

  const temFiltrosAtivos = Boolean(
    filtroEstoqueId || filtroProdutoId || filtroLoteId || !filtroApenasPositivos
  );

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

  const metricas = [
    { id: 'total', label: '01 / TOTAL', valor: totalRegistros, nota: 'Saldos cadastrados' },
    { id: 'vencidos', label: '02 / VENCIDOS', valor: resumoPagina.vencidos, nota: 'Nesta página' },
    { id: 'breve', label: '03 / VENCE EM 30D', valor: resumoPagina.venceBreve, nota: 'Atenção de validade' },
    { id: 'ok', label: '04 / REGULARES', valor: resumoPagina.regulares, nota: 'Validade regular' },
  ];

  return (
    <ProtectedRoute permission="saldo_estoque:pagina">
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
              SUPRIMENTOS &amp; ALMOXARIFADO • MEDDOCS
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
              Inventário de Saldos
            </Heading>
          </Box>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {saldosOrdenados.length} exibidos
            </Text>
            <IconButton
              type="button"
              aria-label="Atualizar inventário"
              title="Atualizar inventário"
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
              onClick={carregarSaldos}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {metricas.map((m, idx) => (
            <Box
              key={m.id}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
              borderColor={swissBorder}
            >
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                color={swissFgMuted}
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
            </Box>
          ))}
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
            <Button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              justifyContent="space-between"
              px={3}
              h="36px"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              color={swissFgPrimary}
            >
              <HStack gap={2}>
                <Box as="span" color={swissAccent} display="inline-flex">
                  <Icon icon="lucide:sliders-horizontal" width={14} height={14} />
                </Box>
                <span>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</span>
                {temFiltrosAtivos && <Box as="span" w="2" h="2" rounded="full" bg={swissAccent} />}
              </HStack>
              <Box
                as="span"
                display="inline-flex"
                transition="transform 0.2s"
                transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
              >
                <Icon icon="lucide:chevron-down" width={14} height={14} />
              </Box>
            </Button>
          </Box>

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
              lg: 'repeat(5, 1fr)',
            }}
            gap={2.5}
            alignItems="end"
          >
            <Box>
              <chakra.label
                display="block"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color={swissFgMuted}
                mb={1}
              >
                Almoxarifado
              </chakra.label>
              <Select.Root
                collection={estoqueCollection}
                value={[String(filtroEstoqueId ?? '')]}
                onValueChange={(details) => setFiltroEstoqueId(details.value[0] ?? '')}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    px={3}
                    h="36px"
                    fontSize="xs"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Todos os almoxarifados" truncate />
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
                      {estoqueCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={2}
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
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color={swissFgMuted}
                mb={1}
              >
                Produto
              </chakra.label>
              <Select.Root
                collection={produtoCollection}
                value={[String(filtroProdutoId ?? '')]}
                onValueChange={(details) => setFiltroProdutoId(details.value[0] ?? '')}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    px={3}
                    h="36px"
                    fontSize="xs"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Todos os Produtos" truncate />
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
                      {produtoCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={2}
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
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                color={swissFgMuted}
                mb={1}
              >
                Lote
              </chakra.label>
              <Select.Root
                collection={loteCollection}
                value={[String(filtroLoteId ?? '')]}
                onValueChange={(details) => setFiltroLoteId(details.value[0] ?? '')}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    px={3}
                    h="36px"
                    fontSize="xs"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Todos os Lotes" truncate />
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
                      {loteCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={2}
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
            </Box>

            <Flex
              align="center"
              gap={2.5}
              h="36px"
              px={3}
              rounded="sm"
              borderWidth="1px"
              borderColor={swissBorder}
              bg={swissSurface}
            >
              <Checkbox.Root
                ids={{ hiddenInput: 'apenasPositivos' }}
                colorPalette="brand"
                size="sm"
                checked={Boolean(filtroApenasPositivos)}
                onCheckedChange={(details) => setFiltroApenasPositivos(Boolean(details.checked))}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control cursor="pointer" />
              </Checkbox.Root>
              <chakra.label
                htmlFor="apenasPositivos"
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                cursor="pointer"
                userSelect="none"
              >
                Ocultar zerados
              </chakra.label>
            </Flex>

            <HStack gap={2}>
              <Button
                type="submit"
                flex={1}
                h="36px"
                px={4}
                rounded="sm"
                bg={swissInk}
                color="white"
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
              >
                <Icon icon="lucide:search" width={13} height={13} />
                Buscar
              </Button>
              <IconButton
                type="button"
                onClick={limparFiltros}
                aria-label="Limpar filtros"
                title="Limpar filtros"
                h="36px"
                w="36px"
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
            </HStack>
          </chakra.form>
        </Box>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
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
                color="white"
                _hover={{ bg: swissInkHover }}
                onClick={carregarSaldos}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : saldos.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Inventário Vazio"
                description="Nenhum saldo encontrado para os filtros aplicados."
                icon={<Icon icon="lucide:box" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="ALMOXARIFADO" field="estoque.nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PRODUTO" field="produto.nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="LOTE" field="lote.numero_lote" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VALIDADE" field="lote.data_validade" ordering={ordering} onSort={toggleSort} align="center" />
                  <SortableColumnHeader label="SALDO FÍSICO" field="quantidade" ordering={ordering} onSort={toggleSort} align="right" />
                  <Table.ColumnHeader
                    px={4}
                    py={3}
                    fontSize="xs"
                    fontWeight="700"
                    color={swissFgMuted}
                    textAlign="right"
                    w={24}
                  >
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {saldosOrdenados.map((saldo) => {
                  const statusValidade = verificarVencimento(saldo.lote?.data_validade);
                  return (
                    <Table.Row
                      key={saldo.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2}>
                          <Box
                            w={2}
                            h={2}
                            rounded="full"
                            bg={statusValidade ? statusValidade.dot : '#10B981'}
                            flexShrink={0}
                          />
                          <Text fontSize="xs" fontWeight="600" color={swissFgSecondary}>
                            {saldo.estoque?.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {saldo.produto?.nome}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        {saldo.lote ? (
                          <Text
                            as="span"
                            px={2}
                            py={0.5}
                            bg={swissSubtle}
                            color={swissFgSecondary}
                            fontSize="xs"
                            fontWeight="600"
                            fontFamily="mono"
                            rounded="sm"
                            borderWidth="1px"
                            borderColor={swissBorder}
                          >
                            {saldo.lote.numero_lote}
                          </Text>
                        ) : (
                          <Text as="span" fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="center">
                        {saldo.lote?.data_validade ? (
                          <VStack gap={0.5} align="center">
                            <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={swissFgPrimary}>
                              {new Date(saldo.lote.data_validade + 'T00:00:00').toLocaleDateString('pt-BR')}
                            </Text>
                            {statusValidade && (
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.06em"
                                color={statusValidade.color}
                              >
                                {statusValidade.status}
                              </Text>
                            )}
                          </VStack>
                        ) : (
                          <Text as="span" fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <Flex align="baseline" justify="flex-end" gap={1.5}>
                          <Text
                            as="span"
                            fontSize="sm"
                            fontWeight="700"
                            fontVariantNumeric="tabular-nums"
                            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                            color={saldo.quantidade <= 0 ? swissDanger : swissFgPrimary}
                          >
                            {Number(saldo.quantidade).toLocaleString('pt-BR', {
                              maximumFractionDigits: 2,
                            })}
                          </Text>
                          <Text as="span" fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                            {saldo.produto?.unidade?.sigla || saldo.produto?.unidade_nome}
                          </Text>
                        </Flex>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        {saldo.lote && saldo.quantidade > 0 && (
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissDanger}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            aria-label="Descartar Saldo do Lote (Perda)"
                            title="Descartar Saldo do Lote (Perda)"
                            onClick={() => {
                              setSaldoParaDescartar({
                                estoque_id: saldo.estoque_id,
                                estoque_nome: saldo.estoque?.nome,
                                produto_id: saldo.produto_id,
                                produto_nome: saldo.produto?.nome,
                                lote_id: saldo.lote_id,
                                numero_lote: saldo.lote?.numero_lote,
                                quantidade: saldo.quantidade,
                                unidade: saldo.produto?.unidade?.sigla || saldo.produto?.unidade_nome,
                              });
                              setIsDescarteModalOpen(true);
                            }}
                          >
                            Descartar
                          </chakra.button>
                        )}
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
            bg={swissSubtle}
            borderTopWidth="1px"
            borderColor={swissBorder}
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

      <DescarteLoteModal
        isOpen={isDescarteModalOpen}
        onClose={() => {
          setIsDescarteModalOpen(false);
          setSaldoParaDescartar(null);
        }}
        onSuccess={carregarSaldos}
        saldoInfo={saldoParaDescartar}
      />
    </ProtectedRoute>
  );
}
