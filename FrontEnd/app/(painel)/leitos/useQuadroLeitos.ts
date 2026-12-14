import { useCallback, useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { setorService } from '@/services/setorService';
import { leitoService } from '@/services/leitoService';
import type { Setor } from '@/types/estoque/estoque';
import type { CatalogosLeito, Leito } from '@/types/internacao/leito';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function useQuadroLeitos() {
    const [leitos, setLeitos] = useState<Leito[]>([]);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    const [enfermarias, setEnfermarias] = useState<Setor[]>([]);
    const [catalogos, setCatalogos] = useState<CatalogosLeito>();

    const [filtroNumero, setFiltroNumero] = useState('');
    const [filtroEnfermariaId, setFiltroEnfermariaId] = useState('');
    const [filtroTipo, setFiltroTipo] = useState('');
    const [filtroStatus, setFiltroStatus] = useState('');

    const [isLeitoModalOpen, setIsLeitoModalOpen] = useState(false);
    const [isEnfermariaModalOpen, setIsEnfermariaModalOpen] = useState(false);

    const [leitoEditando, setLeitoEditando] = useState<Leito | null>(null);
    const [leitoParaExcluir, setLeitoParaExcluir] = useState<Leito | null>(null);
    const [isExcluindo, setIsExcluindo] = useState(false);

    const [paginaAtual, setPaginaAtual] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const limit = 10;

    const resetarPagina = useCallback(() => setPaginaAtual(1), []);
    const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

    useEffect(() => {
        carregarEnfermariasParaFiltro();
        const controller = new AbortController();
        void leitoService.catalogos(controller.signal)
            .then((dados) => {
                if (!controller.signal.aborted) setCatalogos(dados);
            })
            .catch(() => {
                if (!controller.signal.aborted) toast.error('Não foi possível carregar os filtros de tipo e status.');
            });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        carregarLeitos(paginaAtual, filtroNumero, filtroEnfermariaId, filtroTipo, filtroStatus, ordering);
    }, [paginaAtual, ordering]);

    async function carregarEnfermariasParaFiltro() {
        try {
            const res = await setorService.lists(0, 100, undefined, true, { possui_leitos: true });
            setEnfermarias(res.dados);
        } catch (error) {
            console.error('Erro ao carregar setores para o filtro:', error);
        }
    }

    async function carregarLeitos(
        pagina: number = paginaAtual,
        numero: string = filtroNumero,
        enfermariaId: string = filtroEnfermariaId,
        tipo: string = filtroTipo,
        status: string = filtroStatus,
        ordenacao: string | undefined = ordering
    ) {
        try {
            setLoading(true);
            const skip = (pagina - 1) * limit;

            const resposta = await leitoService.listar(
                skip,
                limit,
                enfermariaId ? Number(enfermariaId) : undefined,
                numero || undefined,
                tipo ? Number(tipo) : undefined,
                status ? Number(status) : undefined,
                { ordering: ordenacao }
            );

            setLeitos(resposta.dados);
            setTotalPaginas(resposta.total_paginas);
            setTotalRegistros(resposta.total);
            setErro('');
        } catch (error) {
            const axiosError = error as AxiosError<ErrorResponse>;
            setErro('Erro ao buscar leitos: ' + (axiosError.response?.data?.detail || axiosError.message));
        } finally {
            setLoading(false);
        }
    }

    const handleBusca = (e: FormEvent) => {
        e.preventDefault();
        setPaginaAtual(1);
        carregarLeitos(1);
    };

    const limparFiltros = async () => {
        setFiltroNumero('');
        setFiltroEnfermariaId('');
        setFiltroTipo('');
        setFiltroStatus('');
        setPaginaAtual(1);

        await carregarLeitos(1, '', '', '', '');
    };

    const confirmarExclusao = async () => {
        if (!leitoParaExcluir) return;
        setIsExcluindo(true);
        try {
            await leitoService.excluir(leitoParaExcluir.id);
            toast.success('Leito excluído com sucesso!');
            setLeitoParaExcluir(null);
            carregarLeitos(paginaAtual, filtroNumero, filtroEnfermariaId, filtroTipo, filtroStatus);
        } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
            toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este leito (pode estar vinculado a uma internação).');
            setLeitoParaExcluir(null);
        } finally {
            setIsExcluindo(false);
        }
    };

    return {
        leitos,
        loading,
        erro,
        enfermarias,
        catalogos,
        filtroNumero, setFiltroNumero,
        filtroEnfermariaId, setFiltroEnfermariaId,
        filtroTipo, setFiltroTipo,
        filtroStatus, setFiltroStatus,
        isLeitoModalOpen, setIsLeitoModalOpen,
        isEnfermariaModalOpen, setIsEnfermariaModalOpen,
        leitoEditando, setLeitoEditando,
        leitoParaExcluir, setLeitoParaExcluir,
        isExcluindo,
        paginaAtual, setPaginaAtual,
        totalPaginas,
        totalRegistros,
        ordering,
        toggleSort,
        handleBusca,
        limparFiltros,
        confirmarExclusao,
        carregarEnfermariasParaFiltro,
        carregarLeitos
    };
}
