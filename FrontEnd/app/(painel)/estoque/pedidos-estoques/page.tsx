'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { InfoModal } from '@/components/InfoModal';
import { AlmoxarifadoFormModal } from '@/components/almoxarifado/AlmoxarifadoFormModal';
import { EspelhoPedidoEstoqueModal } from '@/components/pedido/EspelhoPedidoEstoqueModal';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import { estoqueService } from '@/services/estoqueService';
import { produtoService } from '@/services/produtoService';
import { saldoEstoqueService } from '@/services/saldoEstoqueService';
import { TipoPedidoEstoque, type PedidoEstoque, type PedidoEstoqueCreate } from '@/types/estoque/estoque';
import { getApiErrorMessage } from '@/utils/apiError';

interface LoteDisponivel {
  lote_id: number | null;
  numero_lote: string;
  data_validade: string | null;
  quantidade_disponivel: number;
  custo_medio: number;
}

interface ItemRequisicaoEstoque {
  id_temp: string;
  produto_id: number;
  produto_nome: string;
  produto_unidade: string;
  quantidade_api: number;
  quantidade_exibicao: number;
  equivalencia_texto?: string;
  lote_id?: number;
  numero_lote_display?: string;
  valor_unitario: number;
  valor_total: number;
}

function parseNumber(val: unknown): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const n = Number(String(val).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
}

