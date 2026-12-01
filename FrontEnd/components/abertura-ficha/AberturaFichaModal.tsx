'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Flex,
  Heading,
  HStack,
  Text,
  Button,
  IconButton,
  Input,
  Stack,
  SimpleGrid,
  Spinner,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';

import { atendimentoService } from '@/services/atendimentoService';
import { pacienteService } from '@/services/pacienteService';
import { especialidadeService } from '@/services/especialidadeService';
import { profissionalService } from '@/services/profissionalService';
import { configuracaoService } from '@/services/configuracaoService';

import { Paciente } from '@/types/assistencial/paciente';
import { Especialidade, Profissional } from '@/types/accounts/profissional';
import { Agendamento } from '@/types/assistencial/agendamento';
import { ModalidadeAtendimento, AtendimentoCreate } from '@/types/assistencial/atendimento';
import { PacientePacote } from '@/types/assistencial/pacientePacote';
import { maskCPF, removerMascara } from '@/utils/masks';
import { PacienteFormModal } from '@/components/paciente/PacienteFormModal';

interface AberturaFichaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  agendamentoBase?: Agendamento | null;
  senhaId?: number;
}

type AbaFicha = 'paciente' | 'atendimento' | 'modalidade';

const TIPOS_BUSCA_ITEMS = [
  { value: 'cpf', label: 'CPF' },
  { value: 'nome', label: 'Nome' },
  { value: 'cartao_sus', label: 'Cartão SUS' },
  { value: 'data_nascimento', label: 'Nascimento' },
];

