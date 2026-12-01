'use client';

import { useState, FormEvent, useEffect, useMemo } from 'react';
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
  Textarea,
  Stack,
  SimpleGrid,
  Spinner,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';

import { ProtectedModal } from '@/components/ProtectedModal';

import { Paciente } from '@/types/assistencial/paciente';
import { Especialidade, Profissional } from '@/types/accounts/profissional';
import {
  Agendamento,
  AgendamentoFormData,
  AgendamentoUpdate,
  StatusAgendamento,
  TipoAgendamento,
} from '@/types/assistencial/agendamento';
import { agendamentoService } from '@/services/agendamentoService';
import { pacienteService } from '@/services/pacienteService';
import { especialidadeService } from '@/services/especialidadeService';
import { profissionalService } from '@/services/profissionalService';
import { tipoExameService } from '@/services/tipoExameService';
import { exameService } from '@/services/exameService';
import { TipoExame } from '@/types/assistencial/fichaExame';
import { Exame } from '@/types/assistencial/clinico';
import { maskCPF, removerMascara } from '@/utils/masks';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface AgendamentoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  agendamentoParaEditar?: Agendamento | null;
}

type AbaAgendamento = 'paciente' | 'atendimento' | 'horario';

const TIPOS_BUSCA_ITEMS = [
  { value: 'cpf', label: 'CPF' },
  { value: 'nome', label: 'Nome' },
  { value: 'cartao_sus', label: 'Cartão SUS' },
  { value: 'data_nascimento', label: 'Nascimento' },
];

const STATUS_ITEMS = [
  { value: String(StatusAgendamento.AGENDADO), label: 'Agendado' },
  { value: String(StatusAgendamento.EM_ANDAMENTO), label: 'Em Andamento' },
  { value: String(StatusAgendamento.REALIZADO), label: 'Realizado' },
  { value: String(StatusAgendamento.CANCELADO), label: 'Cancelado' },
  { value: String(StatusAgendamento.FALTOU), label: 'Faltou' },
];

