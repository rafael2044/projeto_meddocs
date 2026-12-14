import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { tipoExameService } from '@/services/tipoExameService';
import { TipoExame } from '@/types/assistencial/fichaExame';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useTiposExame() {
  const [tiposExame, setTiposExame] = useState<TipoExame[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [tipoExameParaExcluir, setTipoExameParaExcluir] = useState<TipoExame | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tipoExameEditando, setTipoExameEditando] = useState<TipoExame | null>(null);
  const [tipoExameParaAlternarStatus, setTipoExameParaAlternarStatus] = useState<TipoExame | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  // Paginação e Busca
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');
  const limit = 10;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarTiposExame(buscaInput, paginaAtual, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarTiposExame(
    termo: string,
    pagina: number,
    ativo?: string,
    ordenacao: string | undefined = ordering,
  ) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await tipoExameService.listar(
        skip,
        limit,
        ativoBool,
        termo || undefined,
        ordenacao,
      );
      setTiposExame(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar os tipos de exame.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarTiposExame(buscaInput, 1, filtroAtivo, ordering);
  };

  const confirmarExclusao = async () => {
    if (!tipoExameParaExcluir) return;
    setIsExcluindo(true);
    try {
      await tipoExameService.excluir(tipoExameParaExcluir.id);
      toast.success('Tipo de exame excluído com sucesso!');
      setTipoExameParaExcluir(null);
      carregarTiposExame(buscaInput, paginaAtual, filtroAtivo, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir este tipo de exame (pode estar vinculado a um exame).';
      toast.error(mensagem);
      setTipoExameParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatus = async () => {
    if (!tipoExameParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !tipoExameParaAlternarStatus.ativo;
      await tipoExameService.atualizar(tipoExameParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Tipo de exame ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setTipoExameParaAlternarStatus(null);
      carregarTiposExame(buscaInput, paginaAtual, filtroAtivo, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível alterar o status do tipo de exame.';
      toast.error(mensagem);
      setTipoExameParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    tiposExame,
    loading,
    erro,
    tipoExameParaExcluir, setTipoExameParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    tipoExameEditando, setTipoExameEditando,
    tipoExameParaAlternarStatus, setTipoExameParaAlternarStatus,
    isAlterandoStatus,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    filtroAtivo, setFiltroAtivo,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    alternarStatus,
    carregarTiposExame
  };
}