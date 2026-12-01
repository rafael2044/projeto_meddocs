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
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { PrincipioAtivoFormModal } from '@/components/principio-ativo/PrincipioAtivoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { principioAtivoService } from '@/services/principioAtivoService';
import type { PrincipioAtivo } from '@/types/estoque/medicamento';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

export default function PrincipiosAtivosPage() {
  const [principios, setPrincipios] = useState<PrincipioAtivo[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroBusca, setFiltroBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [statusAplicado, setStatusAplicado] = useState<string>('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [principioEditando, setPrincipioEditando] = useState<PrincipioAtivo | null>(null);
  const [principioParaExcluir, setPrincipioParaExcluir] = useState<PrincipioAtivo | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const temFiltrosAtivos = Boolean(filtroBusca || filtroStatus || buscaAplicada || statusAplicado);

  const carregarPrincipios = useCallback(
    async (pagina: number, busca = buscaAplicada, statusStr = statusAplicado) => {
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
    [buscaAplicada, statusAplicado],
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

  return (
    <ProtectedRoute permissions={['medicamento:pagina', 'medicamento:ler']} matchAll>
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO LIMPO + AÇÕES PRINCIPAIS */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3} align="center">
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:atom" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center" flexWrap="wrap">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                  Princípios Ativos
                </Heading>
                {!loading && (
                  <Badge rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" textTransform="none">
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Gerencie os princípios ativos e suas classes terapêuticas
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              onClick={() => carregarPrincipios(paginaAtual)}
              disabled={loading}
            >
              {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
            </IconButton>

            <Can permission="medicamento:criar">
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                h="38px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => {
                  setPrincipioEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Novo Princípio Ativo
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* --- CARD DE FILTROS --- */}
        <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" px={4} py={3} shadow="xs" flexShrink={0}>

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
              <HStack gap={2} color={{ base: 'brand.600', _dark: 'brand.400' }}>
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
            {/* Busca */}
            <GridItem colSpan={{ sm: 2, lg: 7 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Nome ou Classe Terapêutica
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
                  placeholder="Buscar por nome, classe terapêutica ou descrição..."
                  value={filtroBusca}
                  onChange={(e) => setFiltroBusca(e.target.value)}
                  pl={10}
                  pr={3.5}
                  h={9}
                  fontSize="xs"
                  fontWeight="medium"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
                />
              </Box>
            </GridItem>

            {/* Status */}
            <GridItem colSpan={{ sm: 1, lg: 3 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Status
              </chakra.label>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: '', label: "Todos" }, { value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }] });
                return (
                  <Select.Root collection={_col1} value={[String((filtroStatus) ?? '')]} onValueChange={(details) => setFiltroStatus((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger h={9} fontSize="xs" rounded="xl" bg="bg.subtle" borderColor="border.subtle">
                        <Select.ValueText placeholder="Todos" truncate />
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

            {/* Botões Filtrar / Limpar */}
            <GridItem colSpan={{ sm: 1, lg: 2 }}>
              <HStack gap={2}>
                <Button
                  type="submit"
                  flex="1"
                  px={4}
                  h={9}
                  bg="brand.600"
                  _hover={{ bg: 'brand.700' }}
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
              <TableSkeleton rows={8} cols={5} />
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
                  onClick={() => carregarPrincipios(paginaAtual)}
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
            ) : principios.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum princípio ativo encontrado"
                  description="Não foram encontrados princípios ativos com os critérios selecionados."
                  icon={<Icon icon="lucide:atom" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Classe Terapêutica
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={28}>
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
                  {principios.map((item) => {
                    const isAtivo = item.status ?? item.ativo;
                    return (
                      <Table.Row key={item.id} _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}>
                        <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                          <HStack gap={3}>
                            <Flex
                              w={9}
                              h={9}
                              rounded="xl"
                              bg={{ base: 'brand.100', _dark: 'brand.950' }}
                              color={{ base: 'brand.600', _dark: 'brand.400' }}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon icon="lucide:atom" width={16} height={16} />
                            </Flex>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {item.nome}
                            </Text>
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px={5} py={3.5}>
                          {item.classe_terapeutica ? (
                            <Badge colorPalette="brand" variant="subtle" rounded="md" px={2} py={0.5} fontSize="xs">
                              {item.classe_terapeutica}
                            </Badge>
                          ) : (
                            <Text fontSize="xs" color="fg.muted">
                              —
                            </Text>
                          )}
                        </Table.Cell>

                        <Table.Cell px={5} py={3.5} maxW="md">
                          <Text fontSize="xs" color="fg.secondary" lineClamp={2} title={item.descricao || undefined}>
                            {item.descricao || '—'}
                          </Text>
                        </Table.Cell>

                        <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                          <Badge
                            colorPalette={isAtivo ? 'emerald' : 'slate'}
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="semibold"
                          >
                            {isAtivo ? 'Ativo' : 'Inativo'}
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
                            <Can permission="medicamento:atualizar">
                              <IconButton
                                type="button"
                                aria-label={`Editar ${item.nome}`}
                                title="Editar"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'brand.600', _dark: 'brand.400' },
                                  bg: 'bg.surface',
                                }}
                                onClick={() => {
                                  setPrincipioEditando(item);
                                  setIsModalOpen(true);
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="medicamento:excluir">
                              <IconButton
                                type="button"
                                aria-label={`Excluir ${item.nome}`}
                                title="Excluir"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'red.600', _dark: 'red.400' },
                                  bg: 'bg.surface',
                                }}
                                onClick={() => setPrincipioParaExcluir(item)}
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              </IconButton>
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

      {/* MODAIS */}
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
