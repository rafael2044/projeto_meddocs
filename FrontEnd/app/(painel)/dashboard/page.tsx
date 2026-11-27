'use client';

import Link from 'next/link';
import { Box, Flex, Heading, HStack, Separator, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { useDashboard } from './useDashboard';
import { CardSkeleton } from '@/components/Skeleton';
import { ProtectedRoute } from '@/components/ProtectedRoute';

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

  return (
    <ProtectedRoute permission="dashboard:pagina">
      <Stack gap={6} pb={8}>
        {/* CABEÇALHO DE BOAS-VINDAS */}
        <Flex
          bg={{ base: 'white', _dark: 'slate.900' }}
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          direction={{ base: 'column', md: 'row' }}
          align={{ md: 'center' }}
          justify="space-between"
          gap={4}
        >
          <HStack gap={3.5} minW={0}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.6)' }}
              borderWidth="1px"
              borderColor={{ base: 'rgba(191, 219, 254, 0.7)', _dark: 'rgba(30, 64, 175, 0.6)' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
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
                letterSpacing="tight"
                truncate
              >
                {saudacao},{' '}
                <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  {user?.nome || 'Usuário'}
                </Box>
              </Heading>
              <HStack gap={1.5} mt={0.5} fontSize="xs" color="fg.muted" textTransform="capitalize">
                <Box color="blue.500" flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:calendar" width={14} height={14} />
                </Box>
                <Text as="span">
                  {new Date().toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </HStack>
            </Box>
          </HStack>

          <Flex
            display="inline-flex"
            align="center"
            gap={2}
            alignSelf={{ base: 'flex-start', md: 'auto' }}
            px={3}
            py={1.5}
            bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.7)' }}
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="xl"
          >
            <Text as="span" fontSize="xs" fontWeight="medium" color="fg.muted">
              Acesso:
            </Text>
            <Box
              as="span"
              fontSize="xs"
              fontWeight="semibold"
              color={{ base: 'blue.700', _dark: 'blue.400' }}
              bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.6)' }}
              borderWidth="1px"
              borderColor={{ base: 'rgba(191, 219, 254, 0.7)', _dark: 'rgba(30, 64, 175, 0.6)' }}
              px={2.5}
              py={0.5}
              rounded="lg"
            >
              {nivel_acesso}
            </Box>
          </Flex>
        </Flex>

        <Stack gap={8}>
          {/* VISÃO GERAL DO SISTEMA (ADMIN/GESTOR) */}
          {canSeeAdminWidgets && (
            <Stack as="section" gap={4}>
              <HStack gap={3}>
                <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" whiteSpace="nowrap">
                  Visão Geral
                </Heading>
                <Separator flex="1" borderColor="border.subtle" />
              </HStack>

              {isLoading ? (
                <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
                  <CardSkeleton />
                  <CardSkeleton />
                  <CardSkeleton />
                  <CardSkeleton />
                </SimpleGrid>
              ) : (
                <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={4}>
                  <StatCard
                    icon={<Icon icon="mdi:users-outline" width={20} height={20} />}
                    label="Pacientes Cadastrados"
                    value={estatisticas.total_pacientes}
                    color="blue"
                  />
                  <StatCard
                    icon={<Icon icon="mdi:user-clock" width={20} height={20} />}
                    label="Aguardando Atendimento Médico"
                    value={estatisticas.aguardando_atendimento_medico}
                    color="emerald"
                  />
                  <StatCard
                    icon={<Icon icon="mdi:user-check-outline" width={20} height={20} />}
                    label="Atendimentos Realizados Hoje"
                    value={estatisticas.atendimento_realizados}
                    color="emerald"
                  />
                  <StatCard
                    icon={<Icon icon="healthicons:doctor-outline-24px" width={20} height={20} />}
                    label="Profissionais Cadastrados"
                    value={estatisticas.total_profissionais}
                    color="purple"
                  />
                </SimpleGrid>
              )}

              {canSeeAdminWidgets && (estatisticas.top_diagnosticos?.length ?? 0) > 0 && (
                <Box
                  p={5}
                  bg={{ base: 'white', _dark: 'slate.900' }}
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  shadow="xs"
                >
                  <HStack gap={2} mb={3.5}>
                    <Box color="purple.500" display="inline-flex">
                      <Icon icon="material-symbols:view-list-sharp" width={16} height={16} />
                    </Box>
                    <Heading as="h3" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Principais Diagnósticos (CID-10)
                    </Heading>
                  </HStack>
                  <Flex wrap="wrap" gap={2}>
                    {estatisticas.top_diagnosticos?.map((cid, idx) => (
                      <Flex
                        as="span"
                        key={idx}
                        display="inline-flex"
                        align="center"
                        gap={1.5}
                        px={3}
                        py={1.5}
                        bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.7)' }}
                        fontSize="xs"
                        fontWeight="medium"
                        color="fg.secondary"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        {cid.nome}
                        <Box
                          as="span"
                          px={1.5}
                          py={0.5}
                          rounded="md"
                          bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.6)' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          fontWeight="semibold"
                          fontVariantNumeric="tabular-nums"
                        >
                          {cid.total}
                        </Box>
                      </Flex>
                    ))}
                  </Flex>
                </Box>
              )}
            </Stack>
          )}

          {/* FLUXO DE ATENDIMENTO (RECEPÇÃO / MÉDICO / ENFERMAGEM) */}
          {(canSeeRecepcaoWidgets || canSeeFilaTriagem || canSeeFilaAtendimento) && (
            <Stack as="section" gap={4}>
              <HStack gap={3}>
                <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" whiteSpace="nowrap">
                  Fluxo de Atendimento
                </Heading>
                <Separator flex="1" borderColor="border.subtle" />
              </HStack>

              {isLoading ? (
                <SimpleGrid columns={1} gap={4}>
                  <CardSkeleton />
                  <CardSkeleton />
                  <CardSkeleton />
                </SimpleGrid>
              ) : (
                <SimpleGrid columns={1} gap={3.5}>
                  {canSeeRecepcaoWidgets && (
                    <FlowCard
                      icon={<Icon icon="lucide:clock" width={20} height={20} />}
                      label="Agendamentos para Hoje"
                      count={estatisticas.agendamentos_para_hoje}
                      link="/agendamentos"
                      linkText="Ir para Agendamentos"
                      color="amber"
                    />
                  )}
                  {canSeeRecepcaoWidgets && (
                    <FlowCard
                      icon={<Icon icon="lucide:clipboard-clock" width={20} height={20} />}
                      label="Aguardando Abertura de Ficha"
                      count={estatisticas.aguardando_abertura_de_ficha}
                      link="/abertura-ficha"
                      linkText="Ir para Abertura de Ficha"
                      color="blue"
                    />
                  )}
                  {canSeeFilaTriagem && (
                    <FlowCard
                      icon={<Icon icon="mdi:clipboard-vitals" width={20} height={20} />}
                      label="Aguardando Triagem"
                      count={estatisticas.aguardando_triagem}
                      link="/fila_triagem"
                      linkText="Ir para Triagem"
                      color="rose"
                    />
                  )}
                  {canSeeFilaAtendimento && (
                    <FlowCard
                      icon={<Icon icon="mdi:user-check-outline" width={20} height={20} />}
                      label="Meus Atendimentos Realizados Hoje"
                      count={estatisticas.consultas_profissional_hoje}
                      link="/fila_atendimento"
                      linkText="Ir para Atendimentos"
                      color="emerald"
                    />
                  )}
                </SimpleGrid>
              )}
            </Stack>
          )}

          {/* DESEMPENHO E MÉTRICAS */}
          {(canSeeRecepcaoWidgets || canSeeFilaAtendimento) && (
            <Stack as="section" gap={4}>
              <HStack gap={3}>
                <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" whiteSpace="nowrap">
                  Desempenho
                </Heading>
                <Separator flex="1" borderColor="border.subtle" />
              </HStack>
              <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <MetricCard
                  icon={<Icon icon="lets-icons:clock" width={20} height={20} />}
                  label="Tempo Médio de Espera"
                  value={estatisticas.tempo_medio_espera || '15 min'}
                  color="blue"
                />
                <MetricCard
                  icon={<Icon icon="ph:calendar-x-light" width={20} height={20} />}
                  label="Taxa de Absenteísmo"
                  value={`${estatisticas.taxa_absenteismo || 0}%`}
                  color="red"
                />
              </SimpleGrid>
            </Stack>
          )}

          {/* GESTÃO HOSPITALAR E SUPRIMENTOS */}
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
            {/* MÓDULO INTERNAÇÃO */}
            {canSeeInternacaoWidgets && (
              <Stack as="section" gap={4}>
                <HStack gap={3}>
                  <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" whiteSpace="nowrap">
                    Hospitalar
                  </Heading>
                  <Separator flex="1" borderColor="border.subtle" />
                </HStack>

                {isLoading ? (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <CardSkeleton />
                    <CardSkeleton />
                  </SimpleGrid>
                ) : (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Flex
                      bg={{ base: 'white', _dark: 'slate.900' }}
                      p={5}
                      rounded="2xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      shadow="xs"
                      direction="column"
                      justify="space-between"
                      minH="10.5rem"
                      _hover={{ borderColor: { base: 'slate.300', _dark: 'slate.700' } }}
                      transition="border-color 0.15s"
                    >
                      <HStack gap={3}>
                        <Flex
                          w={10}
                          h={10}
                          rounded="xl"
                          bg={{ base: 'rose.50', _dark: 'rgba(76, 5, 25, 0.6)' }}
                          borderWidth="1px"
                          borderColor={{ base: 'rgba(254, 205, 211, 0.7)', _dark: 'rgba(159, 18, 57, 0.6)' }}
                          color={{ base: 'rose.600', _dark: 'rose.400' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon="medical-icon:i-inpatient" width={20} height={20} />
                        </Flex>
                        <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                          Internações
                        </Text>
                      </HStack>
                      <Box>
                        <Heading
                          as="h3"
                          fontSize="3xl"
                          fontWeight="bold"
                          color="fg.primary"
                          letterSpacing="tight"
                          fontVariantNumeric="tabular-nums"
                          lineHeight="none"
                        >
                          {estatisticas.internacoes_ativas || 0}
                        </Heading>
                        <Text fontSize="xs" color="fg.muted" mt={1.5}>
                          Pacientes Ativos
                        </Text>
                      </Box>
                    </Flex>

                    <Flex
                      bg={{ base: 'white', _dark: 'slate.900' }}
                      p={5}
                      rounded="2xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      shadow="xs"
                      direction="column"
                      justify="space-between"
                      minH="10.5rem"
                      _hover={{ borderColor: { base: 'slate.300', _dark: 'slate.700' } }}
                      transition="border-color 0.15s"
                    >
                      <HStack gap={3}>
                        <Flex
                          w={10}
                          h={10}
                          rounded="xl"
                          bg={{ base: 'indigo.50', _dark: 'rgba(30, 27, 75, 0.6)' }}
                          borderWidth="1px"
                          borderColor={{ base: 'rgba(199, 210, 254, 0.7)', _dark: 'rgba(55, 48, 163, 0.6)' }}
                          color={{ base: 'indigo.600', _dark: 'indigo.400' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon="lucide:bed" width={20} height={20} />
                        </Flex>
                        <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                          Ocupação
                        </Text>
                      </HStack>
                      <Box>
                        <Flex align="baseline" gap={2}>
                          <Heading
                            as="h3"
                            fontSize="3xl"
                            fontWeight="bold"
                            color="fg.primary"
                            letterSpacing="tight"
                            fontVariantNumeric="tabular-nums"
                            lineHeight="none"
                          >
                            {taxaOcupacao}%
                          </Heading>
                          <Text as="span" fontSize="xs" fontWeight="medium" color="fg.muted" fontVariantNumeric="tabular-nums">
                            ({estatisticas.leitos_ocupados}/{estatisticas.total_leitos})
                          </Text>
                        </Flex>
                        <Box
                          w="full"
                          bg={{ base: 'slate.100', _dark: 'slate.800' }}
                          h={2}
                          mt={3}
                          rounded="full"
                          overflow="hidden"
                        >
                          <Box
                            h="full"
                            rounded="full"
                            transition="width 1s"
                            bg={taxaOcupacao > 80 ? 'red.500' : taxaOcupacao > 50 ? 'amber.500' : 'blue.600'}
                            style={{ width: `${taxaOcupacao}%` }}
                          />
                        </Box>
                      </Box>
                    </Flex>
                  </SimpleGrid>
                )}
              </Stack>
            )}

            {/* MÓDULO ESTOQUE E COMERCIAL */}
            <Stack as="section" gap={4}>
              {canSeeEstoqueWidgets && (
                <Stack gap={4}>
                  <HStack gap={3}>
                    <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" whiteSpace="nowrap">
                      Suprimentos
                    </Heading>
                    <Separator flex="1" borderColor="border.subtle" />
                  </HStack>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <StatMiniCard
                      icon={<Icon icon="ant-design:product-filled" width={20} height={20} />}
                      label="Produtos"
                      value={estatisticas.produtos_ativos}
                      color="amber"
                    />
                    <StatMiniCard
                      icon={<Icon icon="fa7-solid:truck-fast" width={20} height={20} />}
                      label="Fornecedores"
                      value={estatisticas.fornecedores_ativos}
                      color="slate"
                    />
                  </SimpleGrid>

                  {isLoading ? (
                    <CardSkeleton />
                  ) : (
                    (estatisticas.estoque_critico_count ?? 0) > 0 && (
                      <Flex
                        p={4}
                        bg={{ base: 'rgba(255, 251, 235, 0.8)', _dark: 'rgba(69, 26, 3, 0.3)' }}
                        borderWidth="1px"
                        borderColor={{ base: 'rgba(253, 230, 138, 0.8)', _dark: 'rgba(146, 64, 14, 0.6)' }}
                        rounded="2xl"
                        align="center"
                        gap={3}
                      >
                        <Flex
                          w={9}
                          h={9}
                          rounded="xl"
                          bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.5)' }}
                          color={{ base: 'amber.600', _dark: 'amber.400' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon="lucide:alert-triangle" width={16} height={16} />
                        </Flex>
                        <Text fontSize="sm" fontWeight="medium" color={{ base: 'amber.900', _dark: 'amber.200' }}>
                          Estoque Crítico:{' '}
                          <Box as="span" fontWeight="bold" fontVariantNumeric="tabular-nums">
                            {estatisticas.estoque_critico_count || 0}
                          </Box>{' '}
                          itens abaixo do mínimo
                        </Text>
                      </Flex>
                    )
                  )}
                </Stack>
              )}

              {canSeeComercialWidgets && (
                <Stack gap={4}>
                  {isLoading ? (
                    <CardSkeleton />
                  ) : (
                    <>
                      <Flex
                        bgGradient="to-br"
                        gradientFrom="emerald.600"
                        gradientTo="teal.700"
                        p={{ base: 5, sm: 6 }}
                        rounded="2xl"
                        color="white"
                        shadow="sm"
                        align="center"
                        justify="space-between"
                        overflow="hidden"
                        position="relative"
                      >
                        <Box
                          position="absolute"
                          right={-4}
                          bottom={-4}
                          color="rgba(255, 255, 255, 0.1)"
                          pointerEvents="none"
                        >
                          <Icon icon="hugeicons:wallet-cards" width={112} height={112} />
                        </Box>
                        <Box position="relative" zIndex={10}>
                          <Text fontSize="xs" fontWeight="semibold" color="rgba(209, 250, 229, 0.9)" mb={1}>
                            Comercial
                          </Text>
                          <Heading as="h3" fontSize="lg" fontWeight="bold" lineHeight="tight">
                            Pacotes Ativos
                          </Heading>
                        </Box>
                        <Box textAlign="right" position="relative" zIndex={10}>
                          <Text as="span" fontSize="4xl" fontWeight="bold" fontVariantNumeric="tabular-nums">
                            {estatisticas.pacotes_ativos || 0}
                          </Text>
                          <Text fontSize="xs" color="rgba(209, 250, 229, 0.8)" mt={0.5}>
                            Tratamentos em vigor
                          </Text>
                        </Box>
                      </Flex>

                      {(estatisticas.pacotes_renovacao_count ?? 0) > 0 && (
                        <Flex
                          p={4}
                          bg={{ base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(23, 37, 84, 0.3)' }}
                          borderWidth="1px"
                          borderColor={{ base: 'rgba(191, 219, 254, 0.8)', _dark: 'rgba(30, 64, 175, 0.6)' }}
                          rounded="2xl"
                          align="center"
                          gap={3}
                        >
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.5)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:award" width={16} height={16} />
                          </Flex>
                          <Text fontSize="sm" fontWeight="medium" color={{ base: 'blue.900', _dark: 'blue.200' }}>
                            Renovação:{' '}
                            <Box as="span" fontWeight="bold" fontVariantNumeric="tabular-nums">
                              {estatisticas.pacotes_renovacao_count || 0}
                            </Box>{' '}
                            pacotes próximos
                          </Text>
                        </Flex>
                      )}
                    </>
                  )}
                </Stack>
              )}
            </Stack>
          </SimpleGrid>
        </Stack>
      </Stack>
    </ProtectedRoute>
  );
}

// --- COMPONENTES AUXILIARES DE UI ---

const ICON_BADGE_STYLES: Record<
  string,
  {
    bg: { base: string; _dark: string };
    borderColor: { base: string; _dark: string };
    color: { base: string; _dark: string };
  }
> = {
  blue: {
    bg: { base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.6)' },
    borderColor: { base: 'rgba(191, 219, 254, 0.7)', _dark: 'rgba(30, 64, 175, 0.6)' },
    color: { base: 'blue.600', _dark: 'blue.400' },
  },
  emerald: {
    bg: { base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.6)' },
    borderColor: { base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.6)' },
    color: { base: 'emerald.600', _dark: 'emerald.400' },
  },
  purple: {
    bg: { base: 'purple.50', _dark: 'rgba(59, 7, 100, 0.6)' },
    borderColor: { base: 'rgba(233, 213, 255, 0.7)', _dark: 'rgba(107, 33, 168, 0.6)' },
    color: { base: 'purple.600', _dark: 'purple.400' },
  },
  rose: {
    bg: { base: 'rose.50', _dark: 'rgba(76, 5, 25, 0.6)' },
    borderColor: { base: 'rgba(254, 205, 211, 0.7)', _dark: 'rgba(159, 18, 57, 0.6)' },
    color: { base: 'rose.600', _dark: 'rose.400' },
  },
  amber: {
    bg: { base: 'amber.50', _dark: 'rgba(69, 26, 3, 0.6)' },
    borderColor: { base: 'rgba(253, 230, 138, 0.7)', _dark: 'rgba(146, 64, 14, 0.6)' },
    color: { base: 'amber.600', _dark: 'amber.400' },
  },
  red: {
    bg: { base: 'red.50', _dark: 'rgba(69, 10, 10, 0.6)' },
    borderColor: { base: 'rgba(254, 202, 202, 0.7)', _dark: 'rgba(153, 27, 27, 0.6)' },
    color: { base: 'red.600', _dark: 'red.400' },
  },
  slate: {
    bg: { base: 'slate.100', _dark: 'slate.800' },
    borderColor: { base: 'rgba(226, 232, 240, 0.8)', _dark: 'slate.700' },
    color: { base: 'slate.600', _dark: 'slate.300' },
  },
};

function StatCard({ icon, label, value, color }: any) {
  const style = ICON_BADGE_STYLES[color] || ICON_BADGE_STYLES.blue;

  return (
    <Flex
      bg={{ base: 'white', _dark: 'slate.900' }}
      p={{ base: 4, sm: 5 }}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      shadow="xs"
      align="center"
      gap={4}
      _hover={{ borderColor: { base: 'blue.300', _dark: 'blue.700' } }}
      transition="border-color 0.15s"
    >
      <Flex
        w={11}
        h={11}
        rounded="xl"
        borderWidth="1px"
        align="center"
        justify="center"
        flexShrink={0}
        bg={style.bg}
        borderColor={style.borderColor}
        color={style.color}
      >
        {icon}
      </Flex>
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
          mt={0.5}
          fontVariantNumeric="tabular-nums"
        >
          {(value || 0).toLocaleString('pt-BR')}
        </Heading>
      </Box>
    </Flex>
  );
}

function FlowCard({ icon, label, count, link, linkText, color }: any) {
  const style = ICON_BADGE_STYLES[color] || ICON_BADGE_STYLES.blue;

  const btnColors: Record<
    string,
    {
      hoverBg: string;
      color: { base: string; _dark: string };
      borderColor: { base: string; _dark: string };
    }
  > = {
    blue: {
      hoverBg: 'blue.600',
      color: { base: 'blue.600', _dark: 'blue.400' },
      borderColor: { base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.7)' },
    },
    rose: {
      hoverBg: 'rose.600',
      color: { base: 'rose.600', _dark: 'rose.400' },
      borderColor: { base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.7)' },
    },
    emerald: {
      hoverBg: 'emerald.600',
      color: { base: 'emerald.600', _dark: 'emerald.400' },
      borderColor: { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.7)' },
    },
    amber: {
      hoverBg: 'amber.600',
      color: { base: 'amber.600', _dark: 'amber.400' },
      borderColor: { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.7)' },
    },
  };

  const btnStyle = btnColors[color] || btnColors.blue;

  return (
    <Flex
      bg={{ base: 'white', _dark: 'slate.900' }}
      p={{ base: 4, sm: 5 }}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      shadow="xs"
      direction={{ base: 'column', sm: 'row' }}
      align={{ sm: 'center' }}
      justify="space-between"
      _hover={{ borderColor: { base: 'slate.300', _dark: 'slate.700' } }}
      transition="border-color 0.15s"
      gap={4}
    >
      <HStack gap={4} minW={0}>
        <Flex
          w={11}
          h={11}
          rounded="xl"
          borderWidth="1px"
          align="center"
          justify="center"
          flexShrink={0}
          bg={style.bg}
          borderColor={style.borderColor}
          color={style.color}
        >
          {icon}
        </Flex>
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
            fontVariantNumeric="tabular-nums"
          >
            {count || 0}
          </Heading>
        </Box>
      </HStack>
      <Box
        asChild
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        w={{ base: 'full', sm: 'auto' }}
        px={4}
        py={2.5}
        bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.6)' }}
        borderWidth="1px"
        borderColor={btnStyle.borderColor}
        color={btnStyle.color}
        rounded="xl"
        fontSize="xs"
        fontWeight="semibold"
        transition="all 0.15s"
        _hover={{ bg: btnStyle.hoverBg, color: 'white' }}
        _active={{ transform: 'scale(0.98)' }}
        gap={1.5}
        flexShrink={0}
      >
        <Link href={link}>
          {linkText}
          <Icon icon="lucide:chevron-right" width={16} height={16} />
        </Link>
      </Box>
    </Flex>
  );
}

function MetricCard({ icon, label, value, color }: any) {
  const style = ICON_BADGE_STYLES[color] || ICON_BADGE_STYLES.blue;

  return (
    <Flex
      bg={{ base: 'white', _dark: 'slate.900' }}
      p={{ base: 4, sm: 5 }}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      shadow="xs"
      align="center"
      gap={4}
    >
      <Flex
        w={11}
        h={11}
        rounded="xl"
        borderWidth="1px"
        align="center"
        justify="center"
        flexShrink={0}
        bg={style.bg}
        borderColor={style.borderColor}
        color={style.color}
      >
        {icon}
      </Flex>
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
          fontVariantNumeric="tabular-nums"
          mt={0.5}
        >
          {value}
        </Heading>
      </Box>
    </Flex>
  );
}

function StatMiniCard({ icon, label, value, color }: any) {
  const style = ICON_BADGE_STYLES[color] || ICON_BADGE_STYLES.amber;

  return (
    <Flex
      bg={{ base: 'white', _dark: 'slate.900' }}
      p={{ base: 4, sm: 5 }}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      shadow="xs"
      align="center"
      justify="space-between"
      gap={4}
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
          fontVariantNumeric="tabular-nums"
          mt={0.5}
        >
          {(value || 0).toLocaleString('pt-BR')}
        </Heading>
      </Box>
      <Flex
        w={11}
        h={11}
        rounded="xl"
        borderWidth="1px"
        align="center"
        justify="center"
        flexShrink={0}
        bg={style.bg}
        borderColor={style.borderColor}
        color={style.color}
      >
        {icon}
      </Flex>
    </Flex>
  );
}
