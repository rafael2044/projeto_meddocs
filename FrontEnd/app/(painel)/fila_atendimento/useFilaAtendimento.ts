import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { atendimentoService } from "@/services/atendimentoService";
import { configuracaoService } from "@/services/configuracaoService";
import { Atendimento, StatusAtendimento } from "@/types/assistencial/atendimento";
import { usuarioService } from "@/services/usuarioService";
import { useAuth } from "@/contexts/AuthContext";
import { Usuario } from "@/types/accounts/auth";
import { AxiosError } from "axios";
import { ErrorResponse } from "@/types/core/error";

export type FiltroFila = "TODOS" | "CONSULTAS" | "REAVALIACOES";

export function useFilaAtendimento() {
  const router = useRouter();

  const { user } = useAuth();

  const [fila, setFila] = useState<Atendimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [triagemObrigatoria, setTriagemObrigatoria] = useState(true);

  const agora = new Date();
  const hoje = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}-${String(agora.getDate()).padStart(2, "0")}`;
  const [dataFila, setDataFila] = useState(hoje);
  const [filtroTipo, setFiltroTipo] = useState<FiltroFila>("TODOS");
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  useEffect(() => {
    carregarConfiguracao();
  }, []);

  useEffect(() => {
    carregarFila(paginaAtual);
  }, [paginaAtual, dataFila, filtroTipo, triagemObrigatoria]);

  async function carregarConfiguracao() {
    try {
      const config = await configuracaoService.obterPorChave('triagem_obrigatoria');
      setTriagemObrigatoria(config?.valor !== 'false');
    } catch {
      setTriagemObrigatoria(true);
    }
  }

  async function carregarFila(pagina: number) {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const meuPerfil: Usuario = await usuarioService.meuPerfil();

      const statusBase = triagemObrigatoria
        ? [StatusAtendimento.AGUARDANDO_ATENDIMENTO]
        : [StatusAtendimento.AGUARDANDO_TRIAGEM, StatusAtendimento.AGUARDANDO_ATENDIMENTO];

      let statusParaBuscar: string;
      if (filtroTipo === "CONSULTAS") {
        statusParaBuscar = statusBase.join(",");
      } else if (filtroTipo === "REAVALIACOES") {
        statusParaBuscar = StatusAtendimento.AGUARDANDO_REAVALIACAO;
      } else {
        statusParaBuscar = [...statusBase, StatusAtendimento.EM_ATENDIMENTO, StatusAtendimento.AGUARDANDO_REAVALIACAO].join(",");
      }

      const response = await atendimentoService.listar(
        skip,
        limit,
        dataFila,
        undefined,
        undefined,
        meuPerfil.profissional_id || undefined,
        statusParaBuscar,
      );

      setFila(response.dados);
      setTotalPaginas(response.total_paginas);
      setTotalRegistros(response.total);
      setErro("");
    } catch (error) {
      setErro("Não foi possível carregar a fila médica.");
    } finally {
      setLoading(false);
    }
  }

  const iniciarAtendimento = async (atendimento: Atendimento) => {
    try {
      if (atendimento.status === StatusAtendimento.AGUARDANDO_ATENDIMENTO || 
          (!triagemObrigatoria && atendimento.status === StatusAtendimento.AGUARDANDO_TRIAGEM)) {
        await atendimentoService.update(atendimento.id, {
          status: StatusAtendimento.EM_ATENDIMENTO,
          data_inicio: new Date().toISOString(),
        });
      }
      router.push(`/fila_atendimento/${atendimento.id}`);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        `Erro ao iniciar consulta: ${axiosError.response?.data?.detail || axiosError.message}`,
      );
    }
  };

  return {
    fila,
    loading,
    erro,
    triagemObrigatoria,
    dataFila,
    setDataFila,
    filtroTipo,
    setFiltroTipo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    iniciarAtendimento,
    carregarFila,
  };
}
