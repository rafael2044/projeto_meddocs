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
import { useAuth } from '@/contexts/AuthContext';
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
  const { isAdmin } = useAuth();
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
        items: rolesDisponiveis.filter((r) => isAdmin || !['ADMINISTRADOR', 'SUPERADMIN'].includes(r.nome.toUpperCase())).map((r) => ({ value: String(r.id), label: String(r.nome) })),
      }),
    [rolesDisponiveis, isAdmin],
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

  const inputStyles = {
    h: '38px',
    w: 'full',
    pl: 9,
    pr: 3,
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
      zIndex={180}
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
              CORPO CLÍNICO • MEDDOCS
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
              {profissionalParaEditar ? 'Editar Profissional' : 'Novo Profissional'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {profissionalParaEditar
                ? 'Atualize os dados cadastrais, conselho e especialidades'
                : 'Preencha as etapas abaixo para registrar o profissional'}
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
            const num = aba.numero.padStart(2, '0');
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
                gap={1.5}
                py={2.5}
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                textTransform="uppercase"
                whiteSpace="nowrap"
                color={ativa ? swissAccent : swissFgMuted}
                borderBottomWidth="2px"
                borderColor={ativa ? swissAccent : 'transparent'}
                mb="-1px"
                bg="transparent"
                cursor="pointer"
                transition="color 0.15s ease"
                _hover={{ color: ativa ? swissAccent : swissFgPrimary }}
              >
                <span>
                  {num} / {aba.titulo}
                </span>
                {aba.completo && (
                  <Box
                    as="span"
                    display="inline-flex"
                    color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  >
                    <Icon icon="lucide:check" width={12} height={12} />
                  </Box>
                )}
              </chakra.button>
            );
          })}
        </HStack>

        {/* Corpo rolável */}
        <Box p={6} overflowY="auto" flex={1} className="custom-scrollbar">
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
                gap={2.5}
              >
                <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                </Box>
                <Text as="span" fontWeight="medium">{erro}</Text>
              </HStack>
            )}

            <chakra.form id="profissional-form" onSubmit={handleSubmit} noValidate>
              {/* ETAPA 1: DADOS PESSOAIS */}
              {abaAtiva === 'pessoal' && (
                <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="prof-nome" {...labelStyles}>
                      Nome completo <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:user" width={14} height={14} />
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
                      <chakra.label
                        htmlFor="prof-cpf"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        CPF <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      {cpfDigitos > 0 && (
                        <Text
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          fontVariantNumeric="tabular-nums"
                          color={cpfDigitos === 11 ? { base: 'emerald.600', _dark: 'emerald.400' } : swissFgMuted}
                        >
                          {cpfDigitos}/11
                        </Text>
                      )}
                    </Flex>
                    <Box position="relative">
                      <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:credit-card" width={14} height={14} />
                      </Box>
                      <Input
                        id="prof-cpf"
                        type="text"
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        value={formData.cpf}
                        onChange={(e) => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 6 }}>
                    <chakra.label htmlFor="prof-telefone" {...labelStyles}>
                      Telefone / Celular
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:phone" width={14} height={14} />
                      </Box>
                      <Input
                        id="prof-telefone"
                        type="tel"
                        placeholder="(00) 00000-0000"
                        value={formData.telefone}
                        onChange={(e) => setFormData({ ...formData, telefone: maskTelefone(e.target.value) })}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputStyles}
                      />
                    </Box>
                  </GridItem>

                  <GridItem colSpan={{ base: 1, sm: 12 }}>
                    <chakra.label htmlFor="prof-email" {...labelStyles}>
                      E-mail {criarUsuario && <Box as="span" color={swissAccent}>*</Box>}
                    </chakra.label>
                    <Box position="relative">
                      <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                        <Icon icon="lucide:mail" width={14} height={14} />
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
                        <chakra.label
                          htmlFor="prof-conselho"
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.1em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                        >
                          Conselho de classe <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Can permission="conselho:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsConselhoModalOpen(true)}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            textTransform="uppercase"
                            color={swissAccent}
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
                          <Select.Trigger h="38px" px={3} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
                            <Select.ValueText placeholder="Selecione o conselho..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto" className="custom-scrollbar">
                              {conselhosCollection.items.map((item) => (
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
                      <chakra.label htmlFor="prof-registro" {...labelStyles}>
                        Nº do registro <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Box position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                          <Icon icon="lucide:hash" width={14} height={14} />
                        </Box>
                        <Input
                          id="prof-registro"
                          type="text"
                          placeholder="Ex.: 123456-SP"
                          value={formData.registro_conselho}
                          onChange={(e) => setFormData({ ...formData, registro_conselho: e.target.value })}
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          {...inputStyles}
                        />
                      </Box>
                    </Box>

                    <Box>
                      <Text {...labelStyles}>
                        Categoria profissional <Box as="span" color={swissAccent}>*</Box>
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
                              h="38px"
                              px={3}
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={selecionado ? swissAccent : swissBorder}
                              bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : swissSurface}
                              color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : swissFgSecondary}
                              fontSize="xs"
                              fontWeight={selecionado ? '600' : '500'}
                              cursor="pointer"
                              transition="all 0.15s ease"
                              _hover={{ borderColor: selecionado ? swissAccent : swissBorderStrong }}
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
                        Nível de formação <Box as="span" color={swissAccent}>*</Box>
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
                              h="38px"
                              px={3}
                              rounded="sm"
                              borderWidth="1px"
                              borderColor={selecionado ? swissAccent : swissBorder}
                              bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/50' } : swissSurface}
                              color={selecionado ? { base: 'brand.700', _dark: 'brand.300' } : swissFgSecondary}
                              fontSize="xs"
                              fontWeight={selecionado ? '600' : '500'}
                              cursor="pointer"
                              transition="all 0.15s ease"
                              _hover={{ borderColor: selecionado ? swissAccent : swissBorderStrong }}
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
                    <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
                      <Flex align="center" justify="space-between" gap={2} mb={3} flexWrap="wrap">
                        <HStack gap={2}>
                          <Text
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color={swissFgMuted}
                          >
                            Especialidades
                          </Text>
                          <Badge
                            px={2}
                            py={0.5}
                            rounded="sm"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            fontVariantNumeric="tabular-nums"
                            variant="subtle"
                            colorPalette="brand"
                          >
                            {formData.especialidade_ids.length} selecionadas
                          </Badge>
                        </HStack>
                        <Can permission="especialidade:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsEspecialidadeModalOpen(true)}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            textTransform="uppercase"
                            color={swissAccent}
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline' }}
                          >
                            + Nova especialidade
                          </chakra.button>
                        </Can>
                      </Flex>

                      <Box position="relative" mb={2.5}>
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                          <Icon icon="lucide:search" width={14} height={14} />
                        </Box>
                        <Input
                          value={buscaEsp}
                          onChange={(e) => setBuscaEsp(e.target.value)}
                          placeholder="Filtrar especialidade..."
                          h="36px"
                          pl={9}
                          pr={3}
                          rounded="sm"
                          bg={swissSurface}
                          borderColor={swissBorder}
                          fontSize="xs"
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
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
                                rounded="sm"
                                cursor="pointer"
                                borderWidth="1px"
                                transition="all 0.15s ease"
                                bg={checked ? { base: 'brand.50', _dark: 'brand.950/50' } : swissSurface}
                                borderColor={checked ? swissAccent : swissBorder}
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
                                <Text fontSize="xs" fontWeight={checked ? '600' : '400'} color={swissFgPrimary} truncate>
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
                  <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
                    <Flex align="center" justify="space-between" gap={3}>
                      <Box>
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          Criar usuário de acesso agora
                        </Text>
                        <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                          O login usará automaticamente nome, CPF e e-mail informados na etapa 1
                        </Text>
                      </Box>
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
                        <Text
                          as="span"
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.06em"
                          color={swissFgSecondary}
                        >
                          Ativar
                        </Text>
                      </chakra.label>
                    </Flex>

                    {criarUsuario && (
                      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4} mt={4} pt={4} borderTopWidth="1px" borderColor={swissBorder}>
                        <GridItem colSpan={{ base: 1, sm: 2 }}>
                          <chakra.label htmlFor="prof-role" {...labelStyles}>
                            Cargo / Perfil <Box as="span" color={swissAccent}>*</Box>
                          </chakra.label>
                          <Select.Root
                            collection={rolesCollection}
                            value={roleUsuario ? [String(roleUsuario)] : []}
                            onValueChange={(details) => setRoleUsuario(details.value[0] ?? '')}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect id="prof-role" />
                            <Select.Control>
                              <Select.Trigger h="38px" px={3} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} fontSize="sm" cursor="pointer">
                                <Select.ValueText placeholder="Selecione o cargo do usuário..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="220px" overflowY="auto" className="custom-scrollbar">
                                  {rolesCollection.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={swissAccent} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        </GridItem>

                        <Box>
                          <chakra.label htmlFor="prof-senha" {...labelStyles}>
                            Senha <Box as="span" color={swissAccent}>*</Box>
                          </chakra.label>
                          <Box position="relative">
                            <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                              <Icon icon="lucide:lock" width={14} height={14} />
                            </Box>
                            <Input
                              id="prof-senha"
                              type="password"
                              value={senhaUsuario}
                              onChange={(e) => setSenhaUsuario(e.target.value)}
                              minLength={6}
                              placeholder="Mín. 6 caracteres"
                              {...inputStyles}
                              bg={swissSurface}
                            />
                          </Box>
                        </Box>

                        <Box>
                          <chakra.label htmlFor="prof-confirmar-senha" {...labelStyles}>
                            Confirmar senha <Box as="span" color={swissAccent}>*</Box>
                          </chakra.label>
                          <Box position="relative">
                            <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color={swissFgMuted} zIndex={1} display="inline-flex">
                              <Icon icon="lucide:shield-check" width={14} height={14} />
                            </Box>
                            <Input
                              id="prof-confirmar-senha"
                              type="password"
                              value={confirmarSenhaUsuario}
                              onChange={(e) => setConfirmarSenhaUsuario(e.target.value)}
                              minLength={6}
                              placeholder="Repita a senha"
                              {...inputStyles}
                              bg={swissSurface}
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
        >
          <HStack gap={2}>
            {abaAtiva !== 'pessoal' ? (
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
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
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
                variant="outline"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong }}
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
              h="36px"
              px={5}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
            >
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={14} height={14} />
              )}
              {profissionalParaEditar ? 'Salvar alterações' : 'Cadastrar profissional'}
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
