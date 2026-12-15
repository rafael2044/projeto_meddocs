import { useCallback, useEffect, useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Atendimento, StatusAtendimento } from '@/types/assistencial/atendimento';
import { atendimentoService } from '@/services/atendimentoService';
import { removerMascara } from '@/utils/masks';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useAtendimentos() {
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Busca e Paginação
  const [buscaCpf, setBuscaCpf] = useState('');
  const [buscaNumFicha, setBuscaNumFicha] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  // Modal de Visualização
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [atendimentoSelecionado, setAtendimentoSelecionado] = useState<Atendimento | null>(null);

  const [isLaudoModalOpen, setIsLaudoModalOpen] = useState(false);
  const [atendimentoParaLaudo, setAtendimentoParaLaudo] = useState<Atendimento | null>(null);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarAtendimentos(buscaCpf, buscaNumFicha, paginaAtual, ordering);
  }, [paginaAtual, ordering]);

  async function carregarAtendimentos(cpf: string, numFicha: string, pagina: number, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await atendimentoService.listar(
        skip,
        limit,
        undefined,
        undefined,
        removerMascara(cpf) || undefined,
        undefined,
        `${StatusAtendimento.ATENDIMENTO_FINALIZADO},${StatusAtendimento.FATURAMENTO_PENDENTE},${StatusAtendimento.FATURAMENTO_FINALIZADO},${StatusAtendimento.CANCELADA}`,
        numFicha ? Number(numFicha) : undefined,
        ordenacao
      );

      setAtendimentos(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Não foi possível carregar o arquivo clínico.');

      // Como deu erro (ex: CPF não encontrado), limpamos a tabela para não mostrar dados antigos
      setAtendimentos([]);
      setTotalPaginas(1);
      setTotalRegistros(0);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarAtendimentos(buscaCpf, buscaNumFicha, 1, ordering);
  };

  const abrirFichaAtendimento = async (atendimento_id: number) => {
    const atendimento = await atendimentoService.get_by_id(atendimento_id);
    setAtendimentoSelecionado(atendimento);
    setIsModalOpen(true);
  };

  const abrirLaudo = async (atendimento_id: number) => {
    try {
      const atendimento = await atendimentoService.get_by_id(atendimento_id);
      setAtendimentoParaLaudo(atendimento);
      setIsLaudoModalOpen(true);
    } catch (error) {
      console.error("Erro ao carregar dados para o Laudo AIH", error);
    }
  };

  return {
    atendimentos,
    loading,
    erro,
    buscaCpf, setBuscaCpf,
    buscaNumFicha, setBuscaNumFicha,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    isModalOpen, setIsModalOpen,
    atendimentoSelecionado, setAtendimentoSelecionado,
    isLaudoModalOpen, setIsLaudoModalOpen,
    atendimentoParaLaudo, setAtendimentoParaLaudo,
    ordering,
    toggleSort,
    handleBusca,
    abrirFichaAtendimento,
    abrirLaudo,
    carregarAtendimentos
  };
}
