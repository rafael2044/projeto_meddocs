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
import { Can } from '@/components/Can';
import { AlmoxarifadoFormModal } from '@/components/almoxarifado/AlmoxarifadoFormModal';
import { SetorFormModal } from '@/components/setor/SetorFormModal';
import { FornecedorFormModal } from '@/components/fornecedor/FornecedorFormModal';
import { NotaFiscalFormModal } from '@/components/financeiro/NotaFiscalFormModal';
import { movimentacaoService } from '@/services/movimentacaoService';
import { produtoService } from '@/services/produtoService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { setorService } from '@/services/setorService';
import { fornecedorService } from '@/services/fornecedorService';
import { notaFiscalService } from '@/services/financeiroDocumentoService';
import { NotaFiscal } from '@/types/financeiro/financeiroDocumento';
import { useAuth } from '@/contexts/AuthContext';
import { estoqueService } from '@/services/estoqueService';
import { saldoEstoqueService } from '@/services/saldoEstoqueService';
import { unidadeMedidaService } from '@/services/unidadeMedidaService';
import { TipoEntradaMaterial, TipoMovimentacao, LoteCreate } from '@/types/estoque/estoque';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { UnidadeMedida } from '@/types/estoque/unidadeMedida';
import { produtoExigeLote, mensagemLoteObrigatorio } from '@/utils/categoriaRules';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface MovimentacaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ItemLocal {
  id_temp: string;
  produto_id: number;
  produto_nome: string;
  produto_unidade: string;
  quantidade: number;
  quantidade_exibicao?: number;
  equivalencia_texto?: string;
  valor_unitario: number;
  valor_total: number;
  estoque_origem_id?: number;
  estoque_destino_id?: number;
  lote_info?: LoteCreate;
  lote_id?: number;
  numero_lote_display?: string;
  data_validade_display?: string;
  unidade_entrada_id?: number;
  unidade_entrada_sigla?: string;
  quantidade_embalagem?: number;
  fator_conversao_entrada?: number;
  valor_embalagem?: number;
  tipo_dosagem_id?: number;
  dose_solicitada?: number;
  tipo_dosagem_nome?: string;
}

