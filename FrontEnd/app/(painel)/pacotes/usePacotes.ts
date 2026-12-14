import { useCallback, useState, useEffect, FormEvent } from 'react';
import { toast } from 'react-hot-toast';
import { pacoteService } from '@/services/pacoteService';
import { especialidadeService } from '@/services/especialidadeService';
import { Pacote } from '@/types/assistencial/pacote';
import { Especialidade } from '@/types/accounts/profissional';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { useTableSort } from '@/components/SortableColumnHeader';

export function usePacotes() {
    const [pacotes, setPacotes] = useState<Pacote[]>([]);
    const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    const [filtroEspecialidade, setFiltroEspecialidade] = useState<number | undefined>();
    const [filtroAtivo, setFiltroAtivo] = useState<boolean | undefined>();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pacoteEditando, setPacoteEditando] = useState<Pacote | null>(null);
    const [pacoteParaExcluir, setPacoteParaExcluir] = useState<Pacote | null>(null);
    const [isExcluindo, setIsExcluindo] = useState(false);

    const [paginaAtual, setPaginaAtual] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const [buscaInput, setBuscaInput] = useState('');
    const limit = 8;

    const resetarPagina = useCallback(() => setPaginaAtual(1), []);
    const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

    useEffect(() => {
        especialidadeService.listar(0, 100)
            .then((res) => setEspecialidades(res.dados))
            .catch(() => toast.error("Erro ao carregar lista de especialidades"));
    }, []);

    useEffect(() => {
        carregarPacotes(buscaInput, paginaAtual, filtroEspecialidade, filtroAtivo, ordering);
    }, [paginaAtual, filtroEspecialidade, filtroAtivo, ordering]);

    async function carregarPacotes(nome: string, pagina: number, especialidadeId?: number, ativo?: boolean, ordenacao: string | undefined = ordering) {
        try {
            setLoading(true);
            const skip = (pagina - 1) * limit;
            const resposta = await pacoteService.listar(skip, limit, nome || undefined, especialidadeId, ativo, ordenacao);

            setPacotes(resposta.dados);
            setTotalPaginas(resposta.total_paginas);
            setTotalRegistros(resposta.total);
            setErro('');
        } catch (error) {
            const axiosError = error as AxiosError<ErrorResponse>;
            setErro(axiosError.response?.data?.detail || 'Não foi possível carregar a tabela de Pacotes.');
            console.error(axiosError.response?.data?.detail || axiosError.message);
        } finally {
            setLoading(false);
        }
    }

    const handleBusca = (e: FormEvent) => {
        e.preventDefault();
        setPaginaAtual(1);
        carregarPacotes(buscaInput, 1, filtroEspecialidade, filtroAtivo, ordering);
    };

    const handleFiltroEspecialidade = (id: string) => {
        setFiltroEspecialidade(id ? Number(id) : undefined);
        setPaginaAtual(1);
    };

    const handleFiltroAtivo = (status: string) => {
        setFiltroAtivo(status === "" ? undefined : status === "true");
        setPaginaAtual(1);
    };

    const confirmarExclusao = async () => {
        if (!pacoteParaExcluir) return;
        setIsExcluindo(true);
        try {
            await pacoteService.excluir(pacoteParaExcluir.id);
            toast.success('Pacote excluído com sucesso!');
            setPacoteParaExcluir(null);
            carregarPacotes(buscaInput, paginaAtual);
        } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
            toast.error(axiosError.response?.data?.detail || 'Não é possível excluir este pacote.');
            setPacoteParaExcluir(null);
        } finally {
            setIsExcluindo(false);
        }
    };

    return {
        pacotes,
        especialidades,
        loading,
        erro,
        filtroEspecialidade,
        filtroAtivo,
        isModalOpen, setIsModalOpen,
        pacoteEditando, setPacoteEditando,
        pacoteParaExcluir, setPacoteParaExcluir,
        isExcluindo,
        paginaAtual, setPaginaAtual,
        totalPaginas,
        totalRegistros,
        buscaInput, setBuscaInput,
        ordering,
        toggleSort,
        handleBusca,
        handleFiltroEspecialidade,
        handleFiltroAtivo,
        confirmarExclusao,
        carregarPacotes
    };
}
