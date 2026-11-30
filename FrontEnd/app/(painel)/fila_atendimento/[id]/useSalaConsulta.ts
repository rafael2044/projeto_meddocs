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
        setMedicamentosSelecionados(
          dadosAtendimento.produtos.map((p: any, idx: number) => ({
            _uid: p.registro_id ? `db-${p.registro_id}` : `init-${idx}-${p.id}`,
            registro_id: p.registro_id ?? null,
            produto_id: p.id,
            nome: p.nome,
            dosagem: p.dosagem || '',
            tipo_dosagem: p.tipo_dosagem || '',
            tipo_dosagem_id: p.tipo_dosagem_id ?? null,
            via: p.via || '',
            frequencia: p.frequencia || 'Dose única',
            se_necessario: Boolean(p.se_necessario),
            observacoes: p.observacoes || '',
            prescricao_id: p.prescricao_id ?? null,
            prescricao_status: p.prescricao_status ?? null,
            criado_em: p.criado_em ?? null,
          }))
        );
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
    if (!med) return;

    const alergiasAtivas = atendimento?.paciente?.alergias_ativas || [];
    const principiosMed = ((med as any).medicamento?.principios_ativos || []) as {
      principio_ativo_id?: number;
      principio_ativo?: { id?: number; nome?: string };
    }[];
    if (alergiasAtivas.length > 0 && principiosMed.length > 0) {
      const paIdsMed = new Set(
        principiosMed
          .map((p) => p.principio_ativo_id ?? p.principio_ativo?.id)
          .filter((id): id is number => typeof id === 'number')
      );
      const conflito = alergiasAtivas.find(
        (al) => al.principio_ativo_id !== null && paIdsMed.has(al.principio_ativo_id)
      );
      if (conflito) {
        const paNome = conflito.principio_ativo_nome || conflito.descricao;
        const reacao = conflito.reacao ? ` Reação: ${conflito.reacao}.` : '';
        toast.error(
          `Bloqueio por alergia (${conflito.gravidade}): paciente alérgico a "${paNome}", presente em "${med.nome}".${reacao}`,
          { duration: 6000 }
        );
        return;
      }
    }

    const dosagensMed = (med as any).medicamento?.dosagens || [];
    const viasMed = (med as any).medicamento?.vias_administracao || [];
    const primeiraDosagem = dosagensMed?.[0];
    setMedicamentoTemp({
      _editUid: null,
      produto_id: med.id,
      nome: med.nome,
      dosagem: '',
      tipo_dosagem: primeiraDosagem?.tipo_dosagem?.nome || listaTiposDosagem[0]?.nome || '',
      tipo_dosagem_id: primeiraDosagem?.tipo_dosagem_id ?? primeiraDosagem?.tipo_dosagem?.id ?? listaTiposDosagem[0]?.id ?? null,
      via: viasMed?.[0]?.via_administracao?.nome || listaViasAdministracao[0]?.nome || '',
      frequencia: 'DOSE ÚNICA',
      frequencia_tipo: 'UNICA',
      frequencia_valor: '',
      se_necessario: false,
      observacoes: '',
      dosagensDisponiveis: dosagensMed,
      viasDisponiveis: viasMed,
    });
  };

  const parseFrequenciaExistente = (freq?: string | null): { tipo: string; valor: string } => {
    const f = (freq || '').trim();
    if (!f || f.toUpperCase() === 'DOSE ÚNICA' || f.toUpperCase() === 'DOSE UNICA') {
      return { tipo: 'UNICA', valor: '' };
    }
    const mDe = f.match(/DE\s+(\d+)\s+EM\s+(\d+)\s+HORA/i);
    if (mDe) return { tipo: 'DE', valor: mDe[1] };
    const mVezes = f.match(/(\d+)\s+VEZ/i);
    if (mVezes) return { tipo: 'VEZES', valor: mVezes[1] };
    const mAs = f.match(/[ÀA]S\s+(.+?)\s+HORA/i);
    if (mAs) return { tipo: 'AS', valor: mAs[1].trim() };
    if (f.toUpperCase().includes('CONT')) return { tipo: 'CONTINUA', valor: '' };
    return { tipo: 'UNICA', valor: '' };
  };

  const formatarFrequencia = (tipo?: string, valor?: string): string => {
    const val = (valor || '').trim();
    if (tipo === 'DE' && val) return `DE ${val} EM ${val} HORAS`;
    if (tipo === 'VEZES' && val) return `${val} VEZES AO DIA`;
    if (tipo === 'AS' && val) return `ÀS ${val} HORAS`;
    if (tipo === 'CONTINUA') return 'CONTÍNUA';
    return 'DOSE ÚNICA';
  };

  const editarMedicamento = (uid: string) => {
    const item = medicamentosSelecionados.find((m) => m._uid === uid);
    if (!item || item.prescricao_id) return;
    const medCatalogo = listaMedicamentos.find((m) => m.id === item.produto_id);
    const dosagensMed = (medCatalogo as any)?.medicamento?.dosagens || [];
    const viasMed = (medCatalogo as any)?.medicamento?.vias_administracao || [];
    const parsedFreq = parseFrequenciaExistente(item.frequencia);
    setMedicamentoTemp({
      ...item,
      _editUid: uid,
      frequencia_tipo: item.frequencia_tipo || parsedFreq.tipo,
      frequencia_valor: item.frequencia_valor ?? parsedFreq.valor,
      dosagensDisponiveis: dosagensMed,
      viasDisponiveis: viasMed,
    });
  };

  const removerMedicamento = (uid: string) => {
    setMedicamentosSelecionados((prev) =>
      prev.filter((m) => m._uid !== uid || Boolean(m.prescricao_id))
    );
  };

  const confirmarProcedimento = () => { setProcedimentosSelecionados([...procedimentosSelecionados, procedimentoTemp]); setProcedimentoTemp(null); };
  const confirmarExame = () => { setExamesSelecionados([...examesSelecionados, exameTemp]); setExameTemp(null); };
  const confirmarMedicamento = () => {
    if (!medicamentoTemp) return;
    const freqTipo = medicamentoTemp.frequencia_tipo || 'UNICA';
    const freqValor = (medicamentoTemp.frequencia_valor || '').trim();
    if ((freqTipo === 'DE' || freqTipo === 'VEZES' || freqTipo === 'AS') && !freqValor) {
      toast.error('Informe o valor da frequência selecionada.');
      return;
    }
    const frequenciaFinal = formatarFrequencia(freqTipo, freqValor);
    const { _editUid, dosagensDisponiveis: _d, viasDisponiveis: _v, ...dadosItem } = medicamentoTemp;
    const itemPronto = {
      ...dadosItem,
      frequencia: frequenciaFinal,
      frequencia_tipo: freqTipo,
      frequencia_valor: freqValor,
    };
    if (_editUid) {
      setMedicamentosSelecionados((prev) =>
        prev.map((m) => (m._uid === _editUid ? { ...m, ...itemPronto } : m))
      );
    } else {
      setMedicamentosSelecionados((prev) => [
        ...prev,
        {
          ...itemPronto,
          _uid: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          registro_id: null,
          prescricao_id: null,
          prescricao_status: null,
        },
      ]);
    }
    setMedicamentoTemp(null);
  };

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
        produtos: medicamentosSelecionados.map(m => ({
          registro_id: m.registro_id ?? null,
          produto_id: m.produto_id,
          dosagem: m.dosagem,
          tipo_dosagem: m.tipo_dosagem,
          tipo_dosagem_id: m.tipo_dosagem_id ?? null,
          via: m.via,
          frequencia: m.frequencia || null,
          se_necessario: Boolean(m.se_necessario),
          observacoes: m.observacoes,
          prescricao_id: m.prescricao_id ?? null,
        })),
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
    editarMedicamento,
    removerMedicamento,
    confirmarProcedimento,
    confirmarExame,
    confirmarMedicamento,
    abrirHistorico,
    adicionarCid,
    handlePreSubmit,
    finalizarAtendimento
  };
}
