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
        produto_unidade: item.produto?.unidade_dispensacao?.sigla || item.produto?.unidade?.sigla || 'UN',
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
        let valor = 0;
        if (tipo === TipoMovimentacao.ENTRADA) {
          valor = prod.valor_unitario || 0;
        } else {
          if (prod.valor_dispensacao && prod.valor_dispensacao > 0) {
            valor = prod.valor_dispensacao;
          } else {
            const fator = Number(prod.fator_conversao) || 1;
            valor = (prod.valor_unitario || 0) / fator;
          }
        }
        setValorUnitario(valor);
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
      unidadeItem = produto.unidade_dispensacao?.sigla || produto.unidade?.sigla || 'UN';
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
            produto_unidade: itemOriginal?.produto_unidade || i.produto?.unidade_dispensacao?.sigla || i.produto?.unidade?.sigla || '',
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

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={60}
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
          maxW="5xl"
          overflow="hidden"
          maxH={{ base: '95vh', sm: '90vh' }}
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
                <Icon icon="lucide:arrow-right-left" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Editar Movimentação: {movimentacao.codigo_pedido}
                </Heading>
                <Text fontSize="xs" color="fg.muted">
                  Ajuste de itens e quantidades da movimentação ({tipo})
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
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          <Flex direction={{ base: 'column', md: 'row' }} flex="1" overflow="hidden" minH={0}>
            {/* COLUNA ESQUERDA */}
            <Box
              w={{ base: 'full', md: '41.6667%' }}
              p={{ base: 4, sm: 6 }}
              borderBottomWidth={{ base: '1px', md: '0' }}
              borderRightWidth={{ base: '0', md: '1px' }}
              borderColor="border.subtle"
              overflowY="auto"
            >
              <Stack gap={5}>
                <Box ref={erroRef}>
                  {erro && (
                    <Flex
                      p={3.5}
                      bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' }}
                      color={{ base: 'rose.600', _dark: 'rose.400' }}
                      borderWidth="1px"
                      borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.5)' }}
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="semibold"
                      align="center"
                      gap={2}
                    >
                      <Box flexShrink={0}>
                        <Icon icon="lucide:alert-circle" width={16} height={16} />
                      </Box>
                      <Text as="span">{erro}</Text>
                    </Flex>
                  )}
                </Box>

                <Stack
                  p={5}
                  rounded="2xl"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={4}
                >
                  <Flex align="center" justify="space-between" pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <HStack gap={2.5}>
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:file-spreadsheet" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          Dados da Operação
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Cabeçalho da movimentação
                        </Text>
                      </Box>
                    </HStack>
                    <Badge
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.3)' }}
                      color={{ base: 'amber.700', _dark: 'amber.300' }}
                      textTransform="none"
                    >
                      {tipo}
                    </Badge>
                  </Flex>

                  {(tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA) && (
                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Almoxarifado de Origem (Retirada) <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:warehouse" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: '', label: "Selecione a origem..." }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={[String((estoqueOrigemId) ?? '')]} onValueChange={(details) => setEstoqueOrigemId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione a origem..." truncate />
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
                  )}

                  {(tipo === TipoMovimentacao.ENTRADA || tipo === TipoMovimentacao.TRANSFERENCIA) && (
                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Almoxarifado de Destino (Entrada) <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:warehouse" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: '', label: "Selecione o destino..." }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                          return (
                            <Select.Root collection={_col2} value={[String((estoqueDestinoId) ?? '')]} onValueChange={(details) => setEstoqueDestinoId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione o destino..." truncate />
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
                  )}

                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Data e Hora <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                        <Icon icon="lucide:calendar-clock" width={16} height={16} />
                      </Box>
                      <Input
                        type="datetime-local"
                        value={dataMovimentacao}
                        onChange={(e) => setDataMovimentacao(e.target.value)}
                        pl={10}
                        pr={3.5}
                        py={2.5}
                        h="auto"
                        fontSize="sm"
                        rounded="xl"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.primary"
                        _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                      />
                    </Box>
                  </Box>

                  {tipo === TipoMovimentacao.ENTRADA && (
                    <>
                      <Box>
                        <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Fornecedor <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                            <Icon icon="lucide:truck" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...fornecedores.map((f) => ({ value: String(f.id), label: String(f.razao_social) }))] });
                            return (
                              <Select.Root collection={_col3} value={[String((fornecedorId) ?? '')]} onValueChange={(details) => setFornecedorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                    <Select.ValueText placeholder="Selecione..." truncate />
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
                        <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Nota Fiscal (NF)
                        </chakra.label>
                        <Box position="relative">
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                            <Icon icon="lucide:receipt" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={numeroNotaFiscal}
                            onChange={(e) => setNumeroNotaFiscal(e.target.value)}
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            h="auto"
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                            _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                            placeholder="Opcional"
                          />
                        </Box>
                      </Box>
                    </>
                  )}

                  {tipo === TipoMovimentacao.SAIDA && (
                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Setor Destinatário <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:building-2" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col4 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...setores.map((s) => ({ value: String(s.id), label: String(s.nome) }))] });
                          return (
                            <Select.Root collection={_col4} value={[String((setorId) ?? '')]} onValueChange={(details) => setSetorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                  <Select.ValueText placeholder="Selecione..." truncate />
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
                </Stack>

                {/* SEÇÃO: ADICIONAR NOVO ITEM */}
                <Stack
                  p={5}
                  rounded="2xl"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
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
                      <Icon icon="lucide:package" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Adicionar Novo Item
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Incluir item na movimentação
                      </Text>
                    </Box>
                  </HStack>

                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Produto / Material <Text as="span" color="rose.500">*</Text>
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
                        bg={{ base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(30, 58, 138, 0.2)' }}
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
                          >
                            <Icon icon="lucide:package" width={16} height={16} />
                          </Flex>
                          <Box minW={0}>
                            <HStack gap={2}>
                              <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                                {produtos.find(p => p.id === Number(produtoId))?.nome}
                              </Text>
                              {exigeLoteSelecionado && (
                                <Badge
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
                                  textTransform="none"
                                  title="A categoria deste produto exige controle de lote e validade"
                                >
                                  Controla lote
                                </Badge>
                              )}
                            </HStack>
                            <HStack fontSize="11px" fontWeight="semibold" color={{ base: 'brand.600', _dark: 'brand.400' }} gap={1}>
                              <Icon icon="lucide:tag" width={12} height={12} />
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
                          rounded="lg"
                          color="fg.muted"
                          _hover={{
                            color: 'rose.500',
                            bg: { base: 'white', _dark: 'slate.800' },
                          }}
                          onClick={() => setProdutoId('')}
                        >
                          <Icon icon="lucide:x" width={16} height={16} />
                        </IconButton>
                      </Flex>
                    )}
                  </Box>

                  {possuiDosagens && (
                    <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                      <Box>
                        <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Dose Solicitada
                        </chakra.label>
                        <Input
                          type="number"
                          step="any"
                          value={doseSolicitada}
                          onChange={(e) => setDoseSolicitada(e.target.value)}
                          px={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                          bg={{ base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 58, 138, 0.1)' }}
                          color="fg.primary"
                          _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                          placeholder="Ex: 1000"
                        />
                      </Box>
                      <Box>
                        <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Unidade da Dosagem <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        {(() => {
                          const _col5 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...produtoSelecionado.dosagens.map((d: any) => ({ value: String(d.tipo_dosagem_id), label: `${d.tipo_dosagem?.nome}(Fator: ${d.fator_conversao})` }))] });
                          return (
                            <Select.Root collection={_col5} value={[String((tipoDosagemId) ?? '')]} onValueChange={(details) => setTipoDosagemId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger px={3.5} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor={{ base: 'brand.200', _dark: 'brand.800' }} bg={{ base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 58, 138, 0.1)' }} color="fg.primary">
                                  <Select.ValueText placeholder="Selecione..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col5.items.map((item) => (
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
                    </Grid>
                  )}

                  {tipo === TipoMovimentacao.ENTRADA && (
                    <Grid
                      templateColumns="repeat(2, 1fr)"
                      gap={3}
                      bg={{ base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(30, 58, 138, 0.1)' }}
                      p={3.5}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    >
                      <Box>
                        <chakra.label display="block" fontSize="xs" fontWeight="semibold" color={{ base: 'brand.700', _dark: 'brand.400' }} mb={1.5}>
                          Lote {exigeLoteSelecionado ? <Text as="span" color="rose.500">*</Text> : '(Opcional)'}
                        </chakra.label>
                        <Input
                          type="text"
                          value={numeroLote}
                          onChange={(e) => setNumeroLote(e.target.value.toUpperCase())}
                          px={3}
                          py={2}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor={{ base: 'brand.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
                          bg="bg.surface"
                          color="fg.primary"
                          _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                          placeholder="EX: L123"
                        />
                      </Box>
                      <Box>
                        <chakra.label display="block" fontSize="xs" fontWeight="semibold" color={{ base: 'brand.700', _dark: 'brand.400' }} mb={1.5}>
                          Validade {exigeLoteSelecionado ? <Text as="span" color="rose.500">*</Text> : '(Opcional)'}
                        </chakra.label>
                        <Input
                          type="date"
                          value={dataValidade}
                          onChange={(e) => setDataValidade(e.target.value)}
                          disabled={!numeroLote && !exigeLoteSelecionado}
                          px={3}
                          py={2}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor={{ base: 'brand.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
                          bg="bg.surface"
                          color="fg.primary"
                          _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                          _disabled={{ opacity: 0.5 }}
                        />
                      </Box>
                    </Grid>
                  )}

                  {(tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA || tipo === TipoMovimentacao.PERDA) && (
                    <Box
                      bg={{ base: 'rgba(255, 251, 235, 0.7)', _dark: 'rgba(120, 53, 15, 0.1)' }}
                      p={3.5}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={{ base: 'amber.200', _dark: 'rgba(120, 53, 15, 0.3)' }}
                    >
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color={{ base: 'amber.800', _dark: 'amber.400' }} mb={1.5}>
                        Lote de Origem {exigeLoteSelecionado ? <Text as="span" color="rose.500">*</Text> : '(Opcional)'}
                      </chakra.label>
                      {(() => {
                        const _col6 = createListCollection({ items: [{ value: '', label: String(loadingLotes ? 'Buscando lotes...' : 'Selecione o lote...') }, ...lotesDisponiveis.map((l: any) => { const dataVal = l.data_validade || l.lote?.data_validade; return { value: String(l.lote_id), label: `LOTE: ${l.numero_lote || l.lote?.numero_lote}${dataVal ? ` | VAL: ${new Date(dataVal.split('T')[0] + 'T00:00:00').toLocaleDateString('pt-BR')}` : ''}${' '}(Saldo: ${Number(l.quantidade_disponivel).toLocaleString('pt-BR', { maximumFractionDigits: 2 })})` }; })] });
                        return (
                          <Select.Root collection={_col6} value={[String((loteId) ?? '')]} onValueChange={(details) => handleLoteChange((details.value[0] ?? ''))} disabled={loadingLotes || !produtoId} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger px={3} py={2} h="auto" fontSize="sm" rounded="xl" borderColor={{ base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' }} bg="bg.surface" color="fg.primary">
                                <Select.ValueText placeholder={String(loadingLotes ? 'Buscando lotes...' : 'Selecione o lote...')} truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col6.items.map((item) => (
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

                  <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Quantidade <Text as="span" color="rose.500">*</Text>
                        {possuiDosagens && doseSolicitada && (
                          <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }} ml={1} fontSize="11px">
                            (Calculada)
                          </Text>
                        )}
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:hash" width={16} height={16} />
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
                          pl={10}
                          pr={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg={possuiDosagens && doseSolicitada ? 'bg.subtle' : 'bg.surface'}
                          color="fg.primary"
                          _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                          placeholder="0.00"
                        />
                      </Box>
                    </Box>
                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        {tipo === TipoMovimentacao.ENTRADA ? (
                          <>
                            Preço de aquisição <Text as="span" color="rose.500">*</Text>
                          </>
                        ) : (
                          'Custo atual'
                        )}
                      </chakra.label>
                      {tipo === TipoMovimentacao.ENTRADA ? (
                        <Box position="relative">
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1}>
                            <Icon icon="lucide:dollar-sign" width={16} height={16} />
                          </Box>
                          <Input
                            type="number"
                            min="0.000001"
                            step="0.000001"
                            value={valorUnitario}
                            onChange={(e) => setValorUnitario(e.target.value)}
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            h="auto"
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                            _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                            placeholder="0,00"
                          />
                        </Box>
                      ) : (
                        <Box
                          w="full"
                          px={3.5}
                          py={2.5}
                          borderWidth="1px"
                          borderColor="border.subtle"
                          rounded="xl"
                          fontSize="sm"
                          bg={{ base: 'rgba(241, 245, 249, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
                          color="fg.secondary"
                          fontWeight="semibold"
                        >
                          {formatarMoeda(valorUnitario)}
                        </Box>
                      )}
                    </Box>
                  </Grid>

                  <Button
                    type="button"
                    onClick={handleAdicionarItem}
                    w="full"
                    py={2.5}
                    h="auto"
                    bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    _hover={{ bg: 'brand.600', color: 'white' }}
                    shadow="xs"
                  >
                    <HStack gap={2}>
                      <Icon icon="lucide:package-plus" width={16} height={16} />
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
              bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.4)' }}
              overflow="hidden"
              minH={{ base: '300px', md: 0 }}
            >
              <Flex justify="space-between" align="center" mb={4} pb={3} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
                <HStack gap={2}>
                  <Box color={{ base: 'amber.600', _dark: 'amber.400' }}>
                    <Icon icon="lucide:list-checks" width={20} height={20} />
                  </Box>
                  <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                    Lista de Itens (Edição)
                  </Heading>
                </HStack>
                <Badge
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.3)' }}
                  color={{ base: 'amber.700', _dark: 'amber.300' }}
                  textTransform="none"
                >
                  <HStack gap={1.5}>
                    <Box w={1.5} h={1.5} rounded="full" bg="amber.500" />
                    <Text as="span">
                      {itens.length} {itens.length === 1 ? 'item' : 'itens'}
                    </Text>
                  </HStack>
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
                  <VStack justify="center" align="center" h="full" color="fg.muted" p={8} textAlign="center" gap={1}>
                    <Flex w={14} h={14} rounded="2xl" bg="bg.subtle" align="center" justify="center" mb={2} color="fg.muted">
                      <Icon icon="lucide:box" width={28} height={28} />
                    </Flex>
                    <Text fontSize="sm" fontWeight="semibold" color="fg.secondary">
                      Nenhum item na lista
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      Adicione produtos ou verifique a carga inicial.
                    </Text>
                  </VStack>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor="border.subtle">
                    {itens.map((item, index) => (
                      <Stack
                        key={item.id_temp}
                        p={{ base: 3.5, sm: 4 }}
                        gap={2.5}
                        _hover={{ bg: { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                        transition="background 0.15s"
                      >
                        <Flex justify="space-between" align="flex-start">
                          <Box flex="1" minW={0} pr={2}>
                            <HStack gap={2}>
                              <Text fontWeight="semibold" color="fg.primary" fontSize="sm" truncate>
                                {item.produto_nome}
                              </Text>
                              {item.id && (
                                <Badge
                                  fontSize="10px"
                                  fontWeight="semibold"
                                  bg="bg.subtle"
                                  color="fg.muted"
                                  px={2}
                                  py={0.5}
                                  rounded="md"
                                  borderWidth="1px"
                                  borderColor="border.subtle"
                                  textTransform="none"
                                >
                                  Original
                                </Badge>
                              )}
                            </HStack>
                            <HStack fontSize="xs" color="fg.muted" mt={0.5} gap={2}>
                              {item.numero_lote_display && (
                                <Badge
                                  color={{ base: 'brand.700', _dark: 'brand.300' }}
                                  bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.4)' }}
                                  borderWidth="1px"
                                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                  px={2}
                                  py={0.5}
                                  rounded="md"
                                  fontSize="11px"
                                  fontWeight="semibold"
                                  textTransform="none"
                                >
                                  Lote: {item.numero_lote_display}
                                </Badge>
                              )}
                              <Text as="span">
                                Uni: <Text as="strong" color="fg.secondary">{item.produto_unidade}</Text>
                              </Text>
                            </HStack>
                          </Box>
                          <IconButton
                            type="button"
                            aria-label="Remover item"
                            variant="ghost"
                            size="xs"
                            color="fg.muted"
                            _hover={{
                              color: 'rose.600',
                              bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
                            }}
                            rounded="xl"
                            onClick={() => handleRemoverItem(item.id_temp)}
                          >
                            <Icon icon="lucide:trash-2" width={16} height={16} />
                          </IconButton>
                        </Flex>

                        <Flex
                          align="center"
                          gap={4}
                          justify="space-between"
                          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' }}
                          p={2.5}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <HStack gap={2}>
                            <chakra.label fontSize="xs" fontWeight="semibold" color="fg.muted">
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
                              py={1.5}
                              h="auto"
                              borderColor="border.subtle"
                              rounded="lg"
                              bg="bg.surface"
                              color="fg.primary"
                              fontSize="xs"
                              fontWeight="bold"
                              _focus={{ borderColor: 'brand.500' }}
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
                                rounded="lg"
                                borderColor="border.subtle"
                                bg="bg.surface"
                                color="fg.primary"
                                px={2.5}
                                py={1.5}
                                h="auto"
                                textAlign="right"
                                fontSize="xs"
                                fontWeight="bold"
                                _focus={{ borderColor: 'brand.500' }}
                              />
                            )}
                            <Box>
                              <Text fontSize="11px" color="fg.muted" fontWeight="semibold">
                                Subtotal
                              </Text>
                              <Text fontSize="xs" fontWeight="bold" color="fg.primary">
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

          {/* RODAPÉ */}
          <Flex
            px={6}
            py={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
            justify="flex-end"
            gap={3}
            flexShrink={0}
          >
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              px={4}
              py={2.5}
              h="auto"
              color="fg.secondary"
              _hover={{ bg: 'bg.muted' }}
              rounded="xl"
              fontWeight="semibold"
              fontSize="xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={loadingForm || itens.length === 0}
              px={5}
              py={2.5}
              h="auto"
              color="white"
              fontWeight="semibold"
              fontSize="xs"
              rounded="xl"
              shadow="sm"
              bg={loadingForm || itens.length === 0 ? { base: 'slate.300', _dark: 'slate.700' } : 'amber.600'}
              _hover={loadingForm || itens.length === 0 ? undefined : { bg: 'amber.700' }}
              _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
            >
              {loadingForm ? (
                'Salvando...'
              ) : (
                <HStack gap={2}>
                  <Icon icon="lucide:check" width={16} height={16} />
                  <Text as="span">Atualizar Movimentação</Text>
                </HStack>
              )}
            </Button>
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
