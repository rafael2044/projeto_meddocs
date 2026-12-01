'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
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

  const [formData, setFormData] = useState<ProfissionalFormData>(estadoInicial);
  const [todasEspecialidades, setTodasEspecialidades] = useState<Especialidade[]>([]);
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

  const resetarUsuario = () => {
    setCriarUsuario(false);
    setRoleUsuario('');
    setSenhaUsuario('');
    setConfirmarSenhaUsuario('');
  };

  useEffect(() => {
    if (isOpen) {
      conselhoService
        .listar(0, 100)
        .then((r) => setConselhos(r.dados))
        .catch(console.error);
      especialidadeService
        .listar(0, 100)
        .then((r) => setTodasEspecialidades(r.dados))
        .catch(console.error);
      roleService
        .listar(0, 100)
        .then((r) => setRolesDisponiveis(Array.isArray(r) ? r : r.dados || []))
        .catch(console.error);
    }
  }, [isOpen]);

  useEffect(() => {
    setErro('');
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (!name) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (id: number) => {
    setFormData((prev) => {
      const ids = prev.especialidade_ids;
      return {
        ...prev,
        especialidade_ids: ids.includes(id)
          ? ids.filter((espId) => espId !== id)
          : [...ids, id],
      };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.trim().length < 3) return setErro('Nome muito curto.');
    if (!formData.conselho_id) return setErro('Selecione um conselho profissional.');
    if (removerMascara(formData.cpf).length !== 11) return setErro('CPF inválido.');
    if (criarUsuario) {
      if (!formData.email?.trim())
        return setErro('Informe um e-mail do profissional para criar o usuário.');
      if (!roleUsuario) return setErro('Selecione o cargo do usuário.');
      if (senhaUsuario.length < 6 || senhaUsuario.length > 72)
        return setErro('A senha deve ter entre 6 e 72 caracteres.');
      if (senhaUsuario !== confirmarSenhaUsuario)
        return setErro('A confirmação de senha não confere.');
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
        usuario: criarUsuario
          ? { role_id: Number(roleUsuario), password: senhaUsuario }
          : undefined,
      };

      if (profissionalParaEditar) {
        await profissionalService.atualizar(profissionalParaEditar.id, payload);
        toast.success('Profissional atualizado!');
        onSuccess();
        onClose();
      } else {
        await profissionalService.criar(payload);
        toast.success(
          criarUsuario ? 'Profissional e usuário cadastrados!' : 'Profissional cadastrado!'
        );
        onSuccess();
        setFormData(estadoInicial);
        resetarUsuario();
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
    w: 'full',
    pl: 10,
    pr: 3.5,
    py: 2.5,
    fontSize: 'sm',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.surface',
    color: 'fg.primary',
    _focus: { borderColor: 'blue.500' },
  } as const;

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'semibold',
    color: 'fg.secondary',
    mb: 1.5,
  } as const;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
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
        maxW="3xl"
        overflow="hidden"
        direction="column"
        maxH="92vh"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="healthicons:doctor-outline-24px" width={24} height={24} />
            </Flex>
            <Box>
              <HStack gap={2}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {profissionalParaEditar ? 'Editar Profissional' : 'Novo Profissional'}
                </Heading>
                <Badge
                  display={{ base: 'none', sm: 'inline-flex' }}
                  px={2}
                  py={0.5}
                  rounded="md"
                  fontSize="2xs"
                  fontWeight="semibold"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  textTransform="none"
                >
                  {profissionalParaEditar ? `ID #${profissionalParaEditar.id}` : 'Corpo Clínico'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Preencha os dados profissionais, registro de conselho e especialidades de atuação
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
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box p={6} overflowY="auto" flex={1}>
          <Stack gap={6}>
            {erro && (
              <HStack
                p={3.5}
                bg={{ base: 'rose.50', _dark: 'rgba(76, 5, 25, 0.4)' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                gap={2.5}
              >
                <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </HStack>
            )}

            <chakra.form id="profissional-form" onSubmit={handleSubmit}>
              <Stack gap={6}>
                {/* 1. INFORMAÇÕES PESSOAIS */}
                <Box
                  p={5}
                  rounded="2xl"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Stack gap={4}>
                    <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:user" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          1. Informações Pessoais e Contato
                        </Heading>
                        <Text fontSize="2xs" color="fg.muted">
                          Dados básicos de identificação do profissional de saúde
                        </Text>
                      </Box>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <Text as="label" {...labelStyles}>
                          Nome Completo <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:user" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="nome"
                            placeholder="Ex.: Dr. Carlos Eduardo Mendes"
                            value={formData.nome}
                            onChange={handleChange}
                            required
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>

                      <Box>
                        <Text as="label" {...labelStyles}>
                          CPF <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:fingerprint" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="cpf"
                            placeholder="000.000.000-00"
                            value={formData.cpf}
                            onChange={(e) => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                            required
                            fontFamily="mono"
                            {...inputStyles}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <Text as="label" {...labelStyles}>
                          Telefone / Celular
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:phone" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="telefone"
                            placeholder="(00) 00000-0000"
                            value={formData.telefone}
                            onChange={(e) =>
                              setFormData({ ...formData, telefone: maskTelefone(e.target.value) })
                            }
                            {...inputStyles}
                          />
                        </Box>
                      </Box>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <Text as="label" {...labelStyles}>
                          E-mail {criarUsuario && <Text as="span" color="rose.500">*</Text>}
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:mail" width={16} height={16} />
                          </Box>
                          <Input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required={criarUsuario}
                            placeholder="profissional@clinica.com.br"
                            textTransform="lowercase"
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>
                    </SimpleGrid>
                  </Stack>
                </Box>

                {/* 2. REGISTRO E CATEGORIA */}
                <Box
                  p={5}
                  rounded="2xl"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Stack gap={4}>
                    <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:award" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          2. Registro em Conselho e Categoria
                        </Heading>
                        <Text fontSize="2xs" color="fg.muted">
                          Vínculo com conselho de classe (CRM, COREN, etc.) e nível de formação
                        </Text>
                      </Box>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <Flex align="center" justify="space-between" mb={1.5}>
                          <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                            Conselho de Classe <Text as="span" color="rose.500">*</Text>
                          </Text>
                          <Can permission="conselho:criar">
                            <chakra.button
                              type="button"
                              onClick={() => setIsConselhoModalOpen(true)}
                              display="inline-flex"
                              alignItems="center"
                              gap={1}
                              fontSize="xs"
                              fontWeight="semibold"
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              _hover={{ textDecoration: 'underline' }}
                              cursor="pointer"
                            >
                              <Icon icon="lucide:plus-circle" width={14} height={14} />
                              Novo Conselho
                            </chakra.button>
                          </Can>
                        </Flex>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:building-2" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col1 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...conselhos.map((c) => ({ value: String(c.id), label: `${c.sigla}- ${c.nome}` }))] });
                            return (
                              <Select.Root collection={_col1} value={[String((formData.conselho_id) ?? '')]} onValueChange={(details) => (handleChange)({ target: { value: details.value[0] ?? '', name: "conselho_id" }, currentTarget: { value: details.value[0] ?? '', name: "conselho_id" } } as never)} name="conselho_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                                    <Select.ValueText placeholder="Selecione..." truncate />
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
                      </Box>

                      <Box>
                        <Text as="label" {...labelStyles}>
                          Nº do Registro <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:hash" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="registro_conselho"
                            placeholder="Ex.: 123456-SP"
                            value={formData.registro_conselho}
                            onChange={handleChange}
                            required
                            fontFamily="mono"
                            {...inputStyles}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <Text as="label" {...labelStyles}>
                          Categoria Profissional <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:stethoscope" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col2 = createListCollection({ items: [{ value: String(TipoProfissional.MEDICO), label: "Médico" }, { value: String(TipoProfissional.NAO_MEDICO), label: "Não Médico" }] });
                            return (
                              <Select.Root collection={_col2} value={String((formData.tipo_de_profissional) ?? '') !== '' ? [String(formData.tipo_de_profissional)] : []} onValueChange={(details) => (handleChange)({ target: { value: details.value[0] ?? '', name: "tipo_de_profissional" }, currentTarget: { value: details.value[0] ?? '', name: "tipo_de_profissional" } } as never)} name="tipo_de_profissional" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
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
                        <Text as="label" {...labelStyles}>
                          Nível de Formação <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:graduation-cap" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col3 = createListCollection({ items: [{ value: String(NivelProfissional.SUPERIOR), label: "Nível Superior" }, { value: String(NivelProfissional.TECNICO), label: "Nível Técnico" }] });
                            return (
                              <Select.Root collection={_col3} value={String((formData.nivel_profissional) ?? '') !== '' ? [String(formData.nivel_profissional)] : []} onValueChange={(details) => (handleChange)({ target: { value: details.value[0] ?? '', name: "nivel_profissional" }, currentTarget: { value: details.value[0] ?? '', name: "nivel_profissional" } } as never)} name="nivel_profissional" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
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
                </Box>

                {/* 3. ESPECIALIDADES */}
                {mostrarEspecialidades && (
                  <Box
                    p={5}
                    rounded="2xl"
                    bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Stack gap={4}>
                      <Flex
                        align="center"
                        justify="space-between"
                        pb={2}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                      >
                        <HStack gap={2.5}>
                          <Flex
                            w={7}
                            h={7}
                            rounded="lg"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                          >
                            <Icon icon="lucide:layers" width={16} height={16} />
                          </Flex>
                          <Box>
                            <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                              3. Especialidades de Atuação
                            </Heading>
                            <Text fontSize="2xs" color="fg.muted">
                              Selecione uma ou mais especialidades atendidas pelo profissional
                            </Text>
                          </Box>
                        </HStack>
                        <Can permission="especialidade:criar">
                          <chakra.button
                            type="button"
                            onClick={() => setIsEspecialidadeModalOpen(true)}
                            display="inline-flex"
                            alignItems="center"
                            gap={1}
                            fontSize="xs"
                            fontWeight="semibold"
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            _hover={{ textDecoration: 'underline' }}
                            cursor="pointer"
                          >
                            <Icon icon="lucide:plus-circle" width={14} height={14} />
                            Nova Especialidade
                          </chakra.button>
                        </Can>
                      </Flex>

                      <Box
                        p={3}
                        bg="bg.surface"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        maxH="12rem"
                        overflowY="auto"
                      >
                        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2}>
                          {todasEspecialidades.map((esp) => {
                            const checked = formData.especialidade_ids.includes(esp.id);
                            return (
                              <chakra.label
                                key={esp.id}
                                display="flex"
                                alignItems="center"
                                gap={2.5}
                                p={2.5}
                                rounded="xl"
                                cursor="pointer"
                                borderWidth="1px"
                                transition="all 0.15s"
                                bg={
                                  checked
                                    ? { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' }
                                    : 'transparent'
                                }
                                borderColor={
                                  checked
                                    ? { base: 'blue.200', _dark: 'blue.800' }
                                    : 'transparent'
                                }
                                color={
                                  checked
                                    ? { base: 'blue.700', _dark: 'blue.300' }
                                    : 'fg.secondary'
                                }
                                fontWeight={checked ? 'semibold' : 'normal'}
                                _hover={
                                  checked
                                    ? undefined
                                    : { bg: { base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' } }
                                }
                              >
                                <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(checked)} onCheckedChange={() => handleCheckboxChange(esp.id)}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                                <Text as="span" fontSize="xs" truncate>
                                  {esp.nome}
                                </Text>
                              </chakra.label>
                            );
                          })}
                        </SimpleGrid>
                      </Box>
                    </Stack>
                  </Box>
                )}

                {/* 4. USUÁRIO DE ACESSO */}
                {!profissionalParaEditar && (
                  <Can permission="usuario:criar">
                    <Box
                      p={5}
                      rounded="2xl"
                      bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                      borderWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Stack gap={4}>
                        <Flex align="center" justify="space-between" gap={3}>
                          <HStack gap={2.5}>
                            <Flex
                              w={7}
                              h={7}
                              rounded="lg"
                              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              align="center"
                              justify="center"
                            >
                              <Icon icon="lucide:key-round" width={16} height={16} />
                            </Flex>
                            <Box>
                              <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                                4. Credenciais de Acesso ao Sistema
                              </Heading>
                              <Text fontSize="2xs" color="fg.muted">
                                Opcionalmente, crie uma conta de acesso imediato para este profissional
                              </Text>
                            </Box>
                          </HStack>

                          <chakra.label
                            display="inline-flex"
                            alignItems="center"
                            gap={2}
                            cursor="pointer"
                            flexShrink={0}
                          >
                            <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(criarUsuario)} onCheckedChange={(details) => setCriarUsuario(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                            <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                              Criar usuário
                            </Text>
                          </chakra.label>
                        </Flex>

                        {criarUsuario && (
                          <Stack gap={4} pt={3} borderTopWidth="1px" borderColor="border.subtle">
                            <HStack
                              p={3}
                              rounded="xl"
                              bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                              borderWidth="1px"
                              borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
                              fontSize="xs"
                              color={{ base: 'blue.700', _dark: 'blue.300' }}
                              gap={2}
                            >
                              <Box flexShrink={0} display="inline-flex">
                                <Icon icon="lucide:info" width={16} height={16} />
                              </Box>
                              <Text as="span">
                                O login será vinculado automaticamente ao nome, CPF e e-mail informados acima.
                              </Text>
                            </HStack>

                            <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
                              <Box>
                                <Text as="label" {...labelStyles}>
                                  Cargo / Perfil <Text as="span" color="rose.500">*</Text>
                                </Text>
                                <Box position="relative">
                                  <Box
                                    position="absolute"
                                    left={3.5}
                                    top="50%"
                                    transform="translateY(-50%)"
                                    pointerEvents="none"
                                    color="fg.muted"
                                    zIndex={1}
                                    display="inline-flex"
                                  >
                                    <Icon icon="lucide:shield" width={16} height={16} />
                                  </Box>
                                  {(() => {
                                    const _col4 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...rolesDisponiveis.map((r) => ({ value: String(r.id), label: String(r.nome) }))] });
                                    return (
                                      <Select.Root collection={_col4} value={[String((roleUsuario) ?? '')]} onValueChange={(details) => setRoleUsuario((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                        <Select.HiddenSelect />
                                        <Select.Control>
                                          <Select.Trigger aria-required={criarUsuario ? 'true' : undefined} pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                                            <Select.ValueText placeholder="Selecione..." truncate />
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
                                <Text as="label" {...labelStyles}>
                                  Senha <Text as="span" color="rose.500">*</Text>
                                </Text>
                                <Box position="relative">
                                  <Box
                                    position="absolute"
                                    left={3.5}
                                    top="50%"
                                    transform="translateY(-50%)"
                                    pointerEvents="none"
                                    color="fg.muted"
                                    zIndex={1}
                                    display="inline-flex"
                                  >
                                    <Icon icon="lucide:lock" width={16} height={16} />
                                  </Box>
                                  <Input
                                    type="password"
                                    value={senhaUsuario}
                                    onChange={(e) => setSenhaUsuario(e.target.value)}
                                    required={criarUsuario}
                                    minLength={6}
                                    placeholder="Mín. 6 caracteres"
                                    {...inputStyles}
                                  />
                                </Box>
                              </Box>

                              <Box>
                                <Text as="label" {...labelStyles}>
                                  Confirmar Senha <Text as="span" color="rose.500">*</Text>
                                </Text>
                                <Box position="relative">
                                  <Box
                                    position="absolute"
                                    left={3.5}
                                    top="50%"
                                    transform="translateY(-50%)"
                                    pointerEvents="none"
                                    color="fg.muted"
                                    zIndex={1}
                                    display="inline-flex"
                                  >
                                    <Icon icon="lucide:lock-keyhole" width={16} height={16} />
                                  </Box>
                                  <Input
                                    type="password"
                                    value={confirmarSenhaUsuario}
                                    onChange={(e) => setConfirmarSenhaUsuario(e.target.value)}
                                    required={criarUsuario}
                                    minLength={6}
                                    placeholder="Repita a senha"
                                    {...inputStyles}
                                  />
                                </Box>
                              </Box>
                            </SimpleGrid>
                          </Stack>
                        )}
                      </Stack>
                    </Box>
                  </Can>
                )}
              </Stack>
            </chakra.form>
          </Stack>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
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
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="profissional-form"
            disabled={loading}
            px={6}
            py={2.5}
            h="auto"
            bg="blue.600"
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="md"
            _hover={{ bg: 'blue.700' }}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {profissionalParaEditar ? 'Salvar Alterações' : 'Cadastrar Profissional'}
          </Button>
        </Flex>
      </Flex>

      <ConselhoFormModal
        isOpen={isConselhoModalOpen}
        onClose={() => setIsConselhoModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={110}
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
        zIndex={110}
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
