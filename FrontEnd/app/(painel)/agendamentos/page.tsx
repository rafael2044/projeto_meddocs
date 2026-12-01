'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Icon } from '@iconify/react';
import {
  Box,
  Flex,
  Heading,
  Text,
  Button,
  IconButton,
  Input,
  Table,
  VStack,
  HStack,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { StatusAgendamento, TipoAgendamento } from '@/types/assistencial/agendamento';
import { maskCPF } from '@/utils/masks';
import { useAgendamentos } from './useAgendamentos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

const AgendamentoFormModal = dynamic(() =>
  import('@/components/agendamento/AgendamentoFormModal').then((m) => m.AgendamentoFormModal)
);
const VendaPacoteModal = dynamic(() =>
  import('@/components/pacote/VendaPacoteModal').then((m) => m.VendaPacoteModal)
);
const CheckinFormModal = dynamic(() =>
  import('@/components/CheckinFormModal').then((m) => m.CheckinFormModal)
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
    aplicarFiltros,
    handleSubmitBusca,
    handleEditarAgendamento,
    limparFiltros,
    confirmarCancelamento,
  } = useAgendamentos();

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const renderStatus = (status: string) => {
    const estilos: Record<
      string,
      { bg: string; darkBg: string; color: string; darkColor: string; border: string; darkBorder: string; dot: string; label: string }
    > = {
      [StatusAgendamento.AGENDADO]: {
        bg: 'blue.50',
        darkBg: 'blue.950',
        color: 'blue.700',
        darkColor: 'blue.400',
        border: 'blue.200',
        darkBorder: 'blue.800',
        dot: 'blue.600',
        label: 'Agendado',
      },
      [StatusAgendamento.EM_ANDAMENTO]: {
        bg: 'amber.50',
        darkBg: 'amber.950',
        color: 'amber.700',
        darkColor: 'amber.400',
        border: 'amber.200',
        darkBorder: 'amber.800',
        dot: 'amber.500',
        label: 'Em Andamento',
      },
      [StatusAgendamento.REALIZADO]: {
        bg: 'emerald.50',
        darkBg: 'emerald.950',
        color: 'emerald.700',
        darkColor: 'emerald.400',
        border: 'emerald.200',
        darkBorder: 'emerald.800',
        dot: 'emerald.500',
        label: 'Realizado',
      },
      [StatusAgendamento.CANCELADO]: {
        bg: 'rose.50',
        darkBg: 'rose.950',
        color: 'rose.700',
        darkColor: 'rose.400',
        border: 'rose.200',
        darkBorder: 'rose.800',
        dot: 'rose.500',
        label: 'Cancelado',
      },
      [StatusAgendamento.FALTOU]: {
        bg: 'orange.50',
        darkBg: 'orange.950',
        color: 'orange.700',
        darkColor: 'orange.400',
        border: 'orange.200',
        darkBorder: 'orange.800',
        dot: 'orange.500',
        label: 'Faltou',
      },
    };

    const config = estilos[status] || {
      bg: 'slate.100',
      darkBg: 'slate.800',
      color: 'slate.700',
      darkColor: 'slate.300',
      border: 'slate.200',
      darkBorder: 'slate.700',
      dot: 'slate.400',
      label: status,
    };

    return (
      <Flex
        as="span"
        display="inline-flex"
        align="center"
        gap={1.5}
        px={2.5}
        py={0.5}
        rounded="full"
        fontSize="11px"
        fontWeight="semibold"
        borderWidth="1px"
        bg={{ base: config.bg, _dark: config.darkBg }}
        color={{ base: config.color, _dark: config.darkColor }}
        borderColor={{ base: config.border, _dark: config.darkBorder }}
      >
        <Box as="span" w="6px" h="6px" rounded="full" bg={config.dot} />
        {config.label}
      </Flex>
    );
  };

  const filterInputProps = {
    w: 'full',
    pl: 9,
    pr: 3,
    py: 2,
    h: 'auto',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.subtle',
    fontSize: 'xs',
    fontWeight: 'medium',
    color: 'fg.primary',
    _placeholder: { color: 'fg.muted' },
    _focus: {
      bg: 'bg.surface',
      borderColor: 'blue.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
      outline: 'none',
    },
    transition: 'all 0.2s',
  };

  return (
    <ProtectedRoute permission="agendamento:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* TOP HEADER & ACTION BAR CARD */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          boxShadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* TÍTULO E INDICADOR */}
            <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:calendar-days" width={24} height={24} />
              </Flex>
              <Box>
                <Flex wrap="wrap" align="center" gap={2.5}>
                  <Heading size="lg" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Agendamentos
                  </Heading>
                  {!loading && (
                    <Flex
                      as="span"
                      display="inline-flex"
                      align="center"
                      gap={1.5}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'blue.100', _dark: 'blue.950' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Box
                        as="span"
                        w="6px"
                        h="6px"
                        rounded="full"
                        bg={{ base: 'blue.600', _dark: 'blue.400' }}
                      />
                      {totalRegistros} {totalRegistros === 1 ? 'agendamento' : 'agendamentos'}
                    </Flex>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Marcação, controle de presença e gestão da agenda de consultas e exames
                </Text>
              </Box>
            </Flex>

            {/* BOTÕES DE AÇÃO */}
            <Flex wrap="wrap" align="center" gap={2.5}>
              <Can permission="pacote_paciente:criar">
                <Button
                  type="button"
                  onClick={() => setIsVendaPacoteModalOpen(true)}
                  size="sm"
                  px={3.5}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'emerald.50', _dark: 'emerald.950' }}
                  color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                  _hover={{ bg: { base: 'emerald.100', _dark: 'emerald.900' } }}
                  gap={2}
                >
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                    <Icon icon="lucide:badge-dollar-sign" width={16} height={16} />
                  </Box>
                  Vender Pacote
                </Button>
              </Can>

              <Can permission="agendamento:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setAgendamentoEditando(null);
                    setIsModalOpen(true);
                  }}
                  size="sm"
                  px={4}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  colorPalette="blue"
                  bg="blue.600"
                  color="white"
                  _hover={{ bg: 'blue.700' }}
                  boxShadow="md"
                  ml={{ base: 'auto', sm: 0 }}
                  gap={2}
                >
                  <Icon icon="lucide:calendar-plus" width={16} height={16} />
                  Novo Agendamento
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* BARRA DE FILTROS E BUSCA */}
          <Box mt={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
            <Box display={{ base: 'block', lg: 'none' }} mb={3}>
              <chakra.button
                type="button"
                onClick={() => setShowMobileFilters(!showMobileFilters)}
                w="full"
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                px={3.5}
                py={2}
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                cursor="pointer"
              >
                <Flex as="span" align="center" gap={2} color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  <Icon icon="lucide:filter" width={16} height={16} />
                  {showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}
                </Flex>
                <Box
                  display="inline-flex"
                  transition="transform 0.2s"
                  transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
                >
                  <Icon icon="lucide:chevron-down" width={16} height={16} />
                </Box>
              </chakra.button>
            </Box>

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
            >
              <Box flex="1" w="full">
                <Text as="label" display="block" fontSize="11px" fontWeight="semibold" color="fg.muted" mb={1} ml={0.5}>
                  Data
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                    display="flex"
                  >
                    <Icon icon="lucide:calendar" width={14} height={14} />
                  </Box>
                  <Input
                    type="date"
                    value={filtroData}
                    onChange={(e) => setFiltroData(e.target.value)}
                    {...filterInputProps}
                  />
                </Box>
              </Box>

              <Box flex="1" w="full">
                <Text as="label" display="block" fontSize="11px" fontWeight="semibold" color="fg.muted" mb={1} ml={0.5}>
                  Especialidade
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                    display="flex"
                  >
                    <Icon icon="lucide:stethoscope" width={14} height={14} />
                  </Box>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: String(0), label: "Todas Especialidades" }, ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) }))] });
                    return (
                      <Select.Root collection={_col1} value={String((filtroEspecialidade) ?? '') !== '' ? [String(filtroEspecialidade)] : []} onValueChange={(details) => setFiltroEspecialidade(Number((details.value[0] ?? '')))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger {...filterInputProps}>
                            <Select.ValueText placeholder='Selecione...' truncate />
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
                </Box>
              </Box>

              <Box flex="1" w="full">
                <Text as="label" display="block" fontSize="11px" fontWeight="semibold" color="fg.muted" mb={1} ml={0.5}>
                  Status
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                    display="flex"
                  >
                    <Icon icon="lucide:activity" width={14} height={14} />
                  </Box>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Todos Status" }, { value: String(StatusAgendamento.AGENDADO), label: "Agendado" }, { value: String(StatusAgendamento.EM_ANDAMENTO), label: "Em Andamento" }, { value: String(StatusAgendamento.REALIZADO), label: "Realizado" }, { value: String(StatusAgendamento.CANCELADO), label: "Cancelado" }, { value: String(StatusAgendamento.FALTOU), label: "Faltou" }] });
                    return (
                      <Select.Root collection={_col2} value={[String((filtroStatus) ?? '')]} onValueChange={(details) => setFiltroStatus((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger {...filterInputProps}>
                            <Select.ValueText placeholder="Todos Status" truncate />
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
                </Box>
              </Box>

              <Box flex="1" w="full">
                <Text as="label" display="block" fontSize="11px" fontWeight="semibold" color="fg.muted" mb={1} ml={0.5}>
                  CPF do Paciente
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                    display="flex"
                  >
                    <Icon icon="lucide:fingerprint" width={14} height={14} />
                  </Box>
                  <Input
                    type="text"
                    placeholder="000.000.000-00"
                    value={filtroCpf}
                    onChange={(e) => setFiltroCpf(maskCPF(e.target.value))}
                    fontFamily="mono"
                    {...filterInputProps}
                  />
                </Box>
              </Box>

              <Flex align="center" gap={2} gridColumn={{ sm: 'span 2' }} w={{ lg: 'auto' }}>
                <Button
                  type="submit"
                  flex={{ base: 1, lg: 'none' }}
                  px={4}
                  py={2}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'slate.900', _dark: 'slate.800' }}
                  color="white"
                  _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                  flexShrink={0}
                  gap={1.5}
                >
                  <Icon icon="lucide:search" width={14} height={14} />
                  Filtrar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    limparFiltros();
                    setShowMobileFilters(false);
                  }}
                  title="Limpar Filtros"
                  px={3}
                  py={2}
                  h="auto"
                  rounded="xl"
                  borderColor="border.subtle"
                  fontSize="xs"
                  fontWeight="medium"
                  color="fg.secondary"
                  _hover={{ bg: 'bg.subtle' }}
                  flexShrink={0}
                  gap={1.5}
                >
                  <Icon icon="lucide:filter-x" width={14} height={14} />
                  <Text as="span" display={{ base: 'none', xl: 'inline' }}>
                    Limpar
                  </Text>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => aplicarFiltros(paginaAtual)}
                  disabled={loading}
                  title="Atualizar lista"
                  px={3}
                  py={2}
                  h="auto"
                  rounded="xl"
                  borderColor="border.subtle"
                  fontSize="xs"
                  fontWeight="medium"
                  color="fg.secondary"
                  _hover={{ bg: 'bg.subtle' }}
                  flexShrink={0}
                  gap={1.5}
                >
                  <Box
                    display="inline-flex"
                    color={loading ? 'blue.600' : undefined}
                    animation={loading ? 'spin 1s linear infinite' : undefined}
                  >
                    <Icon icon="lucide:refresh-cw" width={14} height={14} />
                  </Box>
                  <Text as="span" display={{ base: 'none', xl: 'inline' }}>
                    Atualizar
                  </Text>
                </Button>
              </Flex>
            </chakra.form>

            {filtroCpf && (
              <Flex
                mt={2.5}
                display="inline-flex"
                align="center"
                gap={1.5}
                fontSize="xs"
                fontWeight="medium"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
              >
                <Icon icon="lucide:info" width={14} height={14} />
                <Text>Ao filtrar por CPF, a busca exibe o histórico completo do paciente.</Text>
              </Flex>
            )}
          </Box>
        </Box>

        {/* CARD PRINCIPAL DA TABELA */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          boxShadow="xs"
          overflow="hidden"
        >
          <Box flex="1" overflow="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={6} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'red.950' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.900' }}
                  align="center"
                  justify="center"
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Erro ao carregar agendamentos
                </Text>
                <Text fontSize="xs" color={{ base: 'red.600', _dark: 'red.400' }} mt={1} maxW="md">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => aplicarFiltros(paginaAtual)}
                  mt={4}
                  px={4}
                  py={2}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'slate.900', _dark: 'slate.800' }}
                  color="white"
                  _hover={{ opacity: 0.9 }}
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : agendamentos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum agendamento encontrado"
                  description="Não há consultas ou exames marcados para os filtros selecionados."
                  icon={<Icon icon="lucide:calendar-days" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg="bg.subtle"
                  zIndex={10}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={44} textTransform="none">
                      Data e Horário
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={56} textTransform="none">
                      Especialidade / Tipo
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Profissional
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={36} textTransform="none">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={36} textAlign="right" textTransform="none">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {agendamentos.map((ag) => {
                    const dataObj = new Date(ag.data_hora);
                    return (
                      <Table.Row
                        key={ag.id}
                        role="group"
                        bg="transparent"
                        _hover={{ bg: { base: 'blue.50', _dark: 'slate.800' } }}
                        transition="background 0.15s"
                      >
                        {/* PACIENTE */}
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Flex align="center" gap={3.5}>
                            <Flex
                              w={10}
                              h={10}
                              rounded="xl"
                              bg={{ base: 'blue.100', _dark: 'blue.950' }}
                              align="center"
                              justify="center"
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                              _groupHover={{ bg: 'blue.600', color: 'white' }}
                              transition="all 0.2s"
                            >
                              {obterIniciais(ag.paciente?.nome)}
                            </Flex>
                            <Box minW={0}>
                              <Text
                                fontWeight="semibold"
                                color="fg.primary"
                                _groupHover={{ color: { base: 'blue.600', _dark: 'blue.400' } }}
                                transition="color 0.2s"
                                truncate
                              >
                                {ag.paciente?.nome || `ID: ${ag.paciente_id}`}
                              </Text>
                              <HStack gap={2} mt={0.5} fontSize="xs" color="fg.muted">
                                <Text as="span" fontSize="11px" fontWeight="medium" color="fg.muted">
                                  ID #{ag.id}
                                </Text>
                                {ag.paciente?.cpf && (
                                  <>
                                    <Text as="span" color="border.strong">•</Text>
                                    <Text as="span" fontFamily="mono" fontSize="11px" fontWeight="medium" color="fg.muted">
                                      CPF: {maskCPF(ag.paciente.cpf)}
                                    </Text>
                                  </>
                                )}
                              </HStack>
                            </Box>
                          </Flex>
                        </Table.Cell>

                        {/* DATA E HORA */}
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <HStack gap={2}>
                            <Flex
                              as="span"
                              display="inline-flex"
                              align="center"
                              gap={1.5}
                              px={2.5}
                              py={1}
                              rounded="lg"
                              fontSize="xs"
                              fontWeight="semibold"
                              bg="bg.subtle"
                              color="fg.secondary"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                                <Icon icon="lucide:calendar" width={14} height={14} />
                              </Box>
                              {dataObj.toLocaleDateString('pt-BR')}
                            </Flex>
                            <Box
                              as="span"
                              px={2}
                              py={0.5}
                              rounded="md"
                              fontSize="11px"
                              fontWeight="semibold"
                              bg={{ base: 'blue.100', _dark: 'blue.950' }}
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                            >
                              {dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </Box>
                          </HStack>
                        </Table.Cell>

                        {/* ESPECIALIDADE / TIPO */}
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <HStack gap={2}>
                            <Flex
                              as="span"
                              display="inline-flex"
                              align="center"
                              gap={1.5}
                              px={2.5}
                              py={1}
                              rounded="lg"
                              fontSize="xs"
                              fontWeight="medium"
                              bg="bg.subtle"
                              color="fg.secondary"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                                <Icon icon="lucide:stethoscope" width={14} height={14} />
                              </Box>
                              {ag.especialidade?.nome}
                            </Flex>
                            <Box
                              as="span"
                              px={2}
                              py={0.5}
                              rounded="md"
                              fontSize="11px"
                              fontWeight="semibold"
                              bg={
                                ag.tipo === TipoAgendamento.EXAME
                                  ? { base: 'amber.50', _dark: 'amber.950' }
                                  : { base: 'blue.100', _dark: 'blue.950' }
                              }
                              color={
                                ag.tipo === TipoAgendamento.EXAME
                                  ? { base: 'amber.700', _dark: 'amber.400' }
                                  : { base: 'blue.600', _dark: 'blue.400' }
                              }
                              borderWidth={ag.tipo === TipoAgendamento.EXAME ? '1px' : undefined}
                              borderColor={
                                ag.tipo === TipoAgendamento.EXAME
                                  ? { base: 'amber.200', _dark: 'amber.800' }
                                  : undefined
                              }
                            >
                              {ag.tipo === TipoAgendamento.EXAME ? 'Exame' : 'Consulta'}
                            </Box>
                          </HStack>
                        </Table.Cell>

                        {/* PROFISSIONAL */}
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Flex display="inline-flex" align="center" gap={2} fontSize="xs" fontWeight="medium" color="fg.secondary">
                            <Flex
                              w={6}
                              h={6}
                              rounded="lg"
                              bg={{ base: 'blue.50', _dark: 'blue.950' }}
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon icon="lucide:user-round" width={14} height={14} />
                            </Flex>
                            <Text as="span">Dr(a). {ag.profissional?.nome || `ID: ${ag.profissional_id}`}</Text>
                          </Flex>
                        </Table.Cell>

                        {/* STATUS */}
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          {renderStatus(ag.status)}
                        </Table.Cell>

                        {/* AÇÕES */}
                        <Table.Cell px={5} py={3.5} textAlign="right" borderColor="border.subtle">
                          <Flex
                            display="inline-flex"
                            align="center"
                            justify="flex-end"
                            gap={1}
                            bg="bg.subtle"
                            p={1}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <Can permission="agendamento:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar Agendamento"
                                title="Editar Agendamento"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{ color: { base: 'blue.600', _dark: 'blue.400' }, bg: 'bg.surface' }}
                                onClick={() => handleEditarAgendamento(ag.id)}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>

                            {ag.status === StatusAgendamento.AGENDADO && (
                              <Can permission="agendamento:atualizar">
                                <IconButton
                                  type="button"
                                  aria-label="Confirmar Presença (Check-in)"
                                  title="Confirmar Presença (Check-in)"
                                  variant="ghost"
                                  size="xs"
                                  rounded="lg"
                                  color="fg.muted"
                                  _hover={{ color: { base: 'emerald.600', _dark: 'emerald.400' }, bg: 'bg.surface' }}
                                  onClick={() => {
                                    setAgendamentoParaCheckin(ag);
                                    setIsCheckinOpen(true);
                                  }}
                                >
                                  <Icon icon="lucide:user-check" width={16} height={16} />
                                </IconButton>
                              </Can>
                            )}

                            {ag.status === StatusAgendamento.AGENDADO && (
                              <Can permission="agendamento:cancelar">
                                <IconButton
                                  type="button"
                                  aria-label="Cancelar Agendamento"
                                  title="Cancelar Agendamento"
                                  variant="ghost"
                                  size="xs"
                                  rounded="lg"
                                  color="fg.muted"
                                  _hover={{ color: { base: 'red.600', _dark: 'red.400' }, bg: 'bg.surface' }}
                                  onClick={() => setAgendamentoParaCancelar(ag)}
                                >
                                  <Icon icon="lucide:x-circle" width={16} height={16} />
                                </IconButton>
                              </Can>
                            )}
                          </Flex>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && agendamentos.length > 0 && (
            <Box
              px={5}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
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
      </Flex>

      {/* --- MODAIS --- */}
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

      {/* Modal de Cancelamento */}
      {agendamentoParaCancelar && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={70}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          backdropFilter="blur(4px)"
          p={4}
        >
          <Flex
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            boxShadow="2xl"
            w="full"
            maxW="md"
            overflow="hidden"
            direction="column"
          >
            <VStack p={6} align="center" textAlign="center" gap={0}>
              <Flex
                w={14}
                h={14}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.900' }}
                rounded="2xl"
                align="center"
                justify="center"
                color={{ base: 'red.600', _dark: 'red.400' }}
                mb={4}
              >
                <Icon icon="lucide:alert-triangle" width={28} height={28} />
              </Flex>

              <Heading size="md" fontWeight="bold" color="fg.primary" mb={1.5}>
                Cancelar Agendamento?
              </Heading>
              <Text color="fg.muted" fontSize="xs" lineHeight="relaxed">
                Tem certeza de que deseja cancelar o agendamento de{' '}
                <Text as="strong" color="fg.primary">
                  {agendamentoParaCancelar.paciente?.nome || 'Paciente'}
                </Text>{' '}
                com{' '}
                <Text as="strong" color="fg.primary">
                  Dr(a). {agendamentoParaCancelar.profissional?.nome || 'Médico'}
                </Text>
                ?
              </Text>
            </VStack>

            <Flex
              px={6}
              py={4}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              align="center"
              justify="flex-end"
              gap={3}
            >
              <Button
                type="button"
                variant="ghost"
                onClick={() => setAgendamentoParaCancelar(null)}
                px={4}
                py={2.5}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
              >
                Voltar
              </Button>
              <Button
                type="button"
                onClick={confirmarCancelamento}
                px={5}
                py={2.5}
                h="auto"
                bg="red.600"
                _hover={{ bg: 'red.700' }}
                color="white"
                rounded="xl"
                fontWeight="semibold"
                fontSize="xs"
                boxShadow="md"
                gap={2}
              >
                <Icon icon="lucide:check" width={16} height={16} />
                Sim, Cancelar
              </Button>
            </Flex>
          </Flex>
        </Flex>
      )}
    </ProtectedRoute>
  );
}
