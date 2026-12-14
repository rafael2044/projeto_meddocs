import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { exameService } from '@/services/exameService';
import { Exame } from '@/types/assistencial/clinico';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { tipoExameService } from '@/services/tipoExameService';
import { TipoExame } from '@/types/assistencial/fichaExame';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useExames() {
  const [exames, setExames] = useState<Exame[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [exameParaExcluir, setExameParaExcluir] = useState<Exame | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [exameEditando, setExameEditando] = useState<Exame | null>(null);
  const [exameParaAlternarStatus, setExameParaAlternarStatus] = useState<Exame | null>(null);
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
    carregarExames(buscaInput, paginaAtual, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarExames(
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
      
      const [tiposExameResponse, examesResponse] = await Promise.all([
        tipoExameService.listar(0, 100, true),
        exameService.listar(skip, limit, termo || undefined, ativoBool, undefined, ordenacao)
      ]);
      
      const tiposExame = tiposExameResponse.dados;
      const examesData = examesResponse.dados;

      const examesComTipo = examesData.map(exame => {
        const tipoExame = tiposExame.find(tipo => tipo.id === exame.tipo_exame_id);
        return {
          ...exame,
          tipo_exame: tipoExame
        };
      });

      setExames(examesComTipo);
      setTotalPaginas(examesResponse.total_paginas);
      setTotalRegistros(examesResponse.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar o catálogo de exames.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarExames(buscaInput, 1, filtroAtivo, ordering);
  };

  const confirmarExclusao = async () => {
    if (!exameParaExcluir) return;
    setIsExcluindo(true);
    try {
      await exameService.excluir(exameParaExcluir.id);
      toast.success('Exame excluído com sucesso!');
      setExameParaExcluir(null);
      carregarExames(buscaInput, paginaAtual, filtroAtivo, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir este exame (pode estar vinculado a um atendimento).';
      toast.error(mensagem);
      setExameParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatusExame = async () => {
    if (!exameParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !exameParaAlternarStatus.ativo;
      await exameService.atualizar(exameParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Exame ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setExameParaAlternarStatus(null);
      carregarExames(buscaInput, paginaAtual, filtroAtivo, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e: any) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível alterar o status do exame.';
      toast.error(mensagem);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    exames,
    loading,
    erro,
    exameParaExcluir, setExameParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    exameEditando, setExameEditando,
    exameParaAlternarStatus, setExameParaAlternarStatus,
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
    alternarStatusExame,
    carregarExames
  };
}
