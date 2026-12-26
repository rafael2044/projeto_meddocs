'use client';

import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { Box, Flex, chakra } from '@chakra-ui/react';
import { maskCPF, maskTelefone, maskCEP } from '@/utils/masks';
import type { EnderecoPaciente } from '@/types/assistencial/paciente';

export interface LaudoAihDocumentoProps {
  paciente?: EnderecoPaciente & {
    id?: number;
    nome?: string;
    numero_prontuario?: string | number | null;
    cartao_sus?: string | null;
    cpf?: string | null;
    data_nascimento?: string | null;
    sexo?: string | null;
    raca_cor?: string | null;
    nome_mae?: string | null;
    telefone?: string | null;
  } | null;
  medico?: {
    nome?: string;
    cpf?: string | null;
  } | null;
  sinaisSintomas: string;
  condicoesJustificam: string;
  resultadosProvas: string;
  cidPrincipal?: { codigo: string; descricao: string } | null;
  cidSecundario?: { codigo: string; descricao: string } | null;
  cidCausasAssociadas?: { codigo: string; descricao: string } | null;
  procedimento?: { codigo?: string; nome: string } | null;
  clinicaNome: string;
  caraterNome: string;
  dataSolicitacao?: string | null;
  mesmoEstabelecimentoExecutante?: boolean;
  estabelecimento?: { nome?: string; cnes?: string } | null;
}

function formatarDataBR(valor?: string | null) {
  if (!valor) return '';
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('pt-BR');
}

