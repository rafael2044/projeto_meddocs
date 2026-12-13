'use client';

import { Icon } from '@iconify/react';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { Can } from '@/components/Can';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useMovimentacoes } from './useMovimentacoes';
import { MovimentacaoEstoque } from '@/types/estoque/estoque';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { movimentacaoService } from '@/services/movimentacaoService';

const SetorFormModal = dynamic(() =>
  import('@/components/setor/SetorFormModal').then((m) => m.SetorFormModal)
);
const MovimentacaoFormModal = dynamic(() =>
  import('@/components/movimentacao_estoque/MovimentacaoFormModal').then(
    (m) => m.MovimentacaoFormModal
  )
);
const DevolucaoFormModal = dynamic(() =>
  import('@/components/movimentacao_estoque/DevolucaoFormModal').then((m) => m.DevolucaoFormModal)
);
const MovimentacaoViewModal = dynamic(() =>
  import('@/components/movimentacao_estoque/MovimentacaoViewModal').then(
    (m) => m.MovimentacaoViewModal
  )
);
const MovimentacaoEditModal = dynamic(() =>
  import('@/components/movimentacao_estoque/MovimentacaoEditModal').then(
    (m) => m.MovimentacaoEditModal
  )
);
const RelatorioEstoqueViewModal = dynamic(() =>
  import('@/components/relatorio/RelatorioEstoqueViewModal').then(
    (m) => m.RelatorioEstoqueViewModal
  )
);
const EspelhoMovimentacaoModal = dynamic(() =>
  import('@/components/movimentacao_estoque/EspelhoMovimentacaoModal').then(
    (m) => m.EspelhoMovimentacaoModal
  )
);
const ConfirmDeleteModal = dynamic(() =>
  import('@/components/ConfirmDeleteModal').then((m) => m.ConfirmDeleteModal)
);

