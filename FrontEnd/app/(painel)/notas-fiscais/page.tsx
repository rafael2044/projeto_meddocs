'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Link as ChakraLink,
  Portal,
  Select,
  SimpleGrid,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { NotaFiscalFormModal } from '@/components/financeiro/NotaFiscalFormModal';
import { notaFiscalService } from '@/services/financeiroDocumentoService';
import { NotaFiscal, StatusNotaFiscal } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';

const PAGE_SIZE = 20;

const statusCollection = createListCollection({
  items: [
    { value: '', label: 'Todos os status' },
    { value: 'PENDENTE', label: 'Pendente' },
    { value: 'RECEBIDA', label: 'Recebida' },
    { value: 'PAGA', label: 'Paga' },
    { value: 'CANCELADA', label: 'Cancelada' },
  ],
});

const statusColor: Record<StatusNotaFiscal, { base: string; _dark: string }> = {
  PENDENTE: { base: 'amber.700', _dark: 'amber.400' },
  RECEBIDA: { base: 'blue.700', _dark: 'blue.400' },
  PAGA: { base: 'emerald.700', _dark: 'emerald.400' },
  CANCELADA: { base: 'fg.muted', _dark: 'fg.muted' },
};

const statusDot: Record<StatusNotaFiscal, string> = {
  PENDENTE: '#D97706',
  RECEBIDA: '#2563EB',
  PAGA: '#10B981',
  CANCELADA: '#94A3B8',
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

  const resetarPagina = useCallback(() => setPagina(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const response = await notaFiscalService.list({
        busca: busca || undefined,
        status: status || undefined,
        pagina,
        limit: PAGE_SIZE,
        ordering: ordering || undefined,
      });
      setNotas(response.dados);
      setTotal(response.total);
      setTotalPaginas(response.total_paginas || 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as notas fiscais.'));
    } finally {
      setLoading(false);
    }
  }, [busca, status, pagina, ordering]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  function limparFiltros() {
    setBusca('');
    setStatus('');
    setPagina(1);
  }

  const resumoPagina = useMemo(() => {
    const pendentes = notas.filter((n) => n.status === 'PENDENTE').length;
    const pagas = notas.filter((n) => n.status === 'PAGA').length;
    const valorTotal = notas.reduce((acc, n) => acc + Number(n.valor_total || 0), 0);
    return { pendentes, pagas, valorTotal };
  }, [notas]);

  const temFiltrosAtivos = Boolean(busca || status);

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

  const kpis: { id: string; statusValue?: string; label: string; valor: string; nota: string }[] = [
    {
      id: 'todos',
      statusValue: '',
      label: '01 / TOTAL',
      valor: String(total).padStart(2, '0'),
      nota: 'Documentos encontrados',
    },
    {
      id: 'PENDENTE',
      statusValue: 'PENDENTE',
      label: '02 / PENDENTES',
      valor: String(resumoPagina.pendentes).padStart(2, '0'),
      nota: 'Nesta página',
    },
    {
      id: 'PAGA',
      statusValue: 'PAGA',
      label: '03 / PAGAS',
      valor: String(resumoPagina.pagas).padStart(2, '0'),
      nota: 'Nesta página',
    },
    {
      id: 'valor',
      label: '04 / VALOR NA PÁGINA',
      valor: resumoPagina.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      nota: 'Soma dos itens exibidos',
    },
  ];

  return (
    <ProtectedRoute permission="nota_fiscal:pagina">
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
              DOCUMENTOS FISCAIS • MEDDOCS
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
              Notas Fiscais
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="nota_fiscal:criar">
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
                onClick={() => setOpen(true)}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Nova Nota Fiscal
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
          {kpis.map((m, idx) => {
            const clickable = m.statusValue !== undefined;
            const active = clickable && status === m.statusValue;

            if (!clickable) {
              return (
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
                    fontSize={{ base: 'lg', md: 'xl' }}
                    fontWeight="700"
                    color={swissFgPrimary}
                    mt={1}
                    fontVariantNumeric="tabular-nums"
                    truncate
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                  >
                    {m.valor}
                  </Text>
                  <Text fontSize="11px" color={swissFgMuted}>
                    {m.nota}
                  </Text>
                </Box>
              );
            }

            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => {
                  setStatus(m.statusValue!);
                  setPagina(1);
                }}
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
                  {m.valor}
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
          <Flex align="center" gap={2} flex={1} flexWrap="wrap" maxW="680px">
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
                value={busca}
                onChange={(event) => {
                  setBusca(event.target.value);
                  setPagina(1);
                }}
                placeholder="Número, fornecedor ou chave de acesso"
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
              {busca && (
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
                    setBusca('');
                    setPagina(1);
                  }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Box w={{ base: 'full', sm: '170px' }}>
              <Select.Root
                collection={statusCollection}
                value={[String(status ?? '')]}
                onValueChange={(details) => {
                  setStatus(details.value[0] ?? '');
                  setPagina(1);
                }}
                size="sm"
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
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Todos os status" truncate />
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
            </Box>

            {temFiltrosAtivos && (
              <Button
                type="button"
                size="xs"
                h="36px"
                px={3}
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontWeight="500"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={limparFiltros}
              >
                Limpar
              </Button>
            )}
          </Flex>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {notas.length} exibidos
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
              onClick={() => void load()}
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
              <TableSkeleton rows={10} cols={9} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center" role="alert">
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
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => void load()}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : notas.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma nota fiscal encontrada"
                description="Tente ajustar os filtros ou cadastre uma nova nota fiscal."
                icon={<Icon icon="lucide:receipt-text" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="ID" field="id" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="NOTA" field="numero" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="FORNECEDOR" field="emitente_nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="TIPO DE MATERIAL" field="tipo_material__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="EMISSÃO" field="data_emissao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VALOR TOTAL" field="valor_total" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="status" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader
                    px={4}
                    py={3}
                    fontSize="xs"
                    fontWeight="700"
                    color={swissFgMuted}
                    textAlign="center"
                  >
                    BOLETOS
                  </Table.ColumnHeader>
                  <Table.ColumnHeader
                    px={4}
                    py={3}
                    fontSize="xs"
                    fontWeight="700"
                    color={swissFgMuted}
                    textAlign="right"
                  >
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {notas.map((nota) => (
                  <Table.Row
                    key={nota.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={nota.status === 'CANCELADA' ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgMuted}
                      fontVariantNumeric="tabular-nums"
                    >
                      #{nota.id}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgPrimary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {nota.numero}
                      {nota.serie && (
                        <Text as="span" fontWeight="400" color={swissFgMuted}>
                          {' '}
                          / {nota.serie}
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text maxW="56" truncate fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {nota.emitente_nome}
                      </Text>
                      <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} fontVariantNumeric="tabular-nums">
                        {nota.emitente_cnpj_cpf || 'Documento não informado'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                      {nota.tipo_material?.nome || '—'}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      color={swissFgSecondary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {new Date(`${nota.data_emissao}T00:00:00`).toLocaleDateString('pt-BR')}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="700"
                      color={swissFgPrimary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {Number(nota.valor_total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box w={2} h={2} rounded="full" bg={statusDot[nota.status]} flexShrink={0} />
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={statusColor[nota.status]}
                        >
                          {nota.status}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      textAlign="center"
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgSecondary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {nota.quantidade_boletos}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <ChakraLink
                        asChild
                        fontSize="xs"
                        fontWeight="600"
                        color={swissFgPrimary}
                        textDecoration="underline"
                        textUnderlineOffset="3px"
                        _hover={{ color: swissAccent }}
                        title="Abrir nota fiscal"
                      >
                        <Link href={`/notas-fiscais/${nota.id}`}>Detalhes</Link>
                      </ChakraLink>
                    </Table.Cell>
                  </Table.Row>
                ))}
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
              paginaAtual={pagina}
              totalPaginas={totalPaginas}
              totalRegistros={total}
              onPageChange={setPagina}
            />
          </Box>
        )}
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
