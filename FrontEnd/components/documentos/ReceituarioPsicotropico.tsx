'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import {
  Box,
  Flex,
  Grid,
  GridItem,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Prescricao } from '@/types/internacao/prescricao';
import { Internacao } from '@/types/internacao/internacao';
import { User } from '@/types/accounts/auth';

interface ReceituarioPsicotropicoProps {
  prescricao: Prescricao;
  internacao: Internacao;
  user: User | null;
}

export function ReceituarioPsicotropico({ prescricao, internacao, user }: ReceituarioPsicotropicoProps) {
  const psicotropicos = prescricao.itens.filter(it => {
    if (it.cancelado) return false;
    const d: any = typeof it.detalhes_json === "string" ? JSON.parse(it.detalhes_json) : (it.detalhes_json || {});
    return d.is_psicotropico;
  });

  if (psicotropicos.length === 0) return null;

  const clinicName = process.env.NEXT_PUBLIC_CLINIC_NAME || 'HOSPITAL DE REF.EST DE ALTA COMPLE.';
  const clinicAddress = process.env.NEXT_PUBLIC_CLINIC_ADDRESS || 'AV JERONIMO DE ALBUQUERQUE';
  const clinicCnpj = process.env.NEXT_PUBLIC_CLINIC_CNPJ || '10.978.838/0001-08';

  const calcularIdade = (dataNasc?: string) => {
    if (!dataNasc) return '--';
    const nasc = new Date(dataNasc);
    const hoje = new Date();
    let anos = hoje.getFullYear() - nasc.getFullYear();
    let meses = hoje.getMonth() - nasc.getMonth();
    if (meses < 0 || (meses === 0 && hoje.getDate() < nasc.getDate())) {
      anos--;
      meses += 12;
    }
    const dias = hoje.getDate() - nasc.getDate();
    return `${anos} Anos, ${meses} Meses e ${Math.abs(dias)} Dias`;
  };

  const getHorarios = (it: any) => {
    const d: any = typeof it.detalhes_json === "string" ? JSON.parse(it.detalhes_json) : (it.detalhes_json || {});
    const freqTipo = d.frequencia_tipo || d.frequenciaTipo;
    const freqValor = d.frequencia_valor || d.frequenciaValor;
    const hInicioStr = it.horario_inicio || d.horario_inicio || d.horarioInicio;

    if (!hInicioStr && freqTipo !== 'CONTINUA') return '--';

    const cycleStart = new Date(prescricao.vigencia_inicio || prescricao.criado_em);
    const cycleEnd = prescricao.vigencia_fim
      ? new Date(prescricao.vigencia_fim)
      : new Date(cycleStart.getTime() + 24 * 60 * 60 * 1000);
    const horarios: string[] = [];

    const formatTime = (date: Date) => {
      return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    };

    if (freqTipo === 'CONTINUA') return 'CONTÍNUA';

    const [h, m] = hInicioStr.split(':').map(Number);
    const current = new Date(cycleStart);
    current.setHours(h, m, 0, 0);

    if (current.getTime() < cycleStart.getTime()) {
      current.setTime(current.getTime() + 24 * 60 * 60 * 1000);
    }

    if (freqTipo === 'DE') {
      const interval = parseInt(freqValor);
      if (isNaN(interval) || interval <= 0) return '--';

      const temp = new Date(current);
      while (temp.getTime() - (interval * 60 * 60 * 1000) >= cycleStart.getTime()) {
        temp.setTime(temp.getTime() - (interval * 60 * 60 * 1000));
      }

      while (temp.getTime() < cycleEnd.getTime()) {
        if (temp.getTime() >= cycleStart.getTime()) {
          horarios.push(formatTime(temp));
        }
        temp.setTime(temp.getTime() + interval * 60 * 60 * 1000);
      }
    } else if (freqTipo === 'AS') {
      const asHoras = freqValor.split(/[,; ]+/);
      const dates: Date[] = [];

      asHoras.forEach((val: string) => {
        const hour = parseInt(val.trim());
        if (!isNaN(hour)) {
          const target = new Date(cycleStart);
          target.setHours(hour, 0, 0, 0);
          if (target.getTime() < cycleStart.getTime()) {
            target.setTime(target.getTime() + 24 * 60 * 60 * 1000);
          }
          if (target.getTime() < cycleEnd.getTime()) {
            dates.push(target);
          }
        }
      });
      dates.sort((a, b) => a.getTime() - b.getTime());
      dates.forEach(d => horarios.push(formatTime(d)));
    } else if (freqTipo === 'VEZES') {
      const times = parseInt(freqValor);
      if (isNaN(times) || times <= 0) return '--';
      const duracaoHoras = (cycleEnd.getTime() - cycleStart.getTime()) / (60 * 60 * 1000);
      const interval = duracaoHoras / times;

      const temp = new Date(current);
      while (temp.getTime() - (interval * 60 * 60 * 1000) >= cycleStart.getTime()) {
        temp.setTime(temp.getTime() - (interval * 60 * 60 * 1000));
      }

      for (let i = 0; i < times; i++) {
        if (temp.getTime() < cycleEnd.getTime() && temp.getTime() >= cycleStart.getTime()) {
          horarios.push(formatTime(temp));
        }
        temp.setTime(temp.getTime() + interval * 60 * 60 * 1000);
      }
    }

    return horarios.length > 0 ? horarios.join(' - ') : '--';
  };

  const validadePresc = () => {
    const data = new Date(prescricao.vigencia_fim || new Date(prescricao.criado_em).getTime() + 24 * 60 * 60 * 1000);
    return `Até ${data.getDate().toString().padStart(2, '0')}/${(data.getMonth() + 1).toString().padStart(2, '0')} ${data.getHours().toString().padStart(2, '0')}:${data.getMinutes().toString().padStart(2, '0')} h`;
  };

  return (
    <Flex
      bg="white"
      color="black"
      p="8"
      w="210mm"
      minH="297mm"
      fontFamily="body"
      fontSize="11px"
      lineHeight="tight"
      borderWidth="1px"
      borderColor="slate.300"
      mx="auto"
      overflow="hidden"
      direction="column"
    >
      <CabecalhoInstituicao />

      <Flex justify="space-between" align="flex-start" mb="6">
        <Box flex="1">

        </Box>
        <Box textAlign="right" fontSize="9px">
          <Text>Data Impressão: {new Date().toLocaleDateString('pt-BR')}</Text>
          <Text>Hora Impressão: {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</Text>
          <Text mt="2">Impresso por: {user?.nome?.toUpperCase() || '--'}</Text>
        </Box>
      </Flex>

      <Grid templateColumns="repeat(6, 1fr)" columnGap="4" rowGap="1" mb="6" fontSize="10px">
        <GridItem colSpan={1}>Ficha: <b>{internacao.id}</b></GridItem>
        <GridItem colSpan={5}>Paciente: <Box as="b" textTransform="uppercase">{internacao.paciente?.nome}</Box></GridItem>
        <GridItem colSpan={6}>Mãe: <Box as="b" textTransform="uppercase">{internacao.paciente?.nome_mae || '--'}</Box></GridItem>
        <GridItem colSpan={3}>Unidade: <Box as="b" textTransform="uppercase">{internacao.setor?.nome}</Box></GridItem>
        <GridItem colSpan={1}>Aposento: <Box as="b" textTransform="uppercase">{internacao.setor?.nome || '--'}</Box></GridItem>
        <GridItem colSpan={1}>Leito: <b>{internacao.leito?.numero}</b></GridItem>
        <GridItem colSpan={1}>Convênio: <b></b></GridItem>
        <GridItem colSpan={3}>Data Nasc.: <b>{internacao.paciente?.data_nascimento ? new Date(internacao.paciente.data_nascimento).toLocaleDateString('pt-BR') : '--'}</b></GridItem>
        <GridItem colSpan={3}>Idade: <b>{calcularIdade(internacao.paciente?.data_nascimento)}</b></GridItem>
        <GridItem colSpan={4}>Especialidade: <Box as="b" textTransform="uppercase">{prescricao.profissional?.especialidades?.[0]?.nome || '--'}</Box></GridItem>
        <GridItem colSpan={2}>Requisição nº: <b>{prescricao.id}</b></GridItem>
      </Grid>

      <Stack textAlign="center" mb="6" gap="1">
        <Text as="h2" fontSize="sm" fontWeight="bold" textTransform="uppercase" textDecoration="underline">
          RECEITUÁRIO DE MEDICAMENTOS CONTROLADOS
        </Text>
        <Text fontSize="9px" fontWeight="bold">
          (Esta via não deverá ser entregue ao paciente, pois é de uso exclusivo da instituição!)
        </Text>
      </Stack>

      <Stack flex="1" gap="8">
        {psicotropicos.map((it, idx) => {
          const d: any = typeof it.detalhes_json === "string" ? JSON.parse(it.detalhes_json) : (it.detalhes_json || {});
          const isLast = idx === psicotropicos.length - 1;
          return (
            <Stack
              key={idx}
              gap="2"
              borderBottomWidth={isLast ? '0' : '1px'}
              borderStyle="dashed"
              borderColor="slate.300"
              pb="4"
            >
              <Flex gap="2">
                <Text as="span" fontWeight="bold">Medicamento:</Text>
                <Text as="span" textTransform="uppercase" fontWeight="bold">{it.item_nome}</Text>
              </Flex>
              <Flex gap="2">
                <Text as="span" fontWeight="bold">Observação:</Text>
                <Text as="span" textTransform="uppercase">{d.orientacao_original || '--'}</Text>
              </Flex>
              <Flex gap="2">
                <Text as="span" fontWeight="bold">Dosagem:</Text>
                <Text as="span" textTransform="uppercase">
                  {d.dose_quantidade || d.doseQuantidade} {d.dose_unidade || d.doseUnidade}, VIA {d.via_original || d.viaOriginal || d.via}, {d.frequencia_original}
                </Text>
              </Flex>
              <Flex gap="2" align="flex-start">
                <Text as="span" fontWeight="bold" flexShrink={0}>Horários:</Text>
                <Text as="span" fontSize="10px">{getHorarios(it)}</Text>
              </Flex>
              <Box mt="4">
                <Text as="span" fontWeight="bold">Validade Presc.:</Text> {validadePresc()}
              </Box>
            </Stack>
          );
        })}
      </Stack>

      <Box mt="auto" pt="10">
        <Flex justify="flex-end" mb="10">
          <Box textAlign="center" w="64" borderTopWidth="1px" borderColor="black" pt="1">
            <Text fontWeight="bold" fontSize="10px" textTransform="uppercase">
              Dr(a). {prescricao.profissional?.nome}
            </Text>
            <Text fontSize="9px">
              {prescricao.profissional?.conselho?.sigla}: {prescricao.profissional?.registro_conselho}
            </Text>
          </Box>
        </Flex>
        <Stack textAlign="center" borderTopWidth="2px" borderColor="black" pt="2" gap="1">
          <Text fontWeight="bold" fontSize="10px" textTransform="uppercase">{clinicAddress}</Text>
          <Text fontSize="9px">CNPJ: {clinicCnpj}</Text>
        </Stack>
      </Box>
    </Flex>
  );
}
