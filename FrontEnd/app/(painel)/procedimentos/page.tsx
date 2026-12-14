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
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ProtectedModal } from '@/components/ProtectedModal';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useProcedimentos } from './useProcedimentos';

const statusCollection = createListCollection({
  items: [
    { value: 'true', label: 'Status: Ativos' },
    { value: 'false', label: 'Status: Inativos' },
    { value: 'all', label: 'Status: Todos' },
  ],
});

export default function ProcedimentosPage() {
  const {
    procedimentos,
    loading,
    erro,
    erroModal,
    procedimentoParaExcluir,
    setProcedimentoParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    filtroAtivo,
    setFiltroAtivo,
    isModalOpen,
    setIsModalOpen,
    salvando,
    procedimentoParaAlternarStatus,
    setProcedimentoParaAlternarStatus,
    isAlterandoStatus,
    procedimentoEdit,
    setProcedimentoEdit,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    alternarStatusProcedimento,
    abrirModalNovo,
    abrirModalEditar,
    salvarProcedimento,
    carregarProcedimentos,
  } = useProcedimentos();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarProcedimentos('', 1, filtroAtivo);
  };

  const metricas = useMemo(() => {
    const ativos = procedimentos.filter((p) => p.ativo).length;
    const comCodigo = procedimentos.filter((p) => Boolean(p.codigo)).length;
    return { ativos, comCodigo };
  }, [procedimentos]);

  const kpis = [
    { label: '01 / TOTAL PROCEDIMENTOS', valor: totalRegistros, nota: 'Catálogo institucional' },
    { label: '02 / ATIVOS', valor: metricas.ativos, nota: 'Nesta página' },
    { label: '03 / COM CÓDIGO', valor: metricas.comCodigo, nota: 'TUSS / SUS vinculado' },
  ];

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
  const swissSuccess = { base: 'emerald.600', _dark: 'emerald.400' };

  return (
    <ProtectedRoute permission="procedimento:pagina">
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
              CATÁLOGO CLÍNICO • MEDDOCS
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
              Procedimentos
            </Heading>
          </Box>

          <Can permission="procedimento:criar">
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
              onClick={abrirModalNovo}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Procedimento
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

        {/* Barra de Busca Minimalista */}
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
          <HStack gap={2} flex={1} minW={{ base: 'full', md: 'auto' }} flexWrap="wrap">
            <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="460px" minW="220px">
              <Box position="relative" flex={1}>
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
                  placeholder="Buscar por código ou nome do procedimento..."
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

            <Box position="relative" w={{ base: 'full', sm: '180px' }}>
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                pointerEvents="none"
                color={swissFgMuted}
                zIndex={1}
                display="inline-flex"
              >
                <Icon icon="lucide:filter" width={13} height={13} />
              </Box>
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
                    h="36px"
                    pl={8}
                    pr={8}
                    fontSize="xs"
                    fontWeight="500"
                    bg={swissSurface}
                    borderColor={swissBorder}
                    rounded="sm"
                    color={swissFgPrimary}
                    cursor="pointer"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  >
                    <Select.ValueText placeholder="Selecione..." truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator color={swissFgMuted} />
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
                      className="custom-scrollbar"
                    >
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="xs"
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
          </HStack>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {procedimentos.length} exibidos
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
              onClick={() => carregarProcedimentos(buscaInput, paginaAtual, filtroAtivo)}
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
              <TableSkeleton rows={8} cols={5} />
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
                onClick={() => carregarProcedimentos(buscaInput, paginaAtual, filtroAtivo)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : procedimentos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum procedimento encontrado"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro código ou nome.`
                    : 'Ainda não há procedimentos cadastrados para os filtros selecionados.'
                }
                icon="material-symbols:medical-services-outline"
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="CÓDIGO" field="codigo" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PROCEDIMENTO" field="nome" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    DESCRIÇÃO
                  </Table.ColumnHeader>
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Can permissions={['procedimento:atualizar', 'procedimento:excluir']} matchAll={false}>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                      AÇÕES
                    </Table.ColumnHeader>
                  </Can>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {procedimentos.map((proc) => (
                  <Table.Row
                    key={proc.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={proc.ativo ? 1 : 0.65}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={proc.codigo ? swissAccent : swissFgMuted}>
                      {proc.codigo ? (
                        <Text as="span" fontWeight="600" textTransform="uppercase">
                          {proc.codigo}
                        </Text>
                      ) : (
                        '—'
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={proc.ativo ? '#10B981' : swissDanger}
                          flexShrink={0}
                        />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {proc.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} maxW="md" truncate>
                      {proc.descricao || (
                        <Text as="span" fontStyle="italic" color={swissFgMuted}>
                          Não informada
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color={proc.ativo ? swissSuccess : swissDanger}
                      >
                        {proc.ativo ? 'ATIVO' : 'INATIVO'}
                      </Text>
                    </Table.Cell>

                    <Can permissions={['procedimento:atualizar', 'procedimento:excluir']} matchAll={false}>
                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={2.5}>
                          <Can permission="procedimento:atualizar">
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
                              onClick={() => abrirModalEditar(proc)}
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
                              _hover={{ color: proc.ativo ? { base: 'amber.600', _dark: 'amber.400' } : swissSuccess }}
                              onClick={() => setProcedimentoParaAlternarStatus(proc)}
                            >
                              {proc.ativo ? 'Desativar' : 'Ativar'}
                            </chakra.button>
                          </Can>
                          <Can permission="procedimento:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                              onClick={() => setProcedimentoParaExcluir(proc)}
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

        {/* Paginação Fixa */}
        {!loading && !erro && procedimentos.length > 0 && (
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

      {/* Modal Criar/Editar Procedimento */}
      {isModalOpen && (
        <ProtectedModal
          onClose={() => setIsModalOpen(false)}
          permissions={['procedimento:criar', 'procedimento:atualizar']}
          matchAll={true}
        >
          <Flex
            position="fixed"
            inset={0}
            zIndex={50}
            align="center"
            justify="center"
            bg="rgba(2, 6, 23, 0.6)"
            backdropFilter="blur(4px)"
            p={4}
          >
            <Flex
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              rounded="md"
              shadow="2xl"
              w="full"
              maxW="md"
              overflow="hidden"
              direction="column"
              style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
            >
              {/* Header */}
              <Flex
                px={6}
                py={4}
                borderBottomWidth="1px"
                borderColor={swissBorder}
                justify="space-between"
                align="center"
                bg={swissSubtle}
              >
                <Box>
                  <Text
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.16em"
                    textTransform="uppercase"
                    color={swissAccent}
                    mb={0.5}
                  >
                    CATÁLOGO CLÍNICO
                  </Text>
                  <Heading
                    as="h2"
                    fontSize="lg"
                    fontWeight="700"
                    color={swissFgPrimary}
                    lineHeight="tight"
                    style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                  >
                    {procedimentoEdit.id ? 'Editar Procedimento' : 'Novo Procedimento'}
                  </Heading>
                </Box>
                <IconButton
                  type="button"
                  aria-label="Fechar"
                  title="Fechar"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                  color={swissFgMuted}
                  rounded="sm"
                  _hover={{ color: swissFgPrimary, bg: swissSurface }}
                >
                  <Icon icon="lucide:x" width={18} height={18} />
                </IconButton>
              </Flex>

              {/* Body */}
              <Box p={6}>
                {erroModal && (
                  <HStack
                    mb={5}
                    p={3}
                    bg={{ base: 'rose.50', _dark: 'rgba(69, 10, 10, 0.3)' }}
                    color={swissDanger}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                    rounded="sm"
                    fontSize="xs"
                    fontWeight="500"
                    gap={2.5}
                  >
                    <Box flexShrink={0} display="inline-flex">
                      <Icon icon="lucide:alert-circle" width={15} height={15} />
                    </Box>
                    <Text as="span">{erroModal}</Text>
                  </HStack>
                )}

                <chakra.form id="procedimento-form" onSubmit={salvarProcedimento}>
                  <Stack gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="600" color={swissFgSecondary} mb={1.5}>
                        Código TUSS / SUS{' '}
                        <Text as="span" color={swissFgMuted} fontWeight="400">
                          (Opcional)
                        </Text>
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3}
                          top="50%"
                          transform="translateY(-50%)"
                          pointerEvents="none"
                          color={swissFgMuted}
                          zIndex={1}
                          display="inline-flex"
                        >
                          <Icon icon="lucide:hash" width={14} height={14} />
                        </Box>
                        <Input
                          type="text"
                          value={procedimentoEdit.codigo || ''}
                          onChange={(e) => setProcedimentoEdit({ ...procedimentoEdit, codigo: e.target.value })}
                          placeholder="Ex: 10101012"
                          w="full"
                          h="38px"
                          pl={9}
                          pr={3}
                          fontSize="xs"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          color={swissFgPrimary}
                          textTransform="uppercase"
                          fontFamily="mono"
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                        />
                      </Box>
                    </Box>

                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="600" color={swissFgSecondary} mb={1.5}>
                        Nome do Procedimento <Text as="span" color={swissDanger}>*</Text>
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3}
                          top="50%"
                          transform="translateY(-50%)"
                          pointerEvents="none"
                          color={swissFgMuted}
                          zIndex={1}
                          display="inline-flex"
                        >
                          <Icon icon="lucide:activity" width={14} height={14} />
                        </Box>
                        <Input
                          type="text"
                          required
                          autoFocus
                          value={procedimentoEdit.nome || ''}
                          onChange={(e) => setProcedimentoEdit({ ...procedimentoEdit, nome: e.target.value })}
                          placeholder="Ex: Consulta em Consultório"
                          w="full"
                          h="38px"
                          pl={9}
                          pr={3}
                          fontSize="xs"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          color={swissFgPrimary}
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                        />
                      </Box>
                    </Box>

                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="600" color={swissFgSecondary} mb={1.5}>
                        Descrição / Observações{' '}
                        <Text as="span" color={swissFgMuted} fontWeight="400">
                          (Opcional)
                        </Text>
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3}
                          top={3}
                          pointerEvents="none"
                          color={swissFgMuted}
                          zIndex={1}
                          display="inline-flex"
                        >
                          <Icon icon="lucide:file-text" width={14} height={14} />
                        </Box>
                        <Textarea
                          rows={3}
                          value={procedimentoEdit.descricao || ''}
                          onChange={(e) => setProcedimentoEdit({ ...procedimentoEdit, descricao: e.target.value })}
                          placeholder="Detalhes adicionais sobre o procedimento..."
                          w="full"
                          pl={9}
                          pr={3}
                          py={2.5}
                          fontSize="xs"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          color={swissFgPrimary}
                          resize="none"
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                        />
                      </Box>
                    </Box>
                  </Stack>
                </chakra.form>
              </Box>

              {/* Footer */}
              <Flex
                px={6}
                py={3.5}
                bg={swissSubtle}
                borderTopWidth="1px"
                borderColor={swissBorder}
                justify="flex-end"
                align="center"
                gap={2}
              >
                <Button
                  type="button"
                  size="sm"
                  h="36px"
                  px={4}
                  rounded="sm"
                  bg="transparent"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgSecondary}
                  fontSize="xs"
                  fontWeight="600"
                  cursor="pointer"
                  _hover={{ color: swissFgPrimary, borderColor: swissBorderStrong }}
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  form="procedimento-form"
                  disabled={salvando || !procedimentoEdit.nome?.trim()}
                  size="sm"
                  h="36px"
                  px={4}
                  bg={swissInk}
                  color="white"
                  rounded="sm"
                  fontWeight="600"
                  fontSize="xs"
                  cursor="pointer"
                  _hover={{ bg: swissInkHover }}
                >
                  {salvando ? (
                    <Spinner size="xs" color="white" />
                  ) : (
                    <Icon icon="lucide:check" width={14} height={14} />
                  )}
                  <Text as="span">
                    {procedimentoEdit.id ? 'Salvar Alterações' : 'Cadastrar Procedimento'}
                  </Text>
                </Button>
              </Flex>
            </Flex>
          </Flex>
        </ProtectedModal>
      )}

      {/* Modal Excluir */}
      <ConfirmDeleteModal
        isOpen={!!procedimentoParaExcluir}
        title="Excluir Procedimento?"
        itemName={procedimentoParaExcluir ? procedimentoParaExcluir.nome : ''}
        isLoading={isExcluindo}
        onClose={() => setProcedimentoParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      {/* Modal Alternar Status */}
      <InfoModal
        isOpen={!!procedimentoParaAlternarStatus}
        onClose={() => setProcedimentoParaAlternarStatus(null)}
        title={procedimentoParaAlternarStatus?.ativo ? 'Desativar Procedimento?' : 'Reativar Procedimento?'}
        icon={
          procedimentoParaAlternarStatus?.ativo ? (
            <Box color="red.500" display="inline-flex">
              <Icon icon="lucide:alert-circle" width={48} height={48} />
            </Box>
          ) : (
            <Box color="emerald.500" display="inline-flex">
              <Icon icon="lucide:refresh-cw" width={48} height={48} />
            </Box>
          )
        }
        confirmText={procedimentoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
        cancelText="Voltar"
        confirmButtonColor={procedimentoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
        onConfirm={alternarStatusProcedimento}
        isLoading={isAlterandoStatus}
      >
        <Text color="fg.secondary">
          Tem certeza que deseja {procedimentoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o procedimento{' '}
          <Text as="strong" color="fg.primary" textTransform="uppercase">
            {procedimentoParaAlternarStatus?.nome}
          </Text>
          ?
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
