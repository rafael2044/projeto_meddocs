'use client';

import { useMemo } from 'react';
import {
  Box,
  Button,
  chakra,
  createListCollection,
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
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { UnidadeMedidaFormModal } from '@/components/unidade-medida/UnidadeMedidaFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useUnidadesMedida } from './useUnidadesMedida';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

const statusCollection = createListCollection({
  items: [
    { value: 'ATIVAS', label: 'Somente Ativas' },
    { value: 'INATIVAS', label: 'Somente Inativas' },
    { value: 'TODAS', label: 'Todas' },
  ],
});

export default function UnidadesMedidaPage() {
  const {
    unidades,
    loading,
    erro,
    unidadeParaExcluir,
    setUnidadeParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    unidadeEditando,
    setUnidadeEditando,
    buscaInput,
    setBuscaInput,
    filtroStatus,
    setFiltroStatus,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    alternarStatus,
    carregarUnidades,
  } = useUnidadesMedida();

  const limparBusca = () => {
    setBuscaInput('');
    carregarUnidades('', filtroStatus);
  };

  const metricas = useMemo(() => {
    const ativas = unidades.filter((u) => u.ativo).length;
    const inativas = unidades.filter((u) => !u.ativo).length;
    return { ativas, inativas };
  }, [unidades]);

  const kpis = [
    { label: '01 / TOTAL UNIDADES', valor: unidades.length, nota: 'No filtro atual' },
    { label: '02 / ATIVAS', valor: metricas.ativas, nota: 'Em uso no sistema' },
    { label: '03 / INATIVAS', valor: metricas.inativas, nota: 'Desativadas' },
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
    <ProtectedRoute permission="unidade_medida:pagina">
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
              CATÁLOGO DE PRODUTOS • MEDDOCS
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
              Unidades de Medida
            </Heading>
          </Box>

          <Can permission="unidade_medida:criar">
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
                setUnidadeEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Nova Unidade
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
            maxW="700px"
            flexWrap="wrap"
          >
            <Box position="relative" flex={1} minW="220px">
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
                placeholder="Filtrar por nome ou sigla..."
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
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
                  title="Limpar busca"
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

            <Select.Root
              collection={statusCollection}
              value={String(filtroStatus ?? '') !== '' ? [String(filtroStatus)] : []}
              onValueChange={(details) =>
                setFiltroStatus((details.value[0] ?? '') as 'ATIVAS' | 'INATIVAS' | 'TODAS')
              }
              size="sm"
              w="160px"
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
              {unidades.length} exibidos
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
              onClick={() => carregarUnidades(buscaInput, filtroStatus)}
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
                onClick={() => carregarUnidades(buscaInput, filtroStatus)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : unidades.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma unidade encontrada"
                description="Não há unidades de medida cadastradas para o filtro selecionado."
                icon={<Icon icon="lucide:ruler" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SIGLA" field="sigla" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="DESCRIÇÃO" field="descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {unidades.map((unidade) => (
                  <Table.Row
                    key={unidade.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!unidade.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={unidade.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {unidade.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="xs" fontFamily="mono" fontWeight="700" color={swissAccent}>
                        {unidade.sigla}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} maxW="md" truncate>
                      {unidade.descricao || (
                        <Text as="span" fontStyle="italic" color={swissFgMuted}>
                          —
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        color={unidade.ativo ? swissSuccess : swissFgMuted}
                      >
                        {unidade.ativo ? 'ATIVA' : 'INATIVA'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <Can permission="unidade_medida:atualizar">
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
                              setUnidadeEditando(unidade);
                              setIsModalOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                        </Can>
                        <Can permission="unidade_medida:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={unidade.ativo ? swissFgMuted : swissSuccess}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ color: unidade.ativo ? swissFgPrimary : swissSuccess }}
                            onClick={() => alternarStatus(unidade)}
                          >
                            {unidade.ativo ? 'Desativar' : 'Ativar'}
                          </chakra.button>
                        </Can>
                        <Can permission="unidade_medida:excluir">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissDanger}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ opacity: 0.8 }}
                            onClick={() => setUnidadeParaExcluir(unidade)}
                          >
                            Excluir
                          </chakra.button>
                        </Can>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>
      </Flex>

      <UnidadeMedidaFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paraEditar={unidadeEditando}
        onSuccess={() => carregarUnidades(buscaInput, filtroStatus)}
      />

      <ConfirmDeleteModal
        isOpen={!!unidadeParaExcluir}
        onClose={() => setUnidadeParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Unidade de Medida"
        itemName={unidadeParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />
    </ProtectedRoute>
  );
}
