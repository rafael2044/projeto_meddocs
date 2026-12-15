import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { atendimentoService } from '@/services/atendimentoService';
import { Atendimento, StatusAtendimento } from '@/types/assistencial/atendimento';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

export function useFilaTriagem() {
    const [fila, setFila] = useState<Atendimento[]>([]);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    const hoje = new Date().toISOString().split('T')[0];
    const [dataFila, setDataFila] = useState(hoje);
    const [paginaAtual, setPaginaAtual] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const limit = 10;

    const [exibirTriagemModal, setExibirTriagemModal] = useState(false);
    const [atendimentoSelecionado, setAtendimentoSelecionado] = useState<Atendimento | null>(null);

    useEffect(() => {
        carregarFila(paginaAtual);
    }, [paginaAtual, dataFila]);

    async function carregarFila(pagina: number) {
        try {
            setLoading(true);
            const skip = (pagina - 1) * limit;

            const response = await atendimentoService.listar(
                skip, limit, dataFila, undefined, undefined, undefined,
                `${StatusAtendimento.AGUARDANDO_TRIAGEM},${StatusAtendimento.EM_TRIAGEM}`
            );

            setFila(response.dados);
            setTotalPaginas(response.total_paginas);
            setTotalRegistros(response.total);
            setErro('');
        } catch (error) {
            setErro('Não foi possível carregar a fila de triagem.');
        } finally {
            setLoading(false);
        }
    }

    const iniciarTriagem = async (atendimento_id: number) => {
        try {
            const atendimento = await atendimentoService.get_by_id(atendimento_id);
            if (atendimento.status === StatusAtendimento.AGUARDANDO_TRIAGEM) {
                await atendimentoService.update(atendimento.id, {
                    status: StatusAtendimento.EM_TRIAGEM,
                    data_inicio_triagem: new Date().toISOString(),
                });
            }
            setAtendimentoSelecionado(atendimento);
            setExibirTriagemModal(true);
        } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
            toast.error(`Erro ao iniciar triagem: ${axiosError.response?.data.detail || axiosError.message}`);
        }
    };

    return {
        fila,
        loading,
        erro,
        dataFila, setDataFila,
        paginaAtual, setPaginaAtual,
        totalPaginas,
        totalRegistros,
        exibirTriagemModal, setExibirTriagemModal,
        atendimentoSelecionado, setAtendimentoSelecionado,
        iniciarTriagem,
        carregarFila
    };
}
