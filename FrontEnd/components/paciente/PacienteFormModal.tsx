'use client';

import { useState, useEffect, useMemo, useRef, FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';

import { pacienteService } from '@/services/pacienteService';
import { cepService } from '@/services/cepService';
import { PacienteFormData, Paciente, UFS_BRASIL } from '@/types/assistencial/paciente';
import { maskCPF, maskTelefone, maskCartaoSUS, maskCEP, removerMascara } from '@/utils/masks';
import { ErrorResponse } from '@/types/core/error';

interface PacienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pacienteParaEditar?: Paciente | null;
  onPacienteCreated?: (paciente: Paciente) => void;
  dadosIniciais?: Partial<PacienteFormData>;
  criarPaciente?: (dados: PacienteFormData) => Promise<Paciente>;
}

export function PacienteFormModal(props: PacienteFormModalProps) {
  if (!props.isOpen) return null;
  return (
    <PacienteFormDialog
      key={props.pacienteParaEditar?.id || 'novo'}
      {...props}
    />
  );
}

type AbaFormulario = 'identificacao' | 'perfil' | 'contato';

const OPCOES_SEXO = [
  { value: 'M', label: 'Masculino', icon: 'lucide:mars' },
  { value: 'F', label: 'Feminino', icon: 'lucide:venus' },
  { value: 'O', label: 'Outro', icon: 'lucide:user' },
] as const;

const OPCOES_RACA = ['Branca', 'Preta', 'Parda', 'Amarela', 'Indígena', 'Sem Informação'];
const OPCOES_RELIGIAO = [
  'Católica',
  'Evangélica',
  'Espírita',
  'Matriz Africana',
  'Judaica',
  'Islâmica',
  'Sem Religião',
  'Outra',
];

function calcularIdadeTexto(dataStr?: string): string | null {
  if (!dataStr) return null;
  const [ano, mes, dia] = dataStr.split('-').map(Number);
  if (!ano || !mes || !dia || ano < 1900) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const m = hoje.getMonth() + 1 - mes;
  if (m < 0 || (m === 0 && hoje.getDate() < dia)) idade--;
  return idade >= 0 && idade < 130 ? `${idade} anos` : null;
}

