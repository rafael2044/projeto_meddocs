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

  const abas: { id: AbaInternacao; numero: string; titulo: string; completo: boolean; opcional?: boolean }[] = [
    { id: 'paciente', numero: '1', titulo: 'Paciente', completo: pacienteCompleto },
    { id: 'local', numero: '2', titulo: 'Setor & Leito', completo: localCompleto },
    { id: 'admissao', numero: '3', titulo: 'Admissão', completo: false, opcional: true },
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

  const inputStyles = {
    h: '42px',
    w: 'full',
    pl: 10,
    pr: 3.5,
    fontSize: 'sm',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.subtle',
    color: 'fg.primary',
  } as const;

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'medium',
    color: 'fg.secondary',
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
      backdropFilter="blur(4px)"
      p={4}
    >
      {step === 'FORM' && (
        <Flex
          bg="bg.surface"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="2xl"
          direction="column"
          overflow="hidden"
          maxH="90vh"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          {/* CABEÇALHO MINIMALISTA */}
          <Flex
            px={6}
            pt={5}
            pb={4}
            justify="space-between"
            align="flex-start"
            flexShrink={0}
          >
            <HStack gap={3} align="center">
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                align="center"
                justify="center"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                flexShrink={0}
              >
                <Icon icon="lucide:bed-double" width={20} height={20} />
              </Flex>
              <Box>
                <HStack gap={2} align="center" flexWrap="wrap">
                  <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                    Registrar Internação
                  </Heading>
                  {solicitacaoAih && (
                    <Badge
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      variant="subtle"
                      colorPalette="brand"
                      textTransform="none"
                    >
                      Via AIH
                    </Badge>
                  )}
                </HStack>
                <Text fontSize="xs" color="fg.muted">
                  Preencha as etapas abaixo para admitir o paciente em leito
                </Text>
              </Box>
            </HStack>

            <IconButton
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              variant="ghost"
              size="sm"
              color="fg.muted"
              rounded="xl"
              cursor="pointer"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            >
              <Icon icon="lucide:x" width={18} height={18} />
            </IconButton>
          </Flex>

          {/* STEPPER / ABAS DE NAVEGAÇÃO */}
          <Box px={6} pb={4} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
            <SimpleGrid columns={3} gap={2}>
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
                    display="flex"
                    alignItems="center"
                    gap={2}
                    px={3}
                    py={2.5}
                    rounded="xl"
                    borderWidth="1px"
                    borderColor={ativa ? 'brand.500' : 'border.subtle'}
                    bg={ativa ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                    cursor="pointer"
                    transition="all 0.15s ease"
                    _hover={{ borderColor: ativa ? 'brand.500' : 'border.strong' }}
                  >
                    <Flex
                      w={5}
                      h={5}
                      rounded="full"
                      align="center"
                      justify="center"
                      fontSize="2xs"
                      fontWeight="bold"
                      flexShrink={0}
                      bg={aba.completo ? 'emerald.500' : ativa ? 'brand.600' : 'bg.muted'}
                      color={aba.completo || ativa ? 'white' : 'fg.muted'}
                    >
                      {aba.completo ? <Icon icon="lucide:check" width={12} height={12} /> : aba.numero}
                    </Flex>
                    <Box textAlign="left" minW={0}>
                      <Text
                        fontSize="xs"
                        fontWeight={ativa ? 'semibold' : 'medium'}
                        color={ativa ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                        truncate
                      >
                        {aba.titulo}
                      </Text>
                    </Box>
                  </chakra.button>
                );
              })}
            </SimpleGrid>
          </Box>

          {/* CORPO DO MODAL */}
          <Box px={6} py={5} overflowY="auto" flex={1} className="custom-scrollbar">
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
                  p={3.5}
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="medium"
                  gap={2.5}
                >
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text as="span">{erro}</Text>
                </HStack>
              )}

              <chakra.form id="internacao-form" onSubmit={handleSubmit} noValidate>
                {/* ETAPA 1: PACIENTE */}
                <Box display={abaAtiva === 'paciente' ? 'block' : 'none'}>
                  <Stack gap={4}>
                    <Box>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                        Identificação do Paciente
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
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
                                <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                                  <Select.ValueText placeholder="Tipo..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} className="custom-scrollbar">
                                    {tipoBuscaCollection.items.map((item) => (
                                      <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                        <Select.ItemText>{item.label}</Select.ItemText>
                                        <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                      </Select.Item>
                                    ))}
                                  </Select.Content>
                                </Select.Positioner>
                              </Portal>
                            </Select.Root>
                          </Box>

                          <Flex flex={1} gap={2}>
                            <Box position="relative" flex={1}>
                              <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                                <Icon icon="lucide:search" width={15} height={15} />
                              </Box>
                              <Input
                                type="text"
                                value={termoBusca}
                                onChange={(e) => handleTermoBuscaChange(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                                placeholder={`Buscar por ${tipoBusca === 'data_nascimento' ? 'DD/MM/YYYY' : tipoBusca.toUpperCase()}...`}
                                disabled={buscandoPaciente}
                                autoFocus
                                {...inputStyles}
                              />
                            </Box>
                            <Button
                              type="button"
                              onClick={buscarPaciente}
                              disabled={buscandoPaciente || !termoBusca}
                              h="42px"
                              px={4}
                              rounded="xl"
                              fontSize="xs"
                              fontWeight="semibold"
                              variant="subtle"
                              colorPalette="brand"
                              cursor="pointer"
                              flexShrink={0}
                            >
                              {buscandoPaciente ? <Spinner size="xs" /> : <Icon icon="lucide:search" width={15} height={15} />}
                              Buscar
                            </Button>
                          </Flex>
                        </Flex>

                        {resultadosBusca.length > 0 && (
                          <Box borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden" bg="bg.surface" maxH="220px" overflowY="auto" className="custom-scrollbar">
                            <Flex px={3.5} py={2} bg="bg.subtle" fontSize="11px" fontWeight="semibold" color="fg.muted" borderBottomWidth="1px" borderColor="border.subtle" align="center" gap={2}>
                              <Icon icon="lucide:list" width={13} height={13} />
                              Selecione o paciente ({resultadosBusca.length} encontrados):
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
                                px={4}
                                py={3}
                                textAlign="left"
                                bg="transparent"
                                _hover={{ bg: { base: 'brand.50', _dark: 'brand.950/40' } }}
                                borderBottomWidth={idx === resultadosBusca.length - 1 ? '0px' : '1px'}
                                borderColor="border.subtle"
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                                cursor="pointer"
                              >
                                <Box>
                                  <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                                    {p.nome}
                                  </Text>
                                  <Text fontSize="xs" color="fg.muted" mt={0.5} fontFamily="mono">
                                    CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'} • Nasc:{' '}
                                    {p.data_nascimento ? new Date(p.data_nascimento).toLocaleDateString('pt-BR') : 'N/A'}
                                  </Text>
                                </Box>
                                <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                                  <Icon icon="lucide:user-check" width={16} height={16} />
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
                        bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                        p={4}
                        rounded="2xl"
                      >
                        <HStack gap={3.5}>
                          <Flex
                            w={10}
                            h={10}
                            bg="brand.600"
                            rounded="xl"
                            align="center"
                            justify="center"
                            color="white"
                            fontWeight="bold"
                            fontSize="sm"
                            flexShrink={0}
                          >
                            {pacienteSelecionado.nome.charAt(0)}
                          </Flex>
                          <Box>
                            <Text fontWeight="bold" fontSize="sm" color="fg.primary" lineHeight="tight">
                              {pacienteSelecionado.nome}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt={0.5} fontFamily="mono">
                              CPF: {maskCPF(pacienteSelecionado.cpf || '')}
                            </Text>
                          </Box>
                        </HStack>

                        {!pacienteIdPrevio && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            rounded="xl"
                            px={3}
                            fontWeight="semibold"
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            cursor="pointer"
                            _hover={{ bg: { base: 'brand.100', _dark: 'brand.900' } }}
                            onClick={() => {
                              setPacienteSelecionado(null);
                              setTermoBusca('');
                              setResultadosBusca([]);
                            }}
                          >
                            <Icon icon="lucide:repeat" width={14} height={14} />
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
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                        Local da Internação
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        Selecione a enfermaria/setor e o leito disponível para alocação
                      </Text>
                    </Box>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <chakra.label htmlFor="int-enfermaria" {...labelStyles}>
                          Enfermaria / Setor <Text as="span" color="rose.500">*</Text>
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
                            <Select.Trigger aria-required="true" h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                              <Select.ValueText placeholder="Selecione o setor..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {enfermariasCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      </Box>

                      <Box>
                        <chakra.label htmlFor="int-leito" {...labelStyles}>
                          Leito (Livres) <Text as="span" color="rose.500">*</Text>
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
                            <Select.Trigger aria-required="true" h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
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
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {leitosCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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

          {/* RODAPÉ COM NAVEGAÇÃO ENTRE ETAPAS + SALVAR */}
          <Flex
            px={6}
            py={4}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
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
                  size="sm"
                  h="38px"
                  px={3.5}
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.secondary"
                  fontSize="xs"
                  fontWeight="semibold"
                  cursor="pointer"
                  onClick={voltarAba}
                >
                  <Icon icon="lucide:arrow-left" width={14} height={14} />
                  Anterior
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  h="38px"
                  px={3.5}
                  rounded="xl"
                  color="fg.muted"
                  fontSize="xs"
                  fontWeight="semibold"
                  cursor="pointer"
                  disabled={salvando}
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
                  variant="subtle"
                  colorPalette="brand"
                  size="sm"
                  h="38px"
                  px={4}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  cursor="pointer"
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
                size="sm"
                h="38px"
                px={5}
                rounded="xl"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                fontWeight="semibold"
                fontSize="xs"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
              >
                {salvando ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:check" width={15} height={15} />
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
