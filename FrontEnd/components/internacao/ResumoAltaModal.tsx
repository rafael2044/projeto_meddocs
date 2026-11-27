'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  IconButton,
  Spinner,
  Stack,
  Text,
  Textarea,
  VisuallyHidden,
  chakra,
} from '@chakra-ui/react';
import { internacaoService } from '@/services/internacaoService';
import { CondicaoAlta } from '@/types/internacao/internacao';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface ResumoAltaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  internacao: any | null;
}

export function ResumoAltaModal({ isOpen, onClose, onSuccess, internacao }: ResumoAltaModalProps) {
  const [step, setStep] = useState<'FORM' | 'PRINT'>('FORM');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  // --- ESTADOS DO FORMULÁRIO DE ALTA ---
  const [diagnosticoFinal, setDiagnosticoFinal] = useState('');
  const [resumoInternacao, setResumoInternacao] = useState('');
  const [orientacoes, setOrientacoes] = useState('');
  const [condicaoAlta, setCondicaoAlta] = useState<CondicaoAlta>(CondicaoAlta.MELHORA);

  const printRef = useRef<HTMLDivElement>(null);

  // Variável para saber se já é uma alta finalizada
  const isJaTeveAlta = internacao?.status === 'ALTA' || internacao?.status === 'OBITO';

  useEffect(() => {
    if (isOpen && internacao) {
      setErro('');
      if (isJaTeveAlta) {
        setDiagnosticoFinal(internacao.diagnostico_alta || '');
        setResumoInternacao(internacao.resumo_alta || '');
        setOrientacoes(internacao.orientacoes_alta || '');
        setCondicaoAlta(internacao.condicao_alta || CondicaoAlta.MELHORA);
        setStep('PRINT');
      } else {
        // PRIMEIRA VIA: Limpa tudo e mostra o formulário
        setDiagnosticoFinal(internacao.motivo_internacao || '');
        setResumoInternacao('');
        setOrientacoes('');
        setCondicaoAlta(CondicaoAlta.MELHORA);
        setStep('FORM');
      }
    }
  }, [isOpen, internacao, isJaTeveAlta]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!diagnosticoFinal.trim()) {
      setErro('Informe o diagnóstico final.');
      return;
    }
    if (!resumoInternacao.trim()) {
      setErro('Preencha o resumo da internação.');
      return;
    }

    setErro('');
    setSalvando(true);

    try {
      // 1. Chama a API para registrar a alta e liberar o leito
      await internacaoService.realizarAlta(internacao.id, {
        diagnostico_alta: diagnosticoFinal,
        resumo_alta: resumoInternacao,
        orientacoes_alta: orientacoes,
        condicao_alta: condicaoAlta as CondicaoAlta,
      });

      toast.success('Alta realizada com sucesso! Leito liberado.');

      if (onSuccess) onSuccess();

      // 2. Avança para a tela de impressão
      setStep('PRINT');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao registrar a alta.');
    } finally {
      setSalvando(false);
    }
  };

  const imprimirFicha = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Resumo_Alta_${internacao?.paciente?.nome?.replace(/\s+/g, '_') || 'Paciente'}`,
    onAfterPrint: () => toast.success('Documento enviado para impressão!')
  });

  if (!isOpen || !internacao) return null;

  const dataAtual = new Date().toLocaleDateString('pt-BR');
  const horaAtual = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  // Se for segunda via, usa a data original da alta. Se for agora, usa a data atual.
  const dataAltaDocumento = internacao.data_alta ? new Date(internacao.data_alta).toLocaleDateString('pt-BR') : dataAtual;

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 12mm; size: A4; }
          body { background: white !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <Flex
        position="fixed"
        inset={0}
        zIndex={80}
        align="center"
        justify="center"
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p={4}
      >
        {/* ========================================================= */}
        {/* PASSO 1: FORMULÁRIO DE ALTA (Só aparece se estiver ATIVA) */}
        {/* ========================================================= */}
        {step === 'FORM' && !isJaTeveAlta && (
          <Flex
            bg="bg.surface"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="3xl"
            direction="column"
            overflow="hidden"
            maxH="95vh"
          >
            {/* Header */}
            <Flex
              px={6}
              py={5}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              justify="space-between"
              align="center"
              flexShrink={0}
            >
              <Flex align="center" gap={3}>
                <Flex
                  p={2}
                  bg={{ base: 'emerald.100', _dark: 'emerald.900/30' }}
                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  rounded="lg"
                >
                  <Icon icon="lucide:check-circle" width={24} height={24} />
                </Flex>
                <Box>
                  <Heading as="h2" fontSize="xl" fontWeight="bold" color="fg.primary">Registrar Alta Médica</Heading>
                  <Text fontSize="0.625rem" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mt={0.5}>
                    Paciente: <Text as="span" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>{internacao.paciente?.nome}</Text> (Leito {internacao.leito?.numero}) • Ficha: {internacao.num_ficha || internacao.id}
                  </Text>
                </Box>
              </Flex>
              <IconButton
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                color="fg.muted"
                _hover={{ color: 'red.500' }}
                rounded="xl"
              >
                <Icon icon="lucide:x" width={24} height={24} />
              </IconButton>
            </Flex>

            <Box p={6} overflowY="auto" flex={1}>
              {erro && (
                <Flex
                  mb={6}
                  p={4}
                  bg={{ base: 'red.50', _dark: 'red.950/30' }}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  rounded="xl"
                  fontSize="sm"
                  fontWeight="bold"
                  align="center"
                  gap={2}
                >
                  <Icon icon="lucide:x" width={16} height={16} />
                  {erro}
                </Flex>
              )}

              <chakra.form id="alta-form" onSubmit={handleSubmit}>
                <Stack gap={6}>
                  {/* Condição de Alta */}
                  <Box p={5} borderWidth="1px" borderColor="border.subtle" rounded="2xl" bg="bg.subtle">
                    <Text fontSize="0.625rem" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="0.2em" mb={4}>
                      Condição de Alta*
                    </Text>
                    <Grid templateColumns={{ base: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' }} gap={3}>
                      {[CondicaoAlta.MELHORA, CondicaoAlta.INALTERADO, CondicaoAlta.PIORA, CondicaoAlta.OBITO].map((cond) => {
                        const selecionada = condicaoAlta === cond;
                        return (
                          <chakra.label
                            key={cond}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            p={3}
                            borderWidth="1px"
                            rounded="xl"
                            cursor="pointer"
                            transition="all 0.15s"
                            bg={selecionada ? { base: 'emerald.50', _dark: 'emerald.900/30' } : 'bg.surface'}
                            borderColor={selecionada ? 'emerald.500' : 'border.strong'}
                            color={selecionada ? { base: 'emerald.700', _dark: 'emerald.400' } : 'fg.secondary'}
                            shadow={selecionada ? 'sm' : 'none'}
                            _hover={selecionada ? undefined : { bg: 'bg.subtle' }}
                          >
                            <VisuallyHidden>
                              <input
                                type="radio"
                                name="condicao"
                                value={cond}
                                checked={selecionada}
                                onChange={(e) => setCondicaoAlta(e.target.value as CondicaoAlta)}
                              />
                            </VisuallyHidden>
                            <Text as="span" fontWeight="black" fontSize="0.625rem" textTransform="uppercase" letterSpacing="widest">
                              {cond}
                            </Text>
                          </chakra.label>
                        );
                      })}
                    </Grid>
                  </Box>

                  {/* Diagnóstico Final */}
                  <Box>
                    <chakra.label display="block" fontSize="0.625rem" fontWeight="black" color="fg.muted" textTransform="uppercase" mb={1.5} ml={1}>
                      Diagnóstico Final*
                    </chakra.label>
                    <Textarea
                      required
                      rows={2}
                      value={diagnosticoFinal}
                      onChange={(e) => setDiagnosticoFinal(e.target.value)}
                      px={4}
                      py={3}
                      borderColor="border.strong"
                      rounded="xl"
                      bg="bg.surface"
                      color="fg.primary"
                      resize="none"
                      fontSize="sm"
                      fontWeight="medium"
                    />
                  </Box>

                  {/* Resumo da Internação */}
                  <Box>
                    <chakra.label display="block" fontSize="0.625rem" fontWeight="black" color="fg.muted" textTransform="uppercase" mb={1.5} ml={1}>
                      Resumo de Internação e Procedimentos Realizados*
                    </chakra.label>
                    <Textarea
                      required
                      rows={4}
                      value={resumoInternacao}
                      onChange={(e) => setResumoInternacao(e.target.value)}
                      placeholder="Descreva a evolução do paciente, principais exames e procedimentos realizados..."
                      px={4}
                      py={3}
                      borderColor="border.strong"
                      rounded="xl"
                      bg="bg.surface"
                      color="fg.primary"
                      resize="none"
                      fontSize="sm"
                      fontWeight="medium"
                    />
                  </Box>

                  {/* Orientações */}
                  <Box>
                    <chakra.label display="block" fontSize="0.625rem" fontWeight="black" color="fg.muted" textTransform="uppercase" mb={1.5} ml={1}>
                      Orientações Médicas e Medicações em Uso (Pós-Alta)
                    </chakra.label>
                    <Textarea
                      rows={4}
                      value={orientacoes}
                      onChange={(e) => setOrientacoes(e.target.value)}
                      placeholder="Receituário para casa, cuidados, retornos..."
                      px={4}
                      py={3}
                      borderColor="border.strong"
                      rounded="xl"
                      bg="bg.surface"
                      color="fg.primary"
                      resize="none"
                      fontSize="sm"
                      fontWeight="medium"
                    />
                  </Box>
                </Stack>
              </chakra.form>
            </Box>

            {/* Footer */}
            <Flex
              px={6}
              py={5}
              borderTopWidth="1px"
              borderColor="border.subtle"
              justify="flex-end"
              gap={3}
              bg="bg.subtle"
              flexShrink={0}
            >
              <Button
                type="button"
                onClick={onClose}
                disabled={salvando}
                variant="ghost"
                px={6}
                py={2.5}
                h="auto"
                color="fg.secondary"
                fontWeight="black"
                fontSize="0.625rem"
                textTransform="uppercase"
                letterSpacing="widest"
                w={{ base: 'full', sm: 'auto' }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="alta-form"
                disabled={salvando}
                colorPalette="emerald"
                px={8}
                py={2.5}
                h="auto"
                rounded="xl"
                fontWeight="black"
                fontSize="0.625rem"
                textTransform="uppercase"
                letterSpacing="0.2em"
                shadow="lg"
                w={{ base: 'full', sm: 'auto' }}
              >
                {salvando ? (
                  <Spinner size="xs" />
                ) : (
                  <Icon icon="lucide:check-circle" width={16} height={16} />
                )}
                Confirmar Alta
              </Button>
            </Flex>
          </Flex>
        )}

        {/* ========================================================= */}
        {/* PASSO 2: IMPRESSÃO DO RESUMO DE ALTA (Ou Segunda Via)     */}
        {/* ========================================================= */}
        {step === 'PRINT' && (
          <Flex
            bg="bg.canvas"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="4xl"
            h="95vh"
            direction="column"
            overflow="hidden"
            _print={{
              shadow: 'none',
              border: 'none',
              rounded: 'none',
              w: 'full',
              maxW: 'none',
              h: 'auto',
            }}
          >
            {/* Header da Impressão */}
            <Flex
              px={6}
              py={5}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              justify="space-between"
              align="center"
              flexShrink={0}
              _print={{ display: 'none' }}
            >
              <Flex align="center" gap={3}>
                <Flex
                  p={2}
                  bg={{ base: 'emerald.100', _dark: 'emerald.900/30' }}
                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  rounded="lg"
                >
                  <Icon icon="lucide:file-text" width={24} height={24} />
                </Flex>
                <Box>
                  <Heading as="h2" fontSize="xl" fontWeight="bold" color="fg.primary">
                    {isJaTeveAlta ? 'Segunda Via do Resumo de Alta' : 'Resumo de Alta'}
                  </Heading>
                  <Text fontSize="0.625rem" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mt={0.5}>
                    Pronto para Impressão
                  </Text>
                </Box>
              </Flex>
              <IconButton
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                variant="ghost"
                size="sm"
                color="fg.muted"
                _hover={{ color: 'red.500' }}
                rounded="xl"
              >
                <Icon icon="lucide:x" width={24} height={24} />
              </IconButton>
            </Flex>

            <Box
              p={{ base: 4, sm: 8 }}
              overflowY="auto"
              bg="bg.muted"
              flex={1}
              display="flex"
              justifyContent="center"
              alignItems="flex-start"
              _print={{ p: 0, bg: 'white' }}
            >
              {/* O DOCUMENTO A SER IMPRESSO */}
              <Flex
                ref={printRef}
                bg="white"
                color="black"
                p={8}
                shadow="sm"
                borderWidth="1px"
                borderColor="slate.300"
                w="full"
                maxW="3xl"
                minH="250mm"
                direction="column"
                position="relative"
                fontSize="xs"
                fontFamily="body"
                lineHeight="relaxed"
                _print={{
                  fontSize: '0.75rem',
                  shadow: 'none',
                  border: 'none',
                  p: 0,
                  m: 0,
                }}
              >
                {/* CABEÇALHO */}
                <Box textAlign="center" mb={6} pb={4} borderBottomWidth="2px" borderColor="black">
                  <Heading as="h1" fontWeight="bold" fontSize="xl" textTransform="uppercase" letterSpacing="wider" color="black">
                    {process.env.NEXT_PUBLIC_APP_NAME || 'CLINIC SMART'}
                  </Heading>
                  <Heading as="h2" fontWeight="bold" fontSize="lg" mt={1} color="black">
                    RESUMO DE ALTA
                  </Heading>
                </Box>

                {/* DADOS DO PACIENTE */}
                <Box borderWidth="1px" borderColor="black" p={3} mb={4} bg="gray.50" _print={{ bg: 'white' }} rounded="sm">
                  <Grid templateColumns="repeat(4, 1fr)" gap={2}>
                    <GridItem colSpan={{ base: 4, sm: 2 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Nome: </Text>
                      <Text as="span" textTransform="uppercase">{internacao.paciente?.nome}</Text>
                    </GridItem>
                    <GridItem colSpan={{ base: 2, sm: 1 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Prontuário: </Text>
                      {internacao.paciente?.numero_prontuario || internacao.paciente_id}
                    </GridItem>
                    <GridItem colSpan={{ base: 2, sm: 1 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Ficha: </Text>
                      {internacao.num_ficha || internacao.id}
                    </GridItem>
                    <GridItem colSpan={{ base: 2, sm: 1 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Data Nasc: </Text>
                      {new Date(internacao.paciente?.data_nascimento || '').toLocaleDateString('pt-BR')}
                    </GridItem>
                    <GridItem colSpan={{ base: 2, sm: 1 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Sexo: </Text>
                      <Text as="span" textTransform="uppercase">{internacao.paciente?.sexo?.charAt(0) || '-'}</Text>
                    </GridItem>
                    <GridItem colSpan={{ base: 2, sm: 1 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Dias Int.: </Text>
                      {internacao.quant_dias} dias
                    </GridItem>
                    <GridItem colSpan={{ base: 2, sm: 1 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Data Int.: </Text>
                      {new Date(internacao.data_internacao).toLocaleDateString('pt-BR')}
                    </GridItem>
                    <GridItem colSpan={{ base: 2, sm: 1 }}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">Data Alta: </Text>
                      {dataAltaDocumento}
                    </GridItem>
                  </Grid>
                </Box>

                {/* DIAGNÓSTICOS */}
                <Box mb={4}>
                  <Box borderWidth="1px" borderColor="black" p={2} minH="50px">
                    <Text as="span" fontWeight="bold" textTransform="uppercase" display="block" mb={1}>
                      Diagnóstico Final:
                    </Text>
                    <Text textTransform="uppercase" whiteSpace="pre-wrap">{diagnosticoFinal}</Text>
                  </Box>
                </Box>

                {/* RESUMO DA INTERNAÇÃO */}
                <Box borderWidth="1px" borderColor="black" p={2} mb={4} minH="120px">
                  <Text as="span" fontWeight="bold" textTransform="uppercase" display="block" mb={1}>
                    Resumo de Internação e Procedimentos Realizados:
                  </Text>
                  <Text textTransform="uppercase" whiteSpace="pre-wrap">{resumoInternacao}</Text>
                </Box>

                {/* CONDIÇÃO DE ALTA */}
                <Box borderWidth="1px" borderColor="black" p={2} mb={4}>
                  <Text as="span" fontWeight="bold" textTransform="uppercase" mr={4}>Condição de Alta:</Text>
                  <Box as="span" display="inline-flex" alignItems="center" mr={4}>
                    <Text as="span" mr={1}>{condicaoAlta === CondicaoAlta.MELHORA ? '[X]' : '[ ]'}</Text> Melhora
                  </Box>
                  <Box as="span" display="inline-flex" alignItems="center" mr={4}>
                    <Text as="span" mr={1}>{condicaoAlta === CondicaoAlta.INALTERADO ? '[X]' : '[ ]'}</Text> Inalterado
                  </Box>
                  <Box as="span" display="inline-flex" alignItems="center" mr={4}>
                    <Text as="span" mr={1}>{condicaoAlta === CondicaoAlta.PIORA ? '[X]' : '[ ]'}</Text> Piora
                  </Box>
                  <Box as="span" display="inline-flex" alignItems="center">
                    <Text as="span" mr={1}>{condicaoAlta === CondicaoAlta.OBITO ? '[X]' : '[ ]'}</Text> Óbito
                  </Box>
                </Box>

                {/* ORIENTAÇÕES E MEDICAÇÕES */}
                <Box borderWidth="1px" borderColor="black" p={2} mb={8} minH="120px" flex={1}>
                  <Text as="span" fontWeight="bold" textTransform="uppercase" display="block" mb={1}>
                    Orientações Médicas / Medicações em Uso:
                  </Text>
                  <Text textTransform="uppercase" whiteSpace="pre-wrap">{orientacoes || 'SEM PRESCRIÇÕES ESPECIAIS.'}</Text>
                </Box>

                {/* ASSINATURAS */}
                <Flex mt="auto" justify="space-between" textAlign="center" pt={8}>
                  <Box w="42%">
                    <Box borderTopWidth="1px" borderColor="black" mb={1} />
                    <Text fontWeight="bold" textTransform="uppercase">{internacao.paciente?.nome}</Text>
                    <Text fontSize="0.625rem">Assinatura do Paciente ou Responsável</Text>
                  </Box>
                  <Box w="42%">
                    <Box borderTopWidth="1px" borderColor="black" mb={1} />
                    <Text fontWeight="bold" textTransform="uppercase">Dr(a). {internacao.profissional?.nome || '_________________________'}</Text>
                    <Text fontSize="0.625rem">Médico Responsável (CRM: {internacao.profissional?.registro_conselho || '______'})</Text>
                  </Box>
                </Flex>

                <Box textAlign="right" fontSize="0.625rem" color="gray.500" mt={4} display="none" _print={{ display: 'block' }}>
                  Emitido em: {dataAtual} às {horaAtual} {isJaTeveAlta ? '(2ª Via)' : ''}
                </Box>
              </Flex>
            </Box>

            {/* Footer de Impressão */}
            <Flex
              px={6}
              py={5}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              justify="flex-end"
              flexShrink={0}
              gap={3}
              _print={{ display: 'none' }}
            >
              <Button
                type="button"
                onClick={onClose}
                variant="ghost"
                px={6}
                py={2.5}
                h="auto"
                color="fg.secondary"
                fontWeight="black"
                fontSize="0.625rem"
                textTransform="uppercase"
                letterSpacing="widest"
                w={{ base: 'full', sm: 'auto' }}
              >
                Fechar
              </Button>
              <Button
                type="button"
                onClick={() => imprimirFicha()}
                colorPalette="blue"
                px={8}
                py={2.5}
                h="auto"
                rounded="xl"
                fontWeight="black"
                fontSize="0.625rem"
                textTransform="uppercase"
                letterSpacing="0.2em"
                shadow="lg"
                w={{ base: 'full', sm: 'auto' }}
              >
                <Icon icon="lucide:printer" width={16} height={16} />
                {isJaTeveAlta ? 'Imprimir Segunda Via' : 'Imprimir Resumo'}
              </Button>
            </Flex>
          </Flex>
        )}
      </Flex>
    </>
  );
}
