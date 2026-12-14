import { useCallback, useState, useEffect, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { produtoService } from '@/services/produtoService';
import { estoqueService } from '@/services/estoqueService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { Produto, Estoque } from '@/types/estoque/estoque';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useProduto() {
  // Estados da Listagem e Filtros
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);
  
  const [buscaInput, setBuscaInput] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState<string>('');
  const [filtroSubcategoria, setFiltroSubcategoria] = useState<string>('');
  const [filtroEstoque, setFiltroEstoque] = useState<string>('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');
  
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  // Estados do Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEstoqueModalOpen, setIsEstoqueModalOpen] = useState(false);
  const [isGrupoFarmacologicoModalOpen, setIsGrupoFarmacologicoModalOpen] = useState(false);
  const [produtoEditando, setProdutoEditando] = useState<Produto | null>(null);
  const [loadingProduto, setLoadingProduto] = useState(false);
  
  // Estados de Status
  const [produtoParaAlternarStatus, setProdutoParaAlternarStatus] = useState<Produto | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  // Carregar dados de apoio (Estoques e Categorias para os filtros da listagem)
  useEffect(() => {
    carregarEstoques();
    carregarCategorias();
  }, []);

  // Carregar produtos quando paginação ou filtros mudarem
  useEffect(() => {
    carregarProdutos(busca, paginaAtual, filtroCategoria, filtroSubcategoria, filtroAtivo, filtroEstoque, ordering);
  }, [paginaAtual, filtroCategoria, filtroSubcategoria, filtroAtivo, filtroEstoque, busca, ordering]);

  async function carregarEstoques() {
    try {
      const resEstoques = await estoqueService.lists(0, 100, undefined, true);
      setEstoques(resEstoques.dados || resEstoques);
    } catch (error) {
      console.error('Erro ao carregar estoques', error);
    }
  }

  async function carregarCategorias() {
    try {
      const resCategorias = await categoriaProdutoService.listar();
      setCategorias(resCategorias || []);
    } catch (error) {
      console.error('Erro ao carregar categorias', error);
    }
  }

  async function carregarProdutos(termo: string, pagina: number, fCategoria: string, fSubcategoria: string, fAtivo: string, fEstoque: string, ordenacao: string | undefined = ordering) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const ativoParam = fAtivo === '' ? undefined : fAtivo === 'true';
      const estoqueParam = fEstoque ? Number(fEstoque) : undefined;
      // O backend casa a categoria informada e todos os seus descendentes
      const categoriaParam = Number(fSubcategoria || fCategoria) || undefined;
      const resposta = await produtoService.lists(skip, limit, termo || undefined, categoriaParam, estoqueParam, undefined, ativoParam, undefined, undefined, undefined, undefined, ordenacao);
      
      setProdutos(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      setErro('Não foi possível carregar a lista de produtos.');
    } finally {
      setLoadingList(false);
    }
  }

  const confirmarAlteracaoStatus = async () => {
    if (!produtoParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !produtoParaAlternarStatus.ativo;
      await produtoService.update(produtoParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Produto ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setProdutoParaAlternarStatus(null);
      carregarProdutos(busca, paginaAtual, filtroCategoria, filtroSubcategoria, filtroAtivo, filtroEstoque);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não foi possível alterar o status do produto.');
      setProdutoParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBuscaSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBusca(buscaInput);
  };

  const reloadProdutos = () => carregarProdutos(busca, paginaAtual, filtroCategoria, filtroSubcategoria, filtroAtivo, filtroEstoque);

  const carregarProdutoPorId = async (id: number): Promise<Produto | null> => {
    try {
      setLoadingProduto(true);
      return await produtoService.getById(id);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao carregar produto.');
      return null;
    } finally {
      setLoadingProduto(false);
    }
  };

  return {
    produtos,
    estoques,
    categorias,
    buscaInput, setBuscaInput,
    busca,
    filtroCategoria, setFiltroCategoria,
    filtroSubcategoria, setFiltroSubcategoria,
    filtroEstoque, setFiltroEstoque,
    filtroAtivo, setFiltroAtivo,
    loadingList,
    loadingProduto,
    erro,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    isModalOpen, setIsModalOpen,
    isEstoqueModalOpen, setIsEstoqueModalOpen,
    produtoEditando, setProdutoEditando,
    isGrupoFarmacologicoModalOpen,  setIsGrupoFarmacologicoModalOpen,
    produtoParaAlternarStatus, setProdutoParaAlternarStatus,
    isAlterandoStatus,
    confirmarAlteracaoStatus,
    handleBuscaSubmit,
    reloadProdutos,
    carregarEstoques,
    carregarCategorias,
    carregarProdutoPorId
  };
}
