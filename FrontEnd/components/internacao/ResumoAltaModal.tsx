'use client';

import { Can, useCan } from '@/components/Can';
import { CabecalhoInstituicao } from '@/components/documentos/CabecalhoInstituicao';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useImpressaoDocumento as useReactToPrint } from '@/hooks/useImpressaoDocumento';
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

export function ResumoAltaModal(props: ResumoAltaModalProps) {
  return <Can permissions={['alta_medica:pagina', props.internacao?.data_alta_medica || ['ALTA', 'OBITO'].includes(props.internacao?.status) ? 'alta_medica:ler' : 'alta_medica:criar']} matchAll><ConteudoResumoAltaModal {...props} /></Can>;
}

function ConteudoResumoAltaModal({ isOpen, onClose, onSuccess, internacao }: ResumoAltaModalProps) {
  const podeLer = useCan({ permission: 'alta_medica:ler' });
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

      if (podeLer) setStep('PRINT');
      else onClose();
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
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
      >
        {/* ========================================================= */}
        {/* PASSO 1: FORMULÁRIO DE ALTA (Só aparece se estiver ATIVA) */}
        {/* ========================================================= */}
        {step === 'FORM' && !isJaTeveAlta && (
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
            maxW="3xl"
            direction="column"
            overflow="hidden"
            maxH="90vh"
            style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
          >
            {/* Header */}
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              justify="space-between"
              align="flex-start"
              gap={4}
              flexShrink={0}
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
                  ALTA MÉDICA • INTERNAÇÃO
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
                  Registrar Alta Médica
                </Heading>
                <Text
                  fontSize="11px"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  color="fg.muted"
                  mt={1}
                >
                  Paciente:{' '}
                  <Text as="span" color="fg.primary" fontWeight="600">
                    {internacao.paciente?.nome}
                  </Text>{' '}
                  • Leito {internacao.leito?.numero} • Ficha {internacao.num_ficha || internacao.id}
                </Text>
              </Box>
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
            </Flex>

            <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
              {erro && (
                <Flex
                  mb={5}
                  p={3.5}
                  bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                  fontSize="xs"
                  fontWeight="600"
                  align="center"
                  gap={2}
                >
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                  {erro}
                </Flex>
              )}

              <chakra.form id="alta-form" onSubmit={handleSubmit}>
                <Stack gap={5}>
                  {/* Aviso sobre fluxo em 2 etapas */}
                  <Flex
                    align="flex-start"
                    gap={2.5}
                    p={3.5}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
                    bg={{ base: 'brand.50/70', _dark: 'brand.950/30' }}
                  >
                    <Box color={{ base: 'brand.600', _dark: 'brand.400' }} mt={0.5} flexShrink={0}>
                      <Icon icon="lucide:info" width={16} height={16} />
                    </Box>
                    <Text fontSize="xs" color="fg.secondary" lineHeight="1.5">
                      Ao finalizar a <Box as="strong" color="fg.primary">Alta Médica</Box>, o paciente permanecerá internado e aparecerá na aba{' '}
                      <Box as="strong" color="fg.primary">Altas</Box> do Quadro de Internações aguardando a confirmação da{' '}
                      <Box as="strong" color="fg.primary">Alta Hospitalar</Box> (saída e liberação do leito).
                    </Text>
                  </Flex>

                  {/* Condição de Alta (Combobox) + Diagnóstico Principal (CID) */}
                  <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        textTransform="uppercase"
                        mb={1.5}
                      >
                        Condição de Alta{' '}
                        <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                          *
                        </Box>
                      </chakra.label>
                      {(() => {
                        const _col1 = createListCollection({ items: [{ value: '', label: String(carregandoCondicoes ? 'Carregando opções...' : 'Selecione a condição de alta...') }, ...condicoesOpcoes.map((opcao) => ({ value: String(String(opcao.id)), label: String(opcao.nome) }))] });
                        return (
                          <Select.Root collection={_col1} value={[String((condicaoAltaOpcaoId) ?? '')]} onValueChange={(details) => setCondicaoAltaOpcaoId((details.value[0] ?? ''))} disabled={carregandoCondicoes} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                aria-required="true"
                                h="38px"
                                bg="bg.surface"
                                borderColor="border.subtle"
                                _focus={{ borderColor: 'border.strong' }}
                                rounded="sm"
                                fontSize="sm"
                                color="fg.primary"
                              >
                                <Select.ValueText placeholder={String(carregandoCondicoes ? 'Carregando opções...' : 'Selecione a condição de alta...')} truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col1.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        textTransform="uppercase"
                        mb={1.5}
                      >
                        Diagnóstico Principal (CID){' '}
                        <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                          *
                        </Box>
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
                          h="38px"
                          pr={cidSelecionado ? 9 : 3}
                          rounded="sm"
                          borderColor={
                            cidSelecionado
                              ? { base: 'emerald.500', _dark: 'emerald.400' }
                              : 'border.subtle'
                          }
                          _focus={{ borderColor: 'border.strong' }}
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
                            rounded="sm"
                            position="absolute"
                            right={1.5}
                            top="50%"
                            transform="translateY(-50%)"
                            color="fg.muted"
                            _hover={{ color: { base: 'rose.600', _dark: 'rose.400' } }}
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
                          rounded="sm"
                          shadow="lg"
                          zIndex={30}
                          maxH="200px"
                          overflowY="auto"
                        >
                          {buscandoCid ? (
                            <Flex align="center" justify="center" p={3} gap={2}>
                              <Spinner size="xs" color={{ base: 'brand.600', _dark: 'brand.400' }} />
                              <Text fontSize="xs" fontFamily="mono" color="fg.muted">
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
                                    rounded="sm"
                                    fontSize="xs"
                                    color="fg.primary"
                                    cursor="pointer"
                                    _hover={{ bg: { base: 'brand.50/70', _dark: 'whiteAlpha.50' } }}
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
                          <Badge
                            colorPalette="emerald"
                            variant="subtle"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            px={2}
                            py={0.5}
                            rounded="sm"
                          >
                            CID selecionado
                          </Badge>
                        </HStack>
                      )}
                    </Box>
                  </Grid>

                  {/* Diagnóstico Final */}
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      textTransform="uppercase"
                      mb={1.5}
                    >
                      Diagnóstico Final{' '}
                      <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        *
                      </Box>
                    </chakra.label>
                    <Textarea
                      required
                      rows={2}
                      value={diagnosticoFinal}
                      onChange={(e) => setDiagnosticoFinal(e.target.value)}
                      px={3}
                      py={2.5}
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      bg="bg.surface"
                      color="fg.primary"
                      resize="none"
                      fontSize="sm"
                    />
                  </Box>

                  {/* Resumo da Internação */}
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      textTransform="uppercase"
                      mb={1.5}
                    >
                      Resumo de Internação e Procedimentos Realizados{' '}
                      <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                        *
                      </Box>
                    </chakra.label>
                    <Textarea
                      required
                      rows={4}
                      value={resumoInternacao}
                      onChange={(e) => setResumoInternacao(e.target.value)}
                      placeholder="Descreva a evolução do paciente, principais exames e procedimentos realizados..."
                      px={3}
                      py={2.5}
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      bg="bg.surface"
                      color="fg.primary"
                      resize="none"
                      fontSize="sm"
                    />
                  </Box>

                  {/* Orientações */}
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      textTransform="uppercase"
                      mb={1.5}
                    >
                      Orientações Médicas e Medicações em Uso (Pós-Alta)
                    </chakra.label>
                    <Textarea
                      rows={4}
                      value={orientacoes}
                      onChange={(e) => setOrientacoes(e.target.value)}
                      placeholder="Receituário para casa, cuidados, retornos..."
                      px={3}
                      py={2.5}
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'border.strong' }}
                      rounded="sm"
                      bg="bg.surface"
                      color="fg.primary"
                      resize="none"
                      fontSize="sm"
                    />
                  </Box>
                </Stack>
              </chakra.form>
            </Box>

            {/* Footer */}
            <Flex
              px={6}
              py={3.5}
              borderTopWidth="1px"
              borderColor="border.subtle"
              justify="space-between"
              align="center"
              flexWrap="wrap"
              gap={3}
              bg="bg.subtle"
              flexShrink={0}
            >
              <Text fontSize="11px" fontFamily="mono" color="fg.muted">
                <Box as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  *
                </Box>{' '}
                Campos obrigatórios
              </Text>
              <HStack gap={2.5} w={{ base: 'full', sm: 'auto' }}>
                <Button
                  type="button"
                  onClick={onClose}
                  disabled={salvando}
                  variant="outline"
                  h="36px"
                  rounded="sm"
                  px={4}
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.secondary"
                  fontWeight="600"
                  fontSize="xs"
                  w={{ base: 'full', sm: 'auto' }}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  form="alta-form"
                  disabled={salvando}
                  h="36px"
                  rounded="sm"
                  px={5}
                  bg={{ base: 'brand.600', _dark: 'brand.500' }}
                  color="white"
                  _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                  fontWeight="600"
                  fontSize="xs"
                  w={{ base: 'full', sm: 'auto' }}
                >
                  {salvando ? (
                    <Spinner size="xs" />
                  ) : (
                    <Icon icon="lucide:check-circle" width={15} height={15} />
                  )}
                  Confirmar Alta
                </Button>
              </HStack>
            </Flex>
          </Flex>
        )}

        {/* ========================================================= */}
        {/* PASSO 2: IMPRESSÃO DO RESUMO DE ALTA (Ou Segunda Via)     */}
        {/* ========================================================= */}
        {step === 'PRINT' && (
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
            maxW="4xl"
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
            {/* Header da Impressão */}
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg="bg.surface"
              justify="space-between"
              align="flex-start"
              gap={4}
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
                  DOCUMENTO CLÍNICO • IMPRESSÃO A4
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
                  {isJaTeveAlta ? 'Segunda Via do Resumo de Alta' : 'Resumo de Alta'}
                </Heading>
                <Text
                  fontSize="11px"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  color="fg.muted"
                  mt={1}
                >
                  Pronto para impressão • Ficha {internacao.num_ficha || internacao.id} • Alta {dataAltaDocumento}
                </Text>
              </Box>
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
            </Flex>

            <Box
              p={{ base: 4, sm: 8 }}
              flex={1}
              minH={0}
              overflowY="auto"
              bg="bg.subtle"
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
                <CabecalhoInstituicao />

                {/* CABEÇALHO */}
                <Box textAlign="center" mb={6} pb={4} borderBottomWidth="2px" borderColor="black">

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
              <Badge
                colorPalette="emerald"
                variant="subtle"
                rounded="sm"
                px={2.5}
                py={1}
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontSize="10px"
                fontWeight="700"
              >
                {isJaTeveAlta ? '2ª VIA • IMPRESSÃO A4' : 'PRONTO PARA IMPRESSÃO A4'}
              </Badge>
              <HStack gap={2.5} w={{ base: 'full', sm: 'auto' }}>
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
                  w={{ base: 'full', sm: 'auto' }}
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
                  w={{ base: 'full', sm: 'auto' }}
                >
                  <Icon icon="lucide:printer" width={15} height={15} />
                  {isJaTeveAlta ? 'Imprimir Segunda Via' : 'Imprimir Resumo'}
                </Button>
              </HStack>
            </Flex>
          </Flex>
        )}
      </Flex>
    </>
  );
}
