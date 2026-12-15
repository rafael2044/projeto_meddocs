'use client';

import { useState, useEffect, FormEvent, useRef } from 'react';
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
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { EspelhoMovimentacaoModal } from '@/components/movimentacao_estoque/EspelhoMovimentacaoModal';
import { InfoModal } from '@/components/InfoModal';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { movimentacaoService } from '@/services/movimentacaoService';
import { produtoService } from '@/services/produtoService';
import { setorService } from '@/services/setorService';
import { fornecedorService } from '@/services/fornecedorService';
import { estoqueService } from '@/services/estoqueService';
import { saldoEstoqueService } from '@/services/saldoEstoqueService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { TipoMovimentacao, MovimentacaoEstoque, MovimentacaoEstoqueItemUpdate, LoteCreate } from '@/types/estoque/estoque';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { produtoExigeLote, mensagemLoteObrigatorio } from '@/utils/categoriaRules';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface MovimentacaoEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  movimentacao: MovimentacaoEstoque | null;
}

interface ItemLocal {
  id?: number;
  id_temp: string;
  produto_id: number;
  produto_nome: string;
  produto_unidade: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
  estoque_origem_id?: number;
  estoque_destino_id?: number;
  lote_info?: LoteCreate;
  lote_id?: number;
  numero_lote_display?: string;
  tipo_dosagem_id?: number;
  dose_solicitada?: number;
  tipo_dosagem_nome?: string;
}

