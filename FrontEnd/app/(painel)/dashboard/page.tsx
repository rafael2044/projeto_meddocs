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
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useDashboard } from './useDashboard';
import { CardSkeleton } from '@/components/Skeleton';
import { ProtectedRoute } from '@/components/ProtectedRoute';

type AccentTone = 'brand' | 'emerald' | 'purple' | 'rose' | 'amber' | 'red' | 'slate';

const TONE_STYLES: Record<
  AccentTone,
  {
    bg: { base: string; _dark: string };
    color: { base: string; _dark: string };
    border: { base: string; _dark: string };
  }
> = {
  brand: {
    bg: { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.14)' },
    color: { base: 'brand.600', _dark: 'brand.400' },
    border: { base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.3)' },
  },
  emerald: {
    bg: { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' },
    color: { base: 'emerald.600', _dark: 'emerald.400' },
    border: { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' },
  },
  purple: {
    bg: { base: 'purple.50', _dark: 'rgba(168, 85, 247, 0.14)' },
    color: { base: 'purple.600', _dark: 'purple.400' },
    border: { base: 'purple.200', _dark: 'rgba(168, 85, 247, 0.3)' },
  },
  rose: {
    bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' },
    color: { base: 'rose.600', _dark: 'rose.400' },
    border: { base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' },
  },
  amber: {
    bg: { base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.14)' },
    color: { base: 'amber.600', _dark: 'amber.400' },
    border: { base: 'amber.200', _dark: 'rgba(245, 158, 11, 0.3)' },
  },
  red: {
    bg: { base: 'red.50', _dark: 'rgba(239, 68, 68, 0.14)' },
    color: { base: 'red.600', _dark: 'red.400' },
    border: { base: 'red.200', _dark: 'rgba(239, 68, 68, 0.3)' },
  },
  slate: {
    bg: { base: 'bg.subtle', _dark: 'bg.muted' },
    color: { base: 'fg.secondary', _dark: 'fg.secondary' },
    border: { base: 'border.subtle', _dark: 'border.subtle' },
  },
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
      <Stack gap={6} pb={8}>
        {/* Cabeçalho Minimalista */}
        <Flex
          direction={{ base: 'column', md: 'row' }}
          align={{ base: 'flex-start', md: 'center' }}
          justify="space-between"
          gap={4}
          pb={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
        >
          <HStack gap={3} align="center" minW={0}>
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
              <Icon icon="lucide:layout-dashboard" width={20} height={20} />
            </Flex>
            <Box minW={0}>
              <Heading
                as="h1"
                fontSize={{ base: 'xl', sm: '2xl' }}
                fontWeight="bold"
                color="fg.primary"
                letterSpacing="-0.02em"
                lineHeight={1.2}
              >
                {saudacao},{' '}
                <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  {user?.nome || 'Usuário'}
                </Box>
              </Heading>
              <HStack gap={1.5} mt={1} fontSize="xs" color="fg.muted" textTransform="capitalize">
                <Icon icon="lucide:calendar" width={13} height={13} />
                <Text as="span">{dataFormatada}</Text>
              </HStack>
            </Box>
          </HStack>

          <HStack
            gap={2}
            px={3}
            py={1.5}
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="full"
          >
            <Box w={2} h={2} rounded="full" bg="emerald.500" />
            <Text fontSize="xs" color="fg.muted">
              Perfil:
            </Text>
            <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
              {nivel_acesso}
            </Text>
          </HStack>
        </Flex>

        {/* Visão Geral (Admin / Gestor) */}
        {canSeeAdminWidgets && (
          <Stack as="section" gap={3.5}>
            <SectionTitle title="Visão Geral" subtitle="Indicadores consolidados da unidade" />

            {isLoading ? (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
              </SimpleGrid>
            ) : (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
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
                  href="/fila_atendimento"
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
                  tone="purple"
                  href="/profissionais"
                />
              </SimpleGrid>
            )}

            {(estatisticas.top_diagnosticos?.length ?? 0) > 0 && (
              <Box
                p={5}
                bg="bg.surface"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <HStack justify="space-between" mb={3}>
                  <HStack gap={2}>
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                      <Icon icon="lucide:activity" width={16} height={16} />
                    </Box>
                    <Heading as="h3" fontSize="xs" fontWeight="semibold" color="fg.primary">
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
                      rounded="lg"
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
                        bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                        fontSize="xs"
                        fontWeight="semibold"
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
                <CardSkeleton />
                <CardSkeleton />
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
                    link="/fila_triagem"
                    linkText="Ir para triagem"
                    tone="rose"
                  />
                )}
                {canSeeFilaAtendimento && (
                  <FlowCard
                    icon="lucide:user-check"
                    label="Meus Atendimentos Hoje"
                    count={estatisticas.consultas_profissional_hoje}
                    link="/fila_atendimento"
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
                tone="red"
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
                    <CardSkeleton />
                    <CardSkeleton />
                  </SimpleGrid>
                ) : (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box
                      asChild
                      bg="bg.surface"
                      p={5}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      display="flex"
                      flexDirection="column"
                      justifyContent="space-between"
                      minH="152px"
                      transition="all 0.15s"
                      _hover={{ borderColor: 'brand.400', shadow: 'sm' }}
                    >
                      <Link href="/quadro-internacoes">
                        <HStack justify="space-between">
                          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                            Internações Ativas
                          </Text>
                          <ToneIcon icon="lucide:bed-double" tone="rose" />
                        </HStack>
                        <Box mt={4}>
                          <Heading
                            as="h3"
                            fontSize="3xl"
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
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      display="flex"
                      flexDirection="column"
                      justifyContent="space-between"
                      minH="152px"
                      transition="all 0.15s"
                      _hover={{ borderColor: 'brand.400', shadow: 'sm' }}
                    >
                      <Link href="/leitos">
                        <HStack justify="space-between">
                          <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                            Taxa de Ocupação
                          </Text>
                          <ToneIcon icon="lucide:pie-chart" tone="brand" />
                        </HStack>
                        <Box mt={4}>
                          <HStack align="baseline" gap={2}>
                            <Heading
                              as="h3"
                              fontSize="3xl"
                              fontWeight="bold"
                              color="fg.primary"
                              letterSpacing="tight"
                              fontVariantNumeric="tabular-nums"
                              lineHeight={1.1}
                            >
                              {taxaOcupacao}%
                            </Heading>
                            <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                              ({estatisticas.leitos_ocupados}/{estatisticas.total_leitos})
                            </Text>
                          </HStack>
                          <Box w="full" bg="bg.subtle" h={2} mt={3} rounded="full" overflow="hidden">
                            <Box
                              h="full"
                              rounded="full"
                              transition="width 0.6s ease"
                              bg={
                                taxaOcupacao > 80
                                  ? 'red.500'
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

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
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
                        <Box as="span" fontWeight="bold" fontVariantNumeric="tabular-nums">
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
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      align="center"
                      justify="space-between"
                      transition="all 0.15s"
                      _hover={{ borderColor: 'emerald.400', shadow: 'sm' }}
                    >
                      <Link href="/pacotes">
                        <HStack gap={3.5}>
                          <ToneIcon icon="lucide:wallet" tone="emerald" />
                          <Box>
                            <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                              Comercial
                            </Text>
                            <Heading as="h3" fontSize="md" fontWeight="semibold" color="fg.primary">
                              Pacotes Ativos
                            </Heading>
                          </Box>
                        </HStack>
                        <Box textAlign="right">
                          <Heading
                            as="span"
                            fontSize="2xl"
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
                        <Box as="span" fontWeight="bold" fontVariantNumeric="tabular-nums">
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
    </ProtectedRoute>
  );
}

/* -------------------------------------------------------------------------- */
/* Componentes Auxiliares                                                     */
/* -------------------------------------------------------------------------- */

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <Flex align="baseline" justify="space-between" gap={2}>
      <Heading as="h2" fontSize="sm" fontWeight="semibold" color="fg.primary">
        {title}
      </Heading>
      {subtitle && (
        <Text fontSize="xs" color="fg.muted" display={{ base: 'none', sm: 'block' }}>
          {subtitle}
        </Text>
      )}
    </Flex>
  );
}

function ToneIcon({ icon, tone }: { icon: string; tone: AccentTone }) {
  const s = TONE_STYLES[tone];
  return (
    <Flex
      w={10}
      h={10}
      rounded="lg"
      bg={s.bg}
      color={s.color}
      align="center"
      justify="center"
      flexShrink={0}
    >
      <Icon icon={icon} width={18} height={18} />
    </Flex>
  );
}

function KpiCard({
  icon,
  label,
  value,
  tone,
  href,
}: {
  icon: string;
  label: string;
  value?: number;
  tone: AccentTone;
  href?: string;
}) {
  const content = (
    <Flex
      bg="bg.surface"
      p={4}
      rounded="xl"
      borderWidth="1px"
      borderColor="border.subtle"
      align="center"
      justify="space-between"
      gap={3}
      transition="all 0.15s"
      _hover={href ? { borderColor: 'brand.400', shadow: 'sm' } : undefined}
    >
      <Box minW={0}>
        <Text fontSize="xs" fontWeight="medium" color="fg.muted" truncate>
          {label}
        </Text>
        <Heading
          as="h3"
          fontSize="2xl"
          fontWeight="bold"
          color="fg.primary"
          letterSpacing="tight"
          mt={1}
          lineHeight={1.15}
          fontVariantNumeric="tabular-nums"
        >
          {(value || 0).toLocaleString('pt-BR')}
        </Heading>
      </Box>
      <ToneIcon icon={icon} tone={tone} />
    </Flex>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

function FlowCard({
  icon,
  label,
  count,
  link,
  linkText,
  tone,
}: {
  icon: string;
  label: string;
  count?: number;
  link: string;
  linkText: string;
  tone: AccentTone;
}) {
  return (
    <Flex
      asChild
      bg="bg.surface"
      p={4}
      rounded="xl"
      borderWidth="1px"
      borderColor="border.subtle"
      align="center"
      justify="space-between"
      gap={4}
      transition="all 0.15s"
      _hover={{ borderColor: 'brand.400', shadow: 'sm' }}
    >
      <Link href={link}>
        <HStack gap={3.5} minW={0}>
          <ToneIcon icon={icon} tone={tone} />
          <Box minW={0}>
            <Text fontSize="xs" fontWeight="medium" color="fg.muted" truncate>
              {label}
            </Text>
            <Heading
              as="h3"
              fontSize="2xl"
              fontWeight="bold"
              color="fg.primary"
              letterSpacing="tight"
              lineHeight={1.15}
              fontVariantNumeric="tabular-nums"
            >
              {count || 0}
            </Heading>
          </Box>
        </HStack>

        <HStack
          gap={1}
          fontSize="xs"
          fontWeight="semibold"
          color={{ base: 'brand.600', _dark: 'brand.400' }}
          flexShrink={0}
        >
          <Text display={{ base: 'none', sm: 'inline' }}>{linkText}</Text>
          <Icon icon="lucide:arrow-right" width={15} height={15} />
        </HStack>
      </Link>
    </Flex>
  );
}

function MetricCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: string;
  label: string;
  value: string;
  tone: AccentTone;
}) {
  return (
    <Flex
      bg="bg.surface"
      p={4}
      rounded="xl"
      borderWidth="1px"
      borderColor="border.subtle"
      align="center"
      gap={3.5}
    >
      <ToneIcon icon={icon} tone={tone} />
      <Box minW={0}>
        <Text fontSize="xs" fontWeight="medium" color="fg.muted" truncate>
          {label}
        </Text>
        <Heading
          as="h3"
          fontSize="2xl"
          fontWeight="bold"
          color="fg.primary"
          letterSpacing="tight"
          lineHeight={1.15}
          fontVariantNumeric="tabular-nums"
          mt={0.5}
        >
          {value}
        </Heading>
      </Box>
    </Flex>
  );
}

function AlertBanner({
  icon,
  tone,
  href,
  children,
}: {
  icon: string;
  tone: AccentTone;
  href: string;
  children: ReactNode;
}) {
  const s = TONE_STYLES[tone];
  return (
    <Flex
      asChild
      px={4}
      py={3}
      bg={s.bg}
      borderWidth="1px"
      borderColor={s.border}
      rounded="xl"
      align="center"
      justify="space-between"
      gap={3}
      transition="opacity 0.15s"
      _hover={{ opacity: 0.9 }}
    >
      <Link href={href}>
        <HStack gap={2.5} minW={0}>
          <Box color={s.color} flexShrink={0} display="inline-flex">
            <Icon icon={icon} width={16} height={16} />
          </Box>
          <Text fontSize="xs" fontWeight="medium" color="fg.primary">
            {children}
          </Text>
        </HStack>
        <Box color={s.color} flexShrink={0} display="inline-flex">
          <Icon icon="lucide:chevron-right" width={15} height={15} />
        </Box>
      </Link>
    </Flex>
  );
}
