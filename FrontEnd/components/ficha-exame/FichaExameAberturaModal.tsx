'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';

import { pacienteService } from '@/services/pacienteService';
import { especialidadeService } from '@/services/especialidadeService';
import { profissionalService } from '@/services/profissionalService';
import { tipoExameService } from '@/services/tipoExameService';
import { exameService } from '@/services/exameService';
import { fichaExameService } from '@/services/fichaExameService';

import { Paciente } from '@/types/assistencial/paciente';
import { Especialidade, Profissional } from '@/types/accounts/profissional';
import { TipoExame, FichaExame, FichaExameFormData, ModalidadeExame } from '@/types/assistencial/fichaExame';
import { Exame } from '@/types/assistencial/clinico';
import { Agendamento } from '@/types/assistencial/agendamento';
import { maskCPF, removerMascara } from '@/utils/masks';
import { PacienteFormModal } from '@/components/paciente/PacienteFormModal';
import { useVinculoPaciente } from '@/components/agendamento/useVinculoPaciente';

interface FichaExameAberturaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (ficha: FichaExame) => void;
  agendamentoBase?: Agendamento | null;
  senhaId?: number;
  onAgendamentoVinculado?: (agendamento: Agendamento) => void;
}

type AbaFichaExame = 'paciente' | 'exame' | 'modalidade';

const TIPOS_BUSCA_ITEMS = [
  { value: 'cpf', label: 'CPF' },
  { value: 'nome', label: 'Nome' },
  { value: 'cartao_sus', label: 'Cartão SUS' },
  { value: 'data_nascimento', label: 'Nascimento' },
];

