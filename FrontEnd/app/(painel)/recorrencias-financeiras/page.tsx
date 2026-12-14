'use client';

import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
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
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { BeneficiarioFinanceiroFormModal } from '@/components/financeiro/BeneficiarioFinanceiroFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, sortClientRows, useTableSort } from '@/components/SortableColumnHeader';
import { contaPagarService } from '@/services/contaPagarService';
import { beneficiarioFinanceiroService } from '@/services/beneficiarioFinanceiroService';
import { fornecedorService } from '@/services/fornecedorService';
import { profissionalService } from '@/services/profissionalService';
import {
  AlertaRecorrencia,
  AuxiliaresFinanceiros,
  ExecucaoRecorrencias,
  RecorrenciaCreate,
  RecorrenciaFinanceira,
  TipoBeneficiario,
} from '@/types/financeiro/contaPagar';
import { BeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';
import { Fornecedor } from '@/types/estoque/fornecedor';
import { Profissional } from '@/types/accounts/profissional';
import { getApiErrorMessage } from '@/utils/apiError';

const money = (value: number) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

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

export default function RecorrenciasFinanceirasPage() {
  const [regras, setRegras] = useState<RecorrenciaFinanceira[]>([]);
  const [alertas, setAlertas] = useState<AlertaRecorrencia[]>([]);
  const [execucoes, setExecucoes] = useState<ExecucaoRecorrencias[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<RecorrenciaFinanceira | null>(null);
  const [competencia, setCompetencia] = useState(new Date().toISOString().slice(0, 7));
  const [reativarCanceladas, setReativarCanceladas] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');

  const { ordering, toggleSort } = useTableSort();

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const [regrasCarregadas, alertasCarregados, execucoesCarregadas] = await Promise.all([
        contaPagarService.listRecurrences(),
        contaPagarService.listRecurrenceAlerts(),
        contaPagarService.listRecurrenceExecutions(5),
      ]);
      setRegras(regrasCarregadas);
      setAlertas(alertasCarregados);
      setExecucoes(execucoesCarregadas);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as recorrências.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const regrasFiltradas = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    return regras.filter(
      (r) =>
        (!termo ||
          r.descricao.toLocaleLowerCase('pt-BR').includes(termo) ||
          (r.beneficiario_nome || r.profissional?.nome || '').toLocaleLowerCase('pt-BR').includes(termo) ||
          r.categoria.nome.toLocaleLowerCase('pt-BR').includes(termo)) &&
        (!status || String(r.ativo) === status),
    );
  }, [regras, busca, status]);

  const regrasOrdenadas = useMemo(
    () => sortClientRows(regrasFiltradas, ordering),
    [regrasFiltradas, ordering],
  );

  const metricas = useMemo(() => {
    const ativasLista = regras.filter((r) => r.ativo);
    const ativas = ativasLista.length;
    const pausadas = regras.length - ativas;
    const valorAtivo = ativasLista.reduce((acc, r) => acc + Number(r.valor || 0), 0);
    return { ativas, pausadas, valorAtivo };
  }, [regras]);

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os status' },
          { value: 'true', label: 'Ativas' },
          { value: 'false', label: 'Pausadas' },
        ],
      }),
    [],
  );

  const ultimaExecucao = execucoes[0];
  const requerAtencao = alertas.length > 0 || Boolean(ultimaExecucao?.quantidade_falhas);

  async function gerar() {
    setGerando(true);
    try {
      const result = await contaPagarService.generateRecurrences(`${competencia}-01`, reativarCanceladas);
      const partes = [];
      if (result.contas_geradas) partes.push(`${result.contas_geradas} nova(s)`);
      if (result.contas_reativadas) partes.push(`${result.contas_reativadas} reativada(s)`);
      toast.success(partes.length ? `Contas processadas: ${partes.join(' e ')}.` : 'Nenhuma conta nova para gerar.');
      load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao gerar contas recorrentes.'));
    } finally {
      setGerando(false);
    }
  }

  async function toggle(regra: RecorrenciaFinanceira) {
    try {
      await contaPagarService.setRecurrenceStatus(regra.id, !regra.ativo);
      toast.success(regra.ativo ? 'Recorrência pausada.' : 'Recorrência ativada.');
      load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao alterar recorrência.'));
    }
  }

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
      id: 'todos',
      label: '01 / TOTAL',
      valor: String(regras.length).padStart(2, '0'),
      nota: 'Regras cadastradas',
      statusTarget: '',
    },
    {
      id: 'ativas',
      label: '02 / ATIVAS',
      valor: String(metricas.ativas).padStart(2, '0'),
      nota: 'Em geração periódica',
      statusTarget: 'true',
      valueColor: { base: 'emerald.700', _dark: 'emerald.400' },
    },
    {
      id: 'pausadas',
      label: '03 / PAUSADAS',
      valor: String(metricas.pausadas).padStart(2, '0'),
      nota: 'Suspensas temporariamente',
      statusTarget: 'false',
    },
    {
      id: 'valor',
      label: '04 / VALOR ATIVO',
      valor: money(metricas.valorAtivo),
      nota: 'Compromisso por ciclo',
    },
  ];

  const temFiltros = Boolean(busca || status);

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
          direction={{ base: 'column', xl: 'row' }}
          justify="space-between"
          align={{ base: 'flex-start', xl: 'flex-end' }}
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
              Despesas Recorrentes
            </Heading>
          </Box>

          <Flex
            w={{ base: 'full', xl: 'auto' }}
            align="center"
            gap={2}
            flexWrap="wrap"
          >
            <Input
              type="month"
              value={competencia}
              onChange={(e) => setCompetencia(e.target.value)}
              aria-label="Gerar até a competência"
              title="Gerar até a competência"
              w={{ base: 'full', sm: '148px' }}
              h="36px"
              px={2.5}
              rounded="sm"
              bg={swissSubtle}
              borderColor={swissBorder}
              color={swissFgPrimary}
              fontSize="xs"
              fontFamily="mono"
              _focus={{ bg: swissSurface, borderColor: swissBorderStrong, boxShadow: 'none' }}
            />

            <chakra.label
              display="inline-flex"
              h="36px"
              cursor="pointer"
              alignItems="center"
              gap={2}
              rounded="sm"
              borderWidth="1px"
              borderColor={swissBorder}
              bg={swissSubtle}
              px={3}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
            >
              <Checkbox.Root
                colorPalette="brand"
                size="sm"
                as="span"
                checked={Boolean(reativarCanceladas)}
                onCheckedChange={(details) => setReativarCanceladas(Boolean(details.checked))}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control cursor="pointer" />
              </Checkbox.Root>
              Reativar canceladas
            </chakra.label>

            <Can permission="conta_pagar:criar">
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
                disabled={gerando}
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={gerar}
              >
                <Box as="span" color={swissAccent} display="inline-flex">
                  <Icon icon="lucide:play" width={13} height={13} />
                </Box>
                {gerando ? 'Gerando...' : 'Gerar Contas'}
              </Button>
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
                onClick={() => setNovo(true)}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Nova Recorrência
              </Button>
            </Can>
          </Flex>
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
                  if (m.statusTarget !== undefined) setStatus(m.statusTarget);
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

        {/* Faixa de Status da Geração Automática e Alertas */}
        {(ultimaExecucao || alertas.length > 0) && (
          <Flex
            as="section"
            flexShrink={0}
            px={{ base: 5, md: 7 }}
            py={2.5}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            bg={
              requerAtencao
                ? { base: 'amber.50/70', _dark: 'amber.950/35' }
                : { base: 'emerald.50/60', _dark: 'emerald.950/25' }
            }
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={2}
          >
            <HStack gap={2.5} minW={0}>
              <Box
                w="3px"
                h="26px"
                bg={requerAtencao ? { base: 'amber.600', _dark: 'amber.400' } : { base: 'emerald.600', _dark: 'emerald.400' }}
                flexShrink={0}
              />
              <Box minW={0}>
                <Text fontSize="xs" fontWeight="700" color={swissFgPrimary}>
                  {requerAtencao
                    ? `${alertas.length} alerta(s) e ${ultimaExecucao?.quantidade_falhas || 0} falha(s) precisam de atenção`
                    : 'Geração automática em dia'}
                </Text>
                {ultimaExecucao && (
                  <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} truncate>
                    Última execução: {new Date(`${ultimaExecucao.data_referencia}T00:00:00`).toLocaleDateString('pt-BR')} ·{' '}
                    {ultimaExecucao.status.replaceAll('_', ' ')} · {ultimaExecucao.contas_geradas} gerada(s),{' '}
                    {ultimaExecucao.contas_reativadas} reativada(s)
                  </Text>
                )}
              </Box>
            </HStack>

            {alertas.length > 0 && (
              <Stack maxW="xl" gap={0.5}>
                {alertas.slice(0, 3).map((alerta, index) => (
                  <chakra.button
                    key={`${alerta.recorrencia_id}-${index}`}
                    type="button"
                    onClick={() => setEditando(regras.find((regra) => regra.id === alerta.recorrencia_id) || null)}
                    display="block"
                    w="full"
                    truncate
                    textAlign="left"
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="600"
                    color={{ base: 'amber.800', _dark: 'amber.300' }}
                    bg="transparent"
                    border="none"
                    cursor="pointer"
                    _hover={{ textDecoration: 'underline' }}
                  >
                    {alerta.descricao}: {alerta.mensagem}
                  </chakra.button>
                ))}
              </Stack>
            )}
          </Flex>
        )}

        {/* Barra de Busca e Filtros Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          direction={{ base: 'column', md: 'row' }}
          align={{ base: 'stretch', md: 'center' }}
          justify="space-between"
          gap={2.5}
          flexShrink={0}
        >
          <Grid
            flex={1}
            maxW={{ md: '620px' }}
            gap={2}
            templateColumns={{ base: '1fr', sm: 'minmax(200px, 2fr) minmax(150px, 1fr)' }}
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
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Filtrar por descrição, beneficiário ou categoria..."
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
                  onClick={() => setBusca('')}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Select.Root
              collection={statusCollection}
              value={[String(status ?? '')]}
              onValueChange={(details) => setStatus(details.value[0] ?? '')}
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
          </Grid>

          <HStack gap={2} justify="flex-end" flexShrink={0}>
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
                }}
              >
                <Icon icon="lucide:rotate-ccw" width={13} height={13} />
                Limpar
              </Button>
            )}
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} whiteSpace="nowrap">
              {regrasOrdenadas.length} exibidos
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
        <Box as="main" flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={10} cols={9} />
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
          ) : !regrasFiltradas.length ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma recorrência encontrada"
                description="Tente ajustar os filtros ou cadastre uma despesa recorrente."
                icon={<Icon icon="lucide:calendar-sync" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="ID" field="id" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="DESCRIÇÃO" field="descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="BENEFICIÁRIO" field="beneficiario_nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CLASSIFICAÇÃO" field="categoria__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VALOR" field="valor" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PERIODICIDADE" field="periodicidade_meses" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PRÓXIMA COMPETÊNCIA" field="proxima_competencia" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {regrasOrdenadas.map((regra) => (
                  <Table.Row
                    key={regra.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!regra.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgMuted}
                      fontVariantNumeric="tabular-nums"
                      style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                    >
                      #{regra.id}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text maxW="64" truncate fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {regra.descricao}
                      </Text>
                      <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                        {regra.data_fim ? `Até ${formatCompetencia(regra.data_fim)}` : 'Sem data final'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text maxW="56" truncate fontSize="sm" color={swissFgPrimary}>
                        {regra.profissional?.nome || regra.beneficiario_nome || 'Fornecedor vinculado'}
                      </Text>
                      <Text fontSize="10px" fontFamily="mono" letterSpacing="0.06em" color={swissFgMuted}>
                        {regra.tipo_beneficiario.replaceAll('_', ' ')}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        {regra.categoria.nome}
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted}>
                        {regra.centro_custo.nome}
                      </Text>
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
                      {money(regra.valor)}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="xs" color={swissFgSecondary}>
                        A cada {regra.periodicidade_meses} mês(es)
                      </Text>
                      <Text
                        fontSize="11px"
                        color={swissFgMuted}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        Venc. dia {String(regra.dia_vencimento).padStart(2, '0')}
                      </Text>
                      {regra.reativar_canceladas_automaticamente && (
                        <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={{ base: 'amber.700', _dark: 'amber.400' }} letterSpacing="0.06em">
                          REATIVA CANCELADAS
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
                      {formatCompetencia(regra.proxima_competencia)}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box w={2} h={2} rounded="full" bg={regra.ativo ? '#10B981' : swissDanger} flexShrink={0} />
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={regra.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissDanger}
                        >
                          {regra.ativo ? 'ATIVA' : 'PAUSADA'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={1.5}>
                        <Can permission="conta_pagar:atualizar">
                          <IconButton
                            type="button"
                            onClick={() => setEditando(regra)}
                            title="Editar recorrência"
                            aria-label="Editar recorrência"
                            variant="ghost"
                            size="xs"
                            rounded="sm"
                            color={swissFgSecondary}
                            cursor="pointer"
                            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
                          >
                            <Icon icon="lucide:pencil" width={15} height={15} />
                          </IconButton>
                          <IconButton
                            type="button"
                            onClick={() => toggle(regra)}
                            title={regra.ativo ? 'Pausar recorrência' : 'Ativar recorrência'}
                            aria-label={regra.ativo ? 'Pausar recorrência' : 'Ativar recorrência'}
                            variant="ghost"
                            size="xs"
                            rounded="sm"
                            color={regra.ativo ? { base: 'amber.700', _dark: 'amber.400' } : { base: 'emerald.700', _dark: 'emerald.400' }}
                            cursor="pointer"
                            _hover={{ bg: swissSubtle }}
                          >
                            <Icon icon={regra.ativo ? 'lucide:pause' : 'lucide:play'} width={15} height={15} />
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

        {/* Rodapé Fixo */}
        {!loading && !erro && (
          <Flex
            as="footer"
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            justify="space-between"
            align="center"
            flexShrink={0}
          >
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {regrasFiltradas.length} de {regras.length} recorrência(s)
            </Text>
          </Flex>
        )}
      </Flex>

      <RecorrenciaModal open={novo} onClose={() => setNovo(false)} onSaved={load} />
      <RecorrenciaModal
        open={Boolean(editando)}
        recorrencia={editando || undefined}
        onClose={() => setEditando(null)}
        onSaved={load}
      />
    </ProtectedRoute>
  );
}

