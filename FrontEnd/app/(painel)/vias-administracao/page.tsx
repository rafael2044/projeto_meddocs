'use client';

import { useMemo } from 'react';
import {
  Box,
  Button,
  chakra,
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
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ViaAdministracaoFormModal } from '@/components/via-administracao/ViaAdministracaoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useViasAdministracao } from './useViasAdministracao';

const statusCollection = createListCollection({
  items: [
    { value: 'true', label: 'Status: Ativos' },
    { value: 'false', label: 'Status: Inativos' },
    { value: 'all', label: 'Status: Todos' },
  ],
});

export default function ViasAdministracaoPage() {
  const {
    viasAdministracao,
    loading,
    erro,
    viaAdministracaoParaExcluir,
    setViaAdministracaoParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    viaAdministracaoEditando,
    setViaAdministracaoEditando,
    viaAdministracaoParaAlternarStatus,
    setViaAdministracaoParaAlternarStatus,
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
    carregarViasAdministracao,
  } = useViasAdministracao();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarViasAdministracao('', 1, filtroAtivo);
  };

  const metricas = useMemo(() => {
    const ativas = viasAdministracao.filter((v) => v.ativo).length;
    const inativas = viasAdministracao.length - ativas;
    return { ativas, inativas };
  }, [viasAdministracao]);

  const kpis = [
    { label: '01 / TOTAL', valor: totalRegistros, nota: 'Vias cadastradas' },
    { label: '02 / ATIVAS', valor: metricas.ativas, nota: 'Nesta página' },
    { label: '03 / INATIVAS', valor: metricas.inativas, nota: 'Nesta página' },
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
    <ProtectedRoute permission="via_administracao:pagina">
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
              Vias de Administração
            </Heading>
          </Box>

          <Can permission="via_administracao:criar">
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
                setViaAdministracaoEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Nova Via de Administração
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
                placeholder="Filtrar por nome da via de administração..."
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
              {viasAdministracao.length} exibidos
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
              onClick={() => carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo)}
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
                onClick={() => carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : viasAdministracao.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma via de administração encontrada"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro termo.`
                    : 'Ainda não há vias de administração cadastradas para os filtros selecionados.'
                }
                icon={<Icon icon="lucide:route" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="NOME DA VIA DE ADMINISTRAÇÃO"
                    field="nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Can permissions={['via_administracao:atualizar', 'via_administracao:excluir']} matchAll={false}>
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
                {viasAdministracao.map((via) => (
                  <Table.Row
                    key={via.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!via.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={via.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {via.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontFamily="mono"
                        fontWeight="600"
                        color={via.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissFgMuted}
                      >
                        {via.ativo ? 'Ativo' : 'Inativo'}
                      </Text>
                    </Table.Cell>

                    <Can permissions={['via_administracao:atualizar', 'via_administracao:excluir']} matchAll={false}>
                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={3}>
                          <Can permission="via_administracao:atualizar">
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
                                setViaAdministracaoEditando(via);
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
                              onClick={() => setViaAdministracaoParaAlternarStatus(via)}
                            >
                              {via.ativo ? 'Desativar' : 'Ativar'}
                            </chakra.button>
                          </Can>
                          <Can permission="via_administracao:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                              onClick={() => setViaAdministracaoParaExcluir(via)}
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
        {!loading && !erro && viasAdministracao.length > 0 && (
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
      <ViaAdministracaoFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setViaAdministracaoEditando(null);
        }}
        paraEditar={viaAdministracaoEditando}
        onSuccess={() => {
          carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
          setIsModalOpen(false);
          setViaAdministracaoEditando(null);
        }}
        simpleMode
      />

      <ConfirmDeleteModal
        isOpen={!!viaAdministracaoParaExcluir}
        title="Excluir Via de Administração?"
        itemName={viaAdministracaoParaExcluir ? viaAdministracaoParaExcluir.nome : ''}
        isLoading={isExcluindo}
        onClose={() => setViaAdministracaoParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      <InfoModal
        isOpen={!!viaAdministracaoParaAlternarStatus}
        onClose={() => setViaAdministracaoParaAlternarStatus(null)}
        title={
          viaAdministracaoParaAlternarStatus?.ativo
            ? 'Desativar Via de Administração?'
            : 'Reativar Via de Administração?'
        }
        icon={
          viaAdministracaoParaAlternarStatus?.ativo ? (
            <Box color="red.500">
              <Icon icon="lucide:alert-circle" width={48} height={48} />
            </Box>
          ) : (
            <Box color="green.500">
              <Icon icon="lucide:refresh-cw" width={48} height={48} />
            </Box>
          )
        }
        confirmText={viaAdministracaoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
        cancelText="Voltar"
        confirmButtonColor={viaAdministracaoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
        onConfirm={alternarStatus}
        isLoading={isAlterandoStatus}
      >
        <Text color="fg.secondary">
          Tem certeza que deseja {viaAdministracaoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a via de
          administração{' '}
          <Text as="strong" color="fg.primary" textTransform="uppercase">
            {viaAdministracaoParaAlternarStatus?.nome}
          </Text>
          ?
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
