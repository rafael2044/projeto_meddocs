'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { InfoModal } from '@/components/InfoModal';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import { IndicadoresMedicamento } from './IndicadoresMedicamento';
import { saldoEstoqueService } from '@/services/saldoEstoqueService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { PedidoEstoque, PedidoEstoqueFinalizar } from '@/types/estoque/estoque';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { produtoExigeLote, mensagemLoteObrigatorio } from '@/utils/categoriaRules';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { EspelhoPedidoEstoqueModal } from './EspelhoPedidoEstoqueModal';
import { Icon } from '@iconify/react';

interface PedidoEstoqueBaixaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pedido: PedidoEstoque | null;
  dispensacao?: boolean;
}

interface ItemBaixa {
  item_id: number;
  produto_id: number;
  produto_nome: string;
  diluente_de_nome?: string | null;
  antimicrobiano?: boolean;
  psicotropico?: boolean;
  produto_unidade: string;
  unidade_armazenamento: string;
  quantidade_solicitada: number;
  bloqueado?: boolean;
  motivo_bloqueio?: string;
  quantidade_atendida: number | string;
  valor_unitario: number;
  lote_id: number | string;
  estoque_origem_id?: number | string;
  lotes_disponiveis: any[];
  loading_lotes: boolean;
  dose_solicitada?: number;
  tipo_dosagem_nome?: string;
  fator_conversao: number;
}

