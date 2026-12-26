'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  NativeSelect,
  Stack,
  Table,
  Text,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { ProntuarioDadosCadastraisTab } from '@/components/prontuario/ProntuarioDadosCadastraisTab';
import { HistoricoAltasInternacao } from '@/components/prontuario/HistoricoAltasInternacao';
import {
  ProntuarioRegistroDetalheModal,
  type ProntuarioDetalheSelection,
} from '@/components/prontuario/ProntuarioRegistroDetalheModal';
import { prontuarioService } from '@/services/prontuarioService';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type {
  ProntuarioAbaId,
  ProntuarioFiltros,
  ProntuarioRegistro,
  ProntuarioRegistroTipo,
  ProntuarioResumo,
} from '@/types/assistencial/prontuario';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCPF, maskCartaoSUS, maskTelefone } from '@/utils/masks';

const LIMITE = 15;
const ABAS_INTERNACAO = new Set<ProntuarioAbaId>(['prescricoes', 'evolucoes', 'interconsultas', 'sinais_vitais', 'hemoterapia']);

const dataHoraFmt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

const moedaFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const ABA_ICONS: Record<ProntuarioAbaId, string> = {
  dados: 'lucide:user-round',
  atendimentos: 'lucide:stethoscope',
  exames: 'lucide:flask-conical',
  agendamentos: 'lucide:calendar-clock',
  internacoes: 'lucide:bed-double',
  prescricoes: 'lucide:pill',
  evolucoes: 'lucide:file-text',
  interconsultas: 'lucide:message-square-share',
  sinais_vitais: 'lucide:heart-pulse',
  hemoterapia: 'lucide:droplet',
  pacotes: 'lucide:layers',
};

const COLUNAS_POR_ABA: Record<ProntuarioRegistroTipo, string[]> = {
  atendimentos: ['Data', 'Ficha', 'Especialidade / Procedimentos', 'Profissional', 'Status', 'Ações'],
  exames: ['Data', 'Ficha', 'Exame / Tipo', 'Profissional', 'Status', 'Ações'],
  agendamentos: ['Data / Hora', 'Tipo', 'Especialidade / Exame', 'Profissional', 'Status', 'Observações'],
  internacoes: ['Data Internação', 'Ficha', 'Enfermaria / Leito', 'Profissional', 'Status / Alta', 'Ações'],
  prescricoes: ['Data', 'ID da prescrição', 'Enfermaria / Leito', 'Profissional', 'Especialidade', 'Status', 'Ações'],
  evolucoes: ['Data', 'ID da evolução', 'Tipo', 'Profissional', 'Resumo', 'Ações'],
  interconsultas: ['Data', 'Especialidade', 'Solicitante / Respondente', 'Prioridade / Status', 'Ações'],
  sinais_vitais: ['Data / Hora', 'PA / PAM', 'FC / FR', 'Temp / SpO2', 'Glicemia / Dor', 'Profissional'],
  hemoterapia: ['Data', 'Pedido', 'Tipo Sanguíneo', 'Hemocomponentes', 'Solicitante', 'Status'],
  pacotes: ['Data', 'Pacote / Especialidade', 'Sessões', 'Valor', 'Status'],
};

const ORDENACAO_POR_ABA: Record<ProntuarioRegistroTipo, (string | null)[]> = {
  atendimentos: ['data', 'ficha', 'especialidade', 'profissional', 'status', null],
  exames: ['data', 'ficha', 'exame', 'profissional', 'status', null],
  agendamentos: ['data', 'tipo', 'especialidade', 'profissional', 'status', 'descricao'],
  internacoes: ['data', 'ficha', 'local', 'profissional', 'status', null],
  prescricoes: ['data', 'id', 'local', 'profissional', 'especialidade', 'status', null],
  evolucoes: ['data', 'id', 'tipo', 'profissional', 'descricao', null],
  interconsultas: ['data', 'especialidade', 'profissional', 'status', null],
  sinais_vitais: ['data', 'pa', 'frequencia', 'temperatura', 'glicemia', 'profissional'],
  hemoterapia: ['data', 'pedido', 'tipo_sanguineo', 'itens', 'profissional', 'status'],
  pacotes: ['data', 'pacote', 'sessoes', 'valor', 'status'],
};
const ABAS_ESPECIALIDADE = new Set<ProntuarioAbaId>(['atendimentos', 'exames', 'agendamentos', 'internacoes', 'prescricoes', 'evolucoes', 'interconsultas', 'pacotes']);
const ABAS_FICHA = new Set<ProntuarioAbaId>(['atendimentos', 'exames', 'internacoes']);

