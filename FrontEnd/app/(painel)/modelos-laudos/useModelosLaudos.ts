import { useCallback, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { ModeloLaudo, TipoExame } from '@/types/assistencial/fichaExame';
import { modeloLaudoService } from '@/services/modeloLaudoService';
import { tipoExameService } from '@/services/tipoExameService';
import { useTableSort } from '@/components/SortableColumnHeader';

export type ModeloLaudoComTipo = ModeloLaudo & { tipo_exame?: TipoExame };

export function useModelosLaudos() {
  const [modelos, setModelos] = useState<ModeloLaudoComTipo[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 20;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modeloEditando, setModeloEditando] = useState<ModeloLaudo | null>(null);
  const [modeloParaExcluir, setModeloParaExcluir] = useState<ModeloLaudo | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarModelos(paginaAtual, ordering);
  }, [paginaAtual, ordering]);

  async function carregarModelos(pagina: number, ordenacao: string | undefined = ordering) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const [resposta, tiposRes] = await Promise.all([
        modeloLaudoService.listar(skip, limit, undefined, undefined, ordenacao),
        tipoExameService.listar(0, 100, true),
      ]);

      const tiposMap = new Map(tiposRes.dados.map(t => [t.id, t]));
      const modelosComTipo = resposta.dados.map(m => ({
        ...m,
        tipo_exame: m.tipo_exame_id ? tiposMap.get(m.tipo_exame_id) : undefined,
      }));

      setModelos(modelosComTipo);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Nao foi possivel carregar os templates.');
      setModelos([]);
      setTotalPaginas(1);
      setTotalRegistros(0);
    } finally {
      setLoading(false);
    }
  }

  const confirmarExclusao = async () => {
    if (!modeloParaExcluir) return;
    setIsExcluindo(true);
    try {
      await modeloLaudoService.excluir(modeloParaExcluir.id);
      setModeloParaExcluir(null);
      carregarModelos(paginaAtual, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao excluir template.');
    } finally {
      setIsExcluindo(false);
    }
  };

  return {
    modelos,
    loading,
    erro,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    isModalOpen, setIsModalOpen,
    modeloEditando, setModeloEditando,
    modeloParaExcluir, setModeloParaExcluir,
    isExcluindo,
    ordering,
    toggleSort,
    carregarModelos,
    confirmarExclusao
  };
}