export function MovimentacaoFormModal({ isOpen, onClose, onSuccess }: MovimentacaoFormModalProps) {
  const { permissions, user } = useAuth();
  const podeConsultarNotasFiscais = user?.role_nome === 'ADMINISTRADOR' || permissions.includes('nota_fiscal:ler');
  const [tipo, setTipo] = useState<TipoMovimentacao>(TipoMovimentacao.ENTRADA);
  const [tipoEntrada, setTipoEntrada] = useState<TipoEntradaMaterial>(TipoEntradaMaterial.COMPRA);
  const [dataMovimentacao, setDataMovimentacao] = useState('');
  const [numeroNotaFiscal, setNumeroNotaFiscal] = useState('');
  const [notaFiscalId, setNotaFiscalId] = useState<number | string>('');
  const [setorId, setSetorId] = useState<number | string>('');
  const [fornecedorId, setFornecedorId] = useState<number | string>('');
  const [estoqueOrigemId, setEstoqueOrigemId] = useState<number | string>('');
  const [estoqueDestinoId, setEstoqueDestinoId] = useState<number | string>('');

  const [produtoId, setProdutoId] = useState<number | string>('');
  const [quantidade, setQuantidade] = useState<number | string>('');
  const [unidadeTransferencia, setUnidadeTransferencia] = useState<'ARMAZENAMENTO' | 'DISPENSACAO'>('ARMAZENAMENTO');
  const [valorUnitario, setValorUnitario] = useState<number | string>('');

  const [usarConversaoEmbalagem, setUsarConversaoEmbalagem] = useState(false);
  const [unidadeEntradaId, setUnidadeEntradaId] = useState<string>('');
  const [quantidadeEmbalagem, setQuantidadeEmbalagem] = useState<string>('');
  const [fatorConversao, setFatorConversao] = useState<string>('');
  const [valorEmbalagem, setValorEmbalagem] = useState<string>('');
  const [itemEditandoId, setItemEditandoId] = useState<string | null>(null);
  const preenchendoEdicaoRef = useRef(false);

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
  const [unidades, setUnidades] = useState<UnidadeMedida[]>([]);
  const [setores, setSetores] = useState<any[]>([]);
  const [fornecedores, setFornecedores] = useState<any[]>([]);
  const [notasFiscais, setNotasFiscais] = useState<NotaFiscal[]>([]);

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingProdutos, setLoadingProdutos] = useState(false);
  const [erro, setErro] = useState('');
  const erroRef = useRef<HTMLDivElement>(null);

  const [isEspelhoOpen, setIsEspelhoOpen] = useState(false);
  const [dadosParaEspelho, setDadosParaEspelho] = useState<any | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isChangeTipoModalOpen, setIsChangeTipoModalOpen] = useState(false);
  const [isCloseConfirmModalOpen, setIsCloseConfirmModalOpen] = useState(false);
  const [tipoPendente, setTipoPendente] = useState<TipoMovimentacao | null>(null);
  const [isEstoqueModalOpen, setIsEstoqueModalOpen] = useState<'origem' | 'destino' | null>(null);
  const [isSetorModalOpen, setIsSetorModalOpen] = useState(false);
  const [isFornecedorModalOpen, setIsFornecedorModalOpen] = useState(false);
  const [isNotaFiscalModalOpen, setIsNotaFiscalModalOpen] = useState(false);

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
    if (isOpen) {
      carregarListasApoio();
      const agora = new Date();
      agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
      setDataMovimentacao(agora.toISOString().slice(0, 16));
    } else {
      resetarFormulario();
    }
  }, [isOpen]);

  const ehEntrada = tipo === TipoMovimentacao.ENTRADA;
  const ehTransferencia = tipo === TipoMovimentacao.TRANSFERENCIA;
  const estoqueConsultaProdutos = ehEntrada || !estoqueOrigemId ? undefined : Number(estoqueOrigemId);
  const podeCarregarProdutos = isOpen && Boolean(ehEntrada ? estoqueDestinoId : estoqueConsultaProdutos);

  useEffect(() => {
    if (!podeCarregarProdutos) {
      setProdutos([]);
      setLoadingProdutos(false);
      return;
    }

    let consultaCancelada = false;

    async function carregarProdutos() {
      const limite = 500;
      const estoquePadraoId = ehTransferencia ? undefined : estoqueConsultaProdutos;
      const saldoEstoqueId = ehTransferencia ? estoqueConsultaProdutos : undefined;
      const listarPagina = (pagina: number) => produtoService.lists(
        pagina * limite, limite, undefined, undefined, estoquePadraoId,
        !ehEntrada && !ehTransferencia, true, undefined, undefined, undefined, saldoEstoqueId,
      );
      setLoadingProdutos(true);
      setProdutos([]);

      try {
        const primeiraPagina = await listarPagina(0);
        const produtosCarregados = [...primeiraPagina.dados];

        if (ehEntrada || ehTransferencia) {
          for (let pagina = 1; pagina < primeiraPagina.total_paginas && !consultaCancelada; pagina++) {
            const resposta = await listarPagina(pagina);
            produtosCarregados.push(...resposta.dados);
          }
        }

        if (!consultaCancelada) setProdutos(produtosCarregados);
      } catch {
        if (!consultaCancelada) toast.error('Erro ao carregar produtos.');
      } finally {
        if (!consultaCancelada) setLoadingProdutos(false);
      }
    }

    void carregarProdutos();
    return () => {
      consultaCancelada = true;
    };
  }, [ehEntrada, ehTransferencia, estoqueConsultaProdutos, podeCarregarProdutos]);

  useEffect(() => {
    if (preenchendoEdicaoRef.current) {
      preenchendoEdicaoRef.current = false;
      return;
    }
    if (produtoId) {
      const prod = produtos.find(p => p.id === Number(produtoId));
      const permiteZero =
        tipo === TipoMovimentacao.ENTRADA &&
        (tipoEntrada === TipoEntradaMaterial.DOACAO || tipoEntrada === TipoEntradaMaterial.EMPRESTIMO);
      if (prod) {
        setValorUnitario(permiteZero ? 0 : prod.valor_unitario || 0);
      }
      setQuantidade('');
      setUsarConversaoEmbalagem(false);
      setUnidadeEntradaId('');
      setQuantidadeEmbalagem('');
      setFatorConversao('');
      setValorEmbalagem(permiteZero ? '0' : '');
      setDoseSolicitada('');
      setTipoDosagemId('');
    } else {
      setValorUnitario('');
      setQuantidade('');
      setUsarConversaoEmbalagem(false);
      setUnidadeEntradaId('');
      setQuantidadeEmbalagem('');
      setFatorConversao('');
      setValorEmbalagem('');
      setDoseSolicitada('');
      setTipoDosagemId('');
    }
  }, [produtoId, produtos, tipo, tipoEntrada, unidadeTransferencia]);

  useEffect(() => {
    setLotesDisponiveis([]);
    setLoteId('');
    setLoteSelecionadoInfo(null);
    if (!isOpen || !produtoId || !estoqueConsultaProdutos) {
      setLoadingLotes(false);
      return;
    }

    let consultaCancelada = false;
    setLoadingLotes(true);
    saldoEstoqueService.listarLotesDisponiveis(estoqueConsultaProdutos, Number(produtoId))
      .then(lotes => {
        if (!consultaCancelada) setLotesDisponiveis(lotes);
      })
      .catch(() => {
        if (!consultaCancelada) toast.error('Erro ao carregar os lotes do almoxarifado de origem.');
      })
      .finally(() => {
        if (!consultaCancelada) setLoadingLotes(false);
      });

    return () => {
      consultaCancelada = true;
    };
  }, [isOpen, produtoId, estoqueConsultaProdutos]);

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
      const [resSetores, resFornecedores, resEstoques, resCategorias, resUnidades] = await Promise.all([
        setorService.lists(0, 100, undefined, true),
        fornecedorService.lists(0, 100, undefined, undefined, true),
        estoqueService.lists(0, 100, undefined, true),
        categoriaProdutoService.listar(),
        unidadeMedidaService.listar(undefined, undefined, true),
      ]);
      setSetores(resSetores.dados || []);
      setFornecedores(resFornecedores.dados || []);
      setEstoques(resEstoques.dados || []);
      setCategorias(resCategorias || []);
      setUnidades(resUnidades || []);
      if (podeConsultarNotasFiscais) {
        const resNotas = await notaFiscalService.list({ limit: 500 }).catch(() => null);
        setNotasFiscais(resNotas?.dados || []);
      } else {
        setNotasFiscais([]);
      }
    } catch (error) {
      toast.error('Erro ao carregar listas de apoio.');
    }
  }

  const obterSaldoDisponivelLote = (info: any, _prod?: any) => {
    if (!info) return 0;
    return Number(info.quantidade_disponivel) || 0;
  };

  const handleLoteChange = (idLote: string) => {
    setLoteId(idLote);
    const info = lotesDisponiveis.find(l => String(l.lote_id ?? 0) === idLote);
    setLoteSelecionadoInfo(info || null);

    const prod = produtos.find(p => p.id === Number(produtoId));
    const maxDisponivel = obterSaldoDisponivelLote(info, prod);
    const qtdClean = parseNumber(quantidade);
    if (info && qtdClean > maxDisponivel) {
      setQuantidade(maxDisponivel);
      toast.error(`Quantidade ajustada para o máximo do novo lote (${maxDisponivel}).`);
    }
  };

  const resetarFormulario = () => {
    setTipo(TipoMovimentacao.ENTRADA);
    setTipoEntrada(TipoEntradaMaterial.COMPRA);
    setEstoqueOrigemId('');
    setEstoqueDestinoId('');
    setSetorId('');
    setFornecedorId('');
    setNumeroNotaFiscal('');
    setNotaFiscalId('');
    setProdutoId('');
    setQuantidade('');
    setValorUnitario('');
    setUsarConversaoEmbalagem(false);
    setUnidadeEntradaId('');
    setQuantidadeEmbalagem('');
    setFatorConversao('');
    setValorEmbalagem('');
    setItemEditandoId(null);
    setNumeroLote('');
    setDataValidade('');
    setLoteId('');
    setLoteSelecionadoInfo(null);
    setDoseSolicitada('');
    setTipoDosagemId('');
    setItens([]);
    setErro('');
    setIsChangeTipoModalOpen(false);
    setIsCloseConfirmModalOpen(false);
    setIsNotaFiscalModalOpen(false);
    setTipoPendente(null);
  };

  const handleCloseAttempt = () => {
    if (itens.length > 0) {
      setIsCloseConfirmModalOpen(true);
    } else {
      onClose();
    }
  };

  const handleChangeTipo = (novoTipo: TipoMovimentacao) => {
    if (novoTipo === tipo) return;

    if (itens.length > 0) {
      setTipoPendente(novoTipo);
      setIsChangeTipoModalOpen(true);
    } else {
      setTipo(novoTipo);
      setDoseSolicitada('');
      setTipoDosagemId('');
    }
  };

  const executarMudancaTipo = () => {
    if (tipoPendente) {
      setItens([]);
      setItemEditandoId(null);
      setUsarConversaoEmbalagem(false);
      setTipo(tipoPendente);
      setDoseSolicitada('');
      setTipoDosagemId('');
      setTipoPendente(null);
      setIsChangeTipoModalOpen(false);
    }
  };

  const handleAdicionarItem = () => {
    const usaConversao = tipo === TipoMovimentacao.ENTRADA && usarConversaoEmbalagem;
    const qtdEmbClean = parseNumber(quantidadeEmbalagem);
    const fatorClean = parseNumber(fatorConversao);
    const valEmbClean = parseNumber(valorEmbalagem);
    const unidadeEmbSel = unidades.find((u) => String(u.id) === String(unidadeEntradaId));

    const qtdClean = usaConversao ? Number((qtdEmbClean * fatorClean).toFixed(6)) : parseNumber(quantidade);
    const unitClean = usaConversao
      ? (fatorClean > 0 ? Number((valEmbClean / fatorClean).toFixed(6)) : 0)
      : parseNumber(valorUnitario);
    const doseClean = parseNumber(doseSolicitada);
    const loteIdSelecionado = Number(loteId) || undefined;

    const produto = produtos.find(p => p.id === Number(produtoId));

    if (!produtoId || !produto) {
      setErro('Selecione um produto antes de adicionar.');
      return;
    }

    const exigeLote = produtoExigeLote(produto, categorias);

    const permiteValorZeroEntrada =
      tipo === TipoMovimentacao.ENTRADA &&
      (tipoEntrada === TipoEntradaMaterial.DOACAO || tipoEntrada === TipoEntradaMaterial.EMPRESTIMO);

    if (usaConversao) {
      if (!unidadeEntradaId || !unidadeEmbSel) {
        setErro('Selecione a unidade de armazenamento/embalagem para conversão.');
        return;
      }
      if (qtdEmbClean <= 0) {
        setErro('Informe uma quantidade de embalagens maior que zero.');
        return;
      }
      if (fatorClean <= 0) {
        setErro('Informe um fator de conversão maior que zero.');
        return;
      }
      if (valEmbClean < 0 || (!permiteValorZeroEntrada && valEmbClean <= 0)) {
        setErro(
          permiteValorZeroEntrada
            ? 'O valor da embalagem não pode ser negativo.'
            : 'Informe o valor da embalagem maior que zero.'
        );
        return;
      }
    } else {
      if (qtdClean <= 0) {
        setErro('A quantidade deve ser maior que zero.');
        return;
      }

      if (tipo === TipoMovimentacao.ENTRADA && (unitClean < 0 || (!permiteValorZeroEntrada && unitClean <= 0))) {
        setErro(
          permiteValorZeroEntrada
            ? 'O preço de aquisição não pode ser negativo.'
            : 'Informe um preço de aquisição maior que zero.'
        );
        return;
      }
    }

    if (tipo === TipoMovimentacao.SAIDA) {
      if (!estoqueOrigemId) {
        setErro('O campo Almoxarifado de Origem é obrigatório para Saídas.'); return;
      }
      if (!setorId) {
        setErro('O campo Setor Destinatário é obrigatório para Saídas.'); return;
      }
      if (exigeLote && !loteIdSelecionado) {
        setErro(mensagemLoteObrigatorio(produto.nome)); return;
      }
    }

    if (tipo === TipoMovimentacao.ENTRADA) {
      if (!estoqueDestinoId) {
        setErro('O campo Almoxarifado de Destino é obrigatório para Entradas.'); return;
      }
      if (!fornecedorId) {
        setErro(
          tipoEntrada === TipoEntradaMaterial.DOACAO
            ? 'O campo Doador (Fornecedor) é obrigatório para Doações.'
            : tipoEntrada === TipoEntradaMaterial.EMPRESTIMO
              ? 'O campo Empresa / Fornecedor é obrigatório para Empréstimos.'
              : 'O campo Fornecedor é obrigatório para Entradas.'
        );
        return;
      }
      if (tipoEntrada === TipoEntradaMaterial.COMPRA && !numeroNotaFiscal.trim() && !notaFiscalId) {
        setErro('Informe a Nota Fiscal para entradas do tipo Compra.');
        return;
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
      if (exigeLote && !loteIdSelecionado) {
        setErro(mensagemLoteObrigatorio(produto.nome)); return;
      }
    }

    if (tipo === TipoMovimentacao.PERDA && exigeLote && !loteIdSelecionado) {
      setErro(mensagemLoteObrigatorio(produto.nome)); return;
    }

    const maxLoteDisponivel = obterSaldoDisponivelLote(loteSelecionadoInfo, produto);

    if (loteSelecionadoInfo && qtdClean > maxLoteDisponivel) {
      setErro(`A quantidade informada (${qtdClean}) excede o saldo do lote (${maxLoteDisponivel}).`);
      return;
    }

    let loteInfoReq: LoteCreate | undefined = undefined;
    let numLoteDisplay = '';

    if (tipo === TipoMovimentacao.ENTRADA && numeroLote) {
      loteInfoReq = { numero_lote: numeroLote, data_validade: dataValidade };
      numLoteDisplay = numeroLote;
    }

    const dosagemSelecionada = produto.dosagens?.find((d: any) => d.tipo_dosagem_id === Number(tipoDosagemId));

    const siglaUnidade = produto.unidade?.sigla || 'UN';
    let unidadeItem = siglaUnidade;
    const qtdParaApi = qtdClean;
    const equivalenciaTexto: string | undefined = undefined;

    if (dosagemSelecionada && dosagemSelecionada.tipo_dosagem?.nome) {
      unidadeItem = dosagemSelecionada.tipo_dosagem.nome;
    }

    const novoItem: ItemLocal = {
      id_temp: itemEditandoId ?? Math.random().toString(36).substring(2, 9),
      produto_id: produto.id,
      produto_nome: produto.nome,
      produto_unidade: unidadeItem,
      valor_unitario: unitClean,
      valor_total: usaConversao ? Number((qtdEmbClean * valEmbClean).toFixed(6)) : unitClean * qtdClean,
      quantidade: qtdParaApi,
      quantidade_exibicao: qtdClean,
      equivalencia_texto: equivalenciaTexto,
      estoque_origem_id: (tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA) ? Number(estoqueOrigemId) : undefined,
      estoque_destino_id: (tipo === TipoMovimentacao.ENTRADA || tipo === TipoMovimentacao.TRANSFERENCIA) ? Number(estoqueDestinoId) : undefined,
      lote_info: loteInfoReq,
      lote_id: loteIdSelecionado,
      numero_lote_display: loteSelecionadoInfo ? loteSelecionadoInfo.numero_lote : numLoteDisplay,
      data_validade_display: tipo === TipoMovimentacao.ENTRADA && dataValidade ? dataValidade : undefined,
      unidade_entrada_id: usaConversao ? unidadeEmbSel?.id : undefined,
      unidade_entrada_sigla: usaConversao ? unidadeEmbSel?.sigla : undefined,
      quantidade_embalagem: usaConversao ? qtdEmbClean : undefined,
      fator_conversao_entrada: usaConversao ? fatorClean : undefined,
      valor_embalagem: usaConversao ? valEmbClean : undefined,
      tipo_dosagem_id: tipoDosagemId ? Number(tipoDosagemId) : undefined,
      dose_solicitada: doseSolicitada ? doseClean : undefined,
      tipo_dosagem_nome: dosagemSelecionada?.tipo_dosagem?.nome,
    };

    if (itemEditandoId) {
      setItens((prev) => prev.map((it) => (it.id_temp === itemEditandoId ? novoItem : it)));
      setItemEditandoId(null);
      toast.success(`${produto.nome} atualizado na movimentação.`);
    } else {
      setItens((prev) => [...prev, novoItem]);
    }

    setProdutoId('');
    setQuantidade('');
    setUsarConversaoEmbalagem(false);
    setUnidadeEntradaId('');
    setQuantidadeEmbalagem('');
    setFatorConversao('');
    setValorEmbalagem('');
    setNumeroLote('');
    setDataValidade('');
    setLoteId('');
    setLoteSelecionadoInfo(null);
    setDoseSolicitada('');
    setTipoDosagemId('');
    setErro('');
  };

  const handleIniciarEdicao = (item: ItemLocal) => {
    if (tipo !== TipoMovimentacao.ENTRADA) return;
    setErro('');
    setItemEditandoId(item.id_temp);
    if (Number(produtoId) !== item.produto_id) {
      preenchendoEdicaoRef.current = true;
    }
    setProdutoId(item.produto_id);

    const usaConversao = Boolean(
      item.unidade_entrada_id && item.quantidade_embalagem && item.fator_conversao_entrada
    );
    setUsarConversaoEmbalagem(usaConversao);

    if (usaConversao) {
      setUnidadeEntradaId(String(item.unidade_entrada_id));
      setQuantidadeEmbalagem(String(item.quantidade_embalagem));
      setFatorConversao(String(item.fator_conversao_entrada));
      const valEmb =
        item.valor_embalagem !== undefined
          ? item.valor_embalagem
          : item.valor_unitario * (item.fator_conversao_entrada || 1);
      setValorEmbalagem(String(Number(valEmb.toFixed(6))));
      setQuantidade('');
      setValorUnitario('');
    } else {
      setQuantidade(String(item.quantidade));
      setValorUnitario(String(item.valor_unitario));
      setUnidadeEntradaId('');
      setQuantidadeEmbalagem('');
      setFatorConversao('');
      setValorEmbalagem('');
    }

    setNumeroLote(item.numero_lote_display || '');
    setDataValidade(item.data_validade_display || item.lote_info?.data_validade || '');
  };

  const handleCancelarEdicao = () => {
    setItemEditandoId(null);
    setProdutoId('');
    setErro('');
  };

  const handleRemoverItem = (id_temp: string) => {
    setItens(itens.filter(i => i.id_temp !== id_temp));
    if (itemEditandoId === id_temp) {
      setItemEditandoId(null);
      setProdutoId('');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (itens.length === 0) { setErro('Adicione pelo menos um item.'); return; }
    setIsConfirmModalOpen(true);
  };

  const executarSalvar = async () => {
    try {
      setLoadingForm(true);
      const payload: any = {
        tipo,
        tipo_entrada: tipo === TipoMovimentacao.ENTRADA ? tipoEntrada : undefined,
        data_movimentacao: new Date(dataMovimentacao).toISOString(),
        numero_nota_fiscal: tipo === TipoMovimentacao.ENTRADA ? (numeroNotaFiscal || undefined) : undefined,
        nota_fiscal_id: tipo === TipoMovimentacao.ENTRADA && notaFiscalId ? Number(notaFiscalId) : undefined,
        setor_id: tipo === TipoMovimentacao.SAIDA ? Number(setorId) : undefined,
        fornecedor_id: tipo === TipoMovimentacao.ENTRADA ? Number(fornecedorId) : undefined,
        itens: itens.map(i => ({
          produto_id: i.produto_id,
          quantidade: i.quantidade,
          valor_unitario: tipo === TipoMovimentacao.ENTRADA ? i.valor_unitario : undefined,
          estoque_origem_id: i.estoque_origem_id,
          estoque_destino_id: i.estoque_destino_id,
          lote_info: i.lote_info,
          lote_id: i.lote_id,
          unidade_entrada_id: tipo === TipoMovimentacao.ENTRADA ? i.unidade_entrada_id : undefined,
          quantidade_embalagem: tipo === TipoMovimentacao.ENTRADA ? i.quantidade_embalagem : undefined,
          fator_conversao_entrada: tipo === TipoMovimentacao.ENTRADA ? i.fator_conversao_entrada : undefined,
          tipo_dosagem_id: i.tipo_dosagem_id || null,
          dose_solicitada: i.dose_solicitada || null,
        })),
      };

      const res = await movimentacaoService.create(payload);

      setDadosParaEspelho({
        tipo: res.tipo,
        tipoEntrada: res.tipo_entrada,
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
        itens: res.itens.map((i: any, idx: number) => {
          const itemOriginal = itens[idx];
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

      toast.success('Movimentação registrada com sucesso!');
      setIsConfirmModalOpen(false);
      setIsEspelhoOpen(true);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao salvar a movimentação.');
      setIsConfirmModalOpen(false);
    } finally {
      setLoadingForm(false);
    }
  };

  const produtoSelecionado = produtos.find(p => p.id === Number(produtoId));
  const exigeLoteSelecionado = produtoExigeLote(produtoSelecionado, categorias);
  const possuiDosagens = produtoSelecionado && produtoSelecionado.dosagens && produtoSelecionado.dosagens.length > 0 && tipo !== TipoMovimentacao.ENTRADA;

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
                MOVIMENTAÇÃO DE ESTOQUE • MEDDOCS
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
                Registrar Movimentação
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Entrada, saída ou transferência entre almoxarifados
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

                {/* SELETOR DE TIPO */}
                <Flex
                  gap={1}
                  p={1}
                  bg={swissSubtle}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                >
                  <chakra.button
                    type="button"
                    onClick={() => handleChangeTipo(TipoMovimentacao.ENTRADA)}
                    flex="1"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    gap={1.5}
                    py={2}
                    px={2}
                    rounded="xs"
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={tipo === TipoMovimentacao.ENTRADA ? swissSurface : 'transparent'}
                    color={tipo === TipoMovimentacao.ENTRADA ? { base: 'emerald.600', _dark: 'emerald.400' } : swissFgMuted}
                    borderWidth={tipo === TipoMovimentacao.ENTRADA ? '1px' : '0'}
                    borderColor={swissBorder}
                    _hover={tipo === TipoMovimentacao.ENTRADA ? undefined : { color: swissFgPrimary }}
                  >
                    <Icon icon="lucide:arrow-down-to-line" width={13} height={13} /> ENTRADA
                  </chakra.button>
                  <chakra.button
                    type="button"
                    onClick={() => handleChangeTipo(TipoMovimentacao.SAIDA)}
                    flex="1"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    gap={1.5}
                    py={2}
                    px={2}
                    rounded="xs"
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={tipo === TipoMovimentacao.SAIDA ? swissSurface : 'transparent'}
                    color={tipo === TipoMovimentacao.SAIDA ? { base: 'amber.600', _dark: 'amber.400' } : swissFgMuted}
                    borderWidth={tipo === TipoMovimentacao.SAIDA ? '1px' : '0'}
                    borderColor={swissBorder}
                    _hover={tipo === TipoMovimentacao.SAIDA ? undefined : { color: swissFgPrimary }}
                  >
                    <Icon icon="lucide:arrow-up-from-line" width={13} height={13} /> SAÍDA
                  </chakra.button>
                  <chakra.button
                    type="button"
                    onClick={() => handleChangeTipo(TipoMovimentacao.TRANSFERENCIA)}
                    flex="1"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    gap={1.5}
                    py={2}
                    px={2}
                    rounded="xs"
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg={tipo === TipoMovimentacao.TRANSFERENCIA ? swissSurface : 'transparent'}
                    color={tipo === TipoMovimentacao.TRANSFERENCIA ? swissAccent : swissFgMuted}
                    borderWidth={tipo === TipoMovimentacao.TRANSFERENCIA ? '1px' : '0'}
                    borderColor={swissBorder}
                    _hover={tipo === TipoMovimentacao.TRANSFERENCIA ? undefined : { color: swissFgPrimary }}
                  >
                    <Icon icon="lucide:arrow-right-left" width={13} height={13} /> TRANSF.
                  </chakra.button>
                </Flex>

                {/* SEÇÃO: DADOS DA OPERAÇÃO */}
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
                      01 / Dados da Operação
                    </Text>
                    <Text fontSize="11px" color={swissFgMuted}>
                      Almoxarifado, data e vínculos
                    </Text>
                  </Box>

                  {(tipo === TipoMovimentacao.SAIDA || tipo === TipoMovimentacao.TRANSFERENCIA) && (
                    <Box>
                      <Flex align="center" justify="space-between" mb={1.5}>
                        <chakra.label
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                        >
                          Almoxarifado de Origem (Retirada) <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Can permission="estoque:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsEstoqueModalOpen('origem')}
                            display="flex"
                            alignItems="center"
                            gap={1}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.06em"
                            color={swissAccent}
                            _hover={{ opacity: 0.8 }}
                            cursor="pointer"
                          >
                            <Icon icon="lucide:plus" width={12} height={12} /> Novo
                          </chakra.button>
                        </Can>
                      </Flex>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:warehouse" width={15} height={15} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: '', label: "Selecione a origem..." }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={[String((estoqueOrigemId) ?? '')]} onValueChange={(details) => {
                              setEstoqueOrigemId((details.value[0] ?? ''));
                              setProdutoId('');
                            }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                      <Flex align="center" justify="space-between" mb={1.5}>
                        <chakra.label
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                        >
                          Almoxarifado de Destino (Entrada) <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Can permission="estoque:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsEstoqueModalOpen('destino')}
                            display="flex"
                            alignItems="center"
                            gap={1}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.06em"
                            color={swissAccent}
                            _hover={{ opacity: 0.8 }}
                            cursor="pointer"
                          >
                            <Icon icon="lucide:plus" width={12} height={12} /> Novo
                          </chakra.button>
                        </Can>
                      </Flex>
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
                          Tipo de Entrada <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Flex gap={1} p={0.5} bg={swissSurface} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
                          {[
                            { value: TipoEntradaMaterial.COMPRA, label: 'Compra' },
                            { value: TipoEntradaMaterial.DOACAO, label: 'Doação' },
                            { value: TipoEntradaMaterial.EMPRESTIMO, label: 'Empréstimo' },
                          ].map((opt) => {
                            const ativo = tipoEntrada === opt.value;
                            return (
                              <chakra.button
                                key={opt.value}
                                type="button"
                                flex="1"
                                py={1.5}
                                px={2}
                                rounded="xs"
                                fontSize="11px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                letterSpacing="0.06em"
                                cursor="pointer"
                                transition="all 0.15s"
                                bg={ativo ? swissInk : 'transparent'}
                                color={ativo ? 'white' : swissFgMuted}
                                onClick={() => setTipoEntrada(opt.value)}
                              >
                                {opt.label}
                              </chakra.button>
                            );
                          })}
                        </Flex>
                      </Box>

                      <Box>
                        <Flex align="center" justify="space-between" mb={1.5}>
                          <chakra.label
                            display="block"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color={swissFgMuted}
                          >
                            {tipoEntrada === TipoEntradaMaterial.DOACAO
                              ? 'Doador (Fornecedor)'
                              : tipoEntrada === TipoEntradaMaterial.EMPRESTIMO
                                ? 'Empresa / Fornecedor (Empréstimo)'
                                : 'Fornecedor'}{' '}
                            <Box as="span" color={swissAccent}>*</Box>
                          </chakra.label>
                          <Can permission="fornecedor:criar">
                            <chakra.button
                              type="button"
                              onClick={() => setIsFornecedorModalOpen(true)}
                              display="flex"
                              alignItems="center"
                              gap={1}
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              textTransform="uppercase"
                              letterSpacing="0.06em"
                              color={swissAccent}
                              _hover={{ opacity: 0.8 }}
                              cursor="pointer"
                            >
                              <Icon icon="lucide:plus" width={12} height={12} /> Novo
                            </chakra.button>
                          </Can>
                        </Flex>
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

                      {podeConsultarNotasFiscais ? (
                        <Box>
                          <Flex mb={1.5} align="center" justify="space-between">
                            <chakra.label
                              display="block"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                            >
                              Nota fiscal cadastrada
                            </chakra.label>
                            <Can permission="nota_fiscal:criar">
                              <chakra.button
                                type="button"
                                onClick={() => setIsNotaFiscalModalOpen(true)}
                                display="flex"
                                alignItems="center"
                                gap={1}
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                letterSpacing="0.06em"
                                color={swissAccent}
                                _hover={{ opacity: 0.8 }}
                                cursor="pointer"
                              >
                                <Icon icon="lucide:plus" width={12} height={12} /> Novo
                              </chakra.button>
                            </Can>
                          </Flex>
                          <Box position="relative">
                            <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                              <Icon icon="lucide:receipt" width={15} height={15} />
                            </Box>
                            {(() => {
                              const _col4 = createListCollection({ items: [{ value: '', label: "Sem nota fiscal vinculada" }, ...notasFiscais.map((n) => ({ value: String(n.id), label: `NF ${n.numero}— ${n.emitente_nome}` }))] });
                              return (
                                <Select.Root collection={_col4} value={[String((notaFiscalId) ?? '')]} onValueChange={(details) => {
                                  const value = (details.value[0] ?? '');
                                  setNotaFiscalId(value);
                                  const nota = notasFiscais.find(n => n.id === Number(value));
                                  setNumeroNotaFiscal(nota?.numero || '');
                                  if (nota?.fornecedor_id) setFornecedorId(nota.fornecedor_id);
                                }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                  <Select.HiddenSelect />
                                  <Select.Control>
                                    <Select.Trigger pl={9} pr={8} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                      <Select.ValueText placeholder="Sem nota fiscal vinculada" truncate />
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
                      ) : (
                        <Box>
                          <chakra.label
                            mb={1.5}
                            display="block"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color={swissFgMuted}
                          >
                            Número da nota fiscal (opcional)
                          </chakra.label>
                          <Box position="relative">
                            <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                              <Icon icon="lucide:receipt" width={15} height={15} />
                            </Box>
                            <Input
                              value={numeroNotaFiscal}
                              onChange={(e) => setNumeroNotaFiscal(e.target.value)}
                              placeholder="Informe somente se houver"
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
                        </Box>
                      )}
                    </>
                  )}

                  {tipo === TipoMovimentacao.SAIDA && (
                    <Box>
                      <Flex align="center" justify="space-between" mb={1.5}>
                        <chakra.label
                          display="block"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                        >
                          Setor Destinatário (Quem pediu) <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Can permission="setor:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsSetorModalOpen(true)}
                            display="flex"
                            alignItems="center"
                            gap={1}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.06em"
                            color={swissAccent}
                            _hover={{ opacity: 0.8 }}
                            cursor="pointer"
                          >
                            <Icon icon="lucide:plus" width={12} height={12} /> Novo
                          </chakra.button>
                        </Can>
                      </Flex>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1}>
                          <Icon icon="lucide:building-2" width={15} height={15} />
                        </Box>
                        {(() => {
                          const _col5 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...setores.map((s) => ({ value: String(s.id), label: String(s.nome) }))] });
                          return (
                            <Select.Root collection={_col5} value={[String((setorId) ?? '')]} onValueChange={(details) => setSetorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                    </Box>
                  )}
                </Stack>

                {/* SEÇÃO: ADICIONAR ITEM */}
                <Stack
                  p={4}
                  rounded="sm"
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  gap={4}
                >
                  <Flex justify="space-between" align="center" gap={2} pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                    <Box>
                      <Text
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgPrimary}
                      >
                        {itemEditandoId ? '02 / Editar Item da Entrada' : '02 / Adicionar Item'}
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted}>
                        Produto, embalagem, lote e quantidade
                      </Text>
                    </Box>
                    {itemEditandoId && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        h="26px"
                        rounded="sm"
                        color={swissFgMuted}
                        cursor="pointer"
                        _hover={{ color: swissFgPrimary, bg: swissSurface }}
                        onClick={handleCancelarEdicao}
                      >
                        <Icon icon="lucide:x" width={13} height={13} />
                        Cancelar
                      </Button>
                    )}
                  </Flex>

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
                          const _col6 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...produtoSelecionado.dosagens.map((d: any) => ({ value: String(d.tipo_dosagem_id), label: `${d.tipo_dosagem?.nome}(Fator: ${d.fator_conversao})` }))] });
                          return (
                            <Select.Root collection={_col6} value={[String((tipoDosagemId) ?? '')]} onValueChange={(details) => setTipoDosagemId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                    </Grid>
                  )}

                  {tipo === TipoMovimentacao.ENTRADA && produtoSelecionado && (
                    <Stack gap={3}>
                      <chakra.button
                        type="button"
                        display="flex"
                        alignItems="center"
                        justifyContent="space-between"
                        w="full"
                        p={3}
                        rounded="sm"
                        borderWidth="1px"
                        borderColor={
                          usarConversaoEmbalagem
                            ? { base: 'brand.300', _dark: 'brand.700' }
                            : swissBorder
                        }
                        bg={
                          usarConversaoEmbalagem
                            ? { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : swissSurface
                        }
                        textAlign="left"
                        cursor="pointer"
                        transition="all 0.15s"
                        onClick={() => setUsarConversaoEmbalagem((prev) => !prev)}
                      >
                        <HStack gap={2.5}>
                          <Flex
                            w={7}
                            h={7}
                            rounded="xs"
                            bg={
                              usarConversaoEmbalagem
                                ? { base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.45)' }
                                : swissSubtle
                            }
                            color={
                              usarConversaoEmbalagem
                                ? swissAccent
                                : swissFgMuted
                            }
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:arrow-left-right" width={14} height={14} />
                          </Flex>
                          <Box>
                            <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                              Converter embalagem na entrada
                            </Text>
                            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                              Ex.: Caixa (CX) → {produtoSelecionado?.unidade?.sigla || 'UN'}
                            </Text>
                          </Box>
                        </HStack>
                        <Flex
                          w={9}
                          h={5}
                          rounded="full"
                          p={0.5}
                          bg={
                            usarConversaoEmbalagem
                              ? swissInk
                              : { base: 'slate.300', _dark: 'slate.600' }
                          }
                          align="center"
                          justify={usarConversaoEmbalagem ? 'flex-end' : 'flex-start'}
                          flexShrink={0}
                        >
                          <Box w={4} h={4} rounded="full" bg="white" shadow="xs" />
                        </Flex>
                      </chakra.button>

                      {usarConversaoEmbalagem && (() => {
                        const siglaBaseProd = produtoSelecionado?.unidade?.sigla || 'UN';
                        const unEmbSel = unidades.find((u) => String(u.id) === String(unidadeEntradaId));
                        const qtdEmbNum = parseNumber(quantidadeEmbalagem);
                        const fatorNum = parseNumber(fatorConversao);
                        const valEmbNum = parseNumber(valorEmbalagem);
                        const qtdConv = qtdEmbNum > 0 && fatorNum > 0 ? qtdEmbNum * fatorNum : 0;
                        const custoUnitConv = valEmbNum >= 0 && fatorNum > 0 ? valEmbNum / fatorNum : 0;
                        const totalConv = qtdEmbNum > 0 && valEmbNum >= 0 ? qtdEmbNum * valEmbNum : 0;
                        const colUn = createListCollection({
                          items: [
                            { value: '', label: 'Selecione a embalagem (ex.: CX, FD, PCT)...' },
                            ...unidades.map((u) => ({ value: String(u.id), label: `${u.sigla} — ${u.nome}` })),
                          ],
                        });
                        return (
                          <Stack gap={3} p={3.5} rounded="sm" bg={swissSurface} borderWidth="1px" borderColor={swissBorder}>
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
                                Unidade de Armazenamento / Embalagem <Box as="span" color={swissAccent}>*</Box>
                              </chakra.label>
                              <Select.Root
                                collection={colUn}
                                value={[String(unidadeEntradaId ?? '')]}
                                onValueChange={(d) => setUnidadeEntradaId(d.value[0] ?? '')}
                                size="sm"
                                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                              >
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger px={3} h="38px" fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                    <Select.ValueText placeholder="Selecione a embalagem..." truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2100}>
                                    <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxH="240px" overflowY="auto">
                                      {colUn.items.map((item) => (
                                        <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                          <Select.ItemText>{item.label}</Select.ItemText>
                                          <Select.ItemIndicator color={swissAccent} />
                                        </Select.Item>
                                      ))}
                                    </Select.Content>
                                  </Select.Positioner>
                                </Portal>
                              </Select.Root>
                            </Box>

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
                                  Qtd. ({unEmbSel?.sigla || 'Emb.'}) <Box as="span" color={swissAccent}>*</Box>
                                </chakra.label>
                                <Input
                                  type="number"
                                  step="any"
                                  min="0"
                                  value={quantidadeEmbalagem}
                                  onChange={(e) => setQuantidadeEmbalagem(e.target.value)}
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
                                  placeholder="Ex: 10"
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
                                  1 {unEmbSel?.sigla || 'Emb.'} = quantos {siglaBaseProd}? <Box as="span" color={swissAccent}>*</Box>
                                </chakra.label>
                                <Input
                                  type="number"
                                  step="any"
                                  min="0"
                                  value={fatorConversao}
                                  onChange={(e) => setFatorConversao(e.target.value)}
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
                                  placeholder="Ex: 30"
                                />
                              </Box>
                            </Grid>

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
                                Valor por {unEmbSel?.sigla || 'Embalagem'} (R$){' '}
                                {tipoEntrada === TipoEntradaMaterial.COMPRA ? (
                                  <Box as="span" color={swissAccent}>*</Box>
                                ) : (
                                  <Text as="span" color={swissFgMuted} fontWeight="normal">(Permite R$ 0,00)</Text>
                                )}
                              </chakra.label>
                              <Input
                                type="number"
                                step="any"
                                min="0"
                                value={valorEmbalagem}
                                onChange={(e) => setValorEmbalagem(e.target.value)}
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
                                placeholder="Ex: 45.00"
                              />
                            </Box>

                            {qtdConv > 0 && (
                              <Box
                                px={3.5}
                                py={2.5}
                                rounded="sm"
                                bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                                borderLeftWidth="3px"
                                borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                                fontSize="xs"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                color={{ base: 'emerald.900', _dark: 'emerald.200' }}
                              >
                                <Text fontWeight="700">
                                  Entrada no estoque: {qtdEmbNum.toLocaleString('pt-BR')} {unEmbSel?.sigla || 'Emb.'} × {fatorNum.toLocaleString('pt-BR')} = {qtdConv.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} {siglaBaseProd}
                                </Text>
                                <Text mt={0.5}>
                                  Custo unit.: {formatarMoeda(custoUnitConv)}/{siglaBaseProd} • Total: {formatarMoeda(totalConv)}
                                </Text>
                              </Box>
                            )}
                          </Stack>
                        );
                      })()}
                    </Stack>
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
                        const _col7 = createListCollection({ items: [{ value: '', label: String(loadingLotes ? 'Buscando lotes...' : 'Selecione o lote...') }, ...lotesDisponiveis.map((l: any) => { const dataVal = l.data_validade || l.lote?.data_validade; const saldoExib = obterSaldoDisponivelLote(l, produtoSelecionado); const unidadeSaldo = produtoSelecionado?.unidade?.sigla || 'UN'; return { value: String(l.lote_id ?? 0), label: `LOTE: ${l.numero_lote || l.lote?.numero_lote}${dataVal ? ` | VAL: ${new Date(dataVal.split('T')[0] + 'T00:00:00').toLocaleDateString('pt-BR')}` : ''}${' '}(Saldo: ${Number(saldoExib).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}${unidadeSaldo})` }; })] });
                        return (
                          <Select.Root collection={_col7} value={[String((loteId) ?? '')]} onValueChange={(details) => handleLoteChange((details.value[0] ?? ''))} disabled={loadingLotes || !produtoId} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                                  {_col7.items.map((item) => (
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

                  {!(tipo === TipoMovimentacao.ENTRADA && usarConversaoEmbalagem) && (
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
                              const maxDisp = obterSaldoDisponivelLote(loteSelecionadoInfo, produtoSelecionado);
                              if (loteSelecionadoInfo && valNum > maxDisp) {
                                setQuantidade(maxDisp);
                                toast.error(`Quantidade máxima deste lote é ${maxDisp}`);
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
                              Preço de aquisição{' '}
                              {tipoEntrada === TipoEntradaMaterial.COMPRA ? (
                                <Box as="span" color={swissAccent}>*</Box>
                              ) : (
                                <Text as="span" fontSize="10px" color={swissFgMuted} fontWeight="normal">(R$ 0,00 ok)</Text>
                              )}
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
                              min="0"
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
                  )}

                  <HStack gap={2} w="full">
                    {itemEditandoId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancelarEdicao}
                        h="36px"
                        px={4}
                        rounded="sm"
                        fontSize="xs"
                        fontWeight="600"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        cursor="pointer"
                        _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                      >
                        Cancelar
                      </Button>
                    )}
                    <Button
                      type="button"
                      onClick={handleAdicionarItem}
                      flex="1"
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
                        <Icon icon={itemEditandoId ? 'lucide:check' : 'lucide:package-plus'} width={14} height={14} />
                        <Text as="span">{itemEditandoId ? 'Salvar Alterações' : 'Adicionar Item'}</Text>
                      </HStack>
                    </Button>
                  </HStack>
                </Stack>
              </Stack>
            </Box>

            {/* COLUNA DIREITA: LISTA DE MOVIMENTAÇÃO */}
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
                  03 / Lista de Movimentação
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
                      Lista vazia
                    </Text>
                    <Text fontSize="xs" color={swissFgMuted}>
                      Adicione produtos lateralmente para registrar a movimentação.
                    </Text>
                  </VStack>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                    {itens.map(item => {
                      const emEdicao = itemEditandoId === item.id_temp;
                      const podeEditar = tipo === TipoMovimentacao.ENTRADA;
                      return (
                      <Flex
                        key={item.id_temp}
                        p={{ base: 3.5, sm: 4 }}
                        justify="space-between"
                        align="center"
                        bg={emEdicao ? { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' } : undefined}
                        borderLeftWidth={emEdicao ? '3px' : '0'}
                        borderLeftColor={emEdicao ? swissAccent : undefined}
                        _hover={{ bg: emEdicao ? { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.25)' } : swissSubtle }}
                        transition="background 0.15s"
                        cursor={podeEditar ? 'pointer' : undefined}
                        onClick={podeEditar ? () => handleIniciarEdicao(item) : undefined}
                      >
                        <Box flex="1" minW={0} pr={3}>
                          <HStack gap={2} flexWrap="wrap">
                            <Text fontWeight="600" color={swissFgPrimary} fontSize="sm" truncate>
                              {item.produto_nome}
                            </Text>
                            {emEdicao && (
                              <Badge
                                bg={swissInk}
                                color="white"
                                px={1.5}
                                py={0.5}
                                rounded="xs"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                              >
                                Editando
                              </Badge>
                            )}
                            {item.unidade_entrada_sigla && item.quantidade_embalagem && item.fator_conversao_entrada && (
                              <Badge
                                bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' }}
                                color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                px={1.5}
                                py={0.5}
                                rounded="xs"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                fontVariantNumeric="tabular-nums"
                                textTransform="none"
                              >
                                Emb.: {item.quantidade_embalagem.toLocaleString('pt-BR')} {item.unidade_entrada_sigla} × {item.fator_conversao_entrada.toLocaleString('pt-BR')}
                              </Badge>
                            )}
                            {item.dose_solicitada && item.tipo_dosagem_nome && (
                              <Badge
                                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.35)' }}
                                color={swissAccent}
                                borderWidth="1px"
                                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                px={1.5}
                                py={0.5}
                                rounded="xs"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                fontVariantNumeric="tabular-nums"
                                display={{ base: 'none', sm: 'inline-block' }}
                                textTransform="none"
                              >
                                Dose: {Number(item.dose_solicitada).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {item.tipo_dosagem_nome}
                              </Badge>
                            )}
                          </HStack>
                          <Flex fontSize="xs" color={swissFgMuted} mt={1} align="center" gap={2} flexWrap="wrap">
                            <Text as="span" fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums">
                              QTD:{' '}
                              <Text as="strong" color={swissFgPrimary}>
                                {item.quantidade_exibicao ?? item.quantidade} {item.produto_unidade}
                              </Text>
                              {item.equivalencia_texto && (
                                <Text as="span" color={swissFgMuted} ml={1}>
                                  (= {item.equivalencia_texto})
                                </Text>
                              )}
                            </Text>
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
                          </Flex>
                        </Box>
                        <HStack gap={1.5} onClick={(e) => e.stopPropagation()}>
                          <Text
                            fontSize="sm"
                            fontWeight="700"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            color={swissFgPrimary}
                            mr={1.5}
                          >
                            {formatarMoeda(item.valor_total)}
                          </Text>
                          {podeEditar && (
                            <IconButton
                              type="button"
                              aria-label="Editar item"
                              title="Editar item"
                              variant="ghost"
                              size="xs"
                              h="28px"
                              w="28px"
                              color={emEdicao ? swissAccent : swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: swissAccent,
                                bg: { base: 'brand.50', _dark: 'brand.900/35' },
                              }}
                              rounded="sm"
                              onClick={() => handleIniciarEdicao(item)}
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                          )}
                          <IconButton
                            type="button"
                            aria-label="Remover item"
                            title="Remover item"
                            variant="ghost"
                            size="xs"
                            h="28px"
                            w="28px"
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
                        </HStack>
                      </Flex>
                      );
                    })}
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
                onClick={handleCloseAttempt}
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
                    <Text as="span">Salvar</Text>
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
        title="Confirmar Movimentação"
        onConfirm={executarSalvar}
        isLoading={loadingForm}
        confirmText="Sim, Confirmar"
        cancelText="Voltar"
      >
        <Text>
          Tem certeza que deseja registrar esta <Text as="strong">{tipo}</Text> contendo{' '}
          <Text as="strong">
            {itens.length} {itens.length === 1 ? 'item' : 'itens'}
          </Text>
          ?
        </Text>
        <Text fontSize="xs" color="fg.muted" mt={2}>
          Esta ação irá atualizar o saldo físico dos produtos nos almoxarifados envolvidos.
        </Text>
      </InfoModal>

      <InfoModal
        isOpen={isChangeTipoModalOpen}
        onClose={() => {
          setIsChangeTipoModalOpen(false);
          setTipoPendente(null);
        }}
        title="Alterar Tipo de Movimentação?"
        confirmText="Sim, Alterar e Limpar Lista"
        cancelText="Manter Atual"
        confirmButtonColor="bg-amber-600 hover:bg-amber-700"
        onConfirm={executarMudancaTipo}
      >
        <Stack gap={3}>
          <Text color="fg.secondary">
            Você possui <Text as="strong">{itens.length} item(ns)</Text> na lista de movimentação atual.
          </Text>
          <Text
            fontSize="xs"
            fontWeight="semibold"
            color="rose.600"
            bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' }}
            p={3}
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.5)' }}
          >
            Atenção: Ao alterar o tipo de movimentação, todos os itens da lista serão removidos permanentemente.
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
          <Text color="fg.secondary">
            Você possui <Text as="strong">{itens.length} item(ns)</Text> na lista de movimentação.
          </Text>
          <Text fontSize="sm" fontWeight="medium" color="fg.muted">
            Se você sair agora, todos os dados preenchidos serão perdidos. Tem certeza que deseja fechar o formulário?
          </Text>
        </Stack>
      </InfoModal>

      <AlmoxarifadoFormModal
        isOpen={!!isEstoqueModalOpen}
        onClose={() => setIsEstoqueModalOpen(null)}
        onSuccess={() => {}}
        simpleMode
        zIndex={110}
        onCreated={(id) => {
          estoqueService.lists(0, 100, undefined, true).then((res) => {
            setEstoques(res.dados || []);
            if (isEstoqueModalOpen === 'origem') {
              setEstoqueOrigemId(String(id));
              setProdutoId('');
            }
            if (isEstoqueModalOpen === 'destino') setEstoqueDestinoId(String(id));
          });
        }}
      />

      <SetorFormModal
        isOpen={isSetorModalOpen}
        onClose={() => setIsSetorModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={110}
        onCreated={(id) => {
          setorService.lists(0, 100, undefined, true).then((res) => {
            setSetores(res.dados || []);
            setSetorId(String(id));
          });
        }}
      />

      <FornecedorFormModal
        isOpen={isFornecedorModalOpen}
        onClose={() => setIsFornecedorModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={110}
        onCreated={(id) => {
          fornecedorService.lists(0, 100, undefined, undefined, true).then((res) => {
            setFornecedores(res.dados || []);
            setFornecedorId(String(id));
          });
        }}
      />

      {podeConsultarNotasFiscais && (
        <NotaFiscalFormModal
          open={isNotaFiscalModalOpen}
          onClose={() => setIsNotaFiscalModalOpen(false)}
          onSaved={() => {}}
          onCreated={(nota) => {
            setNotasFiscais((atuais) => [nota, ...atuais.filter((item) => item.id !== nota.id)]);
            setNotaFiscalId(String(nota.id));
            setNumeroNotaFiscal(nota.numero);
            if (nota.fornecedor_id) setFornecedorId(String(nota.fornecedor_id));
          }}
        />
      )}
    </>
  );
}
