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
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, sortClientRows, useTableSort } from '@/components/SortableColumnHeader';
import { contaPagarService } from '@/services/contaPagarService';
import { profissionalService } from '@/services/profissionalService';
import { ApuracaoContrato, AuxiliaresFinanceiros, ContratoProfissional } from '@/types/financeiro/contaPagar';
import { Profissional, TipoProfissional } from '@/types/accounts/profissional';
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

export default function ContratosProfissionaisPage() {
  const [contratos, setContratos] = useState<ContratoProfissional[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [novo, setNovo] = useState(false);
  const [editando, setEditando] = useState<ContratoProfissional | null>(null);
  const [apurando, setApurando] = useState<ContratoProfissional | null>(null);
  const [competenciaApuracao, setCompetenciaApuracao] = useState('');
  const [historico, setHistorico] = useState<ContratoProfissional | null>(null);
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');

  const { ordering, toggleSort } = useTableSort();

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      setContratos(await contaPagarService.listProfessionalContracts());
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os contratos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const contratosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    return contratos.filter(
      (c) =>
        (!termo ||
          c.profissional.nome.toLocaleLowerCase('pt-BR').includes(termo) ||
          c.profissional.cpf.includes(termo) ||
          c.categoria.nome.toLocaleLowerCase('pt-BR').includes(termo)) &&
        (!status || String(c.ativo) === status),
    );
  }, [contratos, busca, status]);

  const contratosOrdenados = useMemo(
    () => sortClientRows(contratosFiltrados, ordering),
    [contratosFiltrados, ordering],
  );

  const metricas = useMemo(() => {
    const ativosLista = contratos.filter((c) => c.ativo);
    const ativos = ativosLista.length;
    const inativos = contratos.length - ativos;
    const valorMedio = ativos
      ? ativosLista.reduce((acc, c) => acc + Number(c.valor_por_consulta || 0), 0) / ativos
      : 0;
    return { ativos, inativos, valorMedio };
  }, [contratos]);

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os status' },
          { value: 'true', label: 'Ativos' },
          { value: 'false', label: 'Inativos' },
        ],
      }),
    [],
  );

  async function toggle(contrato: ContratoProfissional) {
    try {
      await contaPagarService.updateProfessionalContract(contrato.id, { ativo: !contrato.ativo });
      toast.success(contrato.ativo ? 'Contrato desativado.' : 'Contrato ativado.');
      load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o contrato.'));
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
      valor: String(contratos.length).padStart(2, '0'),
      nota: 'Contratos cadastrados',
      statusTarget: '',
    },
    {
      id: 'ativos',
      label: '02 / ATIVOS',
      valor: String(metricas.ativos).padStart(2, '0'),
      nota: 'Vigentes para apuração',
      statusTarget: 'true',
      valueColor: { base: 'emerald.700', _dark: 'emerald.400' },
    },
    {
      id: 'inativos',
      label: '03 / INATIVOS',
      valor: String(metricas.inativos).padStart(2, '0'),
      nota: 'Pausados ou encerrados',
      statusTarget: 'false',
    },
    {
      id: 'medio',
      label: '04 / VALOR MÉDIO',
      valor: money(metricas.valorMedio),
      nota: 'Média por consulta ativa',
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
              Contratos Profissionais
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
                onClick={() => setNovo(true)}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Novo Contrato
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
                placeholder="Filtrar por profissional, CPF ou categoria..."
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
              {contratosOrdenados.length} exibidos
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
              <TableSkeleton rows={10} cols={8} />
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
          ) : !contratosFiltrados.length ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum contrato encontrado"
                description="Tente ajustar os filtros ou cadastre um contrato profissional."
                icon={<Icon icon="lucide:hand-coins" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="ID" field="id" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PROFISSIONAL" field="profissional__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VIGÊNCIA" field="data_inicio" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VALOR/CONSULTA" field="valor_por_consulta" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CLASSIFICAÇÃO" field="categoria__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VENCIMENTO" field="dia_vencimento" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {contratosOrdenados.map((c) => (
                  <Table.Row
                    key={c.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!c.ativo ? 0.65 : 1}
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
                      #{c.id}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {c.profissional.nome}
                      </Text>
                      <Text
                        fontSize="11px"
                        color={swissFgMuted}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        CPF {c.profissional.cpf}
                      </Text>
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontSize="xs"
                      color={swissFgSecondary}
                      fontVariantNumeric="tabular-nums"
                      style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                    >
                      {formatDate(c.data_inicio)} — {c.data_fim ? formatDate(c.data_fim) : 'Indeterminado'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontWeight="700"
                        color={swissFgPrimary}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        {money(c.valor_por_consulta)}
                      </Text>
                      {c.incluir_procedimentos && (
                        <Text mt={0.5} fontSize="10px" fontFamily="mono" fontWeight="700" color={swissAccent} letterSpacing="0.06em">
                          + PROCEDIMENTOS
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        {c.categoria.nome}
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted}>
                        {c.centro_custo.nome}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        color={swissFgSecondary}
                        fontVariantNumeric="tabular-nums"
                        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                      >
                        Dia {String(c.dia_vencimento).padStart(2, '0')}
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted}>
                        {c.meses_apos_competencia === 0
                          ? 'Na competência'
                          : `${c.meses_apos_competencia} mês(es) depois`}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box w={2} h={2} rounded="full" bg={c.ativo ? '#10B981' : swissDanger} flexShrink={0} />
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={c.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissDanger}
                        >
                          {c.ativo ? 'ATIVO' : 'INATIVO'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={1.5}>
                        <Can permission="conta_pagar:criar">
                          <Button
                            type="button"
                            size="2xs"
                            h="26px"
                            px={2.5}
                            rounded="sm"
                            disabled={!c.ativo}
                            bg={{ base: 'emerald.600', _dark: 'emerald.500' }}
                            color="white"
                            fontSize="xs"
                            fontWeight="600"
                            cursor={c.ativo ? 'pointer' : 'not-allowed'}
                            _hover={{ bg: { base: 'emerald.700', _dark: 'emerald.400' } }}
                            onClick={() => {
                              setCompetenciaApuracao('');
                              setApurando(c);
                            }}
                            title="Apurar competência"
                          >
                            <Icon icon="lucide:calculator" width={13} height={13} />
                            Apurar
                          </Button>
                        </Can>
                        <IconButton
                          type="button"
                          onClick={() => setHistorico(c)}
                          title="Histórico de apurações"
                          aria-label="Histórico de apurações"
                          variant="ghost"
                          size="xs"
                          rounded="sm"
                          color={swissFgSecondary}
                          cursor="pointer"
                          _hover={{ bg: swissSubtle, color: swissFgPrimary }}
                        >
                          <Icon icon="lucide:history" width={15} height={15} />
                        </IconButton>
                        <Can permission="conta_pagar:atualizar">
                          <IconButton
                            type="button"
                            onClick={() => setEditando(c)}
                            title="Editar contrato"
                            aria-label="Editar contrato"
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
                        <Can permission="conta_pagar:atualizar">
                          <IconButton
                            type="button"
                            onClick={() => toggle(c)}
                            title={c.ativo ? 'Desativar contrato' : 'Ativar contrato'}
                            aria-label={c.ativo ? 'Desativar contrato' : 'Ativar contrato'}
                            variant="ghost"
                            size="xs"
                            rounded="sm"
                            color={c.ativo ? { base: 'amber.700', _dark: 'amber.400' } : { base: 'emerald.700', _dark: 'emerald.400' }}
                            cursor="pointer"
                            _hover={{ bg: swissSubtle }}
                          >
                            <Icon icon={c.ativo ? 'lucide:pause' : 'lucide:play'} width={15} height={15} />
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
              {contratosFiltrados.length} de {contratos.length} contrato(s)
            </Text>
          </Flex>
        )}
      </Flex>

      <ContratoModal open={novo} onClose={() => setNovo(false)} onSaved={load} />
      <ContratoModal
        open={Boolean(editando)}
        contrato={editando || undefined}
        onClose={() => setEditando(null)}
        onSaved={load}
      />
      <ApuracaoModal
        contrato={apurando}
        competenciaInicial={competenciaApuracao}
        onClose={() => setApurando(null)}
        onSaved={load}
      />
      <HistoricoModal
        contrato={historico}
        onClose={() => setHistorico(null)}
        onReapurar={(competencia) => {
          const contrato = historico;
          setHistorico(null);
          setCompetenciaApuracao(competencia.slice(0, 7));
          setApurando(contrato);
        }}
      />
    </ProtectedRoute>
  );
}

