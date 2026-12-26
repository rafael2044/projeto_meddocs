'use client';

import { useMemo } from 'react';
import {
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
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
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
    ordering,
    toggleSort,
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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  const renderAcao = (acao: string) => {
    const map: Record<string, { label: string; color: { base: string; _dark: string } }> = {
      CREATE: { label: 'CRIAÇÃO', color: { base: 'emerald.700', _dark: 'emerald.400' } },
      UPDATE: { label: 'ATUALIZAÇÃO', color: { base: 'amber.700', _dark: 'amber.400' } },
      DELETE: { label: 'EXCLUSÃO', color: { base: 'rose.600', _dark: 'rose.400' } },
    };
    const item = map[acao] || { label: acao, color: { base: 'fg.secondary', _dark: 'fg.secondary' } };
    return (
      <Text fontSize="11px" fontFamily="mono" fontWeight="700" letterSpacing="0.06em" color={item.color}>
        {item.label}
      </Text>
    );
  };

  const kpis = [
    { label: '01 / EVENTOS', valor: totalRegistros, nota: 'Total filtrado' },
    { label: '02 / CRIAÇÕES', valor: metricas.criacoes, nota: 'Nesta página' },
    { label: '03 / ATUALIZAÇÕES', valor: metricas.atualizacoes, nota: 'Nesta página' },
    { label: '04 / EXCLUSÕES', valor: metricas.exclusoes, nota: 'Nesta página' },
  ];

  return (
    <ProtectedRoute permission="auditoria:ler">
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
              RASTREABILIDADE & CONFORMIDADE • MEDDOCS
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
              Trilha de Auditoria
            </Heading>
          </Box>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {logs.length} exibidos
            </Text>
            <IconButton
              type="button"
              size="xs"
              h="34px"
              w="34px"
              rounded="sm"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              color={swissFgSecondary}
              aria-label="Atualizar lista"
              title="Atualizar lista"
              disabled={loading}
              cursor="pointer"
              onClick={() => carregarLogs(paginaAtual)}
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 2, md: 4 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
              borderColor={swissBorder}
            >
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" color={swissFgMuted}>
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
                {String(m.valor).padStart(2, '0')}
              </Text>
              <Text fontSize="11px" color={swissFgMuted}>
                {m.nota}
              </Text>
            </Box>
          ))}
        </SimpleGrid>

        {/* Barra de Filtros */}
        <Box
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          flexShrink={0}
        >
          <chakra.form onSubmit={handleFiltrar}>
            <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }} gap={2.5} alignItems="end">
              <GridItem colSpan={{ lg: 2 }}>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" color={swissFgMuted} mb={1}>
                  ENTIDADE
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
                    <Select.Trigger h="34px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="xs">
                      <Select.ValueText placeholder="Todas" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                        {entidadesCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </GridItem>

              <GridItem colSpan={{ lg: 2 }}>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" color={swissFgMuted} mb={1}>
                  AÇÃO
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
                    <Select.Trigger h="34px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="xs">
                      <Select.ValueText placeholder="Todas" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1}>
                        {acoesCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </GridItem>

              <GridItem colSpan={{ lg: 3 }}>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" color={swissFgMuted} mb={1}>
                  USUÁRIO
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
                    <Select.Trigger h="34px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="xs">
                      <Select.ValueText placeholder="Todos os usuários" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                        {usuariosCollection.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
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
                    <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" color={swissFgMuted} mb={1}>
                      INÍCIO
                    </Text>
                    <Input
                      type="date"
                      value={filtroDataInicio}
                      onChange={(e) => setFiltroDataInicio(e.target.value)}
                      h="34px"
                      rounded="sm"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      fontSize="xs"
                    />
                  </Box>
                  <Box>
                    <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" color={swissFgMuted} mb={1}>
                      FIM
                    </Text>
                    <Input
                      type="date"
                      value={filtroDataFim}
                      onChange={(e) => setFiltroDataFim(e.target.value)}
                      h="34px"
                      rounded="sm"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      fontSize="xs"
                    />
                  </Box>
                </SimpleGrid>
              </GridItem>

              <GridItem colSpan={{ sm: 2, lg: 2 }}>
                <HStack gap={1.5}>
                  <Button
                    type="submit"
                    flex={1}
                    h="34px"
                    bg={swissInk}
                    _hover={{ bg: swissInkHover }}
                    color="white"
                    fontSize="xs"
                    fontWeight="600"
                    rounded="sm"
                    cursor="pointer"
                  >
                    Filtrar
                  </Button>
                  {temFiltrosAtivos && (
                    <Button
                      type="button"
                      variant="outline"
                      h="34px"
                      px={2.5}
                      onClick={limparFiltros}
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgSecondary}
                      fontSize="xs"
                      rounded="sm"
                      cursor="pointer"
                    >
                      Limpar
                    </Button>
                  )}
                </HStack>
              </GridItem>
            </Grid>
          </chakra.form>
        </Box>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={10} cols={5} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {erro}
              </Text>
              <Button type="button" size="xs" mt={3} rounded="sm" bg={swissInk} color="white" onClick={() => carregarLogs(paginaAtual)}>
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
              <Table.Header position="sticky" top={0} zIndex={5} bg={swissSubtle}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="DATA / HORA" field="criado_em" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="ENTIDADE" field="entidade" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="AÇÃO" field="acao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="USUÁRIO" field="usuario__nome" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    DETALHES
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
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                    >
                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary} fontVariantNumeric="tabular-nums">
                        {new Date(log.criado_em).toLocaleString('pt-BR')}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontFamily="mono" fontSize="xs" fontWeight="600" color={swissAccent}>
                          {entidadeLabel}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>{renderAcao(log.acao)}</Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontWeight="600" fontSize="xs" color={swissFgPrimary}>
                          {log.usuario?.nome || 'Sistema'}
                        </Text>
                        {log.cargo_nome && <Text fontSize="10px" fontFamily="mono" color="fg.muted">{log.cargo_nome}</Text>}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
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
                          onClick={() => setLogSelecionado(log)}
                        >
                          Detalhes
                        </chakra.button>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Paginação Fixa */}
        {!loading && !erro && (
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

      <AuditoriaDetalhesModal
        isOpen={!!logSelecionado}
        onClose={() => setLogSelecionado(null)}
        log={logSelecionado}
      />
    </ProtectedRoute>
  );
}
