import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { profissionalService } from '@/services/profissionalService';
import { Profissional } from '@/types/accounts/profissional';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useProfissionais() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEspecialidadeModalOpen, setIsEspecialidadeModalOpen] = useState(false);
  const [isConselhoModalOpen, setIsConselhoModalOpen] = useState(false);
  const [profissionalEditando, setProfissionalEditando] = useState<Profissional | null>(null);
  const [profissionalParaExcluir, setProfissionalParaExcluir] = useState<Profissional | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const [tipoProfissional, setTipoProfissional] = useState('');
  const [nivelProfissional, setNivelProfissional] = useState('');
  const limit = 10;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarProfissionais(buscaInput, paginaAtual, ordering);
  }, [paginaAtual, tipoProfissional, nivelProfissional, ordering]);

  async function carregarProfissionais(
    termo: string,
    pagina: number,
    ordenacao: string | undefined = ordering,
  ) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await profissionalService.listar(
        skip,
        limit,
        termo || undefined,
        tipoProfissional || undefined,
        nivelProfissional || undefined,
        ordenacao,
      );
      setProfissionais(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao buscar profissionais.');
      setErro(axiosError.response?.data?.detail || 'Erro ao buscar profissionais.');
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarProfissionais(buscaInput, 1, ordering);
  };

  const confirmarExclusao = async () => {
    if (!profissionalParaExcluir) return;
    setIsExcluindo(true);
    try {
      await profissionalService.excluir(profissionalParaExcluir.id);
      toast.success('Profissional excluído com sucesso!');
      setProfissionalParaExcluir(null);
      carregarProfissionais(buscaInput, paginaAtual, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este profissional (pode estar vinculado a um atendimento).');
      setProfissionalParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  return {
    profissionais,
    loading,
    erro,
    isModalOpen, setIsModalOpen,
    isEspecialidadeModalOpen, setIsEspecialidadeModalOpen,
    isConselhoModalOpen, setIsConselhoModalOpen,
    profissionalEditando, setProfissionalEditando,
    profissionalParaExcluir, setProfissionalParaExcluir,
    isExcluindo,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    tipoProfissional, setTipoProfissional,
    nivelProfissional, setNivelProfissional,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    carregarProfissionais
  };
}
