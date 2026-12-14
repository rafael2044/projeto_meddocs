'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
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
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { PrincipioAtivoFormModal } from '@/components/principio-ativo/PrincipioAtivoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { principioAtivoService } from '@/services/principioAtivoService';
import type { PrincipioAtivo } from '@/types/estoque/medicamento';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

const statusCollection = createListCollection({
  items: [
    { value: '', label: 'Status: Todos' },
    { value: 'true', label: 'Status: Ativos' },
    { value: 'false', label: 'Status: Inativos' },
  ],
});

export default function PrincipiosAtivosPage() {
  const [principios, setPrincipios] = useState<PrincipioAtivo[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroBusca, setFiltroBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [statusAplicado, setStatusAplicado] = useState<string>('');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [principioEditando, setPrincipioEditando] = useState<PrincipioAtivo | null>(null);
  const [principioParaExcluir, setPrincipioParaExcluir] = useState<PrincipioAtivo | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const temFiltrosAtivos = Boolean(filtroBusca || filtroStatus || buscaAplicada || statusAplicado);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const carregarPrincipios = useCallback(
    async (pagina: number, busca = buscaAplicada, statusStr = statusAplicado, ordenacao = ordering) => {
      try {
        setLoading(true);
        setErro('');
        const skip = (pagina - 1) * LIMITE;
        const statusBool = statusStr === '' ? undefined : statusStr === 'true';
        const resposta = await principioAtivoService.listarPaginado(
          skip,
          LIMITE,
          busca || undefined,
          statusBool,
          ordenacao,
        );
        if (pagina > Math.max(1, resposta.total_paginas)) {
          setPaginaAtual(Math.max(1, resposta.total_paginas));
          return;
        }
        setPrincipios(resposta.dados);
        setTotalPaginas(resposta.total_paginas);
        setTotalRegistros(resposta.total);
      } catch (error) {
        setErro(getApiErrorMessage(error, 'Não foi possível carregar os princípios ativos.'));
      } finally {
        setLoading(false);
      }
    },
    [buscaAplicada, statusAplicado, ordering],
  );

  useEffect(() => {
    carregarPrincipios(paginaAtual);
  }, [paginaAtual, carregarPrincipios]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    const termo = filtroBusca.trim();
    setBuscaAplicada(termo);
    setStatusAplicado(filtroStatus);
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarPrincipios(1, termo, filtroStatus);
    }
  };

  const limparFiltros = () => {
    setFiltroBusca('');
    setFiltroStatus('');
    setBuscaAplicada('');
    setStatusAplicado('');
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarPrincipios(1, '', '');
    }
  };

  const confirmarExclusao = async () => {
    if (!principioParaExcluir || isExcluindo) return;
    setIsExcluindo(true);
    try {
      await principioAtivoService.excluir(principioParaExcluir.id);
      toast.success('Princípio ativo excluído.');
      setPrincipioParaExcluir(null);
      await carregarPrincipios(paginaAtual);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir o princípio ativo.'));
    } finally {
      setIsExcluindo(false);
    }
  };

  const metricas = useMemo(() => {
    const ativos = principios.filter((item) => Boolean(item.status ?? item.ativo)).length;
    const comClasse = principios.filter((item) => Boolean(item.classe_terapeutica)).length;
    return { ativos, comClasse };
  }, [principios]);

  const kpis = [
    { label: '01 / TOTAL', valor: totalRegistros, nota: 'Cadastro geral' },
    { label: '02 / ATIVOS', valor: metricas.ativos, nota: 'Nesta página' },
    { label: '03 / COM CLASSE', valor: metricas.comClasse, nota: 'Classe terapêutica' },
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
    <ProtectedRoute permissions={['medicamento:pagina', 'medicamento:ler']} matchAll>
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
              CATÁLOGO FARMACOLÓGICO • MEDDOCS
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
              Princípios Ativos
            </Heading>
          </Box>

          <Can permission="medicamento:criar">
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
                setPrincipioEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Princípio Ativo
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
          <chakra.form
            onSubmit={handleBusca}
            display="flex"
            alignItems="center"
            gap={2}
            flex={1}
            flexWrap="wrap"
            maxW="700px"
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
                value={filtroBusca}
                onChange={(e) => setFiltroBusca(e.target.value)}
                placeholder="Filtrar por nome, classe terapêutica ou descrição..."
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
              {filtroBusca && (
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
                  onClick={limparFiltros}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Select.Root
              collection={statusCollection}
              value={[String(filtroStatus ?? '')]}
              onValueChange={(details) => setFiltroStatus(details.value[0] ?? '')}
              size="sm"
              w={{ base: 'full', sm: '160px' }}
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="36px"
                  fontSize="xs"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Status: Todos" truncate />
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

            {temFiltrosAtivos && (
              <IconButton
                type="button"
                aria-label="Limpar filtros"
                title="Limpar filtros"
                size="xs"
                h="36px"
                w="36px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={limparFiltros}
              >
                <Icon icon="lucide:filter-x" width={14} height={14} />
              </IconButton>
            )}
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {principios.length} exibidos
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
              onClick={() => carregarPrincipios(paginaAtual)}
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
                onClick={() => carregarPrincipios(paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : principios.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum princípio ativo encontrado"
                description="Não foram encontrados princípios ativos com os critérios selecionados."
                icon={<Icon icon="lucide:atom" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader
                    label="CLASSE TERAPÊUTICA"
                    field="classe_terapeutica"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader label="DESCRIÇÃO" field="descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="status" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {principios.map((item) => {
                  const isAtivo = item.status ?? item.ativo;
                  return (
                    <Table.Row
                      key={item.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      opacity={!isAtivo ? 0.65 : 1}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box
                            w={2}
                            h={2}
                            rounded="full"
                            bg={isAtivo ? '#10B981' : swissFgMuted}
                            flexShrink={0}
                          />
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {item.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        {item.classe_terapeutica ? (
                          <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={swissAccent}>
                            {item.classe_terapeutica}
                          </Text>
                        ) : (
                          <Text fontSize="xs" color={swissFgMuted}>
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} maxW="md" whiteSpace="normal">
                        <Text fontSize="xs" color={swissFgSecondary} lineClamp={2} title={item.descricao || undefined}>
                          {item.descricao || '—'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="600"
                          color={isAtivo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissFgMuted}
                        >
                          {isAtivo ? 'Ativo' : 'Inativo'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={3}>
                          <Can permission="medicamento:atualizar">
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
                                setPrincipioEditando(item);
                                setIsModalOpen(true);
                              }}
                            >
                              Editar
                            </chakra.button>
                          </Can>
                          <Can permission="medicamento:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                              onClick={() => setPrincipioParaExcluir(item)}
                            >
                              Excluir
                            </chakra.button>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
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
              onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
            />
          </Box>
        )}
      </Flex>

      {/* Modais */}
      <PrincipioAtivoFormModal
        principioParaEditar={principioEditando}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPrincipioEditando(null);
        }}
        onSuccess={() => carregarPrincipios(paginaAtual)}
      />

      <ConfirmDeleteModal
        isOpen={!!principioParaExcluir}
        title="Excluir princípio ativo?"
        itemName={principioParaExcluir?.nome ?? ''}
        isLoading={isExcluindo}
        onClose={() => setPrincipioParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
    </ProtectedRoute>
  );
}
