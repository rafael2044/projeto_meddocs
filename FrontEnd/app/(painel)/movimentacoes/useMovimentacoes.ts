import { useCallback, useEffect, useState, FormEvent } from 'react';
import { movimentacaoService } from '@/services/movimentacaoService';
import { setorService } from '@/services/setorService';
import { produtoService } from '@/services/produtoService';
import { estoqueService } from '@/services/estoqueService';
import { TipoMovimentacao, MovimentacaoEstoque, Setor, Estoque, Produto } from '@/types/estoque/estoque';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import toast from 'react-hot-toast';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useMovimentacoes() {
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoEstoque[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Estados dos Modais
  const [isSetorModalOpen, setIsSetorModalOpen] = useState(false);
  const [isMovimentacaoModalOpen, setIsMovimentacaoModalOpen] = useState(false);
  const [isDevolucaoModalOpen, setIsDevolucaoModalOpen] = useState(false);
  const [isRelatorioModalOpen, setIsRelatorioModalOpen] = useState(false);
  const [isEspelhoOpen, setIsEspelhoOpen] = useState(false);
  const [dadosReimpressao, setDadosReimpressao] = useState<any | null>(null);
  const [loadingMovimentacao, setLoadingMovimentacao] = useState(false);

  // Filtros Avançados
  const [setores, setSetores] = useState<Setor[]>([]);
  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);

  const [filtroProdutoId, setFiltroProdutoId] = useState('');
  const [filtroEstoqueId, setFiltroEstoqueId] = useState('');
  const [filtroSetorId, setFiltroSetorId] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'ENTRADA' | 'SAIDA' | 'DEVOLUCAO' | ''>('');
  const [filtroDataInicio, setFiltroDataInicio] = useState('');
  const [filtroDataFim, setFiltroDataFim] = useState('');
  const [filtroCodigoPedido, setFiltroCodigoPedido] = useState('');

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  // Carregar dados de apoio para os filtros ao abrir a página
  useEffect(() => {
    carregarListasFiltro();
  }, []);

  // Carregar listagem principal sempre que a página ou ordenação mudar
  useEffect(() => {
    carregarMovimentacoes(paginaAtual, filtroSetorId, filtroProdutoId, filtroEstoqueId, filtroTipo, filtroDataInicio, filtroDataFim, filtroCodigoPedido, ordering);
  }, [paginaAtual, ordering]);

  async function carregarListasFiltro() {
    try {
      const [resSetores, resEstoques, resProdutos] = await Promise.all([
        setorService.lists(0, 500),
        estoqueService.lists(0, 500),
        produtoService.lists(0, 1000)
      ]);
      setSetores(resSetores.dados || []);
      setEstoques(resEstoques.dados || []);
      setProdutos(resProdutos.dados || []);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      console.error('Erro ao carregar filtros', axiosError.response?.data?.detail || axiosError.message);
    }
  }

  async function carregarMovimentacoes(
    pagina: number,
    setorId: string = filtroSetorId,
    produtoId: string = filtroProdutoId,
    estoqueId: string = filtroEstoqueId,
    tipo: string = filtroTipo,
    dataInicio: string = filtroDataInicio,
    dataFim: string = filtroDataFim,
    codigoPedido: string = filtroCodigoPedido,
    ordenacao: string | undefined = ordering
  ) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await movimentacaoService.lists(
        skip,
        limit,
        setorId ? Number(setorId) : undefined,
        produtoId ? Number(produtoId) : undefined,
        estoqueId ? Number(estoqueId) : undefined,
        tipo ? (tipo as TipoMovimentacao) : undefined,
        dataInicio || undefined,
        dataFim || undefined,
        codigoPedido || undefined,
        ordenacao
      );
      setMovimentacoes(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro('Erro ao buscar movimentações de estoque: ' + (axiosError.response?.data?.detail || axiosError.message));
    } finally {
      setLoading(false);
    }
  }

  async function carregarMovimentacaoPorId(id: number): Promise<MovimentacaoEstoque | null> {
    try {
      setLoadingMovimentacao(true);
      const movimentacao = await movimentacaoService.getById(id);
      return movimentacao;
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar movimentação: ' + (axiosError.response?.data?.detail || axiosError.message));
      return null;
    } finally {
      setLoadingMovimentacao(false);
    }
  }

  const handleFiltrar = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarMovimentacoes(1);
  };

  const limparFiltros = async () => {
    setFiltroProdutoId('');
    setFiltroSetorId('');
    setFiltroEstoqueId('');
    setFiltroTipo('');
    setFiltroDataInicio('');
    setFiltroDataFim('');
    setFiltroCodigoPedido('');
    setPaginaAtual(1);
    await carregarMovimentacoes(1, '', '', '', '', '', '', '');
  };

  const handleReimprimirEspelho = async (lote: MovimentacaoEstoque) => {
    const movCompleta = await carregarMovimentacaoPorId(lote.id);
    if (!movCompleta) return;

    setDadosReimpressao({
      tipo: movCompleta.tipo,
      tipoEntrada: movCompleta.tipo_entrada,
        dataMovimentacao: movCompleta.data_movimentacao,
        codigoPedido: movCompleta.codigo_pedido,
        numeroNotaFiscal: movCompleta.numero_nota_fiscal,
        nomeFornecedor: movCompleta.fornecedor?.razao_social,
        nomeSetor: movCompleta.setor?.nome,
        nomeEstoqueOrigem: movCompleta.itens[0]?.estoque_origem?.nome,
        nomeEstoqueDestino: movCompleta.itens[0]?.estoque_destino?.nome,
        internacao: movCompleta.internacao,
        internacao_id: movCompleta.internacao_id,
        paciente_nome: movCompleta.internacao?.paciente?.nome,
        paciente_prontuario: movCompleta.internacao?.paciente?.numero_prontuario || movCompleta.internacao?.paciente?.id,
        leito: movCompleta.internacao?.leito?.numero,
        enfermaria: movCompleta.internacao?.setor?.nome,
        data_internacao: movCompleta.internacao?.data_internacao,
        atendimento_id: movCompleta.atendimento_id,
        atendimento: movCompleta.atendimento,
        prescricao_id: movCompleta.prescricao_id,
        prescricao: movCompleta.prescricao,
      itens: movCompleta.itens.map((i: any) => ({
          ...i,
          produto_nome: i.produto?.nome || '',
          produto_unidade: i.produto?.unidade?.sigla || '',
          numero_lote_display: i.lote?.numero_lote || ''
        })),
      totalItens: movCompleta.itens.length,
      totalQtd: movCompleta.itens.reduce((acc, i) => acc + i.quantidade, 0),
      valorTotalGeral: movCompleta.itens.reduce((acc, i) => acc + i.valor_total, 0)
    });
    setIsEspelhoOpen(true);
  };

  return {
    movimentacoes,
    loading,
    erro,
    isSetorModalOpen, setIsSetorModalOpen,
    isMovimentacaoModalOpen, setIsMovimentacaoModalOpen,
    isDevolucaoModalOpen, setIsDevolucaoModalOpen,
    isRelatorioModalOpen, setIsRelatorioModalOpen,
    isEspelhoOpen, setIsEspelhoOpen,
    dadosReimpressao,
    loadingMovimentacao,
    setores,
    estoques,
    produtos,
    filtroProdutoId, setFiltroProdutoId,
    filtroEstoqueId, setFiltroEstoqueId,
    filtroSetorId, setFiltroSetorId,
    filtroTipo, setFiltroTipo,
    filtroDataInicio, setFiltroDataInicio,
    filtroDataFim, setFiltroDataFim,
    filtroCodigoPedido, setFiltroCodigoPedido,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    handleFiltrar,
    limparFiltros,
    handleReimprimirEspelho,
    carregarListasFiltro,
    carregarMovimentacoes,
    carregarMovimentacaoPorId
  };
}
