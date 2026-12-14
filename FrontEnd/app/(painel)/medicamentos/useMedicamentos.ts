import { useCallback, useEffect, useState, useMemo, FormEvent } from 'react';
import { getApiErrorMessage } from '@/utils/apiError';
import { produtoService } from '@/services/produtoService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { Produto } from '@/types/estoque/estoque';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { sortClientRows, useTableSort } from '@/components/SortableColumnHeader';

export type FiltroResponsavel = 'TODOS' | 'FARMACIA' | 'NUTRICAO';
export type FiltroStatus = 'TODOS' | 'PENDENTE' | 'COMPLETO';

export function useMedicamentos() {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [produtoSelecionado, setProdutoSelecionado] = useState<Produto | null>(null);

  // Busca e filtros
  const [buscaInput, setBuscaInput] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroResponsavel, setFiltroResponsavel] = useState<FiltroResponsavel>('TODOS');
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('TODOS');

  // Paginação (client-side sobre a lista de pendentes)
  const [paginaAtual, setPaginaAtual] = useState(1);
  const limit = 10;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarProdutos(busca);
    carregarCategorias();
  }, []);

  async function carregarProdutos(termo: string) {
    try {
      setLoading(true);
      const resposta = await produtoService.lists(0, 5000, termo || undefined);
      setProdutos(resposta.dados);
      setErro('');
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os produtos pendentes.'));
    } finally {
      setLoading(false);
    }
  }

  async function carregarCategorias() {
    try {
      const resposta = await categoriaProdutoService.listar();
      setCategorias(resposta);
    } catch (error) {
      console.error('Erro ao carregar categorias', error);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarProdutos(buscaInput);
    setBusca(buscaInput);
  };

  const produtosFiltrados = useMemo(() => {
    return produtos.filter((produto) => {
      // Apenas produtos gerenciados pela farmácia (medicamentos)
      if (produto.gerenciado_por !== 'FARMACIA') return false;
      if (filtroStatus === 'PENDENTE' && produto.status_cadastro !== 'PENDENTE') return false;
      if (filtroStatus === 'COMPLETO' && produto.status_cadastro !== 'COMPLETO') return false;
      return true;
    });
  }, [produtos, filtroStatus]);

  const produtosOrdenados = useMemo(
    () => sortClientRows(produtosFiltrados, ordering),
    [produtosFiltrados, ordering]
  );

  const totalRegistros = produtosOrdenados.length;
  const totalPaginas = Math.max(1, Math.ceil(totalRegistros / limit));

  const produtosPaginados = useMemo(
    () => produtosOrdenados.slice((Math.min(paginaAtual, totalPaginas) - 1) * limit, Math.min(paginaAtual, totalPaginas) * limit),
    [produtosOrdenados, paginaAtual, totalPaginas]
  );

  const categoriaLabel = (produto: Produto) => {
    const categoria = produto.categoria;
    if (!categoria) return '—';
    const pai = categoria.categoria_pai_id ? categorias.find((item) => item.id === categoria.categoria_pai_id) : null;
    return pai ? `${pai.nome} / ${categoria.nome}` : categoria.nome;
  };

  const abrirMedicamento = (produto: Produto) => {
    setProdutoSelecionado(produto);
    setIsModalOpen(true);
  };

  const abrirNovoMedicamento = () => {
    setProdutoSelecionado(null);
    setIsModalOpen(true);
  };

  return {
    produtos: produtosPaginados,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    produtoSelecionado,
    buscaInput,
    setBuscaInput,
    filtroResponsavel,
    setFiltroResponsavel,
    filtroStatus,
    setFiltroStatus,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    handleBusca,
    categoriaLabel,
    abrirMedicamento,
    abrirNovoMedicamento,
    carregarProdutos,
    busca
  };
}
