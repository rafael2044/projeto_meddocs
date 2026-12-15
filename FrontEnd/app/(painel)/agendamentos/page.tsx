'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  VStack,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { StatusAgendamento, TipoAgendamento } from '@/types/assistencial/agendamento';
import { maskCPF } from '@/utils/masks';
import { useAgendamentos } from './useAgendamentos';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

const AgendamentoFormModal = dynamic(() =>
  import('@/components/agendamento/AgendamentoFormModal').then((m) => m.AgendamentoFormModal),
);
const VendaPacoteModal = dynamic(() =>
  import('@/components/pacote/VendaPacoteModal').then((m) => m.VendaPacoteModal),
);
const CheckinFormModal = dynamic(() =>
  import('@/components/CheckinFormModal').then((m) => m.CheckinFormModal),
);

export default function AgendamentosPage() {
  const {
    isCheckinOpen,
    setIsCheckinOpen,
    agendamentoParaCheckin,
    setAgendamentoParaCheckin,
    agendamentos,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    isVendaPacoteModalOpen,
    setIsVendaPacoteModalOpen,
    agendamentoEditando,
    setAgendamentoEditando,
    agendamentoParaCancelar,
    setAgendamentoParaCancelar,
    filtroData,
    setFiltroData,
    filtroStatus,
    setFiltroStatus,
    filtroEspecialidade,
    setFiltroEspecialidade,
    filtroCpf,
    setFiltroCpf,
    especialidades,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    aplicarFiltros,
    handleSubmitBusca,
    handleEditarAgendamento,
    limparFiltros,
    confirmarCancelamento,
  } = useAgendamentos();

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const especialidadesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '0', label: 'Todas especialidades' },
          ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) })),
        ],
      }),
    [especialidades],
  );

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos status' },
          { value: String(StatusAgendamento.AGENDADO), label: 'Agendado' },
          { value: String(StatusAgendamento.EM_ANDAMENTO), label: 'Em Andamento' },
          { value: String(StatusAgendamento.REALIZADO), label: 'Realizado' },
          { value: String(StatusAgendamento.CANCELADO), label: 'Cancelado' },
          { value: String(StatusAgendamento.FALTOU), label: 'Faltou' },
        ],
      }),
    [],
  );

  const resumo = useMemo(() => {
    const agendados = agendamentos.filter((a) => a.status === StatusAgendamento.AGENDADO).length;
    const emAndamento = agendamentos.filter((a) => a.status === StatusAgendamento.EM_ANDAMENTO).length;
    const realizados = agendamentos.filter((a) => a.status === StatusAgendamento.REALIZADO).length;
    return { agendados, emAndamento, realizados };
  }, [agendamentos]);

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

  const getStatusMeta = (status: string) => {
    const map: Record<
      string,
      { label: string; dot: string | { base: string; _dark: string }; color: { base: string; _dark: string } }
    > = {
      [StatusAgendamento.AGENDADO]: {
        label: 'AGENDADO',
        dot: { base: 'brand.600', _dark: 'brand.400' },
        color: { base: 'brand.700', _dark: 'brand.300' },
      },
      [StatusAgendamento.EM_ANDAMENTO]: {
        label: 'EM ANDAMENTO',
        dot: { base: 'amber.500', _dark: 'amber.400' },
        color: { base: 'amber.700', _dark: 'amber.300' },
      },
      [StatusAgendamento.REALIZADO]: {
        label: 'REALIZADO',
        dot: '#10B981',
        color: { base: 'emerald.700', _dark: 'emerald.400' },
      },
      [StatusAgendamento.CANCELADO]: {
        label: 'CANCELADO',
        dot: { base: 'rose.600', _dark: 'rose.400' },
        color: { base: 'rose.600', _dark: 'rose.400' },
      },
      [StatusAgendamento.FALTOU]: {
        label: 'FALTOU',
        dot: { base: 'orange.500', _dark: 'orange.400' },
        color: { base: 'orange.700', _dark: 'orange.300' },
      },
    };
    return (
      map[status] || {
        label: status.toUpperCase(),
        dot: 'fg.muted',
        color: { base: 'gray.600', _dark: 'gray.400' },
      }
    );
  };

  const renderStatus = (status: string) => {
    const cfg = getStatusMeta(status);
    return (
      <HStack gap={2}>
        <Box w={1.5} h={1.5} rounded="full" bg={cfg.dot} flexShrink={0} />
        <Text
          fontSize="11px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.06em"
          color={cfg.color}
        >
          {cfg.label}
        </Text>
      </HStack>
    );
  };

  const aplicarStatusRapido = (novoStatus: string) => {
    setFiltroStatus(novoStatus);
    setPaginaAtual(1);
  };

  const kpis = [
    {
      id: '',
      label: '01 / TOTAL',
      valor: totalRegistros,
      nota: 'Registros na agenda',
      ativo: filtroStatus === '',
      onClick: () => aplicarStatusRapido(''),
    },
    {
      id: StatusAgendamento.AGENDADO,
      label: '02 / AGENDADOS',
      valor: resumo.agendados,
      nota: 'Aguardando check-in',
      ativo: filtroStatus === StatusAgendamento.AGENDADO,
      onClick: () => aplicarStatusRapido(StatusAgendamento.AGENDADO),
    },
    {
      id: StatusAgendamento.EM_ANDAMENTO,
      label: '03 / EM ANDAMENTO',
      valor: resumo.emAndamento,
      nota: 'Em atendimento',
      ativo: filtroStatus === StatusAgendamento.EM_ANDAMENTO,
      onClick: () => aplicarStatusRapido(StatusAgendamento.EM_ANDAMENTO),
    },
    {
      id: StatusAgendamento.REALIZADO,
      label: '04 / REALIZADOS',
      valor: resumo.realizados,
      nota: 'Concluídos na página',
      ativo: filtroStatus === StatusAgendamento.REALIZADO,
      onClick: () => aplicarStatusRapido(StatusAgendamento.REALIZADO),
    },
  ];

  return (
    <ProtectedRoute permission="agendamento:pagina">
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
              AGENDA ASSISTENCIAL • MEDDOCS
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
              Agendamentos
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="pacote_paciente:criar">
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
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsVendaPacoteModalOpen(true)}
              >
                <Icon icon="lucide:badge-dollar-sign" width={14} height={14} />
                Vender Pacote
              </Button>
            </Can>

            <Can permission="agendamento:criar">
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
                onClick={() => {
                  setAgendamentoEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:calendar-plus" width={14} height={14} />
                Novo Agendamento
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
          {kpis.map((m, idx) => (
            <chakra.button
              key={m.label}
              type="button"
              onClick={m.onClick}
              textAlign="left"
              px={{ base: 4, md: 6 }}
              py={3.5}
              bg={m.ativo ? swissActiveBg : 'transparent'}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
              borderColor={swissBorder}
              position="relative"
              cursor="pointer"
              transition="background-color 0.15s ease"
              _hover={{ bg: m.ativo ? swissActiveBg : swissHover }}
            >
              {m.ativo && <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />}
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                color={m.ativo ? swissAccent : swissFgMuted}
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
                {loading ? '—' : String(m.valor).padStart(2, '0')}
              </Text>
              <Text fontSize="11px" color={swissFgMuted}>
                {m.nota}
              </Text>
            </chakra.button>
          ))}
        </SimpleGrid>

        {/* Barra de Filtros Minimalista */}
        <Box
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          flexShrink={0}
        >
          <Flex display={{ base: 'flex', lg: 'none' }} mb={showMobileFilters ? 3 : 0} align="center" justify="space-between" gap={2}>
            <Button
              type="button"
              variant="outline"
              size="xs"
              flex={1}
              h="34px"
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              color={swissFgPrimary}
              justifyContent="space-between"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
            >
              <HStack gap={2}>
                <Icon icon="lucide:filter" width={13} height={13} />
                <Text fontSize="xs">{showMobileFilters ? 'Ocultar filtros' : 'Filtros e busca'}</Text>
              </HStack>
              <Icon icon={showMobileFilters ? 'lucide:chevron-up' : 'lucide:chevron-down'} width={13} height={13} />
            </Button>

            <HStack gap={2}>
              <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                {agendamentos.length} exibidos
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
                onClick={() => aplicarFiltros(paginaAtual)}
              >
                <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
              </IconButton>
            </HStack>
          </Flex>

          <Flex
            direction={{ base: 'column', lg: 'row' }}
            align={{ base: 'stretch', lg: 'flex-end' }}
            justify="space-between"
            gap={3}
          >
            <chakra.form
              onSubmit={(e) => {
                handleSubmitBusca(e);
                setShowMobileFilters(false);
              }}
              display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'flex' }}
              gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
              flexDirection={{ lg: 'row' }}
              gap={2.5}
              alignItems="flex-end"
              flex={1}
            >
              <Box flex={1} minW={{ lg: '140px' }} w="full">
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Data
                </Text>
                <Input
                  type="date"
                  value={filtroData}
                  onChange={(e) => setFiltroData(e.target.value)}
                  h="36px"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  fontSize="xs"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              <Box flex={1} minW={{ lg: '165px' }} w="full">
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Especialidade
                </Text>
                <Select.Root
                  collection={especialidadesCollection}
                  value={[String(filtroEspecialidade ?? 0)]}
                  onValueChange={(d) => setFiltroEspecialidade(Number(d.value[0] ?? 0))}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      h="36px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      fontSize="xs"
                    >
                      <Select.ValueText placeholder="Todas" truncate />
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
                        maxH="240px"
                        overflowY="auto"
                      >
                        {especialidadesCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="sm"
                            px={2.5}
                            py={2}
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

              <Box flex={1} minW={{ lg: '145px' }} w="full">
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  Status
                </Text>
                <Select.Root
                  collection={statusCollection}
                  value={[String(filtroStatus ?? '')]}
                  onValueChange={(d) => setFiltroStatus(d.value[0] ?? '')}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      h="36px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      fontSize="xs"
                    >
                      <Select.ValueText placeholder="Todos" truncate />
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
                      >
                        {statusCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="sm"
                            px={2.5}
                            py={2}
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

              <Box flex={1} minW={{ lg: '155px' }} w="full">
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1}
                >
                  CPF do paciente
                </Text>
                <Input
                  type="text"
                  placeholder="000.000.000-00"
                  value={filtroCpf}
                  onChange={(e) => setFiltroCpf(maskCPF(e.target.value))}
                  fontFamily="mono"
                  h="36px"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  fontSize="xs"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              <HStack gap={2} flexShrink={0}>
                <Button
                  type="submit"
                  size="xs"
                  h="36px"
                  px={4}
                  rounded="sm"
                  bg={swissInk}
                  color="white"
                  fontWeight="600"
                  cursor="pointer"
                  _hover={{ bg: swissInkHover }}
                >
                  Filtrar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  h="36px"
                  px={3}
                  rounded="sm"
                  fontSize="xs"
                  color={swissFgMuted}
                  cursor="pointer"
                  _hover={{ color: swissFgPrimary, bg: swissSurface }}
                  onClick={() => {
                    limparFiltros();
                    setShowMobileFilters(false);
                  }}
                >
                  Limpar
                </Button>
              </HStack>
            </chakra.form>

            <HStack gap={2.5} display={{ base: 'none', lg: 'flex' }} flexShrink={0}>
              <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                {agendamentos.length} exibidos
              </Text>
              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                size="xs"
                h="36px"
                w="36px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                disabled={loading}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={() => aplicarFiltros(paginaAtual)}
              >
                <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
              </IconButton>
            </HStack>
          </Flex>
        </Box>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={6} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                Erro ao carregar agendamentos
              </Text>
              <Text fontSize="xs" color={swissFgMuted} mt={1}>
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
                onClick={() => aplicarFiltros(paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : agendamentos.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={6}>
              <EmptyState
                title="Nenhum agendamento encontrado"
                description="Não há consultas ou exames marcados para os filtros selecionados."
                icon={<Icon icon="lucide:calendar-days" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="PACIENTE"
                    field="paciente__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="DATA / HORÁRIO"
                    field="data_hora"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="ESPECIALIDADE / TIPO"
                    field="especialidade__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="PROFISSIONAL"
                    field="profissional__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="STATUS"
                    field="status"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {agendamentos.map((ag) => {
                  const dataObj = new Date(ag.data_hora);
                  const statusMeta = getStatusMeta(ag.status);
                  const isExame = ag.tipo === TipoAgendamento.EXAME;
                  return (
                    <Table.Row
                      key={ag.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      opacity={ag.status === StatusAgendamento.CANCELADO ? 0.65 : 1}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box w={2} h={2} rounded="full" bg={statusMeta.dot} flexShrink={0} />
                          <Box minW={0}>
                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate maxW="230px">
                              {ag.paciente?.nome || ag.nome_paciente || 'Paciente'}
                              {!ag.paciente_id && <Text as="span" display="block" fontSize="10px" fontFamily="mono" color={{ base: 'amber.700', _dark: 'amber.400' }}>SEM CADASTRO VINCULADO</Text>}
                            </Text>
                            {(ag.paciente?.cpf || ag.cpf_paciente) && (
                              <Text fontFamily="mono" fontSize="11px" color={swissFgMuted}>
                                {maskCPF(ag.paciente?.cpf || ag.cpf_paciente)}
                              </Text>
                            )}
                          </Box>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Stack gap={0}>
                          <Text
                            fontSize="xs"
                            fontFamily="mono"
                            fontWeight="600"
                            color={swissFgPrimary}
                            fontVariantNumeric="tabular-nums"
                          >
                            {dataObj.toLocaleDateString('pt-BR')}
                          </Text>
                          <Text
                            fontSize="11px"
                            fontFamily="mono"
                            color={swissFgMuted}
                            fontVariantNumeric="tabular-nums"
                          >
                            {dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </Text>
                        </Stack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2}>
                          <Text fontSize="xs" fontWeight="500" color={swissFgSecondary}>
                            {ag.especialidade?.nome || '—'}
                          </Text>
                          <Box
                            as="span"
                            px={1.5}
                            py={0.5}
                            rounded="sm"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            textTransform="uppercase"
                            borderWidth="1px"
                            borderColor={
                              isExame
                                ? { base: 'amber.200', _dark: 'amber.800' }
                                : { base: 'brand.200', _dark: 'brand.800' }
                            }
                            bg={
                              isExame
                                ? { base: 'amber.50', _dark: 'amber.950/40' }
                                : { base: 'brand.50', _dark: 'brand.950/40' }
                            }
                            color={
                              isExame
                                ? { base: 'amber.700', _dark: 'amber.300' }
                                : { base: 'brand.700', _dark: 'brand.300' }
                            }
                          >
                            {isExame ? 'Exame' : 'Consulta'}
                          </Box>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                        Dr(a). {ag.profissional?.nome || '—'}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>{renderStatus(ag.status)}</Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={2.5}>
                          {ag.status === StatusAgendamento.AGENDADO && (
                            <Can permission="agendamento:atualizar">
                              <Button
                                type="button"
                                size="xs"
                                h="28px"
                                px={2.5}
                                rounded="sm"
                                bg={{ base: 'emerald.50', _dark: 'emerald.950/50' }}
                                color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                fontWeight="600"
                                cursor="pointer"
                                _hover={{ bg: { base: 'emerald.100', _dark: 'emerald.900/60' } }}
                                onClick={() => {
                                  setAgendamentoParaCheckin(ag);
                                  setIsCheckinOpen(true);
                                }}
                              >
                                <Icon icon="lucide:user-check" width={13} height={13} />
                                Check-in
                              </Button>
                            </Can>
                          )}

                          <Can permission="agendamento:atualizar">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="600"
                              color={swissFgPrimary}
                              textDecoration="underline"
                              textUnderlineOffset="3px"
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              aria-label="Editar agendamento"
                              onClick={() => handleEditarAgendamento(ag.id)}
                            >
                              Editar
                            </chakra.button>
                          </Can>

                          {ag.status === StatusAgendamento.AGENDADO && (
                            <Can permission="agendamento:cancelar">
                              <chakra.button
                                type="button"
                                fontSize="xs"
                                fontWeight="500"
                                color={swissDanger}
                                bg="transparent"
                                border="none"
                                cursor="pointer"
                                aria-label="Cancelar agendamento"
                                _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                                onClick={() => setAgendamentoParaCancelar(ag)}
                              >
                                Cancelar
                              </chakra.button>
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
        {!loading && !erro && agendamentos.length > 0 && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            flexShrink={0}
          >
            <Pagination
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              totalRegistros={totalRegistros}
              onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
            />
          </Box>
        )}
      </Flex>

      {/* Modais */}
      {isModalOpen && (
        <AgendamentoFormModal
          isOpen
          onClose={() => {
            setIsModalOpen(false);
            setAgendamentoEditando(null);
          }}
          onSuccess={() => aplicarFiltros(paginaAtual)}
          agendamentoParaEditar={agendamentoEditando}
        />
      )}

      {isCheckinOpen && (
        <CheckinFormModal
          isOpen
          onClose={() => {
            setIsCheckinOpen(false);
            setAgendamentoParaCheckin(null);
          }}
          onSuccess={() => aplicarFiltros(paginaAtual)}
          agendamento={agendamentoParaCheckin}
        />
      )}

      {isVendaPacoteModalOpen && (
        <VendaPacoteModal
          isOpen
          onClose={() => setIsVendaPacoteModalOpen(false)}
          onSuccess={() => aplicarFiltros(paginaAtual)}
        />
      )}

      {agendamentoParaCancelar && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={180}
          align="center"
          justify="center"
          bg="rgba(15, 23, 42, 0.55)"
          backdropFilter="blur(4px)"
          p={4}
        >
          <Flex
            bg={swissSurface}
            borderWidth="1px"
            borderColor={swissBorder}
            rounded="md"
            boxShadow="xl"
            w="full"
            maxW="md"
            overflow="hidden"
            direction="column"
          >
            <VStack p={6} align="center" textAlign="center" gap={2}>
              <Flex
                w={11}
                h={11}
                bg={{ base: 'rose.50', _dark: 'rose.950/60' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                rounded="sm"
                align="center"
                justify="center"
                color={swissDanger}
              >
                <Icon icon="lucide:alert-triangle" width={20} height={20} />
              </Flex>
              <Heading
                size="md"
                fontWeight="700"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Cancelar Agendamento?
              </Heading>
              <Text color={swissFgMuted} fontSize="xs">
                Deseja cancelar o agendamento de{' '}
                <Text as="strong" color={swissFgPrimary}>
                  {agendamentoParaCancelar.paciente?.nome || agendamentoParaCancelar.nome_paciente || 'Paciente'}
                </Text>{' '}
                com{' '}
                <Text as="strong" color={swissFgPrimary}>
                  Dr(a). {agendamentoParaCancelar.profissional?.nome || 'Médico'}
                </Text>
                ?
              </Text>
            </VStack>
            <Flex
              px={6}
              py={3.5}
              bg={swissSubtle}
              borderTopWidth="1px"
              borderColor={swissBorder}
              justify="flex-end"
              gap={2.5}
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                h="34px"
                rounded="sm"
                borderColor={swissBorder}
                color={swissFgPrimary}
                cursor="pointer"
                onClick={() => setAgendamentoParaCancelar(null)}
              >
                Voltar
              </Button>
              <Button
                type="button"
                size="sm"
                h="34px"
                rounded="sm"
                bg="rose.600"
                _hover={{ bg: 'rose.700' }}
                color="white"
                cursor="pointer"
                onClick={confirmarCancelamento}
              >
                Sim, cancelar
              </Button>
            </Flex>
          </Flex>
        </Flex>
      )}
    </ProtectedRoute>
  );
}
