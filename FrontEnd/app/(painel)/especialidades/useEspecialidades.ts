import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { especialidadeService } from '@/services/especialidadeService';
import { Especialidade } from '@/types/accounts/profissional';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useEspecialidades() {
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [especialidadeParaExcluir, setEspecialidadeParaExcluir] = useState<Especialidade | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [especialidadeEditando, setEspecialidadeEditando] = useState<Especialidade | null>(null);
  const [especialidadeParaAlternarStatus, setEspecialidadeParaAlternarStatus] = useState<Especialidade | null>(null);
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
    carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarEspecialidades(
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
      const resposta = await especialidadeService.listar(
        skip,
        limit,
        termo || undefined,
        ativoBool,
        ordenacao,
      );
      setEspecialidades(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar as especialidades.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarEspecialidades(buscaInput, 1, filtroAtivo, ordering);
  };

  const confirmarExclusao = async () => {
    if (!especialidadeParaExcluir) return;
    setIsExcluindo(true);
    try {
      await especialidadeService.excluir(especialidadeParaExcluir.id);
      toast.success('Especialidade excluída com sucesso!');
      setEspecialidadeParaExcluir(null);
      carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir esta especialidade (pode estar vinculada a um profissional).';
      toast.error(mensagem);
      setEspecialidadeParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatus = async () => {
    if (!especialidadeParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !especialidadeParaAlternarStatus.ativo;
      await especialidadeService.update(especialidadeParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Especialidade ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      setEspecialidadeParaAlternarStatus(null);
      carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível alterar o status da especialidade.';
      toast.error(mensagem);
      setEspecialidadeParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    especialidades,
    loading,
    erro,
    especialidadeParaExcluir, setEspecialidadeParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    especialidadeEditando, setEspecialidadeEditando,
    especialidadeParaAlternarStatus, setEspecialidadeParaAlternarStatus,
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
    carregarEspecialidades
  };
}
