'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Checkbox,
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
import { profissionalService } from '@/services/profissionalService';
import { especialidadeService } from '@/services/especialidadeService';
import { conselhoService } from '@/services/conselhoService';
import { roleService } from '@/services/roleService';
import { Role } from '@/types/accounts/auth';
import { EspecialidadeFormModal } from '@/components/especialidade/EspecialidadeFormModal';
import { ConselhoFormModal } from '@/components/conselho/ConselhoFormModal';
import { Can } from '@/components/Can';
import {
  ProfissionalFormData,
  Especialidade,
  Profissional,
  Conselho,
  TipoProfissional,
  NivelProfissional,
} from '@/types/accounts/profissional';
import { maskCPF, maskTelefone, maskCartaoSUS, removerMascara } from '@/utils/masks';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface ProfissionalFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  profissionalParaEditar?: Profissional | null;
}

type AbaProfissional = 'pessoal' | 'registro' | 'acesso';

const OPCOES_TIPO = [
  { value: TipoProfissional.MEDICO, label: 'Médico', icon: 'lucide:stethoscope' },
  { value: TipoProfissional.NAO_MEDICO, label: 'Não Médico', icon: 'lucide:user-round-check' },
] as const;

const OPCOES_NIVEL = [
  { value: NivelProfissional.SUPERIOR, label: 'Nível Superior', icon: 'lucide:graduation-cap' },
  { value: NivelProfissional.TECNICO, label: 'Nível Técnico', icon: 'lucide:wrench' },
] as const;

