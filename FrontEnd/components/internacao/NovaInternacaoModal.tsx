'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { DadosAdmissaoCampos, lerDadosAdmissao } from './DadosAdmissaoCampos';
import { getApiErrorMessage } from '@/utils/apiError';
import { FichaInternacaoModal } from '@/components/internacao/FichaInternacaoModal';
import { internacaoService } from '@/services/internacaoService';
import { pacienteService } from '@/services/pacienteService';
import { setorService } from '@/services/setorService';
import { leitoService } from '@/services/leitoService';
import type { LaudoAih } from '@/types/internacao/laudoAih';
import { maskCPF, removerMascara } from '@/utils/masks';
import { Icon } from '@iconify/react';

interface NovaInternacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  atendimentoIdPrevio?: number;
  pacienteIdPrevio?: number;
  solicitacaoAih?: LaudoAih | null;
}

type AbaInternacao = 'paciente' | 'local' | 'admissao';

const TIPOS_BUSCA_ITEMS = [
  { value: 'cpf', label: 'CPF' },
  { value: 'nome', label: 'Nome' },
  { value: 'cartao_sus', label: 'Cartão SUS' },
  { value: 'data_nascimento', label: 'Data Nasc.' },
];

export function NovaInternacaoModal({
  isOpen,
  onClose,
  onSuccess,
  atendimentoIdPrevio,
  pacienteIdPrevio,
  solicitacaoAih,
}: NovaInternacaoModalProps) {
  const [step, setStep] = useState<'FORM' | 'PRINT'>('FORM');
  const [abaAtiva, setAbaAtiva] = useState<AbaInternacao>('paciente');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  // --- DADOS PARA O FORMULÁRIO ---
  const [enfermarias, setEnfermarias] = useState<any[]>([]);
  const [leitos, setLeitos] = useState<any[]>([]);

  // --- ESTADOS DE BUSCA DO PACIENTE ---
  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome' | 'cartao_sus' | 'data_nascimento'>('cpf');
  const [termoBusca, setTermoBusca] = useState('');
  const [buscandoPaciente, setBuscandoPaciente] = useState(false);
  const [pacienteSelecionado, setPacienteSelecionado] = useState<any>(null);
  const [resultadosBusca, setResultadosBusca] = useState<any[]>([]);

  // --- OUTROS ESTADOS DO FORMULÁRIO ---
  const [enfermariaId, setEnfermariaId] = useState('');
  const [leitoId, setLeitoId] = useState('');

  // --- ESTADO DO RESULTADO DA API PARA IMPRESSÃO ---
  const [dadosInternacaoGerada, setDadosInternacaoGerada] = useState<any>(null);

  const tipoBuscaCollection = useMemo(() => createListCollection({ items: TIPOS_BUSCA_ITEMS }), []);

  const enfermariasCollection = useMemo(
    () =>
      createListCollection({
        items: enfermarias.map((enf) => ({ value: String(enf.id), label: String(enf.nome) })),
      }),
    [enfermarias],
  );

  const leitosCollection = useMemo(
    () =>
      createListCollection({
        items: leitos.map((leito) => ({
          value: String(leito.id),
          label: `Leito ${leito.numero} - ${leito.tipo_leito?.descricao ?? leito.tipo}`,
        })),
      }),
    [leitos],
  );

  useEffect(() => {
    if (isOpen) {
      setStep('FORM');
      setDadosInternacaoGerada(null);
      setTipoBusca('cpf');
      setTermoBusca('');
      setResultadosBusca([]);
      setErro('');
      setLeitoId('');
      setEnfermariaId(solicitacaoAih?.setor_sugerido_id ? String(solicitacaoAih.setor_sugerido_id) : '');
      if (solicitacaoAih?.paciente) {
        setPacienteSelecionado(solicitacaoAih.paciente);
        setAbaAtiva('local');
      } else if (pacienteIdPrevio) {
        setAbaAtiva('local');
      } else {
        setPacienteSelecionado(null);
        setAbaAtiva('paciente');
      }
      carregarListasIniciais();
    }
  }, [isOpen, solicitacaoAih?.id]);

  useEffect(() => {
    if (enfermariaId) {
      carregarLeitosLivres(Number(enfermariaId));
    } else {
      setLeitos([]);
    }
  }, [enfermariaId]);

  const carregarListasIniciais = async () => {
    try {
      const resEnfermarias = await setorService.lists(0, 100, undefined, true, { possui_leitos: true });
      setEnfermarias(resEnfermarias.dados);

      const idPacienteAlvo = solicitacaoAih?.paciente_id || pacienteIdPrevio;
      if (solicitacaoAih?.paciente) {
        setPacienteSelecionado(solicitacaoAih.paciente);
      } else if (idPacienteAlvo) {
        const paciente = await pacienteService.obterPorId(idPacienteAlvo);
        if (paciente) setPacienteSelecionado(paciente);
      }
    } catch {
      toast.error('Erro ao carregar dados do formulário.');
    }
  };

  const carregarLeitosLivres = async (enfId: number) => {
    try {
      const res = await leitoService.listarDisponiveis(enfId);
      setLeitos(res.dados);
    } catch (error) {
      console.error(error);
    }
  };

  const handleTermoBuscaChange = (val: string) => {
    if (tipoBusca === 'cpf') setTermoBusca(maskCPF(val));
    else if (tipoBusca === 'data_nascimento') {
      let v = val.replace(/\D/g, '');
      if (v.length > 8) v = v.substring(0, 8);
      if (v.length > 4) v = v.replace(/(\d{2})(\d{2})(\d{1,4})/, '$1/$2/$3');
      else if (v.length > 2) v = v.replace(/(\d{2})(\d{1,2})/, '$1/$2');
      setTermoBusca(v);
    } else if (tipoBusca === 'cartao_sus') setTermoBusca(val.replace(/\D/g, '').substring(0, 15));
    else setTermoBusca(val);
  };

  const formatarDataParaAPI = (data: string) => {
    const partes = data.split('/');
    if (partes.length === 3) return `${partes[2]}-${partes[1]}-${partes[0]}`;
    return data;
  };

  const buscarPaciente = async () => {
    if (!termoBusca.trim()) {
      setErro('Digite um termo para busca.');
      return;
    }

    setErro('');
    setBuscandoPaciente(true);
    setResultadosBusca([]);
    setPacienteSelecionado(null);

    try {
      const params: any = {};
      if (tipoBusca === 'cpf') params.cpf = removerMascara(termoBusca);
      if (tipoBusca === 'nome') params.nome = termoBusca;
      if (tipoBusca === 'cartao_sus') params.cartao_sus = removerMascara(termoBusca);
      if (tipoBusca === 'data_nascimento') params.data_nascimento = formatarDataParaAPI(termoBusca);

      const resultados = await pacienteService.listar(
        0,
        100,
        params.nome,
        params.cpf,
        params.cartao_sus,
        params.data_nascimento,
      );

      if (resultados.dados.length === 0) {
        setErro('Nenhum paciente encontrado com esses dados.');
      } else if (resultados.dados.length === 1) {
        setPacienteSelecionado(resultados.dados[0]);
        toast.success('Paciente encontrado!');
      } else {
        setResultadosBusca(resultados.dados);
      }
    } catch {
      setErro('Erro ao buscar paciente. Tente novamente.');
    } finally {
      setBuscandoPaciente(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!pacienteSelecionado) {
      setAbaAtiva('paciente');
      setErro('Selecione um paciente.');
      return;
    }
    if (!enfermariaId) {
      setAbaAtiva('local');
      setErro('Selecione uma enfermaria/setor.');
      return;
    }
    if (!leitoId) {
      setAbaAtiva('local');
      setErro('Selecione um leito disponível.');
      return;
    }

    setErro('');
    setSalvando(true);

    try {
      const dadosAdmissao = lerDadosAdmissao(e.currentTarget);
      const payload = {
        ...dadosAdmissao,
        laudo_aih_id: solicitacaoAih?.id ?? dadosAdmissao.laudo_aih_id,
        paciente_id: pacienteSelecionado.id,
        setor_id: Number(enfermariaId),
        leito_id: Number(leitoId),
        atendimento_id: atendimentoIdPrevio ?? solicitacaoAih?.atendimento_id ?? undefined,
      };

      const response = await internacaoService.create(payload);

      setDadosInternacaoGerada(response);
      toast.success('Internação registrada com sucesso!');

      if (onSuccess) onSuccess();

      setStep('PRINT');
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao registrar a internação.'));
    } finally {
      setSalvando(false);
    }
  };

  if (!isOpen) return null;

  const pacienteCompleto = Boolean(pacienteSelecionado);
  const localCompleto = Boolean(enfermariaId) && Boolean(leitoId);
  const desabilitado = salvando || !pacienteSelecionado || !enfermariaId || !leitoId;

  const abas: { id: AbaInternacao; codigo: string; titulo: string; completo: boolean; opcional?: boolean }[] = [
    { id: 'paciente', codigo: '01', titulo: 'PACIENTE', completo: pacienteCompleto },
    { id: 'local', codigo: '02', titulo: 'SETOR E LEITO', completo: localCompleto },
    { id: 'admissao', codigo: '03', titulo: 'ADMISSÃO', completo: false, opcional: true },
  ];

  const avancarAba = () => {
    setErro('');
    if (abaAtiva === 'paciente') setAbaAtiva('local');
    else if (abaAtiva === 'local') setAbaAtiva('admissao');
  };

  const voltarAba = () => {
    setErro('');
    if (abaAtiva === 'admissao') setAbaAtiva('local');
    else if (abaAtiva === 'local') setAbaAtiva('paciente');
  };

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  const inputStyles = {
    h: '38px',
    w: 'full',
    pl: 9,
    pr: 3,
    fontSize: 'sm',
    rounded: 'sm',
    borderWidth: '1px',
    borderColor: swissBorder,
    bg: swissSurface,
    color: swissFgPrimary,
    _focus: { borderColor: swissBorderStrong, boxShadow: 'none' },
  } as const;

  const labelStyles = {
    display: 'block',
    fontSize: '10px',
    fontFamily: 'mono',
    fontWeight: '700',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: swissFgMuted,
    mb: 1.5,
  } as const;

  return (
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
      {step === 'FORM' && (
        <Flex
          bg={swissSurface}
          borderWidth="1px"
          borderColor={swissBorder}
          borderTopWidth="2.5px"
          borderTopColor={swissAccent}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="2xl"
          direction="column"
          overflow="hidden"
          maxH="90vh"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* CABEÇALHO EDITORIAL */}
          <Flex
            px={6}
            py={4.5}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="flex-start"
            gap={4}
            flexShrink={0}
          >
            <Box>
              <HStack gap={2} mb={1} flexWrap="wrap">
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={swissAccent}
                >
                  ADMISSÃO HOSPITALAR • MEDDOCS
                </Text>
                {solicitacaoAih && (
                  <Badge
                    rounded="sm"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    variant="subtle"
                    colorPalette="brand"
                    textTransform="uppercase"
                  >
                    VIA AIH
                  </Badge>
                )}
              </HStack>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Registrar Internação
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Preencha as etapas abaixo para admitir o paciente em leito
              </Text>
            </Box>

            <IconButton
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              rounded="sm"
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* ABAS EDITORIAIS */}
          <HStack
            gap={5}
            px={6}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            flexShrink={0}
            overflowX="auto"
          >
            {abas.map((aba) => {
              const ativa = abaAtiva === aba.id;
              return (
                <chakra.button
                  key={aba.id}
                  type="button"
                  onClick={() => {
                    setErro('');
                    setAbaAtiva(aba.id);
                  }}
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  py={2.5}
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  color={ativa ? swissAccent : swissFgMuted}
                  borderBottomWidth="2px"
                  borderColor={ativa ? swissAccent : 'transparent'}
                  mb="-1px"
                  bg="transparent"
                  cursor="pointer"
                  whiteSpace="nowrap"
                  transition="color 0.15s ease"
                  _hover={{ color: ativa ? swissAccent : swissFgPrimary }}
                >
                  <span>{`${aba.codigo} / ${aba.titulo}`}</span>
                  {aba.completo && (
                    <Box as="span" color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                      <Icon icon="lucide:check" width={12} height={12} />
                    </Box>
                  )}
                </chakra.button>
              );
            })}
          </HStack>

          {/* CORPO DO MODAL */}
          <Box p={6} overflowY="auto" flex={1} className="custom-scrollbar">
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
                  px={3.5}
                  py={2.5}
                  bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  rounded="sm"
                  fontSize="xs"
                  gap={2.5}
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text as="span" fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              <chakra.form id="internacao-form" onSubmit={handleSubmit} noValidate>
                {/* ETAPA 1: PACIENTE */}
                <Box display={abaAtiva === 'paciente' ? 'block' : 'none'}>
                  <Stack gap={4}>
                    <Box>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        Identificação do Paciente
                      </Text>
                      <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                        Busque e selecione o paciente a ser internado
                      </Text>
                    </Box>

                    {!pacienteSelecionado ? (
                      <>
                        <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5}>
                          <Box w={{ base: 'full', sm: 44 }} flexShrink={0}>
                            <Select.Root
                              collection={tipoBuscaCollection}
                              value={[tipoBusca]}
                              onValueChange={(details) => {
                                setTipoBusca((details.value[0] ?? 'cpf') as any);
                                setTermoBusca('');
                                setResultadosBusca([]);
                              }}
                              disabled={buscandoPaciente}
                              positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                            >
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger
                                  h="38px"
                                  px={3}
                                  rounded="sm"
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  bg={swissSurface}
                                  fontSize="sm"
                                  cursor="pointer"
                                >
                                  <Select.ValueText placeholder="Tipo..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content
                                    bg={swissSurface}
                                    borderWidth="1px"
                                    borderColor={swissBorder}
                                    rounded="md"
                                    shadow="lg"
                                    p={1}
                                    className="custom-scrollbar"
                                  >
                                    {tipoBuscaCollection.items.map((item) => (
                                      <Select.Item
                                        key={item.value}
                                        item={item}
                                        rounded="sm"
                                        px={2.5}
                                        py={2}
                                        fontSize="sm"
                                        cursor="pointer"
                                        _highlighted={{
                                          bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                          color: { base: 'brand.700', _dark: 'brand.200' },
                                        }}
                                      >
                                        <Select.ItemText>{item.label}</Select.ItemText>
                                        <Select.ItemIndicator color={swissAccent} />
                                      </Select.Item>
                                    ))}
                                  </Select.Content>
                                </Select.Positioner>
                              </Portal>
                            </Select.Root>
                          </Box>

                          <Flex flex={1} gap={2}>
                            <Box position="relative" flex={1}>
                              <Box
                                position="absolute"
                                left={3}
                                top="50%"
                                transform="translateY(-50%)"
                                pointerEvents="none"
                                color={swissFgMuted}
                                zIndex={1}
                                display="inline-flex"
                              >
                                <Icon icon="lucide:search" width={14} height={14} />
                              </Box>
                              <Input
                                type="text"
                                value={termoBusca}
                                onChange={(e) => handleTermoBuscaChange(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                                placeholder={`Buscar por ${tipoBusca === 'data_nascimento' ? 'DD/MM/YYYY' : tipoBusca.toUpperCase()}...`}
                                disabled={buscandoPaciente}
                                autoFocus
                                fontFamily={tipoBusca !== 'nome' ? 'mono' : undefined}
                                fontVariantNumeric={tipoBusca !== 'nome' ? 'tabular-nums' : undefined}
                                {...inputStyles}
                              />
                            </Box>
                            <Button
                              type="button"
                              onClick={buscarPaciente}
                              disabled={buscandoPaciente || !termoBusca}
                              h="38px"
                              px={4}
                              rounded="sm"
                              fontSize="xs"
                              fontWeight="600"
                              bg={swissInk}
                              color="white"
                              cursor="pointer"
                              flexShrink={0}
                              gap={1.5}
                              _hover={{ bg: swissInkHover }}
                            >
                              {buscandoPaciente ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:search" width={14} height={14} />}
                              Buscar
                            </Button>
                          </Flex>
                        </Flex>

                        {resultadosBusca.length > 0 && (
                          <Box
                            borderWidth="1px"
                            borderColor={swissBorder}
                            rounded="sm"
                            overflow="hidden"
                            bg={swissSurface}
                            maxH="220px"
                            overflowY="auto"
                            className="custom-scrollbar"
                          >
                            <Flex
                              px={3.5}
                              py={2}
                              bg={swissSubtle}
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                              borderBottomWidth="1px"
                              borderColor={swissBorder}
                              align="center"
                              gap={2}
                            >
                              <Icon icon="lucide:list" width={12} height={12} />
                              Selecione o paciente ({resultadosBusca.length} encontrados)
                            </Flex>
                            {resultadosBusca.map((p: any, idx: number) => (
                              <chakra.button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setPacienteSelecionado(p);
                                  setResultadosBusca([]);
                                }}
                                w="full"
                                px={3.5}
                                py={2.5}
                                textAlign="left"
                                bg="transparent"
                                _hover={{ bg: swissSubtle }}
                                borderBottomWidth={idx === resultadosBusca.length - 1 ? '0px' : '1px'}
                                borderColor={swissBorder}
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                                cursor="pointer"
                              >
                                <Box>
                                  <Text fontWeight="600" fontSize="sm" color={swissFgPrimary}>
                                    {p.nome}
                                  </Text>
                                  <Text
                                    fontSize="11px"
                                    color={swissFgMuted}
                                    mt={0.5}
                                    fontFamily="mono"
                                    fontVariantNumeric="tabular-nums"
                                  >
                                    CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'} • NASC:{' '}
                                    {p.data_nascimento ? new Date(p.data_nascimento).toLocaleDateString('pt-BR') : 'N/A'}
                                  </Text>
                                </Box>
                                <Box color={swissAccent} display="inline-flex">
                                  <Icon icon="lucide:user-check" width={15} height={15} />
                                </Box>
                              </chakra.button>
                            ))}
                          </Box>
                        )}
                      </>
                    ) : (
                      <Flex
                        align="center"
                        justify="space-between"
                        gap={3}
                        px={3.5}
                        py={3}
                        bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                        borderWidth="1px"
                        borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                        borderLeftWidth="3px"
                        borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        rounded="sm"
                      >
                        <Box minW={0}>
                          <Text fontWeight="600" fontSize="sm" color={swissFgPrimary} truncate>
                            {pacienteSelecionado.nome}
                          </Text>
                          <Text
                            fontSize="11px"
                            color={swissFgMuted}
                            mt={0.5}
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                          >
                            CPF: {maskCPF(pacienteSelecionado.cpf || '')}
                          </Text>
                        </Box>

                        {!pacienteIdPrevio && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            h="28px"
                            px={3}
                            rounded="sm"
                            bg={swissSurface}
                            borderColor={swissBorder}
                            color={swissFgPrimary}
                            fontWeight="600"
                            cursor="pointer"
                            _hover={{ borderColor: swissBorderStrong }}
                            onClick={() => {
                              setPacienteSelecionado(null);
                              setTermoBusca('');
                              setResultadosBusca([]);
                            }}
                          >
                            Trocar
                          </Button>
                        )}
                      </Flex>
                    )}
                  </Stack>
                </Box>

                {/* ETAPA 2: SETOR & LEITO */}
                <Box display={abaAtiva === 'local' ? 'block' : 'none'}>
                  <Stack gap={4}>
                    <Box>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        Local da Internação
                      </Text>
                      <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                        Selecione a enfermaria/setor e o leito disponível para alocação
                      </Text>
                    </Box>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <chakra.label htmlFor="int-enfermaria" {...labelStyles}>
                          Enfermaria / Setor <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Select.Root
                          collection={enfermariasCollection}
                          value={enfermariaId ? [String(enfermariaId)] : []}
                          onValueChange={(details) => {
                            setEnfermariaId(details.value[0] ?? '');
                            setLeitoId('');
                          }}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="int-enfermaria" />
                          <Select.Control>
                            <Select.Trigger
                              aria-required="true"
                              h="38px"
                              px={3}
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={swissBorder}
                              bg={swissSurface}
                              fontSize="sm"
                              cursor="pointer"
                            >
                              <Select.ValueText placeholder="Selecione o setor..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content
                                bg={swissSurface}
                                borderWidth="1px"
                                borderColor={swissBorder}
                                rounded="md"
                                shadow="lg"
                                p={1}
                                maxH="260px"
                                overflowY="auto"
                                className="custom-scrollbar"
                              >
                                {enfermariasCollection.items.map((item) => (
                                  <Select.Item
                                    key={item.value}
                                    item={item}
                                    rounded="sm"
                                    px={2.5}
                                    py={2}
                                    fontSize="sm"
                                    cursor="pointer"
                                    _highlighted={{
                                      bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                      color: { base: 'brand.700', _dark: 'brand.200' },
                                    }}
                                  >
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={swissAccent} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </Box>

                      <Box>
                        <chakra.label htmlFor="int-leito" {...labelStyles}>
                          Leito (Livres) <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Select.Root
                          collection={leitosCollection}
                          value={leitoId ? [String(leitoId)] : []}
                          onValueChange={(details) => setLeitoId(details.value[0] ?? '')}
                          disabled={!enfermariaId || leitos.length === 0}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="int-leito" />
                          <Select.Control>
                            <Select.Trigger
                              aria-required="true"
                              h="38px"
                              px={3}
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={swissBorder}
                              bg={!enfermariaId || leitos.length === 0 ? swissSubtle : swissSurface}
                              fontSize="sm"
                              cursor="pointer"
                            >
                              <Select.ValueText
                                placeholder={
                                  !enfermariaId
                                    ? 'Escolha o setor antes'
                                    : leitos.length === 0
                                      ? 'Nenhum leito livre'
                                      : 'Selecione o leito...'
                                }
                                truncate
                              />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content
                                bg={swissSurface}
                                borderWidth="1px"
                                borderColor={swissBorder}
                                rounded="md"
                                shadow="lg"
                                p={1}
                                maxH="260px"
                                overflowY="auto"
                                className="custom-scrollbar"
                              >
                                {leitosCollection.items.map((item) => (
                                  <Select.Item
                                    key={item.value}
                                    item={item}
                                    rounded="sm"
                                    px={2.5}
                                    py={2}
                                    fontSize="sm"
                                    cursor="pointer"
                                    _highlighted={{
                                      bg: { base: 'brand.50', _dark: 'brand.900/45' },
                                      color: { base: 'brand.700', _dark: 'brand.200' },
                                    }}
                                  >
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={swissAccent} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </Box>
                    </SimpleGrid>
                  </Stack>
                </Box>

                {/* ETAPA 3: DADOS DA ADMISSÃO (mantido montado para preservar FormData) */}
                <Box display={abaAtiva === 'admissao' ? 'block' : 'none'}>
                  <DadosAdmissaoCampos key={solicitacaoAih?.id ?? 'direta'} solicitacaoAih={solicitacaoAih} />
                </Box>
              </chakra.form>
            </Stack>
          </Box>

          {/* RODAPÉ EDITORIAL */}
          <Flex
            px={6}
            py={3.5}
            bg={swissSubtle}
            borderTopWidth="1px"
            borderColor={swissBorder}
            align="center"
            justify="space-between"
            gap={3}
            flexShrink={0}
          >
            <HStack gap={2}>
              {abaAtiva !== 'paciente' ? (
                <Button
                  type="button"
                  variant="outline"
                  h="36px"
                  px={4}
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgSecondary}
                  fontSize="xs"
                  fontWeight="600"
                  cursor="pointer"
                  gap={1.5}
                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                  onClick={voltarAba}
                >
                  <Icon icon="lucide:arrow-left" width={14} height={14} />
                  Anterior
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  h="36px"
                  px={4}
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgSecondary}
                  fontSize="xs"
                  fontWeight="600"
                  cursor="pointer"
                  disabled={salvando}
                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                  onClick={onClose}
                >
                  Cancelar
                </Button>
              )}
            </HStack>

            <HStack gap={2}>
              {abaAtiva !== 'admissao' && (
                <Button
                  type="button"
                  variant="outline"
                  h="36px"
                  px={4}
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissAccent}
                  fontSize="xs"
                  fontWeight="600"
                  cursor="pointer"
                  gap={1.5}
                  _hover={{ borderColor: swissBorderStrong, bg: swissSurface }}
                  onClick={avancarAba}
                >
                  Próximo
                  <Icon icon="lucide:arrow-right" width={14} height={14} />
                </Button>
              )}

              <Button
                type="submit"
                form="internacao-form"
                disabled={desabilitado}
                h="36px"
                px={5}
                rounded="sm"
                bg={swissInk}
                color="white"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                gap={1.5}
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
              >
                {salvando ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:check" width={14} height={14} />
                )}
                Registrar Internação
              </Button>
            </HStack>
          </Flex>
        </Flex>
      )}

      {step === 'PRINT' && dadosInternacaoGerada && (
        <FichaInternacaoModal
          isOpen={true}
          onClose={() => {
            setDadosInternacaoGerada(null);
            onClose();
          }}
          dadosInternacao={dadosInternacaoGerada}
        />
      )}
    </Flex>
  );
}