export function LaudoAihDocumentoA4({
  paciente,
  medico,
  sinaisSintomas,
  condicoesJustificam,
  resultadosProvas,
  cidPrincipal,
  cidSecundario,
  cidCausasAssociadas,
  procedimento,
  clinicaNome,
  caraterNome,
  dataSolicitacao,
  mesmoEstabelecimentoExecutante = true,
  estabelecimento,
}: LaudoAihDocumentoProps) {
  const clinicName =
    estabelecimento?.nome ||
    process.env.NEXT_PUBLIC_CLINIC_NAME ||
    process.env.NEXT_PUBLIC_APP_NAME ||
    'CBIMedDocs';
  const clinicCnes = estabelecimento?.cnes || '';

  return (
    <Flex
      bg="white"
      color="black"
      p={4}
      w="210mm"
      minH="297mm"
      direction="column"
      fontFamily="body"
      fontSize="10px"
      textTransform="uppercase"
      lineHeight="tight"
      _print={{ boxShadow: 'none', p: 0 }}
    >
      <CabecalhoInstituicao />

      {/* CABEÇALHO SUS */}
      <Flex border="2px solid black" mb={1}>
        <Flex w="25%" align="center" justify="center" borderRight="2px solid black" p={2}>
          <Box textAlign="center" fontWeight="bold" fontSize="lg">
            SUS
          </Box>
        </Flex>
        <Flex
          w="75%"
          textAlign="center"
          fontWeight="bold"
          fontSize="sm"
          align="center"
          justify="center"
          p={2}
        >
          LAUDO PARA SOLICITAÇÃO DE AUTORIZAÇÃO
          <br /> DE INTERNAÇÃO HOSPITALAR
        </Flex>
      </Flex>

      {/* IDENTIFICAÇÃO DO ESTABELECIMENTO */}
      <Box border="2px solid black" mb={1} position="relative" pt={3} pb={1} px={1}>
        <chakra.span position="absolute" top="-10px" left={2} bg="white" px={1} fontWeight="bold">
          IDENTIFICAÇÃO DO ESTABELECIMENTO DE SAÚDE
        </chakra.span>
        <Flex border="1px solid black" mb={1}>
          <Box w="75%" p={1} borderRight="1px solid black">
            1 - NOME DO ESTABELECIMENTO SOLICITANTE
            <br />
            <chakra.b fontSize="xs">{clinicName}</chakra.b>
          </Box>
          <Box w="25%" p={1}>
            2 - CNES
            <br />
            <chakra.b fontSize="xs">{clinicCnes}</chakra.b>
          </Box>
        </Flex>
        <Flex border="1px solid black">
          <Box w="75%" p={1} borderRight="1px solid black">
            3 - NOME DO ESTABELECIMENTO EXECUTANTE
            <br />
            {mesmoEstabelecimentoExecutante ? (
              <chakra.b fontSize="xs">{clinicName}</chakra.b>
            ) : (
              <br />
            )}
          </Box>
          <Box w="25%" p={1}>
            4 - CNES
            <br />
            {mesmoEstabelecimentoExecutante ? (
              <chakra.b fontSize="xs">{clinicCnes}</chakra.b>
            ) : (
              <br />
            )}
          </Box>
        </Flex>
      </Box>

      {/* IDENTIFICAÇÃO DO PACIENTE */}
      <Box border="2px solid black" mb={1} position="relative" pt={3} pb={1} px={1}>
        <chakra.span position="absolute" top="-10px" left={2} bg="white" px={1} fontWeight="bold">
          IDENTIFICAÇÃO DO PACIENTE
        </chakra.span>

        <Flex border="1px solid black" mb={1}>
          <Box w="80%" p={1} borderRight="1px solid black">
            5 - NOME DO PACIENTE
            <br />
            <chakra.b fontSize="11px">{paciente?.nome || ''}</chakra.b>
          </Box>
          <Box w="20%" p={1}>
            6 - Nº DO PRONTUÁRIO
            <br />
            <chakra.b>{paciente?.numero_prontuario || paciente?.id || ''}</chakra.b>
          </Box>
        </Flex>

        <Flex border="1px solid black" mb={1}>
          <Box w="40%" p={1}>
            7 - CARTÃO NACIONAL DE SAÚDE (CNS) / CPF
            <br />
            <chakra.b>
              {paciente?.cartao_sus || (paciente?.cpf ? maskCPF(paciente.cpf) : '')}
            </chakra.b>
          </Box>
          <Box w="20%" p={1} textAlign="center" borderLeft="1px solid black">
            8 - DATA DE NASCIMENTO
            <br />
            <chakra.b>{formatarDataBR(paciente?.data_nascimento)}</chakra.b>
          </Box>
          <Box w="10%" p={1} textAlign="center" borderLeft="1px solid black">
            SEXO
            <br />
            <chakra.b>
              M [{paciente?.sexo === 'M' ? 'X' : ' '}] F [{paciente?.sexo === 'F' ? 'X' : ' '}]
            </chakra.b>
          </Box>
          <Box w="15%" p={1} textAlign="center" borderLeft="1px solid black">
            10 - RAÇA/COR
            <br />
            <chakra.b>{paciente?.raca_cor || ''}</chakra.b>
          </Box>
          <Box w="15%" p={1} textAlign="center" borderLeft="1px solid black">
            10.1 - ETNIA
            <br />
            <br />
          </Box>
        </Flex>

        <Flex border="1px solid black" mb={1}>
          <Box w="75%" p={1}>
            11 - NOME DA MÃE
            <br />
            <chakra.b>{paciente?.nome_mae || ''}</chakra.b>
          </Box>
          <Box w="25%" p={1} borderLeft="1px solid black">
            12 - TELEFONE DE CONTATO
            <br />
            <chakra.b>{maskTelefone(paciente?.telefone || '')}</chakra.b>
          </Box>
        </Flex>

        <Flex border="1px solid black" mb={1}>
          <Box w="75%" p={1}>
            13 - NOME DO RESPONSÁVEL
            <br />
            <br />
          </Box>
          <Box w="25%" p={1} borderLeft="1px solid black">
            14 - TELEFONE RESPONSÁVEL
            <br />
            <br />
          </Box>
        </Flex>

        <Flex border="1px solid black" mb={1}>
          <Box w="full" p={1}>
            15 - ENDEREÇO (RUA, Nº, BAIRRO)
            <br />
            <chakra.b>{[paciente?.endereco, paciente?.numero, paciente?.bairro].filter(Boolean).join(', ')}</chakra.b>
          </Box>
        </Flex>

        <Flex border="1px solid black">
          <Box w="60%" p={1}>
            16 - MUNICÍPIO DE RESIDÊNCIA
            <br />
            <chakra.b>{paciente?.cidade}</chakra.b>
          </Box>
          <Box w="20%" p={1} textAlign="center" borderLeft="1px solid black">
            17 - CÓD. IBGE MUNICÍPIO
            <br />
            <br />
          </Box>
          <Box w="10%" p={1} textAlign="center" borderLeft="1px solid black">
            18 - UF
            <br />
            <chakra.b>{paciente?.uf}</chakra.b>
          </Box>
          <Box w="10%" p={1} textAlign="center" borderLeft="1px solid black">
            19 - CEP
            <br />
            <chakra.b>{maskCEP(paciente?.cep || '')}</chakra.b>
          </Box>
        </Flex>
      </Box>

      {/* JUSTIFICATIVA DA INTERNAÇÃO */}
      <Box border="2px solid black" mb={1} position="relative" pt={3} pb={1} px={1}>
        <chakra.span
          position="absolute"
          top="-10px"
          left={2}
          bg="white"
          px={1}
          fontWeight="bold"
          fontSize="sm"
        >
          JUSTIFICATIVA DA INTERNAÇÃO
        </chakra.span>

        <Box border="1px solid black" mb={1} minH="60px" p={1}>
          20 - PRINCIPAIS SINAIS E SINTOMAS CLÍNICOS
          <br />
          <chakra.span fontWeight="bold" whiteSpace="pre-wrap">
            {sinaisSintomas}
          </chakra.span>
        </Box>

        <Box border="1px solid black" mb={1} minH="60px" p={1}>
          21 - CONDIÇÕES QUE JUSTIFICAM A INTERNAÇÃO
          <br />
          <chakra.span fontWeight="bold" whiteSpace="pre-wrap">
            {condicoesJustificam}
          </chakra.span>
        </Box>

        <Box border="1px solid black" mb={1} minH="60px" p={1}>
          22 - PRINCIPAIS RESULTADOS DE PROVAS DIAGNÓSTICAS (RESULTADOS DE EXAMES REALIZADOS)
          <br />
          <chakra.span fontWeight="bold" whiteSpace="pre-wrap">
            {resultadosProvas}
          </chakra.span>
        </Box>

        <Flex border="1px solid black">
          <Box w="50%" p={1}>
            23 - DIAGNÓSTICO INICIAL
            <br />
            <chakra.b fontSize="11px">{cidPrincipal?.descricao || ''}</chakra.b>
          </Box>
          <Box w="16.666%" p={1} textAlign="center" borderLeft="1px solid black">
            24 - CID PRINCIPAL
            <br />
            <chakra.b fontSize="sm">{cidPrincipal?.codigo || ''}</chakra.b>
          </Box>
          <Box w="16.666%" p={1} textAlign="center" borderLeft="1px solid black">
            25 - CID SECUNDÁRIO
            <br />
            <chakra.b fontSize="sm">{cidSecundario?.codigo || ''}</chakra.b>
          </Box>
          <Box w="16.666%" p={1} textAlign="center" borderLeft="1px solid black">
            26 - CID CAUSAS ASSOC.
            <br />
            <chakra.b fontSize="sm">{cidCausasAssociadas?.codigo || ''}</chakra.b>
          </Box>
        </Flex>
      </Box>

      {/* PROCEDIMENTO SOLICITADO */}
      <Box border="2px solid black" mb={1} position="relative" pt={3} pb={1} px={1}>
        <chakra.span
          position="absolute"
          top="-10px"
          left="50%"
          transform="translateX(-50%)"
          bg="white"
          px={2}
          fontWeight="bold"
        >
          PROCEDIMENTO SOLICITADO
        </chakra.span>

        <Flex border="1px solid black" mb={1}>
          <Box w="75%" p={1}>
            27 - DESCRIÇÃO DO PROCEDIMENTO SOLICITADO
            <br />
            <chakra.b fontSize="11px">{procedimento?.nome || ''}</chakra.b>
          </Box>
          <Box w="25%" p={1} textAlign="center" borderLeft="1px solid black">
            28 - CÓDIGO DO PROCEDIMENTO
            <br />
            <chakra.b fontSize="xs">{procedimento?.codigo || ''}</chakra.b>
          </Box>
        </Flex>

        <Flex border="1px solid black" mb={1}>
          <Box w="25%" p={1}>
            29 - CLÍNICA
            <br />
            <chakra.b>{clinicaNome}</chakra.b>
          </Box>
          <Box w="25%" p={1} borderLeft="1px solid black">
            30 - CARÁTER DA INTERNAÇÃO
            <br />
            <chakra.b>{caraterNome}</chakra.b>
          </Box>
          <Box w="50%" p={1} borderLeft="1px solid black">
            31 / 32 - CPF DO PROFISSIONAL SOLICITANTE/ASSISTENTE
            <br />
            <chakra.b>{medico?.cpf ? maskCPF(medico.cpf) : ''}</chakra.b>
          </Box>
        </Flex>

        <Flex border="1px solid black">
          <Box w="40%" p={1}>
            33 - NOME DO PROFISSIONAL SOLICITANTE / ASSISTENTE
            <br />
            <chakra.b>DR(A). {medico?.nome || ''}</chakra.b>
          </Box>
          <Box w="20%" p={1} textAlign="center" borderLeft="1px solid black">
            34 - DATA DA SOLICITAÇÃO
            <br />
            <chakra.b>
              {dataSolicitacao
                ? formatarDataBR(dataSolicitacao)
                : new Date().toLocaleDateString('pt-BR')}
            </chakra.b>
          </Box>
          <Flex
            w="40%"
            p={1}
            textAlign="center"
            direction="column"
            justify="end"
            borderLeft="1px solid black"
          >
            <Box borderTop="1px solid black" w="75%" mx="auto" mt={6} />
            <chakra.span>35 - ASSINATURA E CARIMBO (Nº DO REGISTRO)</chakra.span>
          </Flex>
        </Flex>
      </Box>

      {/* ESPAÇO FLEXÍVEL */}
      <Box flex={1} />

      {/* CAUSAS EXTERNAS E AUTORIZAÇÃO */}
      <Box border="2px solid black" position="relative" pt={3} pb={1} px={1}>
        <Flex border="1px solid black" mb={1} h={16}>
          <Flex w="50%" p={1} direction="column" justify="space-between">
            <chakra.span>46 - NOME DO PROFISSIONAL AUTORIZADOR</chakra.span>
            <Box
              textAlign="center"
              fontWeight="bold"
              fontSize="sm"
              borderTop="1px dashed"
              borderColor="gray.400"
              mt={2}
            >
              USO EXCLUSIVO DO AUDITOR
            </Box>
          </Flex>
          <Box w="25%" p={1} borderLeft="1px solid black">
            47 - CÓD. ORGÃO EMISSOR
            <br />
            <br />
          </Box>
          <Box w="25%" p={1} borderLeft="1px solid black">
            52 - Nº DA AUTORIZAÇÃO DE INTERNAÇÃO
            <br />
            <br />
          </Box>
        </Flex>

        <Flex border="1px solid black">
          <Box w="33.333%" p={1}>
            48 - DOCUMENTO DO PROFISSIONAL
            <br />
            <br />
          </Box>
          <Box w="25%" p={1} textAlign="center" borderLeft="1px solid black">
            50 - DATA DA AUTORIZAÇÃO
            <br />
            <chakra.b>____ / ____ / ______</chakra.b>
          </Box>
          <Flex
            w="41.666%"
            p={1}
            textAlign="center"
            direction="column"
            justify="end"
            borderLeft="1px solid black"
          >
            <Box borderTop="1px solid black" w="75%" mx="auto" mt={6} />
            <chakra.span>51 - ASSINATURA E CARIMBO</chakra.span>
          </Flex>
        </Flex>
      </Box>
    </Flex>
  );
}
