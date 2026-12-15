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

      const valUnitario = parseNumber(itemOriginal.valor_unitario);

      const nomeDosagem = itemOriginal.tipo_dosagem_nome || itemOriginal.tipo_dosagem?.nome;
      const unidadeExibicao = nomeDosagem || itemOriginal.produto_unidade || itemOriginal.produto?.unidade?.sigla || 'UN';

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
            produto_unidade: original?.produto_unidade || i.produto?.unidade?.sigla || 'UN',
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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={70}
        display={isEspelhoOpen ? 'none' : 'flex'}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={{ base: 2, sm: 4 }}
      >
        <Flex
          direction="column"
          bg={swissSurface}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="6xl"
          overflow="hidden"
          maxH="95vh"
          borderWidth="1px"
          borderColor={swissBorder}
          borderTopWidth="2.5px"
          borderTopColor={swissAccent}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* CABEÇALHO EDITORIAL */}
          <Flex
            px={6}
            py={4.5}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="flex-start"
            gap={4}
            flexShrink={0}
          >
            <Box>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
                mb={1}
              >
                DEVOLUÇÃO DE ESTOQUE • MEDDOCS
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Nova Devolução em Lote
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Localize saídas anteriores e reintegre os itens ao estoque
              </Text>
            </Box>
            <IconButton
              type="button"
              aria-label="Fechar"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              rounded="sm"
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ bg: swissSubtle, color: swissFgPrimary }}
              onClick={handleCloseAttempt}
              flexShrink={0}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* Abas Editoriais Mobile */}
          <HStack
            display={{ base: 'flex', lg: 'none' }}
            gap={5}
            px={6}
            bg={swissSubtle}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            flexShrink={0}
          >
            <chakra.button
              type="button"
              onClick={() => setAbaAtiva('busca')}
              py={2.5}
              fontSize="11px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.08em"
              color={abaAtiva === 'busca' ? swissAccent : swissFgMuted}
              borderBottomWidth="2px"
              borderColor={abaAtiva === 'busca' ? swissAccent : 'transparent'}
              mb="-1px"
              bg="transparent"
              cursor="pointer"
              transition="color 0.15s ease"
              _hover={{ color: abaAtiva === 'busca' ? swissAccent : swissFgPrimary }}
            >
              01 / BUSCAR
            </chakra.button>
            <chakra.button
              type="button"
              onClick={() => setAbaAtiva('resumo')}
              py={2.5}
              fontSize="11px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.08em"
              color={abaAtiva === 'resumo' ? swissAccent : swissFgMuted}
              borderBottomWidth="2px"
              borderColor={abaAtiva === 'resumo' ? swissAccent : 'transparent'}
              mb="-1px"
              bg="transparent"
              cursor="pointer"
              transition="color 0.15s ease"
              _hover={{ color: abaAtiva === 'resumo' ? swissAccent : swissFgPrimary }}
            >
              02 / RESUMO ({itensSelecionados.length})
            </chakra.button>
          </HStack>

          <Flex direction={{ base: 'column', lg: 'row' }} flex="1" overflow="hidden" minH={0}>
            {/* 1. Lado Esquerdo: Busca e Resultados */}
            <Flex
              w={{ base: 'full', lg: '58.3333%' }}
              direction="column"
              borderRightWidth={{ base: '0', lg: '1px' }}
              borderColor={swissBorder}
              overflow="hidden"
              minH={0}
              display={{ base: abaAtiva === 'busca' ? 'flex' : 'none', lg: 'flex' }}
            >
              <Flex p={{ base: 4, sm: 6 }} direction="column" flex="1" overflow="hidden" minH={0} gap={4}>
                <Flex justify="space-between" align="center" flexShrink={0}>
                  <Text
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgPrimary}
                  >
                    01 / Localizar Itens de Saída
                  </Text>
                  <chakra.button
                    type="button"
                    onClick={() => setIsFiltrosExpanded(!isFiltrosExpanded)}
                    display="flex"
                    alignItems="center"
                    gap={1}
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.06em"
                    color={swissAccent}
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
                    rounded="sm"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    flexShrink={0}
                  >
                    <GridItem colSpan={{ base: 1, sm: 2 }}>
                      <chakra.label
                        display="block"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                        mb={1.5}
                      >
                        Cód. Pedido / Requisição
                      </chakra.label>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3}
                          top="50%"
                          transform="translateY(-50%)"
                          color={swissFgMuted}
                          pointerEvents="none"
                          zIndex={1}
                        >
                          <Icon icon="lucide:hash" width={15} height={15} />
                        </Box>
                        <Input
                          type="text"
                          value={filtroCodigoPedido}
                          onChange={(e) => setFiltroCodigoPedido(e.target.value)}
                          placeholder="Ex: REQ-2024..."
                          pl={9}
                          pr={3}
                          h="38px"
                          fontSize="sm"
                          fontFamily="mono"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          color={swissFgPrimary}
                          _placeholder={{ color: swissFgMuted }}
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                        />
                      </Box>
                    </GridItem>
                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                        mb={1.5}
                      >
                        Setor
                      </chakra.label>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3}
                          top="50%"
                          transform="translateY(-50%)"
                          color={swissFgMuted}
                          pointerEvents="none"
                          zIndex={1}
                        >
                          <Icon icon="lucide:building-2" width={15} height={15} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: '', label: "Todos os setores" }, ...setores.map((s) => ({ value: String(s.id), label: String(s.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={[String((filtroSetorId) ?? '')]} onValueChange={(details) => setFiltroSetorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={9} pr={8} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                  <Select.ValueText placeholder="Todos os setores" truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col1.items.map((item) => (
                                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                        <Select.ItemText>{item.label}</Select.ItemText>
                                        <Select.ItemIndicator color={swissAccent} />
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
                        bg={swissInk}
                        _hover={{ bg: swissInkHover }}
                        color="white"
                        h="38px"
                        px={4}
                        rounded="sm"
                        fontSize="xs"
                        fontWeight="600"
                        letterSpacing="0.02em"
                        cursor="pointer"
                      >
                        <HStack gap={1.5}>
                          {loadingBusca ? (
                            <Spinner size="xs" color="white" />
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
                        variant="outline"
                        h="38px"
                        w="38px"
                        minW="38px"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        rounded="sm"
                        cursor="pointer"
                        _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                      >
                        <Icon icon="lucide:rotate-ccw" width={15} height={15} />
                      </IconButton>
                    </HStack>
                  </Grid>
                )}

                {/* Lista de Resultados */}
                <Box
                  flex="1"
                  overflowY="auto"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  rounded="sm"
                  bg={swissSurface}
                >
                  {pedidosSaida.length === 0 ? (
                    <VStack p={12} textAlign="center" color={swissFgMuted} gap={2}>
                      <Flex
                        w={11}
                        h={11}
                        rounded="sm"
                        bg={swissSubtle}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        align="center"
                        justify="center"
                        color={swissFgMuted}
                        mb={1}
                      >
                        <Icon icon="lucide:package" width={20} height={20} />
                      </Flex>
                      <Text fontSize="sm" fontWeight="600" color={swissFgSecondary}>
                        Nenhum registro encontrado
                      </Text>
                      <Text fontSize="xs" color={swissFgMuted}>
                        Utilize os filtros acima e clique em Buscar.
                      </Text>
                      {!isFiltrosExpanded && (
                        <Button
                          type="button"
                          variant="plain"
                          size="xs"
                          mt={2}
                          color={swissAccent}
                          fontWeight="600"
                          textDecoration="underline"
                          onClick={() => setIsFiltrosExpanded(true)}
                        >
                          Expandir filtros
                        </Button>
                      )}
                    </VStack>
                  ) : (
                    <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                      {pedidosSaida.map(pedido => (
                        <Box
                          key={pedido.id}
                          p={4}
                          _hover={{ bg: swissSubtle }}
                          transition="background 0.15s"
                        >
                          <Flex justify="space-between" align="center" mb={3}>
                            <Box minW={0}>
                              <Text
                                fontWeight="700"
                                color={swissAccent}
                                fontSize="xs"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                              >
                                Lote #{pedido.codigo_pedido}
                              </Text>
                              <Text fontSize="xs" color={swissFgMuted} fontWeight="500" truncate>
                                {pedido.setor?.nome} •{' '}
                                <Text as="span" fontFamily="mono" fontVariantNumeric="tabular-nums">
                                  {new Date(pedido.data_movimentacao).toLocaleDateString('pt-BR')}
                                </Text>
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
                                  p={3}
                                  rounded="sm"
                                  borderWidth="1px"
                                  borderColor={jaSel ? swissAccent : swissBorder}
                                  borderLeftWidth={jaSel ? '3px' : '1px'}
                                  borderLeftColor={jaSel ? swissAccent : swissBorder}
                                  bg={
                                    jaSel
                                      ? { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' }
                                      : swissSurface
                                  }
                                  _hover={saldo > 0 ? { borderColor: swissBorderStrong } : undefined}
                                  opacity={saldo <= 0 ? 0.45 : 1}
                                  filter={saldo <= 0 ? 'grayscale(1)' : undefined}
                                  cursor={saldo <= 0 ? 'not-allowed' : 'pointer'}
                                  transition="all 0.15s"
                                  display="flex"
                                  justifyContent="space-between"
                                  alignItems="center"
                                >
                                  <Box minW={0} pr={2}>
                                    <Text fontWeight="600" fontSize="xs" color={swissFgPrimary} truncate>
                                      {item.produto.nome}
                                    </Text>
                                    <Flex fontSize="11px" color={swissFgMuted} mt={1} align="center" gap={2} flexWrap="wrap">
                                      {item.lote && (
                                        <Badge
                                          color={swissAccent}
                                          bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.35)' }}
                                          borderWidth="1px"
                                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                          px={1.5}
                                          py={0.5}
                                          rounded="xs"
                                          fontFamily="mono"
                                          fontWeight="700"
                                          fontSize="10px"
                                          fontVariantNumeric="tabular-nums"
                                          textTransform="none"
                                        >
                                          Lote: {item.lote.numero_lote}
                                        </Badge>
                                      )}
                                      <Text as="span">Saiu de: {item.estoque_origem?.nome || 'N/A'}</Text>
                                    </Flex>
                                    <Text fontSize="11px" color={swissFgMuted} mt={1}>
                                      Disponível:{' '}
                                      <Text
                                        as="strong"
                                        fontFamily="mono"
                                        fontVariantNumeric="tabular-nums"
                                        color={saldo > 0 ? swissAccent : undefined}
                                      >
                                        {saldo} {item.produto.unidade?.sigla}
                                      </Text>
                                    </Text>
                                  </Box>
                                  {jaSel && (
                                    <Flex bg={swissInk} rounded="xs" p={1} flexShrink={0} color="white">
                                      <Icon icon="lucide:check" width={13} height={13} />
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
              bg={swissSubtle}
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
                  borderColor={swissBorder}
                  flexShrink={0}
                >
                  <Text
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgPrimary}
                  >
                    02 / Itens Selecionados
                  </Text>
                  <Badge
                    px={2}
                    py={0.5}
                    rounded="xs"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    fontVariantNumeric="tabular-nums"
                    bg={swissSurface}
                    color={swissAccent}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    textTransform="uppercase"
                  >
                    {itensSelecionados.length} {itensSelecionados.length === 1 ? 'item' : 'itens'}
                  </Badge>
                </Flex>

                {erro && (
                  <HStack
                    mb={4}
                    px={3.5}
                    py={2.5}
                    bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                    rounded="sm"
                    fontSize="xs"
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                    flexShrink={0}
                    gap={2.5}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:alert-circle" width={15} height={15} />
                    </Box>
                    <Text fontWeight="500">{erro}</Text>
                  </HStack>
                )}

                <Box flex="1" overflowY="auto" mb={4} pr={1}>
                  {itensSelecionados.length === 0 ? (
                    <VStack justify="center" align="center" h="full" color={swissFgMuted} textAlign="center" p={8} gap={2}>
                      <Flex
                        w={11}
                        h={11}
                        rounded="sm"
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        align="center"
                        justify="center"
                        mb={1}
                        color={swissFgMuted}
                      >
                        <Icon icon="lucide:list-checks" width={20} height={20} />
                      </Flex>
                      <Text fontSize="sm" fontWeight="600" color={swissFgSecondary}>
                        Nenhum item para devolver
                      </Text>
                      <Button
                        type="button"
                        variant="plain"
                        size="xs"
                        mt={1}
                        color={swissAccent}
                        fontWeight="600"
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
                          bg={swissSurface}
                          p={4}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          position="relative"
                        >
                          <IconButton
                            type="button"
                            aria-label="Remover item"
                            variant="ghost"
                            size="xs"
                            h="26px"
                            w="26px"
                            position="absolute"
                            top={3}
                            right={3}
                            color={swissFgMuted}
                            cursor="pointer"
                            _hover={{
                              color: { base: 'rose.600', _dark: 'rose.400' },
                              bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' },
                            }}
                            rounded="sm"
                            onClick={() => setItensSelecionados(itensSelecionados.filter(i => i.movimentacao_origem_id !== item.movimentacao_origem_id))}
                          >
                            <Icon icon="lucide:trash-2" width={14} height={14} />
                          </IconButton>

                          <Text fontWeight="600" fontSize="xs" color={swissFgPrimary} mb={1} pr={7} truncate>
                            {item.produto_nome}
                          </Text>
                          <Flex fontSize="11px" color={swissFgMuted} mb={3} flexWrap="wrap" gap={1.5} align="center">
                            {item.numero_lote && (
                              <Badge
                                fontWeight="700"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                color={swissAccent}
                                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                borderWidth="1px"
                                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                px={1.5}
                                py={0.5}
                                rounded="xs"
                                fontSize="10px"
                                textTransform="none"
                              >
                                Lote: {item.numero_lote}
                              </Badge>
                            )}
                            <Text as="span">
                              Retorna para: <Text as="strong" color={swissFgSecondary}>{item.estoque_origem_nome}</Text>
                            </Text>
                          </Flex>

                          <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'flex-end' }} gap={3}>
                            <Box flex="1">
                              <chakra.label
                                display="block"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.1em"
                                textTransform="uppercase"
                                color={swissFgMuted}
                                mb={1}
                              >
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
                                  h="36px"
                                  borderColor={swissBorder}
                                  rounded="sm"
                                  fontSize="sm"
                                  fontFamily="mono"
                                  fontVariantNumeric="tabular-nums"
                                  bg={swissSubtle}
                                  color={swissFgPrimary}
                                  fontWeight="700"
                                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                                  max={item.quantidade_maxima}
                                  min={0.1}
                                  step="any"
                                />
                                <Text fontSize="11px" fontFamily="mono" fontWeight="700" color={swissFgMuted} flexShrink={0}>
                                  {item.produto_unidade}
                                </Text>
                              </HStack>
                            </Box>

                            <Box textAlign="right" flexShrink={0} pb={1}>
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.1em"
                                textTransform="uppercase"
                                color={swissFgMuted}
                              >
                                Subtotal
                              </Text>
                              <Text
                                fontSize="sm"
                                fontWeight="700"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                color={swissFgPrimary}
                              >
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
                <Stack pt={4} borderTopWidth="1px" borderColor={swissBorder} mt="auto" flexShrink={0} gap={3}>
                  <Flex
                    bg={swissSurface}
                    p={3.5}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    justify="space-between"
                    align="center"
                  >
                    <Box>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        Total a Devolver
                      </Text>
                      <Text
                        fontSize="lg"
                        fontWeight="700"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        color={swissAccent}
                      >
                        {formatarMoeda(itensSelecionados.reduce((acc, i) => acc + parseNumber(i.valor_total), 0))}
                      </Text>
                    </Box>
                    <Badge
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      fontVariantNumeric="tabular-nums"
                      bg={swissSubtle}
                      color={swissAccent}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      px={2.5}
                      py={1}
                      rounded="xs"
                      textTransform="uppercase"
                    >
                      {itensSelecionados.length} {itensSelecionados.length === 1 ? 'item' : 'itens'}
                    </Badge>
                  </Flex>

                  <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading || itensSelecionados.length === 0}
                    w="full"
                    h="38px"
                    color="white"
                    fontWeight="600"
                    letterSpacing="0.02em"
                    fontSize="xs"
                    rounded="sm"
                    cursor="pointer"
                    bg={loading || itensSelecionados.length === 0 ? { base: 'slate.300', _dark: 'slate.700' } : swissInk}
                    _hover={loading || itensSelecionados.length === 0 ? undefined : { bg: swissInkHover }}
                    _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                  >
                    <HStack gap={2}>
                      {loading ? (
                        <Spinner size="xs" color="white" />
                      ) : (
                        <Icon icon="lucide:check" width={14} height={14} />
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