export function FichaExameAberturaModal({
  isOpen,
  onClose,
  onSuccess,
  agendamentoBase,
  senhaId,
  onAgendamentoVinculado,
}: FichaExameAberturaModalProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaFichaExame>('paciente');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome' | 'cartao_sus' | 'data_nascimento'>('cpf');
  const [termoBusca, setTermoBusca] = useState('');
  const [pacienteEncontrado, setPacienteEncontrado] = useState<Paciente | null>(null);
  const [resultadosBusca, setResultadosBusca] = useState<Paciente[]>([]);
  const [buscandoPaciente, setBuscandoPaciente] = useState(false);

  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [especialidadeId, setEspecialidadeId] = useState<number>(0);
  const [profissionalId, setProfissionalId] = useState<number>(0);

  const [tiposExame, setTiposExame] = useState<TipoExame[]>([]);
  const [exames, setExames] = useState<Exame[]>([]);
  const [tipoExameId, setTipoExameId] = useState<number>(0);
  const [exameId, setExameId] = useState<number>(0);

  const [observacoes, setObservacoes] = useState('');
  const [indicacaoClinica, setIndicacaoClinica] = useState('');

  const [modalidade, setModalidade] = useState<ModalidadeExame>(ModalidadeExame.PARTICULAR);
  const [valor, setValor] = useState<number>(0);
  const [isNovoPacienteOpen, setIsNovoPacienteOpen] = useState(false);
  const { selecionarPaciente, criarPaciente, vinculando, erroVinculo, dadosIniciais } = useVinculoPaciente(agendamentoBase, setPacienteEncontrado, onAgendamentoVinculado);

  const tipoBuscaCollection = useMemo(() => createListCollection({ items: TIPOS_BUSCA_ITEMS }), []);

  const especialidadesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '0', label: 'Todas as especialidades' },
          ...especialidades.map((e) => ({ value: String(e.id), label: String(e.nome) })),
        ],
      }),
    [especialidades],
  );

  const profissionaisFiltrados = useMemo(
    () =>
      especialidadeId === 0
        ? profissionais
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

  const tiposExameCollection = useMemo(
    () =>
      createListCollection({
        items: tiposExame.map((t) => ({ value: String(t.id), label: String(t.nome) })),
      }),
    [tiposExame],
  );

  const examesCollection = useMemo(
    () =>
      createListCollection({
        items: exames.map((e) => ({ value: String(e.id), label: String(e.nome) })),
      }),
    [exames],
  );

  const resetForm = () => {
    setPacienteEncontrado(null);
    setTermoBusca('');
    setResultadosBusca([]);
    setEspecialidadeId(0);
    setProfissionalId(0);
    setTipoExameId(0);
    setExameId(0);
    setObservacoes('');
    setIndicacaoClinica('');
    setErro('');
    setModalidade(ModalidadeExame.PARTICULAR);
    setValor(0);
    setAbaAtiva('paciente');
  };

  async function carregarDadosIniciais() {
    try {
      const [resEsp, resProf, resTipos] = await Promise.all([
        especialidadeService.listar(0, 100),
        profissionalService.listar(0, 100),
        tipoExameService.listar(0, 100, true),
      ]);
      setEspecialidades(resEsp.dados);
      setProfissionais(resProf.dados);
      setTiposExame(resTipos.dados);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    if (isOpen) {
      carregarDadosIniciais();
      if (agendamentoBase) {
        setPacienteEncontrado(agendamentoBase.paciente);
        setEspecialidadeId(agendamentoBase.especialidade_id);
        setProfissionalId(agendamentoBase.profissional_id);
        if (agendamentoBase.tipo_exame_id) {
          setTipoExameId(agendamentoBase.tipo_exame_id);
        }
        if (agendamentoBase.exame_id) {
          setExameId(agendamentoBase.exame_id);
        }
        setAbaAtiva(!agendamentoBase.paciente_id ? 'paciente' : agendamentoBase.tipo_exame_id && agendamentoBase.exame_id ? 'modalidade' : 'exame');
      } else {
        resetForm();
      }
    }
  }, [isOpen, agendamentoBase]);

  useEffect(() => {
    if (tipoExameId > 0) {
      exameService
        .listar(0, 100, undefined, true, tipoExameId)
        .then((res) => {
          setExames(res.dados);
        })
        .catch(console.error);
      if (agendamentoBase?.tipo_exame_id !== tipoExameId || !agendamentoBase?.exame_id) setExameId(0);
    } else {
      setExames([]);
      setExameId(0);
    }
  }, [tipoExameId]);

  useEffect(() => {
    if (
      exames.length > 0 &&
      agendamentoBase?.exame_id &&
      exames.some((e) => e.id === agendamentoBase.exame_id)
    ) {
      setExameId(agendamentoBase.exame_id);
    }
  }, [exames, agendamentoBase]);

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
      const params: { nome?: string; cpf?: string; cartao_sus?: string; data_nascimento?: string } = {};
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
      else if (res.dados.length === 1) await selecionarPaciente(res.dados[0]);
      else setResultadosBusca(res.dados);
    } catch {
      setErro('Erro ao buscar paciente.');
    } finally {
      setBuscandoPaciente(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || vinculando) return;
    if (vinculando) return;
    if (!pacienteEncontrado) {
      setAbaAtiva('paciente');
      return setErro('Selecione ou cadastre o paciente antes de abrir a ficha de exame.');
    }
    if (!tipoExameId || !exameId || !profissionalId) {
      setAbaAtiva('exame');
      return setErro('Selecione o tipo de exame, o exame e o profissional executante.');
    }

    setLoading(true);
    setErro('');

    try {
      const payload: FichaExameFormData = {
        paciente_id: pacienteEncontrado.id,
        profissional_id: profissionalId,
        especialidade_id: especialidadeId || undefined,
        tipo_exame_id: tipoExameId,
        exame_id: exameId,
        agendamento_id: agendamentoBase?.id,
        observacoes: observacoes || undefined,
        indicacao_clinica: indicacaoClinica || undefined,
        modalidade,
        valor: modalidade === ModalidadeExame.PARTICULAR ? valor : 0,
        senha_id: senhaId,
      };

      const fichaCriada = await fichaExameService.criar(payload);
      toast.success('Ficha de exame aberta com sucesso!');
      onSuccess(fichaCriada);
      onClose();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { detail?: string } } }).response?.data?.detail ||
        'Erro ao abrir ficha de exame.';
      setErro(message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const pacienteCompleto = Boolean(pacienteEncontrado);
  const exameCompleto = tipoExameId > 0 && exameId > 0 && profissionalId > 0;
  const modalidadeCompleta = Boolean(modalidade);

  const abas: { id: AbaFichaExame; numero: string; titulo: string; completo: boolean }[] = [
    { id: 'paciente', numero: '01', titulo: 'PACIENTE', completo: pacienteCompleto },
    { id: 'exame', numero: '02', titulo: 'EXAME & PROFISSIONAL', completo: exameCompleto },
    { id: 'modalidade', numero: '03', titulo: 'MODALIDADE & CLÍNICA', completo: modalidadeCompleta },
  ];

  const avancarAba = () => {
    setErro('');
    if (abaAtiva === 'paciente') setAbaAtiva('exame');
    else if (abaAtiva === 'exame') setAbaAtiva('modalidade');
  };

  const voltarAba = () => {
    setErro('');
    if (abaAtiva === 'modalidade') setAbaAtiva('exame');
    else if (abaAtiva === 'exame') setAbaAtiva('paciente');
  };

  const inputStyles = {
    h: '38px',
    w: 'full',
    pl: 9,
    pr: 3,
    fontSize: 'sm',
    rounded: 'sm',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.surface',
    color: 'fg.primary',
    _focus: { borderColor: 'border.strong', boxShadow: 'none' },
  } as const;

  const labelStyles = {
    display: 'block',
    fontSize: '10px',
    fontFamily: 'mono',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'fg.muted',
    mb: 1.5,
  } as const;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="2xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="flex-start"
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              DIAGNÓSTICO • {agendamentoBase ? 'VÍNCULO COM AGENDAMENTO' : 'EXAME AVULSO'}
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              color="fg.primary"
              letterSpacing="-0.02em"
              mt={0.5}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Nova Ficha de Exame
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              Preencha as etapas abaixo para abrir a ficha e encaminhar à fila de exames
            </Text>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar modal"
            title="Fechar"
            size="xs"
            h="30px"
            w="30px"
            minW="30px"
            variant="ghost"
            color="fg.muted"
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            rounded="sm"
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Abas Internas Swiss */}
        <Flex
          px={6}
          bg="bg.subtle"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          gap={6}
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
                gap={2}
                py={3}
                borderBottomWidth="2px"
                borderColor={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'transparent'}
                color={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                fontFamily="mono"
                fontSize="11px"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                whiteSpace="nowrap"
                cursor="pointer"
                transition="color 0.15s, border-color 0.15s"
                _hover={{ color: ativa ? undefined : 'fg.primary' }}
              >
                <Text as="span">
                  {aba.numero} / {aba.titulo}
                </Text>
                {aba.completo && (
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                    <Icon icon="lucide:check-circle-2" width={13} height={13} />
                  </Box>
                )}
              </chakra.button>
            );
          })}
        </Flex>

        {/* Corpo do Formulário */}
        <Box px={6} py={5} overflowY="auto" flex={1} minH={0} className="custom-scrollbar">
          <Stack gap={4}>
            {(erro || erroVinculo) && (
              <HStack
                role="alert"
                p={3.5}
                bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                rounded="sm"
                fontSize="xs"
                fontWeight="medium"
                gap={2.5}
              >
                <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro || erroVinculo}</Text>
              </HStack>
            )}

            <chakra.form id="ficha-exame-form" onSubmit={handleSubmit} noValidate>
              {/* ETAPA 1: PACIENTE */}
              {abaAtiva === 'paciente' && (
                <Stack gap={4}>
                  {agendamentoBase && !agendamentoBase.paciente_id && !pacienteEncontrado && (
                    <Box role="status" p={3.5} bg="bg.subtle" borderWidth="1px" borderLeftWidth="3px" borderColor={{ base: 'amber.600', _dark: 'amber.400' }} rounded="sm" fontSize="sm">
                      Este agendamento de {agendamentoBase.nome_paciente} ainda não possui paciente vinculado. Cadastre um novo paciente ou localize um cadastro existente para continuar.
                    </Box>
                  )}
                  {vinculando && <Text role="status" fontSize="xs" color="fg.muted">Vinculando paciente ao agendamento...</Text>}
                  <Flex align="center" justify="space-between" gap={2} flexWrap="wrap">
                    <Box>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                        Identificação do Paciente
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        Busque um paciente cadastrado ou registre um novo prontuário
                      </Text>
                    </Box>
                    {!pacienteEncontrado && (
                      <Button
                        type="button"
                        size="xs"
                        h="34px"
                        px={3}
                        rounded="sm"
                        variant="outline"
                        borderColor={{ base: 'emerald.300', _dark: 'emerald.800' }}
                        bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
                        color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                        _hover={{ bg: { base: 'emerald.100', _dark: 'emerald.900/50' } }}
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
                            <Select.Trigger h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer">
                              <Select.ValueText placeholder="Tipo..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} className="custom-scrollbar">
                                {tipoBuscaCollection.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                          <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1} display="inline-flex">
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
                          disabled={buscandoPaciente || vinculando}
                          h="38px"
                          px={4}
                          rounded="sm"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={{ base: 'brand.600', _dark: 'brand.500' }}
                          _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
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
                      bg={{ base: 'brand.50/70', _dark: 'brand.950/35' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      borderLeftWidth="3px"
                      borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
                      p={4}
                      rounded="sm"
                    >
                      <HStack gap={3}>
                        <Flex
                          w="36px"
                          h="36px"
                          bg={{ base: 'brand.600', _dark: 'brand.500' }}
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
                        <Box>
                          <Text fontWeight="bold" color="fg.primary" fontSize="sm" lineHeight="tight">
                            {pacienteEncontrado.nome}
                          </Text>
                          <Text fontSize="11px" color="fg.muted" mt={0.5} fontFamily="mono" fontVariantNumeric="tabular-nums">
                            CPF: {pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : 'N/A'} • NASC:{' '}
                            {new Date(pacienteEncontrado.data_nascimento).toLocaleDateString('pt-BR')}
                          </Text>
                        </Box>
                      </HStack>
                      {!agendamentoBase && (
                        <Button
                          type="button"
                          size="xs"
                          h="30px"
                          variant="outline"
                          rounded="sm"
                          px={3}
                          fontWeight="semibold"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.secondary"
                          cursor="pointer"
                          _hover={{ color: 'fg.primary', borderColor: 'border.strong' }}
                          onClick={() => setPacienteEncontrado(null)}
                        >
                          Trocar
                        </Button>
                      )}
                    </Flex>
                  )}

                  {resultadosBusca.length > 0 && !pacienteEncontrado && (
                    <Box borderWidth="1px" borderColor="border.subtle" rounded="sm" overflow="hidden" bg="bg.surface" maxH="220px" overflowY="auto" className="custom-scrollbar">
                      {resultadosBusca.map((p, idx) => (
                        <chakra.button
                          type="button"
                          key={p.id}
                          disabled={vinculando}
                          onClick={async () => {
                            if (await selecionarPaciente(p)) setResultadosBusca([]);
                          }}
                          w="full"
                          px={4}
                          py={2.5}
                          textAlign="left"
                          display="flex"
                          justifyContent="space-between"
                          alignItems="center"
                          bg="transparent"
                          borderBottomWidth={idx === resultadosBusca.length - 1 ? '0' : '1px'}
                          borderColor="border.subtle"
                          _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                          transition="background 0.15s"
                          cursor="pointer"
                        >
                          <Box>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {p.nome}
                            </Text>
                            <Text fontSize="11px" color="fg.muted" mt={0.5} fontFamily="mono" fontVariantNumeric="tabular-nums">
                              CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'}
                            </Text>
                          </Box>
                          <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                            <Icon icon="lucide:user-check" width={15} height={15} />
                          </Box>
                        </chakra.button>
                      ))}
                    </Box>
                  )}
                </Stack>
              )}

              {/* ETAPA 2: EXAME & PROFISSIONAL */}
              {abaAtiva === 'exame' && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label htmlFor="fex-tipo-exame" {...labelStyles}>
                      Tipo de Exame <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                    </chakra.label>
                    <Select.Root
                      collection={tiposExameCollection}
                      value={tipoExameId > 0 ? [String(tipoExameId)] : []}
                      onValueChange={(details) => setTipoExameId(Number(details.value[0] ?? 0))}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect id="fex-tipo-exame" />
                      <Select.Control>
                        <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer">
                          <Select.ValueText placeholder="Selecione a categoria..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {tiposExameCollection.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                    <chakra.label htmlFor="fex-exame" {...labelStyles}>
                      Exame <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                    </chakra.label>
                    <Select.Root
                      collection={examesCollection}
                      value={exameId > 0 ? [String(exameId)] : []}
                      onValueChange={(details) => setExameId(Number(details.value[0] ?? 0))}
                      disabled={!tipoExameId}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect id="fex-exame" />
                      <Select.Control>
                        <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer">
                          <Select.ValueText
                            placeholder={tipoExameId ? 'Selecione o exame...' : 'Escolha o tipo antes'}
                            truncate
                          />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {examesCollection.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                    <chakra.label htmlFor="fex-especialidade" {...labelStyles}>
                      Especialidade (filtro opcional)
                    </chakra.label>
                    <Select.Root
                      collection={especialidadesCollection}
                      value={[String(especialidadeId)]}
                      onValueChange={(details) => {
                        setEspecialidadeId(Number(details.value[0] ?? 0));
                        setProfissionalId(0);
                      }}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect id="fex-especialidade" />
                      <Select.Control>
                        <Select.Trigger h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer">
                          <Select.ValueText placeholder="Todas as especialidades" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {especialidadesCollection.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                    <chakra.label htmlFor="fex-profissional" {...labelStyles}>
                      Profissional Responsável <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                    </chakra.label>
                    <Select.Root
                      collection={profissionaisCollection}
                      value={profissionalId > 0 ? [String(profissionalId)] : []}
                      onValueChange={(details) => setProfissionalId(Number(details.value[0] ?? 0))}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect id="fex-profissional" />
                      <Select.Control>
                        <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" rounded="sm" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer">
                          <Select.ValueText placeholder="Selecione o profissional..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} maxH="260px" overflowY="auto" className="custom-scrollbar">
                            {profissionaisCollection.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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

              {/* ETAPA 3: MODALIDADE & INFORMAÇÕES CLÍNICAS */}
              {abaAtiva === 'modalidade' && (
                <Stack gap={4}>
                  <Box>
                    <Text {...labelStyles}>
                      Modalidade de Exame <Text as="span" color={{ base: 'brand.600', _dark: 'brand.400' }}>*</Text>
                    </Text>
                    <SimpleGrid columns={2} gap={2.5}>
                      {Object.values(ModalidadeExame).map((m) => {
                        const selecionado = modalidade === m;
                        return (
                          <chakra.button
                            key={m}
                            type="button"
                            onClick={() => setModalidade(m)}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            gap={2}
                            h="38px"
                            px={3}
                            rounded="sm"
                            borderWidth="1px"
                            borderColor={selecionado ? { base: 'brand.600', _dark: 'brand.400' } : 'border.subtle'}
                            bg={selecionado ? { base: 'brand.50/70', _dark: 'brand.950/40' } : 'bg.surface'}
                            color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                            fontFamily="mono"
                            fontSize="11px"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            cursor="pointer"
                            transition="all 0.15s ease"
                            _hover={{ borderColor: selecionado ? undefined : 'border.strong' }}
                          >
                            {m}
                          </chakra.button>
                        );
                      })}
                    </SimpleGrid>
                  </Box>

                  {modalidade === ModalidadeExame.PARTICULAR && (
                    <Box>
                      <chakra.label htmlFor="fex-valor" {...labelStyles}>
                        Valor do Exame (R$)
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1} display="inline-flex">
                          <Icon icon="lucide:dollar-sign" width={14} height={14} />
                        </Box>
                        <Input
                          id="fex-valor"
                          type="number"
                          step="0.01"
                          value={valor}
                          onChange={(e) => setValor(Number(e.target.value))}
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontWeight="600"
                          {...inputStyles}
                        />
                      </Box>
                    </Box>
                  )}

                  {modalidade === ModalidadeExame.SUS && (
                    <HStack
                      p={3.5}
                      bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                      borderWidth="1px"
                      borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                      borderLeftWidth="3px"
                      borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                      rounded="sm"
                      gap={2.5}
                    >
                      <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} flexShrink={0} display="inline-flex">
                        <Icon icon="lucide:check-circle-2" width={16} height={16} />
                      </Box>
                      <Text fontSize="xs" fontWeight="semibold" color={{ base: 'emerald.800', _dark: 'emerald.200' }}>
                        Exame realizado via Sistema Único de Saúde (SUS)
                      </Text>
                    </HStack>
                  )}

                  <Box>
                    <chakra.label htmlFor="fex-indicacao" {...labelStyles}>
                      Indicação Clínica
                    </chakra.label>
                    <Textarea
                      id="fex-indicacao"
                      value={indicacaoClinica}
                      onChange={(e) => setIndicacaoClinica(e.target.value)}
                      rows={2}
                      placeholder="Motivo / indicação para o exame..."
                      p={3}
                      fontSize="sm"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                      resize="vertical"
                    />
                  </Box>

                  <Box>
                    <chakra.label htmlFor="fex-obs" {...labelStyles}>
                      Observações
                    </chakra.label>
                    <Textarea
                      id="fex-obs"
                      value={observacoes}
                      onChange={(e) => setObservacoes(e.target.value)}
                      rows={2}
                      placeholder="Observações adicionais..."
                      p={3}
                      fontSize="sm"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                      resize="vertical"
                    />
                  </Box>
                </Stack>
              )}
            </chakra.form>
          </Stack>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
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
                h="36px"
                px={3.5}
                rounded="sm"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                _hover={{ color: 'fg.primary', borderColor: 'border.strong' }}
                onClick={voltarAba}
              >
                <Icon icon="lucide:arrow-left" width={14} height={14} />
                Anterior
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                _hover={{ color: 'fg.primary', borderColor: 'border.strong' }}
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
                variant="outline"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                borderColor={{ base: 'brand.300', _dark: 'brand.700' }}
                bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                _hover={{ bg: { base: 'brand.100', _dark: 'brand.900/60' } }}
                onClick={avancarAba}
              >
                Próximo
                <Icon icon="lucide:arrow-right" width={14} height={14} />
              </Button>
            )}

            <Button
              type="submit"
              form="ficha-exame-form"
              disabled={loading || vinculando || !pacienteEncontrado || !profissionalId || !tipoExameId || !exameId}
              size="sm"
              h="36px"
              px={4}
              rounded="sm"
              bg={{ base: 'brand.600', _dark: 'brand.500' }}
              color="white"
              fontSize="xs"
              fontWeight="semibold"
              cursor="pointer"
              _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              Abrir Ficha de Exame
            </Button>
          </HStack>
        </Flex>
      </Flex>

      {/* Modal de Cadastro de Paciente */}
      <PacienteFormModal
        isOpen={isNovoPacienteOpen}
        dadosIniciais={dadosIniciais}
        criarPaciente={criarPaciente}
        onClose={() => setIsNovoPacienteOpen(false)}
        onSuccess={() => setIsNovoPacienteOpen(false)}
        onPacienteCreated={(novoPaciente) => {
          setPacienteEncontrado(novoPaciente);
          setAbaAtiva('paciente');
          setResultadosBusca([]);
          setTermoBusca('');
        }}
      />
    </Flex>
  );
}
