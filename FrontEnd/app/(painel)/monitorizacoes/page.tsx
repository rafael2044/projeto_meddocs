'use client';

import { useMemo } from 'react';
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
  Table,
  Text,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { MonitorizacaoFormModal } from '@/components/monitorizacao/MonitorizacaoFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useMonitorizacoes } from './useMonitorizacoes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function MonitorizacoesPage() {
  const {
    monitorizacoes,
    loading,
    erro,
    monitorizacaoParaExcluir,
    setMonitorizacaoParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    monitorizacaoEditando,
    setMonitorizacaoEditando,
    monitorizacaoParaAlternarStatus,
    setMonitorizacaoParaAlternarStatus,
    isAlterandoStatus,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    filtroAtivo,
    setFiltroAtivo,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    alternarStatus,
    carregarMonitorizacoes,
  } = useMonitorizacoes();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarMonitorizacoes('', 1, filtroAtivo);
  };

  const resumoPagina = useMemo(() => {
    const ativas = monitorizacoes.filter((m) => m.ativo).length;
    const inativas = monitorizacoes.filter((m) => !m.ativo).length;
    return { ativas, inativas };
  }, [monitorizacoes]);

  const kpis = [
    { label: '01 / TOTAL MONITORIZAÇÕES', valor: totalRegistros, nota: 'Cadastro geral' },
    { label: '02 / ATIVAS', valor: resumoPagina.ativas, nota: 'Nesta página' },
    { label: '03 / INATIVAS', valor: resumoPagina.inativas, nota: 'Nesta página' },
  ];

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'true', label: 'Status: Ativos' },
          { value: 'false', label: 'Status: Inativos' },
          { value: 'all', label: 'Status: Todos' },
        ],
      }),
    [],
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
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="monitorizacao:pagina">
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
              MONITORAMENTO CLÍNICO • MEDDOCS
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
              Monitorizações
            </Heading>
          </Box>

          <Can permission="monitorizacao:criar">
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
                setMonitorizacaoEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Nova Monitorização
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: '0px', sm: idx < 2 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', sm: '0px' }}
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

        {/* Barra de Busca e Filtros Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <chakra.form
            onSubmit={handleBusca}
            display="flex"
            alignItems="center"
            gap={2}
            flex={1}
            flexWrap="wrap"
            minW={0}
          >
            <Box position="relative" flex={1} minW="200px" maxW="420px">
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                pointerEvents="none"
                display="inline-flex"
              >
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                type="text"
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                placeholder="Buscar por nome ou descrição da monitorização..."
                h="36px"
                pl={9}
                pr={8}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              {buscaInput && (
                <IconButton
                  type="button"
                  aria-label="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={limparBusca}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Box w={{ base: 'full', sm: '160px' }}>
              <Select.Root
                collection={statusCollection}
                value={String(filtroAtivo ?? '') !== '' ? [String(filtroAtivo)] : []}
                onValueChange={(details) => {
                  setFiltroAtivo(details.value[0] ?? '');
                  setPaginaAtual(1);
                }}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    aria-label="Filtrar por status"
                    h="36px"
                    fontSize="xs"
                    fontWeight="500"
                    rounded="sm"
                    bg={swissSurface}
                    borderColor={swissBorder}
                    color={swissFgPrimary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Status..." truncate />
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
                      minW="var(--reference-width)"
                      maxW="min(440px, calc(100vw - 24px))"
                      maxH="260px"
                      overflowY="auto"
                    >
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={1.5}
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
              Pesquisar
            </Button>
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {monitorizacoes.length} exibidos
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
              onClick={() => carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={4} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                onClick={() => carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : monitorizacoes.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma monitorização encontrada"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro termo.`
                    : 'Ainda não há monitorizações cadastradas para os filtros selecionados.'
                }
                icon="lucide:activity"
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="NOME DA MONITORIZAÇÃO"
                    field="nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="DESCRIÇÃO"
                    field="descricao"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Can permissions={['monitorizacao:atualizar', 'monitorizacao:excluir']} matchAll={false}>
                    <Table.ColumnHeader
                      px={4}
                      py={3}
                      fontSize="xs"
                      fontWeight="700"
                      color={swissFgMuted}
                      textAlign="right"
                    >
                      AÇÕES
                    </Table.ColumnHeader>
                  </Can>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {monitorizacoes.map((monitorizacao) => (
                  <Table.Row
                    key={monitorizacao.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!monitorizacao.ativo ? 0.6 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {monitorizacao.nome}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} maxW="md" truncate>
                      {monitorizacao.descricao || (
                        <Text as="span" fontStyle="italic" color={swissFgMuted}>
                          Não informado
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={monitorizacao.ativo ? '#10B981' : 'rose.500'}
                          flexShrink={0}
                        />
                        <Text
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="600"
                          color={monitorizacao.ativo ? swissFgPrimary : swissFgMuted}
                        >
                          {monitorizacao.ativo ? 'Ativo' : 'Inativo'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Can permissions={['monitorizacao:atualizar', 'monitorizacao:excluir']} matchAll={false}>
                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={3}>
                          <Can permission="monitorizacao:atualizar">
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
                              _hover={{ color: swissAccent }}
                              onClick={() => {
                                setMonitorizacaoEditando(monitorizacao);
                                setIsModalOpen(true);
                              }}
                            >
                              Editar
                            </chakra.button>
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissFgMuted}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{
                                color: monitorizacao.ativo
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                              }}
                              onClick={() => setMonitorizacaoParaAlternarStatus(monitorizacao)}
                            >
                              {monitorizacao.ativo ? 'Desativar' : 'Ativar'}
                            </chakra.button>
                          </Can>
                          <Can permission="monitorizacao:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                              onClick={() => setMonitorizacaoParaExcluir(monitorizacao)}
                            >
                              Excluir
                            </chakra.button>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Can>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Paginação Fixa no Rodapé */}
        {!loading && !erro && monitorizacoes.length > 0 && (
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
              onPageChange={setPaginaAtual}
              totalRegistros={totalRegistros}
            />
          </Box>
        )}
      </Flex>

      {/* Modais */}
      <MonitorizacaoFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setMonitorizacaoEditando(null);
        }}
        simpleMode
        paraEditar={monitorizacaoEditando}
        onSuccess={() => {
          carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
          setIsModalOpen(false);
          setMonitorizacaoEditando(null);
        }}
      />

      <ConfirmDeleteModal
        isOpen={!!monitorizacaoParaExcluir}
        onClose={() => setMonitorizacaoParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Monitorização?"
        itemName={monitorizacaoParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />

      <InfoModal
        isOpen={!!monitorizacaoParaAlternarStatus}
        onClose={() => setMonitorizacaoParaAlternarStatus(null)}
        onConfirm={alternarStatus}
        title={
          monitorizacaoParaAlternarStatus?.ativo ? 'Desativar Monitorização?' : 'Reativar Monitorização?'
        }
        icon={
          monitorizacaoParaAlternarStatus?.ativo ? (
            <Box color="red.500">
              <Icon icon="lucide:alert-circle" width={48} height={48} />
            </Box>
          ) : (
            <Box color="emerald.500">
              <Icon icon="lucide:refresh-cw" width={48} height={48} />
            </Box>
          )
        }
        confirmText={monitorizacaoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
        confirmButtonColor={monitorizacaoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
        cancelText="Voltar"
        isLoading={isAlterandoStatus}
      >
        <Text color="fg.secondary">
          Tem certeza que deseja {monitorizacaoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a monitorização{' '}
          <Text as="strong" color="fg.primary" textTransform="uppercase">
            {monitorizacaoParaAlternarStatus?.nome}
          </Text>
          ?
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
