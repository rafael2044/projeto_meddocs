'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  Badge,
  Box,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useDashboard } from './useDashboard';
import { ProtectedRoute } from '@/components/ProtectedRoute';

type AccentTone = 'brand' | 'emerald' | 'rose' | 'amber' | 'slate';

const TONE_STYLES = {
  brand: { bg: { base: 'brand.50', _dark: 'brand.950/35' }, color: { base: 'brand.600', _dark: 'brand.400' }, border: { base: 'brand.200', _dark: 'brand.800' } },
  emerald: { bg: { base: 'emerald.50', _dark: 'emerald.950/35' }, color: { base: 'emerald.600', _dark: 'emerald.400' }, border: { base: 'emerald.200', _dark: 'emerald.800' } },
  rose: { bg: { base: 'rose.50', _dark: 'rose.950/35' }, color: { base: 'rose.600', _dark: 'rose.400' }, border: { base: 'rose.200', _dark: 'rose.800' } },
  amber: { bg: { base: 'amber.50', _dark: 'amber.950/35' }, color: { base: 'amber.600', _dark: 'amber.400' }, border: { base: 'amber.200', _dark: 'amber.800' } },
  slate: { bg: { base: 'bg.subtle', _dark: 'bg.subtle' }, color: { base: 'fg.secondary', _dark: 'fg.secondary' }, border: { base: 'border.subtle', _dark: 'border.subtle' } },
};

