import { useState, useEffect, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { Role } from '@/types/accounts/auth';
import { roleService } from '@/services/roleService';
import { ErrorResponse } from '@/types/core/error';
import { AxiosError } from 'axios';

export function useRoles() {
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [roleEditando, setRoleEditando] = useState<Role | null>(null);
    const [rolePermissoes, setRolePermissoes] = useState<Role | null>(null);
    const [roleParaExcluir, setRoleParaExcluir] = useState<Role | null>(null);

    const [isExcluindo, setIsExcluindo] = useState(false);
    const [paginaAtual, setPaginaAtual] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const [buscaInput, setBuscaInput] = useState('');
    const limit = 10;

    useEffect(() => {
        carregarRoles(buscaInput, paginaAtual);
    }, [paginaAtual]);
    
    async function carregarRoles(termo: string, pagina: number) {
        try {
            setLoading(true);
            const skip = (pagina - 1) * limit;
            const res = await roleService.listar(skip, limit, termo || undefined);
            setRoles(res.dados);
            setTotalPaginas(res.total_paginas);
            setTotalRegistros(res.total);
            setErro('');
        } catch (error) {
            setErro('Erro ao carregar cargos.');
            toast.error('Erro ao carregar cargos.');
        } finally {
            setLoading(false);
        }
    }

    const handleBusca = (e: FormEvent) => {
        e.preventDefault();
        setPaginaAtual(1);
        carregarRoles(buscaInput, 1);
    };

    const confirmarExclusao = async () => {
        if (!roleParaExcluir) return;
        setIsExcluindo(true);
        try {
            await roleService.excluir(roleParaExcluir.id);
            toast.success('Cargo excluído!');
            setRoleParaExcluir(null);
            carregarRoles(buscaInput, paginaAtual);
        } catch (error) {
            const axiosError = error as AxiosError<ErrorResponse>;
            toast.error(axiosError.response?.data?.detail || 'Erro ao excluir. Podem existir usuários usando este cargo.');
            setRoleParaExcluir(null);
        } finally {
            setIsExcluindo(false);
        }
    };

    return {
        roles,
        loading,
        erro,
        isFormOpen,
        setIsFormOpen,
        roleEditando,
        setRoleEditando,
        rolePermissoes,
        setRolePermissoes,
        roleParaExcluir,
        setRoleParaExcluir,
        isExcluindo,
        paginaAtual,
        setPaginaAtual,
        totalPaginas,
        totalRegistros,
        buscaInput,
        setBuscaInput,
        handleBusca,
        confirmarExclusao,
        carregarRoles
    };
}
