'use client';

import { useState, FormEvent, useEffect, useMemo } from 'react';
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
import { PacienteFormData, Paciente } from '@/types/assistencial/paciente';
import { maskCPF, maskTelefone, maskCartaoSUS, removerMascara } from '@/utils/masks';
import { ErrorResponse } from '@/types/core/error';

interface PacienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pacienteParaEditar?: Paciente | null;
  onPacienteCreated?: (paciente: Paciente) => void;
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

export function PacienteFormModal({
  isOpen,
  onClose,
  onSuccess,
  pacienteParaEditar,
  onPacienteCreated,
}: PacienteFormModalProps) {
  const estadoInicial: PacienteFormData = {
    nome: '',
    cpf: '',
    data_nascimento: '',
    telefone: '',
    email: '',
    cartao_sus: '',
    endereco: '',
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

  const racaCollection = useMemo(
    () => createListCollection({ items: OPCOES_RACA.map((c) => ({ value: c, label: c })) }),
    [],
  );

  const religiaoCollection = useMemo(
    () => createListCollection({ items: OPCOES_RELIGIAO.map((r) => ({ value: r, label: r })) }),
    [],
  );

  useEffect(() => {
    setErro('');
    setAbaAtiva('identificacao');
    if (isOpen && pacienteParaEditar) {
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
        raca_cor: pacienteParaEditar.raca_cor || '',
        religiao: pacienteParaEditar.religiao || '',
        sexo: pacienteParaEditar.sexo || '',
        nome_mae: pacienteParaEditar.nome_mae || '',
        nome_pai: pacienteParaEditar?.nome_pai || '',
      });
    } else if (isOpen) {
      setFormData(estadoInicial);
    }
  }, [isOpen, pacienteParaEditar]);

  if (!isOpen) return null;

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

  const contatoPreenchido = Boolean(formData.telefone || formData.email || formData.endereco);

  const abas: { id: AbaFormulario; numero: string; titulo: string; completo: boolean; opcional?: boolean }[] = [
    { id: 'identificacao', numero: '1', titulo: 'Identificação', completo: identificacaoCompleta },
    { id: 'perfil', numero: '2', titulo: 'Perfil & Filiação', completo: perfilCompleto },
    { id: 'contato', numero: '3', titulo: 'Contato & Endereço', completo: contatoPreenchido, opcional: true },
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
        endereco: formData.endereco || undefined,
      };

      if (pacienteParaEditar) {
        await pacienteService.atualizar(pacienteParaEditar.id, payload);
        toast.success('Paciente atualizado!');
        onSuccess();
        onClose();
      } else {
        const novoPaciente = await pacienteService.criar(payload);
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
      setErro(axiosError.response?.data?.detail || 'Erro ao salvar paciente.');
    } finally {
      setLoading(false);
    }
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
              <Icon
                icon={pacienteParaEditar ? 'lucide:user-pen' : 'lucide:user-plus'}
                width={18}
                height={18}
              />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                {pacienteParaEditar ? 'Editar Paciente' : 'Novo Paciente'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                {pacienteParaEditar
                  ? 'Atualize os dados cadastrais do prontuário'
                  : 'Preencha as etapas abaixo para registrar o paciente'}
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            onClick={onClose}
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
                    bg={
                      aba.completo
                        ? 'emerald.500'
                        : ativa
                          ? 'brand.600'
                          : 'bg.muted'
                    }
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

            <chakra.form id="paciente-form" onSubmit={handleSubmit} noValidate>
              {/* ETAPA 1: IDENTIFICAÇÃO */}
              {abaAtiva === 'identificacao' && (
                <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="pac-nome" {...labelStyles}>
                      Nome completo <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                      <chakra.label htmlFor="pac-cpf" fontSize="xs" fontWeight="medium" color="fg.secondary">
                        CPF <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      {cpfDigitos > 0 && (
                        <Badge
                          size="xs"
                          rounded="full"
                          variant="subtle"
                          colorPalette={cpfDigitos === 11 ? 'emerald' : 'amber'}
                          fontSize="2xs"
                        >
                          {cpfDigitos === 11 ? '11 dígitos ✓' : `${cpfDigitos}/11`}
                        </Badge>
                      )}
                    </Flex>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                      <chakra.label htmlFor="pac-nascimento" fontSize="xs" fontWeight="medium" color="fg.secondary">
                        Data de nascimento <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      {idadePreview && (
                        <Badge size="xs" rounded="full" variant="subtle" colorPalette="brand" fontSize="2xs">
                          {idadePreview}
                        </Badge>
                      )}
                    </Flex>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                    <Text fontSize="xs" fontWeight="medium" color="fg.secondary" mb={1.5}>
                      Sexo biológico / identidade <Text as="span" color="rose.500">*</Text>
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
                            h="42px"
                            rounded="xl"
                            borderWidth="1px"
                            borderColor={selecionado ? 'brand.500' : 'border.subtle'}
                            bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.subtle'}
                            color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.secondary'}
                            fontSize="sm"
                            fontWeight={selecionado ? 'semibold' : 'medium'}
                            cursor="pointer"
                            transition="all 0.15s ease"
                            _hover={{ borderColor: selecionado ? 'brand.500' : 'border.strong' }}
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
                      Cartão Nacional de Saúde (SUS) <Text as="span" color="fg.muted" fontWeight="normal">(opcional)</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                    <Text fontSize="xs" fontWeight="medium" color="fg.secondary" mb={1.5}>
                      Raça / Cor <Text as="span" color="rose.500">*</Text>
                    </Text>
                    <Select.Root
                      collection={racaCollection}
                      value={formData.raca_cor ? [formData.raca_cor] : []}
                      onValueChange={(details) => setFormData((prev) => ({ ...prev, raca_cor: details.value[0] ?? '' }))}
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="42px" px={3.5} rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary" fontSize="sm">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="240px" overflowY="auto" className="custom-scrollbar">
                            {racaCollection.items.map((item) => (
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
                    <Text fontSize="xs" fontWeight="medium" color="fg.secondary" mb={1.5}>
                      Religião <Text as="span" color="rose.500">*</Text>
                    </Text>
                    <Select.Root
                      collection={religiaoCollection}
                      value={formData.religiao ? [formData.religiao] : []}
                      onValueChange={(details) => setFormData((prev) => ({ ...prev, religiao: details.value[0] ?? '' }))}
                      positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="42px" px={3.5} rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary" fontSize="sm">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="240px" overflowY="auto" className="custom-scrollbar">
                            {religiaoCollection.items.map((item) => (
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

                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    <chakra.label htmlFor="pac-mae" {...labelStyles}>
                      Nome completo da mãe <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    <chakra.label htmlFor="pac-pai" {...labelStyles}>
                      Nome completo do pai <Text as="span" color="fg.muted" fontWeight="normal">(opcional)</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                  </GridItem>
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
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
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

                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    <chakra.label htmlFor="pac-endereco" {...labelStyles}>
                      Endereço completo
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:map-pin" width={15} height={15} />
                      </Box>
                      <Input
                        id="pac-endereco"
                        type="text"
                        name="endereco"
                        placeholder="Rua, Número, Bairro, Cidade - UF, CEP"
                        value={formData.endereco}
                        onChange={handleChange}
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>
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
            {abaAtiva !== 'identificacao' ? (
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
            {abaAtiva !== 'contato' && (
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
              form="paciente-form"
              disabled={loading}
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
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={15} height={15} />
              )}
              {pacienteParaEditar ? 'Salvar Alterações' : 'Cadastrar Paciente'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
