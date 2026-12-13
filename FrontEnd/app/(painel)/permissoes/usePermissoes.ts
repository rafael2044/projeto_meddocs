import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { permissaoService } from '@/services/permissaoService';
import { Permissao } from '@/types/accounts/auth';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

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

  useEffect(() => {
    carregarPermissoes(buscaInput, paginaAtual, filtroStatus);
  }, [paginaAtual, filtroStatus]);

  async function carregarPermissoes(
    termo: string,
    pagina: number,
    status: FiltroStatusPermissao = filtroStatus,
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
    carregarPermissoes(buscaInput, 1, filtroStatus);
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
      carregarPermissoes(buscaInput, paginaAtual, filtroStatus);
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
    handleBusca,
    confirmarAlternarStatus,
    carregarPermissoes,
  };
}
