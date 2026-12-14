import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { pacienteService } from '@/services/pacienteService';
import { Paciente } from '@/types/assistencial/paciente';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function usePacientes() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [buscaInput, setBuscaInput] = useState('');

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  // Estados dos Modais e Ações
  const [pacienteEditando, setPacienteEditando] = useState<Paciente | null>(null);
  const [pacienteParaExcluir, setPacienteParaExcluir] = useState<Paciente | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isVendaPacoteModal, setIsVendaPacoteModal] = useState(false);
  const [isPacotePacienteModalOpen, setIsPacotePacienteModalOpen] = useState(false);

  // ESTADOS DO NOVO MODAL DE VISUALIZAÇÃO
  const [pacienteVisualizando, setPacienteVisualizando] = useState<any | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarPacientes(buscaInput, paginaAtual, ordering);
  }, [paginaAtual, ordering]);

  async function carregarPacientes(termo: string, pagina: number, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await pacienteService.listar(skip, limit, termo || undefined, undefined, undefined, undefined, ordenacao);
      setPacientes(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro('Não foi possível carregar a lista de pacientes: ' + (axiosError.response?.data?.detail || axiosError.message));
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarPacientes(buscaInput, 1, ordering);
  };

  const confirmarExclusao = async () => {
    if (!pacienteParaExcluir) return;
    setIsExcluindo(true);
    try {
      await pacienteService.excluir(pacienteParaExcluir.id);
      toast.success('Paciente excluído com sucesso!');
      setPacienteParaExcluir(null);
      carregarPacientes(buscaInput, paginaAtual, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este paciente (pode estar vinculado a um prontuário).');
      setPacienteParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const handleVisualizarPaciente = async (id: number) => {
    try {
      const pacienteCompleto = await pacienteService.obterPorId(id);
      setPacienteVisualizando(pacienteCompleto);
      setIsViewModalOpen(true);
    } catch (error) {
      toast.error('Não foi possível carregar os dados completos do paciente.');
    }
  };

  const handleEditarPaciente = async (id: number) => {
    try {
      setLoading(true);
      const pacienteCompleto = await pacienteService.obterPorId(id);
      setPacienteEditando(pacienteCompleto);
      setIsModalOpen(true);
    } catch (error) {
      toast.error('Não foi possível carregar os dados do paciente para edição.');
    } finally {
      setLoading(false);
    }
  };

  return {
    pacientes,
    loading,
    erro,
    buscaInput, setBuscaInput,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    pacienteEditando, setPacienteEditando,
    pacienteParaExcluir, setPacienteParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    isVendaPacoteModal, setIsVendaPacoteModal,
    isPacotePacienteModalOpen, setIsPacotePacienteModalOpen,
    pacienteVisualizando,
    isViewModalOpen, setIsViewModalOpen,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    handleVisualizarPaciente,
    handleEditarPaciente,
    carregarPacientes
  };
}
