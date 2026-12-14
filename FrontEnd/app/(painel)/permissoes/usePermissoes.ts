import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { permissaoService } from '@/services/permissaoService';
import { Permissao } from '@/types/accounts/auth';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export type FiltroStatusPermissao = 'TODAS' | 'ATIVAS' | 'INATIVAS';

export function usePermissoes() {
  const [permissoes, setPermissoes] = useState<Permissao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroStatus, setFiltroStatus] = useState<FiltroStatusPermissao>('TODAS');
  const [permissaoParaAlternar, setPermissaoParaAlternar] = useState<Permissao | null>(null);
  const [isAlternando, setIsAlternando] = useState(false);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const limit = 10;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarPermissoes(buscaInput, paginaAtual, filtroStatus, ordering);
  }, [paginaAtual, filtroStatus, ordering]);

  async function carregarPermissoes(
    termo: string,
    pagina: number,
    status: FiltroStatusPermissao = filtroStatus,
    ordenacao: string | undefined = ordering,
  ) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const ativoParam =
        status === 'ATIVAS' ? true : status === 'INATIVAS' ? false : undefined;
      const resposta = await permissaoService.listar(
        skip,
        limit,
        termo || undefined,
        undefined,
        ativoParam,
        ordenacao,
      );

      setPermissoes(resposta.dados || resposta);
      setTotalPaginas(resposta.total_paginas || 1);
      setTotalRegistros(resposta.total || 0);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(
        'Não foi possível carregar a lista de permissões: ' +
          (axiosError.response?.data?.detail || axiosError.message),
      );
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarPermissoes(buscaInput, 1, filtroStatus, ordering);
  };

  const alterarFiltroStatus = (novoStatus: FiltroStatusPermissao) => {
    setFiltroStatus(novoStatus);
    setPaginaAtual(1);
  };

  const confirmarAlternarStatus = async () => {
    if (!permissaoParaAlternar) return;
    const novoAtivo = !permissaoParaAlternar.ativo;
    setIsAlternando(true);
    try {
      await permissaoService.atualizarStatus(permissaoParaAlternar.id, novoAtivo);
      toast.success(
        novoAtivo
          ? `Permissão "${permissaoParaAlternar.nome}" reativada com sucesso!`
          : `Permissão "${permissaoParaAlternar.nome}" desativada globalmente.`,
      );
      setPermissaoParaAlternar(null);
      carregarPermissoes(buscaInput, paginaAtual, filtroStatus, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        axiosError.response?.data?.detail || 'Erro ao alterar o status da permissão.',
      );
      setPermissaoParaAlternar(null);
    } finally {
      setIsAlternando(false);
    }
  };

  return {
    permissoes,
    loading,
    erro,
    filtroStatus,
    alterarFiltroStatus,
    permissaoParaAlternar,
    setPermissaoParaAlternar,
    isAlternando,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    ordering,
    toggleSort,
    handleBusca,
    confirmarAlternarStatus,
    carregarPermissoes,
  };
}
