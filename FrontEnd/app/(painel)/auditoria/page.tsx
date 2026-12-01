'use client';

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
  SimpleGrid,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AuditoriaDetalhesModal } from '@/components/auditoria/AuditoriaDetalhesModal';
import { useAuditoria } from './useAuditoria';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { ENTIDADES_AUDITADAS, ACOES_AUDITORIA, EntidadeAuditoria, AcaoAuditoria } from '@/types/core/auditoria';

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

  const renderBadgeAcao = (acao: string) => {
    const estilos: Record<
      string,
      {
        bg: { base: string; _dark: string };
        color: { base: string; _dark: string };
        borderColor: { base: string; _dark: string };
      }
    > = {
      CREATE: {
        bg: { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.25)' },
        color: { base: 'emerald.700', _dark: 'emerald.400' },
        borderColor: { base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.5)' },
      },
      UPDATE: {
        bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.25)' },
        color: { base: 'amber.700', _dark: 'amber.400' },
        borderColor: { base: 'rgba(253, 230, 138, 0.7)', _dark: 'rgba(146, 64, 14, 0.5)' },
      },
      DELETE: {
        bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' },
        color: { base: 'red.700', _dark: 'red.400' },
        borderColor: { base: 'rgba(254, 202, 202, 0.7)', _dark: 'rgba(153, 27, 27, 0.5)' },
      },
    };
    const icones: Record<string, string> = {
      CREATE: 'lucide:plus-circle',
      UPDATE: 'lucide:refresh-cw',
      DELETE: 'lucide:trash-2',
    };
    const labels: Record<string, string> = {
      CREATE: 'Criação',
      UPDATE: 'Atualização',
      DELETE: 'Exclusão',
    };
    const estilo = estilos[acao] || {
      bg: { base: 'slate.100', _dark: 'slate.800' },
      color: { base: 'slate.700', _dark: 'slate.300' },
      borderColor: { base: 'slate.200', _dark: 'slate.700' },
    };

    return (
      <Flex
        as="span"
        display="inline-flex"
        align="center"
        gap={1.5}
        px={2.5}
        py={1}
        fontSize="xs"
        fontWeight="semibold"
        rounded="lg"
        borderWidth="1px"
        bg={estilo.bg}
        color={estilo.color}
        borderColor={estilo.borderColor}
      >
        <Box flexShrink={0} display="inline-flex">
          <Icon icon={icones[acao] || 'lucide:activity'} width={14} height={14} />
        </Box>
        {labels[acao] || acao}
      </Flex>
    );
  };

  const renderBadgeEntidade = (entidade: string) => {
    const item = ENTIDADES_AUDITADAS.find((e) => e.value === entidade);
    const label = item?.label || entidade;
    return (
      <Flex
        as="span"
        display="inline-flex"
        align="center"
        gap={1.5}
        px={2.5}
        py={1}
        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
        color={{ base: 'blue.600', _dark: 'blue.400' }}
        borderWidth="1px"
        borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
        fontSize="xs"
        fontWeight="semibold"
        rounded="lg"
      >
        <Box flexShrink={0} display="inline-flex">
          <Icon icon="lucide:database" width={14} height={14} />
        </Box>
        {label}
      </Flex>
    );
  };

  const temFiltrosAtivos = Boolean(
    filtroEntidade || filtroAcao || filtroDataInicio || filtroDataFim || buscaUsuarioId
  );

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'S';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  };

  const fieldStyle = {
    fontSize: 'xs',
    fontWeight: 'medium',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: { base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' },
    bg: { base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.5)' },
    color: 'fg.primary',
    _focusVisible: {
      bg: { base: 'white', _dark: 'slate.900' },
      borderColor: 'blue.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
      outline: 'none',
    },
  };

  return (
    <ProtectedRoute permission="auditoria:ler">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* --- CARD DE CABEÇALHO E FILTROS --- */}
        <Box
          bg={{ base: 'white', _dark: 'slate.900' }}
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* Título & Contador */}
            <HStack gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:scroll-text" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Trilha de Auditoria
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
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      borderWidth="1px"
                      borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
                    >
                      <Box
                        as="span"
                        w={1.5}
                        h={1.5}
                        rounded="full"
                        bg="blue.500"
                        animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
                      />
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Flex>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Histórico detalhado de criações, alterações e exclusões no sistema
                </Text>
              </Box>
            </HStack>

            {/* Botão Atualizar */}
            <Flex align="center" gap={2} alignSelf={{ base: 'flex-end', sm: 'auto' }}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => carregarLogs(paginaAtual)}
                disabled={loading}
                title="Atualizar registros"
                px={3.5}
                py={2}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                color={{ base: 'slate.600', _dark: 'slate.300' }}
                bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
                _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' } }}
                borderColor={{ base: 'rgba(226, 232, 240, 0.7)', _dark: 'rgba(51, 65, 85, 0.7)' }}
                gap={1.5}
              >
                <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
                <Text as="span">Atualizar</Text>
              </Button>
            </Flex>
          </Flex>

          {/* Barra de Filtros */}
          <chakra.form
            onSubmit={handleFiltrar}
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.8)' }}
          >
            <Grid
              templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
              gap={3}
              alignItems="end"
            >
              {/* Entidade */}
              <GridItem colSpan={{ lg: 2 }}>
                <Text
                  as="label"
                  display="block"
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color="fg.muted"
                  mb={1}
                >
                  Entidade
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todas as entidades" }, ...ENTIDADES_AUDITADAS.map((e) => ({ value: String(e.value), label: String(e.label) }))] });
                  return (
                    <Select.Root collection={_col1} value={[String((filtroEntidade) ?? '')]} onValueChange={(details) => setFiltroEntidade((details.value[0] ?? '') as EntidadeAuditoria)} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger px={3} py={2} h="auto" {...fieldStyle}>
                          <Select.ValueText placeholder="Todas as entidades" truncate />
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
              </GridItem>

              {/* Ação */}
              <GridItem colSpan={{ lg: 2 }}>
                <Text
                  as="label"
                  display="block"
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color="fg.muted"
                  mb={1}
                >
                  Ação
                </Text>
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: '', label: "Todas as ações" }, ...ACOES_AUDITORIA.map((a) => ({ value: String(a.value), label: String(a.label) }))] });
                  return (
                    <Select.Root collection={_col2} value={[String((filtroAcao) ?? '')]} onValueChange={(details) => setFiltroAcao((details.value[0] ?? '') as AcaoAuditoria)} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger px={3} py={2} h="auto" {...fieldStyle}>
                          <Select.ValueText placeholder="Todas as ações" truncate />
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
              </GridItem>

              {/* Usuário */}
              <GridItem colSpan={{ lg: 3 }}>
                <Text
                  as="label"
                  display="block"
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color="fg.muted"
                  mb={1}
                >
                  Usuário Responsável
                </Text>
                {(() => {
                  const _col3 = createListCollection({ items: [{ value: '', label: "Todos os usuários" }, ...usuarios.map((u) => ({ value: String(u.id), label: String(u.nome) }))] });
                  return (
                    <Select.Root collection={_col3} value={[String((buscaUsuarioId) ?? '')]} onValueChange={(details) => setBuscaUsuarioId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger px={3} py={2} h="auto" {...fieldStyle}>
                          <Select.ValueText placeholder="Todos os usuários" truncate />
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
              </GridItem>

              {/* Período */}
              <GridItem colSpan={{ sm: 2, lg: 3 }}>
                <SimpleGrid columns={2} gap={2}>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="0.6875rem"
                      fontWeight="semibold"
                      color="fg.muted"
                      mb={1}
                    >
                      Data Início
                    </Text>
                    <Input
                      type="date"
                      value={filtroDataInicio}
                      onChange={(e) => setFiltroDataInicio(e.target.value)}
                      px={2.5}
                      py={2}
                      h="auto"
                      title="Data Início"
                      {...fieldStyle}
                    />
                  </Box>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="0.6875rem"
                      fontWeight="semibold"
                      color="fg.muted"
                      mb={1}
                    >
                      Data Fim
                    </Text>
                    <Input
                      type="date"
                      value={filtroDataFim}
                      onChange={(e) => setFiltroDataFim(e.target.value)}
                      px={2.5}
                      py={2}
                      h="auto"
                      title="Data Fim"
                      {...fieldStyle}
                    />
                  </Box>
                </SimpleGrid>
              </GridItem>

              {/* Botões Filtrar / Limpar */}
              <GridItem colSpan={{ sm: 2, lg: 2 }}>
                <Flex align="center" gap={2}>
                  <Button
                    type="submit"
                    flex="1"
                    px={4}
                    py={2}
                    h="auto"
                    bg="blue.600"
                    _hover={{ bg: 'blue.700' }}
                    color="white"
                    fontSize="xs"
                    fontWeight="semibold"
                    rounded="xl"
                    shadow="lg"
                    _active={{ transform: 'scale(0.98)' }}
                    gap={1.5}
                  >
                    <Icon icon="lucide:filter" width={14} height={14} />
                    Filtrar
                  </Button>
                  {temFiltrosAtivos && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={limparFiltros}
                      title="Limpar filtros"
                      px={3}
                      py={2}
                      h="auto"
                      borderColor={{ base: 'slate.200', _dark: 'slate.700' }}
                      color={{ base: 'slate.600', _dark: 'slate.300' }}
                      _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' } }}
                      fontSize="xs"
                      fontWeight="semibold"
                      rounded="xl"
                    >
                      Limpar
                    </Button>
                  )}
                </Flex>
              </GridItem>
            </Grid>
          </chakra.form>
        </Box>

        {/* --- CARD DA TABELA --- */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg={{ base: 'white', _dark: 'slate.900' }}
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex="1" overflow="auto" w="full" className="custom-scrollbar">
            {loading ? (
              <TableSkeleton rows={10} cols={5} />
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                  color="red.500"
                  align="center"
                  justify="center"
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarLogs(paginaAtual)}
                  mt={3}
                  px={4}
                  py={2}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  rounded="xl"
                  bg={{ base: 'slate.100', _dark: 'slate.800' }}
                  _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
                  color={{ base: 'slate.700', _dark: 'slate.200' }}
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : logs.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum registro de auditoria encontrado"
                  description="Não há registros para os filtros selecionados."
                  icon={<Icon icon="lucide:scroll-text" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Data / Hora
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Entidade
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Ação
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Usuário
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                      w={28}
                    >
                      Detalhes
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {logs.map((log) => (
                    <Table.Row
                      key={log.id}
                      onClick={() => setLogSelecionado(log)}
                      cursor="pointer"
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      borderBottomWidth="1px"
                      borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.6)' }}
                      transition="background-color 0.15s"
                    >
                      <Table.Cell px={5} py={3.5}>
                        <HStack display="inline-flex" gap={2} fontSize="xs" fontWeight="medium" color="fg.secondary">
                          <Box color="slate.400" flexShrink={0} display="inline-flex">
                            <Icon icon="lucide:clock" width={14} height={14} />
                          </Box>
                          <Text as="span">{new Date(log.criado_em).toLocaleString('pt-BR')}</Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        <HStack display="inline-flex" gap={2}>
                          {renderBadgeEntidade(log.entidade)}
                          <Box
                            as="span"
                            fontSize="xs"
                            fontFamily="mono"
                            fontWeight="semibold"
                            color="fg.muted"
                            bg={{ base: 'slate.100', _dark: 'slate.800' }}
                            px={2}
                            py={0.5}
                            rounded="md"
                          >
                            #{log.entidade_id}
                          </Box>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>{renderBadgeAcao(log.acao)}</Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        <HStack gap={2.5}>
                          <Flex
                            w={7}
                            h={7}
                            rounded="lg"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            fontSize="0.6875rem"
                            fontWeight="bold"
                            flexShrink={0}
                          >
                            {obterIniciais(log.usuario?.nome)}
                          </Flex>
                          <Text as="span" fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {log.usuario?.nome || 'Sistema'}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
                        <Flex
                          display="inline-flex"
                          align="center"
                          justify="flex-end"
                          gap={1}
                          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            aria-label="Ver Detalhes"
                            title="Ver Detalhes"
                            onClick={() => setLogSelecionado(log)}
                            color={{ base: 'slate.500', _dark: 'slate.400' }}
                            _hover={{
                              color: { base: 'blue.600', _dark: 'blue.400' },
                              bg: { base: 'white', _dark: 'slate.700' },
                            }}
                            rounded="lg"
                          >
                            <Icon icon="lucide:eye" width={16} height={16} />
                          </IconButton>
                        </Flex>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* --- PAGINAÇÃO --- */}
          {!loading && !erro && (
            <Box
              px={5}
              py={3.5}
              bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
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

      <AuditoriaDetalhesModal
        isOpen={!!logSelecionado}
        onClose={() => setLogSelecionado(null)}
        log={logSelecionado}
      />
    </ProtectedRoute>
  );
}
