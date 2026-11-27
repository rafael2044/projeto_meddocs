import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { ErrorResponse } from '@/types/core/error';
import { FichaExame, StatusFichaExame } from '@/types/assistencial/fichaExame';
import { fichaExameService } from '@/services/fichaExameService';
import { usuarioService } from '@/services/usuarioService';
import { Usuario } from '@/types/accounts/auth';

type FiltroTipo = 'TODOS' | 'ABERTA' | 'EM_ANDAMENTO' | 'LAUDO_EMITIDO';

export function useFilaExames() {
  const router = useRouter();
  const [fila, setFila] = useState<FichaExame[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('TODOS');
  const [filtroData, setFiltroData] = useState<string>(new Date().toISOString().split('T')[0]);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 20;

  useEffect(() => {
    carregarFila();
  }, [paginaAtual, filtroTipo]);

  async function carregarFila() {
    try {
      setLoading(true);
      const skip = (paginaAtual - 1) * limit;

      const meuPerfil: Usuario = await usuarioService.meuPerfil();
      const profissionalId = meuPerfil.profissional_id || undefined;

      // Carregar fichas ABERTA, EM_ANDAMENTO e LAUDO_EMITIDO filtradas por profissional
      const [resAberta, resEmAndamento, resLaudoEmitido] = await Promise.all([
        filtroTipo === 'TODOS' || filtroTipo === 'ABERTA'
          ? fichaExameService.listar(skip, limit, undefined, profissionalId, 'ABERTA')
          : Promise.resolve({ dados: [], total: 0, total_paginas: 1 }),
        filtroTipo === 'TODOS' || filtroTipo === 'EM_ANDAMENTO'
          ? fichaExameService.listar(skip, limit, undefined, profissionalId, 'EM_ANDAMENTO')
          : Promise.resolve({ dados: [], total: 0, total_paginas: 1 }),
        filtroTipo === 'TODOS' || filtroTipo === 'LAUDO_EMITIDO'
          ? fichaExameService.listar(skip, limit, undefined, profissionalId, 'LAUDO_EMITIDO')
          : Promise.resolve({ dados: [], total: 0, total_paginas: 1 }),
      ]);

      const todasFichas = [...resAberta.dados, ...resEmAndamento.dados, ...resLaudoEmitido.dados]
        .sort((a, b) => new Date(a.data_abertura).getTime() - new Date(b.data_abertura).getTime());

      setFila(todasFichas);
      setTotalRegistros(resAberta.total + resEmAndamento.total + resLaudoEmitido.total);
      setTotalPaginas(Math.max(resAberta.total_paginas, resEmAndamento.total_paginas, resLaudoEmitido.total_paginas));
      setErro('');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Nao foi possivel carregar a fila de exames.');
      setFila([]);
    } finally {
      setLoading(false);
    }
  }

  const iniciarExame = async (ficha: FichaExame) => {
    try {
      if (ficha.status === 'ABERTA') {
        await fichaExameService.atualizar_status(ficha.id, 'EM_ANDAMENTO');
      }
      router.push(`/fila-exames/${ficha.id}`);
    } catch {
      toast.error('Erro ao iniciar exame.');
    }
  };

  const fichasFiltradas = filtroData
    ? fila.filter(f => new Date(f.data_abertura).toISOString().split('T')[0] === filtroData)
    : fila;

  return {
    fila,
    fichasFiltradas,
    loading,
    erro,
    filtroTipo, setFiltroTipo,
    filtroData, setFiltroData,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    carregarFila,
    iniciarExame
  };
}
