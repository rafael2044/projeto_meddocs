import { useCallback, useEffect, useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Agendamento } from '@/types/assistencial/agendamento';
import { Especialidade } from '@/types/accounts/profissional';
import { especialidadeService } from '@/services/especialidadeService';
import { agendamentoService } from '@/services/agendamentoService';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useAgendamentos() {
  const [isCheckinOpen, setIsCheckinOpen] = useState(false);
  const [agendamentoParaCheckin, setAgendamentoParaCheckin] = useState<Agendamento | null>(null);

  // Estados principais
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Estados dos Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isVendaPacoteModalOpen, setIsVendaPacoteModalOpen] = useState(false);
  const [agendamentoEditando, setAgendamentoEditando] = useState<Agendamento | null>(null);
  const [agendamentoParaCancelar, setAgendamentoParaCancelar] = useState<Agendamento | null>(null);

  // Estados dos Filtros
  const hoje = new Date().toISOString().split('T')[0];
  const [filtroData, setFiltroData] = useState(hoje);
  const [filtroStatus, setFiltroStatus] = useState<string>('');
  const [filtroEspecialidade, setFiltroEspecialidade] = useState<number>(0);
  const [filtroCpf, setFiltroCpf] = useState('');

  // Lista de Especialidades para o Dropdown do filtro
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);

  // Estados de Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  // Carregamento de Especialidades
  useEffect(() => {
    especialidadeService.listar().then((res) => setEspecialidades(res.dados)).catch(console.error);
  }, []);

  // Carrega os agendamentos sempre que a página atual ou ordenação mudar
  useEffect(() => {
    aplicarFiltros(paginaAtual, ordering);
  }, [paginaAtual, ordering]);

  // Função principal de busca na API
  async function aplicarFiltros(pagina: number, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;

      const resposta = await agendamentoService.listar(
        skip, limit,
        filtroData, filtroStatus, filtroEspecialidade, filtroCpf, undefined, ordenacao
      );

      setAgendamentos(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      setErro('Não foi possível carregar a agenda de consultas.');
    } finally {
      setLoading(false);
    }
  }

  // Ação ao clicar no botão Filtrar (ou dar Enter no form)
  const handleSubmitBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    aplicarFiltros(1, ordering);
  };

  // Ação ao clicar no botão de Limpar Filtros
  const limparFiltros = () => {
    setFiltroData(hoje);
    setFiltroStatus('');
    setFiltroEspecialidade(0);
    setFiltroCpf('');
    setPaginaAtual(1);

    agendamentoService.listar(0, limit, hoje, '', 0, '', undefined, ordering).then(res => {
      setAgendamentos(res.dados);
      setTotalPaginas(res.total_paginas);
      setTotalRegistros(res.total);
    });
  };

  // Ação do Modal de Cancelamento
  const confirmarCancelamento = async () => {
    if (!agendamentoParaCancelar) return;
    try {
      await agendamentoService.cancelar(agendamentoParaCancelar.id);
      setAgendamentoParaCancelar(null);
      aplicarFiltros(paginaAtual); // Recarrega a tabela para atualizar o status
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao cancelar a consulta.');
    }
  };

  const handleEditarAgendamento = async (agendamento_id: number) => {
    const agendamento = await agendamentoService.obterPorId(agendamento_id);
    setAgendamentoEditando(agendamento);
    setIsModalOpen(true);
  }

  return {
    isCheckinOpen, setIsCheckinOpen,
    agendamentoParaCheckin, setAgendamentoParaCheckin,
    agendamentos, setAgendamentos,
    loading, setLoading,
    erro, setErro,
    isModalOpen, setIsModalOpen,
    isVendaPacoteModalOpen, setIsVendaPacoteModalOpen,
    agendamentoEditando, setAgendamentoEditando,
    agendamentoParaCancelar, setAgendamentoParaCancelar,
    filtroData, setFiltroData,
    filtroStatus, setFiltroStatus,
    filtroEspecialidade, setFiltroEspecialidade,
    filtroCpf, setFiltroCpf,
    especialidades,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    aplicarFiltros,
    handleSubmitBusca,
    handleEditarAgendamento,
    limparFiltros,
    confirmarCancelamento
  };
}
