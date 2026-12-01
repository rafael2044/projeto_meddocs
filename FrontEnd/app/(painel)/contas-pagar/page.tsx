'use client';

import React, { FormEvent, useCallback, useEffect, useState } from 'react';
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
import { ContaPagarFormModal } from '@/components/financeiro/ContaPagarFormModal';
import { EstornoPagamentoModal } from '@/components/financeiro/EstornoPagamentoModal';
import { contaPagarService } from '@/services/contaPagarService';
import { AuxiliaresFinanceiros, ContaPagar, PagamentoConta, StatusContaPagar } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

const PAGE_SIZE = 20;
const money = (value: number) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const statusPalette: Record<StatusContaPagar, string> = {
  RASCUNHO: 'slate',
  PENDENTE: 'amber',
  PARCIALMENTE_PAGA: 'blue',
  PAGA: 'emerald',
  CANCELADA: 'slate',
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

const filterInputProps = {
  w: 'full',
  rounded: 'xl',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  bg: 'bg.subtle',
  px: 3.5,
  py: 2.5,
  fontSize: 'sm',
  fontWeight: 'medium',
  color: 'fg.primary',
  _focus: { bg: 'bg.surface', borderColor: 'blue.500' },
};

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
  _focus: { borderColor: 'blue.500' },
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
      });
      setContas(response.dados);
      setTotal(response.total);
      setTotalPaginas(response.total_paginas || 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as contas.'));
    } finally {
      setLoading(false);
    }
  }, [busca, status, competencia, categoriaId, centroCustoId, pagina]);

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
            direction={{ base: 'column', lg: 'row' }}
            justify="space-between"
            align={{ lg: 'center' }}
            gap={4}
          >
            <HStack gap={3.5}>
              <Flex
                w={11}
                h={11}
                rounded="xl"
                bg={{ base: 'blue.50', _dark: 'blue.950' }}
                borderWidth="1px"
                borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:circle-dollar-sign" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                  Contas a pagar
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Obrigações, vencimentos e pagamentos
                </Text>
              </Box>
            </HStack>

            <Can permission="conta_pagar:criar">
              <Button
                type="button"
                onClick={() => setCreating(true)}
                colorPalette="blue"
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
                Nova conta
              </Button>
            </Can>
          </Flex>

          <Grid
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            gap={3}
            templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', xl: '2fr 1fr 1fr 1fr 1fr auto' }}
          >
            <Filter label="Buscar">
              <Input
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setPagina(1);
                }}
                placeholder="Descrição ou documento"
                {...filterInputProps}
              />
            </Filter>
            <Filter label="Status">
              {(() => {
                const _col1 = createListCollection({ items: [{ value: '', label: "Todos" }, { value: "PENDENTE", label: "Pendente" }, { value: "PARCIALMENTE_PAGA", label: "Parcialmente paga" }, { value: "PAGA", label: "Paga" }, { value: "CANCELADA", label: "Cancelada" }] });
                return (
                  <Select.Root collection={_col1} value={[String((status) ?? '')]} onValueChange={(details) => {
                    setStatus((details.value[0] ?? ''));
                    setPagina(1);
                  }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" fontWeight="medium">
                        <Select.ValueText placeholder="Todos" truncate />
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
            </Filter>
            <Filter label="Competência">
              <Input
                type="month"
                value={competencia}
                onChange={(e) => {
                  setCompetencia(e.target.value);
                  setPagina(1);
                }}
                {...filterInputProps}
              />
            </Filter>
            <Filter label="Categoria">
              {(() => {
                const _col2 = createListCollection({ items: [{ value: '', label: "Todas" }, ...aux.categorias.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
                return (
                  <Select.Root collection={_col2} value={[String((categoriaId) ?? '')]} onValueChange={(details) => {
                    setCategoriaId((details.value[0] ?? ''));
                    setPagina(1);
                  }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" fontWeight="medium">
                        <Select.ValueText placeholder="Todas" truncate />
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
            </Filter>
            <Filter label="Centro de custo">
              {(() => {
                const _col3 = createListCollection({ items: [{ value: '', label: "Todos" }, ...aux.centros_custo.map((x) => ({ value: String(x.id), label: String(x.nome) }))] });
                return (
                  <Select.Root collection={_col3} value={[String((centroCustoId) ?? '')]} onValueChange={(details) => {
                    setCentroCustoId((details.value[0] ?? ''));
                    setPagina(1);
                  }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" fontWeight="medium">
                        <Select.ValueText placeholder="Todos" truncate />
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
            </Filter>
            <Button
              type="button"
              variant="outline"
              alignSelf="end"
              onClick={() => {
                setBusca('');
                setStatus('');
                setCompetencia('');
                setCategoriaId('');
                setCentroCustoId('');
                setPagina(1);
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
          <Box flex="1" overflow="auto">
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
            ) : !contas.length ? (
              <EmptyState
                title="Nenhuma conta encontrada"
                description="Cadastre a primeira obrigação financeira da clínica."
                icon={<Icon icon="lucide:circle-dollar-sign" width={28} height={28} />}
              />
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
                      'Descrição',
                      'Beneficiário',
                      'Categoria',
                      'Centro de custo',
                      'Vencimento',
                      'Valor',
                      'Pago',
                      'Saldo',
                      'Status',
                      'Ações',
                    ].map((label) => (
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
                    ))}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {contas.map((conta) => {
                    const comprovante = latestReceipt(conta.pagamentos);
                    const palette = statusPalette[conta.status];
                    return (
                      <Table.Row
                        key={conta.id}
                        transition="background 0.15s"
                        _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}
                      >
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Text maxW="64" truncate fontSize="sm" fontWeight="semibold" color="fg.primary">
                            {conta.descricao}
                          </Text>
                          <Text fontSize="xs" color="fg.muted">
                            {conta.numero_documento || `Conta #${conta.id}`}
                            {conta.total_parcelas ? ` · parcela ${conta.parcela_numero}/${conta.total_parcelas}` : ''}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Text maxW="52" truncate fontSize="sm" color="fg.primary">
                            {conta.profissional?.nome || conta.beneficiario_nome || 'Fornecedor vinculado'}
                          </Text>
                          <Text fontSize="xs" color="fg.muted">
                            {conta.tipo_beneficiario?.replace('_', ' ')}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" borderColor="border.subtle">
                          {conta.categoria.nome}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Text fontSize="sm" color="fg.secondary">
                            {conta.rateios?.length > 1 ? `${conta.rateios.length} centros` : conta.centro_custo.nome}
                          </Text>
                          {conta.rateios?.length > 1 && (
                            <Text fontSize="xs" fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                              Rateada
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
                          {new Date(`${conta.data_vencimento}T00:00:00`).toLocaleDateString('pt-BR')}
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
                          {money(conta.valor_liquido)}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          fontWeight="medium"
                          color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {money(conta.valor_pago)}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          fontWeight="semibold"
                          color={{ base: 'amber.600', _dark: 'amber.400' }}
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {money(conta.saldo_aberto)}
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
                            {conta.status.replace('_', ' ')}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <HStack gap={1.5}>
                            {!['PAGA', 'CANCELADA'].includes(conta.status) && (
                              <Can permission="conta_pagar:pagar">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="subtle"
                                  colorPalette="emerald"
                                  onClick={() => setPaying(conta)}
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
                                  <Icon icon="lucide:badge-dollar-sign" width={16} height={16} />
                                  Pagar
                                </Button>
                              </Can>
                            )}
                            <Can permission="conta_pagar:atualizar">
                              <IconButton
                                type="button"
                                onClick={() => setEditing(conta)}
                                title="Editar conta"
                                aria-label="Editar conta"
                                variant="ghost"
                                colorPalette="blue"
                                size="sm"
                                rounded="lg"
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>
                            {conta.pagamentos.length > 0 && (
                              <IconButton
                                type="button"
                                onClick={() => setHistory(conta)}
                                title="Histórico de pagamentos"
                                aria-label="Histórico de pagamentos"
                                variant="ghost"
                                colorPalette="violet"
                                size="sm"
                                rounded="lg"
                              >
                                <Icon icon="lucide:history" width={16} height={16} />
                              </IconButton>
                            )}
                            {comprovante && (
                              <Can permission="conta_pagar:ler">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="subtle"
                                  colorPalette="blue"
                                  onClick={() => void printReceipt(conta.id, comprovante)}
                                  title={`Imprimir ${comprovante.comprovante_nome_original}`}
                                  rounded="lg"
                                  borderWidth="1px"
                                  borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                                  px={2.5}
                                  py={1.5}
                                  h="auto"
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  gap={1.5}
                                >
                                  <Icon icon="lucide:printer" width={16} height={16} />
                                  Imprimir
                                </Button>
                              </Can>
                            )}
                            {!['PAGA', 'PARCIALMENTE_PAGA', 'CANCELADA'].includes(conta.status) && (
                              <Can permission="conta_pagar:cancelar">
                                <IconButton
                                  type="button"
                                  onClick={() => void cancelAccount(conta)}
                                  title="Cancelar conta"
                                  aria-label="Cancelar conta"
                                  variant="ghost"
                                  colorPalette="amber"
                                  size="sm"
                                  rounded="lg"
                                >
                                  <Icon icon="lucide:ban" width={16} height={16} />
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
                                  colorPalette="red"
                                  size="sm"
                                  rounded="lg"
                                >
                                  <Icon icon="lucide:trash-2" width={16} height={16} />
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

          {!loading && !erro && (
            <Box
              flexShrink={0}
              mt="auto"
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
                      <Text as="span" fontSize="xs" fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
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
                        colorPalette="blue"
                        onClick={() => onCorrect(p)}
                        rounded="lg"
                        borderWidth="1px"
                        borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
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

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <chakra.label display="block">
      <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
        {label}
      </Text>
      {children}
    </chakra.label>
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
        colorPalette="blue"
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
