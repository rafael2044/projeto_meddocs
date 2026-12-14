import { useEffect, useState, useMemo, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '@/utils/apiError';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { sortClientRows, useTableSort } from '@/components/SortableColumnHeader';

export type FiltroStatusCategoria = 'ATIVAS' | 'INATIVAS' | 'TODAS';

export function useCategoriaProdutos() {
  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [categoriaParaExcluir, setCategoriaParaExcluir] = useState<CategoriaProduto | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<CategoriaProduto | null>(null);

  // Busca e filtros (a listagem da API retornar a árvore completa)
  const [buscaInput, setBuscaInput] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatusCategoria>('TODAS');
  const { ordering, toggleSort } = useTableSort();

  useEffect(() => {
    carregarCategorias();
  }, []);

  async function carregarCategorias() {
    try {
      setLoading(true);
      const resposta = await categoriaProdutoService.listar();
      setCategorias(resposta);
      setErro('');
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar as categorias.'));
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setBusca(buscaInput);
  };

  const categoriasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtradas = categorias.filter((categoria) => {
      if (filtroStatus === 'ATIVAS' && !categoria.ativo) return false;
      if (filtroStatus === 'INATIVAS' && categoria.ativo) return false;
      if (termo && !categoria.nome.toLowerCase().includes(termo) && !categoria.sigla.toLowerCase().includes(termo)) {
        return false;
      }
      return true;
    });
    return sortClientRows(filtradas, ordering);
  }, [categorias, busca, filtroStatus, ordering]);

  const nomeCategoriaPai = (categoria: CategoriaProduto) => {
    if (!categoria.categoria_pai_id) return '—';
    return categorias.find((item) => item.id === categoria.categoria_pai_id)?.nome || '—';
  };

  const alternarStatus = async (categoria: CategoriaProduto) => {
    try {
      await categoriaProdutoService.update(categoria.id, { ativo: !categoria.ativo });
      toast.success(categoria.ativo ? 'Categoria desativada!' : 'Categoria ativada!');
      carregarCategorias();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o status da categoria.'));
    }
  };

  const confirmarExclusao = async () => {
    if (!categoriaParaExcluir) return;
    setIsExcluindo(true);
    try {
      await categoriaProdutoService.excluir(categoriaParaExcluir.id);
      toast.success('Categoria excluída com sucesso!');
      setCategoriaParaExcluir(null);
      carregarCategorias();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir esta categoria (pode estar vinculada a um produto ou subcategoria).'));
      setCategoriaParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  return {
    categorias,
    categoriasFiltradas,
    loading,
    erro,
    categoriaParaExcluir,
    setCategoriaParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    categoriaEditando,
    setCategoriaEditando,
    buscaInput,
    setBuscaInput,
    filtroStatus,
    setFiltroStatus,
    ordering,
    toggleSort,
    handleBusca,
    nomeCategoriaPai,
    alternarStatus,
    confirmarExclusao,
    carregarCategorias
  };
}
