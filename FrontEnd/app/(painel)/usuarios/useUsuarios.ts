import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { usuarioService } from '@/services/usuarioService';
import { Usuario } from '@/types/accounts/auth';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<Usuario | null>(null);
  const [usuarioParaExcluir, setUsuarioParaExcluir] = useState<Usuario | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [usuarioVisualizando, setUsuarioVisualizando] = useState<Usuario | null>(null);
  const [usuarioPermissoes, setUsuarioPermissoes] = useState<Usuario | null>(null);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const limit = 10;

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  useEffect(() => {
    carregarUsuarios(buscaInput, paginaAtual, ordering);
  }, [paginaAtual, ordering]);

  async function carregarUsuarios(
    termo: string,
    pagina: number,
    ordenacao: string | undefined = ordering,
  ) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await usuarioService.listar(skip, limit, termo || undefined, ordenacao);
      setUsuarios(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      setErro('Não foi possível carregar a lista de usuários.');
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarUsuarios(buscaInput, 1, ordering);
  };

  const confirmarExclusao = async () => {
    if (!usuarioParaExcluir) return;
    setIsExcluindo(true);
    try {
      await usuarioService.excluir(usuarioParaExcluir.id);
      toast.success('Usuário excluído com sucesso!');
      setUsuarioParaExcluir(null);
      carregarUsuarios(buscaInput, paginaAtual, ordering);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este usuário.');
      setUsuarioParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  return {
    usuarios,
    loading,
    erro,
    isModalOpen, setIsModalOpen,
    usuarioEditando, setUsuarioEditando,
    usuarioParaExcluir, setUsuarioParaExcluir,
    isExcluindo,
    usuarioVisualizando, setUsuarioVisualizando,
    usuarioPermissoes, setUsuarioPermissoes,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    carregarUsuarios
  };
}
