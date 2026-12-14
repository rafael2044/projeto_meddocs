import { useCallback, useEffect, useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { auditoriaService } from '@/services/auditoriaService';
import { usuarioService } from '@/services/usuarioService';
import { AuditoriaLog, AcaoAuditoria, EntidadeAuditoria } from '@/types/core/auditoria';
import { Usuario } from '@/types/accounts/auth';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useAuditoria() {
  const [logs, setLogs] = useState<AuditoriaLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 15;

  const [filtroEntidade, setFiltroEntidade] = useState<EntidadeAuditoria | ''>('');
  const [filtroAcao, setFiltroAcao] = useState<AcaoAuditoria | ''>('');
  const [filtroDataInicio, setFiltroDataInicio] = useState('');
  const [filtroDataFim, setFiltroDataFim] = useState('');
  const [buscaUsuarioId, setBuscaUsuarioId] = useState('');

  const [logSelecionado, setLogSelecionado] = useState<AuditoriaLog | null>(null);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarLogs(paginaAtual, ordering);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginaAtual, ordering]);

  useEffect(() => {
    async function carregarUsuarios() {
      try {
        const resposta = await usuarioService.listar(0, 100);
        setUsuarios(resposta.dados);
      } catch {
        // silencioso
      }
    }
    carregarUsuarios();
  }, []);

  async function carregarLogs(pagina: number, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await auditoriaService.listar(skip, limit, {
        entidade: (filtroEntidade as EntidadeAuditoria) || undefined,
        acao: (filtroAcao as AcaoAuditoria) || undefined,
        usuario_id: buscaUsuarioId ? Number(buscaUsuarioId) : undefined,
        data_inicio: filtroDataInicio || undefined,
        data_fim: filtroDataFim || undefined,
        ordering: ordenacao || undefined,
      });
      setLogs(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Não foi possível carregar os registros de auditoria.');
      setLogs([]);
      setTotalPaginas(1);
      setTotalRegistros(0);
    } finally {
      setLoading(false);
    }
  }

  const handleFiltrar = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarLogs(1, ordering);
  };

  const limparFiltros = () => {
    setFiltroEntidade('');
    setFiltroAcao('');
    setFiltroDataInicio('');
    setFiltroDataFim('');
    setBuscaUsuarioId('');
    setPaginaAtual(1);
  };

  return {
    logs,
    loading,
    erro,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    filtroEntidade, setFiltroEntidade,
    filtroAcao, setFiltroAcao,
    filtroDataInicio, setFiltroDataInicio,
    filtroDataFim, setFiltroDataFim,
    buscaUsuarioId, setBuscaUsuarioId,
    usuarios,
    logSelecionado, setLogSelecionado,
    ordering,
    toggleSort,
    handleFiltrar,
    limparFiltros,
    carregarLogs,
  };
}
