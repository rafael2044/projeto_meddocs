import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { TipoDosagem } from '@/types/estoque/medicamento';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useTiposDosagem() {
  const [tiposDosagem, setTiposDosagem] = useState<TipoDosagem[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [tipoDosagemParaExcluir, setTipoDosagemParaExcluir] = useState<TipoDosagem | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tipoDosagemEditando, setTipoDosagemEditando] = useState<TipoDosagem | null>(null);
  const [tipoDosagemParaAlternarStatus, setTipoDosagemParaAlternarStatus] = useState<TipoDosagem | null>(null);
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
    carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarTiposDosagem(termo: string, pagina: number, ativo?: string, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await tipoDosagemService.listar(skip, limit, termo || undefined, ativoBool, ordenacao);
      setTiposDosagem(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar os tipos de dosagem.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarTiposDosagem(buscaInput, 1, filtroAtivo);
  };

  const confirmarExclusao = async () => {
    if (!tipoDosagemParaExcluir) return;
    setIsExcluindo(true);
    try {
      await tipoDosagemService.excluir(tipoDosagemParaExcluir.id);
      toast.success('Tipo de dosagem excluído com sucesso!');
      setTipoDosagemParaExcluir(null);
      carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir este tipo de dosagem (pode estar vinculado a um produto).';
      toast.error(mensagem);
      setTipoDosagemParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatus = async () => {
    if (!tipoDosagemParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !tipoDosagemParaAlternarStatus.ativo;
      await tipoDosagemService.atualizar(tipoDosagemParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Tipo de dosagem ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setTipoDosagemParaAlternarStatus(null);
      carregarTiposDosagem(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível alterar o status do tipo de dosagem.';
      toast.error(mensagem);
      setTipoDosagemParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    tiposDosagem,
    loading,
    erro,
    tipoDosagemParaExcluir, setTipoDosagemParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    tipoDosagemEditando, setTipoDosagemEditando,
    tipoDosagemParaAlternarStatus, setTipoDosagemParaAlternarStatus,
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
    carregarTiposDosagem
  };
}
