import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { internacaoService } from '@/services/internacaoService';
import { setorService } from '@/services/setorService';
import type { Setor } from '@/types/estoque/estoque';
import { Internacao, StatusInternacao } from '@/types/internacao/internacao';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

export function useInternacoes() {
    const [internacoes, setInternacoes] = useState<Internacao[]>([]);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    // Filtros (Dropdowns)
    const [enfermarias, setEnfermarias] = useState<Setor[]>([]);
    const [filtroCpf, setFiltroCpf] = useState('');
    const [filtroEnfermariaId, setFiltroEnfermariaId] = useState('');
    const [filtroStatus, setFiltroStatus] = useState<StatusInternacao | ''>(StatusInternacao.ATIVA);

    // Estados dos Modais / Ações
    const [internacaoParaAlta, setInternacaoParaAlta] = useState<Internacao | null>(null);
    const [isInternacaoViewModalOpen, setIsInternacaoViewModalOpen] = useState(false);
    const [internacaoSelecionada, setInternacaoSelecionada] = useState<Internacao | null>(null);

    const [internacaoParaFicha, setInternacaoParaFicha] = useState<Internacao | null>(null);
    const [isFichaModalOpen, setIsFichaModalOpen] = useState(false);

    // NOVO ESTADO: Transferência
    const [internacaoParaTransferir, setInternacaoParaTransferir] = useState<Internacao | null>(null);
    const [isEvolucoesModalOpen, setIsEvolucoesModalOpen] = useState(false);
    const [isPrescricoesModalOpen, setIsPrescricoesModalOpen] = useState(false);
    const [loadingInternacao, setLoadingInternacao] = useState(false);

    // Paginação
    const [paginaAtual, setPaginaAtual] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const limit = 8;

    useEffect(() => {
        carregarEnfermariasParaFiltro();
    }, []);

    useEffect(() => {
        carregarInternacoes(paginaAtual, filtroCpf, filtroEnfermariaId, filtroStatus);
    }, [paginaAtual]);

    // Sincroniza a internação selecionada com os dados atualizados da lista
    useEffect(() => {
        if (internacaoSelecionada) {
            const atualizada = internacoes.find(i => i.id === internacaoSelecionada.id);
            if (atualizada) {
                setInternacaoSelecionada(atualizada);
            }
        }
    }, [internacoes]);

    async function carregarEnfermariasParaFiltro() {
        try {
            const res = await setorService.lists(0, 100, undefined, true, { possui_leitos: true });
            setEnfermarias(res.dados);
        } catch (error) {
            console.error('Erro ao carregar setores de internação:', error);
        }
    }

    async function carregarInternacoes(
        pagina: number,
        cpf: string = filtroCpf,
        enfermariaId: string = filtroEnfermariaId,
        status: StatusInternacao | '' = filtroStatus

    ) {
        try {
            setLoading(true);
            const skip = (pagina - 1) * limit;
            const resposta = await internacaoService.listar(
                skip, limit, undefined, cpf.replace(/\D/g, '') || undefined, status || undefined, enfermariaId ? Number(enfermariaId) : undefined
            );
            setInternacoes(resposta.dados);
            setTotalPaginas(resposta.total_paginas);
            setTotalRegistros(resposta.total);
            setErro('');
        } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
            setErro('Erro ao buscar internações: ' + (axiosError.response?.data?.detail || axiosError.message));
        } finally {
            setLoading(false);
        }
    }

    async function carregarInternacaoPorId(id: number): Promise<Internacao | null> {
        try {
            setLoadingInternacao(true);
            return await internacaoService.get_by_id(id);
        } catch (error) {
            const axiosError = error as AxiosError<ErrorResponse>;
            toast.error(axiosError.response?.data?.detail || 'Erro ao carregar internação.');
            return null;
        } finally {
            setLoadingInternacao(false);
        }
    }

    const handleBusca = (e: FormEvent) => {
        e.preventDefault();
        setPaginaAtual(1);
        carregarInternacoes(1);
    };

    const limparFiltros = async () => {
        setFiltroCpf('');
        setFiltroEnfermariaId('');
        setFiltroStatus(StatusInternacao.ATIVA);
        setPaginaAtual(1);
        
        await carregarInternacoes(1, '', '', StatusInternacao.ATIVA);
    };

    return {
        internacoes,
        loading,
        loadingInternacao,
        erro,
        enfermarias,
        filtroCpf, setFiltroCpf,
        filtroEnfermariaId, setFiltroEnfermariaId,
        filtroStatus, setFiltroStatus,
        internacaoParaAlta, setInternacaoParaAlta,
        isInternacaoViewModalOpen, setIsInternacaoViewModalOpen,
        internacaoSelecionada, setInternacaoSelecionada,
        internacaoParaFicha, setInternacaoParaFicha,
        isFichaModalOpen, setIsFichaModalOpen,
        internacaoParaTransferir, setInternacaoParaTransferir,
        isEvolucoesModalOpen, setIsEvolucoesModalOpen,
        isPrescricoesModalOpen, setIsPrescricoesModalOpen,
        paginaAtual, setPaginaAtual,
        totalPaginas,
        totalRegistros,
        handleBusca,
        limparFiltros,
        carregarEnfermariasParaFiltro,
        carregarInternacoes,
        carregarInternacaoPorId
    };
}
