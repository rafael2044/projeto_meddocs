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
  Stack,
  Table,
  Text,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Pagination } from '@/components/Pagination';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { ProntuarioDadosCadastraisTab } from '@/components/prontuario/ProntuarioDadosCadastraisTab';
import {
  ProntuarioRegistroDetalheModal,
  type ProntuarioDetalheSelection,
} from '@/components/prontuario/ProntuarioRegistroDetalheModal';
import { prontuarioService } from '@/services/prontuarioService';
import type { PaginatedResponse } from '@/types/core/paginacao';
import type {
  ProntuarioAbaId,
  ProntuarioRegistro,
  ProntuarioRegistroTipo,
  ProntuarioResumo,
} from '@/types/assistencial/prontuario';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCPF, maskCartaoSUS, maskTelefone } from '@/utils/masks';

const LIMITE = 15;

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
  prescricoes: ['Data', 'Ficha', 'Enfermaria / Leito', 'Profissional', 'Status', 'Ações'],
  evolucoes: ['Data', 'Ficha', 'Tipo', 'Profissional', 'Resumo', 'Ações'],
  interconsultas: ['Data', 'Ficha', 'Especialidade', 'Solicitante / Respondente', 'Prioridade / Status', 'Ações'],
  sinais_vitais: ['Data / Hora', 'Ficha', 'PA / PAM', 'FC / FR', 'Temp / SpO2', 'Glicemia / Dor', 'Profissional'],
  hemoterapia: ['Data', 'Pedido', 'Tipo Sanguíneo', 'Hemocomponentes', 'Solicitante', 'Status'],
  pacotes: ['Data', 'Pacote / Especialidade', 'Sessões', 'Valor', 'Status'],
};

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