export function AgendamentoFormModal({
  isOpen,
  onClose,
  onSuccess,
  agendamentoParaEditar,
}: AgendamentoFormModalProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaAgendamento>('paciente');
  const [dataHora, setDataHora] = useState(() => {
    const agora = new Date();
    agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
    return agora.toISOString().slice(0, 16);
  });
  const [status, setStatus] = useState<StatusAgendamento>(StatusAgendamento.AGENDADO);
  const [observacoes, setObservacoes] = useState('');

  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome' | 'cartao_sus' | 'data_nascimento'>('cpf');
  const [termoBusca, setTermoBusca] = useState('');
  const [pacienteEncontrado, setPacienteEncontrado] = useState<Paciente | null>(null);
  const [resultadosBusca, setResultadosBusca] = useState<Paciente[]>([]);
  const [buscandoPaciente, setBuscandoPaciente] = useState(false);

  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [especialidadeSelecionada, setEspecialidadeSelecionada] = useState<number>(0);
  const [profissionalSelecionado, setProfissionalSelecionado] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const [tipoAgendamento, setTipoAgendamento] = useState<TipoAgendamento>(TipoAgendamento.CONSULTA);
  const [tiposExame, setTiposExame] = useState<TipoExame[]>([]);
  const [exames, setExames] = useState<Exame[]>([]);
  const [tipoExameId, setTipoExameId] = useState<number>(0);
  const [exameId, setExameId] = useState<number>(0);

  const tipoBuscaCollection = useMemo(() => createListCollection({ items: TIPOS_BUSCA_ITEMS }), []);
  const statusCollection = useMemo(() => createListCollection({ items: STATUS_ITEMS }), []);

  const tiposExameCollection = useMemo(
    () =>
      createListCollection({
        items: tiposExame.map((te) => ({ value: String(te.id), label: String(te.nome) })),
      }),
    [tiposExame],
  );

  const examesCollection = useMemo(
    () =>
      createListCollection({
        items: exames.map((ex) => ({ value: String(ex.id), label: String(ex.nome) })),
      }),
    [exames],
  );

  const especialidadesCollection = useMemo(
    () =>
      createListCollection({
        items: especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) })),
      }),
    [especialidades],
  );

  const profissionaisFiltrados = useMemo(
    () =>
      especialidadeSelecionada === 0
        ? []
        : profissionais.filter((m) =>
            m.especialidades.some((esp) => esp.id === especialidadeSelecionada),
          ),
    [especialidadeSelecionada, profissionais],
  );

  const profissionaisCollection = useMemo(
    () =>
      createListCollection({
        items: profissionaisFiltrados.map((m) => ({ value: String(m.id), label: `Dr(a). ${m.nome}` })),
      }),
    [profissionaisFiltrados],
  );

  useEffect(() => {
    if (isOpen) {
      especialidadeService
        .listar(0, 100)
        .then((res) => setEspecialidades(res.dados))
        .catch(console.error);
      profissionalService
        .listar(0, 100)
        .then((res) => setProfissionais(res.dados))
        .catch(console.error);
      tipoExameService
        .listar(0, 100, true)
        .then((res) => setTiposExame(res.dados))
        .catch(console.error);

      if (agendamentoParaEditar) {
        setEspecialidadeSelecionada(agendamentoParaEditar.especialidade_id);
        setProfissionalSelecionado(agendamentoParaEditar.profissional_id);
        setDataHora(agendamentoParaEditar.criado_em.substring(0, 16));
        setStatus(agendamentoParaEditar.status);
        setAbaAtiva('horario');

        if (agendamentoParaEditar.tipo === TipoAgendamento.EXAME) {
          setTipoAgendamento(TipoAgendamento.EXAME);
          if (agendamentoParaEditar.tipo_exame_id) setTipoExameId(agendamentoParaEditar.tipo_exame_id);
          if (agendamentoParaEditar.exame_id) setExameId(agendamentoParaEditar.exame_id);
        } else {
          setTipoAgendamento(TipoAgendamento.CONSULTA);
        }

        if (agendamentoParaEditar.paciente) {
          setPacienteEncontrado(agendamentoParaEditar.paciente);
        }
      } else {
        resetForm();
      }
    }
  }, [isOpen, agendamentoParaEditar]);

  useEffect(() => {
    if (tipoExameId > 0) {
      exameService
        .listar(0, 100, undefined, true, tipoExameId)
        .then((res) => {
          setExames(res.dados);
        })
        .catch(console.error);
      if (!agendamentoParaEditar) setExameId(0);
    } else {
      setExames([]);
      setExameId(0);
    }
  }, [tipoExameId, agendamentoParaEditar]);

  const resetForm = () => {
    setDataHora(() => {
      const agora = new Date();
      agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
      return agora.toISOString().slice(0, 16);
    });
    setPacienteEncontrado(null);
    setStatus(StatusAgendamento.AGENDADO);
    setTermoBusca('');
    setTipoBusca('cpf');
    setResultadosBusca([]);
    setEspecialidadeSelecionada(0);
    setProfissionalSelecionado(0);
    setErro('');
    setObservacoes('');
    setTipoAgendamento(TipoAgendamento.CONSULTA);
    setTipoExameId(0);
    setExameId(0);
    setAbaAtiva('paciente');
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
    if (!termoBusca.trim()) return;
    setErro('');
    setBuscandoPaciente(true);
    try {
      const params: {
        cpf?: string;
        nome?: string;
        cartao_sus?: string;
        data_nascimento?: string;
      } = {};
      if (tipoBusca === 'cpf') params.cpf = removerMascara(termoBusca);
      if (tipoBusca === 'nome') params.nome = termoBusca;
      if (tipoBusca === 'cartao_sus') params.cartao_sus = removerMascara(termoBusca);
      if (tipoBusca === 'data_nascimento') params.data_nascimento = formatarDataParaAPI(termoBusca);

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
      return setErro('Selecione o paciente para o agendamento.');
    }
    if (especialidadeSelecionada === 0 || profissionalSelecionado === 0) {
      setAbaAtiva('atendimento');
      return setErro('Selecione a especialidade e o profissional responsável.');
    }
    if (tipoAgendamento === TipoAgendamento.EXAME && (!tipoExameId || !exameId)) {
      setAbaAtiva('atendimento');
      return setErro('Selecione o tipo de exame e o exame desejado.');
    }
    if (!dataHora) {
      setAbaAtiva('horario');
      return setErro('Informe a data e hora do agendamento.');
    }

    setLoading(true);
    setErro('');

    try {
      if (agendamentoParaEditar) {
        const dadosParaEnvio: AgendamentoUpdate = { status, observacoes };
        await agendamentoService.atualizar(agendamentoParaEditar.id, dadosParaEnvio);
        toast.success('Agendamento atualizado com sucesso!');
      } else {
        const dadosParaEnvio: AgendamentoFormData = {
          paciente_id: pacienteEncontrado.id,
          profissional_id: profissionalSelecionado,
          especialidade_id: especialidadeSelecionada,
          data_hora: dataHora,
          status,
          tipo: tipoAgendamento,
          tipo_exame_id: tipoAgendamento === TipoAgendamento.EXAME ? tipoExameId : undefined,
          exame_id: tipoAgendamento === TipoAgendamento.EXAME ? exameId : undefined,
        };
        await agendamentoService.criar(dadosParaEnvio);
        toast.success('Novo agendamento registrado com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao registrar agendamento.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const pacienteCompleto = Boolean(pacienteEncontrado);
  const atendimentoCompleto =
    especialidadeSelecionada > 0 &&
    profissionalSelecionado > 0 &&
    (tipoAgendamento !== TipoAgendamento.EXAME || (tipoExameId > 0 && exameId > 0));
  const horarioCompleto = Boolean(dataHora);

  const abas: { id: AbaAgendamento; numero: string; titulo: string; completo: boolean }[] = [
    { id: 'paciente', numero: '1', titulo: 'Paciente', completo: pacienteCompleto },
    { id: 'atendimento', numero: '2', titulo: 'Tipo & Profissional', completo: atendimentoCompleto },
    { id: 'horario', numero: '3', titulo: 'Horário & Status', completo: horarioCompleto },
  ];

  const avancarAba = () => {
    setErro('');
    if (abaAtiva === 'paciente') setAbaAtiva('atendimento');
    else if (abaAtiva === 'atendimento') setAbaAtiva('horario');
  };

  const voltarAba = () => {
    setErro('');
    if (abaAtiva === 'horario') setAbaAtiva('atendimento');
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
    <ProtectedModal
      onClose={onClose}
      permissions={['agendamento:criar', 'agendamento:atualizar']}
      matchAll={true}
    >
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
                <Icon icon="healthicons:calendar" width={20} height={20} />
              </Flex>
              <Box>
                <HStack gap={2} align="center" flexWrap="wrap">
                  <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                    {agendamentoParaEditar ? 'Editar Agendamento' : 'Novo Agendamento'}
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
                    {agendamentoParaEditar ? 'Atualização de Status' : 'Agenda Clínica'}
                  </Badge>
                </HStack>
                <Text fontSize="xs" color="fg.muted">
                  {agendamentoParaEditar
                    ? 'Revise os dados e atualize o status ou observações'
                    : 'Preencha as etapas abaixo para agendar consulta ou exame'}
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

              <chakra.form id="agendamento-form" onSubmit={handleSubmit} noValidate>
                {/* ETAPA 1: PACIENTE */}
                {abaAtiva === 'paciente' && (
                  <Stack gap={4}>
                    <Box>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                        Identificação do Paciente
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        Localize o paciente por CPF, nome, Cartão SUS ou data de nascimento
                      </Text>
                    </Box>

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
                              setResultadosBusca([]);
                            }}
                            disabled={!!agendamentoParaEditar || buscandoPaciente}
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
                              disabled={!!agendamentoParaEditar || buscandoPaciente}
                              autoFocus
                              {...inputStyles}
                            />
                          </Box>
                          <Button
                            type="button"
                            onClick={buscarPaciente}
                            disabled={buscandoPaciente || !termoBusca || !!agendamentoParaEditar}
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
                        {!agendamentoParaEditar && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setPacienteEncontrado(null);
                              setTermoBusca('');
                            }}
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
                        <Box px={3.5} py={2} bg="bg.subtle" fontSize="11px" fontWeight="semibold" color="fg.muted" borderBottomWidth="1px" borderColor="border.subtle">
                          Selecione o paciente:
                        </Box>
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

                {/* ETAPA 2: TIPO & PROFISSIONAL */}
                {abaAtiva === 'atendimento' && (
                  <Stack gap={4}>
                    <Box>
                      <Text {...labelStyles}>
                        Tipo de agendamento <Text as="span" color="rose.500">*</Text>
                      </Text>
                      <SimpleGrid columns={2} gap={2.5}>
                        {[
                          { value: TipoAgendamento.CONSULTA, label: 'Atendimento / Consulta', icon: 'lucide:stethoscope' },
                          { value: TipoAgendamento.EXAME, label: 'Exame', icon: 'lucide:test-tubes' },
                        ].map((op) => {
                          const selecionado = tipoAgendamento === op.value;
                          return (
                            <chakra.button
                              key={op.value}
                              type="button"
                              disabled={!!agendamentoParaEditar}
                              onClick={() => {
                                if (!agendamentoParaEditar) {
                                  setTipoAgendamento(op.value);
                                  if (op.value === TipoAgendamento.CONSULTA) {
                                    setTipoExameId(0);
                                    setExameId(0);
                                  }
                                }
                              }}
                              display="flex"
                              alignItems="center"
                              justifyContent="center"
                              gap={2}
                              h="42px"
                              px={3}
                              rounded="xl"
                              borderWidth="1px"
                              borderColor={selecionado ? 'brand.500' : 'border.subtle'}
                              bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                              color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                              fontSize="xs"
                              fontWeight={selecionado ? 'semibold' : 'medium'}
                              cursor={agendamentoParaEditar ? 'not-allowed' : 'pointer'}
                              opacity={agendamentoParaEditar ? 0.65 : 1}
                              transition="all 0.15s ease"
                            >
                              <Icon icon={op.icon} width={15} height={15} />
                              {op.label}
                            </chakra.button>
                          );
                        })}
                      </SimpleGrid>
                    </Box>

                    {tipoAgendamento === TipoAgendamento.EXAME && (
                      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                        <Box>
                          <chakra.label htmlFor="agend-tipo-exame" {...labelStyles}>
                            Tipo de Exame <Text as="span" color="rose.500">*</Text>
                          </chakra.label>
                          <Select.Root
                            collection={tiposExameCollection}
                            value={tipoExameId > 0 ? [String(tipoExameId)] : []}
                            onValueChange={(details) => setTipoExameId(Number(details.value[0] ?? 0))}
                            disabled={!!agendamentoParaEditar}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect id="agend-tipo-exame" />
                            <Select.Control>
                              <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                                <Select.ValueText placeholder="Selecione o tipo..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                  {tiposExameCollection.items.map((item) => (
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
                          <chakra.label htmlFor="agend-exame" {...labelStyles}>
                            Exame <Text as="span" color="rose.500">*</Text>
                          </chakra.label>
                          <Select.Root
                            collection={examesCollection}
                            value={exameId > 0 ? [String(exameId)] : []}
                            onValueChange={(details) => setExameId(Number(details.value[0] ?? 0))}
                            disabled={tipoExameId === 0 || !!agendamentoParaEditar}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect id="agend-exame" />
                            <Select.Control>
                              <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                                <Select.ValueText
                                  placeholder={tipoExameId === 0 ? 'Escolha o tipo antes' : 'Selecione o exame...'}
                                  truncate
                                />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                  {examesCollection.items.map((item) => (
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

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <chakra.label htmlFor="agend-especialidade" {...labelStyles}>
                          Especialidade <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Select.Root
                          collection={especialidadesCollection}
                          value={especialidadeSelecionada > 0 ? [String(especialidadeSelecionada)] : []}
                          onValueChange={(details) => {
                            setEspecialidadeSelecionada(Number(details.value[0] ?? 0));
                            setProfissionalSelecionado(0);
                          }}
                          disabled={!!agendamentoParaEditar}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="agend-especialidade" />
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
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto" className="custom-scrollbar">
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
                        <chakra.label htmlFor="agend-profissional" {...labelStyles}>
                          Profissional <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Select.Root
                          collection={profissionaisCollection}
                          value={profissionalSelecionado > 0 ? [String(profissionalSelecionado)] : []}
                          onValueChange={(details) => setProfissionalSelecionado(Number(details.value[0] ?? 0))}
                          disabled={especialidadeSelecionada === 0 || !!agendamentoParaEditar}
                          positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                        >
                          <Select.HiddenSelect id="agend-profissional" />
                          <Select.Control>
                            <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                              <Select.ValueText
                                placeholder={especialidadeSelecionada === 0 ? 'Escolha a especialidade antes' : 'Selecione o profissional...'}
                                truncate
                              />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto" className="custom-scrollbar">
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
                  </Stack>
                )}

                {/* ETAPA 3: HORÁRIO & STATUS */}
                {abaAtiva === 'horario' && (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box gridColumn={agendamentoParaEditar ? undefined : { base: 'span 1', sm: 'span 2' }}>
                      <chakra.label htmlFor="agend-data-hora" {...labelStyles}>
                        Data e Hora <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1} display="inline-flex">
                          <Icon icon="lucide:calendar-clock" width={15} height={15} />
                        </Box>
                        <Input
                          id="agend-data-hora"
                          type="datetime-local"
                          value={dataHora}
                          onChange={(e) => setDataHora(e.target.value)}
                          disabled={!!agendamentoParaEditar}
                          {...inputStyles}
                        />
                      </Box>
                    </Box>

                    {agendamentoParaEditar && (
                      <>
                        <Box>
                          <chakra.label htmlFor="agend-status" {...labelStyles}>
                            Status
                          </chakra.label>
                          <Select.Root
                            collection={statusCollection}
                            value={[String(status)]}
                            onValueChange={(details) => setStatus((details.value[0] ?? StatusAgendamento.AGENDADO) as StatusAgendamento)}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect id="agend-status" />
                            <Select.Control>
                              <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} className="custom-scrollbar">
                                  {statusCollection.items.map((item) => (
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

                        <Box gridColumn={{ base: 'span 1', sm: 'span 2' }}>
                          <chakra.label htmlFor="agend-obs" {...labelStyles}>
                            Observações
                          </chakra.label>
                          <Textarea
                            id="agend-obs"
                            value={observacoes}
                            onChange={(e) => setObservacoes(e.target.value)}
                            placeholder="Alguma observação importante para este atendimento?"
                            rows={3}
                            w="full"
                            p={3.5}
                            fontSize="sm"
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            bg="bg.subtle"
                            color="fg.primary"
                            resize="vertical"
                          />
                        </Box>
                      </>
                    )}
                  </SimpleGrid>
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
                  disabled={loading}
                  onClick={onClose}
                >
                  Cancelar
                </Button>
              )}
            </HStack>

            <HStack gap={2}>
              {abaAtiva !== 'horario' && (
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
                form="agendamento-form"
                disabled={loading || !pacienteEncontrado}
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
                {agendamentoParaEditar ? 'Salvar Alterações' : 'Confirmar Agendamento'}
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>
    </ProtectedModal>
  );
}
