'use client';

import { useState, FormEvent, useEffect } from 'react';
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
  Textarea,
  VStack,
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

export function AgendamentoFormModal({
  isOpen,
  onClose,
  onSuccess,
  agendamentoParaEditar,
}: AgendamentoFormModalProps) {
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
      setExameId(0);
    } else {
      setExames([]);
      setExameId(0);
    }
  }, [tipoExameId]);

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
    if (!pacienteEncontrado || profissionalSelecionado === 0) {
      return setErro('Preencha todos os campos obrigatórios.');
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

  const profissionaisFiltrados =
    especialidadeSelecionada === 0
      ? []
      : profissionais.filter((m) =>
          m.especialidades.some((esp) => esp.id === especialidadeSelecionada)
        );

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
                <Icon
                  icon={agendamentoParaEditar ? 'lucide:calendar-cog' : 'lucide:calendar-plus'}
                  width={20}
                  height={20}
                />
              </Flex>
              <Box>
                <Flex align="center" gap={2}>
                  <Heading size="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    {agendamentoParaEditar ? 'Editar Agendamento' : 'Novo Agendamento'}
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
                    {agendamentoParaEditar ? `ID #${agendamentoParaEditar.id}` : 'Agenda Clínica'}
                  </Box>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Preencha os campos obrigatórios (
                  <Text as="span" color="rose.500" fontWeight="bold">
                    *
                  </Text>
                  ) para agendar consulta ou exame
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

              <chakra.form id="agendamento-form" onSubmit={handleSubmit}>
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
                        <Icon icon="lucide:user" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                          1. Identificação do Paciente
                        </Text>
                        <Text fontSize="11px" color="fg.muted">
                          Localize o paciente por CPF, nome, Cartão SUS ou data de nascimento
                        </Text>
                      </Box>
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
                                setResultadosBusca([]);
                              }} disabled={agendamentoParaEditar !== null || buscandoPaciente} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                              placeholder="Digite para pesquisar o paciente..."
                              disabled={agendamentoParaEditar !== null || buscandoPaciente}
                              {...inputBaseProps}
                            />
                          </Box>
                          <Button
                            type="button"
                            onClick={buscarPaciente}
                            disabled={
                              buscandoPaciente || !termoBusca || agendamentoParaEditar !== null
                            }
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
                        <Box
                          px={3.5}
                          py={2}
                          bg="bg.subtle"
                          fontSize="11px"
                          fontWeight="semibold"
                          color="fg.muted"
                          borderBottomWidth="1px"
                          borderColor="border.subtle"
                        >
                          Selecione o paciente:
                        </Box>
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

                  {/* SEÇÃO 2: TIPO DE AGENDAMENTO */}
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
                        <Icon icon="lucide:tag" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                          2. Tipo de Agendamento
                        </Text>
                        <Text fontSize="11px" color="fg.muted">
                          Defina se a marcação refere-se a consulta médica ou exame
                        </Text>
                      </Box>
                    </Flex>

                    <SimpleGrid columns={2} gap={2.5}>
                      <Button
                        type="button"
                        onClick={() => {
                          if (!agendamentoParaEditar) {
                            setTipoAgendamento(TipoAgendamento.CONSULTA);
                            setTipoExameId(0);
                            setExameId(0);
                          }
                        }}
                        disabled={!!agendamentoParaEditar}
                        py={2.5}
                        px={4}
                        h="auto"
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        borderWidth="1px"
                        bg={tipoAgendamento === TipoAgendamento.CONSULTA ? 'brand.600' : 'bg.surface'}
                        color={tipoAgendamento === TipoAgendamento.CONSULTA ? 'white' : 'fg.secondary'}
                        borderColor={
                          tipoAgendamento === TipoAgendamento.CONSULTA ? 'brand.600' : 'border.subtle'
                        }
                        _hover={{
                          borderColor:
                            tipoAgendamento === TipoAgendamento.CONSULTA ? 'brand.600' : 'brand.300',
                        }}
                        boxShadow={tipoAgendamento === TipoAgendamento.CONSULTA ? 'md' : undefined}
                        gap={2}
                      >
                        <Icon icon="lucide:stethoscope" width={16} height={16} />
                        Atendimento
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          if (!agendamentoParaEditar) setTipoAgendamento(TipoAgendamento.EXAME);
                        }}
                        disabled={!!agendamentoParaEditar}
                        py={2.5}
                        px={4}
                        h="auto"
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        borderWidth="1px"
                        bg={tipoAgendamento === TipoAgendamento.EXAME ? 'brand.600' : 'bg.surface'}
                        color={tipoAgendamento === TipoAgendamento.EXAME ? 'white' : 'fg.secondary'}
                        borderColor={
                          tipoAgendamento === TipoAgendamento.EXAME ? 'brand.600' : 'border.subtle'
                        }
                        _hover={{
                          borderColor:
                            tipoAgendamento === TipoAgendamento.EXAME ? 'brand.600' : 'brand.300',
                        }}
                        boxShadow={tipoAgendamento === TipoAgendamento.EXAME ? 'md' : undefined}
                        gap={2}
                      >
                        <Icon icon="lucide:test-tubes" width={16} height={16} />
                        Exame
                      </Button>
                    </SimpleGrid>

                    {tipoAgendamento === TipoAgendamento.EXAME && (
                      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                        <Box>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Tipo de Exame{' '}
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
                              <Icon icon="lucide:layers" width={16} height={16} />
                            </Box>
                            {(() => {
                              const _col2 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...tiposExame.map((te) => ({ value: String(te.id), label: String(te.nome) }))] });
                              return (
                                <Select.Root collection={_col2} value={String((tipoExameId) ?? '') !== '' ? [String(tipoExameId)] : []} onValueChange={(details) => setTipoExameId(Number((details.value[0] ?? '')))} disabled={!!agendamentoParaEditar} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                            Exame{' '}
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
                              <Icon icon="lucide:microscope" width={16} height={16} />
                            </Box>
                            {(() => {
                              const _col3 = createListCollection({ items: [{ value: String(0), label: String(tipoExameId === 0 ? 'Escolha o Tipo de Exame' : 'Selecione...') }, ...exames.map((ex) => ({ value: String(ex.id), label: String(ex.nome) }))] });
                              return (
                                <Select.Root collection={_col3} value={String((exameId) ?? '') !== '' ? [String(exameId)] : []} onValueChange={(details) => setExameId(Number((details.value[0] ?? '')))} disabled={tipoExameId === 0 || !!agendamentoParaEditar} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                    )}
                  </VStack>

                  {/* SEÇÃO 3: PROFISSIONAL E ESPECIALIDADE */}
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
                          3. Profissional e Especialidade
                        </Text>
                        <Text fontSize="11px" color="fg.muted">
                          Selecione a especialidade clínica e o profissional responsável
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
                            const _col4 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) }))] });
                            return (
                              <Select.Root collection={_col4} value={String((especialidadeSelecionada) ?? '') !== '' ? [String(especialidadeSelecionada)] : []} onValueChange={(details) => {
                                setEspecialidadeSelecionada(Number((details.value[0] ?? '')));
                                setProfissionalSelecionado(0);
                              }} disabled={agendamentoParaEditar !== null} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                            const _col5 = createListCollection({ items: [{ value: String(0), label: String(especialidadeSelecionada === 0
                                  ? 'Escolha a Especialidade'
                                  : 'Selecione...') }, ...profissionaisFiltrados.map((m) => ({ value: String(m.id), label: `Dr(a). ${m.nome}` }))] });
                            return (
                              <Select.Root collection={_col5} value={String((profissionalSelecionado) ?? '') !== '' ? [String(profissionalSelecionado)] : []} onValueChange={(details) => setProfissionalSelecionado(Number((details.value[0] ?? '')))} disabled={especialidadeSelecionada === 0 || agendamentoParaEditar !== null} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                                      {_col5.items.map((item) => (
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

                  {/* SEÇÃO 4: HORÁRIO E DETALHES */}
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
                        <Icon icon="lucide:clock" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                          4. Horário e Detalhes
                        </Text>
                        <Text fontSize="11px" color="fg.muted">
                          Defina a data, horário e observações do atendimento
                        </Text>
                      </Box>
                    </Flex>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box gridColumn={agendamentoParaEditar ? undefined : { base: 'span 1', sm: 'span 2' }}>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Data e Hora{' '}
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
                            <Icon icon="lucide:calendar-clock" width={16} height={16} />
                          </Box>
                          <Input
                            type="datetime-local"
                            value={dataHora}
                            onChange={(e) => setDataHora(e.target.value)}
                            disabled={agendamentoParaEditar !== null}
                            required
                            {...inputBaseProps}
                          />
                        </Box>
                      </Box>

                      {agendamentoParaEditar && (
                        <>
                          <Box>
                            <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                              Status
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
                                <Icon icon="lucide:activity" width={16} height={16} />
                              </Box>
                              {(() => {
                                const _col6 = createListCollection({ items: [{ value: String(StatusAgendamento.AGENDADO), label: "Agendado" }, { value: String(StatusAgendamento.EM_ANDAMENTO), label: "Em Andamento" }, { value: String(StatusAgendamento.REALIZADO), label: "Realizado" }, { value: String(StatusAgendamento.CANCELADO), label: "Cancelado" }, { value: String(StatusAgendamento.FALTOU), label: "Faltou" }] });
                                return (
                                  <Select.Root collection={_col6} value={String((status) ?? '') !== '' ? [String(status)] : []} onValueChange={(details) => setStatus((details.value[0] ?? '') as StatusAgendamento)} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                                          {_col6.items.map((item) => (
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

                          <Box gridColumn={{ base: 'span 1', sm: 'span 2' }}>
                            <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                              Observações
                            </Text>
                            <Textarea
                              value={observacoes}
                              onChange={(e) => setObservacoes(e.target.value)}
                              placeholder="Alguma observação importante para este atendimento?"
                              rows={3}
                              w="full"
                              px={3.5}
                              py={2.5}
                              fontSize="sm"
                              rounded="xl"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              color="fg.primary"
                              _placeholder={{ color: 'fg.muted' }}
                              _focus={{
                                borderColor: 'brand.500',
                                boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                                outline: 'none',
                              }}
                              resize="none"
                            />
                          </Box>
                        </>
                      )}
                    </SimpleGrid>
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
              disabled={loading}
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
              form="agendamento-form"
              disabled={loading || !pacienteEncontrado}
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
              {agendamentoParaEditar ? 'Salvar Alterações' : 'Confirmar Agendamento'}
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </ProtectedModal>
  );
}