function ContratoModal({
  open,
  contrato,
  onClose,
  onSaved,
}: {
  open: boolean;
  contrato?: ContratoProfissional;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [aux, setAux] = useState<AuxiliaresFinanceiros>({ categorias: [], centros_custo: [] });
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      Promise.all([
        contaPagarService.auxiliaries(),
        profissionalService.listar(0, 100, undefined, TipoProfissional.MEDICO),
      ])
        .then(([a, p]) => {
          setAux(a);
          setProfissionais(p.dados);
        })
        .catch((error) => toast.error(getApiErrorMessage(error, 'Erro ao carregar o formulário.')));
    }
  }, [open]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const f = new FormData(event.currentTarget);
    const optional = (key: string) => String(f.get(key) || '') || undefined;
    const dadosMutaveis = {
      data_fim: optional('data_fim'),
      valor_por_consulta: Number(f.get('valor_por_consulta')),
      incluir_procedimentos: f.get('incluir_procedimentos') === 'on',
      categoria_id: Number(f.get('categoria_id')),
      centro_custo_id: Number(f.get('centro_custo_id')),
      dia_vencimento: Number(f.get('dia_vencimento')),
      meses_apos_competencia: Number(f.get('meses_apos_competencia')),
      observacoes: optional('observacoes'),
    };
    try {
      if (contrato) {
        await contaPagarService.updateProfessionalContract(contrato.id, dadosMutaveis);
      } else {
        await contaPagarService.createProfessionalContract({
          ...dadosMutaveis,
          profissional_id: Number(f.get('profissional_id')),
          data_inicio: String(f.get('data_inicio')),
        });
      }
      toast.success(contrato ? 'Contrato atualizado!' : 'Contrato cadastrado!');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, contrato ? 'Erro ao atualizar contrato.' : 'Erro ao cadastrar contrato.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={contrato ? 'Editar contrato profissional' : 'Novo contrato profissional'}
      subtitle={contrato ? 'As alterações valerão para as próximas apurações' : 'Remuneração por consulta finalizada'}
      onClose={onClose}
    >
      {contrato && (
        <Box
          mb={4}
          rounded="xl"
          bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
          p={4}
          fontSize="xs"
          fontWeight="bold"
          color={{ base: 'amber.800', _dark: 'amber.200' }}
        >
          O profissional e o início da vigência não podem ser alterados porque identificam o histórico do contrato.
        </Box>
      )}

      <chakra.form
        key={`${contrato?.id || 'novo'}-${aux.categorias.length}-${profissionais.length}`}
        id="contrato-form"
        onSubmit={submit}
      >
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
          <Field label="Profissional médico *">
            {(() => {
              const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...profissionais.map((p) => ({ value: String(p.id), label: `${p.nome}— ${p.registro_conselho}` }))] });
              return (
                <Select.Root collection={_col2} disabled={Boolean(contrato)} name="profissional_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
          <Field label="Valor por consulta finalizada *">
            <Input
              required
              name="valor_por_consulta"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={contrato?.valor_por_consulta}
              {...modalInputProps}
            />
          </Field>
          <Field label="Início da vigência *">
            <Input
              required
              name="data_inicio"
              type="date"
              disabled={Boolean(contrato)}
              defaultValue={contrato?.data_inicio}
              {...modalInputProps}
            />
          </Field>
          <Field label="Fim da vigência (opcional)">
            <Input name="data_fim" type="date" defaultValue={contrato?.data_fim || ''} {...modalInputProps} />
          </Field>
          <Field label="Categoria *">
            {(() => {
              const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...aux.categorias.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
              return (
                <Select.Root collection={_col3} name="categoria_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
          <Field label="Centro de custo *">
            {(() => {
              const _col4 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...aux.centros_custo.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
              return (
                <Select.Root collection={_col4} name="centro_custo_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
          <Field label="Dia do vencimento *">
            <Input
              required
              name="dia_vencimento"
              type="number"
              min="1"
              max="31"
              defaultValue={contrato?.dia_vencimento || 10}
              {...modalInputProps}
            />
          </Field>
          <Field label="Meses após a competência *">
            <Input
              required
              name="meses_apos_competencia"
              type="number"
              min="0"
              max="12"
              defaultValue={contrato?.meses_apos_competencia ?? 1}
              {...modalInputProps}
            />
          </Field>
          <GridItem colSpan={{ base: 1, sm: 2 }}>
            <chakra.label
              display="flex"
              alignItems="flex-start"
              gap={3}
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'violet.200', _dark: 'violet.900' }}
              bg={{ base: 'violet.50/60', _dark: 'violet.950/30' }}
              p={4}
              cursor="pointer"
            >
              <Checkbox.Root colorPalette="brand" size="sm" as="span" defaultChecked={Boolean(contrato?.incluir_procedimentos ?? false)} name="incluir_procedimentos" mt={0.5}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              <Box>
                <Text as="strong" display="block" fontSize="sm" color="fg.primary">
                  Incluir procedimentos realizados no honorário
                </Text>
                <Text as="small" mt={1} display="block" lineHeight="1.25rem" color="fg.muted">
                  Soma os valores dos procedimentos atribuídos a este médico nas fichas faturadas da competência.
                </Text>
              </Box>
            </chakra.label>
          </GridItem>
          <GridItem colSpan={{ base: 1, sm: 2 }}>
            <Field label="Observações (opcional)">
              <Textarea name="observacoes" rows={3} defaultValue={contrato?.observacoes || ''} {...modalInputProps} />
            </Field>
          </GridItem>
        </SimpleGrid>
      </chakra.form>

      <Actions
        form="contrato-form"
        saving={saving}
        onClose={onClose}
        label={contrato ? 'Salvar alterações' : 'Cadastrar contrato'}
      />
    </Modal>
  );
}

function ApuracaoModal({
  contrato,
  competenciaInicial,
  onClose,
  onSaved,
}: {
  contrato: ContratoProfissional | null;
  competenciaInicial?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  if (!contrato) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const f = new FormData(event.currentTarget);
    try {
      const a = await contaPagarService.calculateProfessionalContract(contrato!.id, {
        competencia: `${String(f.get('competencia'))}-01`,
        descontos: Number(f.get('descontos') || 0),
        acrescimos: Number(f.get('acrescimos') || 0),
      });
      toast.success(`${a.quantidade_consultas} consulta(s) apurada(s); conta de ${money(a.valor_liquido)} gerada.`);
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível realizar a apuração.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={competenciaInicial ? 'Reapurar honorários' : 'Apurar honorários'}
      subtitle={contrato.profissional.nome}
      onClose={onClose}
    >
      <Box
        mb={4}
        rounded="xl"
        bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
        p={4}
        fontSize="xs"
        fontWeight="bold"
        lineHeight="1.25rem"
        color={{ base: 'brand.800', _dark: 'brand.200' }}
      >
        {competenciaInicial
          ? 'A conta cancelada será reativada e seus valores serão recalculados com todos os atendimentos faturados até agora.'
          : 'Serão contados apenas atendimentos faturados e com data de término dentro da competência.'}
        <Text as="span" mt={1} display="block">
          A apuração somente será liberada quando todos os atendimentos realizados pelo médico na competência estiverem
          faturados.
        </Text>
      </Box>

      <chakra.form key={competenciaInicial || 'nova'} id="apuracao-form" onSubmit={submit}>
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
          <Field label="Competência *">
            <Input
              required
              name="competencia"
              type="month"
              defaultValue={competenciaInicial}
              readOnly={Boolean(competenciaInicial)}
              {...modalInputProps}
            />
          </Field>
          <Field label="Descontos">
            <Input name="descontos" type="number" min="0" step="0.01" defaultValue="0" {...modalInputProps} />
          </Field>
          <Field label="Acréscimos">
            <Input name="acrescimos" type="number" min="0" step="0.01" defaultValue="0" {...modalInputProps} />
          </Field>
        </SimpleGrid>
      </chakra.form>

      <Actions
        form="apuracao-form"
        saving={saving}
        onClose={onClose}
        label={competenciaInicial ? 'Reapurar e reativar conta' : 'Apurar e gerar conta'}
      />
    </Modal>
  );
}

const statusApuracao: Record<ApuracaoContrato['status_conta'], { label: string; palette: string }> = {
  RASCUNHO: { label: 'Rascunho', palette: 'slate' },
  PENDENTE: { label: 'Pendente', palette: 'amber' },
  PARCIALMENTE_PAGA: { label: 'Parcialmente paga', palette: 'blue' },
  PAGA: { label: 'Paga', palette: 'emerald' },
  CANCELADA: { label: 'Cancelada', palette: 'red' },
};

function HistoricoModal({
  contrato,
  onClose,
  onReapurar,
}: {
  contrato: ContratoProfissional | null;
  onClose: () => void;
  onReapurar: (competencia: string) => void;
}) {
  const [itens, setItens] = useState<ApuracaoContrato[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelando, setCancelando] = useState<ApuracaoContrato | null>(null);
  const [saving, setSaving] = useState(false);

  const carregar = useCallback(async () => {
    if (!contrato) return;
    setLoading(true);
    try {
      setItens(await contaPagarService.listContractCalculations(contrato.id));
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao carregar as apurações.'));
    } finally {
      setLoading(false);
    }
  }, [contrato]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (!contrato) return null;

  async function confirmarCancelamento() {
    if (!cancelando) return;
    setSaving(true);
    try {
      await contaPagarService.cancelContractCalculation(contrato!.id, cancelando.id);
      toast.success('Apuração cancelada. A competência já pode ser apurada novamente.');
      setCancelando(null);
      await carregar();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível cancelar a apuração.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal title="Histórico de apurações" subtitle={contrato.profissional.nome} onClose={onClose}>
        <Box
          mb={4}
          rounded="xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          p={4}
          fontSize="xs"
          color="fg.secondary"
        >
          Uma apuração pendente pode ser cancelada e refeita. A reapuração reutiliza a conta anterior e inclui os novos
          atendimentos faturados da competência.
        </Box>

        {loading ? (
          <Text py={8} textAlign="center" fontSize="sm" color="fg.muted">
            Carregando...
          </Text>
        ) : !itens.length ? (
          <Text py={8} textAlign="center" fontSize="sm" color="fg.muted">
            Nenhuma competência apurada.
          </Text>
        ) : (
          <Box overflowX="auto" rounded="xl" borderWidth="1px" borderColor="border.subtle">
            <Table.Root size="sm" minW="900px">
              <Table.Header bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                <Table.Row bg="transparent">
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Competência
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Consultas
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Valor unitário
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Procedimentos
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Bruto
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Líquido
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Conta
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Status
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} textAlign="right" fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {itens.map((item) => {
                  const st = statusApuracao[item.status_conta];
                  return (
                    <Table.Row
                      key={item.id}
                      fontSize="sm"
                      transition="background 0.15s"
                      _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}
                    >
                      <Table.Cell px={4} py={3} fontVariantNumeric="tabular-nums" fontWeight="medium" borderColor="border.subtle">
                        {formatCompetencia(item.competencia)}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontWeight="semibold" fontVariantNumeric="tabular-nums" borderColor="border.subtle">
                        {item.quantidade_consultas}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontVariantNumeric="tabular-nums" borderColor="border.subtle">
                        {money(item.valor_unitario)}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} borderColor="border.subtle">
                        <Text fontWeight="semibold" color={{ base: 'violet.600', _dark: 'violet.400' }} fontVariantNumeric="tabular-nums">
                          {money(item.valor_procedimentos)}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                          {Number(item.quantidade_procedimentos)} realizado(s)
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontWeight="semibold" fontVariantNumeric="tabular-nums" borderColor="border.subtle">
                        {money(item.valor_bruto)}
                      </Table.Cell>
                      <Table.Cell
                        px={4}
                        py={3}
                        fontWeight="bold"
                        color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        {money(item.valor_liquido)}
                      </Table.Cell>
                      <Table.Cell
                        px={4}
                        py={3}
                        fontWeight="semibold"
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        #{item.conta_pagar_id}
                      </Table.Cell>
                      <Table.Cell px={4} py={3} borderColor="border.subtle">
                        <Badge
                          colorPalette={st.palette}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                        >
                          {st.label}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={4} py={3} borderColor="border.subtle">
                        <Flex justify="flex-end" gap={1}>
                          {item.status_conta === 'CANCELADA' ? (
                            <Can permission="conta_pagar:criar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="emerald"
                                onClick={() => onReapurar(item.competencia)}
                                title="Reapurar competência"
                                rounded="lg"
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                px={2.5}
                                py={1.5}
                                h="auto"
                                fontSize="xs"
                                fontWeight="semibold"
                                gap={1.5}
                              >
                                <Icon icon="lucide:refresh-cw" width={14} height={14} />
                                Reapurar
                              </Button>
                            </Can>
                          ) : item.status_conta === 'PENDENTE' || item.status_conta === 'RASCUNHO' ? (
                            <Can permission="conta_pagar:cancelar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="red"
                                onClick={() => setCancelando(item)}
                                title="Cancelar apuração"
                                rounded="lg"
                                borderWidth="1px"
                                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                                px={2.5}
                                py={1.5}
                                h="auto"
                                fontSize="xs"
                                fontWeight="semibold"
                                gap={1.5}
                              >
                                <Icon icon="lucide:ban" width={14} height={14} />
                                Cancelar
                              </Button>
                            </Can>
                          ) : (
                            <Text as="span" fontSize="xs" color="fg.muted">
                              Sem ações
                            </Text>
                          )}
                        </Flex>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          </Box>
        )}
      </Modal>

      {cancelando && (
        <ConfirmModal
          title="Cancelar apuração?"
          description={`A conta #${cancelando.conta_pagar_id} será cancelada. Depois, você poderá reapurar ${formatCompetencia(cancelando.competencia)} para incluir novos atendimentos.`}
          saving={saving}
          onClose={() => setCancelando(null)}
          onConfirm={confirmarCancelamento}
        />
      )}
    </>
  );
}

function ConfirmModal({
  title,
  description,
  saving,
  onClose,
  onConfirm,
}: {
  title: string;
  description: string;
  saving: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={300}
      align="center"
      justify="center"
      bg="blackAlpha.700"
      p={4}
      backdropFilter="blur(4px)"
    >
      <Box
        w="full"
        maxW="md"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={6}
        shadow="2xl"
      >
        <Flex
          mb={4}
          h={11}
          w={11}
          align="center"
          justify="center"
          rounded="xl"
          borderWidth="1px"
          borderColor={{ base: 'red.200', _dark: 'red.800' }}
          bg={{ base: 'red.50', _dark: 'red.950' }}
          color={{ base: 'red.600', _dark: 'red.400' }}
        >
          <Icon icon="lucide:triangle-alert" width={20} height={20} />
        </Flex>
        <Heading as="h3" fontSize="lg" fontWeight="bold" color="fg.primary">
          {title}
        </Heading>
        <Text mt={2} fontSize="sm" lineHeight="1.5rem" color="fg.secondary">
          {description}
        </Text>
        <Flex mt={6} justify="flex-end" gap={3}>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onClose}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            px={4}
            py={2}
            h="auto"
            fontSize="sm"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Voltar
          </Button>
          <Button
            type="button"
            colorPalette="red"
            disabled={saving}
            onClick={onConfirm}
            rounded="xl"
            px={5}
            py={2}
            h="auto"
            fontSize="sm"
            fontWeight="semibold"
            shadow="sm"
          >
            {saving ? 'Cancelando...' : 'Cancelar apuração'}
          </Button>
        </Flex>
      </Box>
    </Flex>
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
      <Box
        w="full"
        maxW="3xl"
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
        <Box maxH="75vh" overflowY="auto" p={6}>
          {children}
        </Box>
      </Box>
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
  form,
  saving,
  onClose,
  label,
}: {
  form: string;
  saving: boolean;
  onClose: () => void;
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
        {saving ? 'Processando...' : label}
      </Button>
    </Flex>
  );
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR');
}

function formatCompetencia(value: string) {
  const [ano, mes] = value.split('-');
  return `${mes}/${ano}`;
}
