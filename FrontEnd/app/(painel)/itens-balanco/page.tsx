'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Table,
  Text,
  Select,
  Portal,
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
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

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
        const filtrados = lista.filter(
          (item) =>
            (!classificacao || item.classificacao === classificacao) &&
            (!termo || item.descricao.toLocaleLowerCase('pt-BR').includes(termo)),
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
    [buscaAplicada, classificacaoAplicada, statusAplicado],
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

  const renderBadgeClassificacao = (classificacao: ClassificacaoBalanco) => {
    const paletas: Record<ClassificacaoBalanco, string> = {
      GANHO: 'emerald',
      PERDA: 'amber',
      AMBOS: 'blue',
    };

    return (
      <Badge
        colorPalette={paletas[classificacao] || 'blue'}
        variant="subtle"
        rounded="lg"
        px={2.5}
        py={1}
        fontSize="xs"
        fontWeight="semibold"
      >
        {CLASSIFICACOES_BALANCO[classificacao] ?? classificacao}
      </Badge>
    );
  };

  return (
    <ProtectedRoute permissions={['item_balanco:gerenciar']} matchAll>
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* --- CARD DE CABEÇALHO E FILTROS --- */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* Título & Contador */}
            <HStack gap={3.5} align="center">
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:droplets" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Itens do Balanço Hídrico
                  </Heading>
                  {!loading && (
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg="blue.500" />
                      {totalRegistros} {totalRegistros === 1 ? 'item' : 'itens'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Cadastre as opções usadas nos lançamentos de entrada e saída.
                </Text>
              </Box>
            </HStack>

            {/* Botões de Ação */}
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              wrap="wrap"
              align={{ base: 'stretch', sm: 'center' }}
              gap={2.5}
              w={{ base: 'full', lg: 'auto' }}
            >
              <Button
                type="button"
                onClick={() => carregarItens(paginaAtual)}
                disabled={loading}
                title="Atualizar lista"
                variant="outline"
                rounded="xl"
                px={3.5}
                h={10}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                bg="bg.subtle"
                borderColor="border.subtle"
                _hover={{ bg: 'bg.muted' }}
              >
                {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={14} height={14} />}
                <Text as="span" display={{ base: 'inline', sm: 'none', lg: 'inline' }}>
                  Atualizar
                </Text>
              </Button>

              <Can permission="item_balanco:gerenciar">
                <Button
                  type="button"
                  onClick={() => {
                    setItemEditando(null);
                    setIsModalOpen(true);
                  }}
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  px={4}
                  h={10}
                  fontWeight="semibold"
                  fontSize="sm"
                  w={{ base: 'full', sm: 'auto' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Novo Item
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* Toggle de Filtros Mobile */}
          <Box display={{ base: 'block', lg: 'none' }} mt={4} pt={3} borderTopWidth="1px" borderColor="border.subtle">
            <Button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              justifyContent="space-between"
              px={3.5}
              h={9}
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.primary"
              variant="outline"
            >
              <HStack gap={2} color={{ base: 'blue.600', _dark: 'blue.400' }}>
                <Icon icon="lucide:filter" width={16} height={16} />
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
              </HStack>
              <Box
                display="inline-flex"
                transition="transform 0.2s"
                transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
              >
                <Icon icon="lucide:chevron-down" width={16} height={16} />
              </Box>
            </Button>
          </Box>

          {/* Barra de Filtros */}
          <chakra.form
            onSubmit={(e) => {
              handleBusca(e);
              setShowMobileFilters(false);
            }}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            mt={{ base: 3, lg: 4 }}
            pt={{ lg: 4 }}
            borderTopWidth={{ lg: '1px' }}
            borderColor="border.subtle"
            gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
            gap={3}
            alignItems="end"
          >
            {/* Descrição */}
            <GridItem colSpan={{ lg: 5 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Descrição
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  pointerEvents="none"
                  zIndex={1}
                  display="flex"
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por descrição..."
                  value={filtroDescricao}
                  onChange={(e) => setFiltroDescricao(e.target.value)}
                  pl={10}
                  pr={3.5}
                  h={9}
                  fontSize="xs"
                  fontWeight="medium"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  _focus={{ bg: 'bg.surface', borderColor: 'blue.500' }}
                />
              </Box>
            </GridItem>

            {/* Classificação */}
            <GridItem colSpan={{ lg: 3 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Classificação
              </chakra.label>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: '', label: "Todas as classificações" }, ...Object.entries(CLASSIFICACOES_BALANCO).map(([valor, rotulo]) => ({ value: String(valor), label: String(rotulo) }))] });
                return (
                  <Select.Root collection={_col1} value={[String((filtroClassificacao) ?? '')]} onValueChange={(details) => {
                    const novaClassificacao = (details.value[0] ?? '');
                    setFiltroClassificacao(novaClassificacao);
                    setClassificacaoAplicada(novaClassificacao);
                    if (paginaAtual !== 1) {
                      setPaginaAtual(1);
                    } else {
                      carregarItens(1, buscaAplicada, novaClassificacao, statusAplicado);
                    }
                  }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger aria-label="Filtrar por classificação" h={9} fontSize="xs" fontWeight="medium" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
                        <Select.ValueText placeholder="Todas as classificações" truncate />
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

            {/* Status */}
            <GridItem colSpan={{ lg: 2 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Status
              </chakra.label>
              {(() => {
                const _col2 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "todos", label: "Todos" }] });
                return (
                  <Select.Root collection={_col2} value={String((filtroStatus) ?? '') !== '' ? [String(filtroStatus)] : []} onValueChange={(details) => {
                    const novoStatus = (details.value[0] ?? '');
                    setFiltroStatus(novoStatus);
                    setStatusAplicado(novoStatus);
                    if (paginaAtual !== 1) {
                      setPaginaAtual(1);
                    } else {
                      carregarItens(1, buscaAplicada, classificacaoAplicada, novoStatus);
                    }
                  }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger aria-label="Filtrar por status" h={9} fontSize="xs" fontWeight="medium" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
                        <Select.ValueText placeholder='Selecione...' truncate />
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

            {/* Botões Filtrar / Limpar */}
            <GridItem colSpan={{ sm: 2, lg: 2 }}>
              <HStack gap={2}>
                <Button
                  type="submit"
                  flex="1"
                  px={4}
                  h={9}
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
                  Filtrar
                </Button>
                {temFiltrosAtivos && (
                  <IconButton
                    type="button"
                    aria-label="Limpar Filtros"
                    title="Limpar Filtros"
                    onClick={() => {
                      limparFiltros();
                      setShowMobileFilters(false);
                    }}
                    variant="subtle"
                    h={9}
                    px={3}
                    rounded="xl"
                    color="fg.secondary"
                    bg="bg.subtle"
                    _hover={{ bg: 'bg.muted' }}
                  >
                    <Icon icon="lucide:filter-x" width={16} height={16} />
                  </IconButton>
                )}
              </HStack>
            </GridItem>
          </chakra.form>
        </Box>

        {/* --- CARD DA TABELA --- */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <TableSkeleton rows={8} cols={4} />
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'red.950' }}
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
                  onClick={() => carregarItens(paginaAtual)}
                  mt={3}
                  size="sm"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : itens.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum item encontrado"
                  description="Não foram encontrados itens do balanço hídrico com os critérios selecionados."
                  icon={<Icon icon="lucide:droplets" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Classificação
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Status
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
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {itens.map((item) => (
                    <Table.Row key={item.id} _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={3}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'blue.950' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:droplets" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {item.descricao}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {renderBadgeClassificacao(item.classificacao)}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette={item.ativo ? 'emerald' : 'gray'}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                        >
                          <Box w={1.5} h={1.5} rounded="full" bg={item.ativo ? 'emerald.500' : 'fg.muted'} />
                          {item.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack
                          display="inline-flex"
                          justify="flex-end"
                          gap={1}
                          bg="bg.subtle"
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Can permission="item_balanco:gerenciar">
                            <IconButton
                              type="button"
                              aria-label={`Editar ${item.descricao}`}
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              onClick={() => {
                                setItemEditando(item);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && (
            <Box
              px={5}
              py={3.5}
              bg="bg.subtle"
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

      {/* MODAL */}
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
