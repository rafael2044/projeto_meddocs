'use client';

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
  FileUpload,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { ContaPagarFormModal } from '@/components/financeiro/ContaPagarFormModal';
import { EstornoPagamentoModal } from '@/components/financeiro/EstornoPagamentoModal';
import { contaPagarService } from '@/services/contaPagarService';
import { AuxiliaresFinanceiros, ContaPagar, PagamentoConta, StatusContaPagar } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

const PAGE_SIZE = 20;
const money = (value: number) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const statusIndicator: Record<
  StatusContaPagar,
  { label: string; dot: string; color: { base: string; _dark: string } }
> = {
  RASCUNHO: { label: 'RASCUNHO', dot: '#64748B', color: { base: 'slate.600', _dark: 'slate.400' } },
  PENDENTE: { label: 'PENDENTE', dot: '#D97706', color: { base: 'amber.700', _dark: 'amber.400' } },
  PARCIALMENTE_PAGA: { label: 'PARCIAL', dot: '#2563EB', color: { base: 'blue.700', _dark: 'blue.400' } },
  PAGA: { label: 'PAGA', dot: '#10B981', color: { base: 'emerald.700', _dark: 'emerald.400' } },
  CANCELADA: { label: 'CANCELADA', dot: '#E11D48', color: { base: 'rose.600', _dark: 'rose.400' } },
};

const latestReceipt = (payments: PagamentoConta[]) =>
  [...payments].sort((a, b) => b.id - a.id).find((payment) => !payment.estornado && payment.comprovante_nome_original);

async function printReceipt(contaId: number, pagamento: PagamentoConta) {
  try {
    await contaPagarService.printPaymentReceipt(contaId, pagamento.id);
  } catch (error) {
    toast.error(getApiErrorMessage(error, 'Não foi possível imprimir o comprovante.'));
  }
}

const modalInputProps = {
  w: 'full',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.surface',
  px: 3.5,
  py: 2.5,
  fontSize: 'sm',
  fontWeight: 'medium',
  color: 'fg.primary',
  _focus: { borderColor: 'brand.500' },
};

