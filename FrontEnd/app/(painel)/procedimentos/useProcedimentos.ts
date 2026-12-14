import { useCallback, useState, useEffect, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { procedimentoService } from '@/services/procedimentoService';
import { Procedimento } from '@/types/assistencial/procedimento';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useProcedimentos() {
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [erroModal, setErroModal] = useState('');

  const [procedimentoParaExcluir, setProcedimentoParaExcluir] = useState<Procedimento | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');
  const limit = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [procedimentoParaAlternarStatus, setProcedimentoParaAlternarStatus] = useState<Procedimento | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);
  const [procedimentoEdit, setProcedimentoEdit] = useState<Partial<Procedimento>>({
    id: 0,
    codigo: '',
    nome: '',
    descricao: ''
  });

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarProcedimentos(buscaInput, paginaAtual, filtroAtivo, ordering);
  }, [paginaAtual, filtroAtivo, ordering]);

  async function carregarProcedimentos(
    termo: string,
    pagina: number,
    ativo?: string,
    ordenacao: string | undefined = ordering,
  ) {
    setLoading(true);
    setErro('');
    try {
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resProc = await procedimentoService.listar(
        skip,
        limit,
        termo || undefined,
        undefined,
        ativoBool,
        ordenacao,
      );
      setProcedimentos(resProc.dados || resProc);
      setTotalPaginas(resProc.total_paginas);
      setTotalRegistros(resProc.total);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Não foi possível carregar os dados do catálogo.');
      console.error(axiosError.response?.data?.detail || axiosError.message);
      toast.error('Erro ao carregar os dados do catálogo.');
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarProcedimentos(buscaInput, 1, filtroAtivo, ordering);
  };

  const confirmarExclusao = async () => {
    if (!procedimentoParaExcluir) return;
    setIsExcluindo(true);
    try {
      await procedimentoService.excluir(procedimentoParaExcluir.id);
      toast.success('Procedimento excluído com sucesso!');
      setProcedimentoParaExcluir(null);
      carregarProcedimentos(buscaInput, paginaAtual, filtroAtivo, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este procedimento (pode estar vinculado a um prontuário).');
      setProcedimentoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const abrirModalNovo = () => {
    setProcedimentoEdit({ codigo: '', nome: '', descricao: '' });
    setErroModal('');
    setIsModalOpen(true);
  };

  const abrirModalEditar = (proc: Procedimento) => {
    setProcedimentoEdit(proc);
    setErroModal('');
    setIsModalOpen(true);
  };

  const salvarProcedimento = async (e: FormEvent) => {
    e.preventDefault();

    if (procedimentoEdit.nome && (procedimentoEdit.nome.length < 3 || procedimentoEdit.nome.length > 100)) {
      setErroModal('O nome do procedimento deve ter entre 3 e 100 caracteres.');
      return;
    }

    if (procedimentoEdit.descricao && (procedimentoEdit.descricao.length < 3 || procedimentoEdit.descricao.length > 100)) {
      setErroModal('A descrição do procedimento deve ter entre 3 e 100 caracteres.');
      return;
    }

    if (procedimentoEdit.codigo && (procedimentoEdit.codigo.length < 3 || procedimentoEdit.codigo.length > 10)) {
      setErroModal('O código do procedimento deve ter entre 3 e 10 caracteres.');
      return;
    }

    setSalvando(true);
    try {
      if (procedimentoEdit.id) {
        await procedimentoService.atualizar(procedimentoEdit.id, procedimentoEdit);
        toast.success('Procedimento atualizado com sucesso!');
        setIsModalOpen(false);
      } else {
        await procedimentoService.criar(procedimentoEdit);
        toast.success('Procedimento cadastrado com sucesso!');
        setProcedimentoEdit({ codigo: '', nome: '', descricao: '' });
      }
      carregarProcedimentos(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao salvar procedimento.');
    } finally {
      setSalvando(false);
    }
  };

  const alternarStatusProcedimento = async () => {
    if (!procedimentoParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !procedimentoParaAlternarStatus.ativo;
      await procedimentoService.atualizar(procedimentoParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Procedimento ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setProcedimentoParaAlternarStatus(null);
      carregarProcedimentos(buscaInput, paginaAtual, filtroAtivo);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não foi possível alterar o status do procedimento.');
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return {
    procedimentos,
    loading,
    erro,
    erroModal,
    procedimentoParaExcluir, setProcedimentoParaExcluir,
    isExcluindo,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    filtroAtivo, setFiltroAtivo,
    isModalOpen, setIsModalOpen,
    salvando,
    procedimentoParaAlternarStatus, setProcedimentoParaAlternarStatus,
    isAlterandoStatus,
    procedimentoEdit, setProcedimentoEdit,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    alternarStatusProcedimento,
    abrirModalNovo,
    abrirModalEditar,
    salvarProcedimento,
    carregarProcedimentos
  };
}
