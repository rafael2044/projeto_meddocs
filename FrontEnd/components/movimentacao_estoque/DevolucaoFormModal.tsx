'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { movimentacaoService } from '@/services/movimentacaoService';
import { setorService } from '@/services/setorService';
import { produtoService } from '@/services/produtoService';
import { MovimentacaoEstoque } from '@/types/estoque/estoque';
import { EspelhoMovimentacaoModal } from '@/components/movimentacao_estoque/EspelhoMovimentacaoModal';
import { InfoModal } from '@/components/InfoModal';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface DevolucaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ItemLocalDevolucao {
  id_temp: string;
  movimentacao_origem_id: number;
  produto_id: number;
  produto_nome: string;
  produto_unidade: string;
  quantidade: number | string;
  quantidade_original: number;
  quantidade_ja_devolvida: number;
  quantidade_maxima: number;
  valor_unitario: number;
  valor_total: number;
  setor_nome: string;
  setor_id?: number;
  numero_lote?: string;
  estoque_origem_nome?: string;
  dose_solicitada?: number;
  tipo_dosagem_nome?: string;
}

export function DevolucaoFormModal({ isOpen, onClose, onSuccess }: DevolucaoFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadingBusca, setLoadingBusca] = useState(false);
  const [erro, setErro] = useState('');

  const [isEspelhoOpen, setIsEspelhoOpen] = useState(false);
  const [dadosParaEspelho, setDadosParaEspelho] = useState<any | null>(null);

  const [filtroProdutoId, setFiltroProdutoId] = useState<string>('');
  const [filtroSetorId, setFiltroSetorId] = useState<string>('');
  const [filtroCodigoPedido, setFiltroCodigoPedido] = useState('');

  const [produtos, setProdutos] = useState<any[]>([]);
  const [setores, setSetores] = useState<any[]>([]);
  const [pedidosSaida, setPedidosSaida] = useState<MovimentacaoEstoque[]>([]);

  const [itensSelecionados, setItensSelecionados] = useState<ItemLocalDevolucao[]>([]);
  const [isCloseConfirmModalOpen, setIsCloseConfirmModalOpen] = useState(false);
  const [isSubmitConfirmModalOpen, setIsSubmitConfirmModalOpen] = useState(false);

  const [isFiltrosExpanded, setIsFiltrosExpanded] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<'busca' | 'resumo'>('busca');

  const parseNumber = (val: any): number => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const num = Number(String(val).replace(',', '.'));
    return isNaN(num) ? 0 : num;
  };

  const formatarMoeda = (valor: number | string | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(parseNumber(valor));
  };

  useEffect(() => {
    if (isOpen) {
      carregarListasApoio();
      setItensSelecionados([]);
      setPedidosSaida([]);
      limparFiltros();
      setIsFiltrosExpanded(true);
      setAbaAtiva('busca');
    }
  }, [isOpen]);

  async function carregarListasApoio() {
    try {
      const [resSetores, resProdutos] = await Promise.all([
        setorService.lists(0, 100, undefined, true),
        produtoService.lists(0, 500, undefined, undefined, undefined, true),
      ]);
      setSetores(resSetores.dados || []);
      setProdutos(resProdutos.dados || []);
    } catch (error) {
      console.error(error);
    }
  }

  const limparFiltros = () => {
    setFiltroProdutoId('');
    setFiltroSetorId('');
    setFiltroCodigoPedido('');
  };

  const buscarPedidos = async () => {
    setLoadingBusca(true);
    try {
      const res = await movimentacaoService.getForDevolucao(
        filtroSetorId ? Number(filtroSetorId) : undefined,
        filtroProdutoId ? Number(filtroProdutoId) : undefined,
        filtroCodigoPedido || undefined
      );
      setPedidosSaida(res || []);
      if (res?.length > 0 && window.innerWidth < 1024) {
        setIsFiltrosExpanded(false);
      }
    } catch (error) {
      toast.error('Erro ao buscar pedidos.');
    } finally {
      setLoadingBusca(false);
    }
  };

  const handleCloseAttempt = () => {
    if (itensSelecionados.length > 0) {
      setIsCloseConfirmModalOpen(true);
    } else {
      onClose();
    }
  };

  const handleToggleItem = (pedido: MovimentacaoEstoque, itemOriginal: any) => {
    const jaSelecionado = itensSelecionados.find(i => i.movimentacao_origem_id === itemOriginal.id);

    if (jaSelecionado) {
      setItensSelecionados(itensSelecionados.filter(i => i.movimentacao_origem_id !== itemOriginal.id));
    } else {
      const qtdOriginal = parseNumber(itemOriginal.quantidade);
      const qtdDevolvida = parseNumber(itemOriginal.quantidade_devolvida);
      const qtdDisp = qtdOriginal - qtdDevolvida;

      if (qtdDisp <= 0) return toast.error('Item já devolvido.');

      const fatorConversao = Number(itemOriginal.produto?.fator_conversao) || 1;
      const valUnitario = parseNumber(itemOriginal.valor_unitario) / fatorConversao;

      const nomeDosagem = itemOriginal.tipo_dosagem_nome || itemOriginal.tipo_dosagem?.nome;
      const unidadeExibicao = nomeDosagem || itemOriginal.produto_unidade || itemOriginal.produto?.unidade_dispensacao?.sigla || itemOriginal.produto?.unidade?.sigla || 'UN';

      setItensSelecionados([...itensSelecionados, {
        id_temp: Math.random().toString(36).substring(2, 9),
        movimentacao_origem_id: itemOriginal.id,
        produto_id: itemOriginal.produto_id,
        produto_nome: itemOriginal.produto.nome,
        produto_unidade: unidadeExibicao,
        quantidade: qtdDisp,
        quantidade_original: qtdOriginal,
        quantidade_ja_devolvida: qtdDevolvida,
        quantidade_maxima: qtdDisp,
        valor_unitario: valUnitario,
        valor_total: valUnitario * qtdDisp,
        setor_nome: pedido.setor?.nome || 'N/A',
        numero_lote: itemOriginal.lote?.numero_lote,
        estoque_origem_nome: itemOriginal.estoque_origem?.nome || 'Estoque Central',
        dose_solicitada: itemOriginal.dose_solicitada,
        tipo_dosagem_nome: nomeDosagem,
      }]);
      toast.success('Adicionado ao resumo');
    }
  };

  const handleSubmit = () => {
    if (itensSelecionados.length === 0) return setErro('Selecione pelo menos um item.');
    setIsSubmitConfirmModalOpen(true);
  };

  const executarDevolucao = async () => {
    setLoading(true);
    setErro('');

    try {
      const res = await movimentacaoService.devolucao({
        itens: itensSelecionados.map(i => ({
          movimentacao_origem_id: i.movimentacao_origem_id,
          quantidade: parseNumber(i.quantidade),
        })),
      });

      setDadosParaEspelho({
        tipo: 'DEVOLUCAO',
        dataMovimentacao: res.data_movimentacao,
        codigoPedido: res.codigo_pedido,
        nomeSetor: res.setor?.nome || itensSelecionados[0]?.setor_nome,
        nomeEstoqueDestino: res.itens[0]?.estoque_destino?.nome || itensSelecionados[0]?.estoque_origem_nome,
        atendimento_id: res.atendimento_id,
        atendimento: res.atendimento,
        internacao_id: res.internacao_id,
        internacao: res.internacao,
        prescricao_id: res.prescricao_id,
        prescricao: res.prescricao,
        itens: res.itens.map((i: any) => {
          const original = itensSelecionados.find(sel => sel.movimentacao_origem_id === i.movimentacao_origem_id);

          return {
            id_temp: i.id.toString(),
            produto_id: i.produto_id,
            produto_nome: i.produto?.nome || original?.produto_nome,
            produto_unidade: original?.produto_unidade || i.produto?.unidade_dispensacao?.sigla || i.produto?.unidade?.sigla || 'UN',
            quantidade: parseNumber(i.quantidade),
            valor_unitario: parseNumber(i.valor_unitario),
            valor_total: parseNumber(i.valor_total),
            numero_lote_display: i.lote?.numero_lote || original?.numero_lote || '',
            dose_solicitada: original?.dose_solicitada,
            tipo_dosagem_nome: original?.tipo_dosagem_nome,
          };
        }),
        totalItens: res.itens.length,
        totalQtd: res.itens.reduce((acc: number, i: any) => acc + parseNumber(i.quantidade), 0),
        valorTotalGeral: res.itens.reduce((acc: number, i: any) => {
          const val = i.valor_total !== undefined ? parseNumber(i.valor_total) : (parseNumber(i.quantidade) * parseNumber(i.valor_unitario));
          return acc + val;
        }, 0),
      });

      toast.success('Devolução registrada com sucesso!');
      setIsSubmitConfirmModalOpen(false);
      setIsEspelhoOpen(true);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao processar devolução.');
      setIsSubmitConfirmModalOpen(false);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={70}
        display={isEspelhoOpen ? 'none' : 'flex'}
        align="center"
        justify="center"
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p={{ base: 2, sm: 4 }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="6xl"
          overflow="hidden"
          maxH="95vh"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          {/* CABEÇALHO */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
            justify="space-between"
            align="center"
            flexShrink={0}
          >
            <HStack gap={3}>
              <Flex
                w={11}
                h={11}
                rounded="xl"
                bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.3)' }}
                align="center"
                justify="center"
                color={{ base: 'amber.600', _dark: 'amber.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:rotate-ccw" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Nova Devolução em Lote
                </Heading>
                <Text fontSize="xs" color="fg.muted">
                  Localize saídas anteriores e reintegre os itens ao estoque
                </Text>
              </Box>
            </HStack>
            <IconButton
              type="button"
              aria-label="Fechar"
              variant="ghost"
              size="sm"
              rounded="xl"
              color="fg.muted"
              _hover={{
                color: 'rose.500',
                bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
              }}
              onClick={handleCloseAttempt}
              flexShrink={0}
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          {/* Abas Mobile */}
          <Flex
            display={{ base: 'flex', lg: 'none' }}
            bg={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.8)' }}
            p={1.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            gap={1}
          >
            <chakra.button
              type="button"
              onClick={() => setAbaAtiva('busca')}
              flex="1"
              py={2}
              fontSize="xs"
              fontWeight="semibold"
              rounded="xl"
              display="flex"
              alignItems="center"
              justifyContent="center"
              gap={2}
              bg={abaAtiva === 'busca' ? 'bg.surface' : 'transparent'}
              color={abaAtiva === 'busca' ? 'brand.600' : 'fg.muted'}
              shadow={abaAtiva === 'busca' ? 'xs' : 'none'}
              transition="all 0.15s"
            >
              <Icon icon="lucide:search" width={14} height={14} /> 1. Buscar
            </chakra.button>
            <chakra.button
              type="button"
              onClick={() => setAbaAtiva('resumo')}
              flex="1"
              py={2}
              fontSize="xs"
              fontWeight="semibold"
              rounded="xl"
              display="flex"
              alignItems="center"
              justifyContent="center"
              gap={2}
              bg={abaAtiva === 'resumo' ? 'bg.surface' : 'transparent'}
              color={abaAtiva === 'resumo' ? 'brand.600' : 'fg.muted'}
              shadow={abaAtiva === 'resumo' ? 'xs' : 'none'}
              transition="all 0.15s"
            >
              <Icon icon="lucide:list-checks" width={14} height={14} /> 2. Resumo ({itensSelecionados.length})
            </chakra.button>
          </Flex>

          <Flex direction={{ base: 'column', lg: 'row' }} flex="1" overflow="hidden" minH={0}>
            {/* 1. Lado Esquerdo: Busca e Resultados */}
            <Flex
              w={{ base: 'full', lg: '58.3333%' }}
              direction="column"
              borderRightWidth={{ base: '0', lg: '1px' }}
              borderColor="border.subtle"
              overflow="hidden"
              minH={0}
              display={{ base: abaAtiva === 'busca' ? 'flex' : 'none', lg: 'flex' }}
            >
              <Flex p={{ base: 4, sm: 6 }} direction="column" flex="1" overflow="hidden" minH={0} gap={4}>
                <Flex justify="space-between" align="center" flexShrink={0}>
                  <HStack gap={2}>
                    <Flex
                      w={7}
                      h={7}
                      rounded="lg"
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
                    </Flex>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      1. Localizar Itens de Saída
                    </Heading>
                  </HStack>
                  <chakra.button
                    type="button"
                    onClick={() => setIsFiltrosExpanded(!isFiltrosExpanded)}
                    display="flex"
                    alignItems="center"
                    gap={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    cursor="pointer"
                  >
                    <Text as="span">{isFiltrosExpanded ? 'Recolher' : 'Expandir'} Filtros</Text>
                    <Box
                      transform={isFiltrosExpanded ? 'rotate(180deg)' : 'rotate(0deg)'}
                      transition="transform 0.2s"
                    >
                      <Icon icon="lucide:chevron-down" width={14} height={14} />
                    </Box>
                  </chakra.button>
                </Flex>

                {/* Filtros */}
                {isFiltrosExpanded && (
                  <Grid
                    templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
                    gap={3}
                    p={4}
                    rounded="2xl"
                    bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                    borderWidth="1px"
                    borderColor="border.subtle"
                    flexShrink={0}
                  >
                    <GridItem colSpan={{ base: 1, sm: 2 }}>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Cód. Pedido / Requisição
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
                        >
                          <Icon icon="lucide:hash" width={16} height={16} />
                        </Box>
                        <Input
                          type="text"
                          value={filtroCodigoPedido}
                          onChange={(e) => setFiltroCodigoPedido(e.target.value)}
                          placeholder="Ex: REQ-2024..."
                          pl={10}
                          pr={3.5}
                          py={2}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                        />
                      </Box>
                    </GridItem>
                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Setor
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
                        >
                          <Icon icon="lucide:building-2" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: '', label: "Todos os setores" }, ...setores.map((s) => ({ value: String(s.id), label: String(s.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={[String((filtroSetorId) ?? '')]} onValueChange={(details) => setFiltroSetorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={10} pr={8} py={2} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Todos os setores" truncate />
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
                    <HStack gap={2} align="flex-end">
                      <Button
                        type="button"
                        onClick={buscarPedidos}
                        disabled={loadingBusca}
                        flex="1"
                        bg={{ base: 'slate.900', _dark: 'slate.100' }}
                        _hover={{ bg: { base: 'slate.800', _dark: 'white' } }}
                        color={{ base: 'white', _dark: 'slate.900' }}
                        py={2.5}
                        px={4}
                        h="auto"
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        shadow="xs"
                      >
                        <HStack gap={1.5}>
                          {loadingBusca ? (
                            <Spinner size="xs" />
                          ) : (
                            <Icon icon="lucide:search" width={14} height={14} />
                          )}
                          <Text as="span">{loadingBusca ? 'Buscando...' : 'Buscar'}</Text>
                        </HStack>
                      </Button>
                      <IconButton
                        type="button"
                        aria-label="Limpar filtros"
                        title="Limpar filtros"
                        onClick={limparFiltros}
                        p={2.5}
                        h="auto"
                        minW="auto"
                        bg={{ base: 'rgba(226, 232, 240, 0.7)', _dark: 'slate.800' }}
                        color="fg.secondary"
                        rounded="xl"
                        _hover={{ bg: { base: 'slate.300', _dark: 'slate.700' } }}
                      >
                        <Icon icon="lucide:rotate-ccw" width={16} height={16} />
                      </IconButton>
                    </HStack>
                  </Grid>
                )}

                {/* Lista de Resultados */}
                <Box
                  flex="1"
                  overflowY="auto"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="2xl"
                  bg={{ base: 'white', _dark: 'rgba(15, 23, 42, 0.4)' }}
                  shadow="xs"
                >
                  {pedidosSaida.length === 0 ? (
                    <VStack p={12} textAlign="center" color="fg.muted" gap={2}>
                      <Flex
                        w={12}
                        h={12}
                        rounded="2xl"
                        bg="bg.subtle"
                        align="center"
                        justify="center"
                        color="fg.muted"
                        mb={1}
                      >
                        <Icon icon="lucide:package" width={24} height={24} />
                      </Flex>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.secondary">
                        Nenhum registro encontrado
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        Utilize os filtros acima e clique em Buscar.
                      </Text>
                      {!isFiltrosExpanded && (
                        <Button
                          type="button"
                          variant="plain"
                          size="xs"
                          mt={2}
                          color="brand.600"
                          fontWeight="semibold"
                          textDecoration="underline"
                          onClick={() => setIsFiltrosExpanded(true)}
                        >
                          Expandir filtros
                        </Button>
                      )}
                    </VStack>
                  ) : (
                    <Stack gap={0} divideY="1px" divideColor="border.subtle">
                      {pedidosSaida.map(pedido => (
                        <Box
                          key={pedido.id}
                          p={4}
                          _hover={{ bg: { base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(30, 41, 59, 0.2)' } }}
                          transition="background 0.15s"
                        >
                          <Flex justify="space-between" align="center" mb={3}>
                            <Box minW={0}>
                              <Text fontWeight="bold" color={{ base: 'brand.600', _dark: 'brand.400' }} fontSize="xs" fontFamily="mono">
                                Lote #{pedido.codigo_pedido}
                              </Text>
                              <Text fontSize="xs" color="fg.muted" fontWeight="medium" truncate>
                                {pedido.setor?.nome} • {new Date(pedido.data_movimentacao).toLocaleDateString('pt-BR')}
                              </Text>
                            </Box>
                          </Flex>

                          <Stack gap={2}>
                            {pedido.itens.map(item => {
                              const jaSel = itensSelecionados.some(i => i.movimentacao_origem_id === item.id);

                              const qtdOriginal = parseNumber(item.quantidade);
                              const qtdDevolvida = parseNumber(item.quantidade_devolvida);
                              const saldo = qtdOriginal - qtdDevolvida;

                              return (
                                <chakra.button
                                  type="button"
                                  key={item.id}
                                  onClick={() => handleToggleItem(pedido, item)}
                                  disabled={saldo <= 0}
                                  w="full"
                                  textAlign="left"
                                  p={3.5}
                                  rounded="xl"
                                  borderWidth="1px"
                                  borderColor={jaSel ? 'brand.600' : 'border.subtle'}
                                  bg={
                                    jaSel
                                      ? { base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(30, 58, 138, 0.3)' }
                                      : { base: 'white', _dark: 'rgba(30, 41, 59, 0.5)' }
                                  }
                                  boxShadow={jaSel ? '0 0 0 1px var(--chakra-colors-brand-600)' : undefined}
                                  _hover={saldo > 0 ? { borderColor: 'brand.400' } : undefined}
                                  opacity={saldo <= 0 ? 0.4 : 1}
                                  filter={saldo <= 0 ? 'grayscale(1)' : undefined}
                                  cursor={saldo <= 0 ? 'not-allowed' : 'pointer'}
                                  transition="all 0.15s"
                                  display="flex"
                                  justifyContent="space-between"
                                  alignItems="center"
                                >
                                  <Box minW={0} pr={2}>
                                    <Text fontWeight="semibold" fontSize="xs" color="fg.primary" truncate>
                                      {item.produto.nome}
                                    </Text>
                                    <Flex fontSize="11px" color="fg.muted" mt={1} align="center" gap={2} flexWrap="wrap">
                                      {item.lote && (
                                        <Badge
                                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                                          bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.5)' }}
                                          borderWidth="1px"
                                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                          px={2}
                                          py={0.5}
                                          rounded="md"
                                          fontWeight="semibold"
                                          fontSize="11px"
                                          textTransform="none"
                                        >
                                          Lote: {item.lote.numero_lote}
                                        </Badge>
                                      )}
                                      <Text as="span">Saiu de: {item.estoque_origem?.nome || 'N/A'}</Text>
                                    </Flex>
                                    <Text fontSize="11px" color="fg.muted" mt={1}>
                                      Disponível:{' '}
                                      <Text as="strong" color={saldo > 0 ? { base: 'brand.600', _dark: 'brand.400' } : undefined}>
                                        {saldo} {item.produto.unidade_dispensacao?.sigla || item.produto.unidade?.sigla}
                                      </Text>
                                    </Text>
                                  </Box>
                                  {jaSel && (
                                    <Flex bg="brand.600" rounded="full" p={1} flexShrink={0} color="white">
                                      <Icon icon="lucide:check" width={14} height={14} />
                                    </Flex>
                                  )}
                                </chakra.button>
                              );
                            })}
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Flex>
            </Flex>

            {/* 2. Lado Direito: Resumo e Confirmação */}
            <Flex
              w={{ base: 'full', lg: '41.6667%' }}
              direction="column"
              bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.4)' }}
              overflow="hidden"
              minH={0}
              display={{ base: abaAtiva === 'resumo' ? 'flex' : 'none', lg: 'flex' }}
            >
              <Flex p={{ base: 4, sm: 6 }} direction="column" flex="1" overflow="hidden" minH={0}>
                <Flex
                  align="center"
                  justify="space-between"
                  mb={4}
                  pb={3}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  flexShrink={0}
                >
                  <HStack gap={2}>
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                      <Icon icon="lucide:list-checks" width={20} height={20} />
                    </Box>
                    <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                      2. Itens Selecionados
                    </Heading>
                  </HStack>
                  <Badge
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    textTransform="none"
                  >
                    {itensSelecionados.length} {itensSelecionados.length === 1 ? 'item' : 'itens'}
                  </Badge>
                </Flex>

                {erro && (
                  <Flex
                    mb={4}
                    p={3.5}
                    bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' }}
                    color={{ base: 'rose.600', _dark: 'rose.400' }}
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.5)' }}
                    flexShrink={0}
                    align="center"
                    gap={2}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    <Text as="span">{erro}</Text>
                  </Flex>
                )}

                <Box flex="1" overflowY="auto" mb={4} pr={1}>
                  {itensSelecionados.length === 0 ? (
                    <VStack justify="center" align="center" h="full" color="fg.muted" textAlign="center" p={8} gap={2}>
                      <Flex
                        w={14}
                        h={14}
                        rounded="2xl"
                        bg="bg.subtle"
                        align="center"
                        justify="center"
                        mb={1}
                        color="fg.muted"
                      >
                        <Icon icon="lucide:list-checks" width={28} height={28} />
                      </Flex>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.secondary">
                        Nenhum item para devolver
                      </Text>
                      <Button
                        type="button"
                        variant="plain"
                        size="xs"
                        mt={1}
                        color="brand.600"
                        fontWeight="semibold"
                        textDecoration="underline"
                        display={{ base: 'inline-flex', lg: 'none' }}
                        onClick={() => setAbaAtiva('busca')}
                      >
                        Voltar para busca
                      </Button>
                    </VStack>
                  ) : (
                    <Stack gap={3}>
                      {itensSelecionados.map(item => (
                        <Box
                          key={item.movimentacao_origem_id}
                          bg="bg.surface"
                          p={4}
                          rounded="2xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          shadow="xs"
                          position="relative"
                        >
                          <IconButton
                            type="button"
                            aria-label="Remover item"
                            variant="ghost"
                            size="xs"
                            position="absolute"
                            top={3}
                            right={3}
                            color="fg.muted"
                            _hover={{
                              color: 'rose.500',
                              bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
                            }}
                            rounded="lg"
                            onClick={() => setItensSelecionados(itensSelecionados.filter(i => i.movimentacao_origem_id !== item.movimentacao_origem_id))}
                          >
                            <Icon icon="lucide:trash-2" width={16} height={16} />
                          </IconButton>

                          <Text fontWeight="bold" fontSize="xs" color="fg.primary" mb={1} pr={7} truncate>
                            {item.produto_nome}
                          </Text>
                          <Flex fontSize="11px" color="fg.muted" mb={3} flexWrap="wrap" gap={1.5} align="center">
                            {item.numero_lote && (
                              <Badge
                                fontWeight="semibold"
                                color={{ base: 'brand.700', _dark: 'brand.300' }}
                                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                borderWidth="1px"
                                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                px={2}
                                py={0.5}
                                rounded="md"
                                fontSize="11px"
                                textTransform="none"
                              >
                                Lote: {item.numero_lote}
                              </Badge>
                            )}
                            <Text as="span">
                              Retorna para: <Text as="strong">{item.estoque_origem_nome}</Text>
                            </Text>
                          </Flex>

                          <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'flex-end' }} gap={3}>
                            <Box flex="1">
                              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1}>
                                Quantidade a Devolver
                              </chakra.label>
                              <HStack gap={2}>
                                <Input
                                  type="number"
                                  value={item.quantidade}
                                  onChange={(e) => {
                                    const valStr = e.target.value;
                                    const valNum = parseNumber(valStr);
                                    const novaQtd = Math.min(Math.max(0, valNum), item.quantidade_maxima);

                                    setItensSelecionados(itensSelecionados.map(i =>
                                      i.movimentacao_origem_id === item.movimentacao_origem_id
                                        ? {
                                            ...i,
                                            quantidade: valStr === '' ? '' : novaQtd,
                                            valor_total: novaQtd * i.valor_unitario,
                                          }
                                        : i
                                    ));
                                  }}
                                  w="full"
                                  px={3}
                                  py={2}
                                  h="auto"
                                  borderColor="border.subtle"
                                  rounded="xl"
                                  fontSize="sm"
                                  bg={{ base: 'slate.50', _dark: 'slate.800' }}
                                  color="fg.primary"
                                  fontWeight="bold"
                                  _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                                  max={item.quantidade_maxima}
                                  min={0.1}
                                  step="any"
                                />
                                <Text fontSize="xs" fontWeight="semibold" color="fg.muted" flexShrink={0}>
                                  {item.produto_unidade}
                                </Text>
                              </HStack>
                            </Box>

                            <Box textAlign="right" flexShrink={0} pb={1}>
                              <Text fontSize="11px" color="fg.muted" fontWeight="semibold">
                                Subtotal
                              </Text>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                                {formatarMoeda(item.valor_total)}
                              </Text>
                            </Box>
                          </Flex>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </Box>

                {/* Resumo Final e Botão */}
                <Stack pt={4} borderTopWidth="1px" borderColor="border.subtle" mt="auto" flexShrink={0} gap={3}>
                  <Flex
                    bg="bg.surface"
                    p={4}
                    rounded="2xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    shadow="xs"
                    justify="space-between"
                    align="center"
                  >
                    <Box>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Total a Devolver
                      </Text>
                      <Text fontSize="xl" fontWeight="bold" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        {formatarMoeda(itensSelecionados.reduce((acc, i) => acc + parseNumber(i.valor_total), 0))}
                      </Text>
                    </Box>
                    <Badge
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      px={3}
                      py={1}
                      rounded="full"
                      textTransform="none"
                    >
                      {itensSelecionados.length} {itensSelecionados.length === 1 ? 'item' : 'itens'}
                    </Badge>
                  </Flex>

                  <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading || itensSelecionados.length === 0}
                    w="full"
                    py={3}
                    h="auto"
                    color="white"
                    fontWeight="semibold"
                    fontSize="xs"
                    rounded="xl"
                    shadow="sm"
                    bg={loading || itensSelecionados.length === 0 ? { base: 'slate.300', _dark: 'slate.700' } : 'brand.600'}
                    _hover={loading || itensSelecionados.length === 0 ? undefined : { bg: 'brand.700' }}
                    _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                  >
                    <HStack gap={2}>
                      {loading ? (
                        <Spinner size="xs" color="white" />
                      ) : (
                        <Icon icon="lucide:check" width={16} height={16} />
                      )}
                      <Text as="span">{loading ? 'Processando...' : 'Confirmar Devolução'}</Text>
                    </HStack>
                  </Button>
                </Stack>
              </Flex>
            </Flex>
          </Flex>
        </Flex>
      </Flex>

      {isEspelhoOpen && (
        <EspelhoMovimentacaoModal
          isOpen={isEspelhoOpen}
          onClose={() => {
            setIsEspelhoOpen(false);
            onSuccess();
            onClose();
          }}
          dados={dadosParaEspelho}
        />
      )}

      <InfoModal
        isOpen={isSubmitConfirmModalOpen}
        onClose={() => setIsSubmitConfirmModalOpen(false)}
        title="Confirmar Devolução"
        confirmText="Sim, Confirmar Devolução"
        cancelText="Voltar"
        confirmButtonColor="bg-blue-600 hover:bg-blue-700"
        onConfirm={executarDevolucao}
        isLoading={loading}
      >
        <Stack gap={3}>
          <Text color="fg.secondary">
            Deseja confirmar a devolução de <Text as="strong">{itensSelecionados.length} item(ns)</Text> ao estoque?
          </Text>
          <Text fontSize="xs" color={{ base: 'brand.600', _dark: 'brand.400' }} fontWeight="semibold">
            Esta ação irá reintegrar os produtos selecionados ao saldo físico dos respectivos estoques de destino.
          </Text>
        </Stack>
      </InfoModal>

      <InfoModal
        isOpen={isCloseConfirmModalOpen}
        onClose={() => setIsCloseConfirmModalOpen(false)}
        title="Cancelar Devolução?"
        confirmText="Sim, Sair e Descartar"
        cancelText="Continuar Editando"
        confirmButtonColor="bg-rose-600 hover:bg-rose-700"
        onConfirm={() => {
          setIsCloseConfirmModalOpen(false);
          onClose();
        }}
      >
        <Stack gap={3}>
          <Text color="fg.secondary">
            Você selecionou <Text as="strong">{itensSelecionados.length} item(ns)</Text> para devolução.
          </Text>
          <Text fontSize="sm" fontWeight="medium" color="fg.muted">
            Se você fechar agora, toda a seleção será perdida. Deseja realmente cancelar a operação?
          </Text>
        </Stack>
      </InfoModal>
    </>
  );
}
