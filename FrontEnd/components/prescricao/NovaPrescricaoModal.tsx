'use client';

import type { ModalidadeInalacao } from '@/types/internacao/inalador';
import { formatarTerapiaInalatoria } from '@/utils/terapiaInalatoria';

import { useState, useEffect, useMemo, Fragment } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Table,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Internacao, StatusPrescricao } from '@/types/internacao/internacao';
import { PrescricaoCreate, Prescricao, TipoPrescricao, ItemTipo } from '@/types/internacao/prescricao';
import type { PacienteAlergia } from '@/types/assistencial/historicoSaude';
import { historicoSaudeService } from '@/services/historicoSaudeService';
import { procedimentoService } from '@/services/procedimentoService';
import { exameService } from '@/services/exameService';
import { dietaService } from '@/services/dietaService';
import { medicamentoService } from '@/services/medicamentoService';
import { inaladorService } from '@/services/inaladorService';
import { tratamentoAntimicrobianoService } from '@/services/tratamentoAntimicrobianoService';
import { PainelDetalheTratamento } from './AcompanhamentoAntimicrobiano';
import { prescricaoService } from '@/services/prescricaoService';
import { monitorizacaoService } from '@/services/monitorizacaoService';
import { hemocomponenteService } from '@/services/hemocomponenteService';
import { PrescricaoItemFormModal } from './PrescricaoItemFormModal';
import { PrescricaoViewModal } from './PrescricaoViewModal';
import { CartaAntimicrobianoViewModal } from './CartaAntimicrobianoViewModal';
import { FichaHemoterapiaViewModal } from './FichaHemoterapiaViewModal';
import { ReceituarioPsicotropicoViewModal } from './ReceituarioPsicotropicoViewModal';
import { ModeloPrescricaoSelectModal } from './ModeloPrescricaoSelectModal';
import { CriarModeloPrescricaoModal } from './CriarModeloPrescricaoModal';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';

interface NovaPrescricaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  internacao: Internacao;
  onSuccess: () => void;
  tipo?: TipoPrescricao;
  initialData?: {
    itens: any[];
    orientacoes_gerais: string;
  } | null;
}

type TabType =
  | 'MEDICACAO'
  | 'DIETA'
  | 'SORO'
  | 'PROCEDIMENTO'
  | 'EXAME'
  | 'MONITORIZACAO'
  | 'INALACAO'
  | 'HEMOTERAPIA';

interface ItemFonte {
  id: number;
  nome: string;
  tipo: TabType;
  modalidade?: ModalidadeInalacao;
  dosagens?: any[];
  vias_administracao?: any[];
  is_antimicrobiano?: boolean;
  is_psicotropico?: boolean;
  principios_ativos?: { id: number; nome: string }[];
}

interface AlertaBloqueioAlergia {
  titulo: string;
  itensBloqueados: {
    medicamentoNome: string;
    principiosConflitantes: {
      nome: string;
      gravidade: string;
      reacao?: string | null;
    }[];
  }[];
}

const TIPO_BADGE_CONFIG: Record<string, { label: string; colorPalette: string; icon: string }> = {
  MEDICACAO: {
    label: 'Medicação',
    colorPalette: 'brand',
    icon: 'healthicons:medicines',
  },
  DIETA: {
    label: 'Dieta',
    colorPalette: 'emerald',
    icon: 'lucide:utensils',
  },
  SORO: {
    label: 'Solução',
    colorPalette: 'brand',
    icon: 'mdi:iv-bag',
  },
  PROCEDIMENTO: {
    label: 'Procedimento',
    colorPalette: 'brand',
    icon: 'lucide:activity',
  },
  EXAME: {
    label: 'Exame',
    colorPalette: 'amber',
    icon: 'lucide:flask-conical',
  },
  MONITORIZACAO: {
    label: 'Monitorização',
    colorPalette: 'amber',
    icon: 'lucide:heart-pulse',
  },
  INALACAO: {
    label: 'Oxigenoterapia e Inalação',
    colorPalette: 'brand',
    icon: 'fa6-solid:mask-ventilator',
  },
  HEMOTERAPIA: {
    label: 'Hemoterapia',
    colorPalette: 'rose',
    icon: 'healthicons:blood-bag',
  },
};

function extrairMensagemErroPrescricao(error: unknown) {
  const fallback = 'Não foi possível salvar a prescrição. Verifique os dados e tente novamente.';
  const axiosError = error as {
    response?: {
      data?: {
        detail?: string | { msg?: string }[];
        message?: string;
      };
    };
    message?: string;
  };

  const detail = axiosError.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail)) {
    const mensagens = detail.map((item) => item?.msg).filter(Boolean);

    if (mensagens.length > 0) {
      return mensagens.join(' ');
    }
  }

  return axiosError.response?.data?.message || axiosError.message || fallback;
}