export default function ContasPagarPage() {
  const [contas, setContas] = useState<ContaPagar[]>([]);
  const [aux, setAux] = useState<AuxiliaresFinanceiros>({ categorias: [], centros_custo: [] });
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [competencia, setCompetencia] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [centroCustoId, setCentroCustoId] = useState('');
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ContaPagar | null>(null);
  const [paying, setPaying] = useState<ContaPagar | null>(null);
  const [history, setHistory] = useState<ContaPagar | null>(null);
  const [correcting, setCorrecting] = useState<{ conta: ContaPagar; pagamento: PagamentoConta } | null>(null);
  const [reversing, setReversing] = useState<{ conta: ContaPagar; pagamento: PagamentoConta } | null>(null);

  const resetarPagina = useCallback(() => setPagina(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const response = await contaPagarService.list({
        busca: busca || undefined,
        status: status || undefined,
        competencia: competencia ? `${competencia}-01` : undefined,
        categoria_id: categoriaId || undefined,
        centro_custo_id: centroCustoId || undefined,
        skip: (pagina - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        ordering: ordering || undefined,
      });
      setContas(response.dados);
      setTotal(response.total);
      setTotalPaginas(response.total_paginas || 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as contas.'));
    } finally {
      setLoading(false);
    }
  }, [busca, status, competencia, categoriaId, centroCustoId, pagina, ordering]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    void contaPagarService
      .auxiliaries()
      .then(setAux)
      .catch(() => toast.error('Não foi possível carregar os filtros financeiros.'));
  }, []);

  async function cancelAccount(conta: ContaPagar) {
    if (!window.confirm(`Cancelar a conta "${conta.descricao}"?`)) return;
    try {
      await contaPagarService.cancel(conta.id);
      toast.success('Conta cancelada!');
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível cancelar a conta.'));
    }
  }

  async function deleteAccount(conta: ContaPagar) {
    if (!window.confirm(`Excluir definitivamente a conta "${conta.descricao}"?`)) return;
    try {
      await contaPagarService.remove(conta.id);
      toast.success('Conta excluída!');
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir a conta.'));
    }
  }

  const resumo = useMemo(() => {
    const valorLiquido = contas.reduce((acc, c) => acc + Number(c.valor_liquido || 0), 0);
    const valorPago = contas.reduce((acc, c) => acc + Number(c.valor_pago || 0), 0);
    const saldoAberto = contas.reduce((acc, c) => acc + Number(c.saldo_aberto || 0), 0);
    const pendentes = contas.filter((c) => ['PENDENTE', 'PARCIALMENTE_PAGA'].includes(c.status)).length;
    return { valorLiquido, valorPago, saldoAberto, pendentes };
  }, [contas]);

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

  const kpis: {
    id: string;
    label: string;
    valor: string;
    nota: string;
    statusTarget?: string;
    valueColor?: string | { base: string; _dark: string };
  }[] = [
    {
      id: 'total',
      label: '01 / TOTAL',
      valor: String(total).padStart(2, '0'),
      nota: 'Obrigações no filtro',
      statusTarget: '',
    },
    {
      id: 'liquido',
      label: '02 / VALOR LÍQUIDO',
      valor: money(resumo.valorLiquido),
      nota: 'Consolidado na página',
    },
    {
      id: 'pago',
      label: '03 / TOTAL PAGO',
      valor: money(resumo.valorPago),
      nota: 'Liquidado na página',
      statusTarget: 'PAGA',
      valueColor: { base: 'emerald.700', _dark: 'emerald.400' },
    },
    {
      id: 'aberto',
      label: '04 / SALDO ABERTO',
      valor: money(resumo.saldoAberto),
      nota: `${resumo.pendentes} em aberto na página`,
      statusTarget: 'PENDENTE',
      valueColor: { base: 'amber.700', _dark: 'amber.400' },
    },
  ];

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os status' },
          { value: 'PENDENTE', label: 'Pendente' },
          { value: 'PARCIALMENTE_PAGA', label: 'Parcialmente paga' },
          { value: 'PAGA', label: 'Paga' },
          { value: 'CANCELADA', label: 'Cancelada' },
        ],
      }),
    [],
  );

  const categoriaCollection = useMemo(
    () =>
      createListCollection({
        items: [{ value: '', label: 'Todas categorias' }, ...aux.categorias.map((x) => ({ value: String(x.id), label: String(x.nome) }))],
      }),
    [aux.categorias],
  );

  const centroCustoCollection = useMemo(
    () =>
      createListCollection({
        items: [{ value: '', label: 'Todos os centros' }, ...aux.centros_custo.map((x) => ({ value: String(x.id), label: String(x.nome) }))],
      }),
    [aux.centros_custo],
  );

  const temFiltros = Boolean(busca || status || competencia || categoriaId || centroCustoId);

  return (
    <ProtectedRoute permission="conta_pagar:pagina">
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
              GESTÃO FINANCEIRA • MEDDOCS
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
              Contas a Pagar
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="conta_pagar:criar">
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
                onClick={() => setCreating(true)}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Nova Conta
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 2, md: 4 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => {
            const interactive = m.statusTarget !== undefined;
            const active = interactive && status === m.statusTarget;
            return (
              <chakra.button
                key={m.id}
                type="button"
                disabled={!interactive}
                onClick={() => {
                  if (m.statusTarget !== undefined) {
                    setStatus(m.statusTarget);
                    setPagina(1);
                  }
                }}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
                borderColor={swissBorder}
                position="relative"
                cursor={interactive ? 'pointer' : 'default'}
                transition="background-color 0.15s ease"
                _hover={interactive ? { bg: active ? swissActiveBg : swissHover } : undefined}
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
                  fontSize={{ base: 'lg', md: 'xl' }}
                  fontWeight="700"
                  color={m.valueColor ?? swissFgPrimary}
                  mt={0.5}
                  fontVariantNumeric="tabular-nums"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                  truncate
                >
                  {m.valor}
                </Text>
                <Text fontSize="11px" color={swissFgMuted} truncate>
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
          direction={{ base: 'column', xl: 'row' }}
          align={{ base: 'stretch', xl: 'center' }}
          justify="space-between"
          gap={2.5}
          flexShrink={0}
        >
          <Grid
            flex={1}
            gap={2}
            templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'minmax(180px, 1.5fr) repeat(4, minmax(125px, 1fr))' }}
            alignItems="center"
          >
            <Box position="relative">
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
                onChange={(e) => {
                  setBusca(e.target.value);
                  setPagina(1);
                }}
                placeholder="Descrição ou documento..."
                h="34px"
                pl={9}
                pr={busca ? 7 : 3}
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

            <Select.Root
              collection={statusCollection}
              value={[String(status ?? '')]}
              onValueChange={(details) => {
                setStatus(details.value[0] ?? '');
                setPagina(1);
              }}
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger h="34px" minH="34px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="xs" color={swissFgPrimary} cursor="pointer">
                  <Select.ValueText placeholder="Todos os status" truncate />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxW="min(360px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                    {statusCollection.items.map((item) => (
                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: swissActiveBg, color: swissAccent }}>
                        <Select.ItemText>{item.label}</Select.ItemText>
                        <Select.ItemIndicator color={swissAccent} />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>

            <Input
              type="month"
              value={competencia}
              onChange={(e) => {
                setCompetencia(e.target.value);
                setPagina(1);
              }}
              aria-label="Competência"
              title="Competência"
              h="34px"
              px={2.5}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              color={swissFgPrimary}
              fontSize="xs"
              fontFamily="mono"
              _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
            />

            <Select.Root
              collection={categoriaCollection}
              value={[String(categoriaId ?? '')]}
              onValueChange={(details) => {
                setCategoriaId(details.value[0] ?? '');
                setPagina(1);
              }}
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger h="34px" minH="34px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="xs" color={swissFgPrimary} cursor="pointer">
                  <Select.ValueText placeholder="Todas categorias" truncate />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxW="min(360px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                    {categoriaCollection.items.map((item) => (
                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: swissActiveBg, color: swissAccent }}>
                        <Select.ItemText>{item.label}</Select.ItemText>
                        <Select.ItemIndicator color={swissAccent} />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>

            <Select.Root
              collection={centroCustoCollection}
              value={[String(centroCustoId ?? '')]}
              onValueChange={(details) => {
                setCentroCustoId(details.value[0] ?? '');
                setPagina(1);
              }}
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger h="34px" minH="34px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="xs" color={swissFgPrimary} cursor="pointer">
                  <Select.ValueText placeholder="Todos os centros" truncate />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxW="min(360px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                    {centroCustoCollection.items.map((item) => (
                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: swissActiveBg, color: swissAccent }}>
                        <Select.ItemText>{item.label}</Select.ItemText>
                        <Select.ItemIndicator color={swissAccent} />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>
          </Grid>

          <HStack gap={2} justify={{ base: 'flex-end', xl: 'flex-end' }} flexShrink={0}>
            {temFiltros && (
              <Button
                type="button"
                size="xs"
                h="34px"
                px={3}
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={() => {
                  setBusca('');
                  setStatus('');
                  setCompetencia('');
                  setCategoriaId('');
                  setCentroCustoId('');
                  setPagina(1);
                }}
              >
                <Icon icon="lucide:rotate-ccw" width={13} height={13} />
                Limpar
              </Button>
            )}
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} whiteSpace="nowrap">
              {contas.length} exibidos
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
              <TableSkeleton rows={10} cols={10} />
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
                onClick={() => void load()}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : !contas.length ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma conta encontrada"
                description="Cadastre a primeira obrigação financeira da clínica ou ajuste os filtros."
                icon={<Icon icon="lucide:circle-dollar-sign" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="DESCRIÇÃO" field="descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="BENEFICIÁRIO" field="beneficiario_nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CATEGORIA" field="categoria__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CENTRO DE CUSTO" field="centro_custo__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VENCIMENTO" field="data_vencimento" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VALOR" field="valor_liquido" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PAGO" field="valor_pago" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SALDO" field="saldo_aberto" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="status" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {contas.map((conta) => {
                  const comprovante = latestReceipt(conta.pagamentos);
                  const st = statusIndicator[conta.status];
                  return (
                    <Table.Row
                      key={conta.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      opacity={conta.status === 'CANCELADA' ? 0.65 : 1}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <Text maxW="64" truncate fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {conta.descricao}
                        </Text>
                        <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                          {conta.numero_documento || `Conta #${conta.id}`}
                          {conta.total_parcelas ? ` · ${conta.parcela_numero}/${conta.total_parcelas}` : ''}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text maxW="52" truncate fontSize="sm" color={swissFgPrimary}>
                          {conta.profissional?.nome || conta.beneficiario_nome || 'Fornecedor vinculado'}
                        </Text>
                        <Text fontSize="10px" fontFamily="mono" letterSpacing="0.06em" color={swissFgMuted}>
                          {conta.tipo_beneficiario?.replace('_', ' ')}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                        {conta.categoria.nome}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="xs" color={swissFgSecondary}>
                          {conta.rateios?.length > 1 ? `${conta.rateios.length} centros` : conta.centro_custo.nome}
                        </Text>
                        {conta.rateios?.length > 1 && (
                          <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={swissAccent} letterSpacing="0.06em">
                            RATEADA
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell
                        px={4}
                        py={3.5}
                        fontSize="xs"
                        color={swissFgSecondary}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        {new Date(`${conta.data_vencimento}T00:00:00`).toLocaleDateString('pt-BR')}
                      </Table.Cell>

                      <Table.Cell
                        px={4}
                        py={3.5}
                        fontSize="xs"
                        fontWeight="700"
                        color={swissFgPrimary}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        {money(conta.valor_liquido)}
                      </Table.Cell>

                      <Table.Cell
                        px={4}
                        py={3.5}
                        fontSize="xs"
                        fontWeight="600"
                        color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        {money(conta.valor_pago)}
                      </Table.Cell>

                      <Table.Cell
                        px={4}
                        py={3.5}
                        fontSize="xs"
                        fontWeight="700"
                        color={{ base: 'amber.700', _dark: 'amber.400' }}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        {money(conta.saldo_aberto)}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2}>
                          <Box w={2} h={2} rounded="full" bg={st.dot} flexShrink={0} />
                          <Text
                            fontSize="11px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            color={st.color}
                          >
                            {st.label}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={2}>
                          {!['PAGA', 'CANCELADA'].includes(conta.status) && (
                            <Can permission="conta_pagar:pagar">
                              <Button
                                type="button"
                                size="2xs"
                                h="26px"
                                px={2.5}
                                rounded="sm"
                                bg={{ base: 'emerald.600', _dark: 'emerald.500' }}
                                color="white"
                                fontSize="xs"
                                fontWeight="600"
                                cursor="pointer"
                                _hover={{ bg: { base: 'emerald.700', _dark: 'emerald.400' } }}
                                onClick={() => setPaying(conta)}
                              >
                                <Icon icon="lucide:badge-dollar-sign" width={13} height={13} />
                                Pagar
                              </Button>
                            </Can>
                          )}
                          {comprovante && (
                            <Can permission="conta_pagar:ler">
                              <Button
                                type="button"
                                size="2xs"
                                h="26px"
                                px={2.5}
                                rounded="sm"
                                bg="transparent"
                                borderWidth="1px"
                                borderColor={swissBorder}
                                color={swissFgPrimary}
                                fontSize="xs"
                                fontWeight="600"
                                cursor="pointer"
                                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                                onClick={() => void printReceipt(conta.id, comprovante)}
                                title={`Imprimir ${comprovante.comprovante_nome_original}`}
                              >
                                <Icon icon="lucide:printer" width={13} height={13} />
                                Imprimir
                              </Button>
                            </Can>
                          )}
                          {conta.pagamentos.length > 0 && (
                            <IconButton
                              type="button"
                              onClick={() => setHistory(conta)}
                              title="Histórico de pagamentos"
                              aria-label="Histórico de pagamentos"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              color={swissFgSecondary}
                              cursor="pointer"
                              _hover={{ bg: swissSubtle, color: swissFgPrimary }}
                            >
                              <Icon icon="lucide:history" width={15} height={15} />
                            </IconButton>
                          )}
                          <Can permission="conta_pagar:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => setEditing(conta)}
                              title="Editar conta"
                              aria-label="Editar conta"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              color={swissFgSecondary}
                              cursor="pointer"
                              _hover={{ bg: swissSubtle, color: swissFgPrimary }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                          </Can>
                          {!['PAGA', 'PARCIALMENTE_PAGA', 'CANCELADA'].includes(conta.status) && (
                            <Can permission="conta_pagar:cancelar">
                              <IconButton
                                type="button"
                                onClick={() => void cancelAccount(conta)}
                                title="Cancelar conta"
                                aria-label="Cancelar conta"
                                variant="ghost"
                                size="xs"
                                rounded="sm"
                                color={{ base: 'amber.700', _dark: 'amber.400' }}
                                cursor="pointer"
                                _hover={{ bg: swissSubtle }}
                              >
                                <Icon icon="lucide:ban" width={15} height={15} />
                              </IconButton>
                            </Can>
                          )}
                          {['RASCUNHO', 'CANCELADA'].includes(conta.status) && (
                            <Can permission="conta_pagar:cancelar">
                              <IconButton
                                type="button"
                                onClick={() => void deleteAccount(conta)}
                                title="Excluir conta"
                                aria-label="Excluir conta"
                                variant="ghost"
                                size="xs"
                                rounded="sm"
                                color={swissDanger}
                                cursor="pointer"
                                _hover={{ bg: swissSubtle }}
                              >
                                <Icon icon="lucide:trash-2" width={15} height={15} />
                              </IconButton>
                            </Can>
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
              paginaAtual={pagina}
              totalPaginas={totalPaginas}
              totalRegistros={total}
              onPageChange={setPagina}
            />
          </Box>
        )}
      </Flex>

      <ContaPagarFormModal open={creating} onClose={() => setCreating(false)} onSaved={load} />
      <ContaPagarFormModal open={Boolean(editing)} conta={editing} onClose={() => setEditing(null)} onSaved={load} />
      <PagamentoForm conta={paying} onClose={() => setPaying(null)} onSaved={load} />
      <PagamentoForm
        conta={correcting?.conta || null}
        pagamento={correcting?.pagamento}
        onClose={() => setCorrecting(null)}
        onSaved={async () => {
          setCorrecting(null);
          await load();
        }}
      />
      <HistoricoPagamentos
        conta={history}
        onClose={() => setHistory(null)}
        onCorrect={(pagamento) => {
          if (history) setCorrecting({ conta: history, pagamento });
          setHistory(null);
        }}
        onReverse={(pagamento) => {
          if (history) setReversing({ conta: history, pagamento });
          setHistory(null);
        }}
      />
      <EstornoPagamentoModal
        conta={reversing?.conta || null}
        pagamento={reversing?.pagamento || null}
        onClose={() => setReversing(null)}
        onReversed={(conta) => {
          setReversing(null);
          setHistory(conta);
          void load();
        }}
      />
    </ProtectedRoute>
  );
}

function PagamentoForm({
  conta,
  pagamento,
  onClose,
  onSaved,
}: {
  conta: ContaPagar | null;
  pagamento?: PagamentoConta;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  if (!conta) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const f = new FormData(event.currentTarget);
    const file = f.get('comprovante');
    const payload = {
      data_pagamento: String(f.get('data_pagamento')),
      valor: Number(f.get('valor')),
      forma_pagamento: String(f.get('forma_pagamento')),
      conta_bancaria: String(f.get('conta_bancaria') || '') || undefined,
      numero_transacao: String(f.get('numero_transacao') || '') || undefined,
      observacoes: String(f.get('observacoes') || '') || undefined,
      ...(pagamento ? { motivo: String(f.get('motivo')) } : {}),
    };
    try {
      if (pagamento) {
        await contaPagarService.correctPayment(
          conta!.id,
          pagamento.id,
          payload,
          file instanceof File && file.size ? file : undefined,
        );
      } else {
        await contaPagarService.pay(conta!.id, payload, file instanceof File && file.size ? file : undefined);
      }
      toast.success(pagamento ? 'Pagamento corrigido e histórico preservado!' : 'Pagamento registrado!');
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, pagamento ? 'Erro ao corrigir pagamento.' : 'Erro ao registrar pagamento.'),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={pagamento ? 'Corrigir pagamento' : 'Registrar pagamento'}
      subtitle={`${conta.descricao} · ${pagamento ? 'o lançamento original será estornado' : `saldo ${money(conta.saldo_aberto)}`}`}
      onClose={onClose}
    >
      <chakra.form key={pagamento?.id || 'novo'} id="pagamento-form" onSubmit={submit}>
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
          <Field label="Data do pagamento *">
            <Input
              required
              name="data_pagamento"
              type="date"
              defaultValue={pagamento?.data_pagamento || new Date().toISOString().slice(0, 10)}
              {...modalInputProps}
            />
          </Field>
          <Field label="Valor pago *">
            <Input
              required
              name="valor"
              type="number"
              min="0.01"
              max={pagamento ? conta.saldo_aberto + pagamento.valor : conta.saldo_aberto}
              step="0.01"
              defaultValue={pagamento?.valor || conta.saldo_aberto}
              {...modalInputProps}
            />
          </Field>
          <Field label="Forma de pagamento *">
            {(() => {
              const _col4 = createListCollection({ items: [{ value: "PIX", label: "Pix" }, { value: "BOLETO", label: "Boleto" }, { value: "TRANSFERENCIA", label: "Transferência" }, { value: "DINHEIRO", label: "Dinheiro" }, { value: "CARTAO", label: "Cartão" }, { value: "DEBITO_AUTOMATICO", label: "Débito automático" }] });
              return (
                <Select.Root collection={_col4} name="forma_pagamento" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                      <Select.ValueText placeholder='Selecione...' truncate />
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
          </Field>
          <Field label="Conta bancária (opcional)">
            <Input name="conta_bancaria" defaultValue={pagamento?.conta_bancaria} {...modalInputProps} />
          </Field>
          <Field label="Número da transação (opcional)">
            <Input name="numero_transacao" defaultValue={pagamento?.numero_transacao} {...modalInputProps} />
          </Field>
          <Field label="Comprovante (opcional)">
            <FileUpload.Root
              name="comprovante"
              maxFiles={1}
              accept={['application/pdf', 'image/jpeg', 'image/png', 'image/webp']}
            >
              <FileUpload.HiddenInput />
              <FileUpload.Trigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  w="full"
                  justifyContent="flex-start"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.primary"
                  fontWeight="medium"
                >
                  <Icon icon="lucide:upload" width={15} height={15} />
                  Selecionar comprovante
                </Button>
              </FileUpload.Trigger>
              <FileUpload.List showSize clearable />
            </FileUpload.Root>
          </Field>
          <GridItem colSpan={{ base: 1, sm: 2 }}>
            <Field label="Observações (opcional)">
              <Textarea name="observacoes" defaultValue={pagamento?.observacoes} {...modalInputProps} />
            </Field>
          </GridItem>
          {pagamento && (
            <GridItem colSpan={{ base: 1, sm: 2 }}>
              <Field label="Motivo da correção *">
                <Textarea required minLength={3} name="motivo" {...modalInputProps} />
              </Field>
            </GridItem>
          )}
        </SimpleGrid>
      </chakra.form>
      <Actions
        onClose={onClose}
        form="pagamento-form"
        saving={saving}
        label={pagamento ? 'Confirmar correção' : 'Confirmar pagamento'}
      />
    </Modal>
  );
}

function HistoricoPagamentos({
  conta,
  onClose,
  onCorrect,
  onReverse,
}: {
  conta: ContaPagar | null;
  onClose: () => void;
  onCorrect: (pagamento: PagamentoConta) => void;
  onReverse: (pagamento: PagamentoConta) => void;
}) {
  if (!conta) return null;
  return (
    <Modal
      title="Histórico de pagamentos"
      subtitle={`${conta.descricao} · pago ${money(conta.valor_pago)}`}
      onClose={onClose}
    >
      <Stack gap={3}>
        {[...conta.pagamentos]
          .sort((a, b) => b.id - a.id)
          .map((p) => (
            <Box
              key={p.id}
              rounded="xl"
              borderWidth="1px"
              p={4}
              opacity={p.estornado ? 0.75 : 1}
              borderColor={
                p.estornado
                  ? 'border.subtle'
                  : { base: 'emerald.200', _dark: 'emerald.800' }
              }
              bg={
                p.estornado
                  ? 'bg.subtle'
                  : { base: 'emerald.50/50', _dark: 'emerald.950/30' }
              }
            >
              <Flex direction={{ base: 'column', sm: 'row' }} justify="space-between" align={{ sm: 'center' }} gap={3}>
                <Box>
                  <HStack gap={2} wrap="wrap">
                    <Text
                      fontWeight="bold"
                      color="fg.primary"
                      fontVariantNumeric="tabular-nums"
                      textDecoration={p.estornado ? 'line-through' : undefined}
                    >
                      {money(p.valor)}
                    </Text>
                    <Badge
                      colorPalette={p.estornado ? 'slate' : 'emerald'}
                      variant="subtle"
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      borderWidth="1px"
                      borderColor={
                        p.estornado
                          ? 'border.subtle'
                          : { base: 'emerald.200', _dark: 'emerald.800' }
                      }
                    >
                      {p.estornado ? 'Estornado' : 'Confirmado'}
                    </Badge>
                    {p.pagamento_origem_id && (
                      <Text as="span" fontSize="xs" fontWeight="semibold" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        Correção do #{p.pagamento_origem_id}
                      </Text>
                    )}
                  </HStack>
                  <Text fontSize="xs" color="fg.muted" mt={1}>
                    {new Date(`${p.data_pagamento}T00:00:00`).toLocaleDateString('pt-BR')} ·{' '}
                    {p.forma_pagamento.replaceAll('_', ' ')}
                    {p.numero_transacao ? ` · ${p.numero_transacao}` : ''}
                  </Text>
                  {p.estornado && (
                    <Text mt={1} fontSize="xs" fontWeight="semibold" color={{ base: 'amber.700', _dark: 'amber.400' }}>
                      Motivo: {p.motivo_estorno}
                    </Text>
                  )}
                </Box>

                <Flex wrap="wrap" gap={2}>
                  {p.comprovante_nome_original && (
                    <Button
                      type="button"
                      size="xs"
                      variant="subtle"
                      colorPalette="violet"
                      onClick={() => void printReceipt(conta.id, p)}
                      rounded="lg"
                      borderWidth="1px"
                      borderColor={{ base: 'violet.200', _dark: 'violet.800' }}
                      px={3}
                      py={1.5}
                      h="auto"
                      fontSize="xs"
                      fontWeight="semibold"
                      gap={1.5}
                    >
                      <Icon icon="lucide:printer" width={14} height={14} />
                      Comprovante
                    </Button>
                  )}
                  {!p.estornado && (
                    <Can permission="conta_pagar:estornar">
                      <Button
                        type="button"
                        size="xs"
                        variant="subtle"
                        colorPalette="brand"
                        onClick={() => onCorrect(p)}
                        rounded="lg"
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                        px={3}
                        py={1.5}
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        gap={1.5}
                      >
                        <Icon icon="lucide:pencil" width={14} height={14} />
                        Corrigir
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        variant="subtle"
                        colorPalette="amber"
                        onClick={() => onReverse(p)}
                        rounded="lg"
                        borderWidth="1px"
                        borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                        px={3}
                        py={1.5}
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        gap={1.5}
                      >
                        <Icon icon="lucide:undo-2" width={14} height={14} />
                        Estornar
                      </Button>
                    </Can>
                  )}
                </Flex>
              </Flex>
            </Box>
          ))}
      </Stack>
    </Modal>
  );
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={200}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      p={4}
      backdropFilter="blur(4px)"
    >
      <Flex
        maxH="94vh"
        w="full"
        maxW="3xl"
        direction="column"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="2xl"
        color="fg.primary"
      >
        <Flex
          as="header"
          align="center"
          justify="space-between"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Box>
            <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="tight">
              {title}
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              {subtitle}
            </Text>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>
        <Box overflowY="auto" p={6}>
          {children}
        </Box>
      </Flex>
    </Flex>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <chakra.label display="block">
      <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
        {label}
      </Text>
      {children}
    </chakra.label>
  );
}

function Actions({
  onClose,
  form,
  saving,
  label,
}: {
  onClose: () => void;
  form: string;
  saving: boolean;
  label: string;
}) {
  return (
    <Flex mt={6} justify="flex-end" gap={3} borderTopWidth="1px" borderColor="border.subtle" pt={4}>
      <Button
        type="button"
        variant="outline"
        onClick={onClose}
        rounded="xl"
        borderColor="border.subtle"
        bg="bg.surface"
        px={4}
        py={2.5}
        h="auto"
        fontSize="sm"
        fontWeight="semibold"
        color="fg.secondary"
      >
        Cancelar
      </Button>
      <Button
        type="submit"
        form={form}
        disabled={saving}
        colorPalette="brand"
        rounded="xl"
        px={5}
        py={2.5}
        h="auto"
        fontSize="sm"
        fontWeight="semibold"
        shadow="sm"
      >
        {saving ? 'Salvando...' : label}
      </Button>
    </Flex>
  );
}
