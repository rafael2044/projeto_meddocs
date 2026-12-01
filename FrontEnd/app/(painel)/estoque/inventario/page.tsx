'use client';

import { useState, useEffect, FormEvent } from 'react';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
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
        color: { base: 'rose.700', _dark: 'rose.300' },
        bg: { base: 'rose.50', _dark: 'rose.900/30' },
        borderColor: { base: 'rose.200', _dark: 'rose.800/60' },
        dias: diasRestantes,
      };
    }
    if (diasRestantes <= 30) {
      return {
        status: 'VENCE EM BREVE',
        color: { base: 'amber.700', _dark: 'amber.300' },
        bg: { base: 'amber.50', _dark: 'amber.900/30' },
        borderColor: { base: 'amber.200', _dark: 'amber.800/60' },
        dias: diasRestantes,
      };
    }
    return {
      status: 'OK',
      color: { base: 'emerald.700', _dark: 'emerald.300' },
      bg: { base: 'emerald.50', _dark: 'emerald.900/30' },
      borderColor: { base: 'emerald.200', _dark: 'emerald.800/60' },
      dias: diasRestantes,
    };
  };

  const temFiltrosAtivos = Boolean(
    filtroEstoqueId || filtroProdutoId || filtroLoteId || !filtroApenasPositivos
  );

  return (
    <ProtectedRoute permission="saldo_estoque:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH="0" gap="4" color="fg.primary">
        {/* CABEÇALHO E FILTROS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: '4', sm: '5' }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap="4"
          >
            <HStack gap="3.5">
              <Flex
                w="12"
                h="12"
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="fa7-solid:boxes" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap="2.5" wrap="wrap">
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Inventário de Saldos
                  </Heading>
                  {!loading && (
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap="1.5"
                      px="2.5"
                      py="0.5"
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Box
                        as="span"
                        w="1.5"
                        h="1.5"
                        rounded="full"
                        bg={{ base: 'blue.600', _dark: 'blue.400' }}
                      />
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Visão detalhada de saldos físicos por almoxarifado e lote
                </Text>
              </Box>
            </HStack>
          </Flex>

          {/* Botão Mobile de Filtros */}
          <Box
            display={{ base: 'block', lg: 'none' }}
            mt="4"
            pt="3"
            borderTopWidth="1px"
            borderColor="border.subtle"
          >
            <Button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              justifyContent="space-between"
              px="3.5"
              py="2"
              h="auto"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              variant="outline"
            >
              <HStack gap="2">
                <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                  <Icon icon="lucide:sliders-horizontal" width={16} height={16} />
                </Box>
                <span>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</span>
                {temFiltrosAtivos && <Box as="span" w="2" h="2" rounded="full" bg="blue.600" />}
              </HStack>
              <Box
                as="span"
                display="inline-flex"
                transition="transform 0.2s"
                transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
              >
                <Icon icon="lucide:chevron-down" width={16} height={16} />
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
            gap="3"
            alignItems="end"
            mt="4"
            pt="4"
            borderTopWidth="1px"
            borderColor="border.subtle"
          >
            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Almoxarifado
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:warehouse" width={16} height={16} />
                </Box>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todos os almoxarifados" }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                  return (
                    <Select.Root collection={_col1} value={[String((filtroEstoqueId) ?? '')]} onValueChange={(details) => setFiltroEstoqueId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                          <Select.ValueText placeholder="Todos os almoxarifados" truncate />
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
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Produto
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:package" width={16} height={16} />
                </Box>
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: '', label: "Todos os Produtos" }, ...produtos.map((p) => ({ value: String(p.id), label: String(p.nome) }))] });
                  return (
                    <Select.Root collection={_col2} value={[String((filtroProdutoId) ?? '')]} onValueChange={(details) => setFiltroProdutoId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                          <Select.ValueText placeholder="Todos os Produtos" truncate />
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
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Filtrar por Lote
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:layers" width={16} height={16} />
                </Box>
                {(() => {
                  const _col3 = createListCollection({ items: [{ value: '', label: "Todos os Lotes" }, ...lotesApoio.map((l) => ({ value: String(l.id), label: `${l.numero_lote}${l.produto ? `(${l.produto.nome})` : ''}` }))] });
                  return (
                    <Select.Root collection={_col3} value={[String((filtroLoteId) ?? '')]} onValueChange={(details) => setFiltroLoteId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                          <Select.ValueText placeholder="Todos os Lotes" truncate />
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
            </Box>

            <Flex
              align="center"
              gap="2.5"
              h="10"
              px="3"
              rounded="xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
            >
              <Checkbox.Root ids={{ hiddenInput: 'apenasPositivos' }} colorPalette="brand" size="sm" checked={Boolean(filtroApenasPositivos)} onCheckedChange={(details) => setFiltroApenasPositivos(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              <chakra.label
                htmlFor="apenasPositivos"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                cursor="pointer"
                userSelect="none"
              >
                Ocultar zerados
              </chakra.label>
            </Flex>

            <HStack gap="2">
              <Button
                type="submit"
                flex="1"
                px="4"
                h="10"
                bg={{ base: 'gray.900', _dark: 'gray.100' }}
                color={{ base: 'white', _dark: 'gray.900' }}
                _hover={{ bg: { base: 'gray.800', _dark: 'white' } }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                gap="1.5"
              >
                <Icon icon="lucide:search" width={14} height={14} /> Buscar
              </Button>
              <IconButton
                type="button"
                onClick={limparFiltros}
                aria-label="Limpar filtros"
                title="Limpar filtros"
                h="10"
                px="3"
                bg="bg.subtle"
                color="fg.secondary"
                _hover={{ bg: 'bg.muted' }}
                rounded="xl"
                variant="ghost"
              >
                <Icon icon="lucide:rotate-ccw" width={16} height={16} />
              </IconButton>
            </HStack>
          </chakra.form>
        </Box>

        {/* CARD PRINCIPAL DA TABELA */}
        <Flex
          flex="1"
          minH="0"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          direction="column"
          overflow="hidden"
        >
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <TableSkeleton rows={10} cols={6} />
            ) : erro ? (
              <Box p="8" textAlign="center" fontSize="xs" fontWeight="semibold" color="rose.500">
                {erro}
              </Box>
            ) : saldos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Inventário Vazio"
                  description="Nenhum saldo encontrado para os filtros aplicados."
                  icon={<Icon icon="lucide:box" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top="0"
                  zIndex={10}
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Almoxarifado
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Produto
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Lote
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="center"
                    >
                      Validade
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                    >
                      Saldo Físico
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                      w="24"
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {saldos.map((saldo) => {
                    const statusValidade = verificarVencimento(saldo.lote?.data_validade);
                    return (
                      <Table.Row
                        key={saldo.id}
                        bg="transparent"
                        _hover={{ bg: 'bg.subtle' }}
                        transition="background-color 0.15s"
                      >
                        <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                          <HStack gap="2">
                            <Box as="span" color="fg.muted" flexShrink={0} display="inline-flex">
                              <Icon icon="lucide:map-pin" width={16} height={16} />
                            </Box>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.secondary">
                              {saldo.estoque?.nome}
                            </Text>
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {saldo.produto?.nome}
                          </Text>
                        </Table.Cell>

                        <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                          {saldo.lote ? (
                            <Badge
                              px="2.5"
                              py="1"
                              bg="bg.subtle"
                              color="fg.secondary"
                              fontSize="xs"
                              fontWeight="semibold"
                              fontFamily="mono"
                              rounded="lg"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              {saldo.lote.numero_lote}
                            </Badge>
                          ) : (
                            <Text as="span" fontSize="xs" color="fg.muted" fontStyle="italic">
                              N/A
                            </Text>
                          )}
                        </Table.Cell>

                        <Table.Cell px="5" py="3.5" textAlign="center" borderColor="border.subtle">
                          {saldo.lote?.data_validade ? (
                            <VStack gap="0.5" align="center">
                              <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                                {new Date(saldo.lote.data_validade + 'T00:00:00').toLocaleDateString('pt-BR')}
                              </Text>
                              {statusValidade && (
                                <Badge
                                  fontSize="10px"
                                  fontWeight="semibold"
                                  px="2"
                                  py="0.5"
                                  rounded="full"
                                  borderWidth="1px"
                                  color={statusValidade.color}
                                  bg={statusValidade.bg}
                                  borderColor={statusValidade.borderColor}
                                >
                                  {statusValidade.status}
                                </Badge>
                              )}
                            </VStack>
                          ) : (
                            <Text as="span" fontSize="xs" color="fg.muted">
                              N/A
                            </Text>
                          )}
                        </Table.Cell>

                        <Table.Cell px="5" py="3.5" textAlign="right" borderColor="border.subtle">
                          <Flex align="baseline" justify="flex-end" gap="1.5">
                            <Text
                              as="span"
                              fontSize="md"
                              fontWeight="bold"
                              color={saldo.quantidade <= 0 ? 'rose.500' : 'fg.primary'}
                            >
                              {Number(saldo.quantidade).toLocaleString('pt-BR', {
                                maximumFractionDigits: 2,
                              })}
                            </Text>
                            <Text as="span" fontSize="xs" fontWeight="medium" color="fg.muted">
                              {saldo.produto?.unidade?.sigla || saldo.produto?.unidade_nome}
                            </Text>
                          </Flex>
                        </Table.Cell>

                        <Table.Cell px="5" py="3.5" textAlign="right" borderColor="border.subtle">
                          {saldo.lote && saldo.quantidade > 0 && (
                            <IconButton
                              type="button"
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
                              aria-label="Descartar Saldo do Lote (Perda)"
                              title="Descartar Saldo do Lote (Perda)"
                              variant="ghost"
                              size="sm"
                              color="fg.muted"
                              rounded="xl"
                              _hover={{
                                color: { base: 'rose.600', _dark: 'rose.400' },
                                bg: { base: 'rose.50', _dark: 'rose.950/20' },
                              }}
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
                            </IconButton>
                          )}
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && (
            <Box
              px="5"
              py="3.5"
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
