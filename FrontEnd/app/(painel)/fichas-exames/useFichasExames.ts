import { useCallback, useEffect, useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { FichaExame } from '@/types/assistencial/fichaExame';
import { fichaExameService } from '@/services/fichaExameService';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useFichasExames() {
  const [fichas, setFichas] = useState<FichaExame[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [buscaNumFicha, setBuscaNumFicha] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [fichaSelecionadaId, setFichaSelecionadaId] = useState<number | null>(null);
  const [laudoSelecionadoId, setLaudoSelecionadoId] = useState<number | null>(null);
  const [isLaudoModalOpen, setIsLaudoModalOpen] = useState(false);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarFichas(buscaNumFicha, paginaAtual, ordering);
  }, [paginaAtual, ordering]);

  async function carregarFichas(numFicha: string, pagina: number, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await fichaExameService.listar(
        skip,
        limit,
        undefined,
        undefined,
        undefined,
        undefined,
        numFicha ? Number(numFicha) : undefined,
        ordenacao
      );

      setFichas(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Nao foi possivel carregar as fichas de exame.');
      setFichas([]);
      setTotalPaginas(1);
      setTotalRegistros(0);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarFichas(buscaNumFicha, 1, ordering);
  };

  const abrirFicha = (ficha_id: number) => {
    setFichaSelecionadaId(ficha_id);
    setIsViewModalOpen(true);
  };

  const abrirLaudo = (laudo_id: number) => {
    setLaudoSelecionadoId(laudo_id);
    setIsLaudoModalOpen(true);
  };

  return {
    fichas,
    loading,
    erro,
    buscaNumFicha, setBuscaNumFicha,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    isViewModalOpen, setIsViewModalOpen,
    fichaSelecionadaId,
    laudoSelecionadoId, isLaudoModalOpen, setIsLaudoModalOpen,
    ordering,
    toggleSort,
    handleBusca,
    abrirFicha,
    abrirLaudo,
    carregarFichas,
  };
}
