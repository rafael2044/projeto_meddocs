'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  IconButton,
  Input,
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

function SecaoCabecalho({ icone, titulo, subtitulo }: { icone: string; titulo: string; subtitulo: string }) {
  return (
    <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
      <Flex
        w={7}
        h={7}
        rounded="lg"
        bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
        color={{ base: 'blue.600', _dark: 'blue.400' }}
        align="center"
        justify="center"
      >
        <Icon icon={icone} width={16} height={16} />
      </Flex>
      <Box>
        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">{titulo}</Heading>
        <Text fontSize="11px" color="fg.muted">{subtitulo}</Text>
      </Box>
    </Flex>
  );
}

export function NovaInternacaoModal({
  isOpen,
  onClose,
  onSuccess,
  atendimentoIdPrevio,
  pacienteIdPrevio,
  solicitacaoAih,
}: NovaInternacaoModalProps) {
  const [step, setStep] = useState<'FORM' | 'PRINT'>('FORM');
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
  const printRef = useRef<HTMLDivElement>(null);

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
      } else if (!pacienteIdPrevio) {
        setPacienteSelecionado(null);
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

      // Se veio da página de atendimento médico ou solicitação AIH com um paciente pré-definido
      const idPacienteAlvo = solicitacaoAih?.paciente_id || pacienteIdPrevio;
      if (solicitacaoAih?.paciente) {
        setPacienteSelecionado(solicitacaoAih.paciente);
      } else if (idPacienteAlvo) {
        const paciente = await pacienteService.obterPorId(idPacienteAlvo);
        if (paciente) setPacienteSelecionado(paciente);
      }
    } catch (error) {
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

  // Aplica a máscara dinâmica ao input dependendo do tipo selecionado
  const handleTermoBuscaChange = (val: string) => {
    if (tipoBusca === 'cpf') setTermoBusca(maskCPF(val));
    else if (tipoBusca === 'data_nascimento') {
      let v = val.replace(/\D/g, '');
      if (v.length > 8) v = v.substring(0, 8);
      if (v.length > 4) v = v.replace(/(\d{2})(\d{2})(\d{1,4})/, '$1/$2/$3');
      else if (v.length > 2) v = v.replace(/(\d{2})(\d{1,2})/, '$1/$2');
      setTermoBusca(v);
    } else if (tipoBusca === 'cartao_sus') setTermoBusca(val.replace(/\D/g, '').substring(0, 15));
    else setTermoBusca(val); // Nome não tem máscara
  };

  // Formata a data de DD/MM/YYYY para YYYY-MM-DD para enviar pra API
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

      const resultados = await pacienteService.listar(0, 100, params.nome, params.cpf, params.cartao_sus, params.data_nascimento);

      if (resultados.dados.length === 0) {
        setErro('Nenhum paciente encontrado com esses dados.');
      } else if (resultados.dados.length === 1) {
        setPacienteSelecionado(resultados.dados[0]);
        toast.success('Paciente encontrado!');
      } else {
        setResultadosBusca(resultados.dados);
      }
    } catch (error) {
      setErro('Erro ao buscar paciente. Tente novamente.');
    } finally {
      setBuscandoPaciente(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!pacienteSelecionado) {
      setErro('Selecione um paciente.');
      return;
    }
    if (!enfermariaId) {
      setErro('Selecione uma enfermaria.');
      return;
    }
    if (!leitoId) {
      setErro('Selecione um leito.');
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

  const desabilitado = salvando || !pacienteSelecionado || !enfermariaId || !leitoId;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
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
          maxH="95vh"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          {/* CABEÇALHO */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            justify="space-between"
            align="center"
            flexShrink={0}
          >
            <Flex align="center" gap={3}>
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
                <Icon icon="lucide:bed" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">Registrar Internação</Heading>
                <Text fontSize="xs" color="fg.muted">Admissão de paciente</Text>
              </Box>
            </Flex>
            <IconButton
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              variant="ghost"
              size="sm"
              color="fg.muted"
              _hover={{ color: 'rose.500', bg: { base: 'rose.50', _dark: 'rose.950/30' } }}
              rounded="xl"
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          {/* CORPO DO MODAL */}
          <Box p={6} overflowY="auto" flex={1}>
            {erro && (
              <Flex
                mb={5}
                p={3.5}
                bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
                color={{ base: 'rose.600', _dark: 'rose.400' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                align="center"
                gap={2}
              >
                <Icon icon="lucide:alert-circle" width={16} height={16} style={{ flexShrink: 0 }} />
                {erro}
              </Flex>
            )}

            <chakra.form id="internacao-form" onSubmit={handleSubmit}>
              <Stack gap={5}>
                {/* 1. BUSCA DE PACIENTE */}
                <Stack p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" gap={4}>
                  <SecaoCabecalho icone="lucide:user" titulo="Identificação do Paciente" subtitulo="Busque e selecione o paciente a ser internado" />

                  {!pacienteSelecionado ? (
                    <>
                      <Flex direction={{ base: 'column', sm: 'row' }} gap={3}>
                        <Box position="relative" w={{ base: 'full', sm: '33.333%' }}>
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:filter" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col1 = createListCollection({ items: [{ value: "cpf", label: "CPF" }, { value: "nome", label: "Nome" }, { value: "cartao_sus", label: "Cartão SUS" }, { value: "data_nascimento", label: "Data Nasc." }] });
                            return (
                              <Select.Root collection={_col1} value={String((tipoBusca) ?? '') !== '' ? [String(tipoBusca)] : []} onValueChange={(details) => {
                                setTipoBusca((details.value[0] ?? '') as any);
                                setTermoBusca('');
                                setResultadosBusca([]);
                              }} disabled={buscandoPaciente} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm">
                                    <Select.ValueText placeholder='Selecione...' truncate />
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

                        <Box flex={1} position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:search" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={termoBusca}
                            onChange={e => handleTermoBuscaChange(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                            placeholder={`Buscar por ${tipoBusca === 'data_nascimento' ? 'DD/MM/YYYY' : tipoBusca.toUpperCase()}...`}
                            disabled={buscandoPaciente}
                            pl={10}
                            pr={12}
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            fontSize="sm"
                          />
                          <IconButton
                            type="button"
                            onClick={buscarPaciente}
                            disabled={buscandoPaciente || !termoBusca}
                            aria-label="Buscar paciente"
                            position="absolute"
                            right={2}
                            top="50%"
                            transform="translateY(-50%)"
                            size="xs"
                            p={1.5}
                            bg={{ base: 'slate.900', _dark: 'slate.100' }}
                            color={{ base: 'white', _dark: 'slate.900' }}
                            _hover={{ bg: { base: 'slate.800', _dark: 'white' } }}
                            rounded="lg"
                          >
                            {buscandoPaciente ? (
                              <Spinner size="xs" />
                            ) : (
                              <Icon icon="lucide:search" width={16} height={16} />
                            )}
                          </IconButton>
                        </Box>
                      </Flex>

                      {/* LISTA DE RESULTADOS (Se retornar mais de um) */}
                      {resultadosBusca.length > 0 && (
                        <Box
                          borderWidth="1px"
                          borderColor="border.subtle"
                          rounded="2xl"
                          overflow="hidden"
                          bg="bg.surface"
                          maxH={56}
                          overflowY="auto"
                        >
                          <Flex
                            px={4}
                            py={3}
                            bg="bg.subtle"
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.muted"
                            borderBottomWidth="1px"
                            borderColor="border.subtle"
                            align="center"
                            gap={2}
                          >
                            <Icon icon="lucide:list" width={14} height={14} />
                            Selecione o paciente correto ({resultadosBusca.length} encontrados):
                          </Flex>
                          <chakra.ul listStyleType="none" m={0} p={0}>
                            {resultadosBusca.map((p: any, idx: number) => (
                              <chakra.li
                                key={p.id}
                                onClick={() => {
                                  setPacienteSelecionado(p);
                                  setResultadosBusca([]);
                                }}
                                w="full"
                                px={4}
                                py={3}
                                textAlign="left"
                                borderTopWidth={idx > 0 ? '1px' : '0'}
                                borderColor="border.subtle"
                                _hover={{ bg: { base: 'blue.50', _dark: 'slate.800' } }}
                                cursor="pointer"
                                transition="colors 0.15s"
                              >
                                <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                                  {p.nome}
                                </Text>
                                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                                  CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'} • Nasc: {p.data_nascimento ? new Date(p.data_nascimento).toLocaleDateString('pt-br') : 'N/A'}
                                </Text>
                              </chakra.li>
                            ))}
                          </chakra.ul>
                        </Box>
                      )}
                    </>
                  ) : (
                    <Flex
                      align="center"
                      justify="space-between"
                      bg={{ base: 'blue.50', _dark: 'blue.950/30' }}
                      borderWidth="1px"
                      borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                      p={4}
                      rounded="2xl"
                    >
                      <Flex align="center" gap={4}>
                        <Flex
                          w={11}
                          h={11}
                          bg="blue.600"
                          rounded="xl"
                          align="center"
                          justify="center"
                          color="white"
                          fontWeight="bold"
                          fontSize="lg"
                          flexShrink={0}
                        >
                          {pacienteSelecionado.nome.charAt(0)}
                        </Flex>
                        <Box>
                          <Text fontWeight="bold" color="fg.primary" lineHeight="tight">
                            {pacienteSelecionado.nome}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" mt={0.5}>
                            CPF: {maskCPF(pacienteSelecionado.cpf || '')}
                          </Text>
                        </Box>
                      </Flex>

                      {/* Só exibe o botão Trocar se o paciente não veio forçado da tela anterior */}
                      {!pacienteIdPrevio && (
                        <Button
                          type="button"
                          variant="ghost"
                          colorPalette="blue"
                          size="xs"
                          rounded="xl"
                          px={3}
                          py={2}
                          h="auto"
                          fontSize="xs"
                          fontWeight="semibold"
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

                {/* 2. DADOS DA INTERNAÇÃO */}
                <Stack
                  p={5}
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={4}
                  transition="opacity 0.3s"
                  opacity={pacienteSelecionado ? 1 : 0.4}
                  pointerEvents={pacienteSelecionado ? 'auto' : 'none'}
                  filter={pacienteSelecionado ? 'none' : 'grayscale(100%)'}
                >
                  <SecaoCabecalho icone="lucide:bed" titulo="Local da Internação" subtitulo="Enfermaria e leito livre" />

                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={4}>
                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Enfermaria/Setor <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          pointerEvents="none"
                          color="fg.muted"
                          zIndex={1}
                        >
                          <Icon icon="lucide:building-2" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col2 = createListCollection({ items: [...enfermarias.map((enf) => ({ value: String(enf.id), label: String(enf.nome) }))] });
                          return (
                            <Select.Root collection={_col2} value={String((enfermariaId) ?? '') !== '' ? [String(enfermariaId)] : []} onValueChange={(details) => {
                              setEnfermariaId((details.value[0] ?? ''));
                              setLeitoId('');
                            }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm">
                                  <Select.ValueText placeholder="Selecione..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col2.items.map((item) => (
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
                    </Box>

                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Leito (Livres) <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          pointerEvents="none"
                          color="fg.muted"
                          zIndex={1}
                        >
                          <Icon icon="lucide:bed-double" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col3 = createListCollection({ items: [...leitos.map((leito) => ({ value: String(leito.id), label: `Leito ${leito.numero}- ${leito.tipo_leito?.descricao ?? leito.tipo}` }))] });
                          return (
                            <Select.Root collection={_col3} value={String((leitoId) ?? '') !== '' ? [String(leitoId)] : []} onValueChange={(details) => setLeitoId((details.value[0] ?? ''))} disabled={!enfermariaId || leitos.length === 0} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm">
                                  <Select.ValueText placeholder={String(leitos.length === 0 && enfermariaId ? 'Nenhum leito livre' : 'Selecione...')} truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col3.items.map((item) => (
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
                    </Box>
                  </Grid>
                </Stack>

                <DadosAdmissaoCampos key={solicitacaoAih?.id ?? 'direta'} solicitacaoAih={solicitacaoAih} />
              </Stack>
            </chakra.form>
          </Box>

          {/* RODAPÉ */}
          <Flex
            px={6}
            py={4}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="flex-end"
            gap={3}
            flexShrink={0}
          >
            <Button
              type="button"
              onClick={onClose}
              disabled={salvando}
              variant="ghost"
              size="sm"
              rounded="xl"
              px={4}
              py={2.5}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="internacao-form"
              disabled={desabilitado}
              colorPalette="blue"
              size="sm"
              rounded="xl"
              px={5}
              py={2.5}
              h="auto"
              fontSize="xs"
              fontWeight="semibold"
              shadow="sm"
            >
              {salvando ? (
                <Spinner size="xs" />
              ) : (
                <Icon icon="lucide:check" width={16} height={16} />
              )}
              Registrar Internação
            </Button>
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
