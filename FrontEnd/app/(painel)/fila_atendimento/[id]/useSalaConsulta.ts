import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

import { getApiErrorMessage } from '@/utils/apiError';
import { atendimentoService } from '@/services/atendimentoService';
import { cidService } from '@/services/cidService';
import { exameService } from '@/services/exameService';
import { medicamentoService } from '@/services/medicamentoService';
import { procedimentoService } from '@/services/procedimentoService';
import { tipoDosagemService } from '@/services/tipoDosagemService';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import { Procedimento } from '@/types/assistencial/procedimento';
import { Medicamento, TipoDosagem, ViaAdministracao } from '@/types/estoque/medicamento';
import { Produto } from '@/types/estoque/estoque';
import { CID, Exame } from '@/types/assistencial/clinico';
import { Atendimento, AtendimentoUpdate, StatusAtendimento } from '@/types/assistencial/atendimento';
import { DadosExames } from '@/components/atendimento/ExamesModal';
import { DadosReceita } from '@/components/atendimento/ReceituarioModal';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

export type DesfechoAtendimento = 'ALTA_MELHORADA' | 'REAVALIACAO' | 'INTERNACAO' | '';

export function useSalaConsulta(atendimentoId: number) {
  const router = useRouter();

  // ESTADOS BASE
  const [atendimento, setAtendimento] = useState<Atendimento | null>(null);
  const [loadingDados, setLoadingDados] = useState(true);
  const [historico, setHistorico] = useState<Atendimento[]>([]);
  const [erroHistorico, setErroHistorico] = useState('');
  const [loadingHistorico, setLoadingHistorico] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  // ESTADOS DE MODAIS DE VISUALIZAÇÃO/FLUXO
  const [isHistoricoOpen, setIsHistoricoOpen] = useState(false);
  const [isReceitaLivreOpen, setIsReceitaLivreOpen] = useState(false);
  const [isExamesOpen, setIsExamesOpen] = useState(false);
  const [dadosExames, setDadosExames] = useState<DadosExames | null>(null);
  const [isReceitaOpen, setIsReceitaOpen] = useState(false);
  const [dadosReceita, setDadosReceita] = useState<DadosReceita | null>(null);
  const [isFichaModalOpen, setIsFichaModalOpen] = useState(false);

  // ESTADOS DO NOVO FLUXO DE ALTA
  const [isPerguntaReceitaOpen, setIsPerguntaReceitaOpen] = useState(false);
  const [isPerguntaAtestadoOpen, setIsPerguntaAtestadoOpen] = useState(false);
  const [isAtestadoModalOpen, setIsAtestadoModalOpen] = useState(false);

  const [isAihModalOpen, setIsAihModalOpen] = useState(false);
  const [isDesfechoModalOpen, setIsDesfechoModalOpen] = useState(false);

  // ESTADOS DE DADOS DA CONSULTA
  const [listaCids, setListaCids] = useState<CID[]>([]);
  const [listaProcedimentos, setListaProcedimentos] = useState<Procedimento[]>([]);
  const [listaExames, setListaExames] = useState<Exame[]>([]);
  const [listaMedicamentos, setListaMedicamentos] = useState<Produto[]>([]);
  const [listaTiposDosagem, setListaTiposDosagem] = useState<TipoDosagem[]>([]);
  const [listaViasAdministracao, setListaViasAdministracao] = useState<ViaAdministracao[]>([]);

  const [cidSelecionado, setCidSelecionado] = useState<CID | null>(null);
  const [procedimentosSelecionados, setProcedimentosSelecionados] = useState<any[]>([]);
  const [examesSelecionados, setExamesSelecionados] = useState<any[]>([]);
  const [medicamentosSelecionados, setMedicamentosSelecionados] = useState<any[]>([]);

  const [procedimentoTemp, setProcedimentoTemp] = useState<any>(null);
  const [exameTemp, setExameTemp] = useState<any>(null);
  const [medicamentoTemp, setMedicamentoTemp] = useState<any>(null);

  const [anamnese, setAnamnese] = useState('');
  const [conduta, setConduta] = useState('');
  const [desfecho, setDesfecho] = useState<DesfechoAtendimento>('');

  const isFinalizado = atendimento?.status === StatusAtendimento.ATENDIMENTO_FINALIZADO || atendimento?.status === StatusAtendimento.FATURAMENTO_PENDENTE || atendimento?.status === StatusAtendimento.FATURAMENTO_FINALIZADO;

  useEffect(() => {
    carregarDadosBase();
  }, [atendimentoId]);

  async function carregarDadosBase() {
    try {
      const dadosAtendimento = await atendimentoService.get_by_id(atendimentoId);
      setAtendimento(dadosAtendimento);

      const [resCids, resProcedimentos, resExames, resMeds, resTiposDosagem, resViasAdmin] = await Promise.all([
        cidService.listar(0, 5000),
        procedimentoService.listar(0, 5000, undefined, undefined, true),
        exameService.listar(0, 5000, undefined, true),
        medicamentoService.listar(0, 5000, undefined, undefined, undefined, true, {
          permite_prescricao_ambulatorial: true,
        }),
        tipoDosagemService.listar(0, 5000, undefined, true),
        viaAdministracaoService.listar(0, 5000, undefined, true)
      ]);

      setListaCids(resCids.dados);
      setListaProcedimentos(resProcedimentos.dados);
      setListaExames(resExames.dados);
      setListaMedicamentos(
        (resMeds.dados || []).map((m: Medicamento) => ({
          id: m.produto_id,
          nome: m.nome || m.produto?.nome || '',
          medicamento: m,
        })) as unknown as Produto[]
      );
      setListaTiposDosagem(resTiposDosagem.dados);
      setListaViasAdministracao(resViasAdmin.dados);

      if (dadosAtendimento.anamnese) setAnamnese(dadosAtendimento.anamnese);
      if (dadosAtendimento.conduta) setConduta(dadosAtendimento.conduta);
      // @ts-ignore
      if (dadosAtendimento.desfecho) setDesfecho(dadosAtendimento.desfecho as DesfechoAtendimento);

      if (dadosAtendimento.cid) {
        setCidSelecionado(dadosAtendimento.cid);
      }

      if (dadosAtendimento.procedimentos && dadosAtendimento.procedimentos?.length > 0) {
        setProcedimentosSelecionados(dadosAtendimento.procedimentos.map((p: any) => ({
          procedimento_id: p.id, nome: p.nome, observacoes: p.observacoes || ''
        })));
      }

      if (dadosAtendimento.exames && dadosAtendimento.exames?.length > 0) {
        setExamesSelecionados(dadosAtendimento.exames.map((e: any) => ({
          exame_id: e.id, nome: e.nome, observacoes: e.observacoes || ''
        })));
      }

      if (dadosAtendimento.produtos && dadosAtendimento.produtos?.length > 0) {
        setMedicamentosSelecionados(dadosAtendimento.produtos.map((p: any) => ({
          produto_id: p.id, nome: p.nome, dosagem: p.dosagem, tipo_dosagem: p.tipo_dosagem, via: p.via, observacoes: p.observacoes || ''
        })));
      }
    } catch (error) {
      setErro('Não foi possível carregar os dados da consulta ou os catálogos clínicos.');
    } finally {
      setLoadingDados(false);
    }
  }

  const iniciarAdicaoProcedimento = (idStr: string) => {
    if (!idStr) return;
    const proc = listaProcedimentos.find(p => p.id === Number(idStr));
    if (proc && !procedimentosSelecionados.some(p => p.procedimento_id === proc.id)) {
      setProcedimentoTemp({ procedimento_id: proc.id, nome: proc.nome, observacoes: '' });
    }
  };

  const iniciarAdicaoExame = (idStr: string) => {
    if (!idStr) return;
    const exame = listaExames.find(e => e.id === Number(idStr));
    if (exame && !examesSelecionados.some(e => e.exame_id === exame.id)) {
      setExameTemp({ exame_id: exame.id, nome: exame.nome, observacoes: '' });
    }
  };

  const iniciarAdicaoMedicamento = (idStr: string) => {
    if (!idStr) return;
    const med = listaMedicamentos.find(m => m.id === Number(idStr));
    if (med && !medicamentosSelecionados.some(m => m.produto_id === med.id)) {
      const dosagensMed = (med as any).medicamento?.dosagens || [];
      const viasMed = (med as any).medicamento?.vias_administracao || [];
      setMedicamentoTemp({ 
        produto_id: med.id, 
        nome: med.nome, 
        dosagem: '', 
        tipo_dosagem: dosagensMed?.[0]?.tipo_dosagem?.nome || listaTiposDosagem[0]?.nome || '', 
        via: viasMed?.[0]?.via_administracao?.nome || listaViasAdministracao[0]?.nome || '', 
        observacoes: '',
        dosagensDisponiveis: dosagensMed,
        viasDisponiveis: viasMed,
      });
    }
  };

  const confirmarProcedimento = () => { setProcedimentosSelecionados([...procedimentosSelecionados, procedimentoTemp]); setProcedimentoTemp(null); };
  const confirmarExame = () => { setExamesSelecionados([...examesSelecionados, exameTemp]); setExameTemp(null); };
  const confirmarMedicamento = () => { setMedicamentosSelecionados([...medicamentosSelecionados, medicamentoTemp]); setMedicamentoTemp(null); };

  const abrirHistorico = async () => {
    if (!atendimento?.paciente_id) return;
    setIsHistoricoOpen(true);
    setErroHistorico('');
    setHistorico([]);
    setLoadingHistorico(true);
    try {
      const response = await atendimentoService.listar(0, 100, undefined, atendimento.paciente_id, undefined, undefined, `${StatusAtendimento.ATENDIMENTO_FINALIZADO},${StatusAtendimento.FATURAMENTO_PENDENTE},${StatusAtendimento.FATURAMENTO_FINALIZADO}`);
      setHistorico(response.dados);
    } catch (error) {
      setErroHistorico(getApiErrorMessage(error, 'Não foi possível carregar o histórico clínico.'));
    } finally {
      setLoadingHistorico(false);
    }
  };

  const adicionarCid = (idStr: string) => {
    const cid = listaCids.find(c => c.id === Number(idStr));
    if (cid && cidSelecionado?.id !== cid.id) setCidSelecionado(cid);
  };

  const handlePreSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isFinalizado) return;
    if (!anamnese.trim()) { setErro('A anamnese é obrigatória.'); return; }
    if (!cidSelecionado) { setErro('O CID é obrigatório.'); return; }
    if (!conduta.trim()) { setErro('A conduta é obrigatória.'); return; }

    setErro('');
    setIsDesfechoModalOpen(true);
  };

  const finalizarAtendimento = async () => {
    if (!desfecho) {
      toast.error('Selecione um desfecho clínico para continuar.');
      return;
    }

    setSalvando(true);
    try {
      let statusAposSave = StatusAtendimento.ATENDIMENTO_FINALIZADO;
      if (desfecho === 'REAVALIACAO') {
        statusAposSave = 'AGUARDANDO_REAVALIACAO' as StatusAtendimento;
      }

      const dataTerminoStr = desfecho === 'REAVALIACAO' ? undefined : new Date().toISOString();

      // @ts-ignore
      const payloadProntuario: AtendimentoUpdate & { desfecho: string } = {
        anamnese, conduta, cid_id: cidSelecionado?.id,
        procedimentos: procedimentosSelecionados.map(p => ({ procedimento_id: p.procedimento_id, observacoes: p.observacoes })),
        exames: examesSelecionados.map(e => ({ exame_id: e.exame_id, observacoes: e.observacoes })),
        produtos: medicamentosSelecionados.map(m => ({ produto_id: m.produto_id, dosagem: m.dosagem, tipo_dosagem: m.tipo_dosagem, via: m.via, observacoes: m.observacoes })),
        desfecho, data_termino: dataTerminoStr, status: statusAposSave
      };

      await atendimentoService.update(atendimento?.id || 0, payloadProntuario);
      setIsDesfechoModalOpen(false);

      if (desfecho === 'INTERNACAO') {
        toast.success("Prontuário salvo. Gerando Laudo AIH...");
        const atendimentoAtualizado = await atendimentoService.get_by_id(atendimentoId);
        setAtendimento(atendimentoAtualizado);
        setSalvando(false);
        setIsAihModalOpen(true);
      } else if (desfecho === 'REAVALIACAO') {
        toast.success("Atendimento pausado. Aguardando reavaliação.");
        router.push('/fila_atendimento');
      } else {
        toast.success("Atendimento clínico finalizado e disponível para faturamento.");
        const atendimentoAtualizado = await atendimentoService.get_by_id(atendimentoId);
        setAtendimento(atendimentoAtualizado);
        setSalvando(false);
        setIsPerguntaReceitaOpen(true);
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setIsDesfechoModalOpen(false);
      setErro(axiosError.response?.data?.detail || 'Erro ao guardar o Prontuário Médico.');
      setSalvando(false);
    }
  };

  return {
    atendimento,
    loadingDados,
    historico,
    loadingHistorico, erroHistorico,
    salvando,
    erro, setErro,
    isHistoricoOpen, setIsHistoricoOpen,
    isReceitaLivreOpen, setIsReceitaLivreOpen,
    isExamesOpen, setIsExamesOpen,
    dadosExames, setDadosExames,
    isReceitaOpen, setIsReceitaOpen,
    dadosReceita, setDadosReceita,
    isFichaModalOpen, setIsFichaModalOpen,
    isPerguntaReceitaOpen, setIsPerguntaReceitaOpen,
    isPerguntaAtestadoOpen, setIsPerguntaAtestadoOpen,
    isAtestadoModalOpen, setIsAtestadoModalOpen,
    isAihModalOpen, setIsAihModalOpen,
    isDesfechoModalOpen, setIsDesfechoModalOpen,
    listaCids,
    listaProcedimentos,
    listaExames,
    listaMedicamentos,
    listaTiposDosagem,
    listaViasAdministracao,
    cidSelecionado, setCidSelecionado,
    procedimentosSelecionados, setProcedimentosSelecionados,
    examesSelecionados, setExamesSelecionados,
    medicamentosSelecionados, setMedicamentosSelecionados,
    procedimentoTemp, setProcedimentoTemp,
    exameTemp, setExameTemp,
    medicamentoTemp, setMedicamentoTemp,
    anamnese, setAnamnese,
    conduta, setConduta,
    desfecho, setDesfecho,
    isFinalizado,
    iniciarAdicaoProcedimento,
    iniciarAdicaoExame,
    iniciarAdicaoMedicamento,
    confirmarProcedimento,
    confirmarExame,
    confirmarMedicamento,
    abrirHistorico,
    adicionarCid,
    handlePreSubmit,
    finalizarAtendimento
  };
}
