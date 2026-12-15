'use client';

import { useState, FormEvent, useEffect, useMemo } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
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
import { maskCPF, maskTelefone, removerMascara } from '@/utils/masks';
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
  const [semCadastro, setSemCadastro] = useState(false);
  const [nomePaciente, setNomePaciente] = useState('');
  const [telefonePaciente, setTelefonePaciente] = useState('');
  const [cpfPaciente, setCpfPaciente] = useState('');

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
        setPacienteEncontrado(agendamentoParaEditar.paciente);
        setSemCadastro(!agendamentoParaEditar.paciente_id);
        setNomePaciente(agendamentoParaEditar.nome_paciente || '');
        setTelefonePaciente(maskTelefone(agendamentoParaEditar.telefone_paciente || ''));
        setCpfPaciente(maskCPF(agendamentoParaEditar.cpf_paciente || ''));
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
    setSemCadastro(false);
    setNomePaciente('');
    setTelefonePaciente('');
    setCpfPaciente('');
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
    if (!agendamentoParaEditar && !semCadastro && !pacienteEncontrado) {
      setAbaAtiva('paciente');
      return setErro('Selecione o paciente para o agendamento.');
    }
    if (!agendamentoParaEditar && semCadastro && nomePaciente.trim().length < 3) {
      setAbaAtiva('paciente');
      return setErro('Informe o nome do paciente (mínimo 3 caracteres).');
    }
    if (!agendamentoParaEditar && semCadastro && cpfPaciente && removerMascara(cpfPaciente).length !== 11) {
      setAbaAtiva('paciente');
      return setErro('O CPF deve conter 11 dígitos, ou pode ficar em branco.');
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
          paciente_id: semCadastro ? null : pacienteEncontrado!.id,
          nome_paciente: semCadastro ? nomePaciente.trim() : undefined,
          telefone_paciente: semCadastro ? removerMascara(telefonePaciente) : undefined,
          cpf_paciente: semCadastro ? removerMascara(cpfPaciente) : undefined,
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
      const dadosErro = axiosError.response?.data;
      setErro(dadosErro?.detail || (dadosErro ? Object.values(dadosErro).flat().join(' ') : 'Erro ao registrar agendamento.'));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const pacienteCompleto = semCadastro ? nomePaciente.trim().length >= 3 : Boolean(pacienteEncontrado);
  const atendimentoCompleto =
    especialidadeSelecionada > 0 &&
    profissionalSelecionado > 0 &&
    (tipoAgendamento !== TipoAgendamento.EXAME || (tipoExameId > 0 && exameId > 0));
  const horarioCompleto = Boolean(dataHora);

  const abas: { id: AbaAgendamento; numero: string; titulo: string; completo: boolean }[] = [
    { id: 'paciente', numero: '01', titulo: 'PACIENTE', completo: pacienteCompleto },
    { id: 'atendimento', numero: '02', titulo: 'TIPO E PROFISSIONAL', completo: atendimentoCompleto },
    { id: 'horario', numero: '03', titulo: 'HORÁRIO E STATUS', completo: horarioCompleto },
  ];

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
    h: '38px',
    w: 'full',
    pl: 10,
    pr: 3.5,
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
        backdropFilter="blur(2px)"
        p={4}
      >
        <Flex
          role="dialog"
          aria-modal="true"
          bg={swissSurface}
          borderWidth="1px"
          borderColor={swissBorder}
          borderTopWidth="2.5px"
          borderTopColor={swissAccent}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="2xl"
          overflow="hidden"
          direction="column"
          maxH="90vh"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Cabeçalho Editorial */}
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
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
                mb={1}
              >
                {agendamentoParaEditar ? 'AGENDA CLÍNICA • ATUALIZAÇÃO' : 'AGENDA CLÍNICA • MEDDOCS'}
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {agendamentoParaEditar ? 'Editar Agendamento' : 'Novo Agendamento'}
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                {agendamentoParaEditar
                  ? 'Revise os dados e atualize o status ou observações'
                  : 'Preencha as etapas abaixo para agendar consulta ou exame'}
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

          {/* Abas Editoriais */}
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
                  py={2.5}
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  whiteSpace="nowrap"
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  color={ativa ? swissAccent : swissFgMuted}
                  borderBottomWidth="2px"
                  borderColor={ativa ? swissAccent : 'transparent'}
                  mb="-1px"
                  bg="transparent"
                  cursor="pointer"
                  transition="color 0.15s ease"
                  _hover={{ color: ativa ? swissAccent : swissFgPrimary }}
                >
                  {`${aba.numero} / ${aba.titulo}`}
                  {aba.completo && (
                    <Box as="span" color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                      <Icon icon="lucide:check" width={12} height={12} />
                    </Box>
                  )}
                </chakra.button>
              );
            })}
          </HStack>

          {/* Corpo rolável */}
          <Box flex={1} overflowY="auto" p={6} className="custom-scrollbar">
            <chakra.form id="agendamento-form" onSubmit={handleSubmit} noValidate>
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
                    fontWeight="medium"
                    gap={2.5}
                  >
                    <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                      <Icon icon="lucide:alert-circle" width={15} height={15} />
                    </Box>
                    <Text as="span">{erro}</Text>
                  </HStack>
                )}

                {/* ETAPA 1: PACIENTE */}
                {abaAtiva === 'paciente' && (
                  <Stack gap={4}>
                    <Box>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        Identificação do Paciente
                      </Text>
                      <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                        Selecione um paciente cadastrado ou reserve o horário para uma pessoa sem cadastro
                      </Text>
                    </Box>

                    <HStack gap={2} flexWrap="wrap">
                      <Button type="button" variant="outline" h="36px" rounded="sm" fontSize="xs" aria-pressed={!semCadastro} bg={!semCadastro ? swissSubtle : swissSurface} disabled={!!agendamentoParaEditar} onClick={() => { setSemCadastro(false); setErro(''); }}>Paciente cadastrado</Button>
                      <Button type="button" variant="outline" h="36px" rounded="sm" fontSize="xs" aria-pressed={semCadastro} bg={semCadastro ? swissSubtle : swissSurface} disabled={!!agendamentoParaEditar} onClick={() => { setSemCadastro(true); setPacienteEncontrado(null); setResultadosBusca([]); setErro(''); }}>Paciente sem cadastro</Button>
                    </HStack>
                    {semCadastro ? (
                      <Stack gap={4}>
                        <Box p={3} bg={swissSubtle} rounded="sm" borderWidth="1px" borderLeftWidth="3px" borderColor={swissBorder} fontSize="xs" color={swissFgSecondary}>O cadastro completo será realizado na abertura da ficha. Este agendamento ainda não terá prontuário vinculado.</Box>
                        <Box><chakra.label htmlFor="agendamento-nome-paciente" {...labelStyles}>Nome do paciente <Text as="span" color={swissAccent}>*</Text></chakra.label><Input id="agendamento-nome-paciente" value={nomePaciente} onChange={(e) => setNomePaciente(e.target.value)} maxLength={100} aria-required="true" disabled={!!agendamentoParaEditar} {...inputStyles} pl={3.5} /></Box>
                        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                          <Box><chakra.label htmlFor="agendamento-telefone-paciente" {...labelStyles}>Telefone (opcional)</chakra.label><Input id="agendamento-telefone-paciente" value={telefonePaciente} onChange={(e) => setTelefonePaciente(maskTelefone(e.target.value))} disabled={!!agendamentoParaEditar} {...inputStyles} pl={3.5} /></Box>
                          <Box><chakra.label htmlFor="agendamento-cpf-paciente" {...labelStyles}>CPF (opcional)</chakra.label><Input id="agendamento-cpf-paciente" value={cpfPaciente} onChange={(e) => setCpfPaciente(maskCPF(e.target.value))} disabled={!!agendamentoParaEditar} {...inputStyles} pl={3.5} /></Box>
                        </SimpleGrid>
                      </Stack>
                    ) : <>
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
                              <Select.Trigger h="38px" px={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
                                <Select.ValueText placeholder="Tipo..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} className="custom-scrollbar">
                                  {tipoBuscaCollection.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                            <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1} display="inline-flex">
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
                            h="38px"
                            px={4}
                            rounded="sm"
                            fontSize="xs"
                            fontWeight="600"
                            bg={swissInk}
                            _hover={{ bg: swissInkHover }}
                            color="white"
                            cursor="pointer"
                            flexShrink={0}
                          >
                            {buscandoPaciente ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:search" width={14} height={14} />}
                            Buscar
                          </Button>
                        </Flex>
                      </Flex>
                    ) : (
                      <Flex
                        align="center"
                        justify="space-between"
                        px={3.5}
                        py={3}
                        bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                        borderWidth="1px"
                        borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                        borderLeftWidth="3px"
                        borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        rounded="sm"
                        gap={3}
                      >
                        <HStack gap={3} minW={0}>
                          <Flex
                            w={9}
                            h={9}
                            bg={swissInk}
                            rounded="sm"
                            align="center"
                            justify="center"
                            color="white"
                            fontFamily="mono"
                            fontWeight="700"
                            fontSize="sm"
                            flexShrink={0}
                          >
                            {pacienteEncontrado.nome.charAt(0)}
                          </Flex>
                          <Box minW={0}>
                            <Text fontWeight="600" fontSize="sm" color={swissFgPrimary} truncate>
                              {pacienteEncontrado.nome}
                            </Text>
                            <Text fontSize="11px" color={swissFgMuted} mt={0.5} fontFamily="mono">
                              CPF: {pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : 'N/A'} • NASC:{' '}
                              {new Date(pacienteEncontrado.data_nascimento).toLocaleDateString('pt-BR')}
                            </Text>
                          </Box>
                        </HStack>
                        {!agendamentoParaEditar && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            h="28px"
                            onClick={() => {
                              setPacienteEncontrado(null);
                              setTermoBusca('');
                            }}
                            px={3}
                            rounded="sm"
                            bg={swissSurface}
                            borderColor={swissBorder}
                            fontWeight="600"
                            color={swissFgPrimary}
                            cursor="pointer"
                            _hover={{ borderColor: swissBorderStrong }}
                          >
                            Trocar
                          </Button>
                        )}
                      </Flex>
                    )}

                    {resultadosBusca.length > 0 && !pacienteEncontrado && (
                      <Box borderWidth="1px" borderColor={swissBorder} rounded="sm" overflow="hidden" bg={swissSurface} maxH="220px" overflowY="auto" className="custom-scrollbar">
                        <Box px={3.5} py={2} bg={swissSubtle} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} borderBottomWidth="1px" borderColor={swissBorder}>
                          Selecione o paciente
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
                              <Text fontSize="11px" color={swissFgMuted} mt={0.5} fontFamily="mono">
                                CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'}
                              </Text>
                            </Box>
                            <Box color={swissAccent} display="inline-flex">
                              <Icon icon="lucide:user-check" width={15} height={15} />
                            </Box>
                          </chakra.button>
                        ))}
                      </Box>
                    )}
                    </>}
                  </Stack>
                )}

                {/* ETAPA 2: TIPO & PROFISSIONAL */}
                {abaAtiva === 'atendimento' && (
                  <Stack gap={4}>
                    <Box>
                      <Text {...labelStyles}>
                        Tipo de agendamento <Box as="span" color={swissAccent}>*</Box>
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
                              h="38px"
                              px={3}
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={selecionado ? 'brand.500' : swissBorder}
                              bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : swissSurface}
                              color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : swissFgSecondary}
                              fontSize="xs"
                              fontWeight={selecionado ? '600' : '500'}
                              cursor={agendamentoParaEditar ? 'not-allowed' : 'pointer'}
                              opacity={agendamentoParaEditar ? 0.65 : 1}
                              transition="all 0.15s ease"
                              _hover={{ borderColor: selecionado ? 'brand.500' : swissBorderStrong }}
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
                            Tipo de Exame <Box as="span" color={swissAccent}>*</Box>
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
                              <Select.Trigger h="38px" px={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
                                <Select.ValueText placeholder="Selecione o tipo..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                  {tiposExameCollection.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                          <chakra.label htmlFor="agend-exame" {...labelStyles}>
                            Exame <Box as="span" color={swissAccent}>*</Box>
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
                              <Select.Trigger h="38px" px={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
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
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                  {examesCollection.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                    )}

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <chakra.label htmlFor="agend-especialidade" {...labelStyles}>
                          Especialidade <Box as="span" color={swissAccent}>*</Box>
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
                            <Select.Trigger h="38px" px={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
                              <Select.ValueText placeholder="Selecione a especialidade..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {especialidadesCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                        <chakra.label htmlFor="agend-profissional" {...labelStyles}>
                          Profissional <Box as="span" color={swissAccent}>*</Box>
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
                            <Select.Trigger h="38px" px={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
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
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {profissionaisCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                )}

                {/* ETAPA 3: HORÁRIO & STATUS */}
                {abaAtiva === 'horario' && (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box gridColumn={agendamentoParaEditar ? undefined : { base: 'span 1', sm: 'span 2' }}>
                      <chakra.label htmlFor="agend-data-hora" {...labelStyles}>
                        Data e Hora <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color={swissFgMuted} pointerEvents="none" zIndex={1} display="inline-flex">
                          <Icon icon="lucide:calendar-clock" width={15} height={15} />
                        </Box>
                        <Input
                          id="agend-data-hora"
                          type="datetime-local"
                          value={dataHora}
                          onChange={(e) => setDataHora(e.target.value)}
                          disabled={!!agendamentoParaEditar}
                          {...inputStyles}
                          bg={agendamentoParaEditar ? swissSubtle : swissSurface}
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
                              <Select.Trigger h="38px" px={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} className="custom-scrollbar">
                                  {statusCollection.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={swissAccent} />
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
                            p={3}
                            fontSize="sm"
                            rounded="sm"
                            borderWidth="1px"
                            borderColor={swissBorder}
                            bg={swissSurface}
                            color={swissFgPrimary}
                            resize="vertical"
                            _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                          />
                        </Box>
                      </>
                    )}
                  </SimpleGrid>
                )}
              </Stack>
            </chakra.form>
          </Box>

          {/* Rodapé Editorial */}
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
            flexWrap="wrap"
          >
            <HStack gap={3}>
              <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} display={{ base: 'none', sm: 'block' }}>
                * Campos obrigatórios
              </Text>
              {abaAtiva !== 'paciente' ? (
                <Button
                  type="button"
                  variant="outline"
                  h="36px"
                  px={3.5}
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgSecondary}
                  fontSize="xs"
                  fontWeight="600"
                  cursor="pointer"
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
                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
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
                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                  onClick={avancarAba}
                >
                  Próximo
                  <Icon icon="lucide:arrow-right" width={14} height={14} />
                </Button>
              )}

              <Button
                type="submit"
                form="agendamento-form"
                disabled={loading || (!agendamentoParaEditar && !pacienteCompleto)}
                h="36px"
                px={5}
                rounded="sm"
                bg={swissInk}
                _hover={{ bg: swissInkHover }}
                color="white"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                gap={1.5}
                cursor="pointer"
              >
                {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
                {agendamentoParaEditar ? 'Salvar Alterações' : 'Confirmar Agendamento'}
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>
    </ProtectedModal>
  );
}
