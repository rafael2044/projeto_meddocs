'use client';

import { useMemo } from 'react';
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
  Portal,
  Select,
  SimpleGrid,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuditoriaDetalhesModal } from '@/components/auditoria/AuditoriaDetalhesModal';
import { useAuditoria } from './useAuditoria';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import {
  ENTIDADES_AUDITADAS,
  ACOES_AUDITORIA,
  EntidadeAuditoria,
  AcaoAuditoria,
} from '@/types/core/auditoria';

export default function AuditoriaPage() {
  const {
    logs,
    loading,
    erro,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    filtroEntidade,
    setFiltroEntidade,
    filtroAcao,
    setFiltroAcao,
    filtroDataInicio,
    setFiltroDataInicio,
    filtroDataFim,
    setFiltroDataFim,
    buscaUsuarioId,
    setBuscaUsuarioId,
    usuarios,
    logSelecionado,
    setLogSelecionado,
    handleFiltrar,
    limparFiltros,
    carregarLogs,
  } = useAuditoria();

  const entidadesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas as entidades' },
          ...ENTIDADES_AUDITADAS.map((e) => ({ value: String(e.value), label: String(e.label) })),
        ],
      }),
    [],
  );

  const acoesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas as ações' },
          ...ACOES_AUDITORIA.map((a) => ({ value: String(a.value), label: String(a.label) })),
        ],
      }),
    [],
  );

  const usuariosCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os usuários' },
          ...usuarios.map((u) => ({ value: String(u.id), label: String(u.nome) })),
        ],
      }),
    [usuarios],
  );

  const metricas = useMemo(() => {
    const criacoes = logs.filter((l) => l.acao === 'CREATE').length;
    const atualizacoes = logs.filter((l) => l.acao === 'UPDATE').length;
    const exclusoes = logs.filter((l) => l.acao === 'DELETE').length;
    return { criacoes, atualizacoes, exclusoes };
  }, [logs]);

  const temFiltrosAtivos = Boolean(
    filtroEntidade || filtroAcao || filtroDataInicio || filtroDataFim || buscaUsuarioId,
  );

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'S';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  };

  const renderBadgeAcao = (acao: string) => {
    const map: Record<
      string,
      { label: string; bg: { base: string; _dark: string }; color: { base: string; _dark: string } }
    > = {
      CREATE: {
        label: 'Criação',
        bg: { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' },
        color: { base: 'emerald.700', _dark: 'emerald.400' },
      },
      UPDATE: {
        label: 'Atualização',
        bg: { base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.16)' },
        color: { base: 'amber.700', _dark: 'amber.400' },
      },
      DELETE: {
        label: 'Exclusão',
        bg: { base: 'red.50', _dark: 'rgba(239, 68, 68, 0.16)' },
        color: { base: 'red.700', _dark: 'red.400' },
      },
    };
    const item = map[acao] || {
      label: acao,
      bg: { base: 'bg.subtle', _dark: 'bg.subtle' },
      color: { base: 'fg.secondary', _dark: 'fg.secondary' },
    };
    return (
      <Badge px={2.5} py={0.5} rounded="full" fontSize="xs" fontWeight="semibold" bg={item.bg} color={item.color} textTransform="none">
        {item.label}
      </Badge>
    );
  };

  return (
    <ProtectedRoute permission="auditoria:ler">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex direction={{ base: 'column', sm: 'row' }} align={{ base: 'flex-start', sm: 'center' }} justify="space-between" gap={3} flexShrink={0}>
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
              <Icon icon="lucide:scroll-text" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                Trilha de Auditoria
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Histórico de criações, alterações e exclusões registradas no sistema
              </Text>
            </Box>
          </Flex>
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
            onClick={() => carregarLogs(paginaAtual)}
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
          >
            <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
              <Icon icon="lucide:refresh-cw" width={15} height={15} />
            </Box>
          </IconButton>
        </Flex>

        {/* KPIs */}
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3} flexShrink={0}>
          {[
            { label: 'Total de eventos', value: totalRegistros, icon: 'lucide:scroll-text', accent: 'brand.600' },
            { label: 'Criações (página)', value: metricas.criacoes, icon: 'lucide:plus-circle', accent: 'emerald.600' },
            { label: 'Atualizações (página)', value: metricas.atualizacoes, icon: 'lucide:refresh-cw', accent: 'amber.600' },
            { label: 'Exclusões (página)', value: metricas.exclusoes, icon: 'lucide:trash-2', accent: 'red.600' },
          ].map((kpi) => (
            <Box key={kpi.label} p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
              <HStack justify="space-between" mb={1}>
                <Text fontSize="xs" color="fg.muted" truncate>
                  {kpi.label}
                </Text>
                <Box color={kpi.accent} display="inline-flex">
                  <Icon icon={kpi.icon} width={16} height={16} />
                </Box>
              </HStack>
              <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
                {kpi.value}
              </Text>
            </Box>
          ))}
        </SimpleGrid>

        {/* Filtros */}
        <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" p={3.5} flexShrink={0}>
          <chakra.form onSubmit={handleFiltrar}>
            <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }} gap={3} alignItems="end">
              <GridItem colSpan={{ lg: 2 }}>
                <Text fontSize="xs" fontWeight="medium" color="fg.muted" mb={1}>
                  Entidade
                </Text>
                <Select.Root
                  collection={entidadesCollection}
                  value={[String(filtroEntidade ?? '')]}
                  onValueChange={(d) => setFiltroEntidade((d.value[0] ?? '') as EntidadeAuditoria)}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="36px" rounded="lg" borderColor="border.input" bg="bg.subtle" fontSize="xs">
                      <Select.ValueText placeholder="Todas" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                        {entidadesCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </GridItem>

              <GridItem colSpan={{ lg: 2 }}>
                <Text fontSize="xs" fontWeight="medium" color="fg.muted" mb={1}>
                  Ação
                </Text>
                <Select.Root
                  collection={acoesCollection}
                  value={[String(filtroAcao ?? '')]}
                  onValueChange={(d) => setFiltroAcao((d.value[0] ?? '') as AcaoAuditoria)}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="36px" rounded="lg" borderColor="border.input" bg="bg.subtle" fontSize="xs">
                      <Select.ValueText placeholder="Todas" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5}>
                        {acoesCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </GridItem>

              <GridItem colSpan={{ lg: 3 }}>
                <Text fontSize="xs" fontWeight="medium" color="fg.muted" mb={1}>
                  Usuário
                </Text>
                <Select.Root
                  collection={usuariosCollection}
                  value={[String(buscaUsuarioId ?? '')]}
                  onValueChange={(d) => setBuscaUsuarioId(d.value[0] ?? '')}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="36px" rounded="lg" borderColor="border.input" bg="bg.subtle" fontSize="xs">
                      <Select.ValueText placeholder="Todos os usuários" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                        {usuariosCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </GridItem>

              <GridItem colSpan={{ sm: 2, lg: 3 }}>
                <SimpleGrid columns={2} gap={2}>
                  <Box>
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted" mb={1}>
                      Início
                    </Text>
                    <Input type="date" value={filtroDataInicio} onChange={(e) => setFiltroDataInicio(e.target.value)} h="36px" rounded="lg" bg="bg.subtle" borderColor="border.input" fontSize="xs" />
                  </Box>
                  <Box>
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted" mb={1}>
                      Fim
                    </Text>
                    <Input type="date" value={filtroDataFim} onChange={(e) => setFiltroDataFim(e.target.value)} h="36px" rounded="lg" bg="bg.subtle" borderColor="border.input" fontSize="xs" />
                  </Box>
                </SimpleGrid>
              </GridItem>

              <GridItem colSpan={{ sm: 2, lg: 2 }}>
                <HStack gap={2}>
                  <Button type="submit" flex={1} h="36px" bg="brand.600" _hover={{ bg: 'brand.700' }} color="white" fontSize="xs" fontWeight="semibold" rounded="lg" gap={1.5}>
                    <Icon icon="lucide:filter" width={14} height={14} />
                    Filtrar
                  </Button>
                  {temFiltrosAtivos && (
                    <Button type="button" variant="outline" h="36px" px={3} onClick={limparFiltros} borderColor="border.input" color="fg.secondary" fontSize="xs" rounded="lg">
                      Limpar
                    </Button>
                  )}
                </HStack>
              </GridItem>
            </Grid>
          </chakra.form>
        </Box>

        {/* Tabela */}
        <Flex flex={1} direction="column" minH={0} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
          <Box flex={1} overflow="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={10} cols={5} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button type="button" size="sm" mt={3} onClick={() => carregarLogs(paginaAtual)} bg="brand.600" color="white">
                  Tentar novamente
                </Button>
              </Flex>
            ) : logs.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum registro encontrado"
                  description="Não há eventos de auditoria para os filtros selecionados."
                  icon={<Icon icon="lucide:scroll-text" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" whiteSpace="nowrap">
                <Table.Header position="sticky" top={0} zIndex={5} bg="bg.subtle">
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Data / Hora
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Entidade
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Ação
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Usuário
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                      Detalhes
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {logs.map((log) => {
                    const entidadeLabel =
                      ENTIDADES_AUDITADAS.find((e) => e.value === log.entidade)?.label || log.entidade;
                    return (
                      <Table.Row
                        key={log.id}
                        onClick={() => setLogSelecionado(log)}
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle' }}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Table.Cell px={4} py={3} fontSize="xs" color="fg.secondary" fontVariantNumeric="tabular-nums">
                          {new Date(log.criado_em).toLocaleString('pt-BR')}
                        </Table.Cell>

                        <Table.Cell px={4} py={3}>
                          <Badge
                            px={2.5}
                            py={0.5}
                            rounded="md"
                            fontSize="xs"
                            fontWeight="medium"
                            bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                            color={{ base: 'brand.700', _dark: 'brand.300' }}
                            textTransform="none"
                          >
                            {entidadeLabel}
                          </Badge>
                        </Table.Cell>

                        <Table.Cell px={4} py={3}>{renderBadgeAcao(log.acao)}</Table.Cell>

                        <Table.Cell px={4} py={3}>
                          <HStack gap={2.5}>
                            <Flex
                              w={7}
                              h={7}
                              rounded="lg"
                              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                              color={{ base: 'brand.600', _dark: 'brand.400' }}
                              align="center"
                              justify="center"
                              fontSize="2xs"
                              fontWeight="bold"
                              flexShrink={0}
                            >
                              {obterIniciais(log.usuario?.nome)}
                            </Flex>
                            <Text fontWeight="medium" fontSize="sm" color="fg.primary">
                              {log.usuario?.nome || 'Sistema'}
                            </Text>
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px={4} py={3} textAlign="right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            type="button"
                            size="xs"
                            variant="subtle"
                            colorPalette="brand"
                            rounded="lg"
                            px={2.5}
                            fontWeight="semibold"
                            cursor="pointer"
                            onClick={() => setLogSelecionado(log)}
                          >
                            <Icon icon="lucide:eye" width={13} height={13} />
                            Detalhes
                          </Button>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && (
            <Box px={4} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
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

      <AuditoriaDetalhesModal
        isOpen={!!logSelecionado}
        onClose={() => setLogSelecionado(null)}
        log={logSelecionado}
      />
    </ProtectedRoute>
  );
}