function formatarDataCurta(dataStr?: string | null) {
  if (!dataStr) return '—';
  const [ano, mes, dia] = dataStr.split('T')[0].split('-');
  if (!ano || !mes || !dia) return dataStr;
  return `${dia}/${mes}/${ano}`;
}

function formatarDataHora(dataStr?: string | null) {
  if (!dataStr) return '—';
  const d = new Date(dataStr);
  return Number.isNaN(d.getTime()) ? dataStr : dataHoraFmt.format(d);
}

function calcularIdade(dataStr?: string | null) {
  if (!dataStr) return null;
  const [ano, mes, dia] = dataStr.split('T')[0].split('-').map(Number);
  if (!ano || !mes || !dia) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const m = hoje.getMonth() + 1 - mes;
  if (m < 0 || (m === 0 && hoje.getDate() < dia)) idade--;
  return idade >= 0 ? `${idade} anos` : null;
}

function getStatusPalette(status?: string | null): { bg: string; color: string } {
  const s = (status || '').toUpperCase();
  if (s.includes('CANCELAD') || s.includes('RECUSAD') || s.includes('INATIVO') || s.includes('OBITO')) {
    return { bg: 'rose.500/12', color: 'rose.600' };
  }
  if (
    s.includes('CONCLUID') ||
    s.includes('FINALIZAD') ||
    s.includes('ATIVO') ||
    s.includes('ATIVA') ||
    s.includes('ATENDID') ||
    s.includes('LAUDADO') ||
    s.includes('CONFIRMADO')
  ) {
    return { bg: 'emerald.500/12', color: 'emerald.600' };
  }
  if (s.includes('PENDENT') || s.includes('AGUARDAND') || s.includes('ABERT') || s.includes('AGENDAD')) {
    return { bg: 'amber.500/12', color: 'amber.700' };
  }
  return { bg: 'brand.500/12', color: 'brand.600' };
}

function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return <Text color="fg.muted">—</Text>;
  const { bg, color } = getStatusPalette(status);
  return (
    <Badge
      px={2.5}
      py={0.5}
      rounded="sm"
      fontFamily="mono" fontVariantNumeric="tabular-nums"
      fontSize="10px"
      fontWeight="semibold"
      bg={bg}
      color={color}
      textTransform="none"
    >
      {status.replaceAll('_', ' ')}
    </Badge>
  );
}