export function AberturaFichaModal({
  isOpen,
  onClose,
  onSuccess,
  agendamentoBase,
  senhaId,
}: AberturaFichaModalProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaFicha>('paciente');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [triagemObrigatoria, setTriagemObrigatoria] = useState(true);

  // Estados de Busca de Paciente (apenas para avulso)
  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome' | 'cartao_sus' | 'data_nascimento'>('cpf');
  const [termoBusca, setTermoBusca] = useState('');
  const [pacienteEncontrado, setPacienteEncontrado] = useState<Paciente | null>(null);
  const [resultadosBusca, setResultadosBusca] = useState<Paciente[]>([]);
  const [buscandoPaciente, setBuscandoPaciente] = useState(false);

  // Dados do Atendimento
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [especialidadeId, setEspecialidadeId] = useState<number>(0);
  const [profissionalId, setProfissionalId] = useState<number>(0);

  // Modalidade e Pagamento
  const [modalidade, setModalidade] = useState<ModalidadeAtendimento>(ModalidadeAtendimento.PARTICULAR);
  const [valor, setValor] = useState<number>(0);
  const [pacotesAtivos, setPacotesAtivos] = useState<PacientePacote[]>([]);
  const [pacotePacienteId, setPacotePacienteId] = useState<number | string>('');
  const [isNovoPacienteOpen, setIsNovoPacienteOpen] = useState(false);

  const tipoBuscaCollection = useMemo(
    () => createListCollection({ items: TIPOS_BUSCA_ITEMS }),
    [],
  );

  const especialidadesCollection = useMemo(
    () =>
      createListCollection({
        items: especialidades.map((e) => ({ value: String(e.id), label: String(e.nome) })),
      }),
    [especialidades],
  );

  const profissionaisFiltrados = useMemo(
    () =>
      especialidadeId === 0
        ? []
        : profissionais.filter((p) => p.especialidades.some((e) => e.id === especialidadeId)),
    [especialidadeId, profissionais],
  );

  const profissionaisCollection = useMemo(
    () =>
      createListCollection({
        items: profissionaisFiltrados.map((p) => ({ value: String(p.id), label: String(p.nome) })),
      }),
    [profissionaisFiltrados],
  );

  const pacotesCollection = useMemo(
    () =>
      createListCollection({
        items: pacotesAtivos.map((p) => ({
          value: String(p.id),
          label: `${p.pacote?.nome} (${p.sessoes_restantes} rest.)`,
        })),
      }),
    [pacotesAtivos],
  );

  const resetForm = () => {
    setPacienteEncontrado(null);
    setTermoBusca('');
    setResultadosBusca([]);
    setEspecialidadeId(0);
    setProfissionalId(0);
    setModalidade(ModalidadeAtendimento.PARTICULAR);
    setValor(0);
    setPacotePacienteId('');
    setErro('');
    setAbaAtiva('paciente');
  };

  async function carregarDadosIniciais() {
    try {
      const [resEsp, resProf] = await Promise.all([
        especialidadeService.listar(0, 100),
        profissionalService.listar(0, 100),
      ]);
      setEspecialidades(resEsp.dados);
      setProfissionais(resProf.dados);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    if (isOpen) {
      Promise.resolve().then(() => carregarDadosIniciais());
      configuracaoService
        .obterPorChave('triagem_obrigatoria')
        .then((config) => setTriagemObrigatoria(config?.valor !== 'false'))
        .catch(() => setTriagemObrigatoria(true));
      if (agendamentoBase) {
        Promise.resolve().then(() => {
          setPacienteEncontrado(agendamentoBase.paciente);
          setEspecialidadeId(agendamentoBase.especialidade_id);
          setProfissionalId(agendamentoBase.profissional_id);
          setAbaAtiva('modalidade');
        });
      } else {
        Promise.resolve().then(() => resetForm());
      }
    }
  }, [isOpen, agendamentoBase]);

  useEffect(() => {
    if (pacienteEncontrado) {
      pacienteService
        .listarPacotesAtivos(pacienteEncontrado.id)
        .then((res) => setPacotesAtivos(res))
        .catch(console.error);
    } else {
      Promise.resolve().then(() => setPacotesAtivos([]));
    }
  }, [pacienteEncontrado]);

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

  const buscarPaciente = async () => {
    if (!termoBusca.trim()) return;
    setErro('');
    setBuscandoPaciente(true);
    try {
      const params: {
        nome?: string;
        cpf?: string;
        cartao_sus?: string;
        data_nascimento?: string;
      } = {};
      if (tipoBusca === 'cpf') params.cpf = removerMascara(termoBusca);
      if (tipoBusca === 'nome') params.nome = termoBusca;
      if (tipoBusca === 'cartao_sus') params.cartao_sus = removerMascara(termoBusca);
      if (tipoBusca === 'data_nascimento') {
        const partes = termoBusca.split('/');
        if (partes.length === 3) params.data_nascimento = `${partes[2]}-${partes[1]}-${partes[0]}`;
      }

      const res = await pacienteService.listar(
        0,
        50,
        params.nome,
        params.cpf,
        params.cartao_sus,
        params.data_nascimento,
      );
      if (res.dados.length === 0) setErro('Paciente não encontrado.');
      else if (res.dados.length === 1) setPacienteEncontrado(res.dados[0]);
      else setResultadosBusca(res.dados);
    } catch {
      setErro('Erro ao buscar paciente.');
    } finally {
      setBuscandoPaciente(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pacienteEncontrado) {
      setAbaAtiva('paciente');
      return setErro('Selecione ou cadastre o paciente antes de abrir a ficha.');
    }
    if (!especialidadeId || !profissionalId) {
      setAbaAtiva('atendimento');
      return setErro('Selecione a especialidade e o profissional de destino.');
    }
    if (modalidade === ModalidadeAtendimento.PACOTE && !pacotePacienteId) {
      setAbaAtiva('modalidade');
      return setErro('Selecione o pacote ativo para baixar a sessão.');
    }

    setLoading(true);
    setErro('');

    try {
      const payload: AtendimentoCreate = {
        paciente_id: pacienteEncontrado.id,
        profissional_id: profissionalId,
        especialidade_id: especialidadeId,
        modalidade,
        agendamento_id: agendamentoBase?.id,
        valor: modalidade === ModalidadeAtendimento.PARTICULAR ? valor : 0,
        pacote_paciente_id:
          modalidade === ModalidadeAtendimento.PACOTE ? Number(pacotePacienteId) : undefined,
        senha_id: senhaId,
      };

      await atendimentoService.create(payload);
      toast.success('Ficha de Atendimento aberta com sucesso!');
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { detail?: string } } }).response?.data?.detail ||
        'Erro ao abrir ficha.';
      setErro(message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const pacienteCompleto = Boolean(pacienteEncontrado);
  const atendimentoCompleto = especialidadeId > 0 && profissionalId > 0;
  const modalidadeCompleta =
    modalidade !== ModalidadeAtendimento.PACOTE || Boolean(pacotePacienteId);

  const abas: { id: AbaFicha; numero: string; titulo: string; completo: boolean }[] = [
    { id: 'paciente', numero: '1', titulo: 'Paciente', completo: pacienteCompleto },
    { id: 'atendimento', numero: '2', titulo: 'Atendimento', completo: atendimentoCompleto },
    { id: 'modalidade', numero: '3', titulo: 'Modalidade', completo: modalidadeCompleta },
  ];

  const avancarAba = () => {
    setErro('');
    if (abaAtiva === 'paciente') setAbaAtiva('atendimento');
    else if (abaAtiva === 'atendimento') setAbaAtiva('modalidade');
  };

  const voltarAba = () => {
    setErro('');
    if (abaAtiva === 'modalidade') setAbaAtiva('atendimento');
    else if (abaAtiva === 'atendimento') setAbaAtiva('paciente');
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
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="2xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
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
              <Icon icon="material-symbols:clinical-notes-sharp" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2} align="center" flexWrap="wrap">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                  Nova Ficha de Atendimento
                </Heading>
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
                  {agendamentoBase ? 'Vínculo com Agendamento' : 'Atendimento Avulso'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Preencha as etapas abaixo para iniciar o atendimento
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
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

        {/* CORPO DO FORMULÁRIO */}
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

            {!triagemObrigatoria && (
              <HStack
                p={3.5}
                bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
                color={{ base: 'amber.800', _dark: 'amber.200' }}
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                gap={2.5}
              >
                <Box color={{ base: 'amber.600', _dark: 'amber.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:info" width={16} height={16} />
                </Box>
                <Text>Triagem opcional — O atendimento seguirá direto para a fila médica</Text>
              </HStack>
            )}

            <chakra.form id="ficha-form" onSubmit={handleSubmit} noValidate>
              {/* ETAPA 1: PACIENTE */}
              {abaAtiva === 'paciente' && (
                <Stack gap={4}>
                  <Flex align="center" justify="space-between" gap={2} flexWrap="wrap">
                    <Box>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                        Identificação do Paciente
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        Pesquise um paciente cadastrado ou registre um novo prontuário
                      </Text>
                    </Box>
                    {!pacienteEncontrado && (
                      <Button
                        type="button"
                        size="xs"
                        h="34px"
                        px={3}
                        rounded="xl"
                        variant="subtle"
                        colorPalette="emerald"
                        fontWeight="semibold"
                        cursor="pointer"
                        onClick={() => setIsNovoPacienteOpen(true)}
                      >
                        <Icon icon="lucide:user-plus" width={14} height={14} />
                        Novo Paciente
                      </Button>
                    )}
                  </Flex>

                  {!pacienteEncontrado ? (
                    <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5}>
                      <Box w={{ base: 'full', sm: 44 }} flexShrink={0}>
                        <Select.Root
                          collection={tipoBuscaCollection}
                          value={[tipoBusca]}
                          onValueChange={(details) => {
                            setTipoBusca(
                              (details.value[0] ?? 'cpf') as 'cpf' | 'nome' | 'cartao_sus' | 'data_nascimento',
                            );
                            setTermoBusca('');
                          }}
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
                          <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1} display="inline-flex">
                            <Icon icon="lucide:search" width={15} height={15} />
                          </Box>
                          <Input
                            type="text"
                            value={termoBusca}
                            onChange={(e) => handleTermoBuscaChange(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                            placeholder={`Pesquisar por ${tipoBusca === 'data_nascimento' ? 'DD/MM/AAAA' : tipoBusca.replace('_', ' ')}...`}
                            autoFocus
                            {...inputStyles}
                          />
                        </Box>
                        <Button
                          type="button"
                          onClick={buscarPaciente}
                          disabled={buscandoPaciente}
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
                          {pacienteEncontrado.nome.charAt(0)}
                        </Flex>
                        <Box>
                          <Text fontWeight="bold" fontSize="sm" color="fg.primary" lineHeight="tight">
                            {pacienteEncontrado.nome}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" mt={0.5} fontFamily="mono">
                            CPF: {pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : 'N/A'} • Nasc:{' '}
                            {new Date(pacienteEncontrado.data_nascimento).toLocaleDateString('pt-BR')}
                          </Text>
                        </Box>
                      </HStack>
                      {!agendamentoBase && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => setPacienteEncontrado(null)}
                          px={3}
                          rounded="xl"
                          fontWeight="semibold"
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          cursor="pointer"
                          _hover={{ bg: { base: 'brand.100', _dark: 'brand.900' } }}
                        >
                          Trocar
                        </Button>
                      )}
                    </Flex>
                  )}

                  {resultadosBusca.length > 0 && !pacienteEncontrado && (
                    <Box borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden" bg="bg.surface" maxH="220px" overflowY="auto" className="custom-scrollbar">
                      {resultadosBusca.map((p, idx) => (
                        <chakra.button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPacienteEncontrado(p);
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
                              CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'}
                            </Text>
                          </Box>
                          <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                            <Icon icon="lucide:user-check" width={16} height={16} />
                          </Box>
                        </chakra.button>
                      ))}
                    </Box>
                  )}
                </Stack>
              )}

              {/* ETAPA 2: ATENDIMENTO */}
              {abaAtiva === 'atendimento' && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label htmlFor="ficha-especialidade" {...labelStyles}>
                      Especialidade <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Select.Root
                      collection={especialidadesCollection}
                      value={especialidadeId > 0 ? [String(especialidadeId)] : []}
                      onValueChange={(details) => {
                        setEspecialidadeId(Number(details.value[0] ?? 0));
                        setProfissionalId(0);
                      }}
                      disabled={!!agendamentoBase}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect id="ficha-especialidade" />
                      <Select.Control>
                        <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                          <Select.ValueText placeholder="Selecione a especialidade..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {especialidadesCollection.items.map((item) => (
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
                    <chakra.label htmlFor="ficha-profissional" {...labelStyles}>
                      Profissional <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Select.Root
                      collection={profissionaisCollection}
                      value={profissionalId > 0 ? [String(profissionalId)] : []}
                      onValueChange={(details) => setProfissionalId(Number(details.value[0] ?? 0))}
                      disabled={!!agendamentoBase || !especialidadeId}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect id="ficha-profissional" />
                      <Select.Control>
                        <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                          <Select.ValueText
                            placeholder={especialidadeId ? 'Selecione o profissional...' : 'Escolha a especialidade antes'}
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
                            {profissionaisCollection.items.map((item) => (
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
              )}

              {/* ETAPA 3: MODALIDADE */}
              {abaAtiva === 'modalidade' && (
                <Stack gap={4}>
                  <Box>
                    <Text {...labelStyles}>
                      Modalidade financeira <Text as="span" color="rose.500">*</Text>
                    </Text>
                    <SimpleGrid columns={3} gap={2}>
                      {Object.values(ModalidadeAtendimento).map((m) => {
                        const selecionado = modalidade === m;
                        return (
                          <chakra.button
                            key={m}
                            type="button"
                            onClick={() => setModalidade(m)}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            gap={1.5}
                            h="42px"
                            px={3}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor={selecionado ? 'brand.500' : 'border.subtle'}
                            bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                            color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                            fontSize="xs"
                            fontWeight={selecionado ? 'semibold' : 'medium'}
                            cursor="pointer"
                            transition="all 0.15s ease"
                          >
                            {m === ModalidadeAtendimento.PACOTE && pacotesAtivos.length === 0 ? (
                              <Text as="span" opacity={0.55} title="Sem pacotes ativos">
                                {m}
                              </Text>
                            ) : (
                              m
                            )}
                          </chakra.button>
                        );
                      })}
                    </SimpleGrid>
                  </Box>

                  {modalidade === ModalidadeAtendimento.PARTICULAR && (
                    <Box>
                      <chakra.label htmlFor="ficha-valor" {...labelStyles}>
                        Valor do Atendimento (R$)
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1} display="inline-flex">
                          <Icon icon="lucide:dollar-sign" width={15} height={15} />
                        </Box>
                        <Input
                          id="ficha-valor"
                          type="number"
                          step="0.01"
                          value={valor}
                          onChange={(e) => setValor(Number(e.target.value))}
                          fontWeight="semibold"
                          {...inputStyles}
                        />
                      </Box>
                    </Box>
                  )}

                  {modalidade === ModalidadeAtendimento.PACOTE && (
                    <Box>
                      <chakra.label htmlFor="ficha-pacote" {...labelStyles}>
                        Selecionar Pacote Ativo <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Select.Root
                        collection={pacotesCollection}
                        value={pacotePacienteId ? [String(pacotePacienteId)] : []}
                        onValueChange={(details) => setPacotePacienteId(details.value[0] ?? '')}
                        positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect id="ficha-pacote" />
                        <Select.Control>
                          <Select.Trigger aria-required="true" h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                            <Select.ValueText placeholder="Escolha o pacote para baixar sessão..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {pacotesCollection.items.map((item) => (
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
                  )}

                  {modalidade === ModalidadeAtendimento.SUS && (
                    <HStack
                      p={3.5}
                      bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                      borderWidth="1px"
                      borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                      rounded="xl"
                      gap={3}
                    >
                      <Flex
                        w={8}
                        h={8}
                        bg={{ base: 'emerald.100', _dark: 'emerald.900' }}
                        rounded="lg"
                        align="center"
                        justify="center"
                        color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        flexShrink={0}
                      >
                        <Icon icon="lucide:check" width={16} height={16} />
                      </Flex>
                      <Text fontSize="xs" fontWeight="semibold" color={{ base: 'emerald.700', _dark: 'emerald.300' }}>
                        Atendimento via Sistema Único de Saúde (SUS)
                      </Text>
                    </HStack>
                  )}
                </Stack>
              )}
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
                onClick={onClose}
              >
                Cancelar
              </Button>
            )}
          </HStack>

          <HStack gap={2}>
            {abaAtiva !== 'modalidade' && (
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
              form="ficha-form"
              disabled={loading || !pacienteEncontrado || !profissionalId}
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
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={15} height={15} />}
              {triagemObrigatoria ? 'Abrir Ficha' : 'Abrir Ficha e Enviar'}
            </Button>
          </HStack>
        </Flex>
      </Flex>

      {/* Modal de Cadastro de Paciente */}
      <PacienteFormModal
        isOpen={isNovoPacienteOpen}
        onClose={() => setIsNovoPacienteOpen(false)}
        onSuccess={() => setIsNovoPacienteOpen(false)}
        onPacienteCreated={(novoPaciente) => {
          setPacienteEncontrado(novoPaciente);
          setResultadosBusca([]);
          setTermoBusca('');
        }}
      />
    </Flex>
  );
}