export function PedidoEstoqueBaixaModal({ isOpen, onClose, onSuccess, pedido, dispensacao = false }: PedidoEstoqueBaixaModalProps) {
  const [itensBaixa, setItensBaixa] = useState<ItemBaixa[]>([]);
  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);
  const [loadingForm, setLoadingForm] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isEspelhoOpen, setIsEspelhoOpen] = useState(false);
  const [pedidoFinalizado, setPedidoFinalizado] = useState<PedidoEstoque | null>(null);

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
  };

  const formatarQuantidade = (valor: number | string | undefined) => {
    if (valor === undefined || valor === null) return '0';
    return Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  };

  const parseQtdClean = (val: any) => {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    return Number(String(val).replace(',', '.'));
  };

  useEffect(() => {
    if (isOpen && pedido) {
      inicializarItens();
      categoriaProdutoService.listar().then(setCategorias).catch(() => setCategorias([]));
    }
  }, [isOpen, pedido]);

  const inicializarItens = async () => {
    if (!pedido) return;

    const novosItens: ItemBaixa[] = pedido.itens.map(item => {
      const unidadeArm = item.produto?.unidade?.sigla || 'UN';
      const unidadeDisp = item.produto?.unidade_dispensacao?.sigla || unidadeArm;
      const fator = Number(item.produto?.fator_conversao) || 1;
      const qtdLimite =
        item.quantidade_liberada !== undefined && item.quantidade_liberada !== null
          ? parseQtdClean(item.quantidade_liberada)
          : parseQtdClean(item.quantidade_solicitada);
      const qtdJaAtendida = parseQtdClean(item.quantidade_atendida);
      const jaAtendido = qtdJaAtendida > 0;
      const naoLiberado = item.status === 'CANCELADO' || qtdLimite === 0;
      const bloqueado = Boolean(
        item.tratamento_suspenso ||
        item.tratamento_periodo_encerrado ||
        jaAtendido ||
        naoLiberado
      );
      const motivo_bloqueio = item.tratamento_suspenso
        ? 'Tratamento antimicrobiano suspenso.'
        : item.tratamento_periodo_encerrado
          ? 'Período de vigência da prescrição/tratamento antimicrobiano encerrado.'
          : jaAtendido
            ? `Item já atendido (${formatarQuantidade(qtdJaAtendida)} ${unidadeDisp}). Apenas itens com quantidade atendida igual a 0 podem ser editados.`
            : naoLiberado
              ? 'Item não liberado na validação farmacêutica.'
              : undefined;

      const qtdInicial = jaAtendido
        ? qtdJaAtendida
        : bloqueado
          ? 0
          : pedido.status === 'PARCIALMENTE_ATENDIDO'
            ? 0
            : qtdLimite;

      return {
        item_id: item.id,
        produto_id: item.produto_id,
        produto_nome: item.produto?.nome || 'Produto desconhecido',
        diluente_de_nome: item.diluente_de_nome,
        antimicrobiano: !!item.tratamento_id || item.produto?.is_antimicrobiano,
        psicotropico: item.produto?.is_psicotropico,
        produto_unidade: unidadeDisp,
        unidade_armazenamento: unidadeArm,
        quantidade_solicitada: qtdLimite,
        quantidade_atendida: qtdInicial,
        bloqueado,
        motivo_bloqueio,
        dose_solicitada: item.dose_solicitada ? parseQtdClean(item.dose_solicitada) : undefined,
        valor_unitario: Number(item.produto?.valor_dispensacao || item.produto?.valor_unitario || 0),
        lote_id: item.lote_id ? String(item.lote_id) : '',
        estoque_origem_id: pedido.estoque_origem_id || pedido.estoque_origem?.id || '',
        lotes_disponiveis: [],
        loading_lotes: false,
        tipo_dosagem_nome: item.tipo_dosagem?.nome,
        fator_conversao: fator,
      };
    });

    setItensBaixa(novosItens);

    const idEstoqueOrigem = pedido.estoque_origem_id || pedido.estoque_origem?.id;

    novosItens.forEach((item, index) => {
      if (!item.bloqueado) {
        carregarLotesItem(index, idEstoqueOrigem ? Number(idEstoqueOrigem) : null, item.produto_id);
      }
    });
  };

  const carregarLotesItem = async (index: number, estoqueId: number | null, produtoId: number) => {
    try {
      atualizarItemBaixa(index, { loading_lotes: true });
      const lotes = estoqueId
        ? await saldoEstoqueService.listarLotesDisponiveis(estoqueId, produtoId)
        : await saldoEstoqueService.listarLotesPorProduto(produtoId);
      atualizarItemBaixa(index, { lotes_disponiveis: lotes, loading_lotes: false });
    } catch (error) {
      console.error("Erro ao buscar lotes para item", index, error);
      atualizarItemBaixa(index, { loading_lotes: false });
    }
  };

  const atualizarItemBaixa = (index: number, partial: Partial<ItemBaixa>) => {
    setItensBaixa(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], ...partial };
      return copy;
    });
  };

  const valorTotalBaixa = itensBaixa
    .filter(i => !i.bloqueado)
    .reduce((acc, i) => acc + (parseQtdClean(i.quantidade_atendida) * i.valor_unitario), 0);

  const itemExigeLote = (item: ItemBaixa) => {
    const produtoOriginal = pedido?.itens.find(pi => pi.id === item.item_id)?.produto;
    return produtoExigeLote(produtoOriginal, categorias);
  };

  const handleSubmit = () => {
    if (!pedido) return;

    const editaveis = itensBaixa.filter(i => !i.bloqueado);
    const algumAtendido = editaveis.some(i => parseQtdClean(i.quantidade_atendida) > 0);
    if (!algumAtendido) {
      toast.error('Informe quantidade maior que zero para ao menos um item pendente.');
      return;
    }

    const excedido = editaveis.find(i => parseQtdClean(i.quantidade_atendida) > i.quantidade_solicitada);
    if (excedido) {
      toast.error(`A quantidade de ${excedido.produto_nome} excede o limite liberado (${formatarQuantidade(excedido.quantidade_solicitada)}).`);
      return;
    }

    const itemSemOrigem = editaveis.find(i =>
      parseQtdClean(i.quantidade_atendida) > 0 && !i.estoque_origem_id && !(pedido.estoque_origem_id || pedido.estoque_origem?.id)
    );
    if (itemSemOrigem) {
      toast.error(`Selecione o estoque/lote de origem para ${itemSemOrigem.produto_nome}.`);
      return;
    }

    const itemSemLote = editaveis.find(i =>
      itemExigeLote(i) && parseQtdClean(i.quantidade_atendida) > 0 && !i.lote_id
    );
    if (itemSemLote) {
      toast.error(mensagemLoteObrigatorio(itemSemLote.produto_nome));
      return;
    }

    setIsConfirmModalOpen(true);
  };

  const executarBaixa = async () => {
    if (!pedido) return;

    setLoadingForm(true);
    try {
      const payload: PedidoEstoqueFinalizar = {
        itens: itensBaixa
          .filter(i => !i.bloqueado)
          .map(i => ({
            item_id: i.item_id,
            quantidade_atendida: parseQtdClean(i.quantidade_atendida),
            lote_id: i.lote_id ? Number(i.lote_id) : undefined as any,
            estoque_origem_id: i.estoque_origem_id ? Number(i.estoque_origem_id) : undefined,
          })),
      };

      const res = await pedidoEstoqueService.finalizar(pedido.id, payload, dispensacao);
      toast.success('Baixa realizada com sucesso!');
      setPedidoFinalizado(res);
      setIsConfirmModalOpen(false);
      setIsEspelhoOpen(true);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao realizar a baixa.');
      setIsConfirmModalOpen(false);
    } finally {
      setLoadingForm(false);
    }
  };

  if (!isOpen || !pedido) return null;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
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
        maxW="5xl"
        maxH="95vh"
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
              bg={{ base: '#d1fae5', _dark: 'rgba(6, 78, 59, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: '#059669', _dark: '#34d399' }}
              flexShrink={0}
            >
              <Icon icon="lucide:check-circle-2" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
                {dispensacao ? 'Dispensar Medicamentos' : 'Finalizar Pedido'}: {pedido.codigo_pedido}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Confirmação de quantidades atendidas e seleção de lotes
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
            _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box p={{ base: 4, sm: 6 }} overflowY="auto" flex="1">
          <Stack gap={5}>
            <Flex direction={{ base: 'column', md: 'row' }} justify="space-between" align={{ base: 'stretch', md: 'center' }} gap={4}>
              <Flex
                flex="1"
                bg={{ base: 'rgba(255, 251, 235, 0.8)', _dark: 'rgba(120, 53, 15, 0.2)' }}
                borderWidth="1px"
                borderColor={{ base: 'rgba(253, 230, 138, 0.7)', _dark: 'rgba(146, 64, 14, 0.6)' }}
                rounded="2xl"
                p={4}
                align="flex-start"
                gap={3}
              >
                <Box color={{ base: '#d97706', _dark: '#fbbf24' }} flexShrink={0} mt={0.5}>
                  <Icon icon="lucide:info" width={20} height={20} />
                </Box>
                <Text fontSize="xs" color={{ base: '#92400e', _dark: '#fcd34d' }} lineHeight="relaxed">
                  Confirme as quantidades realmente entregues e selecione os lotes correspondentes. Esta ação irá <strong>atualizar o saldo físico do estoque</strong>.
                </Text>
              </Flex>
              <Box
                bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.5)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="2xl"
                px={5}
                py={3.5}
                textAlign="right"
                minW="210px"
              >
                <Text fontSize="xs" fontWeight="semibold" color="fg.muted" mb={0.5}>
                  Valor Total da Baixa
                </Text>
                <Text fontSize="xl" fontWeight="bold" color={{ base: '#059669', _dark: '#34d399' }}>
                  {formatarMoeda(valorTotalBaixa)}
                </Text>
              </Box>
            </Flex>

            <Stack gap={3.5}>
              {itensBaixa.map((item, index) => {
                const diferenca = Number(item.quantidade_atendida) !== item.quantidade_solicitada;
                const semEstoqueFixo = !(pedido.estoque_origem_id || pedido.estoque_origem?.id);
                const chaveLoteAtual = semEstoqueFixo
                  ? item.estoque_origem_id
                    ? `${item.estoque_origem_id}:${item.lote_id !== '' ? item.lote_id : 0}`
                    : ''
                  : String(item.lote_id || '');
                const loteSelecionado = item.lotes_disponiveis.find((l) => {
                  const key = semEstoqueFixo
                    ? `${l.estoque_id}:${l.lote_id ?? 0}`
                    : String(l.lote_id ?? '');
                  return key === chaveLoteAtual;
                });

                const isUnidadeDiferente = item.unidade_armazenamento.toUpperCase() !== item.produto_unidade.toUpperCase();
                const saldoFisico = loteSelecionado ? parseQtdClean(loteSelecionado.quantidade_disponivel) : 0;
                const saldoComparativo = isUnidadeDiferente ? (saldoFisico * item.fator_conversao) : saldoFisico;
                const saldoInsuficiente = loteSelecionado && Number(item.quantidade_atendida) > saldoComparativo;

                const subtotal = Number(item.quantidade_atendida) * item.valor_unitario;

                return (
                  <Box
                    key={item.item_id}
                    p={5}
                    rounded="2xl"
                    borderWidth="1px"
                    transition="all 0.15s"
                    bg={
                      diferenca
                        ? { base: 'rgba(255, 251, 235, 0.5)', _dark: 'rgba(120, 53, 15, 0.1)' }
                        : { base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.3)' }
                    }
                    borderColor={
                      diferenca
                        ? { base: '#fde68a', _dark: 'rgba(146, 64, 14, 0.7)' }
                        : 'border.subtle'
                    }
                  >
                    <Flex direction={{ base: 'column', lg: 'row' }} gap={4} align={{ base: 'flex-start', lg: 'center' }}>
                      <Box flex="1" minW={0}>
                        <Text fontSize="11px" fontWeight="semibold" color="fg.muted" mb={0.5}>
                          Produto
                        </Text>
                        <Flex align="center" gap={2} wrap="wrap" fontWeight="bold" color="fg.primary" fontSize="sm">
                          <Text truncate>{item.produto_nome}</Text>
                          {item.diluente_de_nome && (
                            <Box
                              as="span"
                              rounded="md"
                              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                              px={2}
                              py={0.5}
                              fontSize="xs"
                              fontWeight="semibold"
                              color={{ base: 'brand.700', _dark: 'brand.300' }}
                            >
                              Diluente de {item.diluente_de_nome}
                            </Box>
                          )}
                          <IndicadoresMedicamento antimicrobiano={item.antimicrobiano} psicotropico={item.psicotropico} />
                          {itemExigeLote(item) && (
                            <Box
                              as="span"
                              px={2}
                              py={0.5}
                              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                              color={{ base: 'brand.700', _dark: 'brand.300' }}
                              fontSize="10px"
                              fontWeight="semibold"
                              rounded="md"
                              borderWidth="1px"
                              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                              flexShrink={0}
                              title="A categoria deste produto exige controle de lote e validade"
                            >
                              Controla lote
                            </Box>
                          )}
                          {item.dose_solicitada && item.tipo_dosagem_nome && (
                            <Box
                              as="span"
                              fontSize="11px"
                              bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.4)' }}
                              color={{ base: 'brand.700', _dark: 'brand.300' }}
                              borderWidth="1px"
                              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                              px={2}
                              py={0.5}
                              rounded="md"
                              fontWeight="semibold"
                            >
                              {formatarQuantidade(item.dose_solicitada)} {item.tipo_dosagem_nome}
                            </Box>
                          )}
                        </Flex>
                        <HStack gap={4} fontSize="xs" color="fg.muted" mt={1}>
                          <Text>
                            Solicitado:{' '}
                            <Box as="strong" color="fg.primary">
                              {formatarQuantidade(item.quantidade_solicitada)} {item.produto_unidade}
                            </Box>
                          </Text>
                          <Text>
                            V. Unit:{' '}
                            <Box as="strong" color="fg.primary">
                              {formatarMoeda(item.valor_unitario)}
                            </Box>
                          </Text>
                        </HStack>
                      </Box>

                      <Box w={{ base: 'full', sm: 36 }}>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Qtd. Atendida
                        </Text>
                        <Box position="relative">
                          <Flex position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                            <Icon icon="lucide:hash" width={16} height={16} />
                          </Flex>
                          <Input
                            type="number"
                            step="any"
                            size="sm"
                            h="38px"
                            disabled={item.bloqueado}
                            value={item.quantidade_atendida}
                            onChange={(e) => atualizarItemBaixa(index, { quantidade_atendida: e.target.value === '' ? '' : Number(e.target.value) })}
                            pl={9}
                            pr={3}
                            fontSize="sm"
                            rounded="xl"
                            bg="bg.surface"
                            color="fg.primary"
                            borderColor={diferenca ? '#fbbf24' : 'border.subtle'}
                          />
                        </Box>
                      </Box>

                      <Box w={{ base: 'full', sm: 80 }}>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          {semEstoqueFixo ? 'Estoque / Lote de Origem' : 'Lote de Origem'}{' '}
                          {(itemExigeLote(item) || semEstoqueFixo) && <Box as="span" color="red.500">*</Box>}
                        </Text>
                        <Box position="relative">
                          <Flex position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                            <Icon icon="lucide:layers" width={16} height={16} />
                          </Flex>
                          {(() => {
                            const _col1 = createListCollection({ items: [{ value: '', label: String(item.loading_lotes
                                  ? 'Carregando...'
                                  : semEstoqueFixo
                                    ? 'Selecione o estoque / lote...'
                                    : 'Selecione o lote...') }, ...item.lotes_disponiveis.map((l) => { const dataVal = l.data_validade || l.lote?.data_validade; const optionValue = semEstoqueFixo
                                  ? `${l.estoque_id}:${l.lote_id ?? 0}`
                                  : String(l.lote_id ?? ''); return { value: String(optionValue), label: `${semEstoqueFixo && l.estoque_nome ? `${l.estoque_nome} • ` : ''}Lote: ${l.numero_lote || l.lote?.numero_lote}${dataVal ? ` | Val: ${new Date(dataVal.split('T')[0] + 'T00:00:00').toLocaleDateString('pt-BR')}` : ''}${' '}(Saldo: ${formatarQuantidade(l.quantidade_disponivel)}${item.unidade_armazenamento})` }; })] });
                            return (
                              <Select.Root collection={_col1} value={[String((chaveLoteAtual) ?? '')]} onValueChange={(details) => {
                                const val = (details.value[0] ?? '');
                                if (!val) {
                                  atualizarItemBaixa(index, {
                                    lote_id: '',
                                    estoque_origem_id: semEstoqueFixo ? '' : item.estoque_origem_id,
                                  });
                                  return;
                                }
                                if (semEstoqueFixo && val.includes(':')) {
                                  const [estStr, lotStr] = val.split(':');
                                  atualizarItemBaixa(index, {
                                    estoque_origem_id: Number(estStr),
                                    lote_id: Number(lotStr) > 0 ? Number(lotStr) : '',
                                  });
                                } else {
                                  atualizarItemBaixa(index, { lote_id: val });
                                }
                              }} disabled={item.loading_lotes || item.bloqueado} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl={9} pr={8} h="38px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                    <Select.ValueText placeholder={String(item.loading_lotes
                                  ? 'Carregando...'
                                  : semEstoqueFixo
                                    ? 'Selecione o estoque / lote...'
                                    : 'Selecione o lote...')} truncate />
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

                      <Box w={{ base: 'full', sm: 32 }} textAlign="right">
                        <Text fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                          Subtotal
                        </Text>
                        <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                          {formatarMoeda(subtotal)}
                        </Text>
                      </Box>
                    </Flex>

                    {item.bloqueado && item.motivo_bloqueio && (
                      <HStack mt={2.5} gap={2} fontSize="xs" fontWeight="semibold" color={{ base: 'red.600', _dark: 'red.400' }}>
                        <Box flexShrink={0}>
                          <Icon icon="lucide:lock" width={16} height={16} />
                        </Box>
                        <Text>Dispensação bloqueada: {item.motivo_bloqueio}</Text>
                      </HStack>
                    )}
                    {saldoInsuficiente && (
                      <HStack mt={2.5} gap={2} fontSize="xs" fontWeight="semibold" color={{ base: 'red.600', _dark: 'red.400' }}>
                        <Box flexShrink={0}>
                          <Icon icon="lucide:alert-triangle" width={16} height={16} />
                        </Box>
                        <Text>
                          Qtd atendida ({formatarQuantidade(item.quantidade_atendida)} {item.produto_unidade}) é maior que o saldo do lote
                          ({formatarQuantidade(saldoFisico)} {item.unidade_armazenamento}
                          {isUnidadeDiferente ? ` = ${formatarQuantidade(saldoComparativo)} ${item.produto_unidade}` : ''}).
                        </Text>
                      </HStack>
                    )}
                    {diferenca && !saldoInsuficiente && (
                      <HStack mt={2.5} gap={2} fontSize="xs" fontWeight="semibold" color={{ base: '#d97706', _dark: '#fbbf24' }}>
                        <Icon icon="lucide:info" width={16} height={16} />
                        <Text>Quantidade atendida diferente da solicitada.</Text>
                      </HStack>
                    )}
                  </Box>
                );
              })}
            </Stack>
          </Stack>
        </Box>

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
            _hover={{ bg: { base: 'gray.200', _dark: 'gray.800' } }}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            rounded="xl"
            px={5}
            fontSize="xs"
            fontWeight="semibold"
            bg="#059669"
            color="white"
            _hover={{ bg: '#047857' }}
            disabled={loadingForm}
            onClick={handleSubmit}
          >
            {loadingForm ? (
              'Processando...'
            ) : (
              <>
                <Icon icon="lucide:check" width={16} height={16} />
                Efetivar Baixa
              </>
            )}
          </Button>
        </Flex>
      </Flex>

      <InfoModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirmar Baixa de Pedido"
        onConfirm={executarBaixa}
        isLoading={loadingForm}
        confirmText="Sim, Efetivar Baixa"
        cancelText="Voltar"
        confirmButtonColor="emerald"
      >
        <Text>Tem certeza que deseja finalizar a baixa deste pedido?</Text>
        <Text fontSize="sm" fontWeight="bold" color="fg.primary" mt={2}>
          Valor Total:{' '}
          <Box as="span" color="#059669">{formatarMoeda(valorTotalBaixa)}</Box>
        </Text>
        <Text fontSize="xs" color="fg.muted" mt={2}>
          Esta ação irá atualizar o saldo físico dos lotes selecionados e marcar o pedido como Atendido.
        </Text>
      </InfoModal>

      <EspelhoPedidoEstoqueModal
        isOpen={isEspelhoOpen}
        onClose={() => {
          setIsEspelhoOpen(false);
          onClose();
        }}
        pedido={pedidoFinalizado}
      />
    </Flex>
  );
}