export default function MovimentacoesPage() {
  const {
    movimentacoes,
    loading,
    erro,
    isSetorModalOpen,
    setIsSetorModalOpen,
    isMovimentacaoModalOpen,
    setIsMovimentacaoModalOpen,
    isDevolucaoModalOpen,
    setIsDevolucaoModalOpen,
    isRelatorioModalOpen,
    setIsRelatorioModalOpen,
    isEspelhoOpen,
    setIsEspelhoOpen,
    dadosReimpressao,
    estoques,
    produtos,
    filtroProdutoId,
    setFiltroProdutoId,
    filtroEstoqueId,
    setFiltroEstoqueId,
    filtroTipo,
    setFiltroTipo,
    filtroDataInicio,
    setFiltroDataInicio,
    filtroDataFim,
    setFiltroDataFim,
    filtroCodigoPedido,
    setFiltroCodigoPedido,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    handleFiltrar,
    limparFiltros,
    handleReimprimirEspelho,
    carregarListasFiltro,
    carregarMovimentacoes,
    carregarMovimentacaoPorId,
  } = useMovimentacoes();

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState<MovimentacaoEstoque | null>(null);
  const [movimentacaoParaEditar, setMovimentacaoParaEditar] = useState<MovimentacaoEstoque | null>(
    null
  );
  const [movimentacaoParaExcluir, setMovimentacaoParaExcluir] =
    useState<MovimentacaoEstoque | null>(null);
  const [loadingDelete, setLoadingDelete] = useState(false);

  const handleOpenView = async (mov: MovimentacaoEstoque) => {
    const movCompleta = await carregarMovimentacaoPorId(mov.id);
    if (movCompleta) {
      setPedidoSelecionado(movCompleta);
    }
  };

  const handleOpenEdit = async (mov: MovimentacaoEstoque) => {
    const movCompleta = await carregarMovimentacaoPorId(mov.id);
    if (movCompleta) {
      setMovimentacaoParaEditar(movCompleta);
    }
  };

  const renderBadgeTipo = (tipo: string) => {
    const tipoNorm = (tipo || '').toUpperCase();
    const config: Record<
      string,
      {
        label: string;
        bg: { base: string; _dark: string };
        color: { base: string; _dark: string };
        borderColor: { base: string; _dark: string };
        dot: string;
      }
    > = {
      ENTRADA: {
        label: 'ENTRADA',
        bg: { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' },
        color: { base: 'emerald.700', _dark: 'emerald.300' },
        borderColor: { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.7)' },
        dot: 'emerald.500',
      },
      SAIDA: {
        label: 'SAÍDA',
        bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.35)' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        borderColor: { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.7)' },
        dot: 'amber.500',
      },
      DEVOLUCAO: {
        label: 'DEVOLUÇÃO',
        bg: { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.35)' },
        color: { base: 'brand.700', _dark: 'brand.300' },
        borderColor: { base: 'brand.200', _dark: 'rgba(30, 64, 175, 0.7)' },
        dot: 'brand.500',
      },
      TRANSFERENCIA: {
        label: 'TRANSFERÊNCIA',
        bg: { base: 'purple.50', _dark: 'rgba(88, 28, 135, 0.35)' },
        color: { base: 'purple.700', _dark: 'purple.300' },
        borderColor: { base: 'purple.200', _dark: 'rgba(107, 33, 168, 0.7)' },
        dot: 'purple.500',
      },
      DESCARTE: {
        label: 'DESCARTE',
        bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.35)' },
        color: { base: 'red.700', _dark: 'red.300' },
        borderColor: { base: 'red.200', _dark: 'rgba(153, 27, 27, 0.7)' },
        dot: 'red.500',
      },
      PERDA: {
        label: 'PERDA',
        bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.35)' },
        color: { base: 'rose.700', _dark: 'rose.300' },
        borderColor: { base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.7)' },
        dot: 'rose.500',
      },
      AJUSTE: {
        label: 'AJUSTE',
        bg: { base: 'indigo.50', _dark: 'rgba(49, 46, 129, 0.35)' },
        color: { base: 'indigo.700', _dark: 'indigo.300' },
        borderColor: { base: 'indigo.200', _dark: 'rgba(55, 48, 163, 0.7)' },
        dot: 'indigo.500',
      },
    };
    const item = config[tipoNorm] || {
      label: tipo,
      bg: { base: 'slate.100', _dark: 'slate.800' },
      color: { base: 'slate.700', _dark: 'slate.300' },
      borderColor: { base: 'slate.200', _dark: 'slate.700' },
      dot: 'slate.400',
    };

    return (
      <Badge
        display="inline-flex"
        alignItems="center"
        gap="1.5"
        px="2.5"
        py="1"
        fontSize="xs"
        fontWeight="semibold"
        rounded="full"
        borderWidth="1px"
        bg={item.bg}
        color={item.color}
        borderColor={item.borderColor}
      >
        <Box as="span" w="1.5" h="1.5" rounded="full" bg={item.dot} />
        {item.label}
      </Badge>
    );
  };

  const parseNumber = (val: any) => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return val;
    return Number(String(val).replace(',', '.'));
  };

  const formatarMoeda = (valor: number | string) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
      parseNumber(valor)
    );
  };

  const handleExcluir = async () => {
    if (!movimentacaoParaExcluir) return;

    try {
      setLoadingDelete(true);
      await movimentacaoService.delete(movimentacaoParaExcluir.id);
      toast.success('Movimentação excluída e saldos estornados!');
      setMovimentacaoParaExcluir(null);
      carregarMovimentacoes(paginaAtual);
    } catch (error) {
      toast.error('Erro ao excluir movimentação.');
    } finally {
      setLoadingDelete(false);
    }
  };

  const temFiltrosAtivos = Boolean(
    filtroCodigoPedido ||
      filtroTipo ||
      filtroEstoqueId ||
      filtroProdutoId ||
      filtroDataInicio ||
      filtroDataFim
  );

  return (
    <ProtectedRoute permission="movimentacao_estoque:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH="0" gap="4" color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap="3"
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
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
              <Icon icon="mdi:hand-truck" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap="2.5" wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Movimentação de Estoque
                </Heading>
                {!loading && (
                  <Badge colorPalette="brand" variant="subtle" rounded="full" px="2.5" py="0.5" fontSize="xs" fontWeight="semibold">
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                Gerenciamento de lotes, requisições, transferências e devoluções
              </Text>
            </Box>
          </Flex>

          <Flex wrap="wrap" align="center" gap="2" justify="flex-end">
            <Can permission="setor:pagina">
              <Button
                type="button"
                size="sm"
                variant="outline"
                h="38px"
                px="3.5"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={() => setIsSetorModalOpen(true)}
              >
                <Icon icon="lucide:building-2" width={15} height={15} />
                Setores
              </Button>
            </Can>

            <Can permission="movimentacao_estoque:devolver">
              <Button
                type="button"
                size="sm"
                variant="subtle"
                colorPalette="amber"
                h="38px"
                px="3.5"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setIsDevolucaoModalOpen(true)}
              >
                <Icon icon="lucide:rotate-ccw" width={15} height={15} />
                Devolução
              </Button>
            </Can>
            <Can permission="movimentacao_estoque:criar">
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                h="38px"
                px="4"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => setIsMovimentacaoModalOpen(true)}
              >
                <Icon icon="lucide:arrow-right-left" width={15} height={15} />
                Novo Lote
              </Button>
            </Can>
          </Flex>
        </Flex>

        {/* FILTROS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          px="4"
          py="3"
          shadow="xs"
          flexShrink={0}
        >

          {/* Botão Mobile de Filtros */}
          <Box
            display={{ base: 'block', lg: 'none' }}
            mt="4"
            pt="3"
            borderTopWidth="1px"
            borderColor="border.subtle"
          >
            <Button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              justifyContent="space-between"
              px="3.5"
              py="2"
              h="auto"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              variant="outline"
            >
              <HStack gap="2">
                <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                  <Icon icon="lucide:sliders-horizontal" width={16} height={16} />
                </Box>
                <span>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</span>
                {temFiltrosAtivos && <Box as="span" w="2" h="2" rounded="full" bg="brand.600" />}
              </HStack>
              <Box
                as="span"
                display="inline-flex"
                transition="transform 0.2s"
                transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
              >
                <Icon icon="lucide:chevron-down" width={16} height={16} />
              </Box>
            </Button>
          </Box>

          {/* Formulário de Filtros */}
          <chakra.form
            onSubmit={(e) => {
              handleFiltrar(e);
              setShowMobileFilters(false);
            }}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            gridTemplateColumns={{
              base: '1fr',
              md: 'repeat(2, 1fr)',
              lg: 'repeat(4, 1fr)',
              xl: 'repeat(7, 1fr)',
            }}
            gap="3"
            alignItems="end"
            mt="4"
            pt="4"
            borderTopWidth="1px"
            borderColor="border.subtle"
          >
            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Cód. Pedido
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  value={filtroCodigoPedido}
                  onChange={(e) => setFiltroCodigoPedido(e.target.value)}
                  placeholder="REQ..."
                  pl="10"
                  pr="3.5"
                  h="10"
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px var(--chakra-colors-brand-500)',
                  }}
                />
              </Box>
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Operação
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:arrow-right-left" width={16} height={16} />
                </Box>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todas" }, { value: "ENTRADA", label: "Entrada" }, { value: "SAIDA", label: "Saída" }, { value: "DEVOLUCAO", label: "Devolução" }, { value: "TRANSFERENCIA", label: "Transferência" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((filtroTipo) ?? '')]} onValueChange={(details) => setFiltroTipo((details.value[0] ?? '') as any)} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                          <Select.ValueText placeholder="Todas" truncate />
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
              </Box>
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Almoxarifado
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:warehouse" width={16} height={16} />
                </Box>
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: '', label: "Todos os almoxarifados" }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                  return (
                    <Select.Root collection={_col2} value={[String((filtroEstoqueId) ?? '')]} onValueChange={(details) => setFiltroEstoqueId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                          <Select.ValueText placeholder="Todos os almoxarifados" truncate />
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
              </Box>
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Produto
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:package" width={16} height={16} />
                </Box>
                {(() => {
                  const _col3 = createListCollection({ items: [{ value: '', label: "Todos Produtos" }, ...produtos.map((p) => ({ value: String(p.id), label: String(p.nome) }))] });
                  return (
                    <Select.Root collection={_col3} value={[String((filtroProdutoId) ?? '')]} onValueChange={(details) => setFiltroProdutoId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="10" pr="8" h="10" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                          <Select.ValueText placeholder="Todos Produtos" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {_col3.items.map((item) => (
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
              </Box>
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Data Início
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:calendar" width={16} height={16} />
                </Box>
                <Input
                  type="date"
                  value={filtroDataInicio}
                  onChange={(e) => setFiltroDataInicio(e.target.value)}
                  pl="10"
                  pr="3.5"
                  h="10"
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px var(--chakra-colors-brand-500)',
                  }}
                />
              </Box>
            </Box>

            <Box>
              <chakra.label
                display="block"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                mb="1.5"
              >
                Data Fim
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:calendar" width={16} height={16} />
                </Box>
                <Input
                  type="date"
                  value={filtroDataFim}
                  onChange={(e) => setFiltroDataFim(e.target.value)}
                  pl="10"
                  pr="3.5"
                  h="10"
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px var(--chakra-colors-brand-500)',
                  }}
                />
              </Box>
            </Box>

            <HStack gap="2">
              <Button
                type="submit"
                flex="1"
                px="4"
                h="10"
                bg={{ base: 'gray.900', _dark: 'gray.100' }}
                color={{ base: 'white', _dark: 'gray.900' }}
                _hover={{ bg: { base: 'gray.800', _dark: 'white' } }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                gap="1.5"
              >
                <Icon icon="lucide:search" width={14} height={14} /> Filtrar
              </Button>
              <IconButton
                type="button"
                onClick={async () => {
                  limparFiltros();
                  setShowMobileFilters(false);
                }}
                aria-label="Limpar filtros"
                title="Limpar filtros"
                h="10"
                px="3"
                bg="bg.subtle"
                color="fg.secondary"
                _hover={{ bg: 'bg.muted' }}
                rounded="xl"
                variant="ghost"
              >
                <Icon icon="lucide:rotate-ccw" width={16} height={16} />
              </IconButton>
            </HStack>
          </chakra.form>
        </Box>

        {/* CARD PRINCIPAL DA TABELA */}
        <Flex
          flex="1"
          minH="0"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          direction="column"
          overflow="hidden"
        >
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <TableSkeleton rows={10} cols={7} />
            ) : erro ? (
              <Box p="8" textAlign="center" fontSize="xs" fontWeight="semibold" color="rose.500">
                {erro}
              </Box>
            ) : movimentacoes.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma movimentação encontrada"
                  description="Não há registros de lotes para os filtros aplicados."
                  icon={<Icon icon="lucide:arrow-right-left" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top="0"
                  zIndex={10}
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Cód. Movimentação
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="center"
                    >
                      Tipo
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Data/Hora
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Origem/Destino
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="center"
                    >
                      Itens
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                    >
                      Valor Total
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                      w="32"
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {movimentacoes.map((mov) => {
                    const totalMov = mov.itens.reduce((acc, i) => {
                      const val =
                        i.valor_total !== undefined
                          ? parseNumber(i.valor_total)
                          : parseNumber(i.quantidade) * parseNumber(i.valor_unitario);
                      return acc + val;
                    }, 0);

                    return (
                      <Table.Row
                        key={mov.id}
                        bg="transparent"
                        _hover={{ bg: 'bg.subtle' }}
                        transition="background-color 0.15s"
                      >
                        <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap="1.5"
                            px="2.5"
                            py="1"
                            rounded="lg"
                            bg="bg.subtle"
                            color="fg.secondary"
                            fontSize="xs"
                            fontWeight="semibold"
                            fontFamily="mono"
                          >
                            {mov.codigo_pedido}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" textAlign="center" borderColor="border.subtle">
                          <Flex direction="column" align="center" gap={1}>
                            {renderBadgeTipo(mov.tipo)}
                            {mov.tipo === 'ENTRADA' && mov.tipo_entrada && (
                              <Text fontSize="10px" fontWeight="semibold" color="fg.muted">
                                {mov.tipo_entrada === 'DOACAO'
                                  ? 'Doação'
                                  : mov.tipo_entrada === 'EMPRESTIMO'
                                    ? 'Empréstimo'
                                    : 'Compra'}
                              </Text>
                            )}
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {new Date(mov.data_movimentacao).toLocaleDateString('pt-BR')}
                          </Text>
                          <Text fontSize="xs" color="fg.muted">
                            {new Date(mov.data_movimentacao).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary" truncate maxW="240px">
                            {mov.tipo === 'ENTRADA' &&
                              (mov.fornecedor?.razao_social || 'Entrada (Ajuste/Avulsa)')}
                            {mov.tipo === 'SAIDA' &&
                              (mov.internacao?.paciente?.nome ||
                                mov.setor?.nome ||
                                'Saída (Ajuste/Avulsa)')}
                            {mov.tipo === 'DEVOLUCAO' &&
                              (mov.setor?.nome ? `De: ${mov.setor.nome}` : 'Devolução (Avulsa)')}
                            {mov.tipo === 'TRANSFERENCIA' && 'Transferência Interna'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" textAlign="center" borderColor="border.subtle">
                          <Badge
                            px="2.5"
                            py="1"
                            bg="bg.subtle"
                            color="fg.secondary"
                            fontSize="xs"
                            fontWeight="semibold"
                            rounded="lg"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            {mov.itens.length} Un.
                          </Badge>
                        </Table.Cell>
                        <Table.Cell
                          px="5"
                          py="3.5"
                          textAlign="right"
                          fontWeight="bold"
                          fontSize="sm"
                          color="fg.primary"
                          borderColor="border.subtle"
                        >
                          {formatarMoeda(totalMov)}
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                          <HStack justify="flex-end" gap="1">
                            <IconButton
                              type="button"
                              onClick={() => handleOpenView(mov)}
                              aria-label="Ver Detalhes"
                              title="Ver Detalhes"
                              variant="ghost"
                              size="sm"
                              color="fg.muted"
                              rounded="xl"
                              _hover={{
                                color: { base: 'brand.600', _dark: 'brand.400' },
                                bg: { base: 'brand.50', _dark: 'brand.900/20' },
                              }}
                            >
                              <Icon icon="lucide:eye" width={16} height={16} />
                            </IconButton>
                            <Can permission="movimentacao_estoque:atualizar">
                              <IconButton
                                type="button"
                                onClick={() => handleOpenEdit(mov)}
                                aria-label="Editar Movimentação"
                                title="Editar Movimentação"
                                variant="ghost"
                                size="sm"
                                color="fg.muted"
                                rounded="xl"
                                _hover={{
                                  color: { base: 'amber.600', _dark: 'amber.400' },
                                  bg: { base: 'amber.50', _dark: 'amber.900/20' },
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="movimentacao_estoque:excluir">
                              <IconButton
                                type="button"
                                onClick={() => setMovimentacaoParaExcluir(mov)}
                                aria-label="Excluir Movimentação"
                                title="Excluir Movimentação"
                                variant="ghost"
                                size="sm"
                                color="fg.muted"
                                rounded="xl"
                                _hover={{
                                  color: { base: 'rose.600', _dark: 'rose.400' },
                                  bg: { base: 'rose.50', _dark: 'rose.900/20' },
                                }}
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <IconButton
                              type="button"
                              onClick={() => handleReimprimirEspelho(mov)}
                              aria-label="Imprimir Espelho"
                              title="Imprimir Espelho"
                              variant="ghost"
                              size="sm"
                              color="fg.muted"
                              rounded="xl"
                              _hover={{
                                color: 'fg.primary',
                                bg: 'bg.subtle',
                              }}
                            >
                              <Icon icon="lucide:printer" width={16} height={16} />
                            </IconButton>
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
              px="5"
              py="3.5"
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
                onPageChange={setPaginaAtual}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      {/* MODAIS */}
      {isSetorModalOpen && (
        <SetorFormModal
          isOpen
          onClose={() => setIsSetorModalOpen(false)}
          onSuccess={() => carregarListasFiltro()}
        />
      )}

      {isMovimentacaoModalOpen && (
        <MovimentacaoFormModal
          isOpen={isMovimentacaoModalOpen}
          onClose={() => setIsMovimentacaoModalOpen(false)}
          onSuccess={() => carregarMovimentacoes(paginaAtual)}
        />
      )}

      {isDevolucaoModalOpen && (
        <DevolucaoFormModal
          isOpen={isDevolucaoModalOpen}
          onClose={() => setIsDevolucaoModalOpen(false)}
          onSuccess={() => carregarMovimentacoes(paginaAtual)}
        />
      )}

      {movimentacaoParaEditar && (
        <MovimentacaoEditModal
          isOpen={!!movimentacaoParaEditar}
          onClose={() => setMovimentacaoParaEditar(null)}
          onSuccess={() => carregarMovimentacoes(paginaAtual)}
          movimentacao={movimentacaoParaEditar}
        />
      )}

      {pedidoSelecionado && (
        <MovimentacaoViewModal
          isOpen
          onClose={() => setPedidoSelecionado(null)}
          movimentacao={pedidoSelecionado}
        />
      )}

      {movimentacaoParaExcluir && (
        <ConfirmDeleteModal
          isOpen
          onClose={() => setMovimentacaoParaExcluir(null)}
          onConfirm={handleExcluir}
          title="Excluir Movimentação"
          itemName={movimentacaoParaExcluir?.codigo_pedido || ''}
          isLoading={loadingDelete}
        />
      )}

      {isEspelhoOpen && (
        <EspelhoMovimentacaoModal
          isOpen={isEspelhoOpen}
          onClose={() => setIsEspelhoOpen(false)}
          dados={dadosReimpressao}
        />
      )}

      {isRelatorioModalOpen && (
        <RelatorioEstoqueViewModal
          isOpen
          onClose={() => setIsRelatorioModalOpen(false)}
          movimentacoes={movimentacoes}
          filtros={{ dataInicio: filtroDataInicio, dataFim: filtroDataFim, tipo: filtroTipo }}
        />
      )}
    </ProtectedRoute>
  );
}