export function NovaPrescricaoModal({
  isOpen,
  onClose,
  internacao,
  onSuccess,
  tipo = TipoPrescricao.ATUAL,
  initialData,
}: NovaPrescricaoModalProps) {
  const [modalidadeInalacao, setModalidadeInalacao] = useState<ModalidadeInalacao | ''>('');
  const [activeTab, setActiveTab] = useState<TabType>('MEDICACAO');
  const [itensFonte, setItensFonte] = useState<ItemFonte[]>([]);
  const [loadingFonte, setLoadingFonte] = useState(false);
  const [buscaFonte, setBuscaFonte] = useState('');

  // Paginação da fonte
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 15;

  const [itensPrescricao, setItensPrescricao] = useState<any[]>([]);
  const [orientacoesGerais, setOrientacoesGerais] = useState('');
  const [loadingSalvar, setLoadingSalvar] = useState(false);
  const [loadingCopia, setLoadingCopia] = useState(false);
  const [prescricaoGerada, setPrescricaoGerada] = useState<Prescricao | null>(null);
  const [antiModalPresc, setAntiModalPresc] = useState<Prescricao | null>(null);
  const [hemoModalPresc, setHemoModalPresc] = useState<Prescricao | null>(null);
  const [psicotropicoModalPresc, setPsicotropicoModalPresc] = useState<Prescricao | null>(null);
  const [showAntiModalAfterView, setShowAntiModalAfterView] = useState(false);
  const [showHemoModalAfterView, setShowHemoModalAfterView] = useState(false);
  const [showPsicotropicoModalAfterView, setShowPsicotropicoModalAfterView] = useState(false);

  // Estados do Modal de Detalhes
  const [isItemFormOpen, setIsItemFormOpen] = useState(false);
  const [selectedItemFonte, setSelectedItemFonte] = useState<ItemFonte | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  // Estados dos Modais de Modelo
  const [showModeloSelect, setShowModeloSelect] = useState(false);
  const [showCriarModelo, setShowCriarModelo] = useState(false);

  // Estado de expansão de Carta e Liberações para continuações antimicrobianas
  const [cartasAbertas, setCartasAbertas] = useState<Record<number, boolean>>({});

  // Alergias ativas do paciente para bloqueio por princípio ativo
  const [alergiasPaciente, setAlergiasPaciente] = useState<PacienteAlergia[]>([]);
  const [alertaAlergiaBloqueio, setAlertaAlergiaBloqueio] = useState<AlertaBloqueioAlergia | null>(null);

  useEffect(() => {
    if (!isOpen || !internacao.paciente_id) return;
    let ativo = true;
    historicoSaudeService
      .obterResumo(internacao.paciente_id)
      .then((resumo) => {
        if (ativo) {
          setAlergiasPaciente((resumo.alergias || []).filter((a) => a.ativo));
        }
      })
      .catch(() => {
        // fallback para alergias já presentes no objeto internacao.paciente
        if (ativo && internacao.paciente?.alergias_ativas) {
          setAlergiasPaciente(
            internacao.paciente.alergias_ativas.map((a) => ({
              id: a.id,
              paciente_id: internacao.paciente_id,
              categoria: (a.categoria as PacienteAlergia['categoria']) || 'MEDICAMENTO',
              principio_ativo_id: a.principio_ativo_id ?? null,
              principio_ativo_nome: a.descricao,
              descricao: a.descricao,
              gravidade: (a.gravidade as PacienteAlergia['gravidade']) || 'LEVE',
              reacao: a.reacao ?? null,
              ativo: true,
              criado_em: '',
            })),
          );
        }
      });
    return () => {
      ativo = false;
    };
  }, [isOpen, internacao.paciente_id]);

  const alergiasPorPrincipioAtivo = useMemo(() => {
    const mapa = new Map<number, PacienteAlergia>();
    for (const alergia of alergiasPaciente) {
      if (alergia.ativo && alergia.principio_ativo_id) {
        mapa.set(Number(alergia.principio_ativo_id), alergia);
      }
    }
    return mapa;
  }, [alergiasPaciente]);

  const obterConflitosAlergia = (
    principiosAtivos?: { id: number; nome?: string }[] | number[],
  ) => {
    if (!principiosAtivos || principiosAtivos.length === 0 || alergiasPorPrincipioAtivo.size === 0) {
      return [];
    }
    const conflitos: { nome: string; gravidade: string; reacao?: string | null }[] = [];
    for (const pa of principiosAtivos) {
      const paId = typeof pa === 'number' ? pa : pa.id;
      const alergia = alergiasPorPrincipioAtivo.get(Number(paId));
      if (alergia) {
        const nome =
          (typeof pa === 'object' && pa.nome) ||
          alergia.principio_ativo_nome ||
          alergia.descricao;
        conflitos.push({
          nome,
          gravidade: alergia.gravidade,
          reacao: alergia.reacao,
        });
      }
    }
    return conflitos;
  };

  const toggleCarta = (tratamentoId: number) => {
    setCartasAbertas((prev) => ({ ...prev, [tratamentoId]: !prev[tratamentoId] }));
  };

  const getStatusPrescricao = () => {
    if (tipo === TipoPrescricao.EXTRA) {
      return {
        label: 'Prescrição Extra (Complementar)',
        description: internacao.status_prescricao === StatusPrescricao.VALIDA ? 'Esta prescrição será adicionada como um complemento à atual.' : 'É necessário registrar uma prescrição principal vigente antes da extra.',
        color: { base: 'brand.700', _dark: 'brand.300' },
        bg: { base: 'brand.50', _dark: 'brand.950/35' },
        borderColor: { base: 'brand.200', _dark: 'brand.800/60' },
        accentColor: { base: 'brand.600', _dark: 'brand.400' },
        icon: <Icon icon="lucide:plus-circle" width={16} height={16} />,
        desabilitarNova: internacao.status_prescricao !== StatusPrescricao.VALIDA,
      };
    }

    if (internacao.status_prescricao === StatusPrescricao.NAO_EXISTE) {
      return {
        label: 'Sem Prescrição Ativa',
        description: 'Não há registros de prescrição para esta internação.',
        color: { base: 'amber.700', _dark: 'amber.300' },
        bg: { base: 'amber.50', _dark: 'amber.950/30' },
        borderColor: { base: 'amber.200', _dark: 'amber.800/60' },
        accentColor: { base: 'amber.600', _dark: 'amber.400' },
        icon: <Icon icon="lucide:alert-circle" width={16} height={16} />,
      };
    }

    if (internacao.status_prescricao === StatusPrescricao.VALIDA) {
      return {
        label: 'Prescrição Válida',
        description: `Prescrição atual válida desde ${new Date(internacao.data_ultima_prescricao || '').toLocaleString('pt-BR')}.`,
        color: { base: 'emerald.700', _dark: 'emerald.300' },
        bg: { base: 'emerald.50', _dark: 'emerald.950/30' },
        borderColor: { base: 'emerald.200', _dark: 'emerald.800/60' },
        accentColor: { base: 'emerald.600', _dark: 'emerald.400' },
        icon: <Icon icon="lucide:check-circle-2" width={16} height={16} />,
        desabilitarNova: true,
      };
    }

    return {
      label: 'Prescrição Vencida',
      description: `A última prescrição foi realizada em ${new Date(internacao.data_ultima_prescricao || '').toLocaleString('pt-BR')}`,
      color: { base: 'rose.700', _dark: 'rose.300' },
      bg: { base: 'rose.50', _dark: 'rose.950/30' },
      borderColor: { base: 'rose.200', _dark: 'rose.800/60' },
      accentColor: { base: 'rose.600', _dark: 'rose.400' },
      icon: <Icon icon="lucide:clock" width={16} height={16} />,
    };
  };

  const status = getStatusPrescricao();

  useEffect(() => {
    if (isOpen && initialData) {
      const itensIniciais = (initialData.itens || []).filter(
        (item) => !item.cancelado && !item.tratamento_id && item.item_tipo !== ItemTipo.INTER_CONSULTA,
      );
      setItensPrescricao((atuais) => [
        ...itensIniciais,
        ...atuais.filter((item) => item.tratamento_id),
      ]);
      setOrientacoesGerais(initialData.orientacoes_gerais || '');
    } else if (isOpen && !initialData) {
      setItensPrescricao((atuais) => atuais.filter((item) => item.tratamento_id));
      setOrientacoesGerais('');
      if (tipo === TipoPrescricao.ATUAL && internacao.status_prescricao === StatusPrescricao.NAO_EXISTE) {
        setShowModeloSelect(true);
      }
    }
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen || tipo !== TipoPrescricao.ATUAL) return;
    let ativo = true;
    tratamentoAntimicrobianoService
      .listar(internacao.id)
      .then((tratamentos) => {
        if (!ativo) return;
        setItensPrescricao((atuais) => [
          ...atuais.filter((item) => !item.tratamento_id),
          ...tratamentos
            .filter((tratamento) => tratamento.continuar)
            .map((tratamento) => ({
              item_tipo: ItemTipo.MEDICACAO,
              item_nome: tratamento.nome,
              produto_id: tratamento.produto_id,
              tratamento_id: tratamento.id,
              detalhes_json: tratamento.carta,
              continuacao: tratamento,
            })),
        ]);
      })
      .catch(() => {
        if (ativo) toast.error('Não foi possível carregar as continuações antimicrobianas.');
      });
    return () => {
      ativo = false;
    };
  }, [isOpen, internacao.id, tipo]);

  const handleCopiarUltima = async () => {
    try {
      setLoadingCopia(true);
      const res = await prescricaoService.listar(internacao.id, 0, 1);

      if (res.dados.length === 0) {
        toast.error('Não há prescrições anteriores para copiar.');
        return;
      }

      const ultima = res.dados[0];

      const itensBloqueadosCopia: AlertaBloqueioAlergia['itensBloqueados'] = [];
      const itensFormatados = ultima.itens
        .filter((it) => !it.cancelado && !it.tratamento_id && it.item_tipo !== ItemTipo.INTER_CONSULTA)
        .filter((it: any) => {
          const conflitos = obterConflitosAlergia(it.principios_ativos_ids);
          if (conflitos.length > 0) {
            itensBloqueadosCopia.push({
              medicamentoNome: it.item_nome,
              principiosConflitantes: conflitos,
            });
            return false;
          }
          return true;
        })
        .map((it) => {
          const detalhes =
            typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;

          return {
            ...detalhes,
            detalhes_json: detalhes,
            item_nome: it.item_nome,
            item_tipo: it.item_tipo,
            produto_id: it.produto_id,
            exame_id: it.exame_id,
            procedimento_id: it.procedimento_id,
            monitorizacao_id: it.monitorizacao_id,
            especialidade_id: it.especialidade_id,
            inalador_id: it.inalador_id,
            hemocomponente_id: it.hemocomponente_id,
            fonte_id:
              it.produto_id ||
              it.exame_id ||
              it.procedimento_id ||
              it.monitorizacao_id ||
              it.inalador_id ||
              it.especialidade_id ||
              it.hemocomponente_id,
          };
        });

      setItensPrescricao((atuais) => [
        ...itensFormatados,
        ...atuais.filter((item) => item.tratamento_id),
      ]);
      setOrientacoesGerais(ultima.orientacoes_gerais || '');
      if (itensBloqueadosCopia.length > 0) {
        setAlertaAlergiaBloqueio({
          titulo: 'Itens removidos automaticamente por alergia do paciente',
          itensBloqueados: itensBloqueadosCopia,
        });
      }
      toast.success('Itens da última prescrição copiados!');
    } catch (error) {
      console.error('Erro ao copiar prescrição:', error);
      toast.error('Erro ao buscar última prescrição.');
    } finally {
      setLoadingCopia(false);
    }
  };

  useEffect(() => {
    setPagina(1);
  }, [activeTab, buscaFonte, modalidadeInalacao]);

  useEffect(() => {
    if (!isOpen) return;

    let ignorarResposta = false;
    carregarFonte(() => ignorarResposta);
    return () => {
      ignorarResposta = true;
    };
  }, [isOpen, activeTab, buscaFonte, pagina, modalidadeInalacao]);

  async function carregarFonte(ignorarResposta: () => boolean) {
    try {
      setLoadingFonte(true);
      let res: any;
      let itens: ItemFonte[] = [];
      const skip = (pagina - 1) * limit;
      switch (activeTab) {
        case 'MEDICACAO':
        case 'SORO': {
          const medicamentos = await medicamentoService.listar(
            skip,
            limit,
            undefined,
            buscaFonte,
            undefined,
            true,
            { is_solucao_base: activeTab === 'SORO' }
          );
          res = medicamentos;
          itens = medicamentos.dados.map((medicamento) => ({
            id: medicamento.produto_id,
            nome: medicamento.nome || medicamento.produto.nome,
            tipo: activeTab,
            dosagens: medicamento.dosagens,
            vias_administracao: medicamento.vias_administracao,
            is_antimicrobiano: medicamento.produto.is_antimicrobiano,
            is_psicotropico: medicamento.produto.is_psicotropico,
            principios_ativos: (medicamento.principios_ativos || []).map((pa) => ({
              id: pa.id,
              nome: pa.nome,
            })),
          }));
          break;
        }
        case 'DIETA': {
          const tipos = await dietaService.listarTipos(skip, limit, buscaFonte);
          res = tipos;
          itens = tipos.dados.map((tipo) => ({ id: tipo.id, nome: tipo.nome, tipo: 'DIETA' }));
          break;
        }
        case 'PROCEDIMENTO':
          res = await procedimentoService.listar(skip, limit, buscaFonte, undefined, true);
          itens = res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'PROCEDIMENTO' }));
          break;
        case 'EXAME':
          res = await exameService.listar(skip, limit, buscaFonte, true);
          itens = res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'EXAME' }));
          break;
        case 'MONITORIZACAO':
          res = await monitorizacaoService.listar(skip, limit, buscaFonte, true);
          itens = res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'MONITORIZACAO' }));
          break;
        case 'INALACAO':
          if (!modalidadeInalacao) { setItensFonte([]); setTotalRegistros(0); setTotalPaginas(1); return; }
          res = await inaladorService.listar(skip, limit, buscaFonte, true, undefined, modalidadeInalacao);
          itens = res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'INALACAO', modalidade: i.modalidade }));
          break;
        case 'HEMOTERAPIA':
          res = await hemocomponenteService.listar(skip, limit, {
            descricao: buscaFonte,
            ativo: true,
          });
          itens = res.dados.map((i: any) => ({ id: i.id, nome: i.descricao, tipo: 'HEMOTERAPIA' }));
          break;
      }
      if (ignorarResposta()) return;
      setItensFonte(itens);
      if (res) {
        setTotalPaginas(res.total_paginas || 1);
        setTotalRegistros(res.total || 0);
      }
    } catch (error) {
      if (!ignorarResposta()) {
        setItensFonte([]);
        setTotalPaginas(1);
        setTotalRegistros(0);
        console.error('Erro ao carregar fonte:', error);
      }
    } finally {
      if (!ignorarResposta()) setLoadingFonte(false);
    }
  }

  const handleAbrirDetalhes = (item: ItemFonte) => {
    if (status.desabilitarNova) {
      toast.error('Não é possível adicionar itens. Já existe uma prescrição válida.');
      return;
    }
    const conflitos = obterConflitosAlergia(item.principios_ativos);
    if (conflitos.length > 0) {
      setAlertaAlergiaBloqueio({
        titulo: 'Bloqueio por Alergia a Princípio Ativo',
        itensBloqueados: [
          {
            medicamentoNome: item.nome,
            principiosConflitantes: conflitos,
          },
        ],
      });
      toast.error(
        `Bloqueado: paciente alérgico a ${conflitos.map((c) => c.nome).join(', ')}.`,
      );
      return;
    }
    setSelectedItemFonte(item);
    setEditingIndex(null);
    setIsItemFormOpen(true);
  };

  const handleEditarItem = (index: number) => {
    if (status.desabilitarNova) {
      toast.error('Não é possível editar itens. Já existe uma prescrição válida.');
      return;
    }
    const item = itensPrescricao[index];
    if (item.tratamento_id) return;
    if (
      item.item_tipo === 'DIETA_ENTERAL' ||
      (item.item_tipo === 'DIETA' && !item.detalhes_json?.tipo_dieta_id)
    ) {
      toast.error('Substitua este item antigo por um tipo de dieta do catálogo.');
      return;
    }
    setEditingIndex(index);
    setSelectedItemFonte({
      id:
        item.detalhes_json?.tipo_dieta_id ||
        item.fonte_id ||
        item.hemocomponente_id ||
        item.produto_id ||
        item.exame_id ||
        item.procedimento_id ||
        item.monitorizacao_id ||
        item.inalador_id ||
        item.especialidade_id ||
        0,
      nome: item.item_nome || item.medicamento_nome,
      tipo: item.item_tipo || item.itemTipo,
      modalidade: item.detalhes_json?.modalidade,
      dosagens: item.dosagens_originais || [],
      vias_administracao: item.vias_administracao || [],
      is_antimicrobiano: item.detalhes_json?.is_antimicrobiano || item.is_antimicrobiano,
      is_psicotropico: item.detalhes_json?.is_psicotropico || item.is_psicotropico,
    });
    setIsItemFormOpen(true);
  };

  const getDetalhes = (item: any) => {
    if (!item.detalhes_json) return {};
    if (typeof item.detalhes_json === 'string') {
      try {
        return JSON.parse(item.detalhes_json);
      } catch {
        return {};
      }
    }
    return item.detalhes_json;
  };

  const formatItemInfo = (it: any) => {
    const d = getDetalhes(it);
    const tipoItem = it.item_tipo;

    let dose = d.dose || (d.dose_quantidade ? `${d.dose_quantidade} ${d.dose_unidade || ''}`.trim() : '');
    if (!dose && d.quantidade) dose = `${d.quantidade} UN ${d.volume ? `(${d.volume}mL)` : ''}`.trim();
    if (!dose && d.quantidade_exame) dose = `QTDE: ${d.quantidade_exame}`;
    if (dose === 'N/A') dose = '';

    let via = d.via || d.via_original || '';
    if (via === 'N/A') via = '';

    let freq = d.frequencia || d.frequencia_original || '';
    if (tipoItem === 'HEMOTERAPIA' && !freq) {
      freq = d.utilizar_frequencia || d.utilizarFrequencia ? d.frequencia_original || 'ACM' : 'Dose Única';
    }
    if (freq === 'N/A' || freq === 'ACM') freq = '';

    let obs = d.orientacao || d.orientacao_original || '';

    if (tipoItem === 'HEMOTERAPIA') {
      const extras = [];
      const tipoSang = d.tipo_sanguineo || d.tipoSanguineo;
      const nivUrg = d.nivel_urgencia || d.nivelUrgencia;
      if (tipoSang) extras.push(`TIPO: ${tipoSang}`);
      if (nivUrg) extras.push(`URG: ${nivUrg}`);
      const extraStr = extras.join(' | ');
      if (extraStr && !obs.toUpperCase().includes((tipoSang || '---').toUpperCase())) {
        obs = `${extraStr}${obs ? ` - ${obs}` : ''}`;
      }
    }

    if (tipoItem === 'INALACAO') return formatarTerapiaInalatoria(d);
    return { dose, via, freq, obs };
  };

  const handleConfirmarDetalhes = (detalhes: any) => {
    const itemAnterior = editingIndex !== null ? itensPrescricao[editingIndex] : {};

    const itemComVinculos: any = {
      ...itemAnterior,
      ...detalhes,
      item_nome:
        selectedItemFonte?.nome ||
        detalhes.item_nome ||
        detalhes.medicamento_nome ||
        itemAnterior.item_nome,
      item_tipo:
        selectedItemFonte?.tipo || detalhes.item_tipo || detalhes.itemTipo || itemAnterior.item_tipo,
      detalhes_json:
        selectedItemFonte?.tipo === 'DIETA'
          ? detalhes.detalhes_json
          : {
              ...(detalhes.detalhes_json || detalhes),
              is_antimicrobiano:
                selectedItemFonte?.is_antimicrobiano ||
                detalhes.is_antimicrobiano ||
                itemAnterior.is_antimicrobiano,
              is_psicotropico:
                selectedItemFonte?.is_psicotropico ||
                detalhes.is_psicotropico ||
                itemAnterior.is_psicotropico,
            },
      dosagens_originais: selectedItemFonte?.dosagens || itemAnterior.dosagens_originais,
      vias_administracao: selectedItemFonte?.vias_administracao || itemAnterior.vias_administracao,
      fonte_id: selectedItemFonte?.id || itemAnterior.fonte_id,
    };

    if (selectedItemFonte && selectedItemFonte.id > 0) {
      const id = selectedItemFonte.id;
      switch (selectedItemFonte.tipo) {
        case 'MEDICACAO':
        case 'SORO':
          itemComVinculos.produto_id = id;
          break;
        case 'EXAME':
          itemComVinculos.exame_id = id;
          break;
        case 'PROCEDIMENTO':
          itemComVinculos.procedimento_id = id;
          break;
        case 'MONITORIZACAO':
          itemComVinculos.monitorizacao_id = id;
          break;
        case 'INALACAO':
          itemComVinculos.inalador_id = id;
          break;
        case 'HEMOTERAPIA':
          itemComVinculos.hemocomponente_id = id;
          break;
      }
    }

    if (editingIndex !== null) {
      const novosItens = [...itensPrescricao];
      novosItens[editingIndex] = itemComVinculos;
      setItensPrescricao(novosItens);
      setEditingIndex(null);
    } else {
      setItensPrescricao([...itensPrescricao, itemComVinculos]);
    }
    setIsItemFormOpen(false);
    setSelectedItemFonte(null);
  };

  const handleRemoverItem = (index: number) => {
    if (status.desabilitarNova) {
      toast.error('Não é possível remover itens. Já existe uma prescrição válida.');
      return;
    }
    setItensPrescricao(itensPrescricao.filter((_, i) => i !== index));
  };

  const handleSalvar = () => {
    if (status.desabilitarNova) {
      toast.error('Já existe uma prescrição válida para este paciente.');
      return;
    }
    if (itensPrescricao.length === 0) {
      toast.error('Adicione pelo menos um item à prescrição.');
      return;
    }
    if (
      itensPrescricao.some(
        (item) =>
          item.item_tipo === 'DIETA_ENTERAL' ||
          (item.item_tipo === 'DIETA' && !item.detalhes_json?.tipo_dieta_id)
      )
    ) {
      toast.error('Substitua os itens antigos de dieta por tipos de dieta do catálogo.');
      return;
    }
    setIsConfirmModalOpen(true);
  };

  const executarSalvar = async () => {
    try {
      setLoadingSalvar(true);
      const itensAPI = itensPrescricao.map((it, index) => {
        const item: any = {
          item_tipo: it.item_tipo,
          ordem: index,
          produto_id: it.produto_id || null,
          tratamento_id: it.tratamento_id || null,
          dia_tratamento: it.continuacao?.dia || null,
          exame_id: it.exame_id || null,
          procedimento_id: it.procedimento_id || null,
          monitorizacao_id: it.monitorizacao_id || null,
          especialidade_id: it.especialidade_id || null,
          inalador_id: it.inalador_id || null,
          hemocomponente_id: it.hemocomponente_id || null,
          item_nome: it.item_nome || it.medicamento_nome || '',
          horario_inicio: it.horario_inicio || '',
          detalhes_json: it.detalhes_json || null,
        };
        return item;
      });

      const dados: PrescricaoCreate = {
        internacao_id: internacao.id,
        itens: itensAPI,
        orientacoes_gerais: orientacoesGerais,
        tipo: tipo,
      };

      const response = await prescricaoService.criar(internacao.id, dados);

      const itensParaChecar = response.itens || itensPrescricao;
      const temAntimicrobiano = itensParaChecar.some((it: any) => {
        const d = typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;
        return it.is_antimicrobiano || d?.is_antimicrobiano;
      });
      const temHemoterapia = itensParaChecar.some((it: any) => it.item_tipo === ItemTipo.HEMOTERAPIA);
      const temPsicotropico = itensParaChecar.some((it: any) => {
        const d = typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;
        return it.is_psicotropico || d?.is_psicotropico;
      });

      toast.success('Prescrição salva com sucesso!');
      onSuccess();
      setPrescricaoGerada(response);
      setShowAntiModalAfterView(temAntimicrobiano);
      setShowHemoModalAfterView(temHemoterapia);
      setShowPsicotropicoModalAfterView(temPsicotropico);
      setIsConfirmModalOpen(false);
    } catch (error) {
      console.error('Erro ao salvar prescrição:', error);
      toast.error(extrairMensagemErroPrescricao(error));
    } finally {
      setLoadingSalvar(false);
    }
  };

  const handleLimpar = () => {
    if (status.desabilitarNova) return;
    setItensPrescricao((atuais) => atuais.filter((item) => item.tratamento_id));
    setOrientacoesGerais('');
  };

  const handleSelecionarModelo = (modelo: any) => {
    const itensBloqueadosModelo: AlertaBloqueioAlergia['itensBloqueados'] = [];
    const itensFormatados = modelo.itens
      .filter((item: any) => item.item_tipo !== ItemTipo.INTER_CONSULTA)
      .filter((it: any) => {
        const conflitos = obterConflitosAlergia(it.principios_ativos_ids);
        if (conflitos.length > 0) {
          itensBloqueadosModelo.push({
            medicamentoNome: it.item_nome,
            principiosConflitantes: conflitos,
          });
          return false;
        }
        return true;
      })
      .map((it: any) => {
        const detalhes =
          typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;

        return {
          ...detalhes,
          detalhes_json: it.item_tipo === ItemTipo.MEDICACAO && detalhes
            ? { ...detalhes, receituario_psicotropico_confirmado: false }
            : detalhes,
          item_nome: it.item_nome,
          item_tipo: it.item_tipo,
          produto_id: it.produto_id,
          exame_id: it.exame_id,
          procedimento_id: it.procedimento_id,
          monitorizacao_id: it.monitorizacao_id,
          especialidade_id: it.especialidade_id,
          inalador_id: it.inalador_id,
          hemocomponente_id: it.hemocomponente_id,
          fonte_id:
            it.produto_id ||
            it.exame_id ||
            it.procedimento_id ||
            it.monitorizacao_id ||
            it.inalador_id ||
            it.especialidade_id ||
            it.hemocomponente_id,
        };
      });

    setItensPrescricao((atuais) => [
      ...itensFormatados,
      ...atuais.filter((item) => item.tratamento_id),
    ]);
    setOrientacoesGerais(modelo.orientacoes_gerais || '');
    setShowModeloSelect(false);
    if (itensBloqueadosModelo.length > 0) {
      setAlertaAlergiaBloqueio({
        titulo: `Itens do modelo "${modelo.nome}" bloqueados por alergia`,
        itensBloqueados: itensBloqueadosModelo,
      });
    }
    toast.success(`Modelo "${modelo.nome}" carregado com sucesso!`);
  };

  if (!isOpen) return null;

  const tabs: { id: TabType; label: string; icon: string }[] = [
    { id: 'MEDICACAO', label: 'Medicação', icon: 'healthicons:medicines' },
    { id: 'DIETA', label: 'Dieta', icon: 'lucide:utensils' },
    { id: 'SORO', label: 'Soluções', icon: 'mdi:iv-bag' },
    { id: 'PROCEDIMENTO', label: 'Procedimento', icon: 'lucide:activity' },
    { id: 'EXAME', label: 'Exame', icon: 'lucide:flask-conical' },
    { id: 'MONITORIZACAO', label: 'Monitorização', icon: 'lucide:heart-pulse' },
    { id: 'INALACAO', label: 'Oxigenoterapia e Inalação', icon: 'fa6-solid:mask-ventilator' },
    { id: 'HEMOTERAPIA', label: 'Hemoterapia', icon: 'healthicons:blood-bag' },
  ];

  // Contagem de itens já prescritos por categoria para feedback visual nas abas
  const contagemPorTipo = itensPrescricao.reduce<Record<string, number>>((acc, item) => {
    const t = item.item_tipo || 'MEDICACAO';
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  // Verifica se um item do catálogo já foi adicionado na prescrição atual
  const isItemJaAdicionado = (itemFonte: ItemFonte) => {
    return itensPrescricao.some((it) => {
      if (it.item_tipo !== itemFonte.tipo) return false;
      const idVinculo =
        it.detalhes_json?.tipo_dieta_id ||
        it.fonte_id ||
        it.produto_id ||
        it.exame_id ||
        it.procedimento_id ||
        it.monitorizacao_id ||
        it.inalador_id ||
        it.especialidade_id ||
        it.hemocomponente_id;
      return Number(idVinculo) === Number(itemFonte.id);
    });
  };

  if (prescricaoGerada) {
    return (
      <PrescricaoViewModal
        isOpen={true}
        onClose={() => {
          const currentPresc = prescricaoGerada;
          setPrescricaoGerada(null);
          if (showAntiModalAfterView) {
            setAntiModalPresc(currentPresc);
            setShowAntiModalAfterView(false);
          } else if (showHemoModalAfterView) {
            setHemoModalPresc(currentPresc);
            setShowHemoModalAfterView(false);
          } else if (showPsicotropicoModalAfterView) {
            setPsicotropicoModalPresc(currentPresc);
            setShowPsicotropicoModalAfterView(false);
          } else {
            onClose();
          }
        }}
        prescricao={prescricaoGerada}
        internacao={internacao}
      />
    );
  }

  if (antiModalPresc) {
    return (
      <CartaAntimicrobianoViewModal
        isOpen={true}
        onClose={() => {
          const currentPresc = antiModalPresc;
          setAntiModalPresc(null);
          if (showHemoModalAfterView) {
            setHemoModalPresc(currentPresc);
            setShowHemoModalAfterView(false);
          } else if (showPsicotropicoModalAfterView) {
            setPsicotropicoModalPresc(currentPresc);
            setShowPsicotropicoModalAfterView(false);
          } else {
            onClose();
          }
        }}
        prescricao={antiModalPresc}
        internacao={internacao}
      />
    );
  }

  if (hemoModalPresc) {
    return (
      <FichaHemoterapiaViewModal
        isOpen={true}
        onClose={() => {
          const currentPresc = hemoModalPresc;
          setHemoModalPresc(null);
          if (showPsicotropicoModalAfterView) {
            setPsicotropicoModalPresc(currentPresc);
            setShowPsicotropicoModalAfterView(false);
          } else {
            onClose();
          }
        }}
        prescricao={hemoModalPresc}
        internacao={internacao}
      />
    );
  }

  if (psicotropicoModalPresc) {
    return (
      <ReceituarioPsicotropicoViewModal
        isOpen={true}
        onClose={() => {
          setPsicotropicoModalPresc(null);
          onClose();
        }}
        prescricao={psicotropicoModalPresc}
        internacao={internacao}
      />
    );
  }

  const abaAtualLabel = tabs.find((t) => t.id === activeTab)?.label || 'Itens';

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={60}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={{ base: 2, sm: 4 }}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          color="fg.primary"
          rounded="md"
          shadow="xl"
          w="full"
          maxW="96vw"
          h="94vh"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        >
          {/* CABEÇALHO DO MODAL */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            wrap="wrap"
            align="center"
            justify="space-between"
            gap={4}
            flexShrink={0}
          >
            <Box minW={0}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={0.5}
              >
                ASSISTÊNCIA CLÍNICA • PRESCRIÇÃO MÉDICA
              </Text>
              <Flex wrap="wrap" align="center" gap={2.5}>
                <Heading
                  as="h2"
                  fontSize={{ base: 'xl', sm: '2xl' }}
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  lineHeight={1.15}
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Nova Prescrição Médica
                </Heading>
                <Badge
                  colorPalette={tipo === TipoPrescricao.EXTRA ? 'amber' : 'brand'}
                  variant="subtle"
                  px={2}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                >
                  {tipo === TipoPrescricao.EXTRA ? 'Prescrição Extra' : 'Prescrição Atual'}
                </Badge>
              </Flex>

              <Flex wrap="wrap" align="center" columnGap={4} rowGap={1} mt={1} fontSize="xs" color="fg.muted">
                <Text>
                  Paciente:{' '}
                  <Box as="strong" fontWeight="semibold" color="fg.primary">
                    {internacao.paciente?.nome}
                  </Box>
                </Text>
                <Text>
                  Ficha:{' '}
                  <Box as="strong" fontFamily="mono" fontWeight="700" color="fg.primary" fontVariantNumeric="tabular-nums">
                    #{internacao.num_ficha || internacao.id}
                  </Box>
                </Text>
                <Text>
                  Leito:{' '}
                  <Box as="strong" fontFamily="mono" fontWeight="700" color="fg.primary" fontVariantNumeric="tabular-nums">
                    {internacao.leito?.numero || 'N/I'}
                    {internacao.setor?.nome ? ` • ${internacao.setor.nome}` : ''}
                  </Box>
                </Text>
              </Flex>
            </Box>

            <Flex wrap="wrap" align="center" gap={2} ml="auto">
              <Button
                type="button"
                h="36px"
                variant="outline"
                onClick={() => setShowModeloSelect(true)}
                disabled={status.desabilitarNova}
                px={3.5}
                bg="bg.surface"
                _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                color="fg.secondary"
                fontSize="xs"
                fontWeight="semibold"
                rounded="sm"
                borderColor="border.subtle"
              >
                <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  <Icon icon="lucide:book-open" width={15} height={15} />
                </Box>
                Carregar Modelo
              </Button>

              {tipo === TipoPrescricao.EXTRA && (
                <Button
                  type="button"
                  h="36px"
                  variant="outline"
                  onClick={handleCopiarUltima}
                  disabled={loadingCopia}
                  px={3.5}
                  bg={{ base: 'amber.50', _dark: 'amber.950/30' }}
                  _hover={{ bg: { base: 'amber.100', _dark: 'amber.950/50' } }}
                  color={{ base: 'amber.700', _dark: 'amber.300' }}
                  fontSize="xs"
                  fontWeight="semibold"
                  rounded="sm"
                  borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
                >
                  {loadingCopia ? (
                    <Spinner size="xs" color={{ base: 'amber.600', _dark: 'amber.400' }} />
                  ) : (
                    <Icon icon="lucide:copy" width={14} height={14} />
                  )}
                  Copiar da Última
                </Button>
              )}

              <IconButton
                type="button"
                variant="ghost"
                onClick={onClose}
                aria-label="Fechar modal"
                h="30px"
                w="30px"
                minW="30px"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                rounded="sm"
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </Flex>
          </Flex>

          {/* BANNER DE STATUS DA PRESCRIÇÃO */}
          <Flex
            px={6}
            py={2}
            borderBottomWidth="1px"
            borderColor={status.borderColor}
            borderLeftWidth="3px"
            borderLeftColor={status.accentColor}
            bg={status.bg}
            color={status.color}
            align="center"
            gap={2.5}
            flexShrink={0}
          >
            <Box flexShrink={0}>{status.icon}</Box>
            <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'center' }} gap={{ base: 0.5, sm: 2.5 }} fontSize="xs">
              <Text fontFamily="mono" fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em">
                {status.label}
              </Text>
              <Box display={{ base: 'none', sm: 'block' }} w={1} h={1} rounded="full" bg="currentColor" opacity={0.4} />
              <Text fontWeight="medium" opacity={0.95} fontVariantNumeric="tabular-nums">
                {status.description}
              </Text>
            </Flex>
          </Flex>

          {/* BANNER DE ALERGIAS DO PACIENTE */}
          {alergiasPaciente.length > 0 && (
            <Flex
              px={6}
              py={2}
              borderBottomWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
              align="center"
              gap={2.5}
              flexShrink={0}
              flexWrap="wrap"
            >
              <HStack gap={1.5} flexShrink={0}>
                <Icon icon="lucide:shield-alert" width={15} height={15} />
                <Text fontFamily="mono" fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em">
                  Paciente Alérgico:
                </Text>
              </HStack>
              <Flex flexWrap="wrap" gap={1.5} align="center">
                {alergiasPaciente.map((a) => (
                  <Badge
                    key={a.id}
                    colorPalette="rose"
                    variant="solid"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    px={2}
                    py={0.5}
                    rounded="sm"
                    title={a.reacao ? `Reação: ${a.reacao}` : undefined}
                  >
                    {a.principio_ativo_nome || a.descricao} ({a.gravidade})
                  </Badge>
                ))}
              </Flex>
            </Flex>
          )}

          {/* BARRA DE CATEGORIAS (ABAS COM CONTADORES) */}
          <Box
            bg="bg.subtle"
            borderBottomWidth="1px"
            borderColor="border.subtle"
            px={6}
            overflowX="auto"
            flexShrink={0}
          >
            <HStack gap={1} minW="max-content">
              {tabs.map((tab, idx) => {
                const isAtiva = activeTab === tab.id;
                const qtdCategoria = contagemPorTipo[tab.id] || 0;
                const numeroAba = String(idx + 1).padStart(2, '0');

                return (
                  <chakra.button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    display="flex"
                    alignItems="center"
                    gap={1.5}
                    px={3}
                    py={2.5}
                    borderBottomWidth="2px"
                    borderBottomColor={isAtiva ? { base: 'brand.600', _dark: 'brand.400' } : 'transparent'}
                    color={isAtiva ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                    _hover={{ color: isAtiva ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.primary' }}
                    fontFamily="mono"
                    fontSize="11px"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    textTransform="uppercase"
                    cursor="pointer"
                    transition="all 0.15s"
                    bg="transparent"
                  >
                    <Icon icon={tab.icon} width={14} height={14} />
                    <Text as="span" opacity={0.6} fontVariantNumeric="tabular-nums">
                      {numeroAba} /
                    </Text>
                    <Text as="span">{tab.label}</Text>
                    {qtdCategoria > 0 && (
                      <Badge
                        px={1.5}
                        py={0.5}
                        rounded="sm"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                        colorPalette="brand"
                        variant={isAtiva ? 'solid' : 'subtle'}
                      >
                        {qtdCategoria}
                      </Badge>
                    )}
                  </chakra.button>
                );
              })}
            </HStack>
          </Box>

          {/* ÁREA PRINCIPAL DIVIDIDA: CATÁLOGO (ESQUERDA) + PRESCRIÇÃO (DIREITA) */}
          <Flex
            flex="1"
            direction={{ base: 'column', lg: 'row' }}
            minH={0}
            overflow="hidden"
            bg="bg.subtle"
          >
            {/* PAINEL ESQUERDO: CATÁLOGO DE ITENS */}
            <Flex
              direction="column"
              w={{ base: 'full', lg: '360px', xl: '390px' }}
              borderBottomWidth={{ base: '1px', lg: 0 }}
              borderRightWidth={{ base: 0, lg: '1px' }}
              borderColor="border.subtle"
              bg="bg.surface"
              flexShrink={0}
              maxH={{ base: '38vh', lg: 'none' }}
              minH={0}
            >
              <Stack p={3.5} borderBottomWidth="1px" borderColor="border.subtle" gap={2} bg="bg.subtle">
                {activeTab === 'INALACAO' && (
                  <Stack gap={2} mb={3}>
                    <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" textTransform="uppercase">Selecione a modalidade</Text>
                    <Flex gap={2} wrap="wrap">
                      {(['OXIGENOTERAPIA', 'NEBULIZACAO'] as const).map((modalidade) => (
                        <Button key={modalidade} type="button" size="sm" rounded="sm" variant={modalidadeInalacao === modalidade ? 'solid' : 'outline'} colorPalette="brand" aria-pressed={modalidadeInalacao === modalidade} onClick={() => { setItensFonte([]); setModalidadeInalacao(modalidade); setBuscaFonte(''); setPagina(1); }}>
                          {modalidade === 'OXIGENOTERAPIA' ? 'Oxigenoterapia — O₂' : 'Nebulização com medicamentos'}
                        </Button>
                      ))}
                    </Flex>
                    <Text fontSize="xs" color="fg.muted">Cadastre os dispositivos com a modalidade correspondente em Inaladores.</Text>
                  </Stack>
                )}
                <Flex align="center" justify="space-between">
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                  >
                    Catálogo de {abaAtualLabel}
                  </Text>
                  <Text fontSize="10px" fontFamily="mono" color="fg.muted" fontVariantNumeric="tabular-nums">
                    {totalRegistros} {totalRegistros === 1 ? 'disponível' : 'disponíveis'}
                  </Text>
                </Flex>

                <Box position="relative">
                  <Flex
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="lucide:search" width={15} height={15} />
                  </Flex>
                  <Input
                    type="text"
                    value={buscaFonte}
                    onChange={(e) => setBuscaFonte(e.target.value)}
                    placeholder={`Buscar em ${abaAtualLabel.toLowerCase()}...`}
                    h="38px"
                    pl={9}
                    pr={9}
                    fontSize="sm"
                    rounded="sm"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    _focus={{ borderColor: 'border.strong' }}
                  />
                  {buscaFonte && (
                    <IconButton
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => setBuscaFonte('')}
                      aria-label="Limpar busca"
                      position="absolute"
                      right={1.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      rounded="sm"
                    >
                      <Icon icon="lucide:x" width={14} height={14} />
                    </IconButton>
                  )}
                </Box>
              </Stack>

              <Box flex={1} minH={0} overflowY="auto" p={2.5}>
                {loadingFonte ? (
                  <VStack justify="center" h={44} gap={2} color="fg.muted">
                    <Spinner size="md" color={{ base: 'brand.600', _dark: 'brand.400' }} />
                    <Text fontSize="xs" fontFamily="mono">Buscando itens...</Text>
                  </VStack>
                ) : itensFonte.length === 0 ? (
                  <VStack justify="center" h={44} color="fg.muted" textAlign="center" p={4} gap={1}>
                    <Box opacity={0.4} mb={1}>
                      <Icon icon="lucide:search-x" width={28} height={28} />
                    </Box>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Nenhum item encontrado
                    </Text>
                    <Text fontSize="11px" color="fg.muted">
                      Tente outro termo ou mude a categoria acima.
                    </Text>
                  </VStack>
                ) : (
                  <Stack gap={1}>
                    {itensFonte.map((item, idx) => {
                      const jaAdicionado = isItemJaAdicionado(item);
                      const conflitosAlergia = obterConflitosAlergia(item.principios_ativos);
                      const bloqueadoPorAlergia = conflitosAlergia.length > 0;

                      return (
                        <chakra.button
                          key={`${item.id}-${idx}`}
                          type="button"
                          onClick={() => handleAbrirDetalhes(item)}
                          disabled={status.desabilitarNova}
                          w="full"
                          textAlign="left"
                          px={3}
                          py={2.5}
                          rounded="sm"
                          borderWidth="1px"
                          borderLeftWidth={bloqueadoPorAlergia || (jaAdicionado && !status.desabilitarNova) ? '3px' : '1px'}
                          display="flex"
                          alignItems="center"
                          justifyContent="space-between"
                          gap={2}
                          transition="all 0.15s"
                          opacity={status.desabilitarNova ? 0.5 : 1}
                          cursor={status.desabilitarNova ? 'not-allowed' : 'pointer'}
                          bg={
                            bloqueadoPorAlergia
                              ? { base: 'rose.50', _dark: 'rose.950/30' }
                              : jaAdicionado && !status.desabilitarNova
                              ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                              : 'transparent'
                          }
                          borderColor={
                            bloqueadoPorAlergia
                              ? { base: 'rose.200', _dark: 'rose.800/60' }
                              : jaAdicionado && !status.desabilitarNova
                              ? { base: 'brand.200', _dark: 'brand.800/60' }
                              : 'transparent'
                          }
                          borderLeftColor={
                            bloqueadoPorAlergia
                              ? { base: 'rose.600', _dark: 'rose.400' }
                              : jaAdicionado && !status.desabilitarNova
                              ? { base: 'brand.600', _dark: 'brand.400' }
                              : 'transparent'
                          }
                          _hover={
                            status.desabilitarNova
                              ? undefined
                              : bloqueadoPorAlergia
                              ? { bg: { base: 'rose.100', _dark: 'rose.950/50' } }
                              : jaAdicionado
                              ? { bg: { base: 'brand.50', _dark: 'brand.950/50' } }
                              : {
                                  bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
                                  borderColor: 'border.subtle',
                                }
                          }
                        >
                          <Box minW={0} flex="1">
                            <Text
                              fontSize="xs"
                              fontWeight="semibold"
                              color={bloqueadoPorAlergia ? { base: 'rose.700', _dark: 'rose.300' } : 'fg.primary'}
                              truncate
                            >
                              {item.nome}
                            </Text>
                            {(bloqueadoPorAlergia || item.is_antimicrobiano || item.is_psicotropico || jaAdicionado) && (
                              <Flex wrap="wrap" align="center" gap={1} mt={1}>
                                {bloqueadoPorAlergia && (
                                  <Badge
                                    colorPalette="rose"
                                    variant="solid"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    px={1.5}
                                    py={0.5}
                                    rounded="sm"
                                  >
                                    <HStack gap={1}>
                                      <Icon icon="lucide:shield-alert" width={10} height={10} />
                                      <Text as="span">
                                        Alergia: {conflitosAlergia.map((c) => c.nome).join(', ')}
                                      </Text>
                                    </HStack>
                                  </Badge>
                                )}
                                {jaAdicionado && (
                                  <Badge
                                    colorPalette="brand"
                                    variant="subtle"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    px={1.5}
                                    py={0.5}
                                    rounded="sm"
                                  >
                                    <HStack gap={1}>
                                      <Icon icon="lucide:check" width={10} height={10} />
                                      <Text as="span">Na prescrição</Text>
                                    </HStack>
                                  </Badge>
                                )}
                                {item.is_antimicrobiano && (
                                  <Badge
                                    colorPalette="amber"
                                    variant="subtle"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    px={1.5}
                                    py={0.5}
                                    rounded="sm"
                                  >
                                    Antimicrobiano
                                  </Badge>
                                )}
                                {item.is_psicotropico && (
                                  <Badge
                                    colorPalette="rose"
                                    variant="subtle"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    px={1.5}
                                    py={0.5}
                                    rounded="sm"
                                  >
                                    Psicotrópico
                                  </Badge>
                                )}
                              </Flex>
                            )}
                          </Box>

                          {!status.desabilitarNova && (
                            <Flex
                              w={7}
                              h={7}
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={
                                bloqueadoPorAlergia
                                  ? { base: 'rose.200', _dark: 'rose.800/60' }
                                  : 'border.subtle'
                              }
                              bg={
                                bloqueadoPorAlergia
                                  ? { base: 'rose.100', _dark: 'rose.950/50' }
                                  : 'bg.subtle'
                              }
                              color={bloqueadoPorAlergia ? { base: 'rose.600', _dark: 'rose.400' } : 'fg.muted'}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon icon={bloqueadoPorAlergia ? 'lucide:ban' : 'lucide:plus'} width={15} height={15} />
                            </Flex>
                          )}
                        </chakra.button>
                      );
                    })}
                  </Stack>
                )}
              </Box>

              <Box
                px={3.5}
                py={2.5}
                borderTopWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                flexShrink={0}
              >
                <Pagination
                  paginaAtual={pagina}
                  totalPaginas={totalPaginas}
                  totalRegistros={totalRegistros}
                  onPageChange={setPagina}
                />
              </Box>
            </Flex>

            {/* PAINEL DIREITO: TABELA DE ITENS PRESCRITOS + OBSERVAÇÕES GERAIS */}
            <Flex flex="1" direction="column" minW={0} minH={0} overflow="hidden">
              <Box flex={1} minH={0} overflow="auto" p={{ base: 4, sm: 5 }}>
                <Flex
                  direction="column"
                  bg="bg.surface"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  overflow="hidden"
                >
                  {/* Barra de título da tabela de itens prescritos */}
                  <Flex
                    px={5}
                    py={3.5}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    wrap="wrap"
                    align="center"
                    justify="space-between"
                    gap={2}
                    bg="bg.subtle"
                  >
                    <HStack gap={2.5}>
                      <Heading
                        as="h3"
                        fontSize="md"
                        fontWeight="700"
                        letterSpacing="-0.02em"
                        color="fg.primary"
                        style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                      >
                        Itens da Prescrição
                      </Heading>
                      <Badge
                        colorPalette="brand"
                        variant="subtle"
                        px={2}
                        py={0.5}
                        rounded="sm"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                      >
                        <HStack gap={1.5}>
                          <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                          <Text as="span">
                            {itensPrescricao.length} {itensPrescricao.length === 1 ? 'item' : 'itens'}
                          </Text>
                        </HStack>
                      </Badge>
                    </HStack>
                    {itensPrescricao.length > 0 && !status.desabilitarNova && (
                      <HStack gap={1.5} fontSize="11px" fontFamily="mono" color="fg.muted">
                        <Icon icon="lucide:mouse-pointer-click" width={13} height={13} />
                        <Text>Clique em um item para editar sua posologia</Text>
                      </HStack>
                    )}
                  </Flex>

                  <Box overflowX="auto">
                    <Table.Root size="sm" w="full" minW="720px">
                      <Table.Header>
                        <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                          <Table.ColumnHeader
                            px={4}
                            py={2.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.1em"
                            color="fg.muted"
                            w={12}
                            textAlign="center"
                          >
                            #
                          </Table.ColumnHeader>
                          <Table.ColumnHeader
                            px={4}
                            py={2.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.1em"
                            color="fg.muted"
                          >
                            Item Prescrito
                          </Table.ColumnHeader>
                          <Table.ColumnHeader
                            px={4}
                            py={2.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.1em"
                            color="fg.muted"
                            w={36}
                          >
                            Dosagem
                          </Table.ColumnHeader>
                          <Table.ColumnHeader
                            px={4}
                            py={2.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.1em"
                            color="fg.muted"
                            w={40}
                          >
                            Frequência / Via
                          </Table.ColumnHeader>
                          <Table.ColumnHeader
                            px={4}
                            py={2.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.1em"
                            color="fg.muted"
                            w={24}
                            textAlign="center"
                          >
                            Qtde
                          </Table.ColumnHeader>
                          <Table.ColumnHeader
                            px={4}
                            py={2.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.1em"
                            color="fg.muted"
                          >
                            Observações
                          </Table.ColumnHeader>
                          <Table.ColumnHeader
                            px={4}
                            py={2.5}
                            textAlign="center"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.1em"
                            color="fg.muted"
                            w={24}
                          >
                            Ações
                          </Table.ColumnHeader>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {itensPrescricao.length === 0 ? (
                          <Table.Row>
                            <Table.Cell colSpan={7} px={5} py={16} textAlign="center">
                              <VStack justify="center" maxW="xs" mx="auto" gap={1.5}>
                                <Flex
                                  w={11}
                                  h={11}
                                  rounded="sm"
                                  bg="bg.subtle"
                                  borderWidth="1px"
                                  borderColor="border.subtle"
                                  color="fg.muted"
                                  align="center"
                                  justify="center"
                                  mb={1.5}
                                >
                                  <Icon icon="lucide:clipboard-plus" width={22} height={22} />
                                </Flex>
                                <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                                  A prescrição ainda está vazia
                                </Text>
                                <Text fontSize="xs" color="fg.muted">
                                  Selecione medicamentos, dietas, exames ou cuidados no catálogo ao lado para adicioná-los.
                                </Text>
                              </VStack>
                            </Table.Cell>
                          </Table.Row>
                        ) : (
                          itensPrescricao.map((item, index) => {
                            const { dose, via, freq, obs } = formatItemInfo(item);
                            const detalhes = getDetalhes(item);
                            const tipoConfig =
                              TIPO_BADGE_CONFIG[item.item_tipo] || TIPO_BADGE_CONFIG.MEDICACAO;
                            const isAntimicrobiano =
                              !!item.tratamento_id ||
                              item.is_antimicrobiano ||
                              detalhes?.is_antimicrobiano;
                            const isPsicotropico = item.is_psicotropico || detalhes?.is_psicotropico;
                            const cartaAberta = item.tratamento_id
                              ? !!cartasAbertas[item.tratamento_id]
                              : false;

                            return (
                              <Fragment key={`${item.tratamento_id || 'novo'}-${index}`}>
                                <Table.Row
                                  onClick={() => handleEditarItem(index)}
                                  cursor={status.desabilitarNova || item.tratamento_id ? 'default' : 'pointer'}
                                  borderBottomWidth="1px"
                                  borderColor="border.subtle"
                                  _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                                  transition="background 0.15s"
                                >
                                  <Table.Cell
                                    px={4}
                                    py={3}
                                    textAlign="center"
                                    fontSize="11px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    color="fg.muted"
                                    fontVariantNumeric="tabular-nums"
                                  >
                                    {index + 1}
                                  </Table.Cell>

                                  <Table.Cell px={4} py={3}>
                                    <Flex wrap="wrap" align="center" gap={1.5}>
                                      <Badge
                                        colorPalette={tipoConfig.colorPalette}
                                        variant="subtle"
                                        px={2}
                                        py={0.5}
                                        rounded="sm"
                                        fontSize="10px"
                                        fontFamily="mono"
                                        fontWeight="700"
                                      >
                                        <HStack gap={1}>
                                          <Icon icon={tipoConfig.icon} width={11} height={11} />
                                          <Text as="span">{tipoConfig.label}</Text>
                                        </HStack>
                                      </Badge>
                                      <Text as="span" fontSize="sm" fontWeight="semibold" color="fg.primary">
                                        {item.item_nome || item.medicamento_nome}
                                      </Text>
                                      {isAntimicrobiano && (
                                        <Badge
                                          colorPalette="amber"
                                          variant="subtle"
                                          px={2}
                                          py={0.5}
                                          rounded="sm"
                                          fontSize="10px"
                                          fontFamily="mono"
                                          fontWeight="700"
                                        >
                                          Antimicrobiano
                                        </Badge>
                                      )}
                                      {isPsicotropico && (
                                        <Badge
                                          colorPalette="rose"
                                          variant="subtle"
                                          px={2}
                                          py={0.5}
                                          rounded="sm"
                                          fontSize="10px"
                                          fontFamily="mono"
                                          fontWeight="700"
                                        >
                                          Psicotrópico
                                        </Badge>
                                      )}
                                    </Flex>

                                    {item.continuacao && (
                                      <Flex
                                        mt={1.5}
                                        wrap="wrap"
                                        align="center"
                                        gap={2}
                                        onClick={(event) => event.stopPropagation()}
                                      >
                                        <Text
                                          fontSize="11px"
                                          fontFamily="mono"
                                          fontWeight="600"
                                          fontVariantNumeric="tabular-nums"
                                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                                        >
                                          Continuação · D{item.continuacao.dia} de{' '}
                                          {item.continuacao.duracao} · {item.continuacao.profissional}
                                        </Text>
                                        {item.tratamento_id && (
                                          <Button
                                            type="button"
                                            size="2xs"
                                            variant="outline"
                                            aria-expanded={cartaAberta}
                                            onClick={() => toggleCarta(item.tratamento_id)}
                                            px={2.5}
                                            py={0.5}
                                            rounded="sm"
                                            fontSize="10px"
                                            fontFamily="mono"
                                            fontWeight="700"
                                            bg={
                                              cartaAberta
                                                ? { base: 'amber.100', _dark: 'amber.950/50' }
                                                : { base: 'amber.50', _dark: 'amber.950/30' }
                                            }
                                            color={{ base: 'amber.700', _dark: 'amber.300' }}
                                            borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
                                          >
                                            <Icon icon="lucide:file-check-2" width={13} height={13} />
                                            Carta e liberações
                                            <Icon
                                              icon={cartaAberta ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                                              width={13}
                                              height={13}
                                            />
                                          </Button>
                                        )}
                                      </Flex>
                                    )}
                                  </Table.Cell>

                                  <Table.Cell
                                    px={4}
                                    py={3}
                                    fontSize="xs"
                                    fontFamily="mono"
                                    fontWeight="600"
                                    fontVariantNumeric="tabular-nums"
                                    color="fg.secondary"
                                  >
                                    {dose || <Box as="span" color="fg.muted">—</Box>}
                                  </Table.Cell>

                                  <Table.Cell px={4} py={3} fontSize="xs" fontWeight="medium" color="fg.secondary">
                                    {[freq, via].filter(Boolean).join(' • ') || (
                                      <Box as="span" color="fg.muted">—</Box>
                                    )}
                                  </Table.Cell>

                                  <Table.Cell
                                    px={4}
                                    py={3}
                                    textAlign="center"
                                    fontSize="xs"
                                    fontFamily="mono"
                                    fontWeight="600"
                                    color="fg.secondary"
                                    fontVariantNumeric="tabular-nums"
                                  >
                                    {detalhes.quantidade || detalhes.quantidade_exame || '—'}
                                  </Table.Cell>

                                  <Table.Cell px={4} py={3} fontSize="xs" color="fg.muted" maxW="220px">
                                    <Text lineClamp={2}>{obs || '—'}</Text>
                                  </Table.Cell>

                                  <Table.Cell
                                    px={4}
                                    py={3}
                                    textAlign="center"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <HStack justify="center" gap={1}>
                                      {!item.tratamento_id && !status.desabilitarNova && (
                                        <IconButton
                                          type="button"
                                          h="30px"
                                          w="30px"
                                          minW="30px"
                                          variant="ghost"
                                          onClick={() => handleEditarItem(index)}
                                          title="Editar item"
                                          aria-label="Editar item"
                                          color="fg.muted"
                                          _hover={{
                                            color: { base: 'brand.600', _dark: 'brand.400' },
                                            bg: { base: 'brand.50', _dark: 'brand.950/35' },
                                          }}
                                          rounded="sm"
                                        >
                                          <Icon icon="lucide:pencil" width={15} height={15} />
                                        </IconButton>
                                      )}
                                      <IconButton
                                        type="button"
                                        h="30px"
                                        w="30px"
                                        minW="30px"
                                        variant="ghost"
                                        onClick={() => handleRemoverItem(index)}
                                        disabled={status.desabilitarNova || !!item.tratamento_id}
                                        title={
                                          item.tratamento_id
                                            ? 'Antimicrobiano em continuação (suspenda pela Carta e liberações)'
                                            : 'Remover item'
                                        }
                                        aria-label="Remover item"
                                        color="fg.muted"
                                        _hover={{
                                          color: { base: 'rose.600', _dark: 'rose.400' },
                                          bg: { base: 'rose.50', _dark: 'rose.950/35' },
                                        }}
                                        rounded="sm"
                                      >
                                        <Icon icon="lucide:trash-2" width={15} height={15} />
                                      </IconButton>
                                    </HStack>
                                  </Table.Cell>
                                </Table.Row>

                                {item.tratamento_id && cartaAberta && (
                                  <Table.Row bg="bg.subtle">
                                    <Table.Cell colSpan={7} px={5} pb={4} pt={1}>
                                      <PainelDetalheTratamento
                                        id={item.tratamento_id}
                                        podeSuspender
                                        onSuspenso={() =>
                                          setItensPrescricao((atuais) =>
                                            atuais.filter(
                                              (atual) => atual.tratamento_id !== item.tratamento_id
                                            )
                                          )
                                        }
                                      />
                                    </Table.Cell>
                                  </Table.Row>
                                )}
                              </Fragment>
                            );
                          })
                        )}
                      </Table.Body>
                    </Table.Root>
                  </Box>
                </Flex>
              </Box>

              {/* RODAPÉ: OBSERVAÇÕES GERAIS E AÇÕES FINAIS */}
              <Box
                px={6}
                py={4}
                bg="bg.subtle"
                borderTopWidth="1px"
                borderColor="border.subtle"
                flexShrink={0}
              >
                <Flex direction={{ base: 'column', lg: 'row' }} align={{ lg: 'flex-end' }} gap={4}>
                  <Box flex="1">
                    <Text
                      as="label"
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      textTransform="uppercase"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      mb={1.5}
                    >
                      Observações Gerais / Condutas Complementares
                    </Text>
                    <Textarea
                      rows={2}
                      value={orientacoesGerais}
                      onChange={(e) => setOrientacoesGerais(e.target.value)}
                      disabled={status.desabilitarNova}
                      px={3}
                      py={2}
                      fontSize="sm"
                      rounded="sm"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _focus={{ borderColor: 'border.strong' }}
                      resize="none"
                      placeholder="Digite orientações adicionais para a equipe de enfermagem e multiprofissional..."
                    />
                  </Box>

                  <Flex wrap="wrap" align="center" justify="flex-end" gap={2} flexShrink={0}>
                    <Button
                      type="button"
                      h="36px"
                      variant="outline"
                      onClick={handleLimpar}
                      disabled={status.desabilitarNova || itensPrescricao.length === 0}
                      px={4}
                      bg="bg.surface"
                      borderColor="border.subtle"
                      color="fg.secondary"
                      _hover={{
                        bg: { base: 'rose.50', _dark: 'rose.950/30' },
                        borderColor: { base: 'rose.200', _dark: 'rose.800/60' },
                        color: { base: 'rose.600', _dark: 'rose.400' },
                      }}
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="semibold"
                    >
                      <Icon icon="lucide:eraser" width={15} height={15} />
                      Limpar
                    </Button>

                    <Button
                      type="button"
                      h="36px"
                      variant="outline"
                      onClick={() => setShowCriarModelo(true)}
                      disabled={itensPrescricao.length === 0 || status.desabilitarNova}
                      px={4}
                      bg="bg.surface"
                      _hover={{ bg: 'bg.surface', borderColor: 'border.strong', color: 'fg.primary' }}
                      color="fg.secondary"
                      borderColor="border.subtle"
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="semibold"
                    >
                      <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        <Icon icon="lucide:bookmark-plus" width={15} height={15} />
                      </Box>
                      Criar Modelo
                    </Button>

                    <Button
                      type="button"
                      h="36px"
                      onClick={handleSalvar}
                      disabled={loadingSalvar || itensPrescricao.length === 0 || status.desabilitarNova}
                      px={5}
                      bg={{ base: 'brand.600', _dark: 'brand.500' }}
                      _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                      color="white"
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="semibold"
                    >
                      {loadingSalvar ? (
                        <Spinner size="xs" color="white" />
                      ) : (
                        <Icon icon="lucide:save" width={15} height={15} />
                      )}
                      Gravar Prescrição
                    </Button>
                  </Flex>
                </Flex>
              </Box>
            </Flex>
          </Flex>
        </Flex>
      </Flex>

      {isItemFormOpen && selectedItemFonte && (
        <PrescricaoItemFormModal
          isOpen={isItemFormOpen}
          onClose={() => {
            setIsItemFormOpen(false);
            setEditingIndex(null);
            setSelectedItemFonte(null);
          }}
          onConfirm={handleConfirmarDetalhes}
          modalidadeInalacao={selectedItemFonte.modalidade}
          itemNome={selectedItemFonte.nome}
          itemTipo={selectedItemFonte.tipo}
          tipoDietaId={selectedItemFonte.tipo === 'DIETA' ? selectedItemFonte.id : undefined}
          produtoMedicacaoId={selectedItemFonte.tipo === 'MEDICACAO' ? selectedItemFonte.id : undefined}
          dosagens={selectedItemFonte.dosagens}
          viasAdministracao={selectedItemFonte.vias_administracao}
          is_antimicrobiano={selectedItemFonte.is_antimicrobiano}
          is_psicotropico={selectedItemFonte.is_psicotropico}
          initialData={editingIndex !== null ? itensPrescricao[editingIndex] : null}
        />
      )}

      <InfoModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirmar Prescrição"
        onConfirm={executarSalvar}
        isLoading={loadingSalvar}
        confirmText="Sim, Gravar"
        cancelText="Voltar"
      >
        <Text>
          Tem certeza que deseja gravar esta prescrição para o paciente{' '}
          <Box as="strong">{internacao.paciente?.nome}</Box>?
        </Text>
        <Text fontSize="xs" color="fg.muted" mt={2}>
          Esta ação irá gerar o aprazamento e disponibilizar os itens para a equipe de enfermagem.
        </Text>
      </InfoModal>

      <ModeloPrescricaoSelectModal
        isOpen={showModeloSelect}
        onClose={() => setShowModeloSelect(false)}
        onSelect={handleSelecionarModelo}
        onSkip={() => setShowModeloSelect(false)}
      />

      <CriarModeloPrescricaoModal
        isOpen={showCriarModelo}
        onClose={() => setShowCriarModelo(false)}
        onSuccess={() => {
          toast.success('Modelo criado com sucesso! Você pode encontrá-lo na página de modelos.');
        }}
        itens={itensPrescricao}
        orientacoesGerais={orientacoesGerais}
      />

      {alertaAlergiaBloqueio && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={120}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          p={4}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Flex
            direction="column"
            bg="bg.surface"
            color="fg.primary"
            rounded="md"
            shadow="xl"
            w="full"
            maxW="lg"
            maxH="90vh"
            overflow="hidden"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'rose.600', _dark: 'rose.400' }}
          >
            <Flex
              px={6}
              py={4}
              bg="bg.surface"
              borderBottomWidth="1px"
              borderColor="border.subtle"
              align="flex-start"
              justify="space-between"
              gap={3}
            >
              <Box>
                <HStack gap={1.5} color={{ base: 'rose.600', _dark: 'rose.400' }} mb={0.5}>
                  <Icon icon="lucide:shield-alert" width={13} height={13} />
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.18em"
                    textTransform="uppercase"
                  >
                    SEGURANÇA DO PACIENTE • ALERGIA
                  </Text>
                </HStack>
                <Heading
                  as="h3"
                  fontSize="lg"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  {alertaAlergiaBloqueio.titulo}
                </Heading>
                <Text fontSize="xs" color={{ base: 'rose.600', _dark: 'rose.400' }} mt={0.5}>
                  Inclusão impedida por segurança do paciente
                </Text>
              </Box>
              <IconButton
                type="button"
                h="30px"
                w="30px"
                minW="30px"
                variant="ghost"
                aria-label="Fechar alerta"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                onClick={() => setAlertaAlergiaBloqueio(null)}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </Flex>

            <Box flex={1} minH={0} px={6} py={5} maxH="60vh" overflowY="auto">
              <Stack gap={3}>
                <Text fontSize="sm" color="fg.secondary">
                  O paciente <Box as="strong" color="fg.primary">{internacao.paciente?.nome}</Box> possui alergia ativa registrada ao princípio ativo vinculado ao(s) medicamento(s) abaixo:
                </Text>

                {alertaAlergiaBloqueio.itensBloqueados.map((item, idx) => (
                  <Box
                    key={`${item.medicamentoNome}-${idx}`}
                    p={3.5}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                    bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
                  >
                    <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                      {item.medicamentoNome}
                    </Text>
                    <Stack gap={1.5} mt={2}>
                      {item.principiosConflitantes.map((pa, pIdx) => (
                        <Flex key={`${pa.nome}-${pIdx}`} align="flex-start" gap={2} fontSize="xs">
                          <Badge
                            colorPalette="rose"
                            variant="solid"
                            rounded="sm"
                            px={1.5}
                            py={0.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            flexShrink={0}
                          >
                            {pa.gravidade}
                          </Badge>
                          <Box>
                            <Text fontWeight="semibold" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                              Princípio ativo: {pa.nome}
                            </Text>
                            {pa.reacao && (
                              <Text color="fg.muted" mt={0.5}>
                                Reação registrada: {pa.reacao}
                              </Text>
                            )}
                          </Box>
                        </Flex>
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Box>

            <Flex
              px={6}
              py={3.5}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              justify="flex-end"
            >
              <Button
                type="button"
                h="36px"
                rounded="sm"
                px={5}
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'rose.600', _dark: 'rose.500' }}
                color="white"
                _hover={{ bg: { base: 'rose.700', _dark: 'rose.400' } }}
                onClick={() => setAlertaAlergiaBloqueio(null)}
              >
                Entendido
              </Button>
            </Flex>
          </Flex>
        </Flex>
      )}
    </>
  );
}