function PacienteFormDialog({
  onClose,
  onSuccess,
  pacienteParaEditar,
  onPacienteCreated,
  dadosIniciais,
  criarPaciente = pacienteService.criar,
}: PacienteFormModalProps) {
  const estadoInicial: PacienteFormData = {
    nome: '',
    cpf: '',
    data_nascimento: '',
    telefone: '',
    email: '',
    cartao_sus: '',
    endereco: '',
    numero: '',
    bairro: '',
    cidade: '',
    uf: '',
    cep: '',
    raca_cor: '',
    religiao: '',
    sexo: '',
    nome_mae: '',
    nome_pai: '',
  };

  const [formData, setFormData] = useState<PacienteFormData>(estadoInicial);
  const [abaAtiva, setAbaAtiva] = useState<AbaFormulario>('identificacao');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [situacaoCep, setSituacaoCep] = useState<'consultando' | 'encontrado' | 'nao_encontrado' | 'indisponivel' | null>(null);
  const consultaCepRef = useRef<AbortController | null>(null);

  useEffect(() => () => consultaCepRef.current?.abort(), []);

  async function handleCepChange(value: string) {
    consultaCepRef.current?.abort();
    const cepFormatado = maskCEP(value);
    const cep = removerMascara(cepFormatado);
    const enderecoAntesDaConsulta = formData;
    setFormData((prev) => ({ ...prev, cep: cepFormatado }));
    setSituacaoCep(null);
    if (cep.length !== 8) return;

    const controller = new AbortController();
    consultaCepRef.current = controller;
    setSituacaoCep('consultando');
    try {
      const endereco = await cepService.consultar(cep, controller.signal);
      if (controller.signal.aborted) return;
      if (!endereco) {
        setSituacaoCep('nao_encontrado');
        return;
      }
      setFormData((prev) => {
        if (removerMascara(prev.cep || '') !== cep) return prev;
        const atualizado = { ...prev };
        for (const campo of ['endereco', 'bairro', 'cidade', 'uf'] as const) {
          // Preserva alterações manuais feitas enquanto a consulta estava em andamento.
          if (prev[campo] === enderecoAntesDaConsulta[campo] && endereco[campo]) {
            atualizado[campo] = endereco[campo];
          }
        }
        return atualizado;
      });
      setSituacaoCep('encontrado');
    } catch {
      if (!controller.signal.aborted) setSituacaoCep('indisponivel');
    }
  }

  const racaCollection = useMemo(
    () => createListCollection({ items: OPCOES_RACA.map((c) => ({ value: c, label: c })) }),
    [],
  );

  const religiaoCollection = useMemo(
    () => createListCollection({ items: OPCOES_RELIGIAO.map((r) => ({ value: r, label: r })) }),
    [],
  );

  const ufCollection = useMemo(
    () => createListCollection({ items: UFS_BRASIL.map((uf) => ({ value: uf, label: uf })) }),
    [],
  );

  useEffect(() => {
    setErro('');
    setAbaAtiva('identificacao');
    if (pacienteParaEditar) {
      setFormData({
        nome: pacienteParaEditar.nome || '',
        cpf: maskCPF(pacienteParaEditar.cpf || ''),
        data_nascimento: pacienteParaEditar.data_nascimento
          ? pacienteParaEditar.data_nascimento.split('T')[0]
          : '',
        telefone: maskTelefone(pacienteParaEditar.telefone || ''),
        email: pacienteParaEditar.email || '',
        cartao_sus: maskCartaoSUS(pacienteParaEditar.cartao_sus || ''),
        endereco: pacienteParaEditar.endereco || '',
        numero: pacienteParaEditar.numero || '',
        bairro: pacienteParaEditar.bairro || '',
        cidade: pacienteParaEditar.cidade || '',
        uf: pacienteParaEditar.uf || '',
        cep: maskCEP(pacienteParaEditar.cep || ''),
        raca_cor: pacienteParaEditar.raca_cor || '',
        religiao: pacienteParaEditar.religiao || '',
        sexo: pacienteParaEditar.sexo || '',
        nome_mae: pacienteParaEditar.nome_mae || '',
        nome_pai: pacienteParaEditar?.nome_pai || '',
      });
    } else {
      setFormData({ ...estadoInicial, ...dadosIniciais });
    }
  }, [pacienteParaEditar]);

  const cpfDigitos = removerMascara(formData.cpf).length;
  const idadePreview = calcularIdadeTexto(formData.data_nascimento);

  const identificacaoCompleta =
    formData.nome.trim().length >= 3 &&
    cpfDigitos === 11 &&
    Boolean(formData.data_nascimento) &&
    Boolean(formData.sexo);

  const perfilCompleto =
    Boolean(formData.raca_cor) &&
    Boolean(formData.religiao) &&
    formData.nome_mae.trim().length >= 2;

  const contatoPreenchido = Boolean(formData.telefone || formData.email || formData.endereco || formData.numero || formData.bairro || formData.cidade || formData.uf || formData.cep);

  const abas: { id: AbaFormulario; numero: string; titulo: string; completo: boolean; opcional?: boolean }[] = [
    { id: 'identificacao', numero: '01', titulo: 'IDENTIFICAÇÃO', completo: identificacaoCompleta },
    { id: 'perfil', numero: '02', titulo: 'PERFIL E FILIAÇÃO', completo: perfilCompleto },
    { id: 'contato', numero: '03', titulo: 'CONTATO E ENDEREÇO', completo: contatoPreenchido, opcional: true },
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (!name) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.trim().length < 3) {
      setAbaAtiva('identificacao');
      return setErro('Informe o nome completo do paciente (mínimo 3 caracteres).');
    }
    if (removerMascara(formData.cpf).length !== 11) {
      setAbaAtiva('identificacao');
      return setErro('O CPF informado deve conter 11 dígitos válidos.');
    }
    if (!formData.data_nascimento) {
      setAbaAtiva('identificacao');
      return setErro('Informe a data de nascimento do paciente.');
    }
    if (!formData.sexo) {
      setAbaAtiva('identificacao');
      return setErro('Selecione o sexo do paciente.');
    }
    if (!formData.raca_cor) {
      setAbaAtiva('perfil');
      return setErro('Selecione a raça/cor do paciente.');
    }
    if (!formData.religiao) {
      setAbaAtiva('perfil');
      return setErro('Selecione a religião do paciente.');
    }
    if (formData.nome_mae.trim().length < 2) {
      setAbaAtiva('perfil');
      return setErro('Informe o nome completo da mãe.');
    }
    if (formData.cep && removerMascara(formData.cep).length !== 8) {
      setAbaAtiva('contato');
      return setErro('O CEP deve conter 8 dígitos.');
    }

    consultaCepRef.current?.abort();
    setSituacaoCep(null);
    setLoading(true);
    setErro('');

    try {
      const payload = {
        ...formData,
        cpf: removerMascara(formData.cpf),
        cartao_sus: removerMascara(formData.cartao_sus || '') || undefined,
        telefone: removerMascara(formData.telefone || '') || undefined,
        email: formData.email || undefined,
        nome_pai: formData.nome_pai || undefined,
        endereco: formData.endereco?.trim() || '',
        numero: formData.numero?.trim() || '',
        bairro: formData.bairro?.trim() || '',
        cidade: formData.cidade?.trim() || '',
        uf: formData.uf || '',
        cep: removerMascara(formData.cep || ''),
      };

      if (pacienteParaEditar) {
        await pacienteService.atualizar(pacienteParaEditar.id, payload);
        toast.success('Paciente atualizado!');
        onSuccess();
        onClose();
      } else {
        const novoPaciente = await criarPaciente(payload);
        toast.success('Paciente cadastrado!');
        onSuccess();
        if (onPacienteCreated && novoPaciente) {
          onPacienteCreated(novoPaciente);
        }
        setFormData(estadoInicial);
        setAbaAtiva('identificacao');
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const dadosErro = axiosError.response?.data;
      setErro(dadosErro?.detail || (dadosErro ? Object.values(dadosErro).flat().join(' ') : 'Erro ao salvar paciente.'));
    } finally {
      setLoading(false);
    }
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

  const avancarAba = () => {
    setErro('');
    if (abaAtiva === 'identificacao') setAbaAtiva('perfil');
    else if (abaAtiva === 'perfil') setAbaAtiva('contato');
  };

  const voltarAba = () => {
    setErro('');
    if (abaAtiva === 'contato') setAbaAtiva('perfil');
    else if (abaAtiva === 'perfil') setAbaAtiva('identificacao');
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
              PRONTUÁRIO • MEDDOCS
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
              {pacienteParaEditar ? 'Editar Paciente' : 'Novo Paciente'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {pacienteParaEditar
                ? 'Atualize os dados cadastrais do prontuário'
                : 'Preencha as etapas abaixo para registrar o paciente'}
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            onClick={onClose}
            color={swissFgMuted}
            rounded="sm"
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Abas Editoriais */}
        <HStack gap={5} px={6} borderBottomWidth="1px" borderColor={swissBorder} bg={swissSubtle} flexShrink={0} overflowX="auto">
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
          <chakra.form id="paciente-form" onSubmit={handleSubmit} noValidate>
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
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text as="span">{erro}</Text>
                </HStack>
              )}

              {/* ETAPA 1: IDENTIFICAÇÃO */}
              {abaAtiva === 'identificacao' && (
                <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="pac-nome" {...labelStyles}>
                      Nome completo <Text as="span" color={swissAccent}>*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:user" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-nome"
                        type="text"
                        name="nome"
                        placeholder="Ex.: Maria Aparecida dos Santos"
                        value={formData.nome}
                        onChange={handleChange}
                        autoFocus
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 6 }}>
                    <Flex align="center" justify="space-between" mb={1.5}>
                      <chakra.label htmlFor="pac-cpf" {...labelStyles} mb={0}>
                        CPF <Text as="span" color={swissAccent}>*</Text>
                      </chakra.label>
                      {cpfDigitos > 0 && (
                        <Badge
                          size="xs"
                          rounded="sm"
                          variant="subtle"
                          colorPalette={cpfDigitos === 11 ? 'emerald' : 'amber'}
                          fontSize="2xs"
                        >
                          {cpfDigitos === 11 ? '11 dígitos ✓' : `${cpfDigitos}/11`}
                        </Badge>
                      )}
                    </Flex>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:fingerprint" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-cpf"
                        type="text"
                        name="cpf"
                        placeholder="000.000.000-00"
                        value={formData.cpf}
                        onChange={(e) => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                        fontFamily="mono"
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 6 }}>
                    <Flex align="center" justify="space-between" mb={1.5}>
                      <chakra.label htmlFor="pac-nascimento" {...labelStyles} mb={0}>
                        Data de nascimento <Text as="span" color={swissAccent}>*</Text>
                      </chakra.label>
                      {idadePreview && (
                        <Badge size="xs" rounded="sm" variant="subtle" colorPalette="brand" fontSize="2xs">
                          {idadePreview}
                        </Badge>
                      )}
                    </Flex>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:calendar" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-nascimento"
                        type="date"
                        name="data_nascimento"
                        value={formData.data_nascimento}
                        onChange={handleChange}
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <Text {...labelStyles}>
                      Sexo biológico / identidade <Text as="span" color={swissAccent}>*</Text>
                    </Text>
                    <SimpleGrid columns={3} gap={2.5}>
                      {OPCOES_SEXO.map((op) => {
                        const selecionado = formData.sexo === op.value;
                        return (
                          <chakra.button
                            key={op.value}
                            type="button"
                            aria-pressed={selecionado}
                            onClick={() => setFormData((prev) => ({ ...prev, sexo: op.value }))}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            gap={2}
                            h="38px"
                            rounded="sm"
                            borderWidth="1px"
                            borderColor={selecionado ? 'brand.500' : swissBorder}
                            bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : swissSurface}
                            color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : swissFgSecondary}
                            fontSize="sm"
                            fontWeight={selecionado ? 'semibold' : 'medium'}
                            cursor="pointer"
                            transition="all 0.15s ease"
                            _hover={{ borderColor: selecionado ? 'brand.500' : swissBorderStrong }}
                          >
                            <Icon icon={op.icon} width={15} height={15} />
                            {op.label}
                          </chakra.button>
                        );
                      })}
                    </SimpleGrid>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="pac-sus" {...labelStyles}>
                      Cartão Nacional de Saúde (SUS) <Text as="span" color={swissFgMuted} fontWeight="normal">(opcional)</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:credit-card" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-sus"
                        type="text"
                        name="cartao_sus"
                        placeholder="000 0000 0000 0000"
                        value={formData.cartao_sus}
                        onChange={(e) => setFormData({ ...formData, cartao_sus: maskCartaoSUS(e.target.value) })}
                        fontFamily="mono"
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>
                </Grid>
              )}

              {/* ETAPA 2: PERFIL E FILIAÇÃO */}
              {abaAtiva === 'perfil' && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <Text {...labelStyles}>
                      Raça / Cor <Text as="span" color={swissAccent}>*</Text>
                    </Text>
                    <Select.Root
                      collection={racaCollection}
                      value={formData.raca_cor ? [formData.raca_cor] : []}
                      onValueChange={(details) => setFormData((prev) => ({ ...prev, raca_cor: details.value[0] ?? '' }))}
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="38px" px={3.5} rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} fontSize="sm">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="240px" overflowY="auto" className="custom-scrollbar">
                            {racaCollection.items.map((item) => (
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
                    <Text {...labelStyles}>
                      Religião <Text as="span" color={swissAccent}>*</Text>
                    </Text>
                    <Select.Root
                      collection={religiaoCollection}
                      value={formData.religiao ? [formData.religiao] : []}
                      onValueChange={(details) => setFormData((prev) => ({ ...prev, religiao: details.value[0] ?? '' }))}
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="38px" px={3.5} rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} fontSize="sm">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="240px" overflowY="auto" className="custom-scrollbar">
                            {religiaoCollection.items.map((item) => (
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
                    <chakra.label htmlFor="pac-mae" {...labelStyles}>
                      Nome completo da mãe <Text as="span" color={swissAccent}>*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:user-check" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-mae"
                        type="text"
                        name="nome_mae"
                        placeholder="Nome completo da filiação materna"
                        value={formData.nome_mae}
                        onChange={handleChange}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label htmlFor="pac-pai" {...labelStyles}>
                      Nome completo do pai <Text as="span" color={swissFgMuted} fontWeight="normal">(opcional)</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:user" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-pai"
                        type="text"
                        name="nome_pai"
                        placeholder="Nome completo da filiação paterna"
                        value={formData.nome_pai}
                        onChange={handleChange}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>
                </SimpleGrid>
              )}

              {/* ETAPA 3: CONTATO E ENDEREÇO */}
              {abaAtiva === 'contato' && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label htmlFor="pac-telefone" {...labelStyles}>
                      Telefone / WhatsApp
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:phone" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-telefone"
                        type="text"
                        name="telefone"
                        placeholder="(00) 00000-0000"
                        value={formData.telefone}
                        onChange={(e) => setFormData({ ...formData, telefone: maskTelefone(e.target.value) })}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label htmlFor="pac-email" {...labelStyles}>
                      E-mail
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:mail" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-email"
                        type="email"
                        name="email"
                        placeholder="paciente@email.com"
                        value={formData.email}
                        onChange={handleChange}
                        textTransform="lowercase"
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box gridColumn={{ sm: 'span 2' }}>
                    <chakra.label htmlFor="pac-cep" {...labelStyles}>CEP</chakra.label>
                    <Input id="pac-cep" name="cep" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" maxLength={9} value={formData.cep || ''} onChange={(event) => { void handleCepChange(event.target.value); }} aria-describedby={situacaoCep ? 'pac-cep-situacao' : undefined} aria-busy={situacaoCep === 'consultando'} {...inputStyles} pl={3.5} fontFamily="mono" fontVariantNumeric="tabular-nums" />
                    {situacaoCep && (
                      <HStack id="pac-cep-situacao" role="status" aria-live="polite" gap={1.5} mt={2} align="flex-start" color={situacaoCep === 'encontrado' ? { base: 'emerald.600', _dark: 'emerald.400' } : situacaoCep === 'consultando' ? 'fg.muted' : { base: 'amber.700', _dark: 'amber.400' }}>
                        {situacaoCep === 'consultando' && <Spinner size="xs" flexShrink={0} />}
                        <Text fontSize="xs">
                          {situacaoCep === 'consultando' && 'Consultando CEP no ViaCEP...'}
                          {situacaoCep === 'encontrado' && 'CEP encontrado. Confira os dados do endereço e informe o número.'}
                          {situacaoCep === 'nao_encontrado' && 'CEP não encontrado no ViaCEP. Você pode preencher o endereço manualmente e salvar com o CEP informado.'}
                          {situacaoCep === 'indisponivel' && 'Não foi possível consultar o ViaCEP. Você pode preencher o endereço manualmente e salvar com o CEP informado.'}
                        </Text>
                      </HStack>
                    )}
                  </Box>
                  <Box gridColumn={{ sm: 'span 2' }}>
                    <chakra.label htmlFor="pac-endereco" {...labelStyles}>
                      Endereço
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:map-pin" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-endereco"
                        type="text"
                        name="endereco"
                        placeholder="Rua, avenida, travessa..."
                        maxLength={255}
                        value={formData.endereco || ''}
                        onChange={handleChange}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>
                  {([
                    { name: 'numero', label: 'Número', placeholder: 'Número ou S/N', maxLength: 20 },
                    { name: 'bairro', label: 'Bairro', placeholder: 'Bairro', maxLength: 100 },
                    { name: 'cidade', label: 'Cidade', placeholder: 'Cidade', maxLength: 100 },
                  ] as const).map((campo) => (
                    <Box key={campo.name}>
                      <chakra.label htmlFor={`pac-${campo.name}`} {...labelStyles}>{campo.label}</chakra.label>
                      <Input id={`pac-${campo.name}`} name={campo.name} placeholder={campo.placeholder} maxLength={campo.maxLength} value={formData[campo.name] || ''} onChange={handleChange} {...inputStyles} pl={3.5} />
                    </Box>
                  ))}
                  <Box>
                    <chakra.label htmlFor="pac-uf" {...labelStyles}>UF</chakra.label>
                    <Select.Root
                      ids={{ trigger: 'pac-uf' }}
                      collection={ufCollection}
                      value={formData.uf ? [formData.uf] : []}
                      onValueChange={(details) => setFormData((prev) => ({ ...prev, uf: details.value[0] ?? '' }))}
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect name="uf" />
                      <Select.Control>
                        <Select.Trigger h="38px" px={3.5} rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} fontSize="sm">
                          <Select.ValueText placeholder="Selecione a UF" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.ClearTrigger aria-label="Limpar UF" />
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="240px" overflowY="auto" className="custom-scrollbar">
                            {ufCollection.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                  </Box>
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
            {abaAtiva !== 'identificacao' ? (
              <Button
                type="button"
                variant="outline"
                onClick={voltarAba}
                h="36px"
                px={3.5}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                <Icon icon="lucide:arrow-left" width={14} height={14} />
                Anterior
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                h="36px"
                px={4}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                Cancelar
              </Button>
            )}
          </HStack>

          <HStack gap={2}>
            {abaAtiva !== 'contato' && (
              <Button
                type="button"
                variant="outline"
                onClick={avancarAba}
                h="36px"
                px={4}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                Próximo
                <Icon icon="lucide:arrow-right" width={14} height={14} />
              </Button>
            )}

            <Button
              type="submit"
              form="paciente-form"
              disabled={loading}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {pacienteParaEditar ? 'Salvar Alterações' : 'Cadastrar Paciente'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
