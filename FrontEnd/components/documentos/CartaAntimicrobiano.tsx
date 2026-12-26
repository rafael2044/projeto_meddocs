'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import {
  Box,
  Flex,
  Grid,
  GridItem,
  SimpleGrid,
  Table,
  Text,
} from '@chakra-ui/react';
import { CartaAntimicrobianoDados } from '@/types/internacao/prescricao';
import { User } from '@/types/accounts/auth';

interface CartaAntimicrobianoProps extends CartaAntimicrobianoDados {
  user: User | null;
}

export function CartaAntimicrobiano({ prescricao, internacao, user }: CartaAntimicrobianoProps) {
  const antimicrobianos = prescricao.itens.filter(it => !it.cancelado && (it.detalhes_json as any)?.is_antimicrobiano);

  if (antimicrobianos.length === 0) return null;

  // Pegamos a primeira justificativa (geralmente é uma por prescrição/item)
  const info = antimicrobianos[0].detalhes_json || {};

  const getInfo = (field: string) => {
    const snake = field.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    return (info as any)[snake] || (info as any)[field];
  };

  const calcularIdade = (dataNasc?: string | null) => {
    if (!dataNasc) return '--';
    const nasc = new Date(dataNasc);
    const hoje = new Date();
    let anos = hoje.getFullYear() - nasc.getFullYear();
    let meses = hoje.getMonth() - nasc.getMonth();
    if (meses < 0 || (meses === 0 && hoje.getDate() < nasc.getDate())) {
      anos--;
      meses += 12;
    }
    return `${anos} A e ${meses} M`;
  };

  return (
    <Box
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
    >
      <CabecalhoInstituicao />

      {/* Título Principal */}
      <Box textAlign="center" mb="6">
        <Text
          as="h1"
          fontSize="lg"
          fontWeight="bold"
          textTransform="uppercase"
          borderBottomWidth="2px"
          borderColor="black"
          pb="2"
        >
          Solicitação de Antimicrobianos de Uso Restrito
        </Text>
      </Box>

      {/* Cabeçalho de Dados */}
      <Grid templateColumns="repeat(2, 1fr)" borderWidth="2px" borderColor="black" mb="4">
        <Box p="2" borderRightWidth="1px" borderBottomWidth="1px" borderColor="black">
          Ficha: <b>{internacao.id}</b>
        </Box>
        <Box p="2" borderBottomWidth="1px" borderColor="black">
          Prontuário: <b>{internacao.paciente?.numero_prontuario || internacao.paciente?.id || 'N/A'}</b>
        </Box>
        <Box p="2" borderRightWidth="1px" borderBottomWidth="1px" borderColor="black">
          Paciente: <Box as="b" textTransform="uppercase">{internacao.paciente?.nome}</Box>
        </Box>
        <Box p="2" borderBottomWidth="1px" borderColor="black">
          Data de Internação: <b>{new Date(internacao.data_internacao).toLocaleString('pt-BR')}</b>
        </Box>
        <Box p="2" borderRightWidth="1px" borderBottomWidth="1px" borderColor="black">
          Unidade: <Box as="b" textTransform="uppercase">{internacao.leito?.numero} - {internacao.setor?.nome}</Box>
        </Box>
        <Box p="2" borderBottomWidth="1px" borderColor="black">
          Data de Nascimento: <b>{internacao.paciente?.data_nascimento ? new Date(internacao.paciente.data_nascimento).toLocaleDateString('pt-BR') : '--'}</b>
        </Box>
        <Box p="2" borderRightWidth="1px" borderColor="black">
          Idade: <b>{calcularIdade(internacao.paciente?.data_nascimento)}</b>
        </Box>
        <Box p="2">
          Especialidade: <b>{prescricao.profissional?.especialidades?.[0]?.nome || '--'}</b>
        </Box>
        <GridItem colSpan={2} p="2" borderTopWidth="1px" borderColor="black" textAlign="right">
          Data: <b>{new Date(prescricao.criado_em).toLocaleString('pt-BR')}</b>
        </GridItem>
      </Grid>

      {/* Informações Clínicas */}
      <Box mb="4">
        <Text
          as="h3"
          fontWeight="bold"
          textTransform="uppercase"
          bg="gray.100"
          p="1"
          borderWidth="1px"
          borderColor="black"
          mb="1"
        >
          Informações Clínicas
        </Text>
        <Box p="2" borderWidth="1px" borderColor="black" minH="60px" whiteSpace="pre-wrap">
          {getInfo('justificativa') || getInfo('informacoesClinicas') || 'Nenhuma informação adicional fornecida.'}
        </Box>
      </Box>

      {/* Peso e Creatinina */}
      <Flex gap="10" mb="4" px="2">
        <Text as="span">Peso: <b>{getInfo('peso') ? `${getInfo('peso')} Kg` : '--'}</b></Text>
        <Text as="span">Creatinina: <b>{getInfo('creatinina') || '--'}</b></Text>
      </Flex>

      {/* Indicação */}
      <Box mb="4" px="2">
        <Text as="span">
          Indicação: <b>{getInfo('indicacao')} {getInfo('indicacaoSubOpcao') ? `(${getInfo('indicacaoSubOpcao')})` : ''}</b>
        </Text>
      </Box>

      {/* Foco Infeccioso (Checkboxes simulados) */}
      <Box mb="4">
        <Text as="h3" fontWeight="bold" textTransform="uppercase" mb="2">
          Foco Infeccioso:
        </Text>
        <SimpleGrid columns={4} rowGap="2" px="2">
          {[
            { label: 'Pulmonar', val: 'PNEUMONIA' },
            { label: 'Abdominal', val: 'INTRA_ABDOMINAL' },
            { label: 'Urinário', val: 'ITU' },
            { label: 'SNC', val: 'MENINGITE' },
            { label: 'Ósseo', val: 'OSSEO' },
            { label: 'Pele Partes Moles', val: 'PELE_MOLES' },
            { label: 'Corrente Sanguínea', val: 'CVC' },
            { label: 'Outros', val: 'OUTRAS' }
          ].map(f => (
            <Flex key={f.label} align="center" gap="1">
              <Flex
                w="3"
                h="3"
                borderWidth="1px"
                borderColor="black"
                align="center"
                justify="center"
                fontSize="8px"
              >
                {getInfo('indicacao') === f.val ? 'X' : ''}
              </Flex>
              <Text as="span">{f.label}</Text>
            </Flex>
          ))}
        </SimpleGrid>
      </Box>

      {/* Uso Prévio */}
      <Box mb="4" px="2" borderTopWidth="1px" borderColor="black" pt="2">
        <Text as="span">
          Uso Prévio De Antimicrobianos: <b>{getInfo('usoPrevio') ? `Sim (${getInfo('usoPrevioEspecificar')})` : 'Não'}</b>
        </Text>
      </Box>

      {/* Culturas */}
      <Box mb="6">
        <Table.Root size="sm" w="full" borderCollapse="collapse" borderWidth="1px" borderColor="black" fontSize="9px">
          <Table.Header bg="gray.100">
            <Table.Row>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Data</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Cultura</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Material</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Microorganismo</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Sensibilidade</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {getInfo('culturas')?.length > 0 ? (
              getInfo('culturas').map((c: any, i: number) => (
                <Table.Row key={i}>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" color="black">{c.data}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{c.cultura}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{c.material}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{c.microorganismo}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{c.sensibilidade}</Table.Cell>
                </Table.Row>
              ))
            ) : (
              <Table.Row>
                <Table.Cell colSpan={5} borderWidth="1px" borderColor="black" p="4" textAlign="center" fontStyle="italic" color="gray.500">
                  Nenhuma cultura registrada
                </Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table.Root>
      </Box>

      {/* Antimicrobianos Solicitados */}
      <Box mb="10">
        <Text as="h3" fontWeight="bold" textTransform="uppercase" mb="2">
          Antimicrobianos Solicitados
        </Text>
        <Table.Root size="sm" w="full" borderCollapse="collapse" borderWidth="1px" borderColor="black" fontSize="9px">
          <Table.Header bg="gray.100">
            <Table.Row>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Cód</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Medicamento</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Dose/Dia</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Intervalo</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Via</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Tempo</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" fontWeight="bold" textTransform="uppercase" color="black">Status</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {antimicrobianos.map((it, i) => {
              const det = it.detalhes_json as any || {};
              return (
                <Table.Row key={i}>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" color="black">{it.produto_id || '--'}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" fontWeight="bold" textTransform="uppercase" color="black">{it.item_nome}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{`${det.dose_quantidade || det.doseQuantidade || ""} ${det.dose_unidade || det.doseUnidade || ""}`}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{det.frequencia_original || det.frequenciaOriginal}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{det.via_original || det.viaOriginal}</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{det.duracao_tratamento_dias || det.duracaoTratamentoDias || det.total_dias || det.totalDias} dia(s)</Table.Cell>
                  <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">Ficha Inicial</Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Root>
      </Box>

      {/* Assinaturas */}
      <Box mt="auto" pt="20">
        <SimpleGrid columns={3} gap="8">
          <Box textAlign="center">
            <Box borderTopWidth="1px" borderColor="black" mb="1" />
            <Text fontSize="9px" textTransform="uppercase">Ass. Farmacêutico Plantão</Text>
          </Box>
          <Box textAlign="center">
            <Box borderTopWidth="1px" borderColor="black" mb="1" />
            <Text fontSize="9px" textTransform="uppercase">Ass. Médico SCIH</Text>
          </Box>
          <Box textAlign="center">
            <Box borderTopWidth="1px" borderColor="black" mb="1" />
            <Text fontSize="10px" fontWeight="bold" textTransform="uppercase">
              Dr(a). {prescricao.profissional?.nome}
            </Text>
            <Text fontSize="9px">
              {prescricao.profissional?.conselho?.sigla}: {prescricao.profissional?.registro_conselho}
            </Text>
          </Box>
        </SimpleGrid>
      </Box>

      <Flex mt="8" justify="space-between" fontSize="8px" color="gray.500" textTransform="uppercase">
        <Text as="span">Emissão: {new Date().toLocaleString('pt-BR')} por {user?.nome}</Text>
      </Flex>
    </Box>
  );
}
