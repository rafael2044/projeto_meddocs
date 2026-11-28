'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  SimpleGrid,
  Text,
  Textarea,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import { Atendimento } from '@/types/assistencial/atendimento';
import type { Setor } from '@/types/estoque/estoque';
import { setorService } from '@/services/setorService';
import { atendimentoService } from '@/services/atendimentoService';
import { maskCPF, maskTelefone } from '@/utils/masks';
import { exportToPDF } from '@/utils/pdfExport';
import { ErrorResponse } from '@/types/core/error';
import { AxiosError } from 'axios';
import { Icon } from '@iconify/react';

interface LaudoAihModalProps {
  isOpen: boolean;
  onClose: () => void;
  atendimento: Atendimento | null;
}

export function LaudoAihModal({ isOpen, onClose, atendimento }: LaudoAihModalProps) {
  const [sinaisSintomas, setSinaisSintomas] = useState('');
  const [condicoesJustificam, setCondicoesJustificam] = useState('');
  const [resultadosProvas, setResultadosProvas] = useState('');
  const [procedimentoSolicitado, setProcedimentoSolicitado] = useState('');
  const [clinica, setClinica] = useState<string>('');
  const [caraterInternacao, setCaraterInternacao] = useState('URGÊNCIA/EMERGÊNCIA');
  const [enfermarias, setEnfermarias] = useState<Setor[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const isSegundaVia = !!atendimento?.dados_laudo_aih;
  const componentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      carregarEnfermarias();
    }

    if (isOpen && atendimento) {
      if (isSegundaVia) {
        setSinaisSintomas(atendimento.dados_laudo_aih?.sinais_sintomas || '');
        setCondicoesJustificam(atendimento.dados_laudo_aih?.condicoes_justificam || '');
        setResultadosProvas(atendimento.dados_laudo_aih?.resultados_provas || '');
        setProcedimentoSolicitado(atendimento.dados_laudo_aih?.procedimento_solicitado || '');
        setClinica(atendimento.dados_laudo_aih?.clinica || '');
        setCaraterInternacao(atendimento.dados_laudo_aih?.carater_internacao || 'URGÊNCIA/EMERGÊNCIA');
      } else {
        setSinaisSintomas(atendimento.queixa_principal || atendimento.anamnese || '');
        setCondicoesJustificam(
          atendimento.conduta || 'Necessidade de monitoramento e intervenção hospitalar contínua.'
        );
        const examesPreenchidos = atendimento.exames?.map((e: any) => e.nome).join(', ');
        setResultadosProvas(
          examesPreenchidos
            ? `Solicitados: ${examesPreenchidos}`
            : 'Aguardando exames laboratoriais / imagem.'
        );
        setProcedimentoSolicitado('');
        setClinica('');
        setCaraterInternacao('URGÊNCIA/EMERGÊNCIA');
      }
    }
  }, [isOpen, atendimento]);

  const carregarEnfermarias = async () => {
    try {
      const res = await setorService.lists(0, 100, undefined, true, { possui_leitos: true });
      setEnfermarias(res.dados || []);
    } catch (error) {
      console.error(error);
    }
  };

  const salvarEBaixarPDF = async () => {
    if (!atendimento || !componentRef.current) return;
    setIsDownloading(true);
    const toastId = toast.loading(isSegundaVia ? 'Gerando arquivo PDF...' : 'Salvando e gerando PDF...');

    try {
      if (!isSegundaVia) {
        await atendimentoService.salvarDadosLaudoAih(atendimento.id, {
          sinais_sintomas: sinaisSintomas,
          condicoes_justificam: condicoesJustificam,
          resultados_provas: resultadosProvas,
          procedimento_solicitado: procedimentoSolicitado,
          clinica: clinica,
          carater_internacao: caraterInternacao,
        });
      }

      const fileName = `Laudo_AIH_${atendimento.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`;
      await exportToPDF(componentRef.current, fileName);
      toast.success('Download concluído!', { id: toastId });
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        'Erro ao processar PDF.' + (axiosError.response?.data.detail || axiosError.message),
        { id: toastId }
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const gerarPDF = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Laudo_AIH_${atendimento?.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`,
    onBeforePrint: async () => {
      if (!atendimento) return Promise.reject();

      if (isSegundaVia) {
        toast.success('Preparando 2ª via para impressão...', { duration: 2000, id: 'pdf-toast' });
        return Promise.resolve();
      }

      setIsSaving(true);
      toast.loading('Salvando e preparando Laudo AIH...', { id: 'pdf-toast' });

      try {
        await atendimentoService.salvarDadosLaudoAih(atendimento.id, {
          sinais_sintomas: sinaisSintomas,
          condicoes_justificam: condicoesJustificam,
          resultados_provas: resultadosProvas,
          procedimento_solicitado: procedimentoSolicitado,
          clinica: clinica,
          carater_internacao: caraterInternacao,
        });
        toast.success('Laudo salvo e pronto para impressão!', { id: 'pdf-toast' });
        return Promise.resolve();
      } catch (error) {
        toast.error('Erro ao salvar os dados do laudo. Impressão cancelada.', { id: 'pdf-toast' });
        return Promise.reject();
      } finally {
        setIsSaving(false);
      }
    },
  });

  if (!isOpen || !atendimento) return null;

  const clinicName =
    process.env.NEXT_PUBLIC_CLINIC_NAME || process.env.NEXT_PUBLIC_APP_NAME || 'CBIMedDocs';

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'semibold',
    color: 'fg.secondary',
    mb: 1.5,
  };

  const textareaStyles = {
    w: 'full',
    px: 3.5,
    py: 2.5,
    bg: 'bg.surface',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    color: 'fg.primary',
    rounded: 'xl',
    fontSize: 'sm',
    resize: 'none' as const,
    _placeholder: { color: 'fg.muted' },
    _focus: { borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' },
    _disabled: {
      bg: 'bg.muted',
      color: 'fg.muted',
      cursor: 'not-allowed',
      opacity: 0.8,
    },
  };

  const inputWithIconStyles = {
    w: 'full',
    pl: 10,
    pr: 3.5,
    py: 2.5,
    h: 'auto',
    bg: 'bg.surface',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    color: 'fg.primary',
    rounded: 'xl',
    fontSize: 'sm',
    _placeholder: { color: 'fg.muted' },
    _focus: { borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' },
    _disabled: {
      bg: 'bg.muted',
      color: 'fg.muted',
      cursor: 'not-allowed',
      opacity: 0.8,
    },
  };

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 10mm; size: A4; }
          body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <Flex
        position="fixed"
        inset={0}
        zIndex={100}
        align="center"
        justify="center"
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p={4}
        color="fg.primary"
        overflow="hidden"
        _print={{ p: 0, bg: 'white' }}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          boxShadow="2xl"
          w="full"
          maxW="7xl"
          h="92vh"
          direction="column"
          overflow="hidden"
          _print={{
            boxShadow: 'none',
            borderWidth: 0,
            rounded: 'none',
            w: 'full',
            maxW: 'none',
            h: 'auto',
          }}
        >
          {/* Cabeçalho do Modal */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            justify="space-between"
            align="center"
            flexShrink={0}
            _print={{ display: 'none' }}
          >
            <HStack gap={3.5}>
              <Flex
                w={11}
                h={11}
                rounded="xl"
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:activity" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} flexWrap="wrap">
                  <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    Emissão de Laudo AIH
                  </Heading>
                  {isSegundaVia && (
                    <Flex
                      as="span"
                      display="inline-flex"
                      align="center"
                      gap={1.5}
                      bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                      color={{ base: 'blue.700', _dark: 'blue.400' }}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                    >
                      <Icon icon="lucide:lock" width={12} height={12} />
                      Segunda Via (Leitura)
                    </Flex>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Documento de solicitação de Autorização de Internação Hospitalar
                </Text>
              </Box>
            </HStack>
            <IconButton
              type="button"
              onClick={onClose}
              disabled={isSaving}
              variant="ghost"
              size="sm"
              rounded="lg"
              color="fg.muted"
              aria-label="Fechar"
              title="Fechar"
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          <Flex
            direction={{ base: 'column', md: 'row' }}
            flex={1}
            overflow="hidden"
            _print={{ overflow: 'visible' }}
          >
            {/* CONTROLES DO LAUDO (Esquerda) */}
            <Box
              w={{ base: 'full', md: '440px' }}
              p={5}
              borderBottomWidth={{ base: '1px', md: 0 }}
              borderRightWidth={{ base: 0, md: '1px' }}
              borderColor="border.subtle"
              bg="bg.surface"
              overflowY="auto"
              flexShrink={0}
              _print={{ display: 'none' }}
            >
              <Flex direction="column" minH="full" gap={4}>
                {/* Seção 1: Revisão Clínica */}
                <VStack
                  p={5}
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={4}
                  align="stretch"
                >
                  <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w={7}
                      h={7}
                      rounded="lg"
                      bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:clipboard-list" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Revisão Clínica
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Justificativa médica para a internação
                      </Text>
                    </Box>
                  </HStack>

                  <Box>
                    <chakra.label {...labelStyles}>Principais Sinais e Sintomas</chakra.label>
                    <Textarea
                      disabled={isSegundaVia}
                      rows={3}
                      value={sinaisSintomas}
                      onChange={(e) => setSinaisSintomas(e.target.value)}
                      {...textareaStyles}
                    />
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Condições que Justificam</chakra.label>
                    <Textarea
                      disabled={isSegundaVia}
                      rows={3}
                      value={condicoesJustificam}
                      onChange={(e) => setCondicoesJustificam(e.target.value)}
                      {...textareaStyles}
                    />
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Resultados Diagnósticos</chakra.label>
                    <Textarea
                      disabled={isSegundaVia}
                      rows={2}
                      value={resultadosProvas}
                      onChange={(e) => setResultadosProvas(e.target.value)}
                      {...textareaStyles}
                    />
                  </Box>
                </VStack>

                {/* Seção 2: Parâmetros da Internação */}
                <VStack
                  p={5}
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={4}
                  align="stretch"
                >
                  <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w={7}
                      h={7}
                      rounded="lg"
                      bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:settings" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Parâmetros da Internação
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Procedimento, enfermaria e caráter
                      </Text>
                    </Box>
                  </HStack>

                  <Box>
                    <chakra.label {...labelStyles}>Procedimento Solicitado</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:file-check" width={16} height={16} />
                      </Box>
                      <Input
                        disabled={isSegundaVia}
                        type="text"
                        value={procedimentoSolicitado}
                        onChange={(e) => setProcedimentoSolicitado(e.target.value)}
                        placeholder="Ex: TRATAMENTO CLÍNICO..."
                        {...inputWithIconStyles}
                      />
                    </Box>
                  </Box>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                    <Box>
                      <chakra.label {...labelStyles}>Enfermaria</chakra.label>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex={1}
                        >
                          <Icon icon="lucide:building-2" width={16} height={16} />
                        </Box>
                        <NativeSelect.Root disabled={isSegundaVia}>
                          <NativeSelect.Field
                            value={clinica}
                            onChange={(e) => setClinica(e.target.value)}
                            pl={10}
                            pr={8}
                            py={2.5}
                            h="auto"
                            bg="bg.surface"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            color="fg.primary"
                            rounded="xl"
                            fontSize="sm"
                          >
                            <option value="">-- Selecione --</option>
                            {enfermarias.map((enfermaria) => (
                              <option key={enfermaria.id} value={enfermaria.nome}>
                                {enfermaria.nome}
                              </option>
                            ))}
                          </NativeSelect.Field>
                          <NativeSelect.Indicator />
                        </NativeSelect.Root>
                      </Box>
                    </Box>

                    <Box>
                      <chakra.label {...labelStyles}>Caráter</chakra.label>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex={1}
                        >
                          <Icon icon="lucide:alert-circle" width={16} height={16} />
                        </Box>
                        <NativeSelect.Root disabled={isSegundaVia}>
                          <NativeSelect.Field
                            value={caraterInternacao}
                            onChange={(e) => setCaraterInternacao(e.target.value)}
                            pl={10}
                            pr={8}
                            py={2.5}
                            h="auto"
                            bg="bg.surface"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            color="fg.primary"
                            rounded="xl"
                            fontSize="sm"
                          >
                            <option value="URGÊNCIA/EMERGÊNCIA">Urgência</option>
                            <option value="ELETIVO">Eletivo</option>
                          </NativeSelect.Field>
                          <NativeSelect.Indicator />
                        </NativeSelect.Root>
                      </Box>
                    </Box>
                  </SimpleGrid>
                </VStack>

                <VStack mt="auto" pt={4} gap={2.5} align="stretch">
                  <Button
                    type="button"
                    onClick={() => gerarPDF()}
                    disabled={isSaving || isDownloading}
                    w="full"
                    colorPalette="blue"
                    fontWeight="semibold"
                    fontSize="xs"
                    rounded="xl"
                    px={5}
                    py={2.5}
                    h="auto"
                    boxShadow="xs"
                    gap={2}
                  >
                    <Icon icon="lucide:printer" width={16} height={16} />
                    {isSegundaVia ? 'Imprimir 2ª Via' : isSaving ? 'Salvando...' : 'Salvar e Imprimir'}
                  </Button>

                  <Button
                    type="button"
                    onClick={salvarEBaixarPDF}
                    disabled={isSaving || isDownloading}
                    w="full"
                    variant="subtle"
                    bg="bg.muted"
                    color="fg.primary"
                    fontWeight="semibold"
                    fontSize="xs"
                    rounded="xl"
                    px={5}
                    py={2.5}
                    h="auto"
                    gap={2}
                  >
                    <Icon icon="lucide:download" width={16} height={16} />
                    {isDownloading ? 'Gerando...' : 'Baixar em PDF'}
                  </Button>
                </VStack>
              </Flex>
            </Box>

            {/* VISUALIZAÇÃO DO LAUDO (DOCUMENTO MANTIDO INTACTO) */}
            <Box
              flex={1}
              p={{ base: 4, sm: 8 }}
              overflowY="auto"
              bg={{ base: 'slate.200/50', _dark: 'slate.950' }}
              _print={{ w: 'full', p: 0, bg: 'white', overflow: 'visible' }}
            >
              <Flex justify="center" align="start">
                <Box
                  ref={componentRef}
                  w="fit-content"
                  borderWidth="1px"
                  borderColor="slate.200"
                  boxShadow="2xl"
                  bg="white"
                  _print={{ w: 'full', boxShadow: 'none', borderWidth: 0 }}
                >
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
                    {/* CABEÇALHO SUS */}
                    <Flex border="2px solid black" mb={1}>
                      <Flex
                        w="25%"
                        align="center"
                        justify="center"
                        borderRight="2px solid black"
                        p={2}
                      >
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
                      <chakra.span
                        position="absolute"
                        top="-10px"
                        left={2}
                        bg="white"
                        px={1}
                        fontWeight="bold"
                      >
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
                          <chakra.b>{/* CNES AQUI */}</chakra.b>
                        </Box>
                      </Flex>
                      <Flex border="1px solid black">
                        <Box w="75%" p={1} borderRight="1px solid black">
                          3 - NOME DO ESTABELECIMENTO EXECUTANTE
                          <br />
                          <br />
                        </Box>
                        <Box w="25%" p={1}>
                          4 - CNES
                          <br />
                          <br />
                        </Box>
                      </Flex>
                    </Box>

                    {/* IDENTIFICAÇÃO DO PACIENTE */}
                    <Box border="2px solid black" mb={1} position="relative" pt={3} pb={1} px={1}>
                      <chakra.span
                        position="absolute"
                        top="-10px"
                        left={2}
                        bg="white"
                        px={1}
                        fontWeight="bold"
                      >
                        IDENTIFICAÇÃO DO PACIENTE
                      </chakra.span>

                      <Flex border="1px solid black" mb={1}>
                        <Box w="80%" p={1} borderRight="1px solid black">
                          5 - NOME DO PACIENTE
                          <br />
                          <chakra.b fontSize="11px">{atendimento.paciente?.nome}</chakra.b>
                        </Box>
                        <Box w="20%" p={1}>
                          6 - Nº DO PRONTUÁRIO
                          <br />
                          <chakra.b>{atendimento.paciente?.numero_prontuario || atendimento.paciente_id}</chakra.b>
                        </Box>
                      </Flex>

                      <Flex border="1px solid black" mb={1}>
                        <Box w="40%" p={1}>
                          7 - CARTÃO NACIONAL DE SAÚDE (CNS) / CPF
                          <br />
                          <chakra.b>{atendimento.paciente?.cpf ? maskCPF(atendimento.paciente.cpf) : ''}</chakra.b>
                        </Box>
                        <Box w="20%" p={1} textAlign="center" borderLeft="1px solid black">
                          8 - DATA DE NASCIMENTO
                          <br />
                          <chakra.b>
                            {new Date(atendimento.paciente?.data_nascimento || '').toLocaleDateString('pt-BR')}
                          </chakra.b>
                        </Box>
                        <Box w="10%" p={1} textAlign="center" borderLeft="1px solid black">
                          SEXO
                          <br />
                          <chakra.b>
                            M [{atendimento.paciente?.sexo === 'M' ? 'X' : ' '}] F [
                            {atendimento.paciente?.sexo === 'F' ? 'X' : ' '}]
                          </chakra.b>
                        </Box>
                        <Box w="15%" p={1} textAlign="center" borderLeft="1px solid black">
                          10 - RAÇA/COR
                          <br />
                          <chakra.b>{atendimento.paciente?.raca_cor || ''}</chakra.b>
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
                          <chakra.b>{atendimento.paciente?.nome_mae || ''}</chakra.b>
                        </Box>
                        <Box w="25%" p={1} borderLeft="1px solid black">
                          12 - TELEFONE DE CONTATO
                          <br />
                          <chakra.b>{maskTelefone(atendimento.paciente?.telefone || '')}</chakra.b>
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
                          <chakra.b>{atendimento.paciente?.endereco || ''}</chakra.b>
                        </Box>
                      </Flex>

                      <Flex border="1px solid black">
                        <Box w="60%" p={1}>
                          16 - MUNICÍPIO DE RESIDÊNCIA
                          <br />
                          <br />
                        </Box>
                        <Box w="20%" p={1} textAlign="center" borderLeft="1px solid black">
                          17 - CÓD. IBGE MUNICÍPIO
                          <br />
                          <br />
                        </Box>
                        <Box w="10%" p={1} textAlign="center" borderLeft="1px solid black">
                          18 - UF
                          <br />
                          <br />
                        </Box>
                        <Box w="10%" p={1} textAlign="center" borderLeft="1px solid black">
                          19 - CEP
                          <br />
                          <br />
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
                          <chakra.b fontSize="11px">{atendimento.cid?.descricao || ''}</chakra.b>
                        </Box>
                        <Box w="16.666%" p={1} textAlign="center" borderLeft="1px solid black">
                          24 - CID PRINCIPAL
                          <br />
                          <chakra.b fontSize="sm">{atendimento.cid?.codigo || ''}</chakra.b>
                        </Box>
                        <Box w="16.666%" p={1} textAlign="center" borderLeft="1px solid black">
                          25 - CID SECUNDÁRIO
                          <br />
                          <br />
                        </Box>
                        <Box w="16.666%" p={1} textAlign="center" borderLeft="1px solid black">
                          26 - CID CAUSAS ASSOC.
                          <br />
                          <br />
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
                          <chakra.b fontSize="11px">{procedimentoSolicitado}</chakra.b>
                        </Box>
                        <Box w="25%" p={1} textAlign="center" borderLeft="1px solid black">
                          28 - CÓDIGO DO PROCEDIMENTO
                          <br />
                          <br />
                        </Box>
                      </Flex>

                      <Flex border="1px solid black" mb={1}>
                        <Box w="25%" p={1}>
                          29 - CLÍNICA
                          <br />
                          <chakra.b>{clinica}</chakra.b>
                        </Box>
                        <Box w="25%" p={1} borderLeft="1px solid black">
                          30 - CARÁTER DA INTERNAÇÃO
                          <br />
                          <chakra.b>{caraterInternacao}</chakra.b>
                        </Box>
                        <Box w="50%" p={1} borderLeft="1px solid black">
                          31 / 32 - CPF DO PROFISSIONAL SOLICITANTE/ASSISTENTE
                          <br />
                          <br />
                        </Box>
                      </Flex>

                      <Flex border="1px solid black">
                        <Box w="40%" p={1}>
                          33 - NOME DO PROFISSIONAL SOLICITANTE / ASSISTENTE
                          <br />
                          <chakra.b>DR(A). {atendimento.profissional?.nome}</chakra.b>
                        </Box>
                        <Box w="20%" p={1} textAlign="center" borderLeft="1px solid black">
                          34 - DATA DA SOLICITAÇÃO
                          <br />
                          <chakra.b>{new Date().toLocaleDateString('pt-BR')}</chakra.b>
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

                    {/* ESPAÇO FLEXÍVEL PARA PREENCHER A FOLHA (Se necessário) */}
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
                </Box>
              </Flex>
            </Box>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}