function RecorrenciaModal({
  open,
  recorrencia,
  onClose,
  onSaved,
}: {
  open: boolean;
  recorrencia?: RecorrenciaFinanceira;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [aux, setAux] = useState<AuxiliaresFinanceiros>({ categorias: [], centros_custo: [] });
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [beneficiarios, setBeneficiarios] = useState<BeneficiarioFinanceiro[]>([]);
  const [beneficiarioId, setBeneficiarioId] = useState('');
  const [novoBeneficiario, setNovoBeneficiario] = useState(false);
  const [tipo, setTipo] = useState<TipoBeneficiario>(recorrencia?.tipo_beneficiario || 'OUTRO');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      Promise.all([
        contaPagarService.auxiliaries(),
        fornecedorService.lists(0, 500, undefined, undefined, true),
        profissionalService.listar(0, 100),
        beneficiarioFinanceiroService.list().catch(() => []),
      ])
        .then(([a, f, p, b]) => {
          setAux(a);
          setFornecedores(f.dados);
          setProfissionais(p.dados);
          setBeneficiarios(b);
          setBeneficiarioId(recorrencia?.beneficiario_id ? String(recorrencia.beneficiario_id) : '');
          setTipo(recorrencia?.tipo_beneficiario || 'OUTRO');
        })
        .catch((error) => toast.error(getApiErrorMessage(error, 'Erro ao carregar formulário.')));
    }
  }, [open, recorrencia]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const f = new FormData(event.currentTarget);
    const number = (key: string) => Number(f.get(key) || 0);
    const optional = (key: string) => String(f.get(key) || '') || undefined;
    const comum = {
      descricao: String(f.get('descricao')),
      tipo_beneficiario: tipo,
      beneficiario_id: ['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo)
        ? Number(beneficiarioId) || undefined
        : undefined,
      beneficiario_nome: ['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo)
        ? optional('beneficiario_nome')
        : undefined,
      beneficiario_documento: ['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo)
        ? optional('beneficiario_documento')
        : undefined,
      categoria_id: number('categoria_id'),
      centro_custo_id: number('centro_custo_id'),
      valor: number('valor'),
      periodicidade_meses: number('periodicidade_meses'),
      dia_vencimento: number('dia_vencimento'),
      reativar_canceladas_automaticamente: f.get('reativar_canceladas_automaticamente') === 'on',
      observacoes: optional('observacoes'),
    };
    try {
      if (recorrencia) {
        await contaPagarService.updateRecurrence(recorrencia.id, {
          ...comum,
          fornecedor_id: tipo === 'FORNECEDOR' ? number('fornecedor_id') : null,
          profissional_id: tipo === 'PROFISSIONAL' ? number('profissional_id') : null,
          data_fim: optional('data_fim') ? `${optional('data_fim')}-01` : null,
        });
      } else {
        const payload: RecorrenciaCreate = {
          ...comum,
          fornecedor_id: tipo === 'FORNECEDOR' ? number('fornecedor_id') || undefined : undefined,
          profissional_id: tipo === 'PROFISSIONAL' ? number('profissional_id') || undefined : undefined,
          data_inicio: `${String(f.get('data_inicio'))}-01`,
          data_fim: optional('data_fim') ? `${optional('data_fim')}-01` : undefined,
        };
        await contaPagarService.createRecurrence(payload);
      }
      toast.success(recorrencia ? 'Recorrência atualizada!' : 'Recorrência cadastrada!');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, recorrencia ? 'Erro ao atualizar recorrência.' : 'Erro ao cadastrar recorrência.'),
      );
    } finally {
      setSaving(false);
    }
  }

  const beneficiariosDoTipo = beneficiarios.filter((item) =>
    tipo === 'FUNCIONARIO'
      ? item.tipo === 'FUNCIONARIO'
      : tipo === 'ORGAO_PUBLICO'
        ? item.tipo === 'ORGAO_PUBLICO'
        : ['PRESTADOR', 'CONCESSIONARIA', 'OUTRO'].includes(item.tipo),
  );
  const beneficiarioSelecionado = beneficiarios.find((item) => item.id === Number(beneficiarioId));

  return (
    <>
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
                {recorrencia ? 'Editar despesa recorrente' : 'Nova despesa recorrente'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {recorrencia ? 'As mudanças valerão para contas futuras' : 'Geração periódica de contas'}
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
            {recorrencia && (
              <Box
                mb={4}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
                p={4}
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'amber.800', _dark: 'amber.200' }}
              >
                Contas já geradas não serão modificadas. A primeira competência permanece fixa para preservar o histórico.
              </Box>
            )}

            <chakra.form
              key={`${recorrencia?.id || 'nova'}-${aux.categorias.length}-${fornecedores.length}-${profissionais.length}`}
              id="recorrencia-form"
              onSubmit={submit}
            >
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Field label="Descrição *">
                  <Input required name="descricao" defaultValue={recorrencia?.descricao} {...modalInputProps} />
                </Field>

                <Field label="Tipo de beneficiário *">
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: "FORNECEDOR", label: "Fornecedor" }, { value: "PROFISSIONAL", label: "Profissional" }, { value: "FUNCIONARIO", label: "Funcionário" }, { value: "ORGAO_PUBLICO", label: "Órgão público" }, { value: "OUTRO", label: "Outro" }] });
                    return (
                      <Select.Root collection={_col2} value={String((tipo) ?? '') !== '' ? [String(tipo)] : []} onValueChange={(details) => setTipo((details.value[0] ?? '') as TipoBeneficiario)} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                            <Select.ValueText placeholder='Selecione...' truncate />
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
                </Field>

                {tipo === 'FORNECEDOR' && (
                  <Field label="Fornecedor *">
                    {(() => {
                      const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...fornecedores.map((x) => ({ value: String(x.id), label: String(x.razao_social) }))] });
                      return (
                        <Select.Root collection={_col3} name="fornecedor_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                              <Select.ValueText placeholder="Selecione..." truncate />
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
                  </Field>
                )}

                {tipo === 'PROFISSIONAL' && (
                  <Field label="Profissional *">
                    {(() => {
                      const _col4 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...profissionais.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
                      return (
                        <Select.Root collection={_col4} name="profissional_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                              <Select.ValueText placeholder="Selecione..." truncate />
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
                )}

                {['FUNCIONARIO', 'ORGAO_PUBLICO', 'OUTRO'].includes(tipo) && (
                  <>
                    <Field label="Beneficiário cadastrado (opcional)">
                      <Flex mb={1} justify="flex-end">
                        <Can permission="beneficiario_financeiro:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setNovoBeneficiario(true)}
                            display="inline-flex"
                            alignItems="center"
                            gap={1}
                            fontSize="xs"
                            fontWeight="semibold"
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline' }}
                          >
                            <Icon icon="lucide:plus" width={14} height={14} />
                            Novo
                          </chakra.button>
                        </Can>
                      </Flex>
                      {(() => {
                        const _col5 = createListCollection({ items: [{ value: '', label: "Despesa avulsa" }, ...beneficiariosDoTipo.map((item) => ({ value: String(item.id), label: String(item.nome) }))] });
                        return (
                          <Select.Root collection={_col5} value={[String((beneficiarioId) ?? '')]} onValueChange={(details) => setBeneficiarioId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                                <Select.ValueText placeholder="Despesa avulsa" truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col5.items.map((item) => (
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
                    <Box />
                    <Field label="Nome do beneficiário *">
                      <Input
                        key={`nome-${beneficiarioId}`}
                        required
                        name="beneficiario_nome"
                        defaultValue={beneficiarioSelecionado?.nome || recorrencia?.beneficiario_nome || ''}
                        {...modalInputProps}
                      />
                    </Field>
                    <Field label="CPF/CNPJ (opcional)">
                      <Input
                        key={`doc-${beneficiarioId}`}
                        name="beneficiario_documento"
                        defaultValue={beneficiarioSelecionado?.documento || recorrencia?.beneficiario_documento || ''}
                        {...modalInputProps}
                      />
                    </Field>
                  </>
                )}

                <Field label="Categoria *">
                  {(() => {
                    const _col6 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...aux.categorias.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
                    return (
                      <Select.Root collection={_col6} name="categoria_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                            <Select.ValueText placeholder="Selecione..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col6.items.map((item) => (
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

                <Field label="Centro de custo *">
                  {(() => {
                    const _col7 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...aux.centros_custo.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
                    return (
                      <Select.Root collection={_col7} name="centro_custo_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="medium">
                            <Select.ValueText placeholder="Selecione..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col7.items.map((item) => (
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

                <Field label="Valor por competência *">
                  <Input
                    required
                    name="valor"
                    type="number"
                    min="0.01"
                    step="0.01"
                    defaultValue={recorrencia?.valor}
                    {...modalInputProps}
                  />
                </Field>

                <Field label="Primeira competência *">
                  <Input
                    required
                    name="data_inicio"
                    type="month"
                    disabled={Boolean(recorrencia)}
                    defaultValue={recorrencia?.data_inicio.slice(0, 7)}
                    {...modalInputProps}
                  />
                </Field>

                <Field label="Última competência (opcional)">
                  <Input
                    name="data_fim"
                    type="month"
                    defaultValue={recorrencia?.data_fim?.slice(0, 7) || ''}
                    {...modalInputProps}
                  />
                </Field>

                <Field label="Periodicidade em meses *">
                  <Input
                    required
                    name="periodicidade_meses"
                    type="number"
                    min="1"
                    max="24"
                    defaultValue={recorrencia?.periodicidade_meses || 1}
                    {...modalInputProps}
                  />
                </Field>

                <Field label="Dia de vencimento *">
                  <Input
                    required
                    name="dia_vencimento"
                    type="number"
                    min="1"
                    max="31"
                    defaultValue={recorrencia?.dia_vencimento || 10}
                    {...modalInputProps}
                  />
                </Field>

                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <chakra.label
                    display="flex"
                    cursor="pointer"
                    alignItems="flex-start"
                    gap={3}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                    bg={{ base: 'amber.50', _dark: 'amber.950/30' }}
                    p={4}
                  >
                    <Checkbox.Root colorPalette="brand" size="sm" as="span" defaultChecked={Boolean(recorrencia?.reativar_canceladas_automaticamente || false)} name="reativar_canceladas_automaticamente" mt={0.5}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                    <Box>
                      <Text as="b" display="block" fontSize="xs" fontWeight="bold" color={{ base: 'amber.800', _dark: 'amber.300' }}>
                        Reativar automaticamente lançamentos cancelados
                      </Text>
                      <Text as="span" mt={1} display="block" fontSize="xs" color="fg.secondary">
                        Use somente quando o cancelamento não deve impedir a cobrança da competência.
                      </Text>
                    </Box>
                  </chakra.label>
                </GridItem>

                <GridItem colSpan={{ base: 1, sm: 2 }}>
                  <Field label="Observações (opcional)">
                    <Textarea name="observacoes" rows={3} defaultValue={recorrencia?.observacoes || ''} {...modalInputProps} />
                  </Field>
                </GridItem>
              </SimpleGrid>
            </chakra.form>
          </Box>

          <Flex
            as="footer"
            justify="flex-end"
            gap={3}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            px={6}
            py={4}
          >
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
              form="recorrencia-form"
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
              {saving ? 'Salvando...' : recorrencia ? 'Salvar alterações' : 'Cadastrar recorrência'}
            </Button>
          </Flex>
        </Flex>
      </Flex>

      <BeneficiarioFinanceiroFormModal
        open={novoBeneficiario}
        onClose={() => setNovoBeneficiario(false)}
        onSaved={(item) => {
          setBeneficiarios((atual) => [...atual, item].sort((a, b) => a.nome.localeCompare(b.nome)));
          setTipo(
            item.tipo === 'FUNCIONARIO'
              ? 'FUNCIONARIO'
              : item.tipo === 'ORGAO_PUBLICO'
                ? 'ORGAO_PUBLICO'
                : 'OUTRO',
          );
          setBeneficiarioId(String(item.id));
        }}
      />
    </>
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

function formatCompetencia(value: string) {
  const [ano, mes] = value.split('-');
  return `${mes}/${ano}`;
}
