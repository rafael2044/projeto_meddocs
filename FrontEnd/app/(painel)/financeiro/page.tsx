'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Link as ChakraLink,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { CardSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, sortClientRows, useTableSort } from '@/components/SortableColumnHeader';
import { dashboardService } from '@/services/dashboardService';
import { DashboardFinanceiro } from '@/types/financeiro/dashboardFinanceiro';
import { getApiErrorMessage } from '@/utils/apiError';

const money = (value: number) =>
  Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const shortMoney = (value: number) =>
  Number(value || 0).toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const localDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR');
const monthName = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');

export default function DashboardFinanceiroPage() {
  const [data, setData] = useState<DashboardFinanceiro | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { ordering, toggleSort } = useTableSort();
  const proximasContasOrdenadas = useMemo(
    () => sortClientRows(data?.proximas_contas ?? [], ordering),
    [data?.proximas_contas, ordering],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await dashboardService.obterGestaoFinanceira());
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Não foi possível carregar o dashboard financeiro.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardService
      .obterGestaoFinanceira()
      .then((response) => {
        if (active) setData(response);
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Não foi possível carregar o dashboard financeiro.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <ProtectedRoute permission="conta_pagar:pagina">
      <Stack gap={6} pb={8} color="fg.primary">
        <Flex
          as="header"
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', lg: 'center' }}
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
              <Icon icon="lucide:chart-no-axes-combined" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Dashboard Financeiro
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Visão executiva das despesas e obrigações
              </Text>
            </Box>
          </Flex>

          <Flex wrap="wrap" align="center" gap={2} justify="flex-end">
            <Can permission="conta_pagar:criar">
              <QuickLink href="/contas-pagar" icon="lucide:plus" label="Nova conta" primary />
            </Can>
            <Can permission="nota_fiscal:pagina">
              <QuickLink href="/notas-fiscais" icon="lucide:receipt-text" label="Notas fiscais" />
            </Can>
            <Can permission="boleto:pagina">
              <QuickLink href="/boletos" icon="lucide:barcode" label="Boletos" />
            </Can>
            <IconButton
              type="button"
              onClick={() => void load()}
              disabled={loading}
              title="Atualizar indicadores"
              aria-label="Atualizar indicadores"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Box as="span" display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={15} height={15} />
              </Box>
            </IconButton>
          </Flex>
        </Flex>

        {error ? (
          <Flex
            minH="80"
            direction="column"
            align="center"
            justify="center"
            rounded="2xl"
            borderWidth="1px"
            borderColor={{ base: 'red.200', _dark: 'red.800' }}
            bg={{ base: 'red.50', _dark: 'red.950' }}
            p={8}
            textAlign="center"
          >
            <Box color="red.500" mb={3}>
              <Icon icon="lucide:circle-alert" width={36} height={36} />
            </Box>
            <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
              Falha ao carregar o painel
            </Heading>
            <Text mt={1} maxW="md" fontSize="sm" color="fg.secondary">
              {error}
            </Text>
            <Button
              type="button"
              onClick={() => void load()}
              mt={5}
              rounded="xl"
              colorPalette="red"
              size="sm"
              px={5}
              py={2.5}
              fontSize="xs"
              fontWeight="semibold"
            >
              Tentar novamente
            </Button>
          </Flex>
        ) : loading || !data ? (
          <DashboardLoading />
        ) : (
          <>
            <SimpleGrid as="section" columns={{ base: 1, sm: 2, xl: 4 }} gap={4}>
              <KpiCard
                icon="lucide:wallet-cards"
                label="Saldo em aberto"
                value={money(data.saldo_aberto)}
                helper="Obrigações pendentes"
                tone="blue"
              />
              <KpiCard
                icon="lucide:triangle-alert"
                label="Total vencido"
                value={money(data.valor_vencido)}
                helper={`${data.quantidade_vencida} conta(s) em atraso`}
                tone="red"
              />
              <KpiCard
                icon="lucide:badge-check"
                label="Pago neste mês"
                value={money(data.pago_no_mes)}
                helper="Pagamentos realizados"
                tone="emerald"
              />
              <KpiCard
                icon="lucide:calendar-clock"
                label="Próximos 7 dias"
                value={money(data.valor_proximos_7_dias)}
                helper={`${data.quantidade_proximos_7_dias} vencimento(s)`}
                tone="amber"
              />
            </SimpleGrid>

            {data.quantidade_vencida > 0 && (
              <ChakraLink
                asChild
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                gap={4}
                rounded="2xl"
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                px={5}
                py={4}
                textDecoration="none"
                transition="colors 0.15s"
                _hover={{ borderColor: { base: 'red.300', _dark: 'red.700' }, textDecoration: 'none' }}
              >
                <Link href="/contas-pagar">
                  <HStack gap={3.5}>
                    <Flex
                      w={10}
                      h={10}
                      rounded="xl"
                      bg={{ base: 'red.100', _dark: 'red.900' }}
                      align="center"
                      justify="center"
                      color={{ base: 'red.600', _dark: 'red.400' }}
                      flexShrink={0}
                    >
                      <Icon icon="lucide:bell-ring" width={20} height={20} />
                    </Flex>
                    <Box>
                      <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                        Existem contas vencidas que precisam de atenção
                      </Text>
                      <Text fontSize="xs" color="fg.secondary">
                        Revise os pagamentos pendentes e possíveis encargos.
                      </Text>
                    </Box>
                  </HStack>
                  <HStack
                    flexShrink={0}
                    gap={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'red.600', _dark: 'red.400' }}
                  >
                    <Text as="span">Ver contas</Text>
                    <Icon icon="lucide:chevron-right" width={16} height={16} />
                  </HStack>
                </Link>
              </ChakraLink>
            )}

            <Grid as="section" templateColumns={{ base: '1fr', xl: '1.6fr 1fr' }} gap={6}>
              <Panel
                title="Fluxo mensal"
                subtitle="Valores previstos por vencimento e pagamentos realizados"
                icon="lucide:chart-column"
              >
                <MonthlyChart data={data.fluxo_mensal} />
              </Panel>
              <Panel
                title="Saldo por categoria"
                subtitle="Concentração das obrigações em aberto"
                icon="lucide:chart-bar-big"
              >
                <CategoryChart data={data.despesas_por_categoria} />
              </Panel>
            </Grid>

            <Grid as="section" templateColumns={{ base: '1fr', xl: '1.6fr 1fr' }} gap={6}>
              <Panel
                title="Contas prioritárias"
                subtitle="Ordenadas pela data de vencimento"
                icon="lucide:list-checks"
                action={
                  <ChakraLink
                    asChild
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                  >
                    <Link href="/contas-pagar">Ver todas</Link>
                  </ChakraLink>
                }
              >
                <Box overflowX="auto">
                  {data.proximas_contas.length ? (
                    <Table.Root size="sm" minW="650px">
                      <Table.Header>
                        <Table.Row bg="transparent" borderBottomWidth="1px" borderColor="border.subtle">
                          <SortableColumnHeader label="Conta" field="descricao" ordering={ordering} onSort={toggleSort} />
                          <SortableColumnHeader label="Categoria" field="categoria" ordering={ordering} onSort={toggleSort} />
                          <SortableColumnHeader label="Vencimento" field="data_vencimento" ordering={ordering} onSort={toggleSort} />
                          <SortableColumnHeader label="Saldo" field="saldo" ordering={ordering} onSort={toggleSort} />
                          <SortableColumnHeader label="Situação" field="status" ordering={ordering} onSort={toggleSort} />
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {proximasContasOrdenadas.map((conta) => (
                          <Table.Row
                            key={conta.id}
                            transition="background 0.15s"
                            _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}
                          >
                            <Table.Cell px={4} py={3} borderColor="border.subtle">
                              <Text maxW="60" truncate fontSize="sm" fontWeight="semibold" color="fg.primary">
                                {conta.descricao}
                              </Text>
                              <Text maxW="60" truncate fontSize="xs" color="fg.muted">
                                {conta.beneficiario}
                              </Text>
                            </Table.Cell>
                            <Table.Cell px={4} py={3} fontSize="xs" fontWeight="medium" color="fg.secondary" borderColor="border.subtle">
                              {conta.categoria}
                            </Table.Cell>
                            <Table.Cell
                              px={4}
                              py={3}
                              fontSize="xs"
                              fontWeight="semibold"
                              fontVariantNumeric="tabular-nums"
                              color={
                                conta.vencida
                                  ? { base: 'red.600', _dark: 'red.400' }
                                  : 'fg.secondary'
                              }
                              borderColor="border.subtle"
                            >
                              {localDate(conta.data_vencimento)}
                            </Table.Cell>
                            <Table.Cell
                              px={4}
                              py={3}
                              fontSize="sm"
                              fontWeight="bold"
                              color="fg.primary"
                              fontVariantNumeric="tabular-nums"
                              borderColor="border.subtle"
                            >
                              {money(conta.saldo)}
                            </Table.Cell>
                            <Table.Cell px={4} py={3} borderColor="border.subtle">
                              <Badge
                                colorPalette={conta.vencida ? 'red' : 'amber'}
                                variant="subtle"
                                rounded="full"
                                px={2.5}
                                py={0.5}
                                fontSize="xs"
                                fontWeight="semibold"
                                borderWidth="1px"
                                borderColor={
                                  conta.vencida
                                    ? { base: 'red.200', _dark: 'red.800' }
                                    : { base: 'amber.200', _dark: 'amber.800' }
                                }
                              >
                                {conta.vencida
                                  ? 'Vencida'
                                  : conta.status === 'PARCIALMENTE_PAGA'
                                    ? 'Parcial'
                                    : 'Pendente'}
                              </Badge>
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Root>
                  ) : (
                    <EmptyBlock icon="lucide:badge-check" text="Nenhuma obrigação financeira em aberto." />
                  )}
                </Box>
              </Panel>

              <Panel title="Documentos financeiros" subtitle="Movimentação documental do período" icon="lucide:files">
                <SimpleGrid columns={{ base: 1, sm: 2, xl: 1 }} gap={3}>
                  <DocumentRow
                    href="/notas-fiscais"
                    icon="lucide:receipt-text"
                    label="Notas fiscais no mês"
                    value={String(data.documentos.notas_fiscais_no_mes)}
                    detail={money(data.documentos.valor_notas_no_mes)}
                    tone="blue"
                  />
                  <DocumentRow
                    href="/boletos"
                    icon="lucide:barcode"
                    label="Boletos em aberto"
                    value={String(data.documentos.boletos_abertos)}
                    detail={`${data.documentos.boletos_vencidos} vencido(s)`}
                    tone={data.documentos.boletos_vencidos ? 'red' : 'emerald'}
                  />
                </SimpleGrid>
                <Box
                  mt={4}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  px={4}
                  py={3}
                  fontSize="xs"
                  fontWeight="medium"
                  color="fg.muted"
                >
                  Indicadores atualizados em {localDate(data.referencia)}.
                </Box>
              </Panel>
            </Grid>
          </>
        )}
      </Stack>
    </ProtectedRoute>
  );
}

function QuickLink({
  href,
  icon,
  label,
  primary = false,
}: {
  href: string;
  icon: string;
  label: string;
  primary?: boolean;
}) {
  return (
    <ChakraLink
      asChild
      display="inline-flex"
      alignItems="center"
      gap={2}
      rounded="xl"
      px={4}
      py={2.5}
      fontSize="xs"
      fontWeight="semibold"
      textDecoration="none"
      transition="all 0.15s"
      _active={{ transform: 'scale(0.98)' }}
      {...(primary
        ? {
            bg: 'brand.600',
            color: 'white',
            shadow: 'sm',
            _hover: { bg: 'brand.700', textDecoration: 'none' },
          }
        : {
            borderWidth: '1px',
            borderColor: 'border.subtle',
            bg: 'bg.surface',
            color: 'fg.secondary',
            _hover: {
              borderColor: { base: 'brand.300', _dark: 'brand.700' },
              color: { base: 'brand.600', _dark: 'brand.400' },
              textDecoration: 'none',
            },
          })}
    >
      <Link href={href}>
        <Icon icon={icon} width={16} height={16} />
        {label}
      </Link>
    </ChakraLink>
  );
}

const kpiToneStyles = {
  blue: {
    bg: { base: 'brand.50', _dark: 'brand.950' },
    borderColor: { base: 'brand.200', _dark: 'brand.800' },
    color: { base: 'brand.600', _dark: 'brand.400' },
  },
  red: {
    bg: { base: 'red.50', _dark: 'red.950' },
    borderColor: { base: 'red.200', _dark: 'red.800' },
    color: { base: 'red.600', _dark: 'red.400' },
  },
  emerald: {
    bg: { base: 'emerald.50', _dark: 'emerald.950' },
    borderColor: { base: 'emerald.200', _dark: 'emerald.800' },
    color: { base: 'emerald.600', _dark: 'emerald.400' },
  },
  amber: {
    bg: { base: 'amber.50', _dark: 'amber.950' },
    borderColor: { base: 'amber.200', _dark: 'amber.800' },
    color: { base: 'amber.600', _dark: 'amber.400' },
  },
};

function KpiCard({
  icon,
  label,
  value,
  helper,
  tone,
}: {
  icon: string;
  label: string;
  value: string;
  helper: string;
  tone: 'blue' | 'red' | 'emerald' | 'amber';
}) {
  return (
    <Box
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      p={{ base: 4, sm: 5 }}
      shadow="xs"
    >
      <Flex align="flex-start" justify="space-between" gap={3}>
        <Box minW={0}>
          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
            {label}
          </Text>
          <Text
            mt={2}
            fontSize="2xl"
            fontWeight="bold"
            color="fg.primary"
            letterSpacing="tight"
            fontVariantNumeric="tabular-nums"
          >
            {value}
          </Text>
          <Text mt={1} fontSize="xs" color="fg.muted">
            {helper}
          </Text>
        </Box>
        <Flex
          w={11}
          h={11}
          rounded="xl"
          borderWidth="1px"
          align="center"
          justify="center"
          flexShrink={0}
          {...kpiToneStyles[tone]}
        >
          <Icon icon={icon} width={20} height={20} />
        </Flex>
      </Flex>
    </Box>
  );
}

function Panel({
  title,
  subtitle,
  icon,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  icon: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Box
      overflow="hidden"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      shadow="xs"
    >
      <Flex
        as="header"
        align="center"
        justify="space-between"
        gap={4}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        px={5}
        py={4}
      >
        <HStack gap={3}>
          <Flex
            w={9}
            h={9}
            rounded="xl"
            bg={{ base: 'brand.50', _dark: 'brand.950' }}
            borderWidth="1px"
            borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
            align="center"
            justify="center"
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            flexShrink={0}
          >
            <Icon icon={icon} width={16} height={16} />
          </Flex>
          <Box>
            <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
              {title}
            </Heading>
            <Text fontSize="xs" color="fg.muted">
              {subtitle}
            </Text>
          </Box>
        </HStack>
        {action}
      </Flex>
      <Box p={5}>{children}</Box>
    </Box>
  );
}

function MonthlyChart({ data }: { data: DashboardFinanceiro['fluxo_mensal'] }) {
  const max = Math.max(1, ...data.flatMap((item) => [Number(item.previsto), Number(item.pago)]));
  return (
    <Box>
      <Flex h="56" align="flex-end" gap={3} borderBottomWidth="1px" borderColor="border.subtle" px={2}>
        {data.map((item) => (
          <Flex key={item.competencia} h="full" flex="1" direction="column" justify="flex-end">
            <Flex h="82%" align="flex-end" justify="center" gap={1.5}>
              <Box
                title={`Previsto: ${money(item.previsto)}`}
                w="full"
                maxW={8}
                roundedTop="md"
                bg={{ base: 'brand.200', _dark: 'brand.900' }}
                transition="all 0.15s"
                _hover={{ bg: { base: 'brand.300', _dark: 'brand.800' } }}
                style={{ height: `${Math.max(item.previsto ? 4 : 0, (Number(item.previsto) / max) * 100)}%` }}
              />
              <Box
                title={`Pago: ${money(item.pago)}`}
                w="full"
                maxW={8}
                roundedTop="md"
                bg="emerald.500"
                transition="all 0.15s"
                _hover={{ bg: 'emerald.600' }}
                style={{ height: `${Math.max(item.pago ? 4 : 0, (Number(item.pago) / max) * 100)}%` }}
              />
            </Flex>
            <Text
              py={3}
              textAlign="center"
              fontSize="xs"
              fontWeight="semibold"
              textTransform="capitalize"
              color="fg.muted"
            >
              {monthName(item.competencia)}
            </Text>
          </Flex>
        ))}
      </Flex>
      <Flex mt={4} wrap="wrap" align="center" justify="space-between" gap={3}>
        <HStack gap={4} fontSize="xs" fontWeight="medium" color="fg.secondary">
          <HStack gap={1.5}>
            <Box w={2.5} h={2.5} rounded="sm" bg={{ base: 'brand.200', _dark: 'brand.900' }} />
            <Text as="span">Previsto</Text>
          </HStack>
          <HStack gap={1.5}>
            <Box w={2.5} h={2.5} rounded="sm" bg="emerald.500" />
            <Text as="span">Pago</Text>
          </HStack>
        </HStack>
        <Text fontSize="xs" fontWeight="medium" color="fg.muted" fontVariantNumeric="tabular-nums">
          Maior valor: {shortMoney(max)}
        </Text>
      </Flex>
    </Box>
  );
}

function CategoryChart({ data }: { data: DashboardFinanceiro['despesas_por_categoria'] }) {
  const max = Math.max(1, ...data.map((item) => Number(item.valor)));
  if (!data.length) {
    return <EmptyBlock icon="lucide:chart-no-axes-column" text="Nenhuma despesa em aberto por categoria." />;
  }
  return (
    <Stack gap={4}>
      {data.map((item) => (
        <Box key={item.categoria}>
          <Flex mb={1.5} align="center" justify="space-between" gap={3}>
            <Text truncate fontSize="xs" fontWeight="semibold" color="fg.secondary">
              {item.categoria}
            </Text>
            <Text flexShrink={0} fontSize="xs" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {money(item.valor)}
            </Text>
          </Flex>
          <Box h={2} overflow="hidden" rounded="full" bg={{ base: 'slate.100', _dark: 'slate.800' }}>
            <Box
              h="full"
              rounded="full"
              bgGradient="to-r"
              gradientFrom="brand.600"
              gradientTo="sky.400"
              style={{ width: `${(Number(item.valor) / max) * 100}%` }}
            />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

function DocumentRow({
  href,
  icon,
  label,
  value,
  detail,
  tone,
}: {
  href: string;
  icon: string;
  label: string;
  value: string;
  detail: string;
  tone: 'blue' | 'red' | 'emerald';
}) {
  return (
    <ChakraLink
      asChild
      display="flex"
      alignItems="center"
      gap={4}
      rounded="xl"
      borderWidth="1px"
      borderColor="border.subtle"
      p={4}
      textDecoration="none"
      transition="all 0.15s"
      _hover={{
        borderColor: { base: 'brand.300', _dark: 'brand.700' },
        bg: { base: 'brand.50/40', _dark: 'slate.800/40' },
        textDecoration: 'none',
      }}
    >
      <Link href={href}>
        <Flex
          w={11}
          h={11}
          rounded="xl"
          borderWidth="1px"
          align="center"
          justify="center"
          flexShrink={0}
          {...kpiToneStyles[tone]}
        >
          <Icon icon={icon} width={20} height={20} />
        </Flex>
        <Box minW={0} flex="1">
          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
            {label}
          </Text>
          <Flex align="baseline" justify="space-between" gap={3} mt={0.5}>
            <Text fontSize="2xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {value}
            </Text>
            <Text
              truncate
              fontSize="xs"
              fontWeight="semibold"
              fontVariantNumeric="tabular-nums"
              color={tone === 'red' ? { base: 'red.600', _dark: 'red.400' } : 'fg.muted'}
            >
              {detail}
            </Text>
          </Flex>
        </Box>
        <Box color="fg.muted" flexShrink={0}>
          <Icon icon="lucide:chevron-right" width={16} height={16} />
        </Box>
      </Link>
    </ChakraLink>
  );
}

function EmptyBlock({ icon, text }: { icon: string; text: string }) {
  return (
    <Flex minH="40" direction="column" align="center" justify="center" textAlign="center" color="fg.muted">
      <Box mb={2.5}>
        <Icon icon={icon} width={28} height={28} />
      </Box>
      <Text fontSize="xs" fontWeight="semibold">
        {text}
      </Text>
    </Flex>
  );
}

function DashboardLoading() {
  return (
    <Stack gap={6}>
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap={4}>
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </SimpleGrid>
      <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6}>
        <Skeleton h="80" rounded="2xl" />
        <Skeleton h="80" rounded="2xl" />
      </SimpleGrid>
    </Stack>
  );
}
