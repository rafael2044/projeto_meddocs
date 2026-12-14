import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { monitorizacaoService } from '@/services/monitorizacaoService';
import { Monitorizacao } from '@/types/internacao/monitorizacao';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useMonitorizacoes() {
  const [monitorizacoes, setMonitorizacoes] = useState<Monitorizacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [monitorizacaoParaExcluir, setMonitorizacaoParaExcluir] = useState<Monitorizacao | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [monitorizacaoEditando, setMonitorizacaoEditando] = useState<Monitorizacao | null>(null);
  const [monitorizacaoParaAlternarStatus, setMonitorizacaoParaAlternarStatus] = useState<Monitorizacao | null>(null);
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
    carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarMonitorizacoes(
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
      const resposta = await monitorizacaoService.listar(skip, limit, termo || undefined, ativoBool, ordenacao);
      setMonitorizacoes(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar as monitorizações.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarMonitorizacoes(buscaInput, 1, filtroAtivo);
  };

  const confirmarExclusao = async () => {
    if (!monitorizacaoParaExcluir) return;
    setIsExcluindo(true);
    try {
      await monitorizacaoService.excluir(monitorizacaoParaExcluir.id);
      toast.success('Monitorização excluída com sucesso!');
      setMonitorizacaoParaExcluir(null);
      carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir esta monitorização (pode estar vinculada a um produto).';
      toast.error(mensagem);
      setMonitorizacaoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatus = async () => {
    if (!monitorizacaoParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !monitorizacaoParaAlternarStatus.ativo;
      await monitorizacaoService.atualizar(monitorizacaoParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Monitorização ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      setMonitorizacaoParaAlternarStatus(null);
      carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível alterar o status da monitorização.';
      toast.error(mensagem);
      setMonitorizacaoParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    monitorizacoes,
    loading,
    erro,
    monitorizacaoParaExcluir, setMonitorizacaoParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    monitorizacaoEditando, setMonitorizacaoEditando,
    monitorizacaoParaAlternarStatus, setMonitorizacaoParaAlternarStatus,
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
    carregarMonitorizacoes
  };
}
