import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { CID } from '@/types/assistencial/clinico';
import { cidService } from '@/services/cidService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

export function useCids() {
  const [cids, setCids] = useState<CID[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cidEditando, setCidEditando] = useState<CID | null>(null);
  const [cidParaExcluir, setCidParaExcluir] = useState<CID | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  // Paginação e Busca
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [buscaInput, setBuscaInput] = useState('');
  const limit = 10;

  useEffect(() => {
    carregarCids(buscaInput, paginaAtual);
  }, [paginaAtual]);

  async function carregarCids(termo: string, pagina: number) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const resposta = await cidService.listar(skip, limit, termo || undefined);

      setCids(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
      setErro('');
    } catch (error) {
      setErro('Não foi possível carregar a tabela de CIDs.');
    } finally {
      setLoading(false);
    }
  }

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarCids(buscaInput, 1);
  };

  const confirmarExclusao = async () => {
    if (!cidParaExcluir) return;
    setIsExcluindo(true);
    try {
      await cidService.excluir(cidParaExcluir.id);
      toast.success('CID excluído com sucesso!');
      setCidParaExcluir(null);
      carregarCids(buscaInput, paginaAtual);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este CID (pode estar vinculado a um prontuário).');
      setCidParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  return {
    cids,
    loading,
    erro,
    isModalOpen, setIsModalOpen,
    cidEditando, setCidEditando,
    cidParaExcluir, setCidParaExcluir,
    isExcluindo,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarCids
  };
}