export function MovimentacaoEditModal({ isOpen, onClose, onSuccess, movimentacao }: MovimentacaoEditModalProps) {
  const [tipo, setTipo] = useState<TipoMovimentacao>(TipoMovimentacao.ENTRADA);
  const [dataMovimentacao, setDataMovimentacao] = useState('');
  const [numeroNotaFiscal, setNumeroNotaFiscal] = useState('');
  const [setorId, setSetorId] = useState<number | string>('');
  const [fornecedorId, setFornecedorId] = useState<number | string>('');
  const [estoqueOrigemId, setEstoqueOrigemId] = useState<number | string>('');
  const [estoqueDestinoId, setEstoqueDestinoId] = useState<number | string>('');

  const [produtoId, setProdutoId] = useState<number | string>('');
  const [quantidade, setQuantidade] = useState<number | string>('');
  const [valorUnitario, setValorUnitario] = useState<number | string>('');

  const [doseSolicitada, setDoseSolicitada] = useState<number | string>('');
  const [tipoDosagemId, setTipoDosagemId] = useState<number | string>('');

  const [numeroLote, setNumeroLote] = useState('');
  const [dataValidade, setDataValidade] = useState('');

  const [loteId, setLoteId] = useState<number | string>('');
  const [lotesDisponiveis, setLotesDisponiveis] = useState<any[]>([]);
  const [loadingLotes, setLoadingLotes] = useState(false);
  const [loteSelecionadoInfo, setLoteSelecionadoInfo] = useState<any>(null);

  const [itens, setItens] = useState<ItemLocal[]>([]);
  const [estoques, setEstoques] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);
  const [setores, setSetores] = useState<any[]>([]);
  const [fornecedores, setFornecedores] = useState<any[]>([]);

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingProdutos, setLoadingProdutos] = useState(false);
  const [erro, setErro] = useState('');
  const erroRef = useRef<HTMLDivElement>(null);

  const [isEspelhoOpen, setIsEspelhoOpen] = useState(false);
  const [dadosParaEspelho, setDadosParaEspelho] = useState<any | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isCloseConfirmModalOpen, setIsCloseConfirmModalOpen] = useState(false);

  const parseNumber = (val: any) => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return val;
    return Number(String(val).replace(',', '.'));
  };

  const formatarMoeda = (valor: number | string | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(parseNumber(valor));
  };

  useEffect(() => {
    if (erro && erroRef.current) {
      erroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [erro]);

  useEffect(() => {
    if (isOpen && movimentacao) {
      carregarListasApoio();
      setTipo(movimentacao.tipo);
      setDataMovimentacao(movimentacao.data_movimentacao.slice(0, 16));
      setNumeroNotaFiscal(movimentacao.numero_nota_fiscal || '');
      setSetorId(movimentacao.setor_id || '');
      setFornecedorId(movimentacao.fornecedor_id || '');

      const primeiroItem = movimentacao.itens[0];
      if (primeiroItem) {
        setEstoqueOrigemId(primeiroItem.estoque_origem_id || '');
        setEstoqueDestinoId(primeiroItem.estoque_destino_id || '');
      }

      setItens(movimentacao.itens.map(item => ({
        id: item.id,
        id_temp: Math.random().toString(36).substring(2, 9),
        produto_id: item.produto_id,
        produto_nome: item.produto?.nome || 'Produto desconhecido',
        produto_unidade: item.produto?.unidade?.sigla || 'UN',
        quantidade: item.quantidade,
        valor_unitario: item.valor_unitario,
        valor_total: item.valor_total,
        estoque_origem_id: item.estoque_origem_id,
        estoque_destino_id: item.estoque_destino_id,
        lote_id: item.lote_id,
        numero_lote_display: item.lote?.numero_lote,
      })));
    }
  }, [isOpen, movimentacao]);

  useEffect(() => {
    if (!isOpen) {
      resetarFormulario();
    }
  }, [isOpen]);

  useEffect(() => {
    if (tipo === TipoMovimentacao.ENTRADA) {
      if (estoqueDestinoId) {
        carregarProdutos(Number(estoqueDestinoId));
      } else {
        setProdutos([]);
      }
    } else if (estoqueOrigemId) {
      carregarProdutos(Number(estoqueOrigemId));
    } else {
      setProdutos([]);
    }
  }, [tipo, estoqueOrigemId, estoqueDestinoId]);

  useEffect(() => {
    if (produtoId) {
      const prod = produtos.find(p => p.id === Number(produtoId));
      if (prod) {
        setValorUnitario(prod.valor_unitario || 0);
      }
      setQuantidade('');
      setDoseSolicitada('');
      setTipoDosagemId('');
    } else {
      setValorUnitario('');
      setQuantidade('');
      setDoseSolicitada('');
      setTipoDosagemId('');
    }
  }, [produtoId, produtos, tipo]);

  useEffect(() => {
    if (produtoId && estoqueOrigemId && (tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA || tipo === TipoMovimentacao.PERDA)) {
      carregarLotesDisponiveis(Number(estoqueOrigemId), Number(produtoId));
    } else {
      setLotesDisponiveis([]);
      setLoteId('');
      setLoteSelecionadoInfo(null);
    }
  }, [produtoId, estoqueOrigemId, tipo]);

  useEffect(() => {
    if (tipo !== TipoMovimentacao.ENTRADA && produtoId && doseSolicitada && tipoDosagemId) {
      const prod = produtos.find(p => p.id === Number(produtoId));
      if (prod && prod.dosagens) {
        const dosagem = prod.dosagens.find((d: any) => d.tipo_dosagem_id === Number(tipoDosagemId));
        if (dosagem && dosagem.fator_conversao > 0) {
          const doseClean = parseNumber(doseSolicitada);
          const qtdCalculada = Math.ceil(doseClean / dosagem.fator_conversao);
          if (loteSelecionadoInfo && qtdCalculada > loteSelecionadoInfo.quantidade_disponivel) {
            setQuantidade(loteSelecionadoInfo.quantidade_disponivel);
            toast.error(`A quantidade calculada excede o saldo deste lote.`);
          } else {
            setQuantidade(qtdCalculada);
          }
        }
      }
    }
  }, [doseSolicitada, tipoDosagemId, produtoId, produtos, tipo, loteSelecionadoInfo]);

  async function carregarListasApoio() {
    try {
      const [resSetores, resFornecedores, resEstoques, resCategorias] = await Promise.all([
        setorService.lists(0, 100, undefined, true),
        fornecedorService.lists(0, 100, undefined, undefined, true),
        estoqueService.lists(0, 100, undefined, true),
        categoriaProdutoService.listar(),
      ]);
      setSetores(resSetores.dados || []);
      setFornecedores(resFornecedores.dados || []);
      setEstoques(resEstoques.dados || []);
      setCategorias(resCategorias || []);
    } catch (error) {
      toast.error('Erro ao carregar listas de apoio.');
    }
  }

  async function carregarProdutos(idEstoque?: number) {
    try {
      setLoadingProdutos(true);
      const resProdutos = await produtoService.lists(0, 500, undefined, undefined, idEstoque, tipo === TipoMovimentacao.ENTRADA ? false : true, true);
      setProdutos(resProdutos.dados || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingProdutos(false);
    }
  }

  async function carregarLotesDisponiveis(idEstoque: number, idProduto: number) {
    try {
      setLoadingLotes(true);
      const res = await saldoEstoqueService.listarLotesDisponiveis(idEstoque, idProduto);
      setLotesDisponiveis(res);
    } catch (error) {
      console.error('Erro ao buscar lotes', error);
    } finally {
      setLoadingLotes(false);
    }
  }

  const handleLoteChange = (idLote: string) => {
    setLoteId(idLote);
    const info = lotesDisponiveis.find(l => String(l.lote_id) === idLote);
    setLoteSelecionadoInfo(info || null);

    const qtdClean = parseNumber(quantidade);
    if (info && qtdClean > info.quantidade_disponivel) {
      setQuantidade(info.quantidade_disponivel);
      toast.error(`Quantidade ajustada para o máximo do novo lote (${info.quantidade_disponivel}).`);
    }
  };

  const resetarFormulario = () => {
    setEstoqueOrigemId('');
    setEstoqueDestinoId('');
    setSetorId('');
    setFornecedorId('');
    setNumeroNotaFiscal('');
    setProdutoId('');
    setQuantidade('');
    setValorUnitario('');
    setNumeroLote('');
    setDataValidade('');
    setLoteId('');
    setLoteSelecionadoInfo(null);
    setDoseSolicitada('');
    setTipoDosagemId('');
    setItens([]);
    setErro('');
    setIsCloseConfirmModalOpen(false);
  };

  const handleCloseAttempt = () => {
    setIsCloseConfirmModalOpen(true);
  };

  const handleAdicionarItem = () => {
    const qtdClean = parseNumber(quantidade);
    const unitClean = parseNumber(valorUnitario);
    const doseClean = parseNumber(doseSolicitada);

    const produto = produtos.find(p => p.id === Number(produtoId));

    if (!produtoId || !produto) {
      setErro('Selecione um produto antes de adicionar.');
      return;
    }

    const exigeLote = produtoExigeLote(produto, categorias);

    if (qtdClean <= 0) {
      setErro('A quantidade deve ser maior que zero.');
      return;
    }
    if (tipo === TipoMovimentacao.ENTRADA && unitClean <= 0) {
      setErro('Informe um preço de aquisição maior que zero.');
      return;
    }

    if (tipo === TipoMovimentacao.SAIDA) {
      if (!estoqueOrigemId) {
        setErro('O campo Almoxarifado de Origem é obrigatório para Saídas.'); return;
      }
      if (!setorId) {
        setErro('O campo Setor Destinatário é obrigatório para Saídas.'); return;
      }
      if (exigeLote && !loteId) {
        setErro(mensagemLoteObrigatorio(produto.nome)); return;
      }
    }

    if (tipo === TipoMovimentacao.ENTRADA) {
      if (!estoqueDestinoId) {
        setErro('O campo Almoxarifado de Destino é obrigatório para Entradas.'); return;
      }
      if (!fornecedorId) {
        setErro('O campo Fornecedor é obrigatório para Entradas.'); return;
      }
      if (exigeLote) {
        if (!numeroLote) {
          setErro(mensagemLoteObrigatorio(produto.nome)); return;
        }
        if (!dataValidade) {
          setErro(mensagemLoteObrigatorio(produto.nome)); return;
        }
      }
    }

    if (tipo === TipoMovimentacao.TRANSFERENCIA) {
      if (!estoqueOrigemId) {
        setErro('Selecione o almoxarifado de origem.'); return;
      }
      if (!estoqueDestinoId) {
        setErro('Selecione o almoxarifado de destino.'); return;
      }
      if (exigeLote && !loteId) {
        setErro(mensagemLoteObrigatorio(produto.nome)); return;
      }
    }

    if (tipo === TipoMovimentacao.PERDA && exigeLote && !loteId) {
      setErro(mensagemLoteObrigatorio(produto.nome)); return;
    }

    if (loteSelecionadoInfo && qtdClean > loteSelecionadoInfo.quantidade_disponivel) {
      setErro(`A quantidade informada (${qtdClean}) excede o saldo do lote (${loteSelecionadoInfo.quantidade_disponivel}).`);
      return;
    }

    let loteInfoReq: LoteCreate | undefined = undefined;
    let numLoteDisplay = '';

    if (tipo === TipoMovimentacao.ENTRADA && numeroLote) {
      loteInfoReq = { numero_lote: numeroLote, data_validade: dataValidade };
      numLoteDisplay = numeroLote;
    }

    const dosagemSelecionada = produto.dosagens?.find((d: any) => d.tipo_dosagem_id === Number(tipoDosagemId));

    let unidadeItem = produto.unidade?.sigla || 'UN';

    if (dosagemSelecionada && dosagemSelecionada.tipo_dosagem?.nome) {
      unidadeItem = dosagemSelecionada.tipo_dosagem.nome;
    } else if (tipo !== TipoMovimentacao.ENTRADA) {
      unidadeItem = produto.unidade?.sigla || 'UN';
    }

    setItens([...itens, {
      id_temp: Math.random().toString(36).substring(2, 9),
      produto_id: produto.id,
      produto_nome: produto.nome,
      produto_unidade: unidadeItem,
      valor_unitario: unitClean,
      valor_total: unitClean * qtdClean,
      quantidade: qtdClean,
      estoque_origem_id: (tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA) ? Number(estoqueOrigemId) : undefined,
      estoque_destino_id: (tipo === TipoMovimentacao.ENTRADA || tipo === TipoMovimentacao.TRANSFERENCIA) ? Number(estoqueDestinoId) : undefined,
      lote_info: loteInfoReq,
      lote_id: loteId ? Number(loteId) : undefined,
      numero_lote_display: loteSelecionadoInfo ? loteSelecionadoInfo.numero_lote : numLoteDisplay,
      tipo_dosagem_id: tipoDosagemId ? Number(tipoDosagemId) : undefined,
      dose_solicitada: doseSolicitada ? doseClean : undefined,
      tipo_dosagem_nome: dosagemSelecionada?.tipo_dosagem?.nome,
    }]);

    setProdutoId('');
    setQuantidade('');
    setNumeroLote('');
    setDataValidade('');
    setLoteId('');
    setLoteSelecionadoInfo(null);
    setDoseSolicitada('');
    setTipoDosagemId('');
    setErro('');
  };

  const handleRemoverItem = (id_temp: string) => {
    setItens(itens.filter(i => i.id_temp !== id_temp));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (itens.length === 0) { setErro('Adicione pelo menos um item.'); return; }
    setIsConfirmModalOpen(true);
  };

  const executarSalvar = async () => {
    if (!movimentacao) return;

    try {
      setLoadingForm(true);

      const itensFormatados: MovimentacaoEstoqueItemUpdate[] = itens.map(i => {
        const item: any = {
          produto_id: i.produto_id,
          quantidade: Number(i.quantidade),
          valor_unitario: tipo === TipoMovimentacao.ENTRADA ? Number(i.valor_unitario) : undefined,
        };

        if (i.id) item.id = i.id;
        if (i.lote_id) item.lote_id = Number(i.lote_id);
        if (i.estoque_origem_id) item.estoque_origem_id = Number(i.estoque_origem_id);
        if (i.estoque_destino_id) item.estoque_destino_id = Number(i.estoque_destino_id);
        if (i.tipo_dosagem_id) item.tipo_dosagem_id = Number(i.tipo_dosagem_id);
        if (i.dose_solicitada) item.dose_solicitada = Number(i.dose_solicitada);

        if (i.lote_info && i.lote_info.numero_lote) {
          item.lote_info = {
            numero_lote: i.lote_info.numero_lote,
            data_validade: i.lote_info.data_validade,
          };
        }

        return item;
      });

      const payload: any = {
        data_movimentacao: new Date(dataMovimentacao).toISOString(),
        itens: itensFormatados,
      };

      if (tipo === TipoMovimentacao.SAIDA && setorId) payload.setor_id = Number(setorId);

      if (tipo === TipoMovimentacao.ENTRADA) {
        if (fornecedorId) payload.fornecedor_id = Number(fornecedorId);
        if (numeroNotaFiscal) payload.numero_nota_fiscal = numeroNotaFiscal;
      }

      if (movimentacao.codigo_pedido) payload.codigo_pedido = movimentacao.codigo_pedido;
      if (movimentacao.internacao_id) payload.internacao_id = movimentacao.internacao_id;
      if (movimentacao.atendimento_id) payload.atendimento_id = movimentacao.atendimento_id;

      const res = await movimentacaoService.update(movimentacao.id, payload);

      setDadosParaEspelho({
        tipo: res.tipo,
        dataMovimentacao: res.data_movimentacao,
        codigoPedido: res.codigo_pedido,
        numeroNotaFiscal: res.numero_nota_fiscal,
        nomeFornecedor: res.fornecedor?.razao_social,
        nomeSetor: res.setor?.nome,
        nomeEstoqueOrigem: res.itens[0]?.estoque_origem?.nome,
        nomeEstoqueDestino: res.itens[0]?.estoque_destino?.nome,
        atendimento_id: res.atendimento_id,
        atendimento: res.atendimento,
        internacao_id: res.internacao_id,
        internacao: res.internacao,
        prescricao_id: res.prescricao_id,
        prescricao: res.prescricao,
        itens: res.itens.map((i: any) => {
          const itemOriginal = itens.find(io =>
            (io.id && io.id === i.id) ||
            (!io.id && io.produto_id === i.produto_id && io.quantidade === i.quantidade)
          );

          return {
            ...i,
            produto_nome: i.produto?.nome || '',
            produto_unidade: itemOriginal?.produto_unidade || i.produto?.unidade?.sigla || '',
            numero_lote_display: i.lote?.numero_lote || '',
            dose_solicitada: itemOriginal?.dose_solicitada,
            tipo_dosagem_nome: itemOriginal?.tipo_dosagem_nome,
          };
        }),
        totalItens: res.itens.length,
        totalQtd: res.itens.reduce((acc: number, i: any) => acc + parseNumber(i.quantidade), 0),
        valorTotalGeral: res.itens.reduce((acc: number, i: any) => {
          const valor = i.valor_total !== undefined
            ? parseNumber(i.valor_total)
            : (parseNumber(i.quantidade) * parseNumber(i.valor_unitario || 0));
          return acc + valor;
        }, 0),
      });

      toast.success('Movimentação atualizada com sucesso!');
      setIsConfirmModalOpen(false);
      setIsEspelhoOpen(true);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      let msgErro = 'Erro ao salvar a movimentação.';
      if (axiosError.response?.data?.detail) {
        const detail = axiosError.response.data.detail;
        msgErro = typeof detail === 'string' ? detail : JSON.stringify(detail);
      }
      setErro(msgErro);
      setIsConfirmModalOpen(false);
    } finally {
      setLoadingForm(false);
    }
  };

  const produtoSelecionado = produtos.find(p => p.id === Number(produtoId));
  const exigeLoteSelecionado = produtoExigeLote(produtoSelecionado, categorias);
  const possuiDosagens = produtoSelecionado && produtoSelecionado.dosagens && produtoSelecionado.dosagens.length > 0 && tipo !== TipoMovimentacao.ENTRADA;

  if (!isOpen || !movimentacao) return null;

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
        zIndex={60}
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
          maxW="5xl"
          overflow="hidden"
          maxH={{ base: '95vh', sm: '90vh' }}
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
                EDIÇÃO DE MOVIMENTAÇÃO • MEDDOCS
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
                Editar Movimentação:{' '}
                <Text as="span" fontFamily="mono" fontSize="lg" fontVariantNumeric="tabular-nums">
                  {movimentacao.codigo_pedido}
                </Text>
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Ajuste de itens e quantidades da movimentação ({tipo})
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
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          <Flex direction={{ base: 'column', md: 'row' }} flex="1" overflow="hidden" minH={0}>
            {/* COLUNA ESQUERDA */}
            <Box
              w={{ base: 'full', md: '41.6667%' }}
              p={{ base: 4, sm: 6 }}
              borderBottomWidth={{ base: '1px', md: '0' }}
              borderRightWidth={{ base: '0', md: '1px' }}
              borderColor={swissBorder}
              overflowY="auto"
            >
              <Stack gap={5}>
                <Box ref={erroRef}>
                  {erro && (
                    <HStack
                      px={3.5}
                      py={2.5}
                      bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                      color={{ base: 'rose.700', _dark: 'rose.300' }}
                      borderWidth="1px"
                      borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                      borderLeftWidth="3px"
                      borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                      rounded="sm"
                      fontSize="xs"
                      gap={2.5}
                    >
                      <Box flexShrink={0}>
                        <Icon icon="lucide:alert-circle" width={15} height={15} />
                      </Box>
                      <Text fontWeight="500">{erro}</Text>
                    </HStack>
                  )}
                </Box>

                <Stack
                  p={4}
                  rounded="sm"
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  gap={4}
                >
                  <Flex align="center" justify="space-between" pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                    <Box>
                      <Text
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgPrimary}
                      >
                        01 / Dados da Operação
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted}>
                        Cabeçalho da movimentação
                      </Text>
                    </Box>
                    <Badge
                      px={2}
                      py={0.5}
                      rounded="xs"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.06em"
                      bg={swissSurface}
                      color={swissAccent}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      textTransform="uppercase"
                    >
                      {tipo}
                    </Badge>
                  </Flex>

                  {(tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA) && (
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
                        Almoxarifado de Origem (Retirada) <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:warehouse" width={15} height={15} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: '', label: "Selecione a origem..." }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={[String((estoqueOrigemId) ?? '')]} onValueChange={(details) => setEstoqueOrigemId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={9} pr={8} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                  <Select.ValueText placeholder="Selecione a origem..." truncate />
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
                  )}

                  {(tipo === TipoMovimentacao.ENTRADA || tipo === TipoMovimentacao.TRANSFERENCIA) && (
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
                        Almoxarifado de Destino (Entrada) <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:warehouse" width={15} height={15} />
                        </Box>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: '', label: "Selecione o destino..." }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                          return (
                            <Select.Root collection={_col2} value={[String((estoqueDestinoId) ?? '')]} onValueChange={(details) => setEstoqueDestinoId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={9} pr={8} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                  <Select.ValueText placeholder="Selecione o destino..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col2.items.map((item) => (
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
                  )}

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
                      Data e Hora <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                        <Icon icon="lucide:calendar-clock" width={15} height={15} />
                      </Box>
                      <Input
                        type="datetime-local"
                        value={dataMovimentacao}
                        onChange={(e) => setDataMovimentacao(e.target.value)}
                        pl={9}
                        pr={3}
                        h="38px"
                        fontSize="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        rounded="sm"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        color={swissFgPrimary}
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                      />
                    </Box>
                  </Box>

                  {tipo === TipoMovimentacao.ENTRADA && (
                    <>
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
                          Fornecedor <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                            <Icon icon="lucide:truck" width={15} height={15} />
                          </Box>
                          {(() => {
                            const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...fornecedores.map((f) => ({ value: String(f.id), label: String(f.razao_social) }))] });
                            return (
                              <Select.Root collection={_col3} value={[String((fornecedorId) ?? '')]} onValueChange={(details) => setFornecedorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl={9} pr={8} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                    <Select.ValueText placeholder="Selecione..." truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2000}>
                                    <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                      {_col3.items.map((item) => (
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
                          Nota Fiscal (NF)
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                            <Icon icon="lucide:receipt" width={15} height={15} />
                          </Box>
                          <Input
                            type="text"
                            value={numeroNotaFiscal}
                            onChange={(e) => setNumeroNotaFiscal(e.target.value)}
                            pl={9}
                            pr={3}
                            h="38px"
                            fontSize="sm"
                            fontFamily="mono"
                            rounded="sm"
                            borderColor={swissBorder}
                            bg={swissSurface}
                            color={swissFgPrimary}
                            _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                            placeholder="Opcional"
                          />
                        </Box>
                      </Box>
                    </>
                  )}

                  {tipo === TipoMovimentacao.SAIDA && (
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
                        Setor Destinatário <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:building-2" width={15} height={15} />
                        </Box>
                        {(() => {
                          const _col4 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...setores.map((s) => ({ value: String(s.id), label: String(s.nome) }))] });
                          return (
                            <Select.Root collection={_col4} value={[String((setorId) ?? '')]} onValueChange={(details) => setSetorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={9} pr={8} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                  <Select.ValueText placeholder="Selecione..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col4.items.map((item) => (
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
                  )}
                </Stack>

                {/* SEÇÃO: ADICIONAR NOVO ITEM */}
                <Stack
                  p={4}
                  rounded="sm"
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  gap={4}
                >
                  <Box pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                    <Text
                      fontSize="11px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgPrimary}
                    >
                      02 / Adicionar Novo Item
                    </Text>
                    <Text fontSize="11px" color={swissFgMuted}>
                      Incluir item na movimentação
                    </Text>
                  </Box>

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
                      Produto / Material <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    {!produtoId ? (
                      <BuscadorAutocomplete
                        items={produtos}
                        placeholder={loadingProdutos ? 'Carregando itens...' : 'Buscar produto pelo nome...'}
                        onSelect={(id) => setProdutoId(id)}
                        renderItem={(p) => `${p.nome} (${p.unidade?.sigla || 'UN'})`}
                      />
                    ) : (
                      <Flex
                        p={3}
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        borderLeftWidth="3px"
                        borderLeftColor={swissAccent}
                        rounded="sm"
                        align="center"
                        justify="space-between"
                      >
                        <HStack gap={2.5} overflow="hidden">
                          <Box minW={0}>
                            <HStack gap={2}>
                              <Text fontSize="xs" fontWeight="600" color={swissFgPrimary} truncate>
                                {produtos.find(p => p.id === Number(produtoId))?.nome}
                              </Text>
                              {exigeLoteSelecionado && (
                                <Badge
                                  px={1.5}
                                  py={0.5}
                                  bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.35)' }}
                                  color={swissAccent}
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  rounded="xs"
                                  borderWidth="1px"
                                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                  flexShrink={0}
                                  textTransform="uppercase"
                                  title="A categoria deste produto exige controle de lote e validade"
                                >
                                  Controla lote
                                </Badge>
                              )}
                            </HStack>
                            <HStack fontSize="11px" fontFamily="mono" fontWeight="600" color={swissFgMuted} gap={1} mt={0.5}>
                              <Icon icon="lucide:tag" width={11} height={11} />
                              <Text as="span">{produtos.find(p => p.id === Number(produtoId))?.unidade?.sigla}</Text>
                            </HStack>
                          </Box>
                        </HStack>
                        <IconButton
                          type="button"
                          aria-label="Trocar Produto"
                          title="Trocar Produto"
                          variant="ghost"
                          size="xs"
                          h="26px"
                          w="26px"
                          rounded="sm"
                          color={swissFgMuted}
                          cursor="pointer"
                          _hover={{
                            color: { base: 'rose.600', _dark: 'rose.400' },
                            bg: swissSubtle,
                          }}
                          onClick={() => setProdutoId('')}
                        >
                          <Icon icon="lucide:x" width={14} height={14} />
                        </IconButton>
                      </Flex>
                    )}
                  </Box>

                  {possuiDosagens && (
                    <Grid templateColumns="repeat(2, 1fr)" gap={3}>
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
                          Dose Solicitada
                        </chakra.label>
                        <Input
                          type="number"
                          step="any"
                          value={doseSolicitada}
                          onChange={(e) => setDoseSolicitada(e.target.value)}
                          px={3}
                          h="38px"
                          fontSize="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          color={swissFgPrimary}
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                          placeholder="Ex: 1000"
                        />
                      </Box>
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
                          Unidade da Dosagem <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        {(() => {
                          const _col5 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...produtoSelecionado.dosagens.map((d: any) => ({ value: String(d.tipo_dosagem_id), label: `${d.tipo_dosagem?.nome}(Fator: ${d.fator_conversao})` }))] });
                          return (
                            <Select.Root collection={_col5} value={[String((tipoDosagemId) ?? '')]} onValueChange={(details) => setTipoDosagemId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger px={3} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                  <Select.ValueText placeholder="Selecione..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col5.items.map((item) => (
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
                    </Grid>
                  )}

                  {tipo === TipoMovimentacao.ENTRADA && (
                    <Grid
                      templateColumns="repeat(2, 1fr)"
                      gap={3}
                      bg={swissSurface}
                      p={3.5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      borderLeftWidth="3px"
                      borderLeftColor={swissAccent}
                    >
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
                          Lote {exigeLoteSelecionado ? <Box as="span" color={swissAccent}>*</Box> : '(Opcional)'}
                        </chakra.label>
                        <Input
                          type="text"
                          value={numeroLote}
                          onChange={(e) => setNumeroLote(e.target.value.toUpperCase())}
                          px={3}
                          h="38px"
                          fontSize="sm"
                          fontFamily="mono"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          color={swissFgPrimary}
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                          placeholder="EX: L123"
                        />
                      </Box>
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
                          Validade {exigeLoteSelecionado ? <Box as="span" color={swissAccent}>*</Box> : '(Opcional)'}
                        </chakra.label>
                        <Input
                          type="date"
                          value={dataValidade}
                          onChange={(e) => setDataValidade(e.target.value)}
                          disabled={!numeroLote && !exigeLoteSelecionado}
                          px={3}
                          h="38px"
                          fontSize="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          color={swissFgPrimary}
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                          _disabled={{ opacity: 0.5, bg: swissSubtle }}
                        />
                      </Box>
                    </Grid>
                  )}

                  {(tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA || tipo === TipoMovimentacao.PERDA) && (
                    <Box
                      bg={swissSurface}
                      p={3.5}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      borderLeftWidth="3px"
                      borderLeftColor={{ base: 'amber.500', _dark: 'amber.400' }}
                    >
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
                        Lote de Origem {exigeLoteSelecionado ? <Box as="span" color={swissAccent}>*</Box> : '(Opcional)'}
                      </chakra.label>
                      {(() => {
                        const _col6 = createListCollection({ items: [{ value: '', label: String(loadingLotes ? 'Buscando lotes...' : 'Selecione o lote...') }, ...lotesDisponiveis.map((l: any) => { const dataVal = l.data_validade || l.lote?.data_validade; return { value: String(l.lote_id), label: `LOTE: ${l.numero_lote || l.lote?.numero_lote}${dataVal ? ` | VAL: ${new Date(dataVal.split('T')[0] + 'T00:00:00').toLocaleDateString('pt-BR')}` : ''}${' '}(Saldo: ${Number(l.quantidade_disponivel).toLocaleString('pt-BR', { maximumFractionDigits: 2 })})` }; })] });
                        return (
                          <Select.Root collection={_col6} value={[String((loteId) ?? '')]} onValueChange={(details) => handleLoteChange((details.value[0] ?? ''))} disabled={loadingLotes || !produtoId} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger px={3} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                <Select.ValueText placeholder={String(loadingLotes ? 'Buscando lotes...' : 'Selecione o lote...')} truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col6.items.map((item) => (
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
                  )}

                  <Grid templateColumns="repeat(2, 1fr)" gap={3}>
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
                        Quantidade <Box as="span" color={swissAccent}>*</Box>
                        {possuiDosagens && doseSolicitada && (
                          <Text as="span" color={swissAccent} ml={1} fontSize="10px">
                            (Calculada)
                          </Text>
                        )}
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:hash" width={15} height={15} />
                        </Box>
                        <Input
                          type="number"
                          step="any"
                          value={quantidade}
                          onChange={(e) => {
                            const valStr = e.target.value;
                            const valNum = parseNumber(valStr);
                            if (loteSelecionadoInfo && valNum > loteSelecionadoInfo.quantidade_disponivel) {
                              setQuantidade(loteSelecionadoInfo.quantidade_disponivel);
                              toast.error(`Quantidade máxima deste lote é ${loteSelecionadoInfo.quantidade_disponivel}`);
                            } else {
                              setQuantidade(valStr);
                            }
                          }}
                          pl={9}
                          pr={3}
                          h="38px"
                          fontSize="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          rounded="sm"
                          borderColor={swissBorder}
                          bg={possuiDosagens && doseSolicitada ? swissSubtle : swissSurface}
                          color={swissFgPrimary}
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                          placeholder="0.00"
                        />
                      </Box>
                    </Box>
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
                        {tipo === TipoMovimentacao.ENTRADA ? (
                          <>
                            Preço de aquisição <Box as="span" color={swissAccent}>*</Box>
                          </>
                        ) : (
                          'Custo atual'
                        )}
                      </chakra.label>
                      {tipo === TipoMovimentacao.ENTRADA ? (
                        <Box position="relative">
                          <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                            <Icon icon="lucide:dollar-sign" width={15} height={15} />
                          </Box>
                          <Input
                            type="number"
                            min="0.000001"
                            step="0.000001"
                            value={valorUnitario}
                            onChange={(e) => setValorUnitario(e.target.value)}
                            pl={9}
                            pr={3}
                            h="38px"
                            fontSize="sm"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            rounded="sm"
                            borderColor={swissBorder}
                            bg={swissSurface}
                            color={swissFgPrimary}
                            _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                            placeholder="0,00"
                          />
                        </Box>
                      ) : (
                        <Flex
                          w="full"
                          h="38px"
                          px={3}
                          align="center"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          rounded="sm"
                          fontSize="sm"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          bg={swissSubtle}
                          color={swissFgSecondary}
                          fontWeight="600"
                        >
                          {formatarMoeda(valorUnitario)}
                        </Flex>
                      )}
                    </Box>
                  </Grid>

                  <Button
                    type="button"
                    onClick={handleAdicionarItem}
                    w="full"
                    h="36px"
                    bg={swissSurface}
                    color={swissAccent}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.300', _dark: 'brand.700' }}
                    rounded="sm"
                    fontSize="xs"
                    fontWeight="600"
                    cursor="pointer"
                    _hover={{ bg: swissInk, color: 'white', borderColor: swissInk }}
                  >
                    <HStack gap={1.5}>
                      <Icon icon="lucide:package-plus" width={14} height={14} />
                      <Text as="span">Adicionar Item</Text>
                    </HStack>
                  </Button>
                </Stack>
              </Stack>
            </Box>

            {/* COLUNA DIREITA: LISTA DE ITENS */}
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.3333%' }}
              p={{ base: 4, sm: 6 }}
              bg={swissSubtle}
              overflow="hidden"
              minH={{ base: '300px', md: 0 }}
            >
              <Flex justify="space-between" align="center" mb={4} pb={3} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
                <Text
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgPrimary}
                >
                  03 / Lista de Itens (Edição)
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
                  {itens.length} {itens.length === 1 ? 'item' : 'itens'}
                </Badge>
              </Flex>

              <Box
                flex="1"
                overflowY="auto"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                rounded="sm"
              >
                {itens.length === 0 ? (
                  <VStack justify="center" align="center" h="full" color={swissFgMuted} p={8} textAlign="center" gap={1}>
                    <Flex
                      w={11}
                      h={11}
                      rounded="sm"
                      bg={swissSubtle}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      align="center"
                      justify="center"
                      mb={2}
                      color={swissFgMuted}
                    >
                      <Icon icon="lucide:box" width={20} height={20} />
                    </Flex>
                    <Text fontSize="sm" fontWeight="600" color={swissFgSecondary}>
                      Nenhum item na lista
                    </Text>
                    <Text fontSize="xs" color={swissFgMuted}>
                      Adicione produtos ou verifique a carga inicial.
                    </Text>
                  </VStack>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                    {itens.map((item, index) => (
                      <Stack
                        key={item.id_temp}
                        p={{ base: 3.5, sm: 4 }}
                        gap={2.5}
                        _hover={{ bg: swissSubtle }}
                        transition="background 0.15s"
                      >
                        <Flex justify="space-between" align="flex-start">
                          <Box flex="1" minW={0} pr={2}>
                            <HStack gap={2}>
                              <Text fontWeight="600" color={swissFgPrimary} fontSize="sm" truncate>
                                {item.produto_nome}
                              </Text>
                              {item.id && (
                                <Badge
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  bg={swissSubtle}
                                  color={swissFgMuted}
                                  px={1.5}
                                  py={0.5}
                                  rounded="xs"
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  textTransform="uppercase"
                                >
                                  Original
                                </Badge>
                              )}
                            </HStack>
                            <HStack fontSize="xs" color={swissFgMuted} mt={1} gap={2}>
                              {item.numero_lote_display && (
                                <Badge
                                  color={swissAccent}
                                  bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.35)' }}
                                  borderWidth="1px"
                                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                  px={1.5}
                                  py={0.5}
                                  rounded="xs"
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  fontVariantNumeric="tabular-nums"
                                  textTransform="none"
                                >
                                  Lote: {item.numero_lote_display}
                                </Badge>
                              )}
                              <Text as="span" fontSize="11px" fontFamily="mono">
                                UNI: <Text as="strong" color={swissFgSecondary}>{item.produto_unidade}</Text>
                              </Text>
                            </HStack>
                          </Box>
                          <IconButton
                            type="button"
                            aria-label="Remover item"
                            variant="ghost"
                            size="xs"
                            h="26px"
                            w="26px"
                            color={swissFgMuted}
                            cursor="pointer"
                            _hover={{
                              color: { base: 'rose.600', _dark: 'rose.400' },
                              bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' },
                            }}
                            rounded="sm"
                            onClick={() => handleRemoverItem(item.id_temp)}
                          >
                            <Icon icon="lucide:trash-2" width={14} height={14} />
                          </IconButton>
                        </Flex>

                        <Flex
                          align="center"
                          gap={4}
                          justify="space-between"
                          bg={swissSubtle}
                          p={2.5}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                        >
                          <HStack gap={2}>
                            <chakra.label
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                              color={swissFgMuted}
                            >
                              Qtd:
                            </chakra.label>
                            <Input
                              type="number"
                              step="any"
                              value={item.quantidade}
                              onChange={(e) => {
                                const val = parseNumber(e.target.value);
                                const newItens = [...itens];
                                newItens[index].quantidade = val;
                                newItens[index].valor_total = val * newItens[index].valor_unitario;
                                setItens(newItens);
                              }}
                              w={24}
                              px={2.5}
                              h="32px"
                              borderColor={swissBorder}
                              rounded="sm"
                              bg={swissSurface}
                              color={swissFgPrimary}
                              fontSize="xs"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontWeight="700"
                              _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                            />
                          </HStack>
                          <HStack gap={3} textAlign="right">
                            {tipo === TipoMovimentacao.ENTRADA && (
                              <Input
                                aria-label="Preço de aquisição"
                                type="number"
                                min="0.000001"
                                step="0.000001"
                                value={item.valor_unitario}
                                onChange={(e) => {
                                  const value = parseNumber(e.target.value);
                                  const newItens = [...itens];
                                  newItens[index].valor_unitario = value;
                                  newItens[index].valor_total = value * newItens[index].quantidade;
                                  setItens(newItens);
                                }}
                                w={28}
                                rounded="sm"
                                borderColor={swissBorder}
                                bg={swissSurface}
                                color={swissFgPrimary}
                                px={2.5}
                                h="32px"
                                textAlign="right"
                                fontSize="xs"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                fontWeight="700"
                                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                              />
                            )}
                            <Box>
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                letterSpacing="0.08em"
                                color={swissFgMuted}
                              >
                                Subtotal
                              </Text>
                              <Text
                                fontSize="xs"
                                fontWeight="700"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                color={swissFgPrimary}
                              >
                                {formatarMoeda(item.valor_total)}
                              </Text>
                            </Box>
                          </HStack>
                        </Flex>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </Box>
            </Flex>
          </Flex>

          {/* RODAPÉ EDITORIAL */}
          <Flex
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            align="center"
            justify="space-between"
            gap={3}
            flexShrink={0}
          >
            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
              * Campos obrigatórios
            </Text>
            <HStack gap={2}>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                h="36px"
                px={4}
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgSecondary}
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                rounded="sm"
                fontWeight="600"
                fontSize="xs"
                cursor="pointer"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={loadingForm || itens.length === 0}
                h="36px"
                px={5}
                color="white"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                rounded="sm"
                cursor="pointer"
                bg={loadingForm || itens.length === 0 ? { base: 'slate.300', _dark: 'slate.700' } : swissInk}
                _hover={loadingForm || itens.length === 0 ? undefined : { bg: swissInkHover }}
                _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
              >
                {loadingForm ? (
                  'Salvando...'
                ) : (
                  <HStack gap={1.5}>
                    <Icon icon="lucide:check" width={14} height={14} />
                    <Text as="span">Atualizar Movimentação</Text>
                  </HStack>
                )}
              </Button>
            </HStack>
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
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirmar Atualização"
        onConfirm={executarSalvar}
        isLoading={loadingForm}
        confirmText="Sim, Atualizar"
        cancelText="Voltar"
        confirmButtonColor="bg-amber-600 hover:bg-amber-700"
      >
        <Stack gap={3}>
          <HStack gap={2} color="amber.600" fontWeight="bold" fontSize="xs" justify="center">
            <Icon icon="lucide:alert-triangle" width={16} height={16} />
            <Text as="span">Atenção</Text>
          </HStack>
          <Text>
            Tem certeza que deseja atualizar esta movimentação? Isso afetará os saldos de estoque atuais baseados nas novas quantidades e itens.
          </Text>
          <Text fontSize="xs" color="fg.muted" mt={2}>
            Os itens removidos da lista serão estornados no estoque.
          </Text>
        </Stack>
      </InfoModal>

      <InfoModal
        isOpen={isCloseConfirmModalOpen}
        onClose={() => setIsCloseConfirmModalOpen(false)}
        title="Sair sem Salvar?"
        confirmText="Sim, Sair e Descartar"
        cancelText="Continuar Editando"
        confirmButtonColor="bg-rose-600 hover:bg-rose-700"
        onConfirm={() => {
          setIsCloseConfirmModalOpen(false);
          onClose();
        }}
      >
        <Stack gap={3}>
          <Text fontSize="sm" fontWeight="medium" color="fg.muted">
            Todas as alterações realizadas nesta edição serão perdidas. Tem certeza que deseja fechar o formulário?
          </Text>
        </Stack>
      </InfoModal>
    </>
  );
}
