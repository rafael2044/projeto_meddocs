import { useCallback, useEffect, useRef, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { pacienteService } from '@/services/pacienteService';
import { Paciente } from '@/types/assistencial/paciente';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';
import { removerMascara } from '@/utils/masks';

export type TipoBuscaPaciente = 'nome' | 'cpf' | 'prontuario';

export function usePacientes() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [buscaInput, setBuscaInput] = useState('');
  const [tipoBusca, setTipoBusca] = useState<TipoBuscaPaciente>('nome');
  const [filtroAplicado, setFiltroAplicado] = useState({ tipo: 'nome' as TipoBuscaPaciente, termo: '' });
  const sequenciaBusca = useRef(0);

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

  const carregarPacientes = useCallback(async () => {
    const sequencia = ++sequenciaBusca.current;
    try {
      setLoading(true);
      const skip = (paginaAtual - 1) * limit;
      const termo = filtroAplicado.termo || undefined;
      const resposta = await pacienteService.listar(
        skip, limit,
        filtroAplicado.tipo === 'nome' ? termo : undefined,
        filtroAplicado.tipo === 'cpf' ? termo : undefined,
        undefined, undefined, ordering,
        filtroAplicado.tipo === 'prontuario' ? termo : undefined,
      );
      if (sequencia !== sequenciaBusca.current) return;
      setPacientes(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      if (sequencia !== sequenciaBusca.current) return;
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro('Não foi possível carregar a lista de pacientes: ' + (axiosError.response?.data?.detail || axiosError.message));
      setPacientes([]);
      setTotalRegistros(0);
      setTotalPaginas(1);
    } finally {
      if (sequencia === sequenciaBusca.current) setLoading(false);
    }
  }, [filtroAplicado, paginaAtual, ordering]);

  useEffect(() => {
    void carregarPacientes();
  }, [carregarPacientes]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setFiltroAplicado({ tipo: tipoBusca, termo: tipoBusca === 'nome' ? buscaInput.trim() : removerMascara(buscaInput) });
  };

  const limparFiltroBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    setFiltroAplicado({ tipo: tipoBusca, termo: '' });
  };

  const alterarTipoBusca = (tipo: TipoBuscaPaciente) => {
    setTipoBusca(tipo);
    setBuscaInput('');
    setPaginaAtual(1);
    setFiltroAplicado({ tipo, termo: '' });
  };

  const confirmarExclusao = async () => {
    if (!pacienteParaExcluir) return;
    setIsExcluindo(true);
    try {
      await pacienteService.excluir(pacienteParaExcluir.id);
      toast.success('Paciente excluído com sucesso!');
      setPacienteParaExcluir(null);
      carregarPacientes();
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
    tipoBusca, alterarTipoBusca, limparFiltroBusca,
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