function obterIniciais(nome?: string | null) {
  if (!nome) return 'P';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function getStatusPalette(status?: string | null): { bg: string; color: string } {
  const s = (status || '').toUpperCase();
  if (
    s.includes('CONCLUID') ||
    s.includes('FINALIZAD') ||
    s.includes('ATIVO') ||
    s.includes('ATIVA') ||
    s.includes('ATENDID') ||
    s.includes('LAUDADO') ||
    s.includes('CONFIRMADO')
  ) {
    return { bg: 'rgba(16, 185, 129, 0.14)', color: 'emerald.600' };
  }
  if (s.includes('CANCELAD') || s.includes('RECUSAD') || s.includes('INATIVO') || s.includes('OBITO')) {
    return { bg: 'rgba(239, 68, 68, 0.14)', color: 'red.600' };
  }
  if (s.includes('PENDENT') || s.includes('AGUARDAND') || s.includes('ABERT') || s.includes('AGENDAD')) {
    return { bg: 'rgba(245, 158, 11, 0.16)', color: 'amber.700' };
  }
  return { bg: 'rgba(59, 130, 246, 0.14)', color: 'blue.600' };
}

function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return <Text color="fg.muted">—</Text>;
  const { bg, color } = getStatusPalette(status);
  return (
    <Badge
      px={2.5}
      py={0.5}
      rounded="full"
      fontSize="2xs"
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
  const [pagina, setPagina] = useState(1);
  const [registros, setRegistros] = useState<PaginatedResponse<ProntuarioRegistro> | null>(null);
  const [loadingRegistros, setLoadingRegistros] = useState(false);
  const [erroRegistros, setErroRegistros] = useState('');

  const [detalheSelecionado, setDetalheSelecionado] = useState<ProntuarioDetalheSelection | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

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
      setResumo(data);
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
    if (abaAtiva === 'dados' || !resumo) {
      setRegistros(null);
      setErroRegistros('');
      setLoadingRegistros(false);
      return;
    }

    const controller = new AbortController();
    setLoadingRegistros(true);
    setErroRegistros('');

    void prontuarioService
      .listarRegistros(resumo.paciente.id, abaAtiva, pagina, LIMITE, controller.signal)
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
  }, [abaAtiva, pagina, resumo, refreshKey]);

  const selecionarAba = (novaAba: ProntuarioAbaId) => {
    if (novaAba !== abaAtiva) {
      setAbaAtiva(novaAba);
      setPagina(1);
    }
  };

  const copiarCPF = (cpf?: string) => {
    if (!cpf) return;
    navigator.clipboard.writeText(maskCPF(cpf));
    toast.success('CPF copiado para a área de transferência');
  };

  const renderLinhaRegistro = (tipo: ProntuarioRegistroTipo, r: ProntuarioRegistro) => {
    switch (tipo) {
      case 'atendimentos':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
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
                variant="ghost"
                size="xs"
                rounded="xl"
                px={3}
                py={1.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'blue.700', _dark: 'blue.400' }}
                _hover={{ bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' } }}
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={14} height={14} />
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
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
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
                  variant="ghost"
                  size="xs"
                  rounded="xl"
                  px={2.5}
                  py={1.5}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  color={{ base: 'blue.700', _dark: 'blue.400' }}
                  _hover={{ bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' } }}
                  onClick={() => setDetalheSelecionado({ tipo, registro: r, modo: 'ficha' })}
                >
                  <Icon icon="lucide:file-text" width={14} height={14} />
                  Ficha
                </Button>
                {r.tem_laudo && r.laudo_id && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    rounded="xl"
                    px={2.5}
                    py={1.5}
                    h="auto"
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                    _hover={{ bg: { base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.4)' } }}
                    onClick={() => setDetalheSelecionado({ tipo, registro: r, modo: 'laudo' })}
                  >
                    <Icon icon="lucide:file-check-2" width={14} height={14} />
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
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.enfermaria || '—'}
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
              <Button
                type="button"
                variant="ghost"
                size="xs"
                rounded="xl"
                px={3}
                py={1.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'blue.700', _dark: 'blue.400' }}
                _hover={{ bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' } }}
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={14} height={14} />
                Ver detalhes
              </Button>
            </Table.Cell>
          </Table.Row>
        );

      case 'prescricoes':
        return (
          <Table.Row key={r.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
            <Table.Cell px={5} py={3.5} whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
              {formatarDataHora(r.data)}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                {r.enfermaria || '—'}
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
              <StatusBadge status={r.status} />
            </Table.Cell>
            <Table.Cell px={5} py={3.5} textAlign="right">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                rounded="xl"
                px={3}
                py={1.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'blue.700', _dark: 'blue.400' }}
                _hover={{ bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' } }}
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={14} height={14} />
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
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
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
                variant="ghost"
                size="xs"
                rounded="xl"
                px={3}
                py={1.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'blue.700', _dark: 'blue.400' }}
                _hover={{ bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' } }}
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={14} height={14} />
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
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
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
                variant="ghost"
                size="xs"
                rounded="xl"
                px={3}
                py={1.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color={{ base: 'blue.700', _dark: 'blue.400' }}
                _hover={{ bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' } }}
                onClick={() => setDetalheSelecionado({ tipo, registro: r })}
              >
                <Icon icon="lucide:eye" width={14} height={14} />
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
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
              {r.ficha ? `#${r.ficha}` : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono">
              {r.pas ?? '—'}/{r.pad ?? '—'} mmHg
              {r.pam != null && (
                <Text fontSize="2xs" color="fg.muted">
                  PAM {r.pam}
                </Text>
              )}
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono">
              {r.frequencia_cardiaca ?? '—'} bpm / {r.frequencia_respiratoria ?? '—'} irpm
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono">
              {r.temperatura ?? '—'} °C / {r.saturacao_o2 ?? '—'}%
            </Table.Cell>
            <Table.Cell px={5} py={3.5} fontSize="xs" fontFamily="mono">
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
            <Table.Cell px={5} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
              {r.ficha || '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <Badge
                px={2.5}
                py={0.5}
                rounded="full"
                fontSize="xs"
                fontWeight="bold"
                bg="rgba(239, 68, 68, 0.14)"
                color="red.600"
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
            <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="semibold" fontFamily="mono">
              {r.valor_final != null ? moedaFmt.format(r.valor_final) : '—'}
            </Table.Cell>
            <Table.Cell px={5} py={3.5}>
              <StatusBadge status={r.status} />
            </Table.Cell>
          </Table.Row>
        );
    }
  };

  if (loadingResumo) {
    return (
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4}>
        <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" p={5} shadow="xs">
          <TableSkeleton rows={2} cols={4} />
        </Box>
        <Box flex={1} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" p={5} shadow="xs">
          <TableSkeleton rows={6} cols={5} />
        </Box>
      </Flex>
    );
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
        rounded="2xl"
        p={8}
        textAlign="center"
        gap={3}
      >
        <Flex
          w={12}
          h={12}
          rounded="2xl"
          bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
          color={{ base: 'red.600', _dark: 'red.400' }}
          align="center"
          justify="center"
        >
          <Icon icon="lucide:alert-triangle" width={24} height={24} />
        </Flex>
        <Heading as="h1" fontSize="md" fontWeight="bold" color="fg.primary">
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
            rounded="xl"
            onClick={() => router.push('/pacientes')}
          >
            <Icon icon="lucide:arrow-left" width={15} height={15} />
            Voltar para Pacientes
          </Button>
          <Button
            type="button"
            size="sm"
            rounded="xl"
            bg="blue.600"
            color="white"
            _hover={{ bg: 'blue.700' }}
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
  const colunasAtuais = abaAtiva !== 'dados' ? COLUNAS_POR_ABA[abaAtiva] : [];

  return (
    <Flex
      as="main"
      direction="column"
      h="calc(100vh - 5.5rem)"
      minH={0}
      gap={4}
      color="fg.primary"
    >
      {/* CABEÇALHO DO PRONTUÁRIO DO PACIENTE */}
      <Box
        as="header"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        p={{ base: 4, sm: 5 }}
        shadow="xs"
        flexShrink={0}
      >
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap={4}
        >
          <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5} minW={0}>
            <Flex
              w={12}
              h={12}
              rounded="2xl"
              bg="blue.600"
              color="white"
              align="center"
              justify="center"
              fontWeight="bold"
              fontSize="md"
              shadow="sm"
              flexShrink={0}
            >
              {obterIniciais(paciente.nome)}
            </Flex>
            <Box minW={0}>
              <Flex wrap="wrap" align="center" gap={2}>
                <Heading
                  as="h1"
                  fontSize={{ base: 'lg', sm: 'xl' }}
                  fontWeight="bold"
                  letterSpacing="tight"
                  color="fg.primary"
                >
                  {paciente.nome}
                </Heading>
                <Badge
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="semibold"
                  fontFamily="mono"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.35)' }}
                  color={{ base: 'blue.700', _dark: 'blue.300' }}
                  textTransform="none"
                >
                  <Icon icon="lucide:folder-heart" width={12} height={12} />
                  Prontuário {paciente.numero_prontuario}
                </Badge>
              </Flex>

              <Flex wrap="wrap" align="center" columnGap={4} rowGap={1} mt={1.5} fontSize="xs" color="fg.muted">
                <HStack gap={1.5}>
                  <Icon icon="lucide:cake" width={13} height={13} />
                  <Text>
                    {formatarDataCurta(paciente.data_nascimento)}
                    {idade ? ` (${idade})` : ''}
                  </Text>
                </HStack>

                {paciente.cpf && (
                  <chakra.button
                    type="button"
                    onClick={() => copiarCPF(paciente.cpf)}
                    title="Clique para copiar o CPF"
                    display="inline-flex"
                    alignItems="center"
                    gap={1}
                    cursor="pointer"
                    color="fg.muted"
                    _hover={{ color: { base: 'blue.600', _dark: 'blue.400' } }}
                  >
                    <Icon icon="lucide:id-card" width={13} height={13} />
                    <Text as="span" fontFamily="mono">
                      CPF: {maskCPF(paciente.cpf)}
                    </Text>
                  </chakra.button>
                )}

                {paciente.cartao_sus && (
                  <HStack gap={1}>
                    <Icon icon="lucide:credit-card" width={13} height={13} />
                    <Text fontFamily="mono">SUS: {maskCartaoSUS(paciente.cartao_sus)}</Text>
                  </HStack>
                )}

                {paciente.telefone && (
                  <HStack gap={1}>
                    <Icon icon="lucide:phone" width={13} height={13} />
                    <Text>{maskTelefone(paciente.telefone)}</Text>
                  </HStack>
                )}
              </Flex>
            </Box>
          </Flex>

          <HStack gap={2} flexShrink={0} justify={{ base: 'flex-end', lg: 'flex-end' }}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              rounded="xl"
              px={3}
              py={2}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              borderColor="border.subtle"
              color="fg.secondary"
              _hover={{ bg: 'bg.subtle' }}
              onClick={() => setRefreshKey((k) => k + 1)}
            >
              <Icon icon="lucide:refresh-cw" width={14} height={14} />
              Atualizar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              rounded="xl"
              px={3.5}
              py={2}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              borderColor="border.subtle"
              color="fg.primary"
              _hover={{ bg: 'bg.subtle' }}
              onClick={() => router.push('/pacientes')}
            >
              <Icon icon="lucide:arrow-left" width={14} height={14} />
              Voltar para Pacientes
            </Button>
          </HStack>
        </Flex>
      </Box>

      {/* BARRA DE ABAS DO PRONTUÁRIO */}
      <Flex
        as="nav"
        aria-label="Seções do prontuário do paciente"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xs"
        p={2}
        gap={1.5}
        overflowX="auto"
        flexShrink={0}
      >
        <chakra.button
          type="button"
          aria-pressed={abaAtiva === 'dados'}
          onClick={() => selecionarAba('dados')}
          display="inline-flex"
          alignItems="center"
          gap={2}
          px={3.5}
          py={2}
          rounded="xl"
          fontSize="xs"
          fontWeight="semibold"
          whiteSpace="nowrap"
          cursor="pointer"
          transition="all 0.15s"
          bg={abaAtiva === 'dados' ? 'blue.600' : 'transparent'}
          color={abaAtiva === 'dados' ? 'white' : 'fg.secondary'}
          _hover={{
            bg: abaAtiva === 'dados' ? 'blue.700' : 'bg.subtle',
            color: abaAtiva === 'dados' ? 'white' : 'fg.primary',
          }}
        >
          <Icon icon={ABA_ICONS.dados} width={15} height={15} />
          <Text as="span">Dados Cadastrais</Text>
        </chakra.button>

        {abas.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <chakra.button
              key={aba.id}
              type="button"
              aria-pressed={ativa}
              onClick={() => selecionarAba(aba.id)}
              display="inline-flex"
              alignItems="center"
              gap={2}
              px={3.5}
              py={2}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              whiteSpace="nowrap"
              cursor="pointer"
              transition="all 0.15s"
              bg={ativa ? 'blue.600' : 'transparent'}
              color={ativa ? 'white' : 'fg.secondary'}
              _hover={{
                bg: ativa ? 'blue.700' : 'bg.subtle',
                color: ativa ? 'white' : 'fg.primary',
              }}
            >
              <Icon icon={ABA_ICONS[aba.id]} width={15} height={15} />
              <Text as="span">{aba.titulo}</Text>
              <Badge
                px={1.5}
                py={0}
                rounded="full"
                fontSize="2xs"
                fontWeight="bold"
                bg={
                  ativa
                    ? 'rgba(255, 255, 255, 0.22)'
                    : aba.total > 0
                      ? { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }
                      : 'bg.subtle'
                }
                color={
                  ativa
                    ? 'white'
                    : aba.total > 0
                      ? { base: 'blue.700', _dark: 'blue.300' }
                      : 'fg.muted'
                }
              >
                {aba.total}
              </Badge>
            </chakra.button>
          );
        })}
      </Flex>

      {/* CONTEÚDO DA ABA ATIVA */}
      {abaAtiva === 'dados' ? (
        <ProntuarioDadosCadastraisTab
          paciente={paciente}
          abas={abas}
          onSelecionarAba={(aba) => selecionarAba(aba)}
        />
      ) : (
        <Flex
          as="section"
          flex={1}
          minH={0}
          direction="column"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex={1} overflowX="auto" overflowY="auto" w="full">
            {loadingRegistros ? (
              <Box p={4}>
                <TableSkeleton rows={6} cols={colunasAtuais.length} />
              </Box>
            ) : erroRegistros ? (
              <VStack h="full" align="center" justify="center" p={8} textAlign="center" gap={2}>
                <Text fontSize="sm" fontWeight="semibold" color="red.600" _dark={{ color: 'red.400' }}>
                  {erroRegistros}
                </Text>
                <Button
                  type="button"
                  size="xs"
                  rounded="xl"
                  variant="outline"
                  onClick={() => setRefreshKey((k) => k + 1)}
                >
                  Tentar novamente
                </Button>
              </VStack>
            ) : !registros?.dados.length ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum registro encontrado"
                  description="Este paciente ainda não possui registros nesta seção do prontuário."
                  icon={<Icon icon={ABA_ICONS[abaAtiva]} width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive w="full">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    {colunasAtuais.map((coluna) => (
                      <Table.ColumnHeader
                        key={coluna}
                        scope="col"
                        px={5}
                        py={3.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.muted"
                        textAlign={coluna === 'Ações' ? 'right' : 'left'}
                      >
                        {coluna}
                      </Table.ColumnHeader>
                    ))}
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {registros.dados.map((registro) => renderLinhaRegistro(abaAtiva, registro))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loadingRegistros && !erroRegistros && registros && registros.total > 0 && (
            <Box
              as="footer"
              px={5}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
            >
              <Pagination
                paginaAtual={registros.pagina_atual}
                totalPaginas={registros.total_paginas}
                totalRegistros={registros.total}
                onPageChange={setPagina}
              />
            </Box>
          )}
        </Flex>
      )}

      {detalheSelecionado && (
        <ProntuarioRegistroDetalheModal
          selecao={detalheSelecionado}
          paciente={paciente}
          onClose={() => setDetalheSelecionado(null)}
        />
      )}
    </Flex>
  );
}

export default function PacienteProntuarioPage() {
  return (
    <ProtectedRoute permission="paciente:ler">
      <ProntuarioPacienteConteudo />
    </ProtectedRoute>
  );
}