function RequisicaoEntreEstoquesForm() {
  const [estoques, setEstoques] = useState<{ id: number; nome: string }[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [loadingProdutos, setLoadingProdutos] = useState(false);

  const [estoqueAtendedorId, setEstoqueAtendedorId] = useState<string>('');
  const [estoqueSolicitanteId, setEstoqueSolicitanteId] = useState<string>('');
  const [observacao, setObservacao] = useState('');

  const [tipoProduto, setTipoProduto] = useState<'materiais' | 'medicamentos'>('materiais');
  const [produtoId, setProdutoId] = useState<number | string>('');
  const [tipoUnidade, setTipoUnidade] = useState<'ARMAZENAMENTO' | 'DISPENSACAO'>('ARMAZENAMENTO');
  const [quantidade, setQuantidade] = useState<string>('');
  const [valorUnitario, setValorUnitario] = useState<number>(0);

  const [lotesDisponiveis, setLotesDisponiveis] = useState<LoteDisponivel[]>([]);
  const [loadingLotes, setLoadingLotes] = useState(false);
  const [loteId, setLoteId] = useState<string>('');

  const [itens, setItens] = useState<ItemRequisicaoEstoque[]>([]);
  const [erro, setErro] = useState('');
  const erroRef = useRef<HTMLDivElement>(null);

  const [salvando, setSalvando] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isEstoqueModalOpen, setIsEstoqueModalOpen] = useState(false);
  const [pedidoCriado, setPedidoCriado] = useState<PedidoEstoque | null>(null);

  const produtoSelecionado = produtos.find((p) => p.id === Number(produtoId));
  const fatorConversao = Number(produtoSelecionado?.fator_conversao) || 1;
  const siglaArmazenamento = produtoSelecionado?.unidade?.sigla || 'UN';
  const siglaDispensacao = produtoSelecionado?.unidade_dispensacao?.sigla || siglaArmazenamento;

  const saldoNaUnidade = (lote?: LoteDisponivel | null) => {
    if (!lote) return 0;
    const base = Number(lote.quantidade_disponivel) || 0;
    return tipoUnidade === 'DISPENSACAO' ? base * fatorConversao : base;
  };

  const loteSelecionado = lotesDisponiveis.find((l) => String(l.lote_id ?? 0) === loteId) || null;

  useEffect(() => {
    if (erro && erroRef.current) {
      erroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [erro]);

  const carregarEstoques = async () => {
    try {
      const res = await estoqueService.lists(0, 100, undefined, true);
      setEstoques(res.dados || []);
    } catch {
      toast.error('Erro ao carregar estoques.');
    }
  };

  useEffect(() => {
    void carregarEstoques();
  }, []);

  useEffect(() => {
    setProdutoId('');
    setLoteId('');
    setLotesDisponiveis([]);
    setQuantidade('');

    if (!estoqueAtendedorId) {
      setProdutos([]);
      setLoadingProdutos(false);
      return;
    }

    let cancelado = false;
    setLoadingProdutos(true);
    setProdutos([]);

    async function carregarProdutos() {
      const limite = 500;
      const listar = (skip: number) =>
        produtoService.listarParaPedido(
          skip,
          limite,
          tipoProduto === 'medicamentos',
          Number(estoqueAtendedorId),
        );
      try {
        const primeira = await listar(0);
        const dados = [...primeira.dados];
        for (let pagina = 1; pagina < primeira.total_paginas && !cancelado; pagina++) {
          const prox = await listar(pagina * limite);
          dados.push(...prox.dados);
        }
        if (!cancelado) setProdutos(dados);
      } catch {
        if (!cancelado) toast.error('Não foi possível carregar os produtos do estoque atendedor.');
      } finally {
        if (!cancelado) setLoadingProdutos(false);
      }
    }

    void carregarProdutos();
    return () => {
      cancelado = true;
    };
  }, [estoqueAtendedorId, tipoProduto]);

  useEffect(() => {
    if (!produtoSelecionado) {
      setValorUnitario(0);
      setQuantidade('');
      return;
    }
    if (tipoUnidade === 'ARMAZENAMENTO') {
      setValorUnitario(Number(produtoSelecionado.valor_unitario) || 0);
    } else {
      const fator = Number(produtoSelecionado.fator_conversao) || 1;
      setValorUnitario(
        Number(produtoSelecionado.valor_dispensacao) ||
          (Number(produtoSelecionado.valor_unitario) || 0) / fator,
      );
    }
  }, [produtoSelecionado, tipoUnidade]);

  useEffect(() => {
    setLotesDisponiveis([]);
    setLoteId('');
    if (!estoqueAtendedorId || !produtoId) {
      setLoadingLotes(false);
      return;
    }

    let cancelado = false;
    setLoadingLotes(true);
    saldoEstoqueService
      .listarLotesDisponiveis(Number(estoqueAtendedorId), Number(produtoId))
      .then((res) => {
        if (!cancelado) setLotesDisponiveis(res || []);
      })
      .catch(() => {
        if (!cancelado) toast.error('Erro ao carregar os lotes disponíveis.');
      })
      .finally(() => {
        if (!cancelado) setLoadingLotes(false);
      });

    return () => {
      cancelado = true;
    };
  }, [estoqueAtendedorId, produtoId]);

  const limparFormulario = () => {
    setEstoqueAtendedorId('');
    setEstoqueSolicitanteId('');
    setObservacao('');
    setTipoProduto('materiais');
    setProdutoId('');
    setTipoUnidade('ARMAZENAMENTO');
    setQuantidade('');
    setValorUnitario(0);
    setLoteId('');
    setLotesDisponiveis([]);
    setItens([]);
    setErro('');
    setIsConfirmOpen(false);
  };

  const handleAdicionarItem = () => {
    const qtdDigitada = parseNumber(quantidade);
    if (!estoqueAtendedorId) {
      setErro('Selecione o Estoque Atendedor antes de adicionar itens.');
      return;
    }
    if (!produtoSelecionado) {
      setErro('Selecione um produto antes de adicionar.');
      return;
    }
    if (qtdDigitada <= 0) {
      setErro('Informe uma quantidade maior que zero.');
      return;
    }

    if (loteSelecionado) {
      const maxSaldo = saldoNaUnidade(loteSelecionado);
      if (qtdDigitada > maxSaldo) {
        setErro(
          `A quantidade informada (${qtdDigitada}) excede o saldo disponível no lote (${maxSaldo.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${tipoUnidade === 'ARMAZENAMENTO' ? siglaArmazenamento : siglaDispensacao}).`,
        );
        return;
      }
    }

    const usandoArmazenamento = tipoUnidade === 'ARMAZENAMENTO';
    const qtdApi = usandoArmazenamento ? qtdDigitada * fatorConversao : qtdDigitada;
    const unidadeExib = usandoArmazenamento ? siglaArmazenamento : siglaDispensacao;
    const equivalencia =
      usandoArmazenamento && fatorConversao !== 1
        ? `${qtdApi.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${siglaDispensacao}`
        : undefined;

    setItens((prev) => [
      ...prev,
      {
        id_temp: Math.random().toString(36).substring(2, 9),
        produto_id: produtoSelecionado.id,
        produto_nome: produtoSelecionado.nome,
        produto_unidade: unidadeExib,
        quantidade_api: qtdApi,
        quantidade_exibicao: qtdDigitada,
        equivalencia_texto: equivalencia,
        lote_id: loteSelecionado?.lote_id ?? undefined,
        numero_lote_display: loteSelecionado?.numero_lote,
        valor_unitario: valorUnitario,
        valor_total: valorUnitario * qtdDigitada,
      },
    ]);

    setProdutoId('');
    setQuantidade('');
    setLoteId('');
    setLotesDisponiveis([]);
    setErro('');
  };

  const handleRemoverItem = (idTemp: string) => {
    setItens((prev) => prev.filter((item) => item.id_temp !== idTemp));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!estoqueAtendedorId) {
      setErro('O campo Estoque Atendedor é obrigatório.');
      return;
    }
    if (!estoqueSolicitanteId) {
      setErro('O campo Estoque Solicitante é obrigatório.');
      return;
    }
    if (estoqueAtendedorId === estoqueSolicitanteId) {
      setErro('O Estoque Solicitante e o Estoque Atendedor devem ser diferentes.');
      return;
    }
    if (itens.length === 0) {
      setErro('Adicione pelo menos um item à requisição.');
      return;
    }
    setErro('');
    setIsConfirmOpen(true);
  };

  const executarSalvar = async () => {
    setSalvando(true);
    try {
      const payload: PedidoEstoqueCreate = {
        tipo_pedido: TipoPedidoEstoque.ENTRE_ESTOQUES,
        estoque_origem_id: Number(estoqueAtendedorId),
        estoque_destino_id: Number(estoqueSolicitanteId),
        observacao: observacao.trim() || undefined,
        itens: itens.map((item) => ({
          produto_id: item.produto_id,
          quantidade_solicitada: item.quantidade_api,
          lote_id: item.lote_id,
        })),
      };
      const res = await pedidoEstoqueService.create(payload);
      toast.success('Requisição entre estoques registrada com sucesso!');
      setPedidoCriado(res);
      setIsConfirmOpen(false);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao registrar a requisição entre estoques.'));
      setIsConfirmOpen(false);
    } finally {
      setSalvando(false);
    }
  };

  const valorTotalPedido = itens.reduce((acc, item) => acc + item.valor_total, 0);

  return (
    <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} color="fg.primary">
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow="xs"
        w="full"
        flex={1}
        minH={0}
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:arrow-left-right" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary">
                Solicitação/Pedidos entre Estoques
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Solicitação de transferência de insumos ou medicamentos entre almoxarifados/estoques
              </Text>
            </Box>
          </HStack>
        </Flex>

        {/* CORPO */}
        <Flex direction={{ base: 'column', md: 'row' }} flex="1" minH={0} overflow="hidden">
          {/* COLUNA ESQUERDA: FORMULÁRIO */}
          <Box
            w={{ base: 'full', md: '43%' }}
            p={{ base: 4, sm: 6 }}
            borderBottomWidth={{ base: '1px', md: '0' }}
            borderRightWidth={{ base: '0', md: '1px' }}
            borderColor="border.subtle"
            overflowY="auto"
          >
            <Stack gap={5}>
              <Box ref={erroRef}>
                {erro && (
                  <HStack
                    p={3.5}
                    bg={{ base: '#fff1f2', _dark: 'rgba(136, 19, 55, 0.2)' }}
                    color={{ base: '#e11d48', _dark: '#fb7185' }}
                    borderWidth="1px"
                    borderColor={{ base: '#fecdd3', _dark: 'rgba(159, 18, 57, 0.5)' }}
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    gap={2}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    <Text>{erro}</Text>
                  </HStack>
                )}
              </Box>

              {/* DADOS DA REQUISIÇÃO */}
              <Stack
                p={5}
                rounded="2xl"
                bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                gap={4}
              >
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:warehouse" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Dados da Requisição
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Estoque atendedor e estoque solicitante
                    </Text>
                  </Box>
                </HStack>

                <Box>
                  <Flex align="center" justify="space-between" mb={1.5}>
                    <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Estoque Atendedor <Box as="span" color="red.500">*</Box>
                    </Text>
                    <Can permission="estoque:criar">
                      <chakra.button
                        type="button"
                        onClick={() => setIsEstoqueModalOpen(true)}
                        display="inline-flex"
                        alignItems="center"
                        gap={1}
                        fontSize="xs"
                        fontWeight="semibold"
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        _hover={{ color: 'brand.700' }}
                        cursor="pointer"
                      >
                        <Icon icon="lucide:plus" width={14} height={14} /> Novo
                      </chakra.button>
                    </Can>
                  </Flex>
                  <Box position="relative">
                    <Flex
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      zIndex={1}
                      color="fg.muted"
                    >
                      <Icon icon="lucide:warehouse" width={16} height={16} />
                    </Flex>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "Selecione o estoque atendedor..." }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={[String((estoqueAtendedorId) ?? '')]} onValueChange={(details) => {
                          const novo = (details.value[0] ?? '');
                          setEstoqueAtendedorId(novo);
                          if (novo && novo === estoqueSolicitanteId) {
                            setEstoqueSolicitanteId('');
                          }
                        }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger pl={10} pr={8} h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder="Selecione o estoque atendedor..." truncate />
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
                  <Flex align="center" justify="space-between" mb={1.5}>
                    <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Estoque Solicitante <Box as="span" color="red.500">*</Box>
                    </Text>
                  </Flex>
                  <Box position="relative">
                    <Flex
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      zIndex={1}
                      color="fg.muted"
                    >
                      <Icon icon="lucide:arrow-right-left" width={16} height={16} />
                    </Flex>
                    {(() => {
                      const _col2 = createListCollection({ items: [{ value: '', label: "Selecione o estoque solicitante..." }, ...estoques
                          .filter((e) => String(e.id) !== estoqueAtendedorId).map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                      return (
                        <Select.Root collection={_col2} value={[String((estoqueSolicitanteId) ?? '')]} onValueChange={(details) => setEstoqueSolicitanteId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger pl={10} pr={8} h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder="Selecione o estoque solicitante..." truncate />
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
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Observações (Opcional)
                  </Text>
                  <Textarea
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    rows={2}
                    placeholder="Justificativa ou observações da requisição..."
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                  />
                </Box>
              </Stack>

              {/* ADICIONAR ITENS */}
              <Stack
                p={5}
                rounded="2xl"
                bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                gap={4}
              >
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:package-plus" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h2" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Adicionar Itens
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Selecione produto, unidade, lote e quantidade
                    </Text>
                  </Box>
                </HStack>

                {/* Tipo de produto */}
                <Grid templateColumns="repeat(2, 1fr)" gap={2}>
                  {(['materiais', 'medicamentos'] as const).map((op) => {
                    const ativo = tipoProduto === op;
                    return (
                      <chakra.button
                        key={op}
                        type="button"
                        onClick={() => setTipoProduto(op)}
                        py={2}
                        px={3}
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        cursor="pointer"
                        borderWidth="1px"
                        borderColor={ativo ? 'brand.500' : 'border.subtle'}
                        bg={ativo ? { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.35)' } : 'bg.surface'}
                        color={ativo ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                      >
                        {op === 'materiais' ? 'Materiais / Insumos' : 'Medicamentos'}
                      </chakra.button>
                    );
                  })}
                </Grid>

                {/* Produto */}
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Produto <Box as="span" color="red.500">*</Box>
                  </Text>
                  {!estoqueAtendedorId ? (
                    <Box
                      p={3}
                      rounded="xl"
                      borderWidth="1px"
                      borderStyle="dashed"
                      borderColor="border.subtle"
                      fontSize="xs"
                      color="fg.muted"
                      textAlign="center"
                    >
                      Selecione primeiro o Estoque Atendedor para listar os produtos.
                    </Box>
                  ) : !produtoId ? (
                    <BuscadorAutocomplete
                      key={`${estoqueAtendedorId}-${tipoProduto}`}
                      items={produtos}
                      placeholder={loadingProdutos ? 'Carregando itens...' : 'Buscar produto pelo nome...'}
                      onSelect={(id) => setProdutoId(id)}
                      renderItem={(p) => `${p.nome} (${p.unidade?.sigla || 'UN'})`}
                    />
                  ) : (
                    <Flex
                      p={3}
                      bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      rounded="xl"
                      align="center"
                      justify="space-between"
                    >
                      <HStack gap={3} overflow="hidden">
                        <Flex
                          p={2}
                          bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                          rounded="lg"
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          flexShrink={0}
                        >
                          <Icon icon="lucide:package" width={16} height={16} />
                        </Flex>
                        <Box minW={0}>
                          <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                            {produtoSelecionado?.nome}
                          </Text>
                          <Text fontSize="11px" fontWeight="semibold" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                            Arm.: {siglaArmazenamento} • Disp.: {siglaDispensacao}
                          </Text>
                        </Box>
                      </HStack>
                      <IconButton
                        type="button"
                        aria-label="Trocar Produto"
                        title="Trocar Produto"
                        variant="ghost"
                        size="xs"
                        rounded="lg"
                        color="fg.muted"
                        _hover={{ color: 'red.500', bg: 'bg.surface' }}
                        onClick={() => setProdutoId('')}
                      >
                        <Icon icon="lucide:x" width={16} height={16} />
                      </IconButton>
                    </Flex>
                  )}
                </Box>

                {/* Tipo de Unidade */}
                {produtoSelecionado && (
                  <Box>
                    <Flex align="center" justify="space-between" mb={1.5}>
                      <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Tipo de Unidade
                      </Text>
                      {fatorConversao > 1 && (
                        <Text fontSize="11px" color="fg.muted">
                          1 {siglaArmazenamento} = {fatorConversao.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}{' '}
                          {siglaDispensacao}
                        </Text>
                      )}
                    </Flex>
                    {(() => {
                      const _col3 = createListCollection({ items: [{ value: "ARMAZENAMENTO", label: `Unidade de Armazenamento (${siglaArmazenamento})` }, { value: "DISPENSACAO", label: `Unidade de Dispensação (${siglaDispensacao})` }] });
                      return (
                        <Select.Root collection={_col3} value={String((tipoUnidade) ?? '') !== '' ? [String(tipoUnidade)] : []} onValueChange={(details) => {
                          setTipoUnidade((details.value[0] ?? '') as 'ARMAZENAMENTO' | 'DISPENSACAO');
                          setQuantidade('');
                        }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder='Selecione...' truncate />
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
                )}

                {/* Lote de Origem */}
                {produtoSelecionado && (
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Lote de Origem (Opcional)
                    </Text>
                    <Box position="relative">
                      <Flex
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        zIndex={1}
                        color="fg.muted"
                      >
                        <Icon icon="lucide:layers" width={16} height={16} />
                      </Flex>
                      {(() => {
                        const _col4 = createListCollection({ items: [{ value: '', label: String(loadingLotes ? 'Carregando lotes...' : 'Selecione um lote (opcional)...') }, ...lotesDisponiveis.map((l) => { const unidadeLabel =
                              tipoUnidade === 'ARMAZENAMENTO' ? siglaArmazenamento : siglaDispensacao; const saldo = saldoNaUnidade(l); return { value: String(l.lote_id ?? 0), label: `Lote: ${l.numero_lote}${l.data_validade
                                  ? ` | Val: ${new Date(`${l.data_validade.split('T')[0]}T00:00:00`).toLocaleDateString('pt-BR')}`
                                  : ''}${' '}(Saldo: ${saldo.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}${unidadeLabel})` }; })] });
                        return (
                          <Select.Root collection={_col4} value={[String((loteId) ?? '')]} onValueChange={(details) => setLoteId((details.value[0] ?? ''))} disabled={loadingLotes} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger pl={10} pr={8} h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                <Select.ValueText placeholder={String(loadingLotes ? 'Carregando lotes...' : 'Selecione um lote (opcional)...')} truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col4.items.map((item) => (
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
                )}

                {/* Quantidade e Custo */}
                <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Quantidade <Box as="span" color="red.500">*</Box>
                    </Text>
                    <Input
                      type="number"
                      min={0}
                      step="any"
                      size="sm"
                      h="42px"
                      value={quantidade}
                      onChange={(e) => setQuantidade(e.target.value)}
                      rounded="xl"
                      fontSize="sm"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      placeholder="0"
                    />
                  </Box>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Custo Unitário Estimado
                    </Text>
                    <Flex
                      h="42px"
                      px={3.5}
                      align="center"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.subtle"
                      fontSize="sm"
                      fontWeight="semibold"
                      color="fg.secondary"
                    >
                      {formatarMoeda(valorUnitario)}
                    </Flex>
                  </Box>
                </Grid>

                <Button
                  type="button"
                  onClick={handleAdicionarItem}
                  size="sm"
                  h="42px"
                  rounded="xl"
                  bg={{ base: 'slate.900', _dark: 'slate.800' }}
                  color="white"
                  fontWeight="semibold"
                  fontSize="xs"
                  _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                  gap={2}
                >
                  <Icon icon="lucide:plus-circle" width={16} height={16} />
                  Adicionar Item à Requisição
                </Button>
              </Stack>
            </Stack>
          </Box>

          {/* COLUNA DIREITA: ITENS DA REQUISIÇÃO */}
          <Flex
            direction="column"
            w={{ base: 'full', md: '57%' }}
            p={{ base: 4, sm: 6 }}
            bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.4)' }}
            minH={{ base: '300px', md: 0 }}
            overflow="hidden"
          >
            <Flex justify="space-between" align="center" mb={4} pb={3} borderBottomWidth="1px" borderColor="border.subtle">
              <HStack gap={2}>
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  <Icon icon="lucide:list-checks" width={20} height={20} />
                </Box>
                <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
                  Itens da Requisição
                </Heading>
              </HStack>
              <Badge
                px={2.5}
                py={0.5}
                rounded="full"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
              >
                {itens.length} {itens.length === 1 ? 'item' : 'itens'}
              </Badge>
            </Flex>

            <Box
              flex="1"
              overflowY="auto"
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="2xl"
              shadow="xs"
            >
              {itens.length === 0 ? (
                <Flex direction="column" align="center" justify="center" h="full" color="fg.muted" p={8} textAlign="center">
                  <Flex w={14} h={14} rounded="2xl" bg="bg.subtle" align="center" justify="center" mb={3}>
                    <Icon icon="lucide:box" width={28} height={28} />
                  </Flex>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.secondary">
                    Nenhum item adicionado
                  </Text>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Utilize o formulário ao lado para incluir produtos na requisição entre estoques.
                  </Text>
                </Flex>
              ) : (
                <Stack gap={0}>
                  {itens.map((item, idx) => (
                    <Flex
                      key={item.id_temp}
                      p={4}
                      align="center"
                      justify="space-between"
                      borderBottomWidth={idx === itens.length - 1 ? '0' : '1px'}
                      borderColor="border.subtle"
                      _hover={{ bg: 'bg.subtle' }}
                    >
                      <Box flex="1" minW={0} pr={3}>
                        <Text fontWeight="semibold" color="fg.primary" fontSize="sm" truncate>
                          {item.produto_nome}
                        </Text>
                        <Flex wrap="wrap" align="center" gap={2} mt={1} fontSize="xs" color="fg.muted">
                          <Text>
                            Solicitado:{' '}
                            <Text as="strong" color="fg.secondary">
                              {item.quantidade_exibicao.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}{' '}
                              {item.produto_unidade}
                            </Text>
                            {item.equivalencia_texto && (
                              <Text as="span" ml={1}>
                                (= {item.equivalencia_texto})
                              </Text>
                            )}
                          </Text>
                          {item.numero_lote_display && (
                            <Badge
                              px={2}
                              py={0.5}
                              rounded="md"
                              fontSize="2xs"
                              fontWeight="semibold"
                              bg={{ base: 'amber.50', _dark: 'amber.900/30' }}
                              color={{ base: 'amber.700', _dark: 'amber.300' }}
                            >
                              Lote: {item.numero_lote_display}
                            </Badge>
                          )}
                        </Flex>
                      </Box>
                      <HStack gap={3}>
                        <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                          {formatarMoeda(item.valor_total)}
                        </Text>
                        <IconButton
                          type="button"
                          aria-label="Remover item"
                          title="Remover item"
                          variant="ghost"
                          size="sm"
                          rounded="xl"
                          color="fg.muted"
                          _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
                          onClick={() => handleRemoverItem(item.id_temp)}
                        >
                          <Icon icon="lucide:trash-2" width={16} height={16} />
                        </IconButton>
                      </HStack>
                    </Flex>
                  ))}
                </Stack>
              )}
            </Box>

            <Flex justify="space-between" align="center" mt={4} px={1}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                Valor Estimado Total
              </Text>
              <Text fontSize="lg" fontWeight="bold" color="fg.primary">
                {formatarMoeda(valorTotalPedido)}
              </Text>
            </Flex>
          </Flex>
        </Flex>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            px={4}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
            onClick={limparFormulario}
          >
            Limpar Formulário
          </Button>
          <Button
            type="button"
            size="sm"
            rounded="xl"
            px={5}
            fontSize="xs"
            fontWeight="semibold"
            bg="brand.600"
            color="white"
            _hover={{ bg: 'brand.700' }}
            disabled={salvando || itens.length === 0}
            onClick={handleSubmit}
            gap={1.5}
          >
            <Icon icon="lucide:check" width={16} height={16} />
            {salvando ? 'Salvando...' : 'Criar Requisição'}
          </Button>
        </Flex>
      </Flex>

      <InfoModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title="Confirmar Requisição entre Estoques"
        onConfirm={executarSalvar}
        isLoading={salvando}
        confirmText="Sim, Criar Requisição"
        cancelText="Voltar"
      >
        <Text>
          Tem certeza que deseja criar esta requisição com{' '}
          <strong>
            {itens.length} {itens.length === 1 ? 'item' : 'itens'}
          </strong>
          ?
        </Text>
        <Text fontSize="xs" color={{ base: 'brand.600', _dark: 'brand.400' }} mt={2} fontWeight="semibold">
          Após a baixa em Baixa de Pedidos, o saldo será transferido do Estoque Atendedor para o Estoque Solicitante.
        </Text>
      </InfoModal>

      <EspelhoPedidoEstoqueModal
        isOpen={Boolean(pedidoCriado)}
        onClose={() => {
          setPedidoCriado(null);
          limparFormulario();
        }}
        pedido={pedidoCriado}
      />

      <AlmoxarifadoFormModal
        isOpen={isEstoqueModalOpen}
        onClose={() => setIsEstoqueModalOpen(false)}
        onSuccess={() => {
          void carregarEstoques();
        }}
      />
    </Flex>
  );
}

export default function PedidosEntreEstoquesPage() {
  return (
    <ProtectedRoute permission="pedido_estoque:pagina">
      <RequisicaoEntreEstoquesForm />
    </ProtectedRoute>
  );
}
