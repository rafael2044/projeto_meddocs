'use client';

import { useRef, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { Badge, Box, Button, Flex, Heading, HStack, IconButton, Stack, Text } from '@chakra-ui/react';
import { maskCartaoSUS, maskCPF, maskTelefone } from '@/utils/masks';
import { formatarEndereco } from '@/utils/endereco';
import { Icon } from '@iconify/react';

interface FichaInternacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  dadosInternacao: any | null;
}

type ModoImpressao = 'COMPLETO' | 'FICHA' | 'TERMO';

export function FichaInternacaoModal({ isOpen, onClose, dadosInternacao }: FichaInternacaoModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [modoImpressao, setModoImpressao] = useState<ModoImpressao>('COMPLETO');

  const imprimirFicha = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Ficha_Termo_Internacao_${dadosInternacao?.paciente?.nome?.replace(/\s+/g, '_') || 'Doc'}`,
    onAfterPrint: () => toast.success('Documento enviado para impressão!'),
  });

  const calcularIdade = (dataNasc?: string) => {
    if (!dataNasc) return '—';
    const hoje = new Date();
    const nascimento = new Date(dataNasc);
    if (Number.isNaN(nascimento.getTime())) return '—';
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const m = hoje.getMonth() - nascimento.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) idade--;
    return `${idade} Anos`;
  };

  const formatarData = (iso?: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
  };

  const formatarHora = (iso?: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatarDataHora = (iso?: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? '—'
      : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };

  if (!isOpen || !dadosInternacao) return null;

  const laudoAih = dadosInternacao.laudo_aih || null;
  const paciente = dadosInternacao.paciente || {};
  const estabelecimentoNome =
    laudoAih?.estabelecimento?.nome || process.env.NEXT_PUBLIC_APP_NAME || 'CLINICSMART';
  const estabelecimentoCnes = laudoAih?.estabelecimento?.cnes || '';

  const statusAtualLabel =
    dadosInternacao.status === 'ATIVA'
      ? dadosInternacao.data_alta_medica
        ? 'INTERNADO (AGUARDANDO ALTA HOSPITALAR)'
        : 'INTERNAÇÃO ATIVA'
      : dadosInternacao.status === 'OBITO'
        ? 'ENCERRADA — ÓBITO'
        : dadosInternacao.status === 'ALTA'
          ? 'ENCERRADA — ALTA HOSPITALAR'
          : dadosInternacao.status || 'ATIVA';

  const cidPrincipal = dadosInternacao.cid_principal || laudoAih?.cid_principal || null;
  const cidSecundario = laudoAih?.cid_secundario || null;
  const cidCausas = laudoAih?.cid_causas_associadas || null;
  const procedimento = dadosInternacao.procedimento || laudoAih?.procedimento || null;
  const carater = dadosInternacao.carater || laudoAih?.carater || null;
  const clinica = dadosInternacao.clinica || laudoAih?.clinica || null;
  const especialidade = dadosInternacao.especialidade || laudoAih?.especialidade || null;
  const medico = dadosInternacao.medico || laudoAih?.medico_solicitante || dadosInternacao.profissional || null;
  const condicaoAltaNome = dadosInternacao.condicao_alta_opcao?.nome || dadosInternacao.condicao_alta || null;

  const mostrarFicha = modoImpressao === 'COMPLETO' || modoImpressao === 'FICHA';
  const mostrarTermo = modoImpressao === 'COMPLETO' || modoImpressao === 'TERMO';

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 10mm; size: A4; }
          body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .meddocs-page-break { page-break-after: always; break-after: page; }
        }
      `}</style>

      <Flex
        position="fixed"
        inset={0}
        zIndex={90}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
      >
        <Flex
          bg="bg.surface"
          color="fg.primary"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="5xl"
          h="90vh"
          direction="column"
          overflow="hidden"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
          _print={{
            shadow: 'none',
            border: 'none',
            rounded: 'none',
            w: 'full',
            maxW: 'none',
            h: 'auto',
          }}
        >
          {/* Cabeçalho do Modal (Não aparece na impressão) */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            justify="space-between"
            align="flex-start"
            gap={3}
            flexWrap="wrap"
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <Box minW={0}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                DOCUMENTO HOSPITALAR • IMPRESSÃO A4
              </Text>
              <Heading
                as="h2"
                fontSize="2xl"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                mt={0.5}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Ficha e Termo de Internação
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                A Ficha de Internação é impressa primeiro, seguida pelo Termo de Responsabilidade
              </Text>
            </Box>

            <HStack gap={2} flexWrap="wrap" align="center">
              <HStack
                gap={1}
                p={1}
                bg="bg.subtle"
                rounded="sm"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                {(
                  [
                    ['COMPLETO', 'Ficha + Termo'],
                    ['FICHA', 'Só Ficha'],
                    ['TERMO', 'Só Termo'],
                  ] as [ModoImpressao, string][]
                ).map(([chave, rotulo]) => {
                  const ativo = modoImpressao === chave;
                  return (
                    <Button
                      key={chave}
                      type="button"
                      size="xs"
                      rounded="sm"
                      px={2.5}
                      h="28px"
                      variant={ativo ? 'solid' : 'ghost'}
                      bg={ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'transparent'}
                      color={ativo ? 'white' : 'fg.secondary'}
                      _hover={
                        ativo
                          ? { bg: { base: 'brand.700', _dark: 'brand.400' } }
                          : { bg: 'bg.surface', color: 'fg.primary' }
                      }
                      fontFamily="mono"
                      fontSize="11px"
                      fontWeight="700"
                      onClick={() => setModoImpressao(chave)}
                    >
                      {rotulo}
                    </Button>
                  );
                })}
              </HStack>

              <IconButton
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                h="30px"
                w="30px"
                minW="30px"
                color="fg.muted"
                _hover={{
                  color: { base: 'rose.600', _dark: 'rose.400' },
                  bg: { base: 'rose.50', _dark: 'rose.950/30' },
                }}
                rounded="sm"
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Área de Visualização / Impressão */}
          <Box
            p={{ base: 4, sm: 8 }}
            flex={1}
            minH={0}
            overflowY="auto"
            bg="bg.subtle"
            _print={{ p: 0, bg: 'white' }}
          >
            <Stack
              ref={printRef}
              gap={8}
              align="center"
              _print={{ gap: 0 }}
            >
              {/* ========================================================= */}
              {/* PÁGINA 1: FICHA DE INTERNAÇÃO (COM DADOS AIH E STATUS)    */}
              {/* ========================================================= */}
              {mostrarFicha && (
                <Box
                  className={mostrarTermo ? 'meddocs-page-break' : undefined}
                  bg="white"
                  color="black"
                  p={8}
                  shadow="sm"
                  borderWidth="1px"
                  borderColor="slate.300"
                  w="full"
                  maxW="4xl"
                  fontSize="xs"
                  fontFamily="body"
                  lineHeight="tight"
                  _print={{
                    fontSize: '0.6875rem',
                    shadow: 'none',
                    border: 'none',
                    p: 0,
                    m: 0,
                    maxW: 'none',
                  }}
                >
                  {/* Cabeçalho Institucional */}
                  <Box textAlign="center" mb={4}>
                    <Heading as="h1" fontWeight="bold" fontSize="lg" textTransform="uppercase" letterSpacing="wider" color="black">
                      {estabelecimentoNome}
                    </Heading>
                    {estabelecimentoCnes && (
                      <Text fontSize="0.6875rem" color="gray.700">
                        CNES: {estabelecimentoCnes}
                      </Text>
                    )}
                    <Heading as="h2" fontWeight="bold" fontSize="md" mt={1} textDecoration="underline" color="black">
                      FICHA DE INTERNAÇÃO HOSPITALAR
                    </Heading>
                  </Box>

                  <Flex borderWidth="2px" borderColor="black" w="full" direction="column" bg="white">
                    {/* Bloco 1: Registro e Status Atual */}
                    <Flex borderBottomWidth="1px" borderColor="black" bg="gray.100" _print={{ bg: 'gray.100' }}>
                      <Box w="20%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Nº Ficha: <Text as="b" fontSize="sm">{dadosInternacao.num_ficha || dadosInternacao.id}</Text>
                      </Box>
                      <Box w="22%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Prontuário: <Text as="b" fontSize="sm">{paciente.numero_prontuario || dadosInternacao.paciente_id}</Text>
                      </Box>
                      <Box w="28%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Admissão: <b>{formatarData(dadosInternacao.data_internacao)} às {formatarHora(dadosInternacao.data_internacao)}</b>
                      </Box>
                      <Box w="30%" p={1.5}>
                        Status Atual: <Text as="b">{statusAtualLabel}</Text>
                      </Box>
                    </Flex>

                    {/* Bloco 2: Localização e Situação da Internação */}
                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="35%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Setor / Enfermaria: <Text as="b" textTransform="uppercase">{dadosInternacao.setor?.nome || '—'}</Text>
                      </Box>
                      <Box w="20%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Leito: <Text as="b" fontSize="sm">{dadosInternacao.leito?.numero || '—'}</Text>
                      </Box>
                      <Box w="18%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Permanência: <b>{dadosInternacao.quant_dias ?? 1} dia(s)</b>
                      </Box>
                      <Box w="27%" p={1.5}>
                        Laudo AIH: <b>{dadosInternacao.laudo_aih_id ? `Registrado (#${dadosInternacao.laudo_aih_id})` : 'Pendente'}</b>
                      </Box>
                    </Flex>

                    {(dadosInternacao.data_alta_medica || dadosInternacao.data_alta || condicaoAltaNome) && (
                      <Flex borderBottomWidth="1px" borderColor="black" bg="gray.50" _print={{ bg: 'gray.50' }}>
                        <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                          Alta Médica: <b>{formatarDataHora(dadosInternacao.data_alta_medica)}</b>
                        </Box>
                        <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                          Alta Hospitalar: <b>{formatarDataHora(dadosInternacao.data_alta)}</b>
                        </Box>
                        <Box w="33.333%" p={1.5}>
                          Condição de Alta: <Text as="b" textTransform="uppercase">{condicaoAltaNome || '—'}</Text>
                        </Box>
                      </Flex>
                    )}

                    {/* Seção: Identificação do Paciente */}
                    <Box px={2} py={1} bg="gray.200" borderBottomWidth="1px" borderColor="black" fontWeight="bold" textTransform="uppercase">
                      1. Identificação do Paciente
                    </Box>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="65%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Nome Completo: <Text as="b" textTransform="uppercase" fontSize="sm">{paciente.nome || '—'}</Text>
                      </Box>
                      <Box w="35%" p={1.5}>
                        Nome da Mãe: <Text as="b" textTransform="uppercase">{paciente.nome_mae || '—'}</Text>
                      </Box>
                    </Flex>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Nascimento: <b>{formatarData(paciente.data_nascimento)}</b>
                      </Box>
                      <Box w="20%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Idade: <b>{calcularIdade(paciente.data_nascimento)}</b>
                      </Box>
                      <Box w="20%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Sexo: <b>{paciente.sexo || '—'}</b>
                      </Box>
                      <Box w="35%" p={1.5}>
                        Cor/Raça: <Text as="b" textTransform="uppercase">{paciente.raca_cor || '—'}</Text>
                      </Box>
                    </Flex>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="30%" p={1.5} borderRightWidth="1px" borderColor="black">
                        CPF: <b>{maskCPF(paciente.cpf || '') || '—'}</b>
                      </Box>
                      <Box w="35%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Cartão SUS (CNS): <b>{maskCartaoSUS(paciente.cartao_sus || '') || '—'}</b>
                      </Box>
                      <Box w="35%" p={1.5}>
                        Telefone: <b>{maskTelefone(paciente.telefone || '') || '—'}</b>
                      </Box>
                    </Flex>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="full" p={1.5}>
                        Endereço: <Text as="b" textTransform="uppercase">{formatarEndereco(paciente) || '—'}</Text>
                      </Box>
                    </Flex>

                    {paciente.possui_alergias && (paciente.alergias_ativas || []).length > 0 && (
                      <Flex borderBottomWidth="1px" borderColor="black" bg="red.50" _print={{ bg: 'gray.100' }}>
                        <Box w="full" p={1.5}>
                          <Text as="b" textTransform="uppercase">ALERTA DE ALERGIA: </Text>
                          <Text as="span" textTransform="uppercase">
                            {(paciente.alergias_ativas || [])
                              .map((a: any) => `${a.descricao} (${a.gravidade})`)
                              .join(' • ')}
                          </Text>
                        </Box>
                      </Flex>
                    )}

                    {/* Seção: Dados da Admissão e Laudo AIH */}
                    <Box px={2} py={1} bg="gray.200" borderBottomWidth="1px" borderColor="black" fontWeight="bold" textTransform="uppercase">
                      2. Dados da Admissão e Laudo AIH
                    </Box>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Caráter: <Text as="b" textTransform="uppercase">{carater?.nome || '—'}</Text>
                      </Box>
                      <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Clínica: <Text as="b" textTransform="uppercase">{clinica?.nome || '—'}</Text>
                      </Box>
                      <Box w="33.333%" p={1.5}>
                        Especialidade: <Text as="b" textTransform="uppercase">{especialidade?.nome || '—'}</Text>
                      </Box>
                    </Flex>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="50%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Médico Responsável / Solicitante:{' '}
                        <Text as="b" textTransform="uppercase">{medico?.nome || '—'}</Text>
                      </Box>
                      <Box w="50%" p={1.5}>
                        Procedência: <Text as="b" textTransform="uppercase">{dadosInternacao.procedencia?.nome || '—'}</Text>
                      </Box>
                    </Flex>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="50%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Setor de Origem: <Text as="b" textTransform="uppercase">{dadosInternacao.setor_origem || '—'}</Text>
                      </Box>
                      <Box w="50%" p={1.5}>
                        Estabelecimento Solicitante:{' '}
                        <Text as="b" textTransform="uppercase">{dadosInternacao.estabelecimento_solicitante || estabelecimentoNome}</Text>
                      </Box>
                    </Flex>

                    <Flex borderBottomWidth="1px" borderColor="black">
                      <Box w="50%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Procedimento Solicitado:{' '}
                        <Text as="b" textTransform="uppercase">{procedimento?.nome || '—'}</Text>
                      </Box>
                      <Box w="50%" p={1.5}>
                        Diagnóstico Principal (CID-10):{' '}
                        <Text as="b" textTransform="uppercase">
                          {cidPrincipal ? `${cidPrincipal.codigo} - ${cidPrincipal.descricao}` : '—'}
                        </Text>
                      </Box>
                    </Flex>

                    {(cidSecundario || cidCausas) && (
                      <Flex borderBottomWidth="1px" borderColor="black">
                        <Box w="50%" p={1.5} borderRightWidth="1px" borderColor="black">
                          CID Secundário:{' '}
                          <Text as="b" textTransform="uppercase">
                            {cidSecundario ? `${cidSecundario.codigo} - ${cidSecundario.descricao}` : '—'}
                          </Text>
                        </Box>
                        <Box w="50%" p={1.5}>
                          Causas Associadas:{' '}
                          <Text as="b" textTransform="uppercase">
                            {cidCausas ? `${cidCausas.codigo} - ${cidCausas.descricao}` : '—'}
                          </Text>
                        </Box>
                      </Flex>
                    )}

                    <Box p={2} borderBottomWidth="1px" borderColor="black" minH="48px">
                      <Text fontWeight="bold" textTransform="uppercase" mb={0.5}>
                        Principais Sinais, Sintomas e Motivo da Internação:
                      </Text>
                      <Text whiteSpace="pre-wrap">
                        {laudoAih?.sinais_sintomas || dadosInternacao.motivo_internacao || '—'}
                      </Text>
                    </Box>

                    {laudoAih?.condicoes_justificam && (
                      <Box p={2} borderBottomWidth="1px" borderColor="black" minH="42px">
                        <Text fontWeight="bold" textTransform="uppercase" mb={0.5}>
                          Condições que Justificam a Internação (Laudo AIH):
                        </Text>
                        <Text whiteSpace="pre-wrap">{laudoAih.condicoes_justificam}</Text>
                      </Box>
                    )}

                    {laudoAih?.resultados_provas && (
                      <Box p={2} borderBottomWidth="1px" borderColor="black" minH="36px">
                        <Text fontWeight="bold" textTransform="uppercase" mb={0.5}>
                          Resultados de Provas Diagnósticas (Laudo AIH):
                        </Text>
                        <Text whiteSpace="pre-wrap">{laudoAih.resultados_provas}</Text>
                      </Box>
                    )}

                    {/* Seção: Acompanhante */}
                    {dadosInternacao.acompanhante && (
                      <>
                        <Box px={2} py={1} bg="gray.200" borderBottomWidth="1px" borderColor="black" fontWeight="bold" textTransform="uppercase">
                          3. Acompanhante Responsável
                        </Box>
                        <Flex borderBottomWidth="1px" borderColor="black">
                          <Box w="40%" p={1.5} borderRightWidth="1px" borderColor="black">
                            Nome: <Text as="b" textTransform="uppercase">{dadosInternacao.acompanhante.nome}</Text>
                          </Box>
                          <Box w="20%" p={1.5} borderRightWidth="1px" borderColor="black">
                            CPF: <b>{maskCPF(dadosInternacao.acompanhante.cpf || '')}</b>
                          </Box>
                          <Box w="20%" p={1.5} borderRightWidth="1px" borderColor="black">
                            Vínculo: <Text as="b" textTransform="uppercase">{dadosInternacao.acompanhante.vinculo?.nome || '—'}</Text>
                          </Box>
                          <Box w="20%" p={1.5}>
                            Telefone: <b>{maskTelefone(dadosInternacao.acompanhante.telefone || '')}</b>
                          </Box>
                        </Flex>
                      </>
                    )}

                    {/* Assinaturas da Ficha de Internação */}
                    <Flex justify="space-between" px={8} pt={12} pb={5} textAlign="center">
                      <Box w="42%">
                        <Box borderTopWidth="1px" borderColor="black" mb={1} />
                        <Text fontSize="0.625rem" fontWeight="bold">
                          Admissão / Recepção Hospitalar
                        </Text>
                      </Box>
                      <Box w="42%">
                        <Box borderTopWidth="1px" borderColor="black" mb={1} />
                        <Text fontSize="0.625rem" fontWeight="bold" textTransform="uppercase">
                          {medico?.nome ? `Dr(a). ${medico.nome}` : 'Médico Responsável'}
                        </Text>
                      </Box>
                    </Flex>
                  </Flex>

                  <Box textAlign="right" fontSize="0.625rem" color="gray.500" mt={2}>
                    Ficha de Internação • Emitida em: {new Date().toLocaleString('pt-BR')}
                  </Box>
                </Box>
              )}

              {/* ========================================================= */}
              {/* PÁGINA 2: TERMO DE INTERNAÇÃO E RESPONSABILIDADE          */}
              {/* ========================================================= */}
              {mostrarTermo && (
                <Box
                  bg="white"
                  color="black"
                  p={8}
                  shadow="sm"
                  borderWidth="1px"
                  borderColor="slate.300"
                  w="full"
                  maxW="4xl"
                  fontSize="xs"
                  fontFamily="body"
                  lineHeight="tight"
                  _print={{
                    fontSize: '0.6875rem',
                    shadow: 'none',
                    border: 'none',
                    p: 0,
                    m: 0,
                    maxW: 'none',
                  }}
                >
                  {/* CABEÇALHO CLÍNICA */}
                  <Box textAlign="center" mb={4}>
                    <Heading as="h1" fontWeight="bold" fontSize="lg" textTransform="uppercase" letterSpacing="wider" color="black">
                      {estabelecimentoNome}
                    </Heading>
                    <Heading as="h2" fontWeight="semibold" fontSize="md" mt={1} textDecoration="underline" color="black">
                      TERMO DE INTERNAÇÃO E RESPONSABILIDADE
                    </Heading>
                  </Box>

                  <Flex borderWidth="2px" borderColor="black" w="full" direction="column" bg="white">
                    {/* Linha 1: Dados de Registro */}
                    <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0} bg="gray.100" _print={{ bg: 'gray.100' }}>
                      <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Num. Ficha: <Text as="b" fontSize="sm">{dadosInternacao.num_ficha || dadosInternacao.id}</Text>
                      </Box>
                      <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Nº do Prontuário: <Text as="b" fontSize="sm">{paciente.numero_prontuario || dadosInternacao.paciente_id}</Text>
                      </Box>
                      <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Data da Internação: <b>{formatarData(dadosInternacao.data_internacao)}</b>
                      </Box>
                      <Box w="25%" p={1.5}>
                        Hora da Internação: <b>{formatarHora(dadosInternacao.data_internacao)}</b>
                      </Box>
                    </Flex>

                    {/* Linha 2: Paciente (Nome) */}
                    <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                      <Box w="full" p={1.5}>
                        Nome do Paciente: <Text as="b" textTransform="uppercase" fontSize="sm">{paciente.nome}</Text>
                      </Box>
                    </Flex>

                    {/* Linha 3: Paciente (Dados Pessoais) */}
                    <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                      <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Nascimento: <b>{formatarData(paciente.data_nascimento)}</b>
                      </Box>
                      <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Idade: <b>{calcularIdade(paciente.data_nascimento)}</b>
                      </Box>
                      <Box w="25%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Sexo: <b>{paciente.sexo || 'N/A'}</b>
                      </Box>
                      <Box w="25%" p={1.5}>
                        Cor/Raça: <Text as="b" textTransform="uppercase">{paciente.raca_cor || 'N/A'}</Text>
                      </Box>
                    </Flex>

                    {/* Linha 4: Documentos e Contatos */}
                    <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                      <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                        CPF: <b>{maskCPF(paciente.cpf || '')}</b>
                      </Box>
                      <Box w="33.333%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Cartão SUS: <b>{maskCartaoSUS(paciente.cartao_sus || '') || 'N/A'}</b>
                      </Box>
                      <Box w="33.333%" p={1.5}>
                        Telefone: <b>{maskTelefone(paciente.telefone || '') || 'N/A'}</b>
                      </Box>
                    </Flex>

                    {/* Linha 5: Endereço e Localização */}
                    <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0}>
                      <Box w="55%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Endereço: <Text as="b" textTransform="uppercase">{formatarEndereco(paciente) || 'N/A'}</Text>
                      </Box>
                      <Box w="30%" p={1.5} borderRightWidth="1px" borderColor="black">
                        Setor/Enfermaria: <Text as="b" textTransform="uppercase">{dadosInternacao.setor?.nome}</Text>
                      </Box>
                      <Box w="15%" p={1.5}>
                        Leito: <Text as="b" textTransform="uppercase" fontSize="sm">{dadosInternacao.leito?.numero}</Text>
                      </Box>
                    </Flex>

                    {/* Linha 6: Filiação */}
                    <Flex borderBottomWidth="1px" borderColor="black" flexShrink={0} bg="gray.100" _print={{ bg: 'gray.100' }}>
                      <Box w="50%" p={1.5}>
                        Nome da Mãe: <Text as="b" textTransform="uppercase">{paciente.nome_mae || 'N/A'}</Text>
                      </Box>
                    </Flex>

                    {/* TERMO DE RESPONSABILIDADE */}
                    <Box p={4} bg="white" textAlign="justify" lineHeight="relaxed">
                      <Heading as="h3" fontSize="xs" fontWeight="bold" textAlign="center" textDecoration="underline" mb={3} color="black">
                        TERMO DE AUTORIZAÇÃO E RESPONSABILIDADE
                      </Heading>
                      <Text mb={2}>
                        Autorizo o Corpo Clínico do Hospital a praticar qualquer tratamento Médico ou Cirúrgico que for julgado necessário ou prudente (Operação, Anestesia, Transfusão, Remoção ou Transferência). Tive a oportunidade de fazer perguntas, que foram respondidas satisfatoriamente. Entendo que não exista garantia absoluta sobre os resultados a serem obtidos.
                      </Text>
                      <Text mb={2}>
                        É proibida a entrada de bens e valores pessoais durante o período de internação hospitalar. O hospital não se responsabiliza pelo extravio ou dano de bens e valores não declarados e entregues formalmente à tesouraria.
                      </Text>
                      <Text mb={2}>
                        Na ocorrência da saída do paciente, fora da hipótese da alta médica, o hospital ficará isento de qualquer responsabilidade pelo mesmo e pelos seus atos.
                      </Text>
                      <Text fontWeight="bold" mt={4}>
                        Declaro que li (ou leram para mim) este documento, compreendi seu conteúdo, sou responsável pelo paciente e concordo com os termos descritos acima.
                      </Text>

                      {/* ASSINATURAS: APENAS RESPONSÁVEL NO CENTRO */}
                      <Flex justify="center" mt={16} pt={4} textAlign="center">
                        <Box w="58%">
                          <Box borderTopWidth="1px" borderColor="black" mb={1} />
                          <Text fontSize="0.625rem">Assinatura do Responsável</Text>
                        </Box>
                      </Flex>
                    </Box>
                  </Flex>

                  <Box textAlign="right" fontSize="0.625rem" color="gray.500" mt={2}>
                    Termo de Internação • Emitido em: {new Date().toLocaleString('pt-BR')}
                  </Box>
                </Box>
              )}
            </Stack>
          </Box>

          {/* Rodapé do Modal com Botões (Não aparece na impressão) */}
          <Flex
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            justify="space-between"
            align="center"
            flexWrap="wrap"
            flexShrink={0}
            gap={3}
            _print={{ display: 'none' }}
          >
            <HStack gap={2}>
              <Badge
                bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                rounded="sm"
                px={2.5}
                py={1}
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontSize="10px"
                fontWeight="700"
              >
                {modoImpressao === 'COMPLETO'
                  ? '2 páginas: 1ª Ficha de Internação → 2ª Termo de Internação'
                  : modoImpressao === 'FICHA'
                    ? '1 página: Ficha de Internação'
                    : '1 página: Termo de Internação'}
              </Badge>
            </HStack>

            <HStack gap={2.5}>
              <Button
                type="button"
                onClick={onClose}
                variant="outline"
                h="36px"
                rounded="sm"
                px={4}
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                fontWeight="600"
                fontSize="xs"
              >
                Fechar
              </Button>
              <Button
                type="button"
                onClick={() => imprimirFicha()}
                h="36px"
                rounded="sm"
                px={5}
                bg={{ base: 'brand.600', _dark: 'brand.500' }}
                color="white"
                _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                fontWeight="600"
                fontSize="xs"
              >
                <Icon icon="lucide:printer" width={15} height={15} />
                {modoImpressao === 'COMPLETO'
                  ? 'Imprimir Ficha e Termo'
                  : modoImpressao === 'FICHA'
                    ? 'Imprimir Ficha'
                    : 'Imprimir Termo'}
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
