'use client';

import { useCallback, useState, useEffect, FormEvent } from 'react';
import { ModeloPrescricaoListItem } from '@/types/internacao/modeloPrescricao';
import { modeloPrescricaoService } from '@/services/modeloPrescricaoService';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useModelosPrescricao() {
    const [modelos, setModelos] = useState<ModeloPrescricaoListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    // Estados do Modal e Formulário
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [modeloEditando, setModeloEditando] = useState<ModeloPrescricaoListItem | null>(null);
    const [modeloParaExcluir, setModeloParaExcluir] = useState<ModeloPrescricaoListItem | null>(null);
    const [isExcluindo, setIsExcluindo] = useState(false);

    // Paginação
    const [paginaAtual, setPaginaAtual] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const limit = 10;

    // Busca
    const [buscaInput, setBuscaInput] = useState('');

    const resetarPagina = useCallback(() => setPaginaAtual(1), []);
    const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

    useEffect(() => {
        carregarModelos(buscaInput, paginaAtual, ordering);
    }, [paginaAtual, ordering]);

    async function carregarModelos(termo: string, pagina: number, ordenacao: string | undefined = ordering) {
        try {
            setLoading(true);
            const skip = (pagina - 1) * limit;
            const res = await modeloPrescricaoService.listar(skip, limit, termo || undefined, true, ordenacao);

            setModelos(res.dados);
            setTotalPaginas(res.total_paginas);
            setTotalRegistros(res.total);
        } catch (error) {
            const axiosError = error as AxiosError<ErrorResponse>;
            setErro('Erro ao carregar modelos de prescrição: ' + (axiosError.response?.data?.detail || axiosError.message));
            console.error(axiosError.response?.data?.detail || axiosError.message);
        } finally {
            setLoading(false);
        }
    }

    const handleBusca = (e: FormEvent) => {
        e.preventDefault();
        setPaginaAtual(1);
        carregarModelos(buscaInput, 1, ordering);
    };

    const confirmarExclusao = async () => {
        if (!modeloParaExcluir) return;
        setIsExcluindo(true);
        try {
            await modeloPrescricaoService.excluirGlobal(modeloParaExcluir.id);
            toast.success('Modelo excluído com sucesso!');
            setModeloParaExcluir(null);
            carregarModelos(buscaInput, paginaAtual, ordering);
        } catch (error) {
            const axiosError = error as AxiosError<ErrorResponse>;
            toast.error('Erro ao excluir o modelo: ' + (axiosError.response?.data?.detail || axiosError.message));
        } finally {
            setIsExcluindo(false);
        }
    };

    return {
        modelos,
        loading,
        erro,
        isFormOpen,
        setIsFormOpen,
        modeloEditando,
        setModeloEditando,
        modeloParaExcluir,
        setModeloParaExcluir,
        isExcluindo,
        paginaAtual,
        setPaginaAtual,
        totalPaginas,
        totalRegistros,
        buscaInput,
        setBuscaInput,
        ordering,
        toggleSort,
        handleBusca,
        confirmarExclusao,
        carregarModelos
    };
}