function ProntuarioPacienteConteudo() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pacienteId = Number(params?.id);

  const [resumo, setResumo] = useState<ProntuarioResumo | null>(null);
  const [loadingResumo, setLoadingResumo] = useState(true);
  const [erroResumo, setErroResumo] = useState('');

  const [abaAtiva, setAbaAtiva] = useState<ProntuarioAbaId>('dados');
  const [internacaoSelecionada, setInternacaoSelecionada] = useState<ProntuarioRegistro | null>(null);
  const [pagina, setPagina] = useState(1);
  const [filtrosEdicao, setFiltrosEdicao] = useState<ProntuarioFiltros>({});
  const [filtros, setFiltros] = useState<ProntuarioFiltros>({});
  const { ordering, setOrdering, toggleSort } = useTableSort(undefined, () => { setPagina(1); setRegistros(null); setLoadingRegistros(true); });
  function limparFiltros() {
    setFiltrosEdicao({});
    setFiltros({});
    setOrdering(undefined);
    setPagina(1);
    setRegistros(null);
  }
  const [registros, setRegistros] = useState<PaginatedResponse<ProntuarioRegistro> | null>(null);
  const [loadingRegistros, setLoadingRegistros] = useState(false);
  const [erroRegistros, setErroRegistros] = useState('');

  const [detalheSelecionado, setDetalheSelecionado] = useState<ProntuarioDetalheSelection | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setInternacaoSelecionada(null);
    setDetalheSelecionado(null);
    setRegistros(null);
    setAbaAtiva('dados');
    limparFiltros();
    setPagina(1);
  }, [pacienteId]);

  const carregarResumo = useCallback(async (signal?: AbortSignal) => {
    if (!Number.isFinite(pacienteId) || pacienteId <= 0) {
      setErroResumo('Identificador de paciente inválido.');
      setLoadingResumo(false);
      return;
    }

    setLoadingResumo(true);
    setErroResumo('');
    try {
      const data = await prontuarioService.obterResumo(pacienteId, signal);
      if (!signal?.aborted) setResumo(data);
    } catch (error) {
      if (!signal?.aborted) {
        setErroResumo(getApiErrorMessage(error, 'Não foi possível carregar o prontuário do paciente.'));
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingResumo(false);
      }
    }
  }, [pacienteId]);

  useEffect(() => {
    const controller = new AbortController();
    void carregarResumo(controller.signal);
    return () => controller.abort();
  }, [carregarResumo, refreshKey]);

  useEffect(() => {
    if (abaAtiva === 'dados' || !resumo || (ABAS_INTERNACAO.has(abaAtiva) && !internacaoSelecionada)) {
      setRegistros(null);
      setErroRegistros('');
      setLoadingRegistros(false);
      return;
    }

    const controller = new AbortController();
    setLoadingRegistros(true);
    setRegistros(null);
    setErroRegistros('');

    void prontuarioService
      .listarRegistros(resumo.paciente.id, abaAtiva, pagina, LIMITE, controller.signal, ABAS_INTERNACAO.has(abaAtiva) ? internacaoSelecionada?.id : undefined, { ...filtros, ordering })
      .then((data) => {
        if (!controller.signal.aborted) {
          setRegistros(data);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErroRegistros(getApiErrorMessage(error, 'Não foi possível carregar os registros desta aba.'));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingRegistros(false);
        }
      });

    return () => controller.abort();
  }, [abaAtiva, pagina, resumo, refreshKey, internacaoSelecionada, filtros, ordering]);

  const selecionarAba = (novaAba: ProntuarioAbaId) => {
    if (ABAS_INTERNACAO.has(novaAba) && !internacaoSelecionada) novaAba = 'internacoes';
    if (novaAba !== abaAtiva) {
      limparFiltros();
      setRegistros(null);
      setLoadingRegistros(novaAba !== 'dados');
      setDetalheSelecionado(null);
      setAbaAtiva(novaAba);
      setPagina(1);
    }
  };

  const copiarCPF = (cpf?: string) => {
    if (!cpf) return;
    void navigator.clipboard.writeText(maskCPF(cpf)).then(() => toast.success('CPF copiado para a área de transferência')).catch(() => toast.error('Não foi possível copiar o CPF.'));
  };

  const renderLinhaRegistro = (tipo: ProntuarioRegistroTipo, r: ProntuarioRegistro) => {
    switch (tipo) {
      case 'atendimentos':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.especialidade || 'Atendimento Ambulatorial'}
              </Text>
              {r.procedimentos && r.procedimentos.length > 0 && (
                <Text fontSize="2xs" color="fg.muted" mt={0.5} lineClamp={1}>
                  {r.procedimentos.join(', ')}
                </Text>
              )}
              {r.cid && (
                <Text fontSize="2xs" color="fg.muted" mt={0.5} lineClamp={1}>
                  CID: {r.cid}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Stack gap={1} align="flex-start">
                <StatusBadge status={r.status} />
                {r.desfecho && (
                  <Text fontSize="2xs" color="fg.muted">
                    {r.desfecho.replaceAll('_', ' ')}
                  </Text>
                )}
              </Stack>
            </Table.Cell>
            <Table.Cell px={5} py={3.5} textAlign="right">
              <Button
                type="button"
                variant="subtle"
                colorPalette="brand"
                size="xs"
                rounded="sm"
                px={2.5}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={13} height={13} />
                Ver detalhes
              </Button>
            </Table.Cell>
          </Table.Row>
        );

      case 'exames':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.exame || 'Exame'}
              </Text>
              <Text fontSize="2xs" color="fg.muted">
                {[r.tipo_exame, r.modalidade].filter(Boolean).join(' • ') || '—'}
              </Text>
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <StatusBadge status={r.status} />
            </Table.Cell>
            <Table.Cell px={5} py={3.5} textAlign="right">
              <HStack justify="flex-end" gap={1.5}>
                <Button
                  type="button"
                  variant="subtle"
                  colorPalette="brand"
                  size="xs"
                  rounded="sm"
                  px={2.5}
                  fontSize="xs"
                  fontWeight="semibold"
                  cursor="pointer"
                  onClick={() => setDetalheSelecionado({ tipo, registro: r, modo: 'ficha' })}
                >
                  <Icon icon="lucide:file-text" width={13} height={13} />
                  Ficha
                </Button>
                {r.tem_laudo && r.laudo_id && (
                  <Button
                    type="button"
                    variant="subtle"
                    colorPalette="emerald"
                    size="xs"
                    rounded="sm"
                    px={2.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    cursor="pointer"
                    onClick={() => setDetalheSelecionado({ tipo, registro: r, modo: 'laudo' })}
                  >
                    <Icon icon="lucide:file-check-2" width={13} height={13} />
                    Laudo
                  </Button>
                )}
              </HStack>
            </Table.Cell>
          </Table.Row>
        );

      case 'agendamentos':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Badge px={2} py={0.5} rounded="md" fontSize="2xs" fontWeight="semibold" bg="bg.subtle" color="fg.secondary">
                {(r.tipo || 'CONSULTA').replaceAll('_', ' ')}
              </Badge>
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.especialidade || '—'}
              </Text>
              {r.exame && (
                <Text fontSize="2xs" color="fg.muted">
                  Exame: {r.exame}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <StatusBadge status={r.status} />
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.muted" maxW="xs">
              <Text lineClamp={2}>{r.descricao || '—'}</Text>
            </Table.Cell>
          </Table.Row>
        );

      case 'internacoes':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.setor || '—'}
              </Text>
              {r.leito && (
                <Text fontSize="2xs" color="fg.muted">
                  Leito {r.leito}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Stack gap={1} align="flex-start">
                <StatusBadge status={r.status} />
                {r.data_alta && (
                  <Text fontSize="2xs" color="fg.muted">
                    Alta: {formatarDataCurta(r.data_alta)}
                  </Text>
                )}
              </Stack>
            </Table.Cell>
            <Table.Cell px={5} py={3.5} textAlign="right">
              <HStack justify="flex-end" gap={2}>
              <Button size="xs" rounded="sm" colorPalette="brand" onClick={() => {
                setLoadingRegistros(true);
                limparFiltros();
                setInternacaoSelecionada(r);
                setDetalheSelecionado(null);
                setRegistros(null);
                setPagina(1);
                setAbaAtiva(resumo?.abas.find((aba) => ABAS_INTERNACAO.has(aba.id))?.id || 'internacoes');
              }}><Icon icon="lucide:folder-open" width={14} height={14} />Abrir internação</Button>
              <Button
                type="button"
                variant="subtle"
                colorPalette="brand"
                size="xs"
                rounded="sm"
                px={2.5}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={13} height={13} />
                Ver detalhes
              </Button>
              </HStack>
            </Table.Cell>
          </Table.Row>
        );

      case 'prescricoes':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" fontWeight="semibold">
              {r.id}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.setor || '—'}
              </Text>
              {r.leito && (
                <Text fontSize="2xs" color="fg.muted">
                  Leito {r.leito}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">{r.especialidades?.join(', ') || '—'}</Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <StatusBadge status={r.status} />
            </Table.Cell>
            <Table.Cell px={5} py={3.5} textAlign="right">
              <Button
                type="button"
                variant="subtle"
                colorPalette="brand"
                size="xs"
                rounded="sm"
                px={2.5}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={13} height={13} />
                Ver detalhes
              </Button>
            </Table.Cell>
          </Table.Row>
        );

      case 'evolucoes':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" fontWeight="semibold">
              {r.id}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <StatusBadge status={r.tipo || r.status} />
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.muted" maxW="sm">
              <Text lineClamp={2}>{r.descricao || '—'}</Text>
            </Table.Cell>
            <Table.Cell px={5} py={3.5} textAlign="right">
              <Button
                type="button"
                variant="subtle"
                colorPalette="brand"
                size="xs"
                rounded="sm"
                px={2.5}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={13} height={13} />
                Ver detalhes
              </Button>
            </Table.Cell>
          </Table.Row>
        );

      case 'interconsultas':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.primary">
              {r.especialidade || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" color="fg.secondary">
                {r.profissional || '—'}
              </Text>
              {r.profissional_respondente && (
                <Text fontSize="2xs" color="fg.muted">
                  Resp.: {r.profissional_respondente}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <HStack gap={1.5}>
                {r.prioridade && (
                  <Badge px={2} py={0.5} rounded="md" fontSize="2xs" bg="bg.subtle" color="fg.secondary">
                    {r.prioridade}
                  </Badge>
                )}
                <StatusBadge status={r.status} />
              </HStack>
            </Table.Cell>
            <Table.Cell px={5} py={3.5} textAlign="right">
              <Button
                type="button"
                variant="subtle"
                colorPalette="brand"
                size="xs"
                rounded="sm"
                px={2.5}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={13} height={13} />
                Ver detalhes
              </Button>
            </Table.Cell>
          </Table.Row>
        );

      case 'sinais_vitais':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {r.pas ?? '—'}/{r.pad ?? '—'} mmHg
              {r.pam != null && (
                <Text fontSize="2xs" color="fg.muted">
                  PAM {r.pam}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {r.frequencia_cardiaca ?? '—'} bpm / {r.frequencia_respiratoria ?? '—'} irpm
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {r.temperatura ?? '—'} °C / {r.saturacao_o2 ?? '—'}%
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {r.glicemia ?? '—'} mg/dL • Dor {r.escala_dor ?? '—'}/10
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
          </Table.Row>
        );

      case 'hemoterapia':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" fontWeight="semibold">
              {r.ficha || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Badge
                px={2.5}
                py={0.5}
                rounded="sm"
                fontSize="xs"
                fontWeight="bold"
                bg="rose.500/12"
                color="rose.600"
              >
                {r.tipo_sanguineo || '—'}
              </Badge>
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.primary">
              {r.itens && r.itens.length > 0 ? r.itens.join(', ') : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.profissional || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <StatusBadge status={r.status} />
            </Table.Cell>
          </Table.Row>
        );

      case 'pacotes':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataCurta(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.pacote || 'Pacote'}
              </Text>
              {r.especialidade && (
                <Text fontSize="2xs" color="fg.muted">
                  {r.especialidade}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.secondary">
              {r.sessoes_restantes ?? 0} restantes de {r.sessoes_totais ?? 0}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="semibold" fontFamily="mono" fontVariantNumeric="tabular-nums">
              {r.valor_final != null ? moedaFmt.format(r.valor_final) : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <StatusBadge status={r.status} />
            </Table.Cell>
          </Table.Row>
        );
    }
  };

  if (loadingResumo || (resumo && resumo.paciente.id !== pacienteId && !erroResumo)) {
    return <Box h="calc(100vh - 5.5rem)" minH={0} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="md" p={6}>
      <TableSkeleton rows={8} cols={5} />
    </Box>;
  }

  if (erroResumo || !resumo) {
    return (
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        align="center"
        justify="center"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="md"
        p={8}
        textAlign="center"
        gap={3}
      >
        <Flex
          w={12}
          h={12}
          rounded="md"
          bg={{ base: 'red.50', _dark: 'rose.950/40' }}
          color={{ base: 'rose.600', _dark: 'rose.400' }}
          align="center"
          justify="center"
        >
          <Icon icon="lucide:alert-triangle" width={24} height={24} />
        </Flex>
        <Heading as="h1" fontSize="xl" fontWeight="700" color="fg.primary" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>
          Não foi possível abrir o prontuário
        </Heading>
        <Text fontSize="xs" color="fg.muted" maxW="md">
          {erroResumo || 'Paciente não encontrado.'}
        </Text>
        <HStack gap={2} mt={2}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            h="38px"
            px={3.5}
            rounded="sm"
            fontSize="xs"
            fontWeight="semibold"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            cursor="pointer"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            onClick={() => router.push('/pacientes')}
          >
            <Icon icon="lucide:arrow-left" width={15} height={15} />
            Voltar para Pacientes
          </Button>
          <Button
            type="button"
            size="sm"
            colorPalette="brand"
            bg="brand.600"
            color="white"
            h="38px"
            px={4}
            rounded="sm"
            fontSize="xs"
            fontWeight="semibold"
            shadow="xs"
            cursor="pointer"
            _hover={{ bg: 'brand.700' }}
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            Tentar novamente
          </Button>
        </HStack>
      </Flex>
    );
  }

  const { paciente, abas } = resumo;
  const idade = calcularIdade(paciente.data_nascimento);
  const abasGerais = abas.filter((aba) => !ABAS_INTERNACAO.has(aba.id));
  const abasClinicas = abas.filter((aba) => ABAS_INTERNACAO.has(aba.id));
  const naInternacao = abaAtiva === 'internacoes' || ABAS_INTERNACAO.has(abaAtiva);
  const colunasAtuais = abaAtiva !== 'dados' ? COLUNAS_POR_ABA[abaAtiva] : [];
  const tituloAtual = abaAtiva === 'dados' ? 'Dados cadastrais' : abas.find((aba) => aba.id === abaAtiva)?.titulo;

  const botaoAba = (id: ProntuarioAbaId, titulo: string, indice: number, total?: number) => {
    const ativa = id === 'internacoes' ? naInternacao : abaAtiva === id;
    return <chakra.button key={id} type="button" aria-pressed={ativa} onClick={() => { if (id === 'internacoes') setInternacaoSelecionada(null); selecionarAba(id); }}
      display="inline-flex" alignItems="center" gap={2} px={4} py={3} whiteSpace="nowrap" flexShrink={0}
      borderBottomWidth="2px" borderColor={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'transparent'}
      color={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'} cursor="pointer"
      _hover={{ bg: 'bg.muted', color: 'fg.primary' }} fontFamily="mono" fontSize="11px" fontWeight="700" letterSpacing="0.04em">
      <Icon icon={ABA_ICONS[id]} width={15} height={15} />{String(indice).padStart(2, '0')} / {titulo.toUpperCase()}
      {total !== undefined && <Badge rounded="sm" fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="10px" bg="bg.muted" color="fg.secondary">{total}</Badge>}
    </chakra.button>;
  };

  return (
    <Flex as="main" direction="column" h="calc(100vh - 5.5rem)" minH={0} bg="bg.surface" color="fg.primary"
      borderWidth="1px" borderColor="border.subtle" rounded="md" overflow="hidden"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
      <Box as="header" px={{ base: 5, md: 7 }} py={4} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
        <Flex justify="space-between" align="flex-start" gap={4} wrap="wrap">
          <Box minW={0}>
            <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.18em" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={1}>PRONTUÁRIO DO PACIENTE / MEDDOCS</Text>
            <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} fontWeight="700" letterSpacing="-0.02em" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>{paciente.nome}</Heading>
            <Flex mt={2} gap={4} wrap="wrap" fontSize="xs" color="fg.secondary">
              <Text fontFamily="mono" fontVariantNumeric="tabular-nums">Prontuário {paciente.numero_prontuario}</Text>
              <Text>{formatarDataCurta(paciente.data_nascimento)}{idade ? ` · ${idade}` : ''}</Text>
              {paciente.cpf && <chakra.button type="button" onClick={() => copiarCPF(paciente.cpf)} title="Copiar CPF" cursor="pointer" fontFamily="mono" fontVariantNumeric="tabular-nums">CPF {maskCPF(paciente.cpf)}</chakra.button>}
              {paciente.cartao_sus && <Text fontFamily="mono" fontVariantNumeric="tabular-nums">SUS {maskCartaoSUS(paciente.cartao_sus)}</Text>}
              {paciente.telefone && <Text fontFamily="mono" fontVariantNumeric="tabular-nums">{maskTelefone(paciente.telefone)}</Text>}
            </Flex>
          </Box>
          <HStack gap={2}>
            <Button variant="outline" h="36px" rounded="sm" fontSize="xs" onClick={() => setRefreshKey((k) => k + 1)}><Icon icon="lucide:refresh-cw" width={14} height={14} />Atualizar</Button>
            <Button variant="outline" h="36px" rounded="sm" fontSize="xs" onClick={() => router.push('/pacientes')}><Icon icon="lucide:arrow-left" width={14} height={14} />Pacientes</Button>
          </HStack>
        </Flex>
      </Box>
      <Flex as="nav" aria-label="Seções do prontuário" bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle" px={{ base: 1, md: 3 }} overflowX="auto" flexShrink={0}>
        {botaoAba('dados', 'Cadastro', 1)}
        {abasGerais.map((aba, indice) => botaoAba(aba.id, aba.titulo, indice + 2, aba.total))}
      </Flex>
      {naInternacao && <Box flexShrink={0} borderBottomWidth="1px" borderColor="border.subtle">
        {internacaoSelecionada ? <>
          <Flex px={{ base: 5, md: 7 }} py={4} gap={4} justify="space-between" align="center" wrap="wrap" bg={{ base: 'brand.50/70', _dark: 'brand.950/35' }} borderLeftWidth="3px" borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}>
            <Box>
              <Text fontFamily="mono" fontSize="10px" color="fg.muted" fontWeight="700" mb={1}>INTERNAÇÃO SELECIONADA</Text>
              <HStack gap={3} wrap="wrap"><Text fontFamily="mono" fontWeight="700" fontSize="sm" fontVariantNumeric="tabular-nums">Ficha {internacaoSelecionada.ficha}</Text><StatusBadge status={internacaoSelecionada.status} /></HStack>
              <Text fontSize="xs" color="fg.secondary" mt={1}>{formatarDataHora(internacaoSelecionada.data)}{internacaoSelecionada.data_alta ? ` até ${formatarDataHora(internacaoSelecionada.data_alta)}` : ''} · {[internacaoSelecionada.setor, internacaoSelecionada.leito ? `Leito ${internacaoSelecionada.leito}` : null].filter(Boolean).join(' / ') || 'Local não informado'}</Text>
            </Box>
            <HStack gap={2} wrap="wrap">
              <Button variant="outline" size="xs" rounded="sm" onClick={() => setDetalheSelecionado({ tipo: 'internacoes', registro: internacaoSelecionada })}>Dados da internação</Button>
              <Button variant="outline" size="xs" rounded="sm" onClick={() => { setInternacaoSelecionada(null); setDetalheSelecionado(null); selecionarAba('internacoes'); setRegistros(null); setPagina(1); }}>Trocar internação</Button>
            </HStack>
          </Flex>
          <HistoricoAltasInternacao key={internacaoSelecionada.id} internacaoId={internacaoSelecionada.id} refreshKey={refreshKey} />
          <Flex as="nav" aria-label="Registros da internação selecionada" overflowX="auto" bg="bg.subtle" px={3}>
            {abasClinicas.map((aba, indice) => botaoAba(aba.id, aba.titulo, indice + 1))}
          </Flex>
        </> : <Box px={{ base: 5, md: 7 }} py={4} bg="bg.subtle">
          <Heading as="h2" fontSize="lg" fontWeight="700" style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}>Histórico de internações</Heading>
          <Text fontSize="xs" color="fg.muted" mt={1}>Selecione uma internação para consultar suas prescrições, evoluções, interconsultas, sinais vitais e hemoterapia.</Text>
        </Box>}
      </Box>}
      {abaAtiva === 'dados' ? <ProntuarioDadosCadastraisTab paciente={paciente} abas={abasGerais} onSelecionarAba={selecionarAba} /> : <Flex as="section" flex={1} minH={0} direction="column">
        <Flex px={{ base: 5, md: 7 }} py={3} justify="space-between" gap={3} borderBottomWidth="1px" borderColor="border.subtle" align="center">
          <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase">{tituloAtual}</Text>
          <Text fontFamily="mono" fontSize="10px" fontVariantNumeric="tabular-nums" color="fg.muted">{loadingRegistros ? 'Carregando…' : registros ? `${registros.total} registro(s)` : ''}</Text>
        </Flex>
        <chakra.form onSubmit={(event) => {
          event.preventDefault();
          if (filtrosEdicao.data_inicio && filtrosEdicao.data_fim && filtrosEdicao.data_inicio > filtrosEdicao.data_fim) { toast.error('A data final deve ser igual ou posterior à data inicial.'); return; }
          setFiltros({ ...filtrosEdicao }); setRegistros(null); setLoadingRegistros(true); setPagina(1);
        }} bg="bg.subtle" px={{ base: 5, md: 7 }} py={3} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
          <Flex gap={3} align="flex-end" wrap="wrap">
            <Box><chakra.label htmlFor="prontuario-data-inicio" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1}>DATA INICIAL</chakra.label><Input id="prontuario-data-inicio" type="date" h="36px" rounded="sm" bg="bg.surface" borderColor="border.subtle" value={filtrosEdicao.data_inicio || ''} onChange={(e) => setFiltrosEdicao({ ...filtrosEdicao, data_inicio: e.target.value })} /></Box>
            <Box><chakra.label htmlFor="prontuario-data-fim" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1}>DATA FINAL</chakra.label><Input id="prontuario-data-fim" type="date" h="36px" rounded="sm" bg="bg.surface" borderColor="border.subtle" min={filtrosEdicao.data_inicio || undefined} value={filtrosEdicao.data_fim || ''} onChange={(e) => setFiltrosEdicao({ ...filtrosEdicao, data_fim: e.target.value })} /></Box>
            {ABAS_FICHA.has(abaAtiva) && <Box w="150px"><chakra.label htmlFor="prontuario-ficha" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1}>Nº DA FICHA</chakra.label><Input id="prontuario-ficha" placeholder="Número da ficha" maxLength={40} h="36px" rounded="sm" bg="bg.surface" borderColor="border.subtle" value={filtrosEdicao.ficha || ''} onChange={(e) => setFiltrosEdicao({ ...filtrosEdicao, ficha: e.target.value })} /></Box>}
            {ABAS_ESPECIALIDADE.has(abaAtiva) && <Box w={{ base: 'full', md: '210px' }}><chakra.label htmlFor="prontuario-especialidade" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1}>ESPECIALIDADE</chakra.label><NativeSelect.Root><NativeSelect.Field id="prontuario-especialidade" h="36px" rounded="sm" bg="bg.surface" borderColor="border.subtle" value={filtrosEdicao.especialidade_id || ''} onChange={(e) => setFiltrosEdicao({ ...filtrosEdicao, especialidade_id: e.target.value })}><option value="">Todas as especialidades</option>{resumo.filtros?.especialidades.map((opcao) => <option key={opcao.id} value={opcao.id}>{opcao.nome}</option>)}</NativeSelect.Field><NativeSelect.Indicator /></NativeSelect.Root></Box>}
            {abaAtiva === 'evolucoes' && <>
              <Box w={{ base: 'full', md: '230px' }}><chakra.label htmlFor="prontuario-conselho" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1}>CONSELHO PROFISSIONAL</chakra.label><NativeSelect.Root><NativeSelect.Field id="prontuario-conselho" h="36px" rounded="sm" bg="bg.surface" borderColor="border.subtle" value={filtrosEdicao.conselho_id || ''} onChange={(e) => setFiltrosEdicao({ ...filtrosEdicao, conselho_id: e.target.value })}><option value="">Todos os conselhos</option>{resumo.filtros?.conselhos.map((opcao) => <option key={opcao.id} value={opcao.id}>{opcao.sigla} · {opcao.nome}</option>)}</NativeSelect.Field><NativeSelect.Indicator /></NativeSelect.Root></Box>
            </>}
            {abaAtiva === 'prescricoes' && <Box w={{ base: 'full', md: '230px' }}><chakra.label htmlFor="prontuario-medico" display="block" fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" mb={1}>PROFISSIONAL MÉDICO</chakra.label><NativeSelect.Root><NativeSelect.Field id="prontuario-medico" h="36px" rounded="sm" bg="bg.surface" borderColor="border.subtle" value={filtrosEdicao.profissional_id || ''} onChange={(e) => setFiltrosEdicao({ ...filtrosEdicao, profissional_id: e.target.value })}><option value="">Todos os médicos</option>{resumo.filtros?.medicos.map((opcao) => <option key={opcao.id} value={opcao.id}>{opcao.nome}</option>)}</NativeSelect.Field><NativeSelect.Indicator /></NativeSelect.Root></Box>}
            <Button type="submit" h="36px" rounded="sm" fontSize="xs" colorPalette="brand"><Icon icon="lucide:search" width={14} height={14} />Filtrar</Button>
            <Button type="button" variant="outline" h="36px" rounded="sm" fontSize="xs" onClick={limparFiltros}>Limpar</Button>
          </Flex>
          {(abaAtiva === 'prescricoes' || abaAtiva === 'evolucoes') && <Text fontSize="11px" color="fg.muted" mt={2}>Especialidade do profissional que registrou {abaAtiva === 'prescricoes' ? 'a prescrição' : 'a evolução'}. Os filtros consultam somente a internação selecionada.</Text>}
        </chakra.form>
        <Box flex={1} minH={0} overflow="auto" w="full">
          {loadingRegistros ? <Box p={4}><TableSkeleton rows={6} cols={colunasAtuais.length} /></Box> : erroRegistros ? <VStack h="full" justify="center" p={8} gap={3}>
            <Text role="alert" fontSize="sm" color={{ base: 'rose.600', _dark: 'rose.400' }}>{erroRegistros}</Text>
            <Button size="xs" variant="outline" rounded="sm" onClick={() => setRefreshKey((k) => k + 1)}>Tentar novamente</Button>
          </VStack> : !registros?.dados.length ? <Flex h="full" align="center" justify="center"><EmptyState title="Nenhum registro encontrado" description={ABAS_INTERNACAO.has(abaAtiva) ? 'Não há registros nesta seção da internação selecionada.' : 'Não há registros nesta seção do prontuário.'} icon={<Icon icon={ABA_ICONS[abaAtiva]} width={28} height={28} />} /></Flex> : <Table.Root size="sm" interactive w="full" css={{ '& thead th': { fontFamily: 'mono', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' } }}>
            <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle"><Table.Row>
              {colunasAtuais.map((coluna, indice) => {
                const campo = ORDENACAO_POR_ABA[abaAtiva][indice];
                return campo ? <SortableColumnHeader key={coluna} label={coluna} field={campo} ordering={ordering} onSort={toggleSort} /> : <Table.ColumnHeader key={coluna} scope="col" px={5} py={3} fontFamily="mono" fontSize="10px" fontWeight="700" textTransform="uppercase" letterSpacing="0.1em" color="fg.muted" textAlign="right">{coluna}</Table.ColumnHeader>;
              })}
            </Table.Row></Table.Header>
            <Table.Body>{registros.dados.map((registro) => renderLinhaRegistro(abaAtiva, registro))}</Table.Body>
          </Table.Root>}
        </Box>
        {!loadingRegistros && !erroRegistros && registros && registros.total > 0 && <Box as="footer" px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}><Pagination paginaAtual={registros.pagina_atual} totalPaginas={registros.total_paginas} totalRegistros={registros.total} onPageChange={(valor) => { setRegistros(null); setLoadingRegistros(true); setPagina(valor); }} /></Box>}
      </Flex>}
      {detalheSelecionado && <ProntuarioRegistroDetalheModal key={`${detalheSelecionado.tipo}-${detalheSelecionado.registro.id}`} selecao={detalheSelecionado} paciente={paciente} onClose={() => setDetalheSelecionado(null)} />}
    </Flex>
  );
}

export default function PacienteProntuarioPage() {
  return <ProtectedRoute permission="paciente:ler"><ProntuarioPacienteConteudo /></ProtectedRoute>;
}
