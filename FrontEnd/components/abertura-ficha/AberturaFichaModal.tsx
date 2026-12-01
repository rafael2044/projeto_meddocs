'use client';

import { useState, useEffect, FormEvent } from 'react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Box,
  Flex,
  Heading,
  Text,
  Button,
  IconButton,
  Input,
  VStack,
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

export function AberturaFichaModal({
  isOpen,
  onClose,
  onSuccess,
  agendamentoBase,
  senhaId,
}: AberturaFichaModalProps) {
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
        params.data_nascimento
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
    if (!pacienteEncontrado || !profissionalId || !especialidadeId) {
      return setErro('Preencha todos os campos obrigatórios.');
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

  const profissionaisFiltrados =
    especialidadeId === 0
      ? []
      : profissionais.filter((p) => p.especialidades.some((e) => e.id === especialidadeId));

  if (!isOpen) return null;

  const inputBaseProps = {
    w: 'full',
    pl: 10,
    pr: 3.5,
    py: 2.5,
    h: 'auto',
    fontSize: 'sm',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.surface',
    color: 'fg.primary',
    _placeholder: { color: 'fg.muted' },
    _focus: {
      borderColor: 'brand.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
      outline: 'none',
    },
    _disabled: { opacity: 0.6 },
    transition: 'all 0.2s',
  };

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
        boxShadow="2xl"
        w="full"
        maxW="2xl"
        overflow="hidden"
        direction="column"
        maxH="92vh"
      >
        {/* CABEÇALHO DO MODAL */}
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
          <Flex align="center" gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.950' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:clipboard-plus" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2}>
                <Heading size="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Nova Ficha de Atendimento
                </Heading>
                <Box
                  as="span"
                  display={{ base: 'none', sm: 'inline-flex' }}
                  alignItems="center"
                  px={2}
                  py={0.5}
                  rounded="md"
                  fontSize="11px"
                  fontWeight="semibold"
                  bg={{ base: 'brand.100', _dark: 'brand.950' }}
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                >
                  {agendamentoBase ? 'Vínculo com Agendamento' : 'Atendimento Avulso'}
                </Box>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Preencha os campos obrigatórios (
                <Text as="span" color="rose.500" fontWeight="bold">
                  *
                </Text>
                ) para iniciar o atendimento
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO DO FORMULÁRIO */}
        <Box p={6} overflowY="auto" flex="1">
          <VStack gap={6} align="stretch">
            {erro && (
              <Flex
                p={3.5}
                bg={{ base: 'rose.50', _dark: 'rose.950' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                align="center"
                gap={2.5}
              >
                <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text>{erro}</Text>
              </Flex>
            )}

            {!triagemObrigatoria && (
              <Flex
                p={3.5}
                bg={{ base: 'amber.50', _dark: 'amber.950' }}
                color={{ base: 'amber.700', _dark: 'amber.300' }}
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                align="center"
                gap={2.5}
              >
                <Box color={{ base: 'amber.600', _dark: 'amber.400' }} flexShrink={0} display="flex">
                  <Icon icon="lucide:info" width={16} height={16} />
                </Box>
                <Text>Triagem opcional — O atendimento seguirá direto para a fila médica</Text>
              </Flex>
            )}

            <chakra.form id="ficha-form" onSubmit={handleSubmit}>
              <VStack gap={6} align="stretch">
                {/* SEÇÃO 1: IDENTIFICAÇÃO DO PACIENTE */}
                <VStack
                  p={5}
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={4}
                  align="stretch"
                >
                  <Flex align="center" justify="space-between" pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex align="center" gap={2.5}>
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'brand.100', _dark: 'brand.950' }}
                        color={{ base: 'brand.600', _dark: 'brand.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:user" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                          1. Identificação do Paciente
                        </Text>
                        <Text fontSize="11px" color="fg.muted">
                          Pesquise um paciente cadastrado ou registre um novo prontuário
                        </Text>
                      </Box>
                    </Flex>
                    {!pacienteEncontrado && (
                      <Button
                        type="button"
                        onClick={() => setIsNovoPacienteOpen(true)}
                        px={3}
                        py={1.5}
                        h="auto"
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        bg={{ base: 'emerald.50', _dark: 'emerald.950' }}
                        color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                        borderWidth="1px"
                        borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                        _hover={{ bg: { base: 'emerald.100', _dark: 'emerald.900' } }}
                        gap={1.5}
                      >
                        <Icon icon="lucide:user-plus" width={14} height={14} />
                        Novo Paciente
                      </Button>
                    )}
                  </Flex>

                  {!pacienteEncontrado ? (
                    <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5}>
                      <Box position="relative" w={{ sm: 44 }}>
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex={1}
                          display="flex"
                        >
                          <Icon icon="lucide:filter" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: "cpf", label: "CPF" }, { value: "nome", label: "Nome" }, { value: "cartao_sus", label: "Cartão SUS" }, { value: "data_nascimento", label: "Nascimento" }] });
                          return (
                            <Select.Root collection={_col1} value={String((tipoBusca) ?? '') !== '' ? [String(tipoBusca)] : []} onValueChange={(details) => {
                              setTipoBusca(
                                (details.value[0] ?? '') as 'cpf' | 'nome' | 'cartao_sus' | 'data_nascimento'
                              );
                              setTermoBusca('');
                            }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger {...inputBaseProps}>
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

                      <Flex flex="1" gap={2}>
                        <Box position="relative" flex="1">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            color="fg.muted"
                            pointerEvents="none"
                            zIndex={1}
                            display="flex"
                          >
                            <Icon icon="lucide:search" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={termoBusca}
                            onChange={(e) => handleTermoBuscaChange(e.target.value)}
                            onKeyDown={(e) =>
                              e.key === 'Enter' && (e.preventDefault(), buscarPaciente())
                            }
                            placeholder="Pesquisar paciente..."
                            {...inputBaseProps}
                          />
                        </Box>
                        <Button
                          type="button"
                          onClick={buscarPaciente}
                          disabled={buscandoPaciente}
                          px={4}
                          py={2.5}
                          h="auto"
                          rounded="xl"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={{ base: 'slate.900', _dark: 'slate.800' }}
                          color="white"
                          _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                          flexShrink={0}
                          gap={1.5}
                        >
                          {buscandoPaciente ? (
                            <Spinner size="xs" />
                          ) : (
                            <Icon icon="lucide:search" width={16} height={16} />
                          )}
                          <Text as="span">Buscar</Text>
                        </Button>
                      </Flex>
                    </Flex>
                  ) : (
                    <Flex
                      align="center"
                      justify="space-between"
                      bg={{ base: 'brand.50', _dark: 'brand.950' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      p={4}
                      rounded="2xl"
                    >
                      <Flex align="center" gap={3.5}>
                        <Flex
                          w={11}
                          h={11}
                          bg="brand.600"
                          rounded="xl"
                          align="center"
                          justify="center"
                          color="white"
                          fontWeight="bold"
                          fontSize="md"
                          boxShadow="sm"
                          flexShrink={0}
                        >
                          {pacienteEncontrado.nome.charAt(0)}
                        </Flex>
                        <Box>
                          <Text fontWeight="bold" fontSize="sm" color="fg.primary" lineHeight="tight">
                            {pacienteEncontrado.nome}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" mt={0.5}>
                            CPF: {pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : 'N/A'} • Nasc:{' '}
                            {new Date(pacienteEncontrado.data_nascimento).toLocaleDateString('pt-BR')}
                          </Text>
                        </Box>
                      </Flex>
                      {!agendamentoBase && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => setPacienteEncontrado(null)}
                          px={3}
                          py={1.5}
                          rounded="xl"
                          fontWeight="semibold"
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          _hover={{ bg: { base: 'brand.100', _dark: 'brand.900' } }}
                        >
                          Trocar
                        </Button>
                      )}
                    </Flex>
                  )}

                  {resultadosBusca.length > 0 && !pacienteEncontrado && (
                    <Box
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="xl"
                      overflow="hidden"
                      bg="bg.surface"
                    >
                      {resultadosBusca.map((p, idx) => (
                        <chakra.button
                          key={p.id}
                          type="button"
                          role="group"
                          onClick={() => {
                            setPacienteEncontrado(p);
                            setResultadosBusca([]);
                          }}
                          w="full"
                          px={4}
                          py={3}
                          textAlign="left"
                          bg="transparent"
                          _hover={{ bg: { base: 'brand.50', _dark: 'slate.800' } }}
                          borderBottomWidth={idx === resultadosBusca.length - 1 ? '0px' : '1px'}
                          borderColor="border.subtle"
                          display="flex"
                          justifyContent="space-between"
                          alignItems="center"
                          cursor="pointer"
                        >
                          <Box>
                            <Text
                              fontWeight="semibold"
                              fontSize="sm"
                              color="fg.primary"
                              _groupHover={{ color: { base: 'brand.600', _dark: 'brand.400' } }}
                            >
                              {p.nome}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt={0.5} fontFamily="mono">
                              CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'}
                            </Text>
                          </Box>
                          <Box
                            color="fg.muted"
                            _groupHover={{ color: { base: 'brand.600', _dark: 'brand.400' } }}
                            display="flex"
                          >
                            <Icon icon="lucide:user-check" width={16} height={16} />
                          </Box>
                        </chakra.button>
                      ))}
                    </Box>
                  )}
                </VStack>

                {/* SEÇÃO 2: PROFISSIONAL DE DESTINO */}
                <VStack
                  p={5}
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={4}
                  align="stretch"
                >
                  <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w={7}
                      h={7}
                      rounded="lg"
                      bg={{ base: 'brand.100', _dark: 'brand.950' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:briefcase-medical" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                        2. Profissional de Destino
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Especialidade e médico responsável pelo atendimento
                      </Text>
                    </Box>
                  </Flex>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Especialidade{' '}
                        <Text as="span" color="rose.500">
                          *
                        </Text>
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex={1}
                          display="flex"
                        >
                          <Icon icon="lucide:stethoscope" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...especialidades.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                          return (
                            <Select.Root collection={_col2} value={String((especialidadeId) ?? '') !== '' ? [String(especialidadeId)] : []} onValueChange={(details) => {
                              setEspecialidadeId(Number((details.value[0] ?? '')));
                              setProfissionalId(0);
                            }} disabled={!!agendamentoBase} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger {...inputBaseProps}>
                                  <Select.ValueText placeholder='Selecione...' truncate />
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
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Profissional{' '}
                        <Text as="span" color="rose.500">
                          *
                        </Text>
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex={1}
                          display="flex"
                        >
                          <Icon icon="lucide:user-round" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col3 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...profissionaisFiltrados.map((p) => ({ value: String(p.id), label: String(p.nome) }))] });
                          return (
                            <Select.Root collection={_col3} value={String((profissionalId) ?? '') !== '' ? [String(profissionalId)] : []} onValueChange={(details) => setProfissionalId(Number((details.value[0] ?? '')))} disabled={!!agendamentoBase || !especialidadeId} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger {...inputBaseProps}>
                                  <Select.ValueText placeholder='Selecione...' truncate />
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
                  </SimpleGrid>
                </VStack>

                {/* SEÇÃO 3: MODALIDADE DE ATENDIMENTO */}
                <VStack
                  p={5}
                  rounded="2xl"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  gap={4}
                  align="stretch"
                >
                  <Flex align="center" gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                    <Flex
                      w={7}
                      h={7}
                      rounded="lg"
                      bg={{ base: 'emerald.100', _dark: 'emerald.950' }}
                      color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:award" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                        3. Modalidade de Atendimento
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Selecione o convênio/modalidade financeira da ficha
                      </Text>
                    </Box>
                  </Flex>

                  <SimpleGrid
                    columns={3}
                    gap={2}
                    p={1}
                    bg="bg.surface"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    {Object.values(ModalidadeAtendimento).map((m) => (
                      <Button
                        key={m}
                        type="button"
                        onClick={() => setModalidade(m)}
                        py={2}
                        h="auto"
                        rounded="lg"
                        fontSize="xs"
                        fontWeight="semibold"
                        bg={modalidade === m ? 'brand.600' : 'transparent'}
                        color={modalidade === m ? 'white' : 'fg.secondary'}
                        _hover={{
                          bg: modalidade === m ? 'brand.600' : 'bg.subtle',
                          color: modalidade === m ? 'white' : 'fg.primary',
                        }}
                        boxShadow={modalidade === m ? 'sm' : undefined}
                      >
                        {m === ModalidadeAtendimento.PACOTE && pacotesAtivos.length === 0 ? (
                          <Text as="span" opacity={0.5} title="Sem pacotes ativos">
                            {m}
                          </Text>
                        ) : (
                          m
                        )}
                      </Button>
                    ))}
                  </SimpleGrid>

                  {modalidade === ModalidadeAtendimento.PARTICULAR && (
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Valor do Atendimento (R$)
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex={1}
                          display="flex"
                        >
                          <Icon icon="lucide:dollar-sign" width={16} height={16} />
                        </Box>
                        <Input
                          type="number"
                          step="0.01"
                          value={valor}
                          onChange={(e) => setValor(Number(e.target.value))}
                          fontWeight="semibold"
                          {...inputBaseProps}
                        />
                      </Box>
                    </Box>
                  )}

                  {modalidade === ModalidadeAtendimento.PACOTE && (
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Selecionar Pacote Ativo
                      </Text>
                      <Box position="relative">
                        <Box
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex={1}
                          display="flex"
                        >
                          <Icon icon="lucide:layers" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col4 = createListCollection({ items: [{ value: '', label: "Escolha o pacote para baixar sessão..." }, ...pacotesAtivos.map((p) => ({ value: String(p.id), label: `${p.pacote?.nome}(${p.sessoes_restantes}rest.)` }))] });
                          return (
                            <Select.Root collection={_col4} value={[String((pacotePacienteId) ?? '')]} onValueChange={(details) => setPacotePacienteId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" {...inputBaseProps}>
                                  <Select.ValueText placeholder="Escolha o pacote para baixar sessão..." truncate />
                                </Select.Trigger>
                                <Select.IndicatorGroup>
                                  <Select.Indicator />
                                </Select.IndicatorGroup>
                              </Select.Control>
                              <Portal>
                                <Select.Positioner zIndex={2000}>
                                  <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                    {_col4.items.map((item) => (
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
                  )}

                  {modalidade === ModalidadeAtendimento.SUS && (
                    <Flex
                      p={3.5}
                      bg={{ base: 'emerald.50', _dark: 'emerald.950' }}
                      borderWidth="1px"
                      borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                      rounded="xl"
                      align="center"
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
                    </Flex>
                  )}
                </VStack>
              </VStack>
            </chakra.form>
          </VStack>
        </Box>

        {/* RODAPÉ DO MODAL */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px={4}
            py={2.5}
            h="auto"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="ficha-form"
            disabled={loading || !pacienteEncontrado || !profissionalId}
            px={6}
            py={2.5}
            h="auto"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            boxShadow="md"
            gap={2}
          >
            {loading ? <Spinner size="xs" /> : <Icon icon="lucide:check" width={16} height={16} />}
            {triagemObrigatoria ? 'Finalizar e Abrir Ficha' : 'Abrir Ficha e Enviar para Fila'}
          </Button>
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
