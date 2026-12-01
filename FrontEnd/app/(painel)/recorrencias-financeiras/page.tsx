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
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { BeneficiarioFinanceiroFormModal } from '@/components/financeiro/BeneficiarioFinanceiroFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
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
  const [showMobileFilters, setShowMobileFilters] = useState(false);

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

  return (
    <ProtectedRoute permission="conta_pagar:pagina">
      <Flex h="calc(100vh - 5.5rem)" minH={0} direction="column" gap={4} color="fg.primary">
        <Box
          flexShrink={0}
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
        >
          <Flex
            as="header"
            direction={{ base: 'column', xl: 'row' }}
            justify="space-between"
            align={{ xl: 'center' }}
            gap={4}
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
                <Icon icon="lucide:calendar-sync" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" color="fg.primary" letterSpacing="tight">
                  Despesas Recorrentes
                </Heading>
                <Text mt={0.5} fontSize="xs" color="fg.muted">
                  Contratos, assinaturas e contas periódicas
                </Text>
              </Box>
            </Flex>

            <Flex
              w={{ base: 'full', xl: 'auto' }}
              direction={{ base: 'column', sm: 'row' }}
              align={{ sm: 'end' }}
              gap={2.5}
            >
              <chakra.label w={{ base: 'full', sm: 'auto' }} display="block">
                <Text as="span" mb={1} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Gerar até a competência
                </Text>
                <Input
                  type="month"
                  value={competencia}
                  onChange={(e) => setCompetencia(e.target.value)}
                  w="full"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  px={3}
                  py={2}
                  fontSize="sm"
                  fontWeight="medium"
                  _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
                />
              </chakra.label>

              <chakra.label
                display="flex"
                minH={10}
                cursor="pointer"
                alignItems="center"
                gap={2}
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={3.5}
                py={2}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
              >
                <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(reativarCanceladas)} onCheckedChange={(details) => setReativarCanceladas(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                Reativar canceladas
              </chakra.label>

              <Can permission="conta_pagar:criar">
                <Button
                  type="button"
                  variant="outline"
                  onClick={gerar}
                  disabled={gerando}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  px={4}
                  py={2.5}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  shadow="xs"
                  gap={2}
                  _hover={{ bg: 'bg.subtle' }}
                >
                  <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                    <Icon icon="lucide:play" width={16} height={16} />
                  </Box>
                  {gerando ? 'Gerando...' : 'Gerar contas'}
                </Button>
                <Button
                  type="button"
                  onClick={() => setNovo(true)}
                  colorPalette="brand"
                  rounded="xl"
                  px={5}
                  py={2.5}
                  h="auto"
                  fontSize="sm"
                  fontWeight="semibold"
                  shadow="sm"
                  gap={2}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Nova recorrência
                </Button>
              </Can>
            </Flex>
          </Flex>

          <Box borderTopWidth="1px" borderColor="border.subtle" pt={4} mt={4}>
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
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Descrição, beneficiário ou categoria"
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
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todos os status" }, { value: "true", label: "Ativas" }, { value: "false", label: "Pausadas" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((status) ?? '')]} onValueChange={(details) => setStatus((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                onClick={() => {
                  setBusca('');
                  setStatus('');
                }}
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

        {(ultimaExecucao || alertas.length > 0) && (
          <Box
            as="section"
            flexShrink={0}
            rounded="2xl"
            borderWidth="1px"
            px={5}
            py={3.5}
            borderColor={
              requerAtencao
                ? { base: 'amber.200', _dark: 'amber.800' }
                : { base: 'emerald.200', _dark: 'emerald.800' }
            }
            bg={
              requerAtencao
                ? { base: 'amber.50', _dark: 'amber.950/40' }
                : { base: 'emerald.50', _dark: 'emerald.950/40' }
            }
          >
            <Flex direction={{ base: 'column', lg: 'row' }} align={{ lg: 'center' }} justify="space-between" gap={2}>
              <HStack gap={3}>
                <Box
                  flexShrink={0}
                  color={
                    requerAtencao
                      ? { base: 'amber.600', _dark: 'amber.400' }
                      : { base: 'emerald.600', _dark: 'emerald.400' }
                  }
                >
                  <Icon icon={requerAtencao ? 'lucide:triangle-alert' : 'lucide:circle-check'} width={20} height={20} />
                </Box>
                <Box>
                  <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                    {requerAtencao
                      ? `${alertas.length} alerta(s) e ${ultimaExecucao?.quantidade_falhas || 0} falha(s) precisam de atenção`
                      : 'Geração automática em dia'}
                  </Text>
                  {ultimaExecucao && (
                    <Text fontSize="xs" color="fg.secondary">
                      Última execução: {new Date(`${ultimaExecucao.data_referencia}T00:00:00`).toLocaleDateString('pt-BR')} ·{' '}
                      {ultimaExecucao.status.replaceAll('_', ' ')} · {ultimaExecucao.contas_geradas} gerada(s),{' '}
                      {ultimaExecucao.contas_reativadas} reativada(s)
                    </Text>
                  )}
                </Box>
              </HStack>

              {alertas.length > 0 && (
                <Stack maxW="2xl" gap={1}>
                  {alertas.slice(0, 3).map((alerta, index) => (
                    <chakra.button
                      key={`${alerta.recorrencia_id}-${index}`}
                      type="button"
                      onClick={() => setEditando(regras.find((regra) => regra.id === alerta.recorrencia_id) || null)}
                      display="block"
                      w="full"
                      truncate
                      textAlign="left"
                      fontSize="xs"
                      fontWeight="semibold"
                      color={{ base: 'amber.800', _dark: 'amber.300' }}
                      cursor="pointer"
                      _hover={{ textDecoration: 'underline' }}
                    >
                      {alerta.descricao}: {alerta.mensagem}
                    </chakra.button>
                  ))}
                </Stack>
              )}
            </Flex>
          </Box>
        )}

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
          <Box as="main" w="full" flex="1" overflow="auto">
            {loading ? (
              <TableSkeleton rows={10} cols={9} />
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
            ) : !regrasFiltradas.length ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma recorrência encontrada"
                  description="Tente ajustar os filtros ou cadastre uma despesa recorrente."
                  icon={<Icon icon="lucide:calendar-sync" width={28} height={28} />}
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
                    {[
                      'ID',
                      'Descrição',
                      'Beneficiário',
                      'Classificação',
                      'Valor',
                      'Periodicidade',
                      'Próxima competência',
                      'Status',
                      'Ações',
                    ].map((x) => (
                      <Table.ColumnHeader
                        key={x}
                        px={5}
                        py={3.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.muted"
                        textTransform="none"
                      >
                        {x}
                      </Table.ColumnHeader>
                    ))}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {regrasFiltradas.map((regra) => (
                    <Table.Row
                      key={regra.id}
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
                        #{regra.id}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Text maxW="64" truncate fontSize="sm" fontWeight="semibold" color="fg.primary">
                          {regra.descricao}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          {regra.data_fim ? `Até ${formatCompetencia(regra.data_fim)}` : 'Sem data final'}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Text maxW="56" truncate fontSize="sm" fontWeight="medium" color="fg.primary">
                          {regra.profissional?.nome || regra.beneficiario_nome || 'Fornecedor vinculado'}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          {regra.tipo_beneficiario.replaceAll('_', ' ')}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Text fontSize="sm" fontWeight="medium" color="fg.primary">
                          {regra.categoria.nome}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          {regra.centro_custo.nome}
                        </Text>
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
                        {money(regra.valor)}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" borderColor="border.subtle">
                        A cada {regra.periodicidade_meses} mês(es)
                        <Text fontSize="xs" color="fg.muted">
                          Vencimento no dia {regra.dia_vencimento}
                        </Text>
                        {regra.reativar_canceladas_automaticamente && (
                          <Text fontSize="xs" fontWeight="semibold" color={{ base: 'amber.600', _dark: 'amber.400' }}>
                            Reativa canceladas
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell
                        px={5}
                        py={3.5}
                        fontSize="sm"
                        color="fg.secondary"
                        fontVariantNumeric="tabular-nums"
                        borderColor="border.subtle"
                      >
                        {formatCompetencia(regra.proxima_competencia)}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Badge
                          colorPalette={regra.ativo ? 'emerald' : 'slate'}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          borderWidth="1px"
                          borderColor={
                            regra.ativo
                              ? { base: 'emerald.200', _dark: 'emerald.800' }
                              : 'border.subtle'
                          }
                        >
                          {regra.ativo ? 'Ativa' : 'Pausada'}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <HStack gap={1}>
                          <Can permission="conta_pagar:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => setEditando(regra)}
                              title="Editar recorrência"
                              aria-label="Editar recorrência"
                              variant="ghost"
                              colorPalette="brand"
                              size="sm"
                              rounded="lg"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              onClick={() => toggle(regra)}
                              title={regra.ativo ? 'Pausar recorrência' : 'Ativar recorrência'}
                              aria-label={regra.ativo ? 'Pausar recorrência' : 'Ativar recorrência'}
                              variant="ghost"
                              colorPalette={regra.ativo ? 'amber' : 'emerald'}
                              size="sm"
                              rounded="lg"
                            >
                              <Icon icon={regra.ativo ? 'lucide:pause' : 'lucide:play'} width={16} height={16} />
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

          {!loading && !erro && (
            <Box
              as="footer"
              flexShrink={0}
              mt="auto"
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              px={5}
              py={3.5}
              fontSize="xs"
              fontWeight="medium"
              color="fg.muted"
            >
              {regrasFiltradas.length} de {regras.length} recorrência(s)
            </Box>
          )}
        </Flex>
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
