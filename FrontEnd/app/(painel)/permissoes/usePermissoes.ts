import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { permissaoService } from '@/services/permissaoService';
import { Permissao } from '@/types/accounts/auth';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

export function usePermissoes() {
  const [permissoes, setPermissoes] = useState<Permissao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [permissaoEditando, setPermissaoEditando] = useState<Permissao | null>(null);

  const [permissaoParaExcluir, setPermissaoParaExcluir] = useState<Permissao | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const limit = 10;

  useEffect(() => {
    carregarPermissoes(buscaInput, paginaAtual);
  }, [paginaAtual]);

  async function carregarPermissoes(termo: string, pagina: number) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await permissaoService.listar(skip, limit, termo || undefined);

      setPermissoes(resposta.dados || resposta);
      setTotalPaginas(resposta.total_paginas || 1);
      setTotalRegistros(resposta.total || 0);
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro('Não foi possível carregar a lista de permissões: ' + (axiosError.response?.data?.detail || axiosError.message));
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarPermissoes(buscaInput, 1);
  };

  const confirmarExclusao = async () => {
    if (!permissaoParaExcluir) return;
    setIsExcluindo(true);
    try {
      await permissaoService.excluir(permissaoParaExcluir.id);
      toast.success('Permissão excluída com sucesso!');
      setPermissaoParaExcluir(null);
      carregarPermissoes(buscaInput, paginaAtual);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Erro ao excluir a permissão. Pode estar em uso.');
      setPermissaoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  return {
    permissoes,
    loading,
    erro,
    isModalOpen, setIsModalOpen,
    permissaoEditando, setPermissaoEditando,
    permissaoParaExcluir, setPermissaoParaExcluir,
    isExcluindo,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarPermissoes
  };
}
