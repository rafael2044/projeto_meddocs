import { useEffect, useMemo, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { unidadeMedidaService } from '@/services/unidadeMedidaService';
import { UnidadeMedida } from '@/types/estoque/unidadeMedida';
import { sortClientRows, useTableSort } from '@/components/SortableColumnHeader';

type FiltroStatus = 'ATIVAS' | 'INATIVAS' | 'TODAS';

export function useUnidadesMedida() {
  const [unidades, setUnidades] = useState<UnidadeMedida[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [unidadeParaExcluir, setUnidadeParaExcluir] = useState<UnidadeMedida | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [unidadeEditando, setUnidadeEditando] = useState<UnidadeMedida | null>(null);

  const [buscaInput, setBuscaInput] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('ATIVAS');
  const { ordering, toggleSort } = useTableSort();
  const unidadesOrdenadas = useMemo(() => sortClientRows(unidades, ordering), [unidades, ordering]);

  useEffect(() => {
    carregarUnidades(buscaInput, filtroStatus);
  }, [filtroStatus]);

  async function carregarUnidades(termo: string, status: FiltroStatus) {
    try {
      setLoading(true);
      const ativo = status === 'TODAS' ? undefined : status === 'ATIVAS';
      const resposta = await unidadeMedidaService.listar(termo || undefined, termo || undefined, ativo);
      setUnidades(resposta);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não foi possível carregar as unidades de medida.';
      setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    carregarUnidades(buscaInput, filtroStatus);
  };

  const confirmarExclusao = async () => {
    if (!unidadeParaExcluir) return;
    setIsExcluindo(true);
    try {
      await unidadeMedidaService.excluir(unidadeParaExcluir.id);
      toast.success('Unidade de medida excluída com sucesso!');
      setUnidadeParaExcluir(null);
      carregarUnidades(buscaInput, filtroStatus);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Não é possível excluir esta unidade (pode estar vinculada a produtos).';
      toast.error(mensagem);
      setUnidadeParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const alternarStatus = async (unidade: UnidadeMedida) => {
    try {
      await unidadeMedidaService.update(unidade.id, { ativo: !unidade.ativo });
      toast.success(unidade.ativo ? 'Unidade desativada!' : 'Unidade ativada!');
      carregarUnidades(buscaInput, filtroStatus);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string' ? detail : 'Erro ao alterar status da unidade.';
      toast.error(mensagem);
    }
  };

  return {
    unidades: unidadesOrdenadas,
    loading,
    erro,
    unidadeParaExcluir, setUnidadeParaExcluir,
    isExcluindo,
    isModalOpen, setIsModalOpen,
    unidadeEditando, setUnidadeEditando,
    buscaInput, setBuscaInput,
    filtroStatus, setFiltroStatus,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    alternarStatus,
    carregarUnidades
  };
}
