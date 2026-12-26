'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import {
  Box,
  Flex,
  Grid,
  GridItem,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { Prescricao } from '@/types/internacao/prescricao';
import { Internacao } from '@/types/internacao/internacao';
import { User } from '@/types/accounts/auth';

interface FichaHemoterapiaProps {
  prescricao: Prescricao;
  internacao: Internacao;
  user: User | null;
}

export function FichaHemoterapia({ prescricao, internacao, user }: FichaHemoterapiaProps) {
  const itensHemo = prescricao.itens.filter(it => !it.cancelado && it.item_tipo === 'HEMOTERAPIA');

  if (itensHemo.length === 0) return null;

  // Pegamos os detalhes do primeiro item para preencher os campos clínicos (geralmente é um pedido por ficha)
  const d = typeof itensHemo[0].detalhes_json === 'string'
    ? JSON.parse(itensHemo[0].detalhes_json)
    : itensHemo[0].detalhes_json || {};

  const getD = (field: string) => {
    const snake = field.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    return (d as any)[snake] || (d as any)[field];
  };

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
    return `${anos} A, ${meses} M`;
  };

  return (
    <Box
      bg="white"
      color="black"
      p="6"
      w="210mm"
      minH="297mm"
      fontFamily="body"
      fontSize="10px"
      lineHeight="tight"
      borderWidth="1px"
      borderColor="slate.300"
      mx="auto"
      overflow="hidden"
    >
      <CabecalhoInstituicao />

      {/* Cabeçalho Logotipo */}
      <Flex
        justify="space-between"
        align="center"
        mb="4"
        borderBottomWidth="2px"
        borderColor="black"
        pb="2"
      >
        <Box textAlign="left">
          <Text as="h1" fontSize="sm" fontWeight="bold" textTransform="uppercase">Banco de Sangue</Text>
          <Text as="h2" fontSize="xs" fontWeight="bold" textTransform="uppercase">Agência Transfusional</Text>
        </Box>
        <Box textAlign="center">
          <Text as="h1" fontSize="sm" fontWeight="bold" textTransform="uppercase">Requisição de Transfusão</Text>
          <Text fontSize="9px" fontWeight="bold">Solicitado Via Prescrição Médica - Nº {prescricao.id}</Text>
        </Box>
        <Flex
          w="24"
          h="12"
          borderWidth="1px"
          borderColor="black"
          align="center"
          justify="center"
          fontSize="8px"
          fontWeight="bold"
          color="slate.300"
        >
          ETIQUETA
        </Flex>
      </Flex>

      {/* Dados do Paciente e Ficha */}
      <Grid templateColumns="repeat(4, 1fr)" borderWidth="1px" borderColor="black" mb="4">
        <Box p="1" borderRightWidth="1px" borderBottomWidth="1px" borderColor="black">
          Ficha: <b>{internacao.id}</b>
        </Box>
        <Box p="1" borderRightWidth="1px" borderBottomWidth="1px" borderColor="black">
          Prontuário: <b>{internacao.paciente?.numero_prontuario || internacao.paciente?.id || 'N/A'}</b>
        </Box>
        <GridItem colSpan={2} p="1" borderBottomWidth="1px" borderColor="black">
          Paciente: <Box as="b" textTransform="uppercase">{internacao.paciente?.nome}</Box>
        </GridItem>

        <Box p="1" borderRightWidth="1px" borderBottomWidth="1px" borderColor="black">
          Sexo: <b>{internacao.paciente?.sexo === 'M' ? 'Masculino' : 'Feminino'}</b>
        </Box>
        <Box p="1" borderRightWidth="1px" borderBottomWidth="1px" borderColor="black">
          Idade: <b>{calcularIdade(internacao.paciente?.data_nascimento)}</b>
        </Box>
        <GridItem colSpan={2} p="1" borderBottomWidth="1px" borderColor="black">
          Mãe: <Box as="b" textTransform="uppercase">{internacao.paciente?.nome_mae || '--'}</Box>
        </GridItem>

        <GridItem colSpan={2} p="1" borderRightWidth="1px" borderColor="black">
          Clínica/Unidade: <b>{internacao.setor?.nome} - Leito {internacao.leito?.numero}</b>
        </GridItem>
        <Box p="1" borderRightWidth="1px" borderColor="black">
          Data Internação: <b>{new Date(internacao.data_internacao).toLocaleDateString('pt-BR')}</b>
        </Box>
        <Box p="1">
          Convênio: <Box as="b" textTransform="uppercase"></Box>
        </Box>
      </Grid>

      {/* Diagnóstico e Justificativa */}
      <Stack gap="2" mb="4">
        <Box borderWidth="1px" borderColor="black" p="1" minH="30px">
          Diagnóstico: <b>{getD('diagnostico') || '--'}</b>
        </Box>
        <Box borderWidth="1px" borderColor="black" p="1" minH="30px">
          Justificativa Transfusional: <b>{getD('observacoes_originais') || getD('observacoesOriginais') || '--'}</b>
        </Box>
      </Stack>

      {/* Alterações Laboratoriais */}
      <Box borderWidth="1px" borderColor="black" p="2" mb="4">
        <Text as="h3" fontWeight="bold" textTransform="uppercase" textDecoration="underline" mb="2">
          Alteração laboratorial que justifique o hemocomponente:
        </Text>
        <SimpleGrid columns={3} gap="4">
          {/* Anemia */}
          <Stack gap="1">
            <Flex align="center" gap="1">
              <Flex w="3" h="3" borderWidth="1px" borderColor="black" align="center" justify="center" fontSize="8px">
                {getD('show_anemia') || getD('showAnemia') ? 'X' : ''}
              </Flex>
              <Text as="span" fontWeight="bold">Anemia</Text>
            </Flex>
            <Box pl="4" fontSize="9px">
              Hb/Ht: {getD('ignorar_hb_ht') || getD('ignorarHbHt') ? 'Ignorado' : `${getD('exame_hb') || getD('exameHb') || '--'} / ${getD('exame_ht') || getD('exameHt') || '--'}`}
            </Box>
          </Stack>
          {/* Coagulopatia */}
          <Stack gap="1">
            <Flex align="center" gap="1">
              <Flex w="3" h="3" borderWidth="1px" borderColor="black" align="center" justify="center" fontSize="8px">
                {getD('show_coagulopatia') || getD('showCoagulopatia') ? 'X' : ''}
              </Flex>
              <Text as="span" fontWeight="bold">Coagulopatia</Text>
            </Flex>
            <SimpleGrid pl="4" fontSize="9px" columns={2}>
              <Text as="span">INR: {getD('exame_inr') || getD('exameINR') || '--'}</Text>
              <Text as="span">TP: {getD('exame_tp') || getD('exameTP') || '--'}</Text>
              <Text as="span">TTPA: {getD('exame_ttpa') || getD('exameTTPA') || '--'}</Text>
              <Text as="span">Fib: {getD('exame_fibrinogenio') || getD('exameFibrinogenio') || '--'}</Text>
            </SimpleGrid>
          </Stack>
          {/* Trombocitopenia */}
          <Stack gap="1">
            <Flex align="center" gap="1">
              <Flex w="3" h="3" borderWidth="1px" borderColor="black" align="center" justify="center" fontSize="8px">
                {getD('show_trombocitopenia') || getD('showTrombocitopenia') ? 'X' : ''}
              </Flex>
              <Text as="span" fontWeight="bold">Trombocitopenia</Text>
            </Flex>
            <Box pl="4" fontSize="9px">
              Plaquetas: {getD('ignorar_plaquetas') || getD('ignorarPlaquetas') ? 'Ignorado' : getD('exame_plaquetas') || getD('examePlaquetas') || '--'}<br />
              Disfunção: {getD('disfuncao_plaquetaria') || getD('disfuncaoPlaquetaria') || 'Não'}
            </Box>
          </Stack>
        </SimpleGrid>
        <Box mt="2" textAlign="right">
          Peso: <b>{getD('peso') ? `${getD('peso')} Kg` : '--'}</b>
        </Box>
      </Box>

      {/* Urgência */}
      <Stack borderWidth="1px" borderColor="black" p="2" mb="4" gap="2">
        <Text as="h3" fontWeight="bold" textTransform="uppercase" textDecoration="underline">
          Nível de Urgência:
        </Text>
        <SimpleGrid columns={2} rowGap="1">
          {[
            { label: 'Rotina (dentro das 24h)', val: 'Rotina' },
            { label: 'Urgência (dentro de 3h)', val: 'Urgência' },
            { label: 'Reserva Cirúrgica', val: 'Reserva Cirúrgica' },
            { label: 'Transfusão Programada', val: 'Transfusão Programada' },
            { label: 'Emergência (Liberação imediata s/ provas)', val: 'Emergência' }
          ].map(u => (
            <Flex key={u.val} align="center" gap="1">
              <Flex w="3" h="3" borderWidth="1px" borderColor="black" align="center" justify="center" fontSize="8px">
                {(getD('nivel_urgencia') || getD('nivelUrgencia')) === u.val ? 'X' : ''}
              </Flex>
              <Text as="span">{u.label}</Text>
              {(u.val === 'Reserva Cirúrgica' || u.val === 'Transfusão Programada') && (getD('nivel_urgencia') || getD('nivelUrgencia')) === u.val && (
                <Text as="span" ml="2">
                  Data: <b>{getD('data_programada') || getD('dataProgramada')}</b> Hora: <b>{getD('hora_programada') || getD('horaProgramada')}</b>
                </Text>
              )}
            </Flex>
          ))}
        </SimpleGrid>
      </Stack>

      {/* Tabela de Componentes */}
      <Table.Root size="sm" w="full" borderCollapse="collapse" borderWidth="1px" borderColor="black" mb="4" fontSize="9px">
        <Table.Header>
          <Table.Row bg="gray.100">
            <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" color="black">Nº COMPONENTE SOLICITADO</Table.ColumnHeader>
            <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" w="20" textAlign="center" color="black">QUANTIDADE</Table.ColumnHeader>
            <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" w="32" textAlign="center" color="black">FREQUÊNCIA</Table.ColumnHeader>
            <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" textAlign="left" color="black">OBSERVAÇÕES</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {itensHemo.map((it, i) => {
            const details = typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json || {};
            const getDet = (f: string) => {
              const s = f.replace(/[A-Z]/g, l => `_${l.toLowerCase()}`);
              return (details as any)[s] || (details as any)[f];
            };
            return (
              <Table.Row key={i}>
                <Table.Cell borderWidth="1px" borderColor="black" p="1" fontWeight="bold" textTransform="uppercase" color="black">{it.item_nome}</Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="1" textAlign="center" fontWeight="bold" color="black">{getDet('quantidade') || ''} UN</Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="1" textAlign="center" textTransform="uppercase" color="black">{getDet('frequencia') || ''}</Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="1" textTransform="uppercase" color="black">{getDet('tipo_sanguineo') || getDet('tipoSanguineo') ? `Alvo: ${getDet('tipo_sanguineo') || getDet('tipoSanguineo')}` : ''}</Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>

      <Box mb="4">
        Médico solicitante: <Box as="b" textTransform="uppercase">{prescricao.profissional?.nome}</Box> - CRM: <b>{prescricao.profissional?.registro_conselho}</b><br />
        Termo de consentimento livre e esclarecido assinado? <b>{getD('termo_assinado') || getD('termoAssinado') ? 'Sim' : 'Não'}</b>
      </Box>

      {/* Área da Enfermagem */}
      <Stack borderWidth="1px" borderColor="black" p="2" mb="4" gap="4">
        <Text
          as="h3"
          fontWeight="bold"
          textTransform="uppercase"
          bg="gray.100"
          p="1"
          m="-2"
          mb="2"
          borderBottomWidth="1px"
          borderColor="black"
        >
          Enfermagem / Coleta
        </Text>
        <SimpleGrid columns={2} gap="8" pt="4">
          <Box borderBottomWidth="1px" borderColor="black" textAlign="center" pb="1">
            Pedido recebido às: ____h____ Data: ___/___/___ Assinatura: ______________
          </Box>
          <Box borderBottomWidth="1px" borderColor="black" textAlign="center" pb="1">
            Amostra colhida por: ____________ às: ____h____ Data: ___/___/___ Assinatura: ______________
          </Box>
        </SimpleGrid>
        <Box fontSize="8px" pt="2">
          ( ) Conferido nome completo do paciente; ( ) Conferido número de atendimento; ( ) Anotados no tubo: nome, registro, leito, data, hora e responsável.
        </Box>
      </Stack>

      {/* Agência Transfusional */}
      <Box borderWidth="1px" borderColor="black" p="2" mb="4">
        <Text
          as="h3"
          fontWeight="bold"
          textTransform="uppercase"
          bg="gray.100"
          p="1"
          m="-2"
          mb="2"
          borderBottomWidth="1px"
          borderColor="black"
        >
          Uso Agência Transfusional
        </Text>
        <SimpleGrid columns={3} gap="2" fontSize="8px" mb="4">
          <Box borderBottomWidth="1px" borderColor="black" pb="1">Recebido por: _____________ às: ____h____ Data: ___/___/___</Box>
          <Box borderBottomWidth="1px" borderColor="black" pb="1">Tipagem ABO/Rh: _________</Box>
          <Box borderBottomWidth="1px" borderColor="black" pb="1">P.A.I: _________</Box>
        </SimpleGrid>

        <Table.Root size="sm" w="full" borderCollapse="collapse" borderWidth="1px" borderColor="black" fontSize="8px">
          <Table.Header>
            <Table.Row bg="gray.50">
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" color="black">Nº Bolsa</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" color="black">Nº Interno</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" color="black">ABO Rh</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" color="black">Pr. Cruz</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" color="black">Responsável</Table.ColumnHeader>
              <Table.ColumnHeader borderWidth="1px" borderColor="black" p="1" color="black">Data/Hora</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {[1, 2, 3, 4].map(n => (
              <Table.Row key={n}>
                <Table.Cell borderWidth="1px" borderColor="black" p="2"></Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="2"></Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="2"></Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="2"></Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="2"></Table.Cell>
                <Table.Cell borderWidth="1px" borderColor="black" p="2"></Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Box>

      <Flex justify="space-between" align="flex-end" mt="4" fontSize="8px" color="gray.500">
        <Flex direction="column">
          <Text as="span">Emissão: {new Date().toLocaleString('pt-BR')} por {user?.nome}</Text>
        </Flex>
        <Box fontWeight="bold" color="black" borderWidth="2px" borderColor="black" p="1" px="4">
          VIAS: 1ª AGÊNCIA / 2ª PRONTUÁRIO
        </Box>
      </Flex>
    </Box>
  );
}
