import { useEffect, useState, FormEvent } from 'react';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { PedidoEstoque, StatusPedido, Setor } from '@/types/estoque/estoque';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import { setorService } from '@/services/setorService';
import toast from 'react-hot-toast';

export function usePedidosEstoque(dispensacao: boolean, entreEstoques?: boolean) {
  const [pedidos, setPedidos] = useState<PedidoEstoque[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  // Estados dos Modais
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isBaixaModalOpen, setIsBaixaModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState<PedidoEstoque | null>(null);
  const [pedidoParaCancelar, setPedidoParaCancelar] = useState<PedidoEstoque | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [loadingPedido, setLoadingPedido] = useState(false);

  // Filtros
  const [setores, setSetores] = useState<Setor[]>([]);
  const [filtroStatus, setFiltroStatus] = useState<StatusPedido | ''>('');
  const [filtroSetorId, setFiltroSetorId] = useState('');
  const [filtroNumFicha, setFiltroNumFicha] = useState('');
  const [filtroDataInicio, setFiltroDataInicio] = useState('');
  const [filtroDataFim, setFiltroDataFim] = useState('');

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  useEffect(() => {
    carregarListasApoio();
  }, []);

  useEffect(() => {
    carregarPedidos();
  }, [paginaAtual]);

  async function carregarListasApoio() {
    try {
      const resSetores = await setorService.lists(0, 500);
      setSetores(resSetores.dados || []);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      console.error('Erro ao carregar setores', axiosError.response?.data?.detail || axiosError.message);
    }
  }

  async function carregarPedidos() {
    try {
      setLoading(true);
      const skip = (paginaAtual - 1) * limit;
      const resposta = await pedidoEstoqueService.list(
        skip,
        limit,
        filtroStatus || undefined,
        filtroSetorId ? Number(filtroSetorId) : undefined,
        undefined, // internacao_id
        undefined, // atendimento_id
        filtroDataInicio || undefined,
        filtroDataFim || undefined,
        filtroNumFicha ? Number(filtroNumFicha) : undefined,
        dispensacao,
        entreEstoques
      );
      setPedidos(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro('Erro ao buscar pedidos de estoque: ' + (axiosError.response?.data?.detail || axiosError.message));
    } finally {
      setLoading(false);
    }
  }

  async function carregarPedidoPorId(id: number): Promise<PedidoEstoque | null> {
    try {
      setLoadingPedido(true);
      const pedido = await pedidoEstoqueService.getById(id, dispensacao);
      return pedido;
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar pedido: ' + (axiosError.response?.data?.detail || axiosError.message));
      return null;
    } finally {
      setLoadingPedido(false);
    }
  }

  const handleFiltrar = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarPedidos();
  };

  const limparFiltros = () => {
    setFiltroStatus('');
    setFiltroSetorId('');
    setFiltroNumFicha('');
    setFiltroDataInicio('');
    setFiltroDataFim('');
    setPaginaAtual(1);
  };

  const handleCancelarPedido = (pedido: PedidoEstoque) => {
    setPedidoParaCancelar(pedido);
    setIsCancelModalOpen(true);
  };

  const confirmarCancelamento = async () => {
    if (!pedidoParaCancelar) return;
    try {
      setIsCancelling(true);
      await pedidoEstoqueService.cancelar(pedidoParaCancelar.id, dispensacao);
      toast.success('Pedido cancelado com sucesso!');
      setIsCancelModalOpen(false);
      setPedidoParaCancelar(null);
      carregarPedidos();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao cancelar o pedido.');
    } finally {
      setIsCancelling(false);
    }
  };

  return {
    pedidos,
    loading,
    erro,
    isFormModalOpen, setIsFormModalOpen,
    isBaixaModalOpen, setIsBaixaModalOpen,
    isCancelModalOpen, setIsCancelModalOpen,
    pedidoSelecionado, setPedidoSelecionado,
    pedidoParaCancelar, setPedidoParaCancelar,
    isCancelling,
    loadingPedido,
    setores,
    filtroStatus, setFiltroStatus,
    filtroSetorId, setFiltroSetorId,
    filtroNumFicha, setFiltroNumFicha,
    filtroDataInicio, setFiltroDataInicio,
    filtroDataFim, setFiltroDataFim,
    paginaAtual, setPaginaAtual,
    totalPaginas, totalRegistros,
    handleFiltrar,
    limparFiltros,
    handleCancelarPedido,
    confirmarCancelamento,
    carregarPedidos,
    carregarPedidoPorId
  };
}
