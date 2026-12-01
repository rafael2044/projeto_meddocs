'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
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
        items: [
          { value: '', label: 'Selecione...' },
          ...conselhos.map((c) => ({ value: String(c.id), label: `${c.sigla} - ${c.nome}` })),
        ],
      }),
    [conselhos],
  );

  const tipoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: String(TipoProfissional.MEDICO), label: 'Médico' },
          { value: String(TipoProfissional.NAO_MEDICO), label: 'Não Médico' },
        ],
      }),
    [],
  );

  const nivelCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: String(NivelProfissional.SUPERIOR), label: 'Nível Superior' },
          { value: String(NivelProfissional.TECNICO), label: 'Nível Técnico' },
        ],
      }),
    [],
  );

  const rolesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Selecione...' },
          ...rolesDisponiveis.map((r) => ({ value: String(r.id), label: String(r.nome) })),
        ],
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

  const abas: { id: AbaProfissional; label: string }[] = [
    { id: 'pessoal', label: '1. Dados Pessoais' },
    { id: 'registro', label: '2. Conselho e Especialidades' },
    ...(!profissionalParaEditar ? [{ id: 'acesso' as const, label: '3. Acesso ao Sistema' }] : []),
  ];

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={180}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.55)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xl"
        w="full"
        maxW="3xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
      >
        {/* Cabeçalho */}
        <Flex px={6} py={4} borderBottomWidth="1px" borderColor="border.subtle" justify="space-between" align="center" flexShrink={0}>
          <HStack gap={3}>
            <Flex
              w={9}
              h={9}
              rounded="lg"
              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:stethoscope" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                {profissionalParaEditar ? 'Editar Profissional' : 'Novo Profissional'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Dados pessoais, registro em conselho e especialidades
              </Text>
            </Box>
          </HStack>
          <IconButton type="button" aria-label="Fechar" variant="ghost" size="sm" onClick={onClose} color="fg.muted">
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Abas */}
        <HStack gap={1} px={6} borderBottomWidth="1px" borderColor="border.subtle" bg="bg.subtle" flexShrink={0} overflowX="auto">
          {abas.map((aba) => {
            const ativa = abaAtiva === aba.id;
            return (
              <chakra.button
                key={aba.id}
                type="button"
                onClick={() => setAbaAtiva(aba.id)}
                px={3}
                py={2.5}
                fontSize="xs"
                fontWeight={ativa ? 'semibold' : 'medium'}
                color={ativa ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                borderBottomWidth="2px"
                borderColor={ativa ? 'brand.600' : 'transparent'}
                bg="transparent"
                cursor="pointer"
                whiteSpace="nowrap"
              >
                {aba.label}
              </chakra.button>
            );
          })}
        </HStack>

        {/* Corpo */}
        <Box flex={1} overflowY="auto" p={6}>
          <chakra.form id="profissional-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {erro && (
                <HStack
                  p={3}
                  bg={{ base: 'red.50', _dark: 'rgba(239, 68, 68, 0.14)' }}
                  color={{ base: 'red.700', _dark: 'red.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(239, 68, 68, 0.3)' }}
                  rounded="lg"
                  fontSize="xs"
                  gap={2}
                >
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                  <Text>{erro}</Text>
                </HStack>
              )}

              {abaAtiva === 'pessoal' && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Nome completo *
                    </chakra.label>
                    <Input
                      type="text"
                      placeholder="Ex.: Dr. Carlos Eduardo Mendes"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      required
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </GridItem>

                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      CPF *
                    </chakra.label>
                    <Input
                      type="text"
                      placeholder="000.000.000-00"
                      value={formData.cpf}
                      onChange={(e) => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                      required
                      fontFamily="mono"
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </Box>

                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Telefone / Celular
                    </chakra.label>
                    <Input
                      type="text"
                      placeholder="(00) 00000-0000"
                      value={formData.telefone}
                      onChange={(e) => setFormData({ ...formData, telefone: maskTelefone(e.target.value) })}
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </Box>

                  <GridItem colSpan={{ base: 1, sm: 2 }}>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      E-mail {criarUsuario ? '*' : ''}
                    </chakra.label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required={criarUsuario}
                      placeholder="profissional@clinica.com.br"
                      textTransform="lowercase"
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </GridItem>
                </SimpleGrid>
              )}

              {abaAtiva === 'registro' && (
                <Stack gap={4}>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Flex align="center" justify="space-between" mb={1.5}>
                        <chakra.label fontSize="xs" fontWeight="semibold" color="fg.secondary">
                          Conselho de classe *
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
                        value={[String(formData.conselho_id ?? '')]}
                        onValueChange={(details) =>
                          setFormData((prev) => ({ ...prev, conselho_id: details.value[0] ?? '' }))
                        }
                        positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="40px" rounded="lg" borderColor="border.input" bg="bg.surface" fontSize="sm">
                            <Select.ValueText placeholder="Selecione..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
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
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Nº do registro *
                      </chakra.label>
                      <Input
                        type="text"
                        placeholder="Ex.: 123456-SP"
                        value={formData.registro_conselho}
                        onChange={(e) => setFormData({ ...formData, registro_conselho: e.target.value })}
                        required
                        fontFamily="mono"
                        h="40px"
                        rounded="lg"
                        borderColor="border.input"
                        bg="bg.surface"
                        fontSize="sm"
                      />
                    </Box>

                    <Box>
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Categoria profissional *
                      </chakra.label>
                      <Select.Root
                        collection={tipoCollection}
                        value={[String(formData.tipo_de_profissional ?? '')]}
                        onValueChange={(details) =>
                          setFormData((prev) => ({
                            ...prev,
                            tipo_de_profissional: (details.value[0] || TipoProfissional.NAO_MEDICO) as TipoProfissional,
                          }))
                        }
                        positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="40px" rounded="lg" borderColor="border.input" bg="bg.surface" fontSize="sm">
                            <Select.ValueText placeholder="Selecione..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5}>
                              {tipoCollection.items.map((item) => (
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
                      <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Nível de formação *
                      </chakra.label>
                      <Select.Root
                        collection={nivelCollection}
                        value={[String(formData.nivel_profissional ?? '')]}
                        onValueChange={(details) =>
                          setFormData((prev) => ({
                            ...prev,
                            nivel_profissional: (details.value[0] || NivelProfissional.SUPERIOR) as NivelProfissional,
                          }))
                        }
                        positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger h="40px" rounded="lg" borderColor="border.input" bg="bg.surface" fontSize="sm">
                            <Select.ValueText placeholder="Selecione..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5}>
                              {nivelCollection.items.map((item) => (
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
                  </SimpleGrid>

                  {mostrarEspecialidades && (
                    <Box p={4} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Flex align="center" justify="space-between" gap={2} mb={3} flexWrap="wrap">
                        <HStack gap={2}>
                          <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                            Especialidades
                          </Text>
                          <Badge px={2} py={0.5} rounded="full" fontSize="xs" bg="bg.surface" color="fg.muted">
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

                      <Input
                        value={buscaEsp}
                        onChange={(e) => setBuscaEsp(e.target.value)}
                        placeholder="Filtrar especialidade..."
                        h="34px"
                        mb={2.5}
                        rounded="lg"
                        bg="bg.surface"
                        borderColor="border.input"
                        fontSize="xs"
                      />

                      <Box maxH="180px" overflowY="auto" pr={1}>
                        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2}>
                          {especialidadesFiltradas.map((esp) => {
                            const checked = formData.especialidade_ids.includes(esp.id);
                            return (
                              <chakra.label
                                key={esp.id}
                                display="flex"
                                alignItems="center"
                                gap={2}
                                p={2}
                                rounded="lg"
                                cursor="pointer"
                                borderWidth="1px"
                                bg={checked ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.14)' } : 'bg.surface'}
                                borderColor={checked ? 'brand.400' : 'border.subtle'}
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
                                <Text fontSize="xs" color="fg.primary" truncate>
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

              {abaAtiva === 'acesso' && !profissionalParaEditar && (
                <Can permission="usuario:criar">
                  <Box p={4} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                    <Flex align="center" justify="space-between" gap={3}>
                      <Box>
                        <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                          Criar usuário de acesso agora
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          O login usará automaticamente nome, CPF e e-mail informados na aba 1
                        </Text>
                      </Box>
                      <chakra.label display="inline-flex" alignItems="center" gap={2} cursor="pointer">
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
                          Criar
                        </Text>
                      </chakra.label>
                    </Flex>

                    {criarUsuario && (
                      <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} mt={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
                        <Box>
                          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Cargo / Perfil *
                          </chakra.label>
                          <Select.Root
                            collection={rolesCollection}
                            value={[String(roleUsuario ?? '')]}
                            onValueChange={(details) => setRoleUsuario(details.value[0] ?? '')}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger h="40px" rounded="lg" borderColor="border.input" bg="bg.surface" fontSize="sm">
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="220px" overflowY="auto">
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
                        </Box>

                        <Box>
                          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Senha *
                          </chakra.label>
                          <Input
                            type="password"
                            value={senhaUsuario}
                            onChange={(e) => setSenhaUsuario(e.target.value)}
                            required={criarUsuario}
                            minLength={6}
                            placeholder="Mín. 6 caracteres"
                            h="40px"
                            rounded="lg"
                            borderColor="border.input"
                            bg="bg.surface"
                            fontSize="sm"
                          />
                        </Box>

                        <Box>
                          <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Confirmar senha *
                          </chakra.label>
                          <Input
                            type="password"
                            value={confirmarSenhaUsuario}
                            onChange={(e) => setConfirmarSenhaUsuario(e.target.value)}
                            required={criarUsuario}
                            minLength={6}
                            placeholder="Repita a senha"
                            h="40px"
                            rounded="lg"
                            borderColor="border.input"
                            bg="bg.surface"
                            fontSize="sm"
                          />
                        </Box>
                      </SimpleGrid>
                    )}
                  </Box>
                </Can>
              )}
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé */}
        <Flex px={6} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" align="center" justify="flex-end" gap={2.5} flexShrink={0}>
          <Button type="button" variant="outline" onClick={onClose} h="38px" px={4} rounded="lg" borderColor="border.input" fontSize="xs" color="fg.secondary">
            Cancelar
          </Button>
          <Button
            type="submit"
            form="profissional-form"
            disabled={loading}
            h="38px"
            px={5}
            bg="brand.600"
            color="white"
            rounded="lg"
            fontWeight="semibold"
            fontSize="xs"
            _hover={{ bg: 'brand.700' }}
            gap={1.5}
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={15} height={15} />}
            {profissionalParaEditar ? 'Salvar alterações' : 'Cadastrar profissional'}
          </Button>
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
