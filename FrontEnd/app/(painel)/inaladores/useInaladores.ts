import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { inaladorService } from '@/services/inaladorService';
import { Inalador } from '@/types/internacao/inalador';

export function useInaladores() {
  const [inaladores, setInaladores] = useState<Inalador[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [inaladorParaExcluir, setInaladorParaExcluir] = useState<Inalador | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inaladorEditando, setInaladorEditando] = useState<Inalador | null>(null);
  const [inaladorParaAlternarStatus, setInaladorParaAlternarStatus] = useState<Inalador | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  // Paginação e Busca
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');
  const limit = 10;

  useEffect(() => {
    carregarInaladores(buscaInput, paginaAtual, filtroAtivo);
  }, [paginaAtual, filtroAtivo]);

  async function carregarInaladores(termo: string, pagina: number, ativo?: string) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await inaladorService.listar(skip, limit, termo || undefined, ativoBool);
      setInaladores(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar os inaladores.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarInaladores(buscaInput, 1, filtroAtivo);
  };

  const confirmarExclusao = async () => {
    if (!inaladorParaExcluir) return;
    setIsExcluindo(true);
    try {
      await inaladorService.excluir(inaladorParaExcluir.id);
      toast.success('Inalador excluído com sucesso!');
      setInaladorParaExcluir(null);
      carregarInaladores(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir este inalador (pode estar vinculado a um produto).';
      toast.error(mensagem);
      setInaladorParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatus = async () => {
    if (!inaladorParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !inaladorParaAlternarStatus.ativo;
      await inaladorService.update(inaladorParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Inalador ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setInaladorParaAlternarStatus(null);
      carregarInaladores(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível alterar o status do inalador.';
      toast.error(mensagem);
      setInaladorParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    inaladores,
    loading,
    erro,
    inaladorParaExcluir, setInaladorParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    inaladorEditando, setInaladorEditando,
    inaladorParaAlternarStatus, setInaladorParaAlternarStatus,
    isAlterandoStatus,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    filtroAtivo, setFiltroAtivo,
    handleBusca,
    confirmarExclusao,
    alternarStatus,
    carregarInaladores
  };
}
