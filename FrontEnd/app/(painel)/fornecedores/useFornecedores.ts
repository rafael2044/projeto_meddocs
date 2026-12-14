import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { fornecedorService } from '@/services/fornecedorService';
import { Fornecedor, FornecedorUpdate } from '@/types/estoque/fornecedor';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useFornecedores() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [buscaInput, setBuscaInput] = useState('');
  const [buscaCNPJ, setBuscaCNPJ] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  // Estados dos Modais e Ações
  const [fornecedorEditando, setFornecedorEditando] = useState<Fornecedor | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);

  const [fornecedorParaAlternarStatus, setFornecedorParaAlternarStatus] = useState<Fornecedor | null>(null);
  const [fornecedorParaExcluir, setFornecedorParaExcluir] = useState<Fornecedor | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);
  const [isExcluindo, setIsExcluindo] = useState(false);

  // Visualização Rápida
  const [fornecedorVisualizando, setFornecedorVisualizando] = useState<Fornecedor | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarFornecedores(pagina: number, razao?: string, cnpj?: string, ativoStr?: string, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const ativoParam = ativoStr === '' ? undefined : ativoStr === 'true';

      const resposta = await fornecedorService.lists(skip, limit, razao || undefined, cnpj || undefined, ativoParam, ordenacao);

      setFornecedores(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      setErro('Não foi possível carregar a lista de fornecedores.');
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarFornecedores(1, buscaInput, buscaCNPJ, filtroAtivo);
  };

  const confirmarAlteracaoStatus = async () => {
    if (!fornecedorParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !fornecedorParaAlternarStatus.ativo;
      await fornecedorService.update(fornecedorParaAlternarStatus.id, { ativo: novoStatus } as FornecedorUpdate);
      toast.success(`Fornecedor ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setFornecedorParaAlternarStatus(null);
      carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao alterar o status do fornecedor.');
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!fornecedorParaExcluir) return;
    setIsExcluindo(true);
    try {
      await fornecedorService.delete(fornecedorParaExcluir.id);
      toast.success('Fornecedor excluído com sucesso!');
      setFornecedorParaExcluir(null);
      carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este fornecedor (pode estar vinculado a um prontuário).');
      setFornecedorParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const handleVisualizarFornecedor = async (id: number) => {
    try {
      const fornecedorCompleto = await fornecedorService.findById(id);
      setFornecedorVisualizando(fornecedorCompleto);
      setIsViewModalOpen(true);
    } catch (error) {
      toast.error('Não foi possível carregar os dados do fornecedor.');
    }
  };

  return {
    fornecedores,
    loading,
    erro,
    buscaInput, setBuscaInput,
    buscaCNPJ, setBuscaCNPJ,
    filtroAtivo, setFiltroAtivo,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    fornecedorEditando, setFornecedorEditando,
    isFormModalOpen, setIsFormModalOpen,
    fornecedorParaAlternarStatus, setFornecedorParaAlternarStatus,
    fornecedorParaExcluir, setFornecedorParaExcluir,
    isAlterandoStatus,
    isExcluindo,
    fornecedorVisualizando,
    isViewModalOpen, setIsViewModalOpen,
    handleBusca,
    confirmarAlteracaoStatus,
    confirmarExclusao,
    handleVisualizarFornecedor,
    carregarFornecedores
  };
}
