'use client';

import { useMemo } from 'react';
import { Icon } from '@iconify/react';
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
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { TipoDosagemFormModal } from '@/components/tipo-dosagem/TipoDosagemFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useTiposDosagem } from './useTiposDosagem';

const statusCollection = createListCollection({
  items: [
    { value: 'true', label: 'Status: Ativos' },
    { value: 'false', label: 'Status: Inativos' },
    { value: 'all', label: 'Status: Todos' },
  ],
});

export default function TiposDosagemPage() {
  const {
    tiposDosagem,
    loading,
    erro,
    tipoDosagemParaExcluir,
    setTipoDosagemParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    tipoDosagemEditando,
    setTipoDosagemEditando,
    tipoDosagemParaAlternarStatus,
    setTipoDosagemParaAlternarStatus,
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
    carregarTiposDosagem,
  } = useTiposDosagem();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarTiposDosagem('', 1, filtroAtivo);
  };

  const metricas = useMemo(() => {
    const ativos = tiposDosagem.filter((t) => t.ativo).length;
    const inativos = tiposDosagem.length - ativos;
    return { ativos, inativos };
  }, [tiposDosagem]);

  const kpis = [
    { label: '01 / TOTAL', valor: totalRegistros, nota: 'Formas cadastradas' },
    { label: '02 / ATIVOS', valor: metricas.ativos, nota: 'Nesta página' },
    { label: '03 / INATIVOS', valor: metricas.inativos, nota: 'Nesta página' },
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

  return (
    <ProtectedRoute permission="tipo_dosagem:pagina">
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
              CATÁLOGO FARMACÊUTICO • MEDDOCS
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
              Tipos de Dosagem
            </Heading>
          </Box>

          <Can permission="tipo_dosagem:criar">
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
                setTipoDosagemEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Tipo de Dosagem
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
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="520px">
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
                placeholder="Filtrar por nome do tipo de dosagem..."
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

          <HStack gap={2.5} flexWrap="wrap">
            <Select.Root
              collection={statusCollection}
              value={String(filtroAtivo ?? '') !== '' ? [String(filtroAtivo)] : []}
              onValueChange={(details) => {
                setFiltroAtivo(details.value[0] ?? '');
                setPaginaAtual(1);
              }}
              size="sm"
              w="160px"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="34px"
                  fontSize="xs"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Selecione..." truncate />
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
                    maxH="260px"
                    overflowY="auto"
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

            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {tiposDosagem.length} exibidos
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
              onClick={() => carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo)}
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
              <TableSkeleton rows={8} cols={3} />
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
                onClick={() => carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : tiposDosagem.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum tipo de dosagem encontrado"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro termo.`
                    : 'Ainda não há tipos de dosagem cadastrados para os filtros selecionados.'
                }
                icon={<Icon icon="lucide:pipette" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="NOME DO TIPO DE DOSAGEM"
                    field="nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Can permissions={['tipo_dosagem:atualizar', 'tipo_dosagem:excluir']} matchAll={false}>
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
                {tiposDosagem.map((tipo) => (
                  <Table.Row
                    key={tipo.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!tipo.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={tipo.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {tipo.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontFamily="mono"
                        fontWeight="600"
                        color={tipo.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissFgMuted}
                      >
                        {tipo.ativo ? 'Ativo' : 'Inativo'}
                      </Text>
                    </Table.Cell>

                    <Can permissions={['tipo_dosagem:atualizar', 'tipo_dosagem:excluir']} matchAll={false}>
                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={3}>
                          <Can permission="tipo_dosagem:atualizar">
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
                                setTipoDosagemEditando(tipo);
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
                              onClick={() => setTipoDosagemParaAlternarStatus(tipo)}
                            >
                              {tipo.ativo ? 'Desativar' : 'Ativar'}
                            </chakra.button>
                          </Can>
                          <Can permission="tipo_dosagem:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                              onClick={() => setTipoDosagemParaExcluir(tipo)}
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
        {!loading && !erro && tiposDosagem.length > 0 && (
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
      <TipoDosagemFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setTipoDosagemEditando(null);
        }}
        paraEditar={tipoDosagemEditando}
        onSuccess={() => {
          carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo);
          setIsModalOpen(false);
          setTipoDosagemEditando(null);
        }}
        simpleMode
      />

      <ConfirmDeleteModal
        isOpen={!!tipoDosagemParaExcluir}
        title="Excluir Tipo de Dosagem?"
        itemName={tipoDosagemParaExcluir ? tipoDosagemParaExcluir.nome : ''}
        isLoading={isExcluindo}
        onClose={() => setTipoDosagemParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      <InfoModal
        isOpen={!!tipoDosagemParaAlternarStatus}
        onClose={() => setTipoDosagemParaAlternarStatus(null)}
        title={tipoDosagemParaAlternarStatus?.ativo ? 'Desativar Tipo de Dosagem?' : 'Reativar Tipo de Dosagem?'}
        icon={
          tipoDosagemParaAlternarStatus?.ativo ? (
            <Box color="red.500">
              <Icon icon="lucide:alert-circle" width={48} height={48} />
            </Box>
          ) : (
            <Box color="green.500">
              <Icon icon="lucide:refresh-cw" width={48} height={48} />
            </Box>
          )
        }
        confirmText={tipoDosagemParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
        cancelText="Voltar"
        confirmButtonColor={tipoDosagemParaAlternarStatus?.ativo ? 'red' : 'emerald'}
        onConfirm={alternarStatus}
        isLoading={isAlterandoStatus}
      >
        <Text color="fg.secondary">
          Tem certeza que deseja {tipoDosagemParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o tipo de dosagem{' '}
          <Text as="strong" color="fg.primary" textTransform="uppercase">
            {tipoDosagemParaAlternarStatus?.nome}
          </Text>
          ?
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
