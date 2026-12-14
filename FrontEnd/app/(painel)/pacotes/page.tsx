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
  Table,
  Text,
  Select,
  Portal,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { PacoteFormModal } from '@/components/pacote/PacoteFormModal';
import { usePacotes } from './usePacotes';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { ProtectedRoute } from '@/components/ProtectedRoute';

const statusCollection = createListCollection({
  items: [
    { value: '', label: 'Todos Status' },
    { value: 'true', label: 'Ativos' },
    { value: 'false', label: 'Inativos' },
  ],
});

export default function PacotesPage() {
  const {
    pacotes,
    especialidades,
    loading,
    erro,
    filtroEspecialidade,
    filtroAtivo,
    isModalOpen,
    setIsModalOpen,
    pacoteEditando,
    setPacoteEditando,
    pacoteParaExcluir,
    setPacoteParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    ordering,
    toggleSort,
    handleBusca,
    handleFiltroEspecialidade,
    handleFiltroAtivo,
    confirmarExclusao,
    carregarPacotes,
  } = usePacotes();

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(valor);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarPacotes('', 1);
  };

  const especialidadesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas Especialidades' },
          ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) })),
        ],
      }),
    [especialidades],
  );

  const metricas = useMemo(() => {
    const ativos = pacotes.filter((p) => p.ativo).length;
    const especialidadesUnicas = new Set(pacotes.map((p) => p.especialidade?.id).filter(Boolean)).size;
    return { ativos, especialidadesUnicas };
  }, [pacotes]);

  const kpis = [
    { label: '01 / TOTAL PACOTES', valor: totalRegistros, nota: 'Catálogo de pacotes' },
    { label: '02 / ATIVOS', valor: metricas.ativos, nota: 'Nesta página' },
    { label: '03 / ESPECIALIDADES', valor: metricas.especialidadesUnicas, nota: 'Vinculadas na página' },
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
    <ProtectedRoute permission="pacote:pagina">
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
              CONVÊNIOS E PLANOS • MEDDOCS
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
              Pacotes
            </Heading>
          </Box>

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
              setPacoteEditando(null);
              setIsModalOpen(true);
            }}
          >
            <Icon icon="lucide:plus" width={14} height={14} />
            Novo Pacote
          </Button>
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
            <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="420px" minW="220px">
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
                  placeholder="Buscar por nome do pacote..."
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

            <Box w={{ base: 'full', sm: '200px' }} position="relative">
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
                collection={especialidadesCollection}
                value={[String(filtroEspecialidade || '')]}
                onValueChange={(details) => handleFiltroEspecialidade(details.value[0] ?? '')}
                size="sm"
                w="full"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    w="full"
                    h="36px"
                    pl={8}
                    pr={8}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    rounded="sm"
                    bg={swissSurface}
                    fontSize="xs"
                    fontWeight="500"
                    color={swissFgPrimary}
                    cursor="pointer"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  >
                    <Select.ValueText placeholder="Todas Especialidades" truncate />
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
                      {especialidadesCollection.items.map((item) => (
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

            <Box w={{ base: 'full', sm: '150px' }} position="relative">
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
                value={[String(filtroAtivo === undefined ? '' : String(filtroAtivo))]}
                onValueChange={(details) => handleFiltroAtivo(details.value[0] ?? '')}
                size="sm"
                w="full"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    w="full"
                    h="36px"
                    pl={8}
                    pr={8}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    rounded="sm"
                    bg={swissSurface}
                    fontSize="xs"
                    fontWeight="500"
                    color={swissFgPrimary}
                    cursor="pointer"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  >
                    <Select.ValueText placeholder="Todos Status" truncate />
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
              {pacotes.length} exibidos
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
              onClick={() => carregarPacotes(buscaInput, paginaAtual)}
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
              <TableSkeleton rows={8} cols={6} />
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
                onClick={() => carregarPacotes(buscaInput, paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : pacotes.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum pacote encontrado"
                description="Tente ajustar seus filtros ou termos de busca."
                icon={<Icon icon="lucide:package" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="ESPECIALIDADE" field="especialidade__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SESSÕES" field="quant_sessoes" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VALOR DA SESSÃO" field="valor_sessao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} align="center" />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {pacotes.map((pacote) => (
                  <Table.Row
                    key={pacote.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!pacote.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={pacote.ativo ? '#10B981' : swissDanger}
                          flexShrink={0}
                        />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {pacote.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                      {pacote.especialidade.nome}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      color={swissFgSecondary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {pacote.quant_sessoes}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgPrimary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {formatarMoeda(pacote.valor_sessao)}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="center">
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color={pacote.ativo ? swissSuccess : swissDanger}
                      >
                        {pacote.ativo ? 'ATIVO' : 'INATIVO'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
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
                          onClick={() => {
                            setPacoteEditando(pacote);
                            setIsModalOpen(true);
                          }}
                        >
                          Editar
                        </chakra.button>
                        <chakra.button
                          type="button"
                          fontSize="xs"
                          fontWeight="500"
                          color={swissDanger}
                          bg="transparent"
                          border="none"
                          cursor="pointer"
                          _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                          onClick={() => setPacoteParaExcluir(pacote)}
                        >
                          Excluir
                        </chakra.button>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                ))}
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

      {/* Modais */}
      <ConfirmDeleteModal
        isOpen={!!pacoteParaExcluir}
        title="Excluir Pacote?"
        itemName={pacoteParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setPacoteParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      <PacoteFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPacoteEditando(null);
        }}
        onSuccess={() => carregarPacotes(buscaInput, paginaAtual)}
        pacoteParaEditar={pacoteEditando}
      />
    </ProtectedRoute>
  );
}
