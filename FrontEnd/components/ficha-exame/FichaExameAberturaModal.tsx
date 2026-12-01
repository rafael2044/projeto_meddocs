'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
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
import { TipoExame, FichaExameFormData, ModalidadeExame } from '@/types/assistencial/fichaExame';
import { Exame } from '@/types/assistencial/clinico';
import { Agendamento } from '@/types/assistencial/agendamento';
import { maskCPF, removerMascara } from '@/utils/masks';
import { FichaExameViewModal } from './FichaExameViewModal';
import { PacienteFormModal } from '@/components/paciente/PacienteFormModal';

interface FichaExameAberturaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  agendamentoBase?: Agendamento | null;
  senhaId?: number;
}

export function FichaExameAberturaModal({ isOpen, onClose, onSuccess, agendamentoBase, senhaId }: FichaExameAberturaModalProps) {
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

  const [fichaCriadaId, setFichaCriadaId] = useState<number | null>(null);

  const [modalidade, setModalidade] = useState<ModalidadeExame>(ModalidadeExame.PARTICULAR);
  const [valor, setValor] = useState<number>(0);
  const [isNovoPacienteOpen, setIsNovoPacienteOpen] = useState(false);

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
    setFichaCriadaId(null);
    setModalidade(ModalidadeExame.PARTICULAR);
    setValor(0);
  };

  async function carregarDadosIniciais() {
    try {
      const [resEsp, resProf, resTipos] = await Promise.all([
        especialidadeService.listar(0, 100),
        profissionalService.listar(0, 100),
        tipoExameService.listar(0, 100, true)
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
      } else {
        resetForm();
      }
    }
  }, [isOpen, agendamentoBase]);

  useEffect(() => {
    if (tipoExameId > 0) {
      exameService.listar(0, 100, undefined, true, tipoExameId).then(res => {
        setExames(res.dados);
      }).catch(console.error);
      setExameId(0);
    } else {
      setExames([]);
      setExameId(0);
    }
  }, [tipoExameId]);

  useEffect(() => {
    if (exames.length > 0 && agendamentoBase?.exame_id && exames.some(e => e.id === agendamentoBase.exame_id)) {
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
    }
    else if (tipoBusca === 'cartao_sus') setTermoBusca(val.replace(/\D/g, '').substring(0, 15));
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

      const res = await pacienteService.listar(0, 50, params.nome, params.cpf, params.cartao_sus, params.data_nascimento);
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
    if (!pacienteEncontrado || !profissionalId || !tipoExameId || !exameId) {
      return setErro('Preencha todos os campos obrigatórios.');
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
        senha_id: senhaId
      };

      const fichaCriada = await fichaExameService.criar(payload);
      toast.success('Ficha de exame aberta com sucesso!');
      setFichaCriadaId(fichaCriada.id);
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail || 'Erro ao abrir ficha de exame.';
      setErro(message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewModalClose = () => {
    setFichaCriadaId(null);
    onSuccess();
    onClose();
  };

  const profissionaisFiltrados = especialidadeId === 0
    ? profissionais
    : profissionais.filter(p => p.especialidades.some(e => e.id === especialidadeId));

  if (!isOpen) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p="4"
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
        maxH="92vh"
      >
        {/* Header */}
        <Flex
          px="6"
          py="4"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Flex align="center" gap="3.5">
            <Flex
              w="11"
              h="11"
              rounded="xl"
              bg="brand.100"
              _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
              align="center"
              justify="center"
              color="brand.600"
              flexShrink={0}
            >
              <Icon icon="lucide:file-pen-line" width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Nova Ficha de Exame
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                {agendamentoBase ? 'Vínculo com Agendamento' : 'Abertura de Exame Avulso'}
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
            size="sm"
            variant="ghost"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            rounded="lg"
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box p="6" overflowY="auto" flex="1">
          {erro && (
            <Flex
              mb="5"
              p="3.5"
              bg="rose.50"
              _dark={{ bg: 'rose.950/30', color: 'rose.400', borderColor: 'rose.900/50' }}
              color="rose.600"
              borderWidth="1px"
              borderColor="rose.200"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              align="center"
              gap="2.5"
            >
              <Box flexShrink={0} display="inline-flex">
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text>{erro}</Text>
            </Flex>
          )}

          <chakra.form id="ficha-exame-form" onSubmit={handleSubmit}>
            <Stack gap="5">
              {/* 1. Paciente */}
              <Stack
                p="5"
                rounded="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex
                  align="center"
                  justify="space-between"
                  gap="2"
                  pb="2"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Flex align="center" gap="2.5">
                    <Flex
                      w="7"
                      h="7"
                      rounded="lg"
                      bg="brand.100"
                      _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
                      color="brand.600"
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:user" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        1. Identificação do Paciente
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        Busque e selecione o paciente para abertura da ficha de exame
                      </Text>
                    </Box>
                  </Flex>
                  {!pacienteEncontrado && (
                    <Button
                      type="button"
                      size="xs"
                      variant="subtle"
                      colorPalette="emerald"
                      rounded="lg"
                      px="3"
                      py="1.5"
                      h="auto"
                      fontSize="xs"
                      fontWeight="semibold"
                      borderWidth="1px"
                      borderColor="emerald.200"
                      _dark={{ borderColor: 'emerald.800/50' }}
                      onClick={() => setIsNovoPacienteOpen(true)}
                    >
                      <Icon icon="lucide:user-plus" width={14} height={14} />
                      Novo Paciente
                    </Button>
                  )}
                </Flex>

                {!pacienteEncontrado ? (
                  <Stack gap="3">
                    <Flex direction={{ base: 'column', sm: 'row' }} gap="2.5">
                      <Box position="relative" w={{ sm: '44' }}>
                        <Box
                          position="absolute"
                          left="3.5"
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
                          zIndex="1"
                          display="flex"
                          alignItems="center"
                        >
                          <Icon icon="lucide:filter" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: "cpf", label: "CPF" }, { value: "nome", label: "Nome" }, { value: "cartao_sus", label: "Cartão SUS" }, { value: "data_nascimento", label: "Nascimento" }] });
                          return (
                            <Select.Root collection={_col1} value={String((tipoBusca) ?? '') !== '' ? [String(tipoBusca)] : []} onValueChange={(details) => {
                              setTipoBusca((details.value[0] ?? '') as 'cpf' | 'nome' | 'cartao_sus' | 'data_nascimento');
                              setTermoBusca('');
                            }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl="10" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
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
                      <Flex flex="1" gap="2">
                        <Box position="relative" flex="1">
                          <Box
                            position="absolute"
                            left="3.5"
                            top="50%"
                            transform="translateY(-50%)"
                            color="fg.muted"
                            pointerEvents="none"
                            zIndex="1"
                            display="flex"
                            alignItems="center"
                          >
                            <Icon icon="lucide:search" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={termoBusca}
                            onChange={e => handleTermoBuscaChange(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                            placeholder="Digite para pesquisar..."
                            pl="10"
                            pr="3.5"
                            py="2.5"
                            h="auto"
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                          />
                        </Box>
                        <Button
                          type="button"
                          onClick={buscarPaciente}
                          disabled={buscandoPaciente}
                          colorPalette="brand"
                          rounded="xl"
                          px="4"
                          py="2.5"
                          h="auto"
                          fontSize="xs"
                          fontWeight="semibold"
                          shadow="xs"
                          flexShrink={0}
                        >
                          {buscandoPaciente ? (
                            <Spinner size="xs" />
                          ) : (
                            <>
                              <Icon icon="lucide:search" width={16} height={16} />
                              Buscar
                            </>
                          )}
                        </Button>
                      </Flex>
                    </Flex>
                  </Stack>
                ) : (
                  <Flex
                    align="center"
                    justify="space-between"
                    bg="brand.50"
                    _dark={{ bg: 'brand.900/20', borderColor: 'brand.800/50' }}
                    borderWidth="1px"
                    borderColor="brand.200"
                    p="4"
                    rounded="2xl"
                  >
                    <Flex align="center" gap="3.5">
                      <Flex
                        w="11"
                        h="11"
                        bg="brand.100"
                        _dark={{ bg: 'brand.900/50', color: 'brand.400' }}
                        rounded="xl"
                        align="center"
                        justify="center"
                        color="brand.600"
                        fontWeight="bold"
                        fontSize="md"
                        flexShrink={0}
                      >
                        {pacienteEncontrado.nome.charAt(0)}
                      </Flex>
                      <Box>
                        <Text fontWeight="semibold" color="fg.primary" fontSize="sm" lineHeight="tight">
                          {pacienteEncontrado.nome}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" mt="1">
                          CPF: <Box as="span" fontFamily="mono">{pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : 'N/A'}</Box> &bull; Nasc.: {new Date(pacienteEncontrado.data_nascimento).toLocaleDateString('pt-BR')}
                        </Text>
                      </Box>
                    </Flex>
                    {!agendamentoBase && (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        colorPalette="brand"
                        rounded="lg"
                        px="3"
                        py="1.5"
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        onClick={() => setPacienteEncontrado(null)}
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
                    maxH="48"
                    overflowY="auto"
                  >
                    {resultadosBusca.map((p, idx) => (
                      <chakra.button
                        type="button"
                        key={p.id}
                        onClick={() => { setPacienteEncontrado(p); setResultadosBusca([]); }}
                        w="full"
                        p="3"
                        textAlign="left"
                        display="flex"
                        justifyContent="space-between"
                        alignItems="center"
                        bg="transparent"
                        borderBottomWidth={idx === resultadosBusca.length - 1 ? '0' : '1px'}
                        borderColor="border.subtle"
                        _hover={{ bg: 'bg.subtle' }}
                        transition="background 0.15s"
                        cursor="pointer"
                      >
                        <Box>
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {p.nome}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" mt="0.5" fontFamily="mono">
                            CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'}
                          </Text>
                        </Box>
                        <Box color="fg.muted" display="inline-flex">
                          <Icon icon="lucide:user-check" width={16} height={16} />
                        </Box>
                      </chakra.button>
                    ))}
                  </Box>
                )}
              </Stack>

              {/* 2. Profissional e Especialidade */}
              <Stack
                p="5"
                rounded="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex
                  align="center"
                  gap="2.5"
                  pb="2"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Flex
                    w="7"
                    h="7"
                    rounded="lg"
                    bg="brand.100"
                    _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
                    color="brand.600"
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:briefcase" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      2. Profissional Responsável
                    </Text>
                    <Text fontSize="11px" color="fg.muted">
                      Selecione a especialidade e o profissional executante
                    </Text>
                  </Box>
                </Flex>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                      Especialidade
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left="3.5"
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex="1"
                        display="flex"
                        alignItems="center"
                      >
                        <Icon icon="lucide:stethoscope" width={16} height={16} />
                      </Box>
                      {(() => {
                        const _col2 = createListCollection({ items: [{ value: String(0), label: "Todas" }, ...especialidades.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                        return (
                          <Select.Root collection={_col2} value={String((especialidadeId) ?? '') !== '' ? [String(especialidadeId)] : []} onValueChange={(details) => { setEspecialidadeId(Number((details.value[0] ?? ''))); setProfissionalId(0); }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger pl="10" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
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
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                      Profissional <Box as="span" color="rose.500">*</Box>
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left="3.5"
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex="1"
                        display="flex"
                        alignItems="center"
                      >
                        <Icon icon="lucide:user-round" width={16} height={16} />
                      </Box>
                      {(() => {
                        const _col3 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...profissionaisFiltrados.map((p) => ({ value: String(p.id), label: String(p.nome) }))] });
                        return (
                          <Select.Root collection={_col3} value={String((profissionalId) ?? '') !== '' ? [String(profissionalId)] : []} onValueChange={(details) => setProfissionalId(Number((details.value[0] ?? '')))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger aria-required="true" pl="10" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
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
              </Stack>

              {/* 3. Modalidade de Exame */}
              <Stack
                p="5"
                rounded="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex
                  align="center"
                  gap="2.5"
                  pb="2"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Flex
                    w="7"
                    h="7"
                    rounded="lg"
                    bg="brand.100"
                    _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
                    color="brand.600"
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:award" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      3. Modalidade de Exame
                    </Text>
                    <Text fontSize="11px" color="fg.muted">
                      Defina o convênio/modalidade e o valor quando aplicável
                    </Text>
                  </Box>
                </Flex>

                <SimpleGrid
                  columns={2}
                  gap="1.5"
                  p="1"
                  bg="bg.muted"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  {Object.values(ModalidadeExame).map(m => {
                    const isSelected = modalidade === m;
                    return (
                      <Button
                        key={m}
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => setModalidade(m)}
                        py="2"
                        h="auto"
                        rounded="lg"
                        fontSize="xs"
                        fontWeight="semibold"
                        bg={isSelected ? 'bg.surface' : 'transparent'}
                        color={isSelected ? 'brand.600' : 'fg.muted'}
                        _dark={{ color: isSelected ? 'brand.400' : 'fg.muted' }}
                        shadow={isSelected ? 'xs' : 'none'}
                      >
                        {m}
                      </Button>
                    );
                  })}
                </SimpleGrid>

                {modalidade === ModalidadeExame.PARTICULAR && (
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                      Valor do Exame (R$)
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left="3.5"
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex="1"
                        display="flex"
                        alignItems="center"
                      >
                        <Icon icon="lucide:dollar-sign" width={16} height={16} />
                      </Box>
                      <Input
                        type="number"
                        step="0.01"
                        value={valor}
                        onChange={e => setValor(Number(e.target.value))}
                        pl="10"
                        pr="3.5"
                        py="2.5"
                        h="auto"
                        fontSize="sm"
                        rounded="xl"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.primary"
                      />
                    </Box>
                  </Box>
                )}

                {modalidade === ModalidadeExame.SUS && (
                  <Flex
                    p="3.5"
                    bg="emerald.50"
                    _dark={{ bg: 'emerald.950/30', borderColor: 'emerald.900/50' }}
                    borderWidth="1px"
                    borderColor="emerald.200"
                    rounded="xl"
                    align="center"
                    gap="3"
                  >
                    <Flex
                      w="9"
                      h="9"
                      bg="emerald.100"
                      _dark={{ bg: 'emerald.900/40', color: 'emerald.400' }}
                      rounded="xl"
                      align="center"
                      justify="center"
                      color="emerald.600"
                      flexShrink={0}
                    >
                      <Icon icon="lucide:check" width={20} height={20} />
                    </Flex>
                    <Text fontSize="xs" fontWeight="semibold" color="emerald.700" _dark={{ color: 'emerald.400' }}>
                      Exame realizado via Sistema Único de Saúde (SUS)
                    </Text>
                  </Flex>
                )}
              </Stack>

              {/* 4. Tipo de Exame e Exame */}
              <Stack
                p="5"
                rounded="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex
                  align="center"
                  gap="2.5"
                  pb="2"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Flex
                    w="7"
                    h="7"
                    rounded="lg"
                    bg="brand.100"
                    _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
                    color="brand.600"
                    align="center"
                    justify="center"
                  >
                    <Icon icon="healthicons:radiology-outline" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      4. Exame
                    </Text>
                    <Text fontSize="11px" color="fg.muted">
                      Escolha a categoria e o exame a ser realizado
                    </Text>
                  </Box>
                </Flex>
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                      Tipo de Exame <Box as="span" color="rose.500">*</Box>
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left="3.5"
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex="1"
                        display="flex"
                        alignItems="center"
                      >
                        <Icon icon="lucide:folder-kanban" width={16} height={16} />
                      </Box>
                      {(() => {
                        const _col4 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...tiposExame.map((t) => ({ value: String(t.id), label: String(t.nome) }))] });
                        return (
                          <Select.Root collection={_col4} value={String((tipoExameId) ?? '') !== '' ? [String(tipoExameId)] : []} onValueChange={(details) => setTipoExameId(Number((details.value[0] ?? '')))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger aria-required="true" pl="10" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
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
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                      Exame <Box as="span" color="rose.500">*</Box>
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left="3.5"
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex="1"
                        display="flex"
                        alignItems="center"
                      >
                        <Icon icon="lucide:microscope" width={16} height={16} />
                      </Box>
                      {(() => {
                        const _col5 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...exames.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                        return (
                          <Select.Root collection={_col5} value={String((exameId) ?? '') !== '' ? [String(exameId)] : []} onValueChange={(details) => setExameId(Number((details.value[0] ?? '')))} disabled={!tipoExameId} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger aria-required="true" pl="10" pr="8" py="2.5" h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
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
              </Stack>

              {/* 5. Observações */}
              <Stack
                p="5"
                rounded="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap="4"
              >
                <Flex
                  align="center"
                  gap="2.5"
                  pb="2"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Flex
                    w="7"
                    h="7"
                    rounded="lg"
                    bg="brand.100"
                    _dark={{ bg: 'brand.900/30', color: 'brand.400' }}
                    color="brand.600"
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:file-text" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Text as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      5. Informações Clínicas
                    </Text>
                    <Text fontSize="11px" color="fg.muted">
                      Indicação clínica e observações complementares
                    </Text>
                  </Box>
                </Flex>
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                    Indicação Clínica
                  </Text>
                  <Textarea
                    value={indicacaoClinica}
                    onChange={e => setIndicacaoClinica(e.target.value)}
                    rows={2}
                    placeholder="Motivo / indicação para o exame..."
                    px="3.5"
                    py="2.5"
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    resize="none"
                  />
                </Box>
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb="1.5">
                    Observações
                  </Text>
                  <Textarea
                    value={observacoes}
                    onChange={e => setObservacoes(e.target.value)}
                    rows={2}
                    placeholder="Observações adicionais..."
                    px="3.5"
                    py="2.5"
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    resize="none"
                  />
                </Box>
              </Stack>
            </Stack>
          </chakra.form>
        </Box>

        {/* Footer */}
        <Flex
          px="6"
          py="4"
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap="2.5"
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            bg="bg.surface"
            borderColor="border.subtle"
            color="fg.secondary"
            rounded="xl"
            px="4"
            py="2.5"
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            _hover={{ bg: 'bg.muted' }}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="ficha-exame-form"
            disabled={loading || !pacienteEncontrado || !profissionalId || !tipoExameId || !exameId}
            colorPalette="brand"
            rounded="xl"
            px="5"
            py="2.5"
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            shadow="xs"
          >
            {loading ? (
              <Spinner size="xs" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            Abrir Ficha de Exame
          </Button>
        </Flex>
      </Flex>

      {/* Modal de Visualização/Impressão da Ficha após criação */}
      <FichaExameViewModal
        isOpen={!!fichaCriadaId}
        onClose={handleViewModalClose}
        fichaId={fichaCriadaId}
      />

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
