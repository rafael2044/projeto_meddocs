import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { fichaExameService } from '@/services/fichaExameService';
import { modeloLaudoService } from '@/services/modeloLaudoService';
import { usuarioService } from '@/services/usuarioService';
import { FichaExame, LaudoExame, LaudoExameFormData, ModeloLaudo, StatusFichaExame } from '@/types/assistencial/fichaExame';
import { Usuario } from '@/types/accounts/auth';

export function useSalaExame(fichaId: number) {
  const router = useRouter();

  const [ficha, setFicha] = useState<FichaExame | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [meuPerfil, setMeuPerfil] = useState<Usuario | null>(null);
  const [conteudo, setConteudo] = useState('');

  const [laudoExistente, setLaudoExistente] = useState<LaudoExame | null>(null);
  const [finalizando, setFinalizando] = useState(false);
  const [laudoFinalizadoId, setLaudoFinalizadoId] = useState<number | null>(null);

  const [modelosLaudo, setModelosLaudo] = useState<ModeloLaudo[]>([]);
  const [modeloSelecionado, setModeloSelecionado] = useState<number>(0);

  useEffect(() => {
    carregarDados();
  }, [fichaId]);

  async function carregarDados() {
    try {
      setLoading(true);
      const [fichaData, perfil] = await Promise.all([
        fichaExameService.get_by_id(fichaId),
        usuarioService.meuPerfil()
      ]);
      setFicha(fichaData);
      setMeuPerfil(perfil);

      // Carregar templates do tipo de exame
      if (fichaData.tipo_exame_id) {
        const modelosRes = await modeloLaudoService.listar(0, 100, fichaData.tipo_exame_id, true);
        setModelosLaudo(modelosRes.dados);
      }

      if (fichaData.laudos && fichaData.laudos.length > 0) {
        const laudo = fichaData.laudos[0];
        setLaudoExistente(laudo);
        setConteudo(laudo.conteudo || '');
      }
    } catch {
      setErro('Erro ao carregar dados da ficha.');
    } finally {
      setLoading(false);
    }
  }

  const aplicarModelo = (modeloId: number) => {
    setModeloSelecionado(modeloId);
    const modelo = modelosLaudo.find(m => m.id === modeloId);
    if (modelo) {
      setConteudo(modelo.conteudo || '');
      toast.success(`Template "${modelo.nome}" aplicado!`);
    }
  };

  const limparTemplate = () => {
    setModeloSelecionado(0);
    setConteudo('');
  };

  const handleSalvarLaudo = async (finalizar = false) => {
    const profissionalId = meuPerfil?.profissional_id;
    if (!profissionalId) return toast.error('Profissional nao identificado no perfil.');

    const payload: LaudoExameFormData = {
      profissional_id: profissionalId,
      conteudo: conteudo || undefined
    };

    setSalvando(true);
    try {
      let laudoId: number;

      if (laudoExistente) {
        await fichaExameService.atualizar_laudo(laudoExistente.id, payload);
        laudoId = laudoExistente.id;
        toast.success('Laudo atualizado!');
      } else {
        const novoLaudo = await fichaExameService.criar_laudo(fichaId, payload);
        laudoId = novoLaudo.id;
        toast.success('Laudo emitido!');
      }

      if (finalizar) {
        setFinalizando(true);
        await fichaExameService.atualizar_status(fichaId, 'FINALIZADA');
        toast.success('Ficha finalizada!');
        setLaudoFinalizadoId(laudoId);
        return;
      }

      carregarDados();
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail || 'Erro ao salvar laudo.';
      toast.error(message);
    } finally {
      setSalvando(false);
    }
  };

  const handleCancelarFicha = async () => {
    try {
      await fichaExameService.atualizar_status(fichaId, 'CANCELADA');
      toast.success('Ficha cancelada.');
      router.push('/fila-exames');
    } catch {
      toast.error('Erro ao cancelar ficha.');
    }
  };

  return {
    ficha,
    loading,
    erro,
    meuPerfil,
    conteudo, setConteudo,
    laudoExistente,
    salvando,
    finalizando,
    modelosLaudo,
    modeloSelecionado,
    laudoFinalizadoId,
    aplicarModelo,
    limparTemplate,
    handleSalvarLaudo,
    handleCancelarFicha
  };
}
