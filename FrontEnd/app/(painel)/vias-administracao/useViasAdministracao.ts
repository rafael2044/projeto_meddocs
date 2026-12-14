import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import { ViaAdministracao } from '@/types/estoque/medicamento';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useViasAdministracao() {
  const [viasAdministracao, setViasAdministracao] = useState<ViaAdministracao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [viaAdministracaoParaExcluir, setViaAdministracaoParaExcluir] = useState<ViaAdministracao | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viaAdministracaoEditando, setViaAdministracaoEditando] = useState<ViaAdministracao | null>(null);
  const [viaAdministracaoParaAlternarStatus, setViaAdministracaoParaAlternarStatus] = useState<ViaAdministracao | null>(null);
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
    carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarViasAdministracao(termo: string, pagina: number, ativo?: string, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await viaAdministracaoService.listar(skip, limit, termo || undefined, ativoBool, undefined, undefined, ordenacao);
      setViasAdministracao(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar as vias de administração.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarViasAdministracao(buscaInput, 1, filtroAtivo);
  };

  const confirmarExclusao = async () => {
    if (!viaAdministracaoParaExcluir) return;
    setIsExcluindo(true);
    try {
      await viaAdministracaoService.excluir(viaAdministracaoParaExcluir.id);
      toast.success('Via de administração excluída com sucesso!');
      setViaAdministracaoParaExcluir(null);
      carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir esta via de administração (pode estar vinculada a um produto).';
      toast.error(mensagem);
      setViaAdministracaoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatus = async () => {
    if (!viaAdministracaoParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !viaAdministracaoParaAlternarStatus.ativo;
      await viaAdministracaoService.atualizar(viaAdministracaoParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Via de administração ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      setViaAdministracaoParaAlternarStatus(null);
      carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível alterar o status da via de administração.';
      toast.error(mensagem);
      setViaAdministracaoParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    viasAdministracao,
    loading,
    erro,
    viaAdministracaoParaExcluir, setViaAdministracaoParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    viaAdministracaoEditando, setViaAdministracaoEditando,
    viaAdministracaoParaAlternarStatus, setViaAdministracaoParaAlternarStatus,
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
    carregarViasAdministracao
  };
}