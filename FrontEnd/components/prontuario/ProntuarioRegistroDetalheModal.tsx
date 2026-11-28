'use client';

import { useEffect, useState } from 'react';
import { Badge, Box, HStack, Stack, Text } from '@chakra-ui/react';
import { AtendimentoViewModal } from '@/components/atendimento/AtendimentoViewModal';
import { FichaExameViewModal } from '@/components/ficha-exame/FichaExameViewModal';
import { LaudoViewModal } from '@/components/ficha-exame/LaudoViewModal';
import { InternacaoViewModal } from '@/components/internacao/InternacaoViewModal';
import { PrescricaoViewModal } from '@/components/prescricao/PrescricaoViewModal';
import { InterConsultaViewModal } from '@/components/prescricao/InterConsultaViewModal';
import { InfoModal } from '@/components/InfoModal';
import { atendimentoService } from '@/services/atendimentoService';
import { internacaoService } from '@/services/internacaoService';
import { prescricaoService } from '@/services/prescricaoService';
import { getApiErrorMessage } from '@/utils/apiError';
import type {
  PacienteProntuario,
  ProntuarioRegistro,
  ProntuarioRegistroTipo,
} from '@/types/assistencial/prontuario';

export interface ProntuarioDetalheSelection {
  tipo: ProntuarioRegistroTipo;
  registro: ProntuarioRegistro;
  modo?: 'ficha' | 'laudo';
}

type DetalheCarregado =
  | { tipo: 'atendimentos'; dados: Awaited<ReturnType<typeof atendimentoService.get_by_id>> }
  | { tipo: 'internacoes'; dados: Awaited<ReturnType<typeof internacaoService.get_by_id>> }
  | { tipo: 'prescricoes'; dados: Awaited<ReturnType<typeof prescricaoService.buscarPorId>> };

const dataHoraFmt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

interface ProntuarioRegistroDetalheModalProps {
  selecao: ProntuarioDetalheSelection;
  paciente: PacienteProntuario;
  onClose: () => void;
}

export function ProntuarioRegistroDetalheModal({
  selecao,
  paciente,
  onClose,
}: ProntuarioRegistroDetalheModalProps) {
  const { tipo, registro, modo } = selecao;
  const [detalhe, setDetalhe] = useState<DetalheCarregado>();
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        if (tipo === 'atendimentos') {
          const dados = await atendimentoService.get_by_id(registro.id);
          if (ativo) setDetalhe({ tipo, dados });
        } else if (tipo === 'internacoes') {
          const dados = await internacaoService.get_by_id(registro.id);
          if (ativo) setDetalhe({ tipo, dados });
        } else if (tipo === 'prescricoes') {
          const dados = await prescricaoService.buscarPorId(registro.id);
          if (ativo) setDetalhe({ tipo, dados });
        }
      } catch (error) {
        if (ativo) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os detalhes.'));
        }
      }
    }

    if (tipo === 'atendimentos' || tipo === 'internacoes' || tipo === 'prescricoes') {
      void carregar();
    }

    return () => {
      ativo = false;
    };
  }, [tipo, registro.id]);

  if (tipo === 'exames') {
    if (modo === 'laudo' && registro.laudo_id) {
      return <LaudoViewModal isOpen onClose={onClose} laudoId={registro.laudo_id} />;
    }
    return <FichaExameViewModal isOpen onClose={onClose} fichaId={registro.id} />;
  }

  if (tipo === 'interconsultas') {
    return <InterConsultaViewModal isOpen onClose={onClose} interConsultaId={registro.id} />;
  }

  if (detalhe?.tipo === 'atendimentos') {
    return <AtendimentoViewModal isOpen onClose={onClose} atendimento={detalhe.dados} />;
  }

  if (detalhe?.tipo === 'internacoes') {
    return <InternacaoViewModal isOpen onClose={onClose} internacao={detalhe.dados} />;
  }

  if (detalhe?.tipo === 'prescricoes') {
    return (
      <PrescricaoViewModal
        isOpen
        onClose={onClose}
        prescricao={detalhe.dados}
        internacao={{
          paciente,
          data_internacao: registro.data_internacao ?? registro.data,
          leito: registro.leito ? { numero: registro.leito } : undefined,
          enfermaria: registro.enfermaria ? { nome: registro.enfermaria } : undefined,
        }}
      />
    );
  }

  if (tipo === 'evolucoes') {
    const blocosSoap = [
      { label: 'Subjetivo (S)', valor: registro.subjetivo },
      { label: 'Objetivo (O)', valor: registro.objetivo },
      { label: 'Avaliação (A)', valor: registro.avaliacao },
      { label: 'Plano (P)', valor: registro.plano },
      { label: 'Descrição Livre', valor: registro.descricao_livre },
    ].filter((b) => b.valor && b.valor.trim().length > 0);

    return (
      <InfoModal isOpen title="Detalhes da Evolução" onClose={onClose}>
        <Stack gap={3}>
          <HStack wrap="wrap" gap={2} fontSize="xs" color="fg.muted">
            <Badge
              px={2}
              py={0.5}
              rounded="md"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.35)' }}
              color={{ base: 'blue.700', _dark: 'blue.300' }}
            >
              {(registro.tipo || registro.status || 'EVOLUÇÃO').replaceAll('_', ' ')}
            </Badge>
            <Text>{dataHoraFmt.format(new Date(registro.data))}</Text>
            <Text>•</Text>
            <Text fontWeight="medium" color="fg.secondary">
              {registro.profissional ?? 'Profissional não informado'}
            </Text>
          </HStack>

          {(registro.enfermaria || registro.leito) && (
            <Text fontSize="xs" color="fg.muted">
              Local: {[registro.enfermaria, registro.leito ? `Leito ${registro.leito}` : null].filter(Boolean).join(' • ')}
            </Text>
          )}

          <Box maxH="55vh" overflowY="auto" pr={1}>
            <Stack gap={3}>
              {blocosSoap.length > 0 ? (
                blocosSoap.map((bloco) => (
                  <Box
                    key={bloco.label}
                    p={3}
                    rounded="xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" color="fg.muted" mb={1}>
                      {bloco.label}
                    </Text>
                    <Text fontSize="sm" color="fg.primary" whiteSpace="pre-wrap" wordBreak="break-word">
                      {bloco.valor}
                    </Text>
                  </Box>
                ))
              ) : (
                <Text fontSize="sm" color="fg.secondary" whiteSpace="pre-wrap">
                  {registro.descricao || 'Sem descrição registrada.'}
                </Text>
              )}
            </Stack>
          </Box>
        </Stack>
      </InfoModal>
    );
  }

  return (
    <InfoModal isOpen title="Detalhes do registro" onClose={onClose}>
      <Text role={erro ? 'alert' : 'status'} fontSize="sm" color={erro ? 'red.500' : 'fg.secondary'}>
        {erro || 'Carregando detalhes…'}
      </Text>
    </InfoModal>
  );
}
