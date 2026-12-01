'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  Heading,
  HStack,
  Input,
  Link as ChakraLink,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { NotaFiscalFormModal } from '@/components/financeiro/NotaFiscalFormModal';
import { notaFiscalService } from '@/services/financeiroDocumentoService';
import { NotaFiscal, StatusNotaFiscal } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';

const PAGE_SIZE = 20;

const statusPalette: Record<StatusNotaFiscal, string> = {
  PENDENTE: 'amber',
  RECEBIDA: 'blue',
  PAGA: 'emerald',
  CANCELADA: 'slate',
};

export default function NotasFiscaisPage() {
  const [notas, setNotas] = useState<NotaFiscal[]>([]);
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [open, setOpen] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const response = await notaFiscalService.list({
        busca: busca || undefined,
        status: status || undefined,
        pagina,
        limit: PAGE_SIZE,
      });
      setNotas(response.dados);
      setTotal(response.total);
      setTotalPaginas(response.total_paginas || 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as notas fiscais.'));
    } finally {
      setLoading(false);
    }
  }, [busca, status, pagina]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  function limparFiltros() {
    setBusca('');
    setStatus('');
    setPagina(1);
  }

  return (
    <ProtectedRoute permission="nota_fiscal:pagina">
      <Flex h="calc(100vh - 5.5rem)" minH={0} direction="column" gap={4} color="fg.primary">
        <Flex
          as="header"
          flexShrink={0}
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', sm: 'center' }}
          gap={3}
        >
          <Flex align="center" gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:receipt-text" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Notas Fiscais
              </Heading>
              <Text mt={0.5} fontSize="xs" color="fg.muted">
                Documentos fiscais e cobranças
              </Text>
            </Box>
          </Flex>

          <Can permission="nota_fiscal:criar">
            <Button
              type="button"
              size="sm"
              colorPalette="brand"
              bg="brand.600"
              color="white"
              h="38px"
              px={4}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              shadow="xs"
              cursor="pointer"
              _hover={{ bg: 'brand.700' }}
              onClick={() => setOpen(true)}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Nova Nota Fiscal
            </Button>
          </Can>
        </Flex>

        <Box
          flexShrink={0}
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          px={4}
          py={3}
          shadow="xs"
        >
          <Box>
            <Box display={{ base: 'block', md: 'none' }}>
              <chakra.button
                type="button"
                onClick={() => setShowMobileFilters((value) => !value)}
                display="flex"
                w="full"
                alignItems="center"
                justifyContent="space-between"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={4}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                shadow="xs"
                cursor="pointer"
              >
                <HStack gap={2} color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  <Icon icon="lucide:filter" width={16} height={16} />
                  <Text as="span">Filtros e busca</Text>
                </HStack>
                <Box
                  as="span"
                  display="inline-flex"
                  transition="transform 0.15s"
                  transform={showMobileFilters ? 'rotate(180deg)' : undefined}
                >
                  <Icon icon="lucide:chevron-down" width={16} height={16} />
                </Box>
              </chakra.button>
            </Box>

            <Grid
              display={{ base: showMobileFilters ? 'grid' : 'none', md: 'grid' }}
              mt={{ base: showMobileFilters ? 3 : 0, md: 0 }}
              templateColumns={{ base: '1fr', md: 'minmax(260px, 2fr) minmax(180px, 1fr) auto' }}
              alignItems="end"
              gap={3}
            >
              <chakra.label display="block">
                <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Buscar
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:search" width={16} height={16} />
                  </Box>
                  <Input
                    value={busca}
                    onChange={(event) => {
                      setBusca(event.target.value);
                      setPagina(1);
                    }}
                    placeholder="Número, fornecedor ou chave de acesso"
                    w="full"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    py={2.5}
                    pl={10}
                    pr={4}
                    fontSize="sm"
                    fontWeight="medium"
                    _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
                  />
                </Box>
              </chakra.label>

              <chakra.label display="block">
                <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Status
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todos os status" }, { value: "PENDENTE", label: "Pendente" }, { value: "RECEBIDA", label: "Recebida" }, { value: "PAGA", label: "Paga" }, { value: "CANCELADA", label: "Cancelada" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((status) ?? '')]} onValueChange={(details) => {
                      setStatus((details.value[0] ?? ''));
                      setPagina(1);
                    }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" fontWeight="medium" cursor="pointer">
                          <Select.ValueText placeholder="Todos os status" truncate />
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
              </chakra.label>

              <Button
                type="button"
                variant="outline"
                onClick={limparFiltros}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={4}
                py={2.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                gap={1.5}
                _hover={{ bg: 'bg.muted' }}
              >
                <Icon icon="lucide:rotate-ccw" width={14} height={14} />
                Limpar
              </Button>
            </Grid>
          </Box>
        </Box>

        <Flex
          flex="1"
          minH={0}
          direction="column"
          overflow="hidden"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          shadow="xs"
        >
          <Box w="full" flex="1" overflow="auto">
            {loading ? (
              <TableSkeleton rows={10} cols={8} />
            ) : erro ? (
              <Flex
                role="alert"
                m={5}
                align="center"
                gap={2}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                p={4}
                fontSize="sm"
                fontWeight="semibold"
                color={{ base: 'red.600', _dark: 'red.400' }}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:circle-alert" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </Flex>
            ) : notas.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma nota fiscal encontrada"
                  description="Tente ajustar os filtros ou cadastre uma nova nota fiscal."
                  icon={<Icon icon="lucide:receipt-text" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    {['ID', 'Nota', 'Fornecedor', 'Tipo de material', 'Emissão', 'Valor total', 'Status', 'Boletos', 'Ações'].map(
                      (label) => (
                        <Table.ColumnHeader
                          key={label}
                          px={5}
                          py={3.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.muted"
                          textTransform="none"
                        >
                          {label}
                        </Table.ColumnHeader>
                      ),
                    )}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {notas.map((nota) => {
                    const palette = statusPalette[nota.status];
                    return (
                      <Table.Row
                        key={nota.id}
                        transition="background 0.15s"
                        _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}
                      >
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.muted"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          #{nota.id}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          fontWeight="semibold"
                          color="fg.primary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {nota.numero}
                          {nota.serie && (
                            <Text as="span" fontWeight="normal" color="fg.muted">
                              {' '}
                              / {nota.serie}
                            </Text>
                          )}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Text maxW="56" truncate fontSize="sm" fontWeight="semibold" color="fg.primary">
                            {nota.emitente_nome}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                            {nota.emitente_cnpj_cpf || 'Documento não informado'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" borderColor="border.subtle">
                          {nota.tipo_material?.nome || '—'}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          color="fg.secondary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {new Date(`${nota.data_emissao}T00:00:00`).toLocaleDateString('pt-BR')}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          fontWeight="semibold"
                          color="fg.primary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {Number(nota.valor_total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Badge
                            colorPalette={palette}
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="semibold"
                            borderWidth="1px"
                            borderColor={{ base: `${palette}.200`, _dark: `${palette}.800` }}
                          >
                            {nota.status}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          textAlign="center"
                          fontSize="sm"
                          fontWeight="semibold"
                          color="fg.secondary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {nota.quantidade_boletos}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <ChakraLink
                            asChild
                            display="inline-flex"
                            rounded="lg"
                            p={2}
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            transition="colors 0.15s"
                            _hover={{ bg: { base: 'brand.50', _dark: 'brand.950' } }}
                            title="Abrir nota fiscal"
                          >
                            <Link href={`/notas-fiscais/${nota.id}`}>
                              <Icon icon="lucide:eye" width={16} height={16} />
                            </Link>
                          </ChakraLink>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && (
            <Box
              mt="auto"
              flexShrink={0}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              px={5}
              py={3.5}
            >
              <Pagination
                paginaAtual={pagina}
                totalPaginas={totalPaginas}
                totalRegistros={total}
                onPageChange={setPagina}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      <NotaFiscalFormModal
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setPagina(1);
          load();
        }}
      />
    </ProtectedRoute>
  );
}
