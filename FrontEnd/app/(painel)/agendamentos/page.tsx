'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import {
  Badge,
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

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const renderStatus = (status: string) => {
    const map: Record<string, { palette: string; label: string }> = {
      [StatusAgendamento.AGENDADO]: { palette: 'brand', label: 'Agendado' },
      [StatusAgendamento.EM_ANDAMENTO]: { palette: 'amber', label: 'Em Andamento' },
      [StatusAgendamento.REALIZADO]: { palette: 'emerald', label: 'Realizado' },
      [StatusAgendamento.CANCELADO]: { palette: 'rose', label: 'Cancelado' },
      [StatusAgendamento.FALTOU]: { palette: 'orange', label: 'Faltou' },
    };
    const cfg = map[status] || { palette: 'gray', label: status };
    return (
      <Badge rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold" variant="subtle" colorPalette={cfg.palette} textTransform="none">
        {cfg.label}
      </Badge>
    );
  };

  const aplicarStatusRapido = (novoStatus: string) => {
    setFiltroStatus(novoStatus);
    setPaginaAtual(1);
  };

  return (
    <ProtectedRoute permission="agendamento:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3} align="center">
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
              <Icon icon="healthicons:calendar" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                  Agendamentos
                </Heading>
                {!loading && (
                  <Badge rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" textTransform="none">
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Marcação, controle de presença (check-in) e agenda de consultas e exames
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} flexWrap="wrap" justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <Can permission="pacote_paciente:criar">
              <Button
                type="button"
                size="sm"
                variant="subtle"
                colorPalette="emerald"
                h="38px"
                px={3.5}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setIsVendaPacoteModalOpen(true)}
              >
                <Icon icon="lucide:badge-dollar-sign" width={15} height={15} />
                Vender Pacote
              </Button>
            </Can>

            <Can permission="agendamento:criar">
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                h="38px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => {
                  setAgendamentoEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:calendar-plus" width={15} height={15} />
                Novo Agendamento
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* KPIs Clicáveis */}
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3} flexShrink={0}>
          {[
            {
              label: 'Total listado',
              valor: totalRegistros,
              icone: 'lucide:calendar',
              cor: 'brand',
              ativo: filtroStatus === '',
              onClick: () => aplicarStatusRapido(''),
            },
            {
              label: 'Agendados (página)',
              valor: resumo.agendados,
              icone: 'lucide:clock',
              cor: 'indigo',
              ativo: filtroStatus === StatusAgendamento.AGENDADO,
              onClick: () => aplicarStatusRapido(StatusAgendamento.AGENDADO),
            },
            {
              label: 'Em andamento',
              valor: resumo.emAndamento,
              icone: 'lucide:activity',
              cor: 'amber',
              ativo: filtroStatus === StatusAgendamento.EM_ANDAMENTO,
              onClick: () => aplicarStatusRapido(StatusAgendamento.EM_ANDAMENTO),
            },
            {
              label: 'Realizados',
              valor: resumo.realizados,
              icone: 'lucide:check-circle-2',
              cor: 'emerald',
              ativo: filtroStatus === StatusAgendamento.REALIZADO,
              onClick: () => aplicarStatusRapido(StatusAgendamento.REALIZADO),
            },
          ].map((card) => (
            <chakra.button
              key={card.label}
              type="button"
              onClick={card.onClick}
              textAlign="left"
              bg="bg.surface"
              borderWidth="1px"
              borderColor={card.ativo ? { base: 'brand.500', _dark: 'brand.400' } : 'border.subtle'}
              boxShadow={
                card.ativo
                  ? '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)'
                  : 'xs'
              }
              rounded="2xl"
              px={4}
              py={3}
              cursor="pointer"
              transition="all 0.15s ease"
              _hover={{ borderColor: card.ativo ? 'brand.500' : 'border.strong' }}
            >
              <Flex align="center" justify="space-between" gap={2}>
                <Text fontSize="xs" fontWeight="medium" color="fg.muted" truncate>
                  {card.label}
                </Text>
                <Flex
                  w={7}
                  h={7}
                  rounded="lg"
                  align="center"
                  justify="center"
                  bg={{ base: `${card.cor}.50`, _dark: `${card.cor}.950/60` }}
                  color={{ base: `${card.cor}.600`, _dark: `${card.cor}.400` }}
                  flexShrink={0}
                >
                  <Icon icon={card.icone} width={14} height={14} />
                </Flex>
              </Flex>
              <Text fontSize="2xl" fontWeight="bold" color="fg.primary" lineHeight={1.2} mt={1.5} fontVariantNumeric="tabular-nums">
                {loading ? '—' : card.valor}
              </Text>
            </chakra.button>
          ))}
        </SimpleGrid>

        {/* Container Principal */}
        <Flex
          flex={1}
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          boxShadow="xs"
          overflow="hidden"
        >
          {/* Toolbar de Filtros */}
          <Box px={{ base: 4, sm: 5 }} py={3.5} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
            <Box display={{ base: 'block', lg: 'none' }} mb={2.5}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                w="full"
                h="36px"
                rounded="xl"
                borderColor="border.subtle"
                justifyContent="space-between"
                onClick={() => setShowMobileFilters(!showMobileFilters)}
              >
                <HStack gap={2}>
                  <Icon icon="lucide:filter" width={14} height={14} />
                  <Text fontSize="xs">{showMobileFilters ? 'Ocultar filtros' : 'Filtros e busca'}</Text>
                </HStack>
                <Icon icon={showMobileFilters ? 'lucide:chevron-up' : 'lucide:chevron-down'} width={14} height={14} />
              </Button>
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
              <Box flex={1} w="full">
                <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  Data
                </Text>
                <Input
                  type="date"
                  value={filtroData}
                  onChange={(e) => setFiltroData(e.target.value)}
                  h="36px"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  fontSize="xs"
                />
              </Box>

              <Box flex={1} w="full">
                <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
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
                    <Select.Trigger h="36px" rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="xs">
                      <Select.ValueText placeholder="Todas" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                        {especialidadesCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>

              <Box flex={1} w="full">
                <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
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
                    <Select.Trigger h="36px" rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="xs">
                      <Select.ValueText placeholder="Todos" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5}>
                        {statusCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>

              <Box flex={1} w="full">
                <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  CPF do paciente
                </Text>
                <Input
                  type="text"
                  placeholder="000.000.000-00"
                  value={filtroCpf}
                  onChange={(e) => setFiltroCpf(maskCPF(e.target.value))}
                  fontFamily="mono"
                  h="36px"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  fontSize="xs"
                />
              </Box>

              <HStack gap={2} flexShrink={0}>
                <Button type="submit" size="sm" h="36px" px={4} rounded="xl" fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" cursor="pointer">
                  Filtrar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  h="36px"
                  px={3}
                  rounded="xl"
                  fontSize="xs"
                  color="fg.muted"
                  cursor="pointer"
                  onClick={() => {
                    limparFiltros();
                    setShowMobileFilters(false);
                  }}
                >
                  Limpar
                </Button>
                <IconButton
                  type="button"
                  variant="outline"
                  size="sm"
                  h="36px"
                  w="36px"
                  rounded="xl"
                  borderColor="border.subtle"
                  color="fg.secondary"
                  aria-label="Atualizar lista"
                  title="Atualizar lista"
                  disabled={loading}
                  cursor="pointer"
                  onClick={() => aplicarFiltros(paginaAtual)}
                  _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                >
                  <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                    <Icon icon="lucide:refresh-cw" width={15} height={15} />
                  </Box>
                </IconButton>
              </HStack>
            </chakra.form>
          </Box>

          {/* Tabela */}
          <Box flex={1} overflow="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={6} />
              </Box>
            ) : erro ? (
              <VStack h="full" align="center" justify="center" p={8} textAlign="center" gap={2}>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Erro ao carregar agendamentos
                </Text>
                <Text fontSize="xs" color="fg.muted">
                  {erro}
                </Text>
                <Button type="button" size="sm" rounded="xl" colorPalette="brand" onClick={() => aplicarFiltros(paginaAtual)}>
                  Tentar novamente
                </Button>
              </VStack>
            ) : agendamentos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={6}>
                <EmptyState
                  title="Nenhum agendamento encontrado"
                  description="Não há consultas ou exames marcados para os filtros selecionados."
                  icon={<Icon icon="lucide:calendar-days" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive whiteSpace="nowrap">
                <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={10}>
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Data / Horário
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Especialidade / Tipo
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Profissional
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {agendamentos.map((ag) => {
                    const dataObj = new Date(ag.data_hora);
                    return (
                      <Table.Row key={ag.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
                        <Table.Cell px={5} py={3.5}>
                          <HStack gap={3}>
                            <Flex
                              w={9}
                              h={9}
                              rounded="xl"
                              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                              color={{ base: 'brand.600', _dark: 'brand.300' }}
                              align="center"
                              justify="center"
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {obterIniciais(ag.paciente?.nome)}
                            </Flex>
                            <Box minW={0}>
                              <Text fontWeight="semibold" color="fg.primary" truncate maxW="220px">
                                {ag.paciente?.nome || 'Paciente'}
                              </Text>
                              {ag.paciente?.cpf && (
                                <Text fontFamily="mono" fontSize="2xs" color="fg.muted">
                                  {maskCPF(ag.paciente.cpf)}
                                </Text>
                              )}
                            </Box>
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px={4} py={3.5}>
                          <Stack gap={0}>
                            <Text fontSize="xs" fontWeight="semibold" color="fg.primary" fontVariantNumeric="tabular-nums">
                              {dataObj.toLocaleDateString('pt-BR')}
                            </Text>
                            <Text fontSize="2xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                              {dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </Text>
                          </Stack>
                        </Table.Cell>

                        <Table.Cell px={4} py={3.5}>
                          <HStack gap={1.5}>
                            <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                              {ag.especialidade?.nome}
                            </Text>
                            <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" variant="subtle" colorPalette={ag.tipo === TipoAgendamento.EXAME ? 'amber' : 'brand'}>
                              {ag.tipo === TipoAgendamento.EXAME ? 'Exame' : 'Consulta'}
                            </Badge>
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px={4} py={3.5} fontSize="xs" color="fg.secondary">
                          Dr(a). {ag.profissional?.nome || '—'}
                        </Table.Cell>

                        <Table.Cell px={4} py={3.5}>{renderStatus(ag.status)}</Table.Cell>

                        <Table.Cell px={5} py={3.5} textAlign="right">
                          <HStack justify="flex-end" gap={1.5}>
                            {ag.status === StatusAgendamento.AGENDADO && (
                              <Can permission="agendamento:atualizar">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="subtle"
                                  colorPalette="emerald"
                                  rounded="lg"
                                  px={2.5}
                                  fontWeight="semibold"
                                  cursor="pointer"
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
                              <IconButton
                                type="button"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                aria-label="Editar agendamento"
                                title="Editar"
                                color="fg.muted"
                                cursor="pointer"
                                _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                                onClick={() => handleEditarAgendamento(ag.id)}
                              >
                                <Icon icon="lucide:pencil" width={14} height={14} />
                              </IconButton>
                            </Can>

                            {ag.status === StatusAgendamento.AGENDADO && (
                              <Can permission="agendamento:cancelar">
                                <IconButton
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  rounded="lg"
                                  aria-label="Cancelar agendamento"
                                  title="Cancelar"
                                  color="fg.muted"
                                  cursor="pointer"
                                  _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                                  onClick={() => setAgendamentoParaCancelar(ag)}
                                >
                                  <Icon icon="lucide:x-circle" width={14} height={14} />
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

          {!loading && !erro && agendamentos.length > 0 && (
            <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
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
        <Flex position="fixed" inset={0} zIndex={180} align="center" justify="center" bg="rgba(15, 23, 42, 0.55)" backdropFilter="blur(4px)" p={4}>
          <Flex bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" boxShadow="xl" w="full" maxW="md" overflow="hidden" direction="column">
            <VStack p={6} align="center" textAlign="center" gap={2}>
              <Flex w={12} h={12} bg={{ base: 'rose.50', _dark: 'rose.950/60' }} rounded="2xl" align="center" justify="center" color={{ base: 'rose.600', _dark: 'rose.400' }}>
                <Icon icon="lucide:alert-triangle" width={24} height={24} />
              </Flex>
              <Heading size="md" fontWeight="bold" color="fg.primary">
                Cancelar Agendamento?
              </Heading>
              <Text color="fg.muted" fontSize="xs">
                Deseja cancelar o agendamento de{' '}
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
            <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" justify="flex-end" gap={2.5}>
              <Button type="button" variant="outline" size="sm" rounded="xl" borderColor="border.subtle" onClick={() => setAgendamentoParaCancelar(null)}>
                Voltar
              </Button>
              <Button type="button" size="sm" rounded="xl" bg="rose.600" _hover={{ bg: 'rose.700' }} color="white" onClick={confirmarCancelamento}>
                Sim, cancelar
              </Button>
            </Flex>
          </Flex>
        </Flex>
      )}
    </ProtectedRoute>
  );
}