export function ProfissionalFormModal({
  isOpen,
  onClose,
  onSuccess,
  profissionalParaEditar,
}: ProfissionalFormModalProps) {
  const estadoInicial: ProfissionalFormData = {
    nome: '',
    registro_conselho: '',
    cpf: '',
    cartao_sus: '',
    telefone: '',
    email: '',
    especialidade_ids: [],
    conselho_id: '',
    tipo_de_profissional: TipoProfissional.NAO_MEDICO,
    nivel_profissional: NivelProfissional.SUPERIOR,
  };

  const [abaAtiva, setAbaAtiva] = useState<AbaProfissional>('pessoal');
  const [formData, setFormData] = useState<ProfissionalFormData>(estadoInicial);
  const [todasEspecialidades, setTodasEspecialidades] = useState<Especialidade[]>([]);
  const [buscaEsp, setBuscaEsp] = useState('');
  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [isEspecialidadeModalOpen, setIsEspecialidadeModalOpen] = useState(false);
  const [isConselhoModalOpen, setIsConselhoModalOpen] = useState(false);

  const [criarUsuario, setCriarUsuario] = useState(false);
  const [roleUsuario, setRoleUsuario] = useState('');
  const [senhaUsuario, setSenhaUsuario] = useState('');
  const [confirmarSenhaUsuario, setConfirmarSenhaUsuario] = useState('');
  const [rolesDisponiveis, setRolesDisponiveis] = useState<Role[]>([]);

  const conselhosCollection = useMemo(
    () =>
      createListCollection({
        items: conselhos.map((c) => ({ value: String(c.id), label: `${c.sigla} - ${c.nome}` })),
      }),
    [conselhos],
  );

  const rolesCollection = useMemo(
    () =>
      createListCollection({
        items: rolesDisponiveis.map((r) => ({ value: String(r.id), label: String(r.nome) })),
      }),
    [rolesDisponiveis],
  );

  const especialidadesFiltradas = useMemo(() => {
    const termo = buscaEsp.trim().toLowerCase();
    if (!termo) return todasEspecialidades;
    return todasEspecialidades.filter((e) => e.nome.toLowerCase().includes(termo));
  }, [todasEspecialidades, buscaEsp]);

  const resetarUsuario = () => {
    setCriarUsuario(false);
    setRoleUsuario('');
    setSenhaUsuario('');
    setConfirmarSenhaUsuario('');
  };

  useEffect(() => {
    if (isOpen) {
      conselhoService.listar(0, 100).then((r) => setConselhos(r.dados)).catch(console.error);
      especialidadeService.listar(0, 100).then((r) => setTodasEspecialidades(r.dados)).catch(console.error);
      roleService
        .listar(0, 100)
        .then((r) => setRolesDisponiveis(Array.isArray(r) ? r : r.dados || []))
        .catch(console.error);
    }
  }, [isOpen]);

  useEffect(() => {
    setErro('');
    setAbaAtiva('pessoal');
    setBuscaEsp('');
    if (isOpen && profissionalParaEditar) {
      setFormData({
        nome: profissionalParaEditar.nome,
        registro_conselho: profissionalParaEditar.registro_conselho,
        cpf: maskCPF(profissionalParaEditar.cpf),
        cartao_sus: maskCartaoSUS(profissionalParaEditar.cartao_sus || ''),
        telefone: maskTelefone(profissionalParaEditar.telefone || ''),
        email: profissionalParaEditar.email || '',
        conselho_id: profissionalParaEditar.conselho_id || '',
        tipo_de_profissional:
          profissionalParaEditar.tipo_de_profissional || TipoProfissional.NAO_MEDICO,
        nivel_profissional:
          profissionalParaEditar.nivel_profissional || NivelProfissional.SUPERIOR,
        especialidade_ids: profissionalParaEditar.especialidades?.map((e: any) => e.id) || [],
      });
    } else if (isOpen) {
      setFormData(estadoInicial);
      resetarUsuario();
    }
  }, [isOpen, profissionalParaEditar]);

  if (!isOpen) return null;

  const cpfDigitos = removerMascara(formData.cpf).length;
  const pessoalCompleto = formData.nome.trim().length >= 3 && cpfDigitos === 11;
  const registroCompleto = Boolean(formData.conselho_id) && formData.registro_conselho.trim().length > 0;
  const acessoCompleto =
    criarUsuario &&
    Boolean(roleUsuario) &&
    senhaUsuario.length >= 6 &&
    senhaUsuario === confirmarSenhaUsuario;

  const abas: { id: AbaProfissional; numero: string; titulo: string; completo: boolean; opcional?: boolean }[] = [
    { id: 'pessoal', numero: '1', titulo: 'Dados Pessoais', completo: pessoalCompleto },
    { id: 'registro', numero: '2', titulo: 'Conselho & Especialidades', completo: registroCompleto },
    ...(!profissionalParaEditar
      ? [{ id: 'acesso' as const, numero: '3', titulo: 'Acesso ao Sistema', completo: acessoCompleto, opcional: true }]
      : []),
  ];

  const ultimaAbaId = abas[abas.length - 1].id;

  const avancarAba = () => {
    setErro('');
    if (abaAtiva === 'pessoal') setAbaAtiva('registro');
    else if (abaAtiva === 'registro' && !profissionalParaEditar) setAbaAtiva('acesso');
  };

  const voltarAba = () => {
    setErro('');
    if (abaAtiva === 'acesso') setAbaAtiva('registro');
    else if (abaAtiva === 'registro') setAbaAtiva('pessoal');
  };

  const handleCheckboxChange = (id: number) => {
    setFormData((prev) => ({
      ...prev,
      especialidade_ids: prev.especialidade_ids.includes(id)
        ? prev.especialidade_ids.filter((espId) => espId !== id)
        : [...prev.especialidade_ids, id],
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.trim().length < 3) {
      setAbaAtiva('pessoal');
      return setErro('Informe o nome completo (mínimo 3 caracteres).');
    }
    if (removerMascara(formData.cpf).length !== 11) {
      setAbaAtiva('pessoal');
      return setErro('Informe um CPF válido com 11 dígitos.');
    }
    if (!formData.conselho_id || !formData.registro_conselho.trim()) {
      setAbaAtiva('registro');
      return setErro('Selecione o conselho profissional e informe o nº do registro.');
    }
    if (criarUsuario) {
      if (!formData.email?.trim()) {
        setAbaAtiva('pessoal');
        return setErro('Informe um e-mail do profissional para criar o usuário.');
      }
      if (!roleUsuario) {
        setAbaAtiva('acesso');
        return setErro('Selecione o cargo do usuário.');
      }
      if (senhaUsuario.length < 6 || senhaUsuario.length > 72) {
        setAbaAtiva('acesso');
        return setErro('A senha deve ter entre 6 e 72 caracteres.');
      }
      if (senhaUsuario !== confirmarSenhaUsuario) {
        setAbaAtiva('acesso');
        return setErro('A confirmação de senha não confere.');
      }
    }

    setLoading(true);
    setErro('');
    try {
      const payload = {
        ...formData,
        conselho_id: Number(formData.conselho_id),
        cpf: removerMascara(formData.cpf),
        telefone: removerMascara(formData.telefone || '') || undefined,
        email: formData.email || undefined,
        cartao_sus: removerMascara(formData.cartao_sus || '') || undefined,
        usuario: criarUsuario ? { role_id: Number(roleUsuario), password: senhaUsuario } : undefined,
      };

      if (profissionalParaEditar) {
        await profissionalService.atualizar(profissionalParaEditar.id, payload);
        toast.success('Profissional atualizado!');
        onSuccess();
        onClose();
      } else {
        await profissionalService.criar(payload);
        toast.success(criarUsuario ? 'Profissional e usuário cadastrados!' : 'Profissional cadastrado!');
        onSuccess();
        setFormData(estadoInicial);
        resetarUsuario();
        setAbaAtiva('pessoal');
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao salvar profissional.');
    } finally {
      setLoading(false);
    }
  };

  const mostrarEspecialidades =
    formData.tipo_de_profissional === TipoProfissional.MEDICO ||
    (formData.tipo_de_profissional === TipoProfissional.NAO_MEDICO &&
      formData.nivel_profissional === NivelProfissional.SUPERIOR);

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
      zIndex={180}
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
              <Icon icon="healthicons:doctor-outline-24px" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                {profissionalParaEditar ? 'Editar Profissional' : 'Novo Profissional'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                {profissionalParaEditar
                  ? 'Atualize os dados cadastrais, conselho e especialidades'
                  : 'Preencha as etapas abaixo para registrar o profissional'}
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
          <SimpleGrid columns={abas.length} gap={2}>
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

            <chakra.form id="profissional-form" onSubmit={handleSubmit} noValidate>
              {/* ETAPA 1: DADOS PESSOAIS */}
              {abaAtiva === 'pessoal' && (
                <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="prof-nome" {...labelStyles}>
                      Nome completo <Text as="span" color="rose.500">*</Text>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:user" width={15} height={15} />
                      </Box>
                      <Input
                        id="prof-nome"
                        type="text"
                        placeholder="Ex.: Dr. Carlos Eduardo Mendes"
                        value={formData.nome}
                        onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                        autoFocus
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 6 }}>
                    <Flex justify="space-between" align="center" mb={1.5}>
                      <chakra.label htmlFor="prof-cpf" fontSize="xs" fontWeight="medium" color="fg.secondary">
                        CPF <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      {cpfDigitos > 0 && (
                        <Text
                          fontSize="2xs"
                          fontWeight="semibold"
                          color={cpfDigitos === 11 ? { base: 'emerald.600', _dark: 'emerald.400' } : 'fg.muted'}
                        >
                          {cpfDigitos}/11
                        </Text>
                      )}
                    </Flex>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:credit-card" width={15} height={15} />
                      </Box>
                      <Input
                        id="prof-cpf"
                        type="text"
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        value={formData.cpf}
                        onChange={(e) => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                        fontFamily="mono"
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 6 }}>
                    <chakra.label htmlFor="prof-telefone" {...labelStyles}>
                      Telefone / Celular
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:phone" width={15} height={15} />
                      </Box>
                      <Input
                        id="prof-telefone"
                        type="tel"
                        placeholder="(00) 00000-0000"
                        value={formData.telefone}
                        onChange={(e) => setFormData({ ...formData, telefone: maskTelefone(e.target.value) })}
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="prof-email" {...labelStyles}>
                      E-mail {criarUsuario && <Text as="span" color="rose.500">*</Text>}
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                        <Icon icon="lucide:mail" width={15} height={15} />
                      </Box>
                      <Input
                        id="prof-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="profissional@clinica.com.br"
                        textTransform="lowercase"
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>
                </Grid>
              )}

              {/* ETAPA 2: CONSELHO E ESPECIALIDADES */}
              {abaAtiva === 'registro' && (
                <Stack gap={4}>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Flex align="center" justify="space-between" mb={1.5}>
                        <chakra.label htmlFor="prof-conselho" fontSize="xs" fontWeight="medium" color="fg.secondary">
                          Conselho de classe <Text as="span" color="rose.500">*</Text>
                        </chakra.label>
                        <Can permission="conselho:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsConselhoModalOpen(true)}
                            fontSize="xs"
                            fontWeight="semibold"
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline' }}
                          >
                            + Novo
                          </chakra.button>
                        </Can>
                      </Flex>
                      <Select.Root
                        collection={conselhosCollection}
                        value={formData.conselho_id ? [String(formData.conselho_id)] : []}
                        onValueChange={(details) =>
                          setFormData((prev) => ({ ...prev, conselho_id: details.value[0] ?? '' }))
                        }
                        positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect id="prof-conselho" />
                        <Select.Control>
                          <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" cursor="pointer">
                            <Select.ValueText placeholder="Selecione o conselho..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto" className="custom-scrollbar">
                              {conselhosCollection.items.map((item) => (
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
                      <chakra.label htmlFor="prof-registro" {...labelStyles}>
                        Nº do registro <Text as="span" color="rose.500">*</Text>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                          <Icon icon="lucide:hash" width={15} height={15} />
                        </Box>
                        <Input
                          id="prof-registro"
                          type="text"
                          placeholder="Ex.: 123456-SP"
                          value={formData.registro_conselho}
                          onChange={(e) => setFormData({ ...formData, registro_conselho: e.target.value })}
                          fontFamily="mono"
                          {...inputStyles}
                        />
                      </Box>
                    </Box>

                    <Box>
                      <Text {...labelStyles}>
                        Categoria profissional <Text as="span" color="rose.500">*</Text>
                      </Text>
                      <SimpleGrid columns={2} gap={2}>
                        {OPCOES_TIPO.map((op) => {
                          const selecionado = formData.tipo_de_profissional === op.value;
                          return (
                            <chakra.button
                              key={op.value}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({ ...prev, tipo_de_profissional: op.value }))
                              }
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
                              <Icon icon={op.icon} width={14} height={14} />
                              {op.label}
                            </chakra.button>
                          );
                        })}
                      </SimpleGrid>
                    </Box>

                    <Box>
                      <Text {...labelStyles}>
                        Nível de formação <Text as="span" color="rose.500">*</Text>
                      </Text>
                      <SimpleGrid columns={2} gap={2}>
                        {OPCOES_NIVEL.map((op) => {
                          const selecionado = formData.nivel_profissional === op.value;
                          return (
                            <chakra.button
                              key={op.value}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({ ...prev, nivel_profissional: op.value }))
                              }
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
                              <Icon icon={op.icon} width={14} height={14} />
                              {op.label}
                            </chakra.button>
                          );
                        })}
                      </SimpleGrid>
                    </Box>
                  </SimpleGrid>

                  {mostrarEspecialidades && (
                    <Box p={4} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Flex align="center" justify="space-between" gap={2} mb={3} flexWrap="wrap">
                        <HStack gap={2}>
                          <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                            Especialidades
                          </Text>
                          <Badge px={2} py={0.5} rounded="full" fontSize="xs" variant="subtle" colorPalette="brand">
                            {formData.especialidade_ids.length} selecionadas
                          </Badge>
                        </HStack>
                        <Can permission="especialidade:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsEspecialidadeModalOpen(true)}
                            fontSize="xs"
                            fontWeight="semibold"
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline' }}
                          >
                            + Nova especialidade
                          </chakra.button>
                        </Can>
                      </Flex>

                      <Box position="relative" mb={2.5}>
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                          <Icon icon="lucide:search" width={14} height={14} />
                        </Box>
                        <Input
                          value={buscaEsp}
                          onChange={(e) => setBuscaEsp(e.target.value)}
                          placeholder="Filtrar especialidade..."
                          h="36px"
                          pl={9}
                          pr={3}
                          rounded="xl"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          fontSize="xs"
                        />
                      </Box>

                      <Box maxH="170px" overflowY="auto" pr={1} className="custom-scrollbar">
                        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2}>
                          {especialidadesFiltradas.map((esp) => {
                            const checked = formData.especialidade_ids.includes(esp.id);
                            return (
                              <chakra.label
                                key={esp.id}
                                display="flex"
                                alignItems="center"
                                gap={2}
                                p={2.5}
                                rounded="xl"
                                cursor="pointer"
                                borderWidth="1px"
                                transition="all 0.15s ease"
                                bg={checked ? { base: 'brand.50', _dark: 'brand.950/50' } : 'bg.surface'}
                                borderColor={checked ? 'brand.500' : 'border.subtle'}
                              >
                                <Checkbox.Root
                                  colorPalette="brand"
                                  size="sm"
                                  as="span"
                                  checked={Boolean(checked)}
                                  onCheckedChange={() => handleCheckboxChange(esp.id)}
                                >
                                  <Checkbox.HiddenInput />
                                  <Checkbox.Control cursor="pointer" />
                                </Checkbox.Root>
                                <Text fontSize="xs" fontWeight={checked ? 'semibold' : 'normal'} color="fg.primary" truncate>
                                  {esp.nome}
                                </Text>
                              </chakra.label>
                            );
                          })}
                        </SimpleGrid>
                      </Box>
                    </Box>
                  )}
                </Stack>
              )}

              {/* ETAPA 3: ACESSO AO SISTEMA */}
              {abaAtiva === 'acesso' && !profissionalParaEditar && (
                <Can permission="usuario:criar">
                  <Box p={4} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                    <Flex align="center" justify="space-between" gap={3}>
                      <HStack gap={3}>
                        <Flex
                          w={9}
                          h={9}
                          rounded="xl"
                          bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon="lucide:key-round" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                            Criar usuário de acesso agora
                          </Text>
                          <Text fontSize="xs" color="fg.muted">
                            O login usará automaticamente nome, CPF e e-mail informados na etapa 1
                          </Text>
                        </Box>
                      </HStack>
                      <chakra.label display="inline-flex" alignItems="center" gap={2} cursor="pointer" flexShrink={0}>
                        <Checkbox.Root
                          colorPalette="brand"
                          size="sm"
                          as="span"
                          checked={Boolean(criarUsuario)}
                          onCheckedChange={(details) => setCriarUsuario(Boolean(details.checked))}
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control cursor="pointer" />
                        </Checkbox.Root>
                        <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                          Ativar
                        </Text>
                      </chakra.label>
                    </Flex>

                    {criarUsuario && (
                      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4} mt={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
                        <GridItem colSpan={{ base: 1, sm: 2 }}>
                          <chakra.label htmlFor="prof-role" {...labelStyles}>
                            Cargo / Perfil <Text as="span" color="rose.500">*</Text>
                          </chakra.label>
                          <Select.Root
                            collection={rolesCollection}
                            value={roleUsuario ? [String(roleUsuario)] : []}
                            onValueChange={(details) => setRoleUsuario(details.value[0] ?? '')}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect id="prof-role" />
                            <Select.Control>
                              <Select.Trigger h="42px" px={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" fontSize="sm" cursor="pointer">
                                <Select.ValueText placeholder="Selecione o cargo do usuário..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="220px" overflowY="auto" className="custom-scrollbar">
                                  {rolesCollection.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        </GridItem>

                        <Box>
                          <chakra.label htmlFor="prof-senha" {...labelStyles}>
                            Senha <Text as="span" color="rose.500">*</Text>
                          </chakra.label>
                          <Box position="relative">
                            <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                              <Icon icon="lucide:lock" width={15} height={15} />
                            </Box>
                            <Input
                              id="prof-senha"
                              type="password"
                              value={senhaUsuario}
                              onChange={(e) => setSenhaUsuario(e.target.value)}
                              minLength={6}
                              placeholder="Mín. 6 caracteres"
                              {...inputStyles}
                              bg="bg.surface"
                            />
                          </Box>
                        </Box>

                        <Box>
                          <chakra.label htmlFor="prof-confirmar-senha" {...labelStyles}>
                            Confirmar senha <Text as="span" color="rose.500">*</Text>
                          </chakra.label>
                          <Box position="relative">
                            <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                              <Icon icon="lucide:shield-check" width={15} height={15} />
                            </Box>
                            <Input
                              id="prof-confirmar-senha"
                              type="password"
                              value={confirmarSenhaUsuario}
                              onChange={(e) => setConfirmarSenhaUsuario(e.target.value)}
                              minLength={6}
                              placeholder="Repita a senha"
                              {...inputStyles}
                              bg="bg.surface"
                            />
                          </Box>
                        </Box>
                      </SimpleGrid>
                    )}
                  </Box>
                </Can>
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
            {abaAtiva !== 'pessoal' ? (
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
            {abaAtiva !== ultimaAbaId && (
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
              form="profissional-form"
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
              {profissionalParaEditar ? 'Salvar Alterações' : 'Cadastrar Profissional'}
            </Button>
          </HStack>
        </Flex>
      </Flex>

      <ConselhoFormModal
        isOpen={isConselhoModalOpen}
        onClose={() => setIsConselhoModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={210}
        onCreated={(id) => {
          conselhoService.listar(0, 100).then((r) => {
            setConselhos(r.dados || []);
            setFormData((prev) => ({ ...prev, conselho_id: String(id) }));
          });
        }}
      />

      <EspecialidadeFormModal
        isOpen={isEspecialidadeModalOpen}
        onClose={() => setIsEspecialidadeModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={210}
        onCreated={(id) => {
          especialidadeService.listar(0, 100).then((r) => {
            setTodasEspecialidades(r.dados || []);
            setFormData((prev) => ({
              ...prev,
              especialidade_ids: [...prev.especialidade_ids, id],
            }));
          });
        }}
      />
    </Flex>
  );
}
