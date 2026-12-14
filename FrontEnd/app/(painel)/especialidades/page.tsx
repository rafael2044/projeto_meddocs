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
import { EspecialidadeCadastroFormModal } from '@/components/especialidade/EspecialidadeCadastroFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useEspecialidades } from './useEspecialidades';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function EspecialidadesPage() {
  const {
    especialidades,
    loading,
    erro,
    especialidadeParaExcluir,
    setEspecialidadeParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    especialidadeEditando,
    setEspecialidadeEditando,
    especialidadeParaAlternarStatus,
    setEspecialidadeParaAlternarStatus,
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
    carregarEspecialidades,
  } = useEspecialidades();

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'true', label: 'Apenas Ativos' },
          { value: 'false', label: 'Apenas Inativos' },
          { value: 'all', label: 'Todos os Status' },
        ],
      }),
    [],
  );

  const metricas = useMemo(() => {
    const ativas = especialidades.filter((e) => e.ativo).length;
    const inativas = especialidades.filter((e) => !e.ativo).length;
    return { ativas, inativas };
  }, [especialidades]);

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarEspecialidades('', 1, filtroAtivo);
  };

  const kpis = [
    {
      id: 'all',
      label: '01 / TOTAL',
      valor: totalRegistros,
      nota: 'Filtro atual',
    },
    {
      id: 'true',
      label: '02 / ATIVAS',
      valor: metricas.ativas,
      nota: 'Nesta página',
    },
    {
      id: 'false',
      label: '03 / INATIVAS',
      valor: metricas.inativas,
      nota: 'Nesta página',
    },
  ];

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

  return (
    <ProtectedRoute permission="especialidade:pagina">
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
              Especialidades
            </Heading>
          </Box>

          <Can permission="especialidade:criar">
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
                setEspecialidadeEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Nova Especialidade
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => {
            const active = filtroAtivo === m.id;
            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => {
                  setFiltroAtivo(m.id);
                  setPaginaAtual(1);
                }}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: '0px', sm: idx < 2 ? '1px' : '0px' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', sm: '0px' }}
                borderColor={swissBorder}
                position="relative"
                cursor="pointer"
                transition="background-color 0.15s ease"
                _hover={{ bg: active ? swissActiveBg : swissHover }}
              >
                {active && (
                  <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />
                )}
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  color={active ? swissAccent : swissFgMuted}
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
                  {String(m.valor).padStart(2, '0')}
                </Text>
                <Text fontSize="11px" color={swissFgMuted}>
                  {m.nota}
                </Text>
              </chakra.button>
            );
          })}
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
          <Flex align="center" gap={2} flex={1} flexWrap="wrap">
            <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} minW="240px" maxW="460px">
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
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  placeholder="Filtrar especialidade por nome..."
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
                    h="36px"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    fontSize="xs"
                    color={swissFgSecondary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Status" truncate />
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
                          rounded="sm"
                          px={2.5}
                          py={1.5}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}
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
          </Flex>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {especialidades.length} exibidos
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
              onClick={() => carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo)}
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
                onClick={() => carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : especialidades.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma especialidade encontrada"
                description="Ajuste a busca ou selecione outro status na faixa superior."
                icon={<Icon icon="lucide:stethoscope" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="ESPECIALIDADE"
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
                  <SortableColumnHeader
                    label="STATUS"
                    field="ativo"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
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
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {especialidades.map((especialidade) => (
                  <Table.Row
                    key={especialidade.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!especialidade.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {especialidade.nome}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} maxW="md" truncate>
                      {especialidade.descricao || (
                        <Text as="span" fontStyle="italic" color={swissFgMuted}>
                          Sem descrição informada
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={especialidade.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={especialidade.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissFgMuted}
                        >
                          {especialidade.ativo ? 'ATIVO' : 'INATIVO'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <Can permission="especialidade:atualizar">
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
                              setEspecialidadeEditando(especialidade);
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
                            _hover={{ color: swissFgPrimary }}
                            onClick={() => setEspecialidadeParaAlternarStatus(especialidade)}
                          >
                            {especialidade.ativo ? 'Desativar' : 'Ativar'}
                          </chakra.button>
                        </Can>
                        <Can permission="especialidade:excluir">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissDanger}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            onClick={() => setEspecialidadeParaExcluir(especialidade)}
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

        {/* Paginação Fixa no Rodapé */}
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
              onPageChange={setPaginaAtual}
            />
          </Box>
        )}
      </Flex>

      {/* Modais */}
      <EspecialidadeCadastroFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paraEditar={especialidadeEditando}
        onSuccess={() => carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo)}
      />

      <ConfirmDeleteModal
        isOpen={!!especialidadeParaExcluir}
        onClose={() => setEspecialidadeParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Especialidade"
        itemName={especialidadeParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />

      <InfoModal
        isOpen={!!especialidadeParaAlternarStatus}
        onClose={() => setEspecialidadeParaAlternarStatus(null)}
        onConfirm={alternarStatus}
        title={
          especialidadeParaAlternarStatus?.ativo
            ? 'Desativar Especialidade'
            : 'Ativar Especialidade'
        }
        confirmText={especialidadeParaAlternarStatus?.ativo ? 'Desativar' : 'Ativar'}
        confirmButtonColor={especialidadeParaAlternarStatus?.ativo ? 'red' : 'blue'}
        cancelText="Cancelar"
        isLoading={isAlterandoStatus}
      >
        <Text>
          Tem certeza que deseja{' '}
          {especialidadeParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a especialidade &quot;
          {especialidadeParaAlternarStatus?.nome}&quot;?
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {especialidadeParaAlternarStatus?.ativo
            ? 'Ela não aparecerá em novos cadastros.'
            : 'Ela voltará a aparecer nos cadastros.'}
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
