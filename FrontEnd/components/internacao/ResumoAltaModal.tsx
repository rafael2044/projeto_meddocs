'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useReactToPrint } from 'react-to-print';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { internacaoService } from '@/services/internacaoService';
import { admissaoService, type ReferenciaInternacao } from '@/services/admissaoService';
import type { CondicaoAltaOpcao } from '@/types/internacao/internacao';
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
  const [condicoesOpcoes, setCondicoesOpcoes] = useState<CondicaoAltaOpcao[]>([]);
  const [carregandoCondicoes, setCarregandoCondicoes] = useState(false);
  const [condicaoAltaOpcaoId, setCondicaoAltaOpcaoId] = useState<string>('');
  const [condicaoAltaLabel, setCondicaoAltaLabel] = useState<string>('');

  // --- ESTADOS DO CID PRINCIPAL DE ALTA ---
  const [cidSelecionado, setCidSelecionado] = useState<{ id: number; rotulo: string } | null>(null);
  const [buscaCid, setBuscaCid] = useState('');
  const [resultadosCid, setResultadosCid] = useState<ReferenciaInternacao[]>([]);
  const [buscandoCid, setBuscandoCid] = useState(false);
  const [mostrarListaCid, setMostrarListaCid] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);

  // Variável para saber se a alta médica já foi registrada
  const isJaTeveAlta =
    Boolean(internacao?.data_alta_medica) ||
    internacao?.status === 'ALTA' ||
    internacao?.status === 'OBITO';

  useEffect(() => {
    if (!isOpen) return;
    let ativo = true;
    setCarregandoCondicoes(true);
    internacaoService
      .listarCondicoesAlta()
      .then((lista) => {
        if (ativo) setCondicoesOpcoes(lista);
      })
      .catch(() => {
        if (ativo) toast.error('Não foi possível carregar as condições de alta.');
      })
      .finally(() => {
        if (ativo) setCarregandoCondicoes(false);
      });
    return () => {
      ativo = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !mostrarListaCid) return;
    const termo = buscaCid.trim();
    if (termo.length < 2) {
      setResultadosCid([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setBuscandoCid(true);
      admissaoService
        .buscar('cid', termo, controller.signal)
        .then((lista) => {
          if (!controller.signal.aborted) setResultadosCid(lista);
        })
        .catch(() => {
          if (!controller.signal.aborted) setResultadosCid([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setBuscandoCid(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, buscaCid, mostrarListaCid]);

  useEffect(() => {
    if (isOpen && internacao) {
      setErro('');
      setMostrarListaCid(false);
      setResultadosCid([]);
      if (isJaTeveAlta) {
        setDiagnosticoFinal(internacao.diagnostico_alta || '');
        setResumoInternacao(internacao.resumo_alta || '');
        setOrientacoes(internacao.orientacoes_alta || '');
        setCondicaoAltaOpcaoId(
          internacao.condicao_alta_opcao_id ? String(internacao.condicao_alta_opcao_id) : '',
        );
        setCondicaoAltaLabel(
          internacao.condicao_alta_opcao?.nome || internacao.condicao_alta || '',
        );
        if (internacao.cid_alta) {
          const rotulo = `${internacao.cid_alta.codigo} - ${internacao.cid_alta.descricao}`;
          setCidSelecionado({ id: internacao.cid_alta.id, rotulo });
          setBuscaCid(rotulo);
        } else {
          setCidSelecionado(null);
          setBuscaCid('');
        }
        setStep('PRINT');
      } else {
        setDiagnosticoFinal(internacao.motivo_internacao || '');
        setResumoInternacao('');
        setOrientacoes('');
        setCondicaoAltaOpcaoId('');
        setCondicaoAltaLabel('');
        if (internacao.cid_principal) {
          const idCid = internacao.cid_principal_id || internacao.cid_principal.id;
          const rotulo = `${internacao.cid_principal.codigo} - ${internacao.cid_principal.descricao}`;
          setCidSelecionado(idCid ? { id: idCid, rotulo } : null);
          setBuscaCid(rotulo);
        } else {
          setCidSelecionado(null);
          setBuscaCid('');
        }
        setStep('FORM');
      }
    }
  }, [isOpen, internacao, isJaTeveAlta]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!condicaoAltaOpcaoId) {
      setErro('Selecione a condição de alta.');
      return;
    }
    if (!cidSelecionado) {
      setErro('Selecione o Diagnóstico Principal (CID).');
      return;
    }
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
      const opcaoSelecionada = condicoesOpcoes.find((o) => String(o.id) === condicaoAltaOpcaoId);
      await internacaoService.realizarAlta(internacao.id, {
        condicao_alta_opcao_id: Number(condicaoAltaOpcaoId),
        condicao_alta: opcaoSelecionada?.nome,
        cid_alta_id: cidSelecionado.id,
        diagnostico_alta: diagnosticoFinal,
        resumo_alta: resumoInternacao,
        orientacoes_alta: orientacoes,
      });

      setCondicaoAltaLabel(opcaoSelecionada?.nome || '');
      toast.success('Alta médica registrada! O paciente aguarda alta hospitalar no Quadro de Internações.');

      if (onSuccess) onSuccess();

      setStep('PRINT');
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao registrar a alta médica.');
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

  // Se for segunda via, usa a data original da alta médica/hospitalar. Se for agora, usa a data atual.
  const dataAltaBase = internacao.data_alta || internacao.data_alta_medica;
  const dataAltaDocumento = dataAltaBase ? new Date(dataAltaBase).toLocaleDateString('pt-BR') : dataAtual;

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
                  {/* Aviso sobre fluxo em 2 etapas */}
                  <Flex
                    align="flex-start"
                    gap={2.5}
                    p={3.5}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
                    bg={{ base: 'blue.50', _dark: 'blue.950/30' }}
                  >
                    <Box color={{ base: 'blue.600', _dark: 'blue.400' }} mt={0.5} flexShrink={0}>
                      <Icon icon="lucide:info" width={16} height={16} />
                    </Box>
                    <Text fontSize="xs" color={{ base: 'blue.800', _dark: 'blue.200' }}>
                      Ao finalizar a <Box as="strong">Alta Médica</Box>, o paciente permanecerá internado e aparecerá na aba{' '}
                      <Box as="strong">Altas</Box> do Quadro de Internações aguardando a confirmação da{' '}
                      <Box as="strong">Alta Hospitalar</Box> (saída e liberação do leito).
                    </Text>
                  </Flex>

                  {/* Condição de Alta (Combobox) + Diagnóstico Principal (CID) */}
                  <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="0.625rem"
                        fontWeight="black"
                        color="fg.muted"
                        textTransform="uppercase"
                        mb={1.5}
                        ml={1}
                      >
                        Condição de Alta*
                      </chakra.label>
                      {(() => {
                        const _col1 = createListCollection({ items: [{ value: '', label: String(carregandoCondicoes ? 'Carregando opções...' : 'Selecione a condição de alta...') }, ...condicoesOpcoes.map((opcao) => ({ value: String(String(opcao.id)), label: String(opcao.nome) }))] });
                        return (
                          <Select.Root collection={_col1} value={[String((condicaoAltaOpcaoId) ?? '')]} onValueChange={(details) => setCondicaoAltaOpcaoId((details.value[0] ?? ''))} disabled={carregandoCondicoes} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger aria-required="true" bg="bg.surface" borderColor="border.strong" rounded="xl" fontSize="sm" color="fg.primary">
                                <Select.ValueText placeholder={String(carregandoCondicoes ? 'Carregando opções...' : 'Selecione a condição de alta...')} truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col1.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        );
                      })()}
                    </Box>

                    <Box position="relative">
                      <chakra.label
                        display="block"
                        fontSize="0.625rem"
                        fontWeight="black"
                        color="fg.muted"
                        textTransform="uppercase"
                        mb={1.5}
                        ml={1}
                      >
                        Diagnóstico Principal (CID)*
                      </chakra.label>
                      <Box position="relative">
                        <Input
                          type="text"
                          value={buscaCid}
                          onFocus={() => setMostrarListaCid(true)}
                          onChange={(e) => {
                            setBuscaCid(e.target.value);
                            setCidSelecionado(null);
                            setMostrarListaCid(true);
                          }}
                          placeholder="Buscar por código ou descrição do CID..."
                          pr={cidSelecionado ? 9 : 4}
                          rounded="xl"
                          borderColor={cidSelecionado ? 'emerald.500' : 'border.strong'}
                          bg="bg.surface"
                          color="fg.primary"
                          fontSize="sm"
                        />
                        {cidSelecionado && (
                          <IconButton
                            type="button"
                            aria-label="Limpar CID"
                            variant="ghost"
                            size="xs"
                            position="absolute"
                            right={1.5}
                            top="50%"
                            transform="translateY(-50%)"
                            color="fg.muted"
                            onClick={() => {
                              setCidSelecionado(null);
                              setBuscaCid('');
                              setResultadosCid([]);
                            }}
                          >
                            <Icon icon="lucide:x" width={14} height={14} />
                          </IconButton>
                        )}
                      </Box>

                      {mostrarListaCid && buscaCid.trim().length >= 2 && !cidSelecionado && (
                        <Box
                          position="absolute"
                          top="100%"
                          left={0}
                          right={0}
                          mt={1}
                          bg="bg.surface"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          rounded="xl"
                          shadow="lg"
                          zIndex={30}
                          maxH="200px"
                          overflowY="auto"
                        >
                          {buscandoCid ? (
                            <Flex align="center" justify="center" p={3} gap={2}>
                              <Spinner size="xs" color="blue.500" />
                              <Text fontSize="xs" color="fg.muted">
                                Buscando CIDs...
                              </Text>
                            </Flex>
                          ) : resultadosCid.length === 0 ? (
                            <Text p={3} fontSize="xs" color="fg.muted">
                              Nenhum CID encontrado.
                            </Text>
                          ) : (
                            <Stack gap={0.5} p={1}>
                              {resultadosCid.map((item) => {
                                const rotulo = item.codigo && item.descricao
                                  ? `${item.codigo} - ${item.descricao}`
                                  : item.nome;
                                return (
                                  <chakra.button
                                    key={item.id}
                                    type="button"
                                    w="full"
                                    textAlign="left"
                                    px={3}
                                    py={2}
                                    rounded="lg"
                                    fontSize="xs"
                                    color="fg.primary"
                                    _hover={{ bg: 'bg.subtle' }}
                                    onClick={() => {
                                      setCidSelecionado({ id: item.id, rotulo });
                                      setBuscaCid(rotulo);
                                      setMostrarListaCid(false);
                                    }}
                                  >
                                    {rotulo}
                                  </chakra.button>
                                );
                              })}
                            </Stack>
                          )}
                        </Box>
                      )}
                      {cidSelecionado && (
                        <HStack gap={1.5} mt={1.5}>
                          <Badge colorPalette="emerald" variant="subtle" fontSize="10px" px={2} py={0.5} rounded="md">
                            CID selecionado
                          </Badge>
                        </HStack>
                      )}
                    </Box>
                  </Grid>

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
                  {cidSelecionado && (
                    <Box borderWidth="1px" borderColor="black" borderBottomWidth="0" p={2}>
                      <Text as="span" fontWeight="bold" textTransform="uppercase">
                        Diagnóstico Principal (CID):{' '}
                      </Text>
                      <Text as="span" textTransform="uppercase">{cidSelecionado.rotulo}</Text>
                    </Box>
                  )}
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
                  <Text as="span" fontWeight="bold" textTransform="uppercase" mr={2}>Condição de Alta:</Text>
                  <Text as="span" textTransform="uppercase" fontWeight="semibold">
                    {condicaoAltaLabel || internacao.condicao_alta_opcao?.nome || internacao.condicao_alta || '—'}
                  </Text>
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