export default function DashboardPage() {
  const {
    user,
    nivel_acesso,
    canSeeAdminWidgets,
    canSeeRecepcaoWidgets,
    canSeeFilaAtendimento,
    canSeeFilaTriagem,
    canSeeInternacaoWidgets,
    canSeeEstoqueWidgets,
    canSeeComercialWidgets,
    estatisticas,
    saudacao,
    taxaOcupacao,
    isLoading,
  } = useDashboard();

  const dataFormatada = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <ProtectedRoute permission="dashboard:pagina">
      <Flex as="main" direction="column" h="calc(100vh - 5.5rem)" minH={0}
        bg="bg.surface" color="fg.primary" borderWidth="1px" borderColor="border.subtle" rounded="md" overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
        <Flex as="header" px={{ base: 5, md: 7 }} py={{ base: 4, md: 5 }} borderBottomWidth="1px" borderColor="border.subtle"
          direction={{ base: 'column', md: 'row' }} align={{ base: 'flex-start', md: 'center' }} justify="space-between" gap={4} flexShrink={0}>
          <Box minW={0}>
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.18em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>
              VISÃO OPERACIONAL • MEDDOCS
            </Text>
            <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} fontWeight="700" letterSpacing="-0.03em" lineHeight={1.1}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>
              {saudacao}, {user?.nome || 'Usuário'}
            </Heading>
            <Text fontSize="xs" color="fg.muted" textTransform="capitalize" mt={2}>{dataFormatada}</Text>
          </Box>
          <HStack gap={2} px={3} py={2} bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm">
            <Icon icon="lucide:badge-check" width={14} height={14} />
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em">{nivel_acesso}</Text>
          </HStack>
        </Flex>
        <Box flex={1} minH={0} overflowY="auto" px={{ base: 5, md: 7 }} py={6}>
          <Stack gap={7}>
        {/* Visão Geral (Admin / Gestor) */}
        {canSeeAdminWidgets && (
          <Stack as="section" gap={3.5}>
            <SectionTitle title="Visão Geral" subtitle="Indicadores consolidados da unidade" />

            {isLoading ? (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap="1px" bg="border.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm" overflow="hidden">
                <DashboardSkeleton />
                <DashboardSkeleton />
                <DashboardSkeleton />
                <DashboardSkeleton />
              </SimpleGrid>
            ) : (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap="1px" bg="border.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm" overflow="hidden">
                <KpiCard
                  icon="lucide:users"
                  label="Pacientes Cadastrados"
                  value={estatisticas.total_pacientes}
                  tone="brand"
                  href="/pacientes"
                />
                <KpiCard
                  icon="lucide:clock"
                  label="Aguardando Atendimento"
                  value={estatisticas.aguardando_atendimento_medico}
                  tone="amber"
                  href="/fila-atendimento"
                />
                <KpiCard
                  icon="lucide:check-circle-2"
                  label="Atendimentos Hoje"
                  value={estatisticas.atendimento_realizados}
                  tone="emerald"
                  href="/atendimentos"
                />
                <KpiCard
                  icon="lucide:stethoscope"
                  label="Profissionais Ativos"
                  value={estatisticas.total_profissionais}
                  tone="brand"
                  href="/profissionais"
                />
              </SimpleGrid>
            )}

            {(estatisticas.top_diagnosticos?.length ?? 0) > 0 && (
              <Box
                p={5}
                bg="bg.surface"
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <HStack justify="space-between" mb={3}>
                  <HStack gap={2}>
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                      <Icon icon="lucide:activity" width={16} height={16} />
                    </Box>
                    <Heading as="h3" fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.05em" color="fg.primary">
                      Principais Diagnósticos (CID-10)
                    </Heading>
                  </HStack>
                  <Text fontSize="xs" color="fg.muted">
                    Mais registrados
                  </Text>
                </HStack>
                <Flex wrap="wrap" gap={2}>
                  {estatisticas.top_diagnosticos?.map((cid, idx) => (
                    <HStack
                      key={idx}
                      gap={2}
                      px={3}
                      py={1.5}
                      bg="bg.subtle"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                        {cid.nome}
                      </Text>
                      <Badge
                        px={1.5}
                        py={0.5}
                        rounded="md"
                        bg={{ base: 'brand.50', _dark: 'brand.950/35' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                      >
                        {cid.total}
                      </Badge>
                    </HStack>
                  ))}
                </Flex>
              </Box>
            )}
          </Stack>
        )}

        {/* Fluxo de Atendimento */}
        {(canSeeRecepcaoWidgets || canSeeFilaTriagem || canSeeFilaAtendimento) && (
          <Stack as="section" gap={3.5}>
            <SectionTitle title="Fluxo de Atendimento" subtitle="Acesso rápido às filas e agendas do dia" />

            {isLoading ? (
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <DashboardSkeleton />
                <DashboardSkeleton />
              </SimpleGrid>
            ) : (
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                {canSeeRecepcaoWidgets && (
                  <FlowCard
                    icon="lucide:calendar-clock"
                    label="Agendamentos para Hoje"
                    count={estatisticas.agendamentos_para_hoje}
                    link="/agendamentos"
                    linkText="Abrir agenda"
                    tone="amber"
                  />
                )}
                {canSeeRecepcaoWidgets && (
                  <FlowCard
                    icon="lucide:clipboard-list"
                    label="Aguardando Abertura de Ficha"
                    count={estatisticas.aguardando_abertura_de_ficha}
                    link="/abertura-ficha"
                    linkText="Abrir recepção"
                    tone="brand"
                  />
                )}
                {canSeeFilaTriagem && (
                  <FlowCard
                    icon="lucide:heart-pulse"
                    label="Aguardando Triagem"
                    count={estatisticas.aguardando_triagem}
                    link="/fila-triagem"
                    linkText="Ir para triagem"
                    tone="rose"
                  />
                )}
                {canSeeFilaAtendimento && (
                  <FlowCard
                    icon="lucide:user-check"
                    label="Meus Atendimentos Hoje"
                    count={estatisticas.consultas_profissional_hoje}
                    link="/fila-atendimento"
                    linkText="Ver atendimentos"
                    tone="emerald"
                  />
                )}
              </SimpleGrid>
            )}
          </Stack>
        )}

        {/* Desempenho Operacional */}
        {(canSeeRecepcaoWidgets || canSeeFilaAtendimento) && (
          <Stack as="section" gap={3.5}>
            <SectionTitle title="Desempenho" subtitle="Eficiência do fluxo ambulatorial" />
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
              <MetricCard
                icon="lucide:timer"
                label="Tempo Médio de Espera"
                value={estatisticas.tempo_medio_espera || '15 min'}
                tone="brand"
              />
              <MetricCard
                icon="lucide:calendar-x"
                label="Taxa de Absenteísmo"
                value={`${estatisticas.taxa_absenteismo || 0}%`}
                tone="rose"
              />
            </SimpleGrid>
          </Stack>
        )}

        {/* Gestão Hospitalar, Suprimentos e Comercial */}
        {(canSeeInternacaoWidgets || canSeeEstoqueWidgets || canSeeComercialWidgets) && (
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
            {/* Hospitalar / Internação */}
            {canSeeInternacaoWidgets && (
              <Stack as="section" gap={3.5}>
                <SectionTitle title="Hospitalar" subtitle="Ocupação de leitos e internações" />

                {isLoading ? (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <DashboardSkeleton />
                    <DashboardSkeleton />
                  </SimpleGrid>
                ) : (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box
                      asChild
                      bg="bg.surface"
                      p={5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      display="flex"
                      flexDirection="column"
                      justifyContent="space-between"
                      minH="152px"
                      transition="all 0.15s"
                      _hover={{ borderColor: 'brand.400', bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                    >
                      <Link href="/quadro-internacoes">
                        <HStack justify="space-between">
                          <Text fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.05em" color="fg.muted">
                            Internações Ativas
                          </Text>
                          <ToneIcon icon="lucide:bed-double" tone="rose" />
                        </HStack>
                        <Box mt={4}>
                          <Heading
                            as="h3"
                            fontSize="3xl"
                            fontFamily="mono"
                            fontWeight="bold"
                            color="fg.primary"
                            letterSpacing="tight"
                            fontVariantNumeric="tabular-nums"
                            lineHeight={1.1}
                          >
                            {estatisticas.internacoes_ativas || 0}
                          </Heading>
                          <Text fontSize="xs" color="fg.muted" mt={1}>
                            Pacientes internados
                          </Text>
                        </Box>
                      </Link>
                    </Box>

                    <Box
                      asChild
                      bg="bg.surface"
                      p={5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      display="flex"
                      flexDirection="column"
                      justifyContent="space-between"
                      minH="152px"
                      transition="all 0.15s"
                      _hover={{ borderColor: 'brand.400', bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                    >
                      <Link href="/leitos">
                        <HStack justify="space-between">
                          <Text fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.05em" color="fg.muted">
                            Taxa de Ocupação
                          </Text>
                          <ToneIcon icon="lucide:pie-chart" tone="brand" />
                        </HStack>
                        <Box mt={4}>
                          <HStack align="baseline" gap={2}>
                            <Heading
                              as="h3"
                              fontSize="3xl"
                            fontFamily="mono"
                              fontWeight="bold"
                              color="fg.primary"
                              letterSpacing="tight"
                              fontVariantNumeric="tabular-nums"
                              lineHeight={1.1}
                            >
                              {taxaOcupacao}%
                            </Heading>
                            <Text fontSize="xs" fontFamily="mono" color="fg.muted" fontVariantNumeric="tabular-nums">
                              ({estatisticas.leitos_ocupados}/{estatisticas.total_leitos})
                            </Text>
                          </HStack>
                          <Box w="full" bg="bg.subtle" h={2} mt={3} rounded="sm" overflow="hidden">
                            <Box
                              h="full"
                              rounded="sm"
                              transition="width 0.6s ease"
                              bg={
                                taxaOcupacao > 80
                                  ? 'rose.500'
                                  : taxaOcupacao > 50
                                    ? 'amber.500'
                                    : 'brand.600'
                              }
                              style={{ width: `${Math.min(100, taxaOcupacao)}%` }}
                            />
                          </Box>
                        </Box>
                      </Link>
                    </Box>
                  </SimpleGrid>
                )}
              </Stack>
            )}

            {/* Suprimentos & Comercial */}
            {(canSeeEstoqueWidgets || canSeeComercialWidgets) && (
              <Stack as="section" gap={4}>
                {canSeeEstoqueWidgets && (
                  <Stack gap={3.5}>
                    <SectionTitle title="Suprimentos" subtitle="Produtos e fornecedores ativos" />

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap="1px" bg="border.subtle" borderWidth="1px" borderColor="border.subtle" rounded="sm" overflow="hidden">
                      <KpiCard
                        icon="lucide:package"
                        label="Produtos Ativos"
                        value={estatisticas.produtos_ativos}
                        tone="amber"
                        href="/produtos"
                      />
                      <KpiCard
                        icon="lucide:truck"
                        label="Fornecedores Ativos"
                        value={estatisticas.fornecedores_ativos}
                        tone="slate"
                        href="/fornecedores"
                      />
                    </SimpleGrid>

                    {!isLoading && (estatisticas.estoque_critico_count ?? 0) > 0 && (
                      <AlertBanner
                        icon="lucide:alert-triangle"
                        tone="amber"
                        href="/produtos"
                      >
                        Estoque Crítico:{' '}
                        <Box as="span" fontFamily="mono" fontWeight="bold" fontVariantNumeric="tabular-nums">
                          {estatisticas.estoque_critico_count || 0}
                        </Box>{' '}
                        itens abaixo do mínimo
                      </AlertBanner>
                    )}
                  </Stack>
                )}

                {canSeeComercialWidgets && !isLoading && (
                  <Stack gap={3.5}>
                    <Flex
                      asChild
                      bg="bg.surface"
                      p={5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      align="center"
                      justify="space-between"
                      transition="all 0.15s"
                      _hover={{ borderColor: 'emerald.400', bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                    >
                      <Link href="/pacotes">
                        <HStack gap={3.5}>
                          <ToneIcon icon="lucide:wallet" tone="emerald" />
                          <Box>
                            <Text fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.05em" color="fg.muted">
                              Comercial
                            </Text>
                            <Heading as="h3" fontSize="lg" fontWeight="700" color="fg.primary" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>
                              Pacotes Ativos
                            </Heading>
                          </Box>
                        </HStack>
                        <Box textAlign="right">
                          <Heading
                            as="span"
                            fontSize="2xl"
                            fontFamily="mono"
                            fontWeight="bold"
                            color="fg.primary"
                            fontVariantNumeric="tabular-nums"
                          >
                            {estatisticas.pacotes_ativos || 0}
                          </Heading>
                          <Text fontSize="xs" color="fg.muted">
                            em vigor
                          </Text>
                        </Box>
                      </Link>
                    </Flex>

                    {(estatisticas.pacotes_renovacao_count ?? 0) > 0 && (
                      <AlertBanner icon="lucide:award" tone="brand" href="/pacotes">
                        Renovação:{' '}
                        <Box as="span" fontFamily="mono" fontWeight="bold" fontVariantNumeric="tabular-nums">
                          {estatisticas.pacotes_renovacao_count || 0}
                        </Box>{' '}
                        pacotes próximos do vencimento
                      </AlertBanner>
                    )}
                  </Stack>
                )}
              </Stack>
            )}
          </SimpleGrid>
        )}
          </Stack>
        </Box>
      </Flex>
    </ProtectedRoute>
  );
}

/* -------------------------------------------------------------------------- */
/* Componentes Auxiliares                                                     */
/* -------------------------------------------------------------------------- */

function DashboardSkeleton() {
  return (
    <Box bg="bg.surface" p={5} minH="122px" borderWidth="1px" borderColor="border.subtle" rounded="sm">
      <Skeleton h="10px" w="60%" rounded="sm" mb={5} />
      <Skeleton h="32px" w="35%" rounded="sm" />
    </Box>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const numbers: Record<string, string> = { 'Visão Geral': '01', 'Fluxo de Atendimento': '02', Desempenho: '03', Hospitalar: '04', Suprimentos: '05' };
  return (
    <Flex align="baseline" justify="space-between" gap={3} wrap="wrap" borderBottomWidth="1px" borderColor="border.subtle" pb={3}>
      <Heading as="h2" fontFamily="mono" fontSize="11px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.secondary">
        {numbers[title]} / {title}
      </Heading>
      {subtitle && <Text fontSize="xs" color="fg.muted">{subtitle}</Text>}
    </Flex>
  );
}

function ToneIcon({ icon, tone }: { icon: string; tone: AccentTone }) {
  const s = TONE_STYLES[tone];
  return (
    <Flex boxSize={9} rounded="sm" bg={s.bg} color={s.color} align="center" justify="center" flexShrink={0} aria-hidden="true">
      <Icon icon={icon} width={18} height={18} />
    </Flex>
  );
}

function KpiCard({ icon, label, value, tone, href }: {
  icon: string; label: string; value?: number; tone: AccentTone; href?: string;
}) {
  const content = (
    <Flex bg="bg.surface" p={5} align="flex-start" justify="space-between" gap={3} minH="122px" h="full"
      transition="background 0.15s" _hover={href ? { bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } } : undefined}>
      <Box minW={0}>
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.06em" textTransform="uppercase" color="fg.muted">{label}</Text>
        <Text fontFamily="mono" fontSize="3xl" fontWeight="600" color="fg.primary" letterSpacing="-0.04em" mt={3} lineHeight={1.1} fontVariantNumeric="tabular-nums">
          {(value || 0).toLocaleString('pt-BR')}
        </Text>
      </Box>
      <ToneIcon icon={icon} tone={tone} />
    </Flex>
  );
  return href ? <Box asChild h="full" _focusVisible={{ outline: '2px solid', outlineColor: 'border.strong', outlineOffset: '-2px' }}><Link href={href}>{content}</Link></Box> : content;
}

function FlowCard({ icon, label, count, link, linkText, tone }: {
  icon: string; label: string; count?: number; link: string; linkText: string; tone: AccentTone;
}) {
  return (
    <Flex asChild bg="bg.surface" p={4} rounded="sm" borderWidth="1px" borderColor="border.subtle" align="center" justify="space-between" gap={4}
      transition="background 0.15s" _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' }, borderColor: 'border.strong' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.strong', outlineOffset: '2px' }}>
      <Link href={link}>
        <HStack gap={3} minW={0}>
          <ToneIcon icon={icon} tone={tone} />
          <Box minW={0}>
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.05em" color="fg.muted">{label}</Text>
            <Text fontFamily="mono" fontSize="2xl" fontWeight="600" color="fg.primary" lineHeight={1.15} fontVariantNumeric="tabular-nums" mt={1}>{count || 0}</Text>
          </Box>
        </HStack>
        <HStack gap={2} fontSize="xs" fontWeight="600" color={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0}>
          <Text display={{ base: 'none', sm: 'inline' }}>{linkText}</Text>
          <Icon icon="lucide:arrow-up-right" width={15} height={15} />
        </HStack>
      </Link>
    </Flex>
  );
}

function MetricCard({ icon, label, value, tone }: { icon: string; label: string; value: string; tone: AccentTone }) {
  return (
    <Flex bg="bg.subtle" p={4} rounded="sm" borderWidth="1px" borderColor="border.subtle" align="center" gap={3}>
      <ToneIcon icon={icon} tone={tone} />
      <Box minW={0}>
        <Text fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.05em" color="fg.muted">{label}</Text>
        <Text fontFamily="mono" fontSize="2xl" fontWeight="600" color="fg.primary" lineHeight={1.15} fontVariantNumeric="tabular-nums" mt={1}>{value}</Text>
      </Box>
    </Flex>
  );
}

function AlertBanner({ icon, tone, href, children }: { icon: string; tone: AccentTone; href: string; children: ReactNode }) {
  const s = TONE_STYLES[tone];
  return (
    <Flex asChild px={4} py={3} bg={s.bg} borderWidth="1px" borderLeftWidth="3px" borderColor={s.border} borderLeftColor={s.color} rounded="sm"
      align="center" justify="space-between" gap={3} _hover={{ borderColor: s.color }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.strong', outlineOffset: '2px' }}>
      <Link href={href}>
        <HStack gap={2.5} minW={0}>
          <Box color={s.color} flexShrink={0} display="inline-flex"><Icon icon={icon} width={16} height={16} /></Box>
          <Text fontSize="xs" color="fg.primary">{children}</Text>
        </HStack>
        <Box color={s.color} flexShrink={0} display="inline-flex"><Icon icon="lucide:chevron-right" width={15} height={15} /></Box>
      </Link>
    </Flex>
  );
}
