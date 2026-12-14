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
import { Pagination } from '@/components/Pagination';
import {
  CLASSIFICACOES_BALANCO,
  ItemBalancoFormModal,
} from '@/components/balanco-hidrico/ItemBalancoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort, sortClientRows } from '@/components/SortableColumnHeader';
import { balancoHidricoService } from '@/services/balancoHidricoService';
import type { ClassificacaoBalanco, ItemBalancoHidrico } from '@/types/internacao/balancoHidrico';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

export default function ItensBalancoPage() {
  const [itens, setItens] = useState<ItemBalancoHidrico[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroDescricao, setFiltroDescricao] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [filtroClassificacao, setFiltroClassificacao] = useState('');
  const [classificacaoAplicada, setClassificacaoAplicada] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('true');
  const [statusAplicado, setStatusAplicado] = useState('true');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [itemEditando, setItemEditando] = useState<ItemBalancoHidrico | null>(null);

  const temFiltrosAtivos = Boolean(
    filtroDescricao ||
      filtroClassificacao ||
      filtroStatus !== 'true' ||
      buscaAplicada ||
      classificacaoAplicada ||
      statusAplicado !== 'true',
  );

  const carregarItens = useCallback(
    async (
      pagina: number,
      busca = buscaAplicada,
      classificacao = classificacaoAplicada,
      status = statusAplicado,
    ) => {
      try {
        setLoading(true);
        setErro('');
        const ativo = status === 'todos' ? undefined : status === 'true';
        const lista = await balancoHidricoService.listarItens({ ativo });
        const termo = busca.trim().toLocaleLowerCase('pt-BR');
        const filtrados = sortClientRows(
          lista.filter(
            (item) =>
              (!classificacao || item.classificacao === classificacao) &&
              (!termo || item.descricao.toLocaleLowerCase('pt-BR').includes(termo)),
          ),
          ordering,
        );

        const paginas = Math.max(1, Math.ceil(filtrados.length / LIMITE));
        if (pagina > paginas) {
          setPaginaAtual(paginas);
          return;
        }
        const skip = (pagina - 1) * LIMITE;
        setItens(filtrados.slice(skip, skip + LIMITE));
        setTotalPaginas(Math.ceil(filtrados.length / LIMITE));
        setTotalRegistros(filtrados.length);
      } catch (error) {
        setErro(getApiErrorMessage(error, 'Não foi possível carregar os itens do balanço hídrico.'));
      } finally {
        setLoading(false);
      }
    },
    [buscaAplicada, classificacaoAplicada, statusAplicado, ordering],
  );

  useEffect(() => {
    carregarItens(paginaAtual);
  }, [paginaAtual, carregarItens]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    const termo = filtroDescricao.trim();
    setBuscaAplicada(termo);
    setClassificacaoAplicada(filtroClassificacao);
    setStatusAplicado(filtroStatus);
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarItens(1, termo, filtroClassificacao, filtroStatus);
    }
  };

  const limparFiltros = () => {
    setFiltroDescricao('');
    setBuscaAplicada('');
    setFiltroClassificacao('');
    setClassificacaoAplicada('');
    setFiltroStatus('true');
    setStatusAplicado('true');
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarItens(1, '', '', 'true');
    }
  };

  const resumoPagina = useMemo(() => {
    const ganhos = itens.filter((i) => i.classificacao === 'GANHO').length;
    const perdas = itens.filter((i) => i.classificacao === 'PERDA').length;
    const ambos = itens.filter((i) => i.classificacao === 'AMBOS').length;
    return { ganhos, perdas, ambos };
  }, [itens]);

  const kpis = [
    { label: '01 / TOTAL ITENS', valor: totalRegistros, nota: 'No filtro atual' },
    { label: '02 / GANHOS', valor: resumoPagina.ganhos, nota: 'Nesta página' },
    { label: '03 / PERDAS', valor: resumoPagina.perdas, nota: 'Nesta página' },
    { label: '04 / AMBOS', valor: resumoPagina.ambos, nota: 'Entrada e saída' },
  ];

  const classificacaoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas as classificações' },
          ...Object.entries(CLASSIFICACOES_BALANCO).map(([valor, rotulo]) => ({
            value: String(valor),
            label: String(rotulo),
          })),
        ],
      }),
    [],
  );

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'true', label: 'Status: Ativos' },
          { value: 'false', label: 'Status: Inativos' },
          { value: 'todos', label: 'Status: Todos' },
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

  const getClassificacaoColor = (classificacao: ClassificacaoBalanco) => {
    if (classificacao === 'GANHO') return { base: 'emerald.700', _dark: 'emerald.400' };
    if (classificacao === 'PERDA') return { base: 'amber.700', _dark: 'amber.400' };
    return swissAccent;
  };

  return (
    <ProtectedRoute permissions={['item_balanco:gerenciar']} matchAll>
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
              INTERNAÇÃO &amp; BALANÇO HÍDRICO • MEDDOCS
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
              Itens do Balanço Hídrico
            </Heading>
          </Box>

          <Can permission="item_balanco:gerenciar">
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
                setItemEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Item
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
              borderColor={swissBorder}
            >
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                color={swissFgMuted}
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
            <Box position="relative" flex="1" minW="200px" maxW="360px">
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
                value={filtroDescricao}
                onChange={(e) => setFiltroDescricao(e.target.value)}
                placeholder="Buscar por descrição..."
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
              {filtroDescricao && (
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
                  onClick={() => {
                    setFiltroDescricao('');
                    setBuscaAplicada('');
                    if (paginaAtual !== 1) {
                      setPaginaAtual(1);
                    } else {
                      carregarItens(1, '', classificacaoAplicada, statusAplicado);
                    }
                  }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Box w={{ base: 'full', sm: '190px' }}>
              <Select.Root
                collection={classificacaoCollection}
                value={[String(filtroClassificacao ?? '')]}
                onValueChange={(details) => {
                  const novaClassificacao = details.value[0] ?? '';
                  setFiltroClassificacao(novaClassificacao);
                  setClassificacaoAplicada(novaClassificacao);
                  if (paginaAtual !== 1) {
                    setPaginaAtual(1);
                  } else {
                    carregarItens(1, buscaAplicada, novaClassificacao, statusAplicado);
                  }
                }}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    aria-label="Filtrar por classificação"
                    h="36px"
                    fontSize="xs"
                    fontWeight="500"
                    rounded="sm"
                    bg={swissSurface}
                    borderColor={swissBorder}
                    color={swissFgPrimary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Todas as classificações" truncate />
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
                      {classificacaoCollection.items.map((item) => (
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

            <Box w={{ base: 'full', sm: '150px' }}>
              <Select.Root
                collection={statusCollection}
                value={String(filtroStatus ?? '') !== '' ? [String(filtroStatus)] : []}
                onValueChange={(details) => {
                  const novoStatus = details.value[0] ?? '';
                  setFiltroStatus(novoStatus);
                  setStatusAplicado(novoStatus);
                  if (paginaAtual !== 1) {
                    setPaginaAtual(1);
                  } else {
                    carregarItens(1, buscaAplicada, classificacaoAplicada, novoStatus);
                  }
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

            {temFiltrosAtivos && (
              <Button
                type="button"
                size="xs"
                h="36px"
                px={3}
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontWeight="500"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={limparFiltros}
              >
                Limpar
              </Button>
            )}
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {itens.length} exibidos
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
              onClick={() => carregarItens(paginaAtual)}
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
                onClick={() => carregarItens(paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : itens.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum item encontrado"
                description="Não foram encontrados itens do balanço hídrico com os critérios selecionados."
                icon={<Icon icon="lucide:droplets" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="DESCRIÇÃO" field="descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader
                    label="CLASSIFICAÇÃO"
                    field="classificacao"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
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
                {itens.map((item) => (
                  <Table.Row
                    key={item.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!item.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {item.descricao}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        textTransform="uppercase"
                        color={getClassificacaoColor(item.classificacao)}
                      >
                        {CLASSIFICACOES_BALANCO[item.classificacao] ?? item.classificacao}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={item.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="600"
                          color={item.ativo ? swissFgPrimary : swissFgMuted}
                        >
                          {item.ativo ? 'Ativo' : 'Inativo'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <Can permission="item_balanco:gerenciar">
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
                              setItemEditando(item);
                              setIsModalOpen(true);
                            }}
                          >
                            Editar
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
              onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
            />
          </Box>
        )}
      </Flex>

      {/* Modal */}
      <ItemBalancoFormModal
        itemParaEditar={itemEditando}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setItemEditando(null);
        }}
        onSuccess={() => carregarItens(paginaAtual)}
      />
    </ProtectedRoute>
  );
}
