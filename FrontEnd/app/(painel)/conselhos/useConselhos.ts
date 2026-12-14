import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { conselhoService } from '@/services/conselhoService';
import { Conselho } from '@/types/accounts/profissional';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useConselhos() {
  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [conselhoParaExcluir, setConselhoParaExcluir] = useState<Conselho | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [conselhoEditando, setConselhoEditando] = useState<Conselho | null>(null);

  // Paginação e Busca
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const limit = 10;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarConselhos(buscaInput, paginaAtual, ordering);
  }, [paginaAtual, ordering]);

  async function carregarConselhos(
    termo: string,
    pagina: number,
    ordenacao: string | undefined = ordering,
  ) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await conselhoService.listar(skip, limit, termo || undefined, ordenacao);
      setConselhos(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar os conselhos.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarConselhos(buscaInput, 1, ordering);
  };

  const confirmarExclusao = async () => {
    if (!conselhoParaExcluir) return;
    setIsExcluindo(true);
    try {
      await conselhoService.deletar(conselhoParaExcluir.id);
      toast.success('Conselho excluído com sucesso!');
      setConselhoParaExcluir(null);
      carregarConselhos(buscaInput, paginaAtual, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir este conselho (pode estar vinculado a um profissional).';
      toast.error(mensagem);
      setConselhoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  return {
    conselhos,
    loading,
    erro,
    conselhoParaExcluir, setConselhoParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    conselhoEditando, setConselhoEditando,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    carregarConselhos
  };
}
