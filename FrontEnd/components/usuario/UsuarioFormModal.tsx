'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { usuarioService } from '@/services/usuarioService';
import { profissionalService } from '@/services/profissionalService';
import { roleService } from '@/services/roleService';
import { Usuario, Role } from '@/types/accounts/auth';
import { useAuth } from '@/contexts/AuthContext';
import { Profissional } from '@/types/accounts/profissional';
import { maskCPF, removerMascara } from '@/utils/masks';
import { getApiErrorMessage } from '@/utils/apiError';

interface UsuarioFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  usuarioParaEditar?: Usuario | null;
}

export function UsuarioFormModal(props: UsuarioFormModalProps) {
  if (!props.isOpen) return null;
  return <UsuarioFormDialog key={props.usuarioParaEditar?.id || 'novo'} {...props} />;
}

function UsuarioFormDialog({ onClose, onSuccess, usuarioParaEditar }: UsuarioFormModalProps) {
  const { user } = useAuth();
  const isAdmin = user?.role_nome === 'ADMINISTRADOR';
  const estadoInicialForm = {
    nome: '',
    cpf: '',
    email: '',
    role_id: '',
    ativo: true,
    password: '',
    profissional_id: null as number | null,
  };

  const [formData, setFormData] = useState(() =>
    usuarioParaEditar
      ? {
          nome: usuarioParaEditar.nome,
          cpf: maskCPF(usuarioParaEditar.cpf || ''),
          email: usuarioParaEditar.email || '',
          role_id: String(usuarioParaEditar.role_id || usuarioParaEditar.role?.id || ''),
          ativo: usuarioParaEditar.ativo,
          password: '',
          profissional_id: usuarioParaEditar.profissional_id || null,
        }
      : estadoInicialForm
  );

  const [vincularProfissional, setVincularProfissional] = useState(
    !!usuarioParaEditar?.profissional_id
  );

  const [cpfBusca, setCpfBusca] = useState(usuarioParaEditar?.profissional?.cpf || '');
  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome'>('cpf');
  const [profissionalEncontrado, setProfissionalEncontrado] = useState<Profissional | null>(
    usuarioParaEditar?.profissional || null
  );
  const [resultadosBusca, setResultadosBusca] = useState<Profissional[]>([]);
  const [buscandoProfissional, setBuscandoProfissional] = useState(false);

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [rolesDisponiveis, setRolesDisponiveis] = useState<Role[]>([]);
  const [carregandoRoles, setCarregandoRoles] = useState(true);

  const resetarFormulario = () => {
    setFormData(estadoInicialForm);
    setVincularProfissional(false);
    setCpfBusca('');
    setTipoBusca('cpf');
    setProfissionalEncontrado(null);
    setResultadosBusca([]);
    setErro('');
  };

  useEffect(() => {
    let cancelled = false;
    roleService
      .listar(0, 100)
      .then((result) => {
        if (!cancelled)
          setRolesDisponiveis(Array.isArray(result) ? result : result.dados || []);
      })
      .catch(() => {
        if (!cancelled) toast.error('Erro ao carregar lista de cargos.');
      })
      .finally(() => {
        if (!cancelled) setCarregandoRoles(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTermoBuscaChange = (val: string) => {
    if (tipoBusca === 'cpf') setCpfBusca(maskCPF(val));
    else setCpfBusca(val);
  };

  const buscarMedico = async () => {
    if (!cpfBusca.trim()) {
      setErro('Digite um termo para busca.');
      return;
    }
    if (tipoBusca === 'cpf' && removerMascara(cpfBusca).length !== 11) {
      setErro('Digite um CPF válido com 11 números.');
      return;
    }

    setErro('');
    setBuscandoProfissional(true);
    setResultadosBusca([]);
    setProfissionalEncontrado(null);

    try {
      if (tipoBusca === 'cpf') {
        const profissional = await profissionalService.buscarPorCpf(removerMascara(cpfBusca));
        setProfissionalEncontrado(profissional);
        setFormData((prev) => ({ ...prev, profissional_id: profissional.id }));
      } else {
        const resposta = await profissionalService.listar(0, 50, cpfBusca);
        if (resposta.dados.length === 0) {
          setErro('Nenhum profissional encontrado.');
        } else if (resposta.dados.length === 1) {
          setProfissionalEncontrado(resposta.dados[0]);
          setFormData((prev) => ({ ...prev, profissional_id: resposta.dados[0].id }));
        } else {
          setResultadosBusca(resposta.dados);
        }
      }
    } catch {
      setProfissionalEncontrado(null);
      setFormData((prev) => ({ ...prev, profissional_id: null }));
      setErro('Profissional não encontrado na base de dados.');
    } finally {
      setBuscandoProfissional(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!formData.role_id) {
      setErro('Selecione um Nível de Acesso (Cargo).');
      return;
    }
    if (vincularProfissional && !formData.profissional_id) {
      setErro('É obrigatório buscar e vincular um Profissional.');
      return;
    }
    if (formData.nome.trim().length < 2 || formData.nome.trim().length > 150) {
      setErro('O nome deve ter entre 2 e 150 caracteres.');
      return;
    }
    const cpf = removerMascara(formData.cpf);
    const email = formData.email.trim().toLowerCase();
    if (cpf.length !== 11 || !email) {
      setErro(
        usuarioParaEditar && !isAdmin
          ? 'CPF e e-mail são obrigatórios. Solicite a atualização do cadastro a um ADMINISTRADOR.'
          : 'Informe um CPF com 11 dígitos e um e-mail.'
      );
      return;
    }
    if (formData.password && (formData.password.length < 6 || formData.password.length > 72)) {
      setErro('A senha deve ter entre 6 e 72 caracteres.');
      return;
    }

    setErro('');
    setLoading(true);

    try {
      const dadosParaEnvio: {
        nome: string;
        cpf?: string;
        email?: string;
        password?: string;
        role_id: number;
        ativo: boolean;
        profissional_id: number | null;
      } = {
        ...formData,
        nome: formData.nome.trim(),
        cpf,
        email,
        role_id: Number(formData.role_id),
      };

      if (!vincularProfissional) {
        dadosParaEnvio.profissional_id = null;
      }

      if (usuarioParaEditar && !isAdmin) {
        delete dadosParaEnvio.cpf;
        delete dadosParaEnvio.email;
      }
      if (usuarioParaEditar && !dadosParaEnvio.password) {
        delete dadosParaEnvio.password;
      }

      if (usuarioParaEditar) {
        await usuarioService.atualizar(usuarioParaEditar.id, dadosParaEnvio);
        toast.success('Os dados do usuário foram atualizados.');
        onSuccess();
        onClose();
      } else {
        await usuarioService.criar({
          ...dadosParaEnvio,
          cpf: dadosParaEnvio.cpf!,
          email: dadosParaEnvio.email!,
          password: dadosParaEnvio.password!,
        });
        toast.success('O novo usuário foi cadastrado.');
        onSuccess();
        resetarFormulario();
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao cadastrar/atualizar usuário.'));
    } finally {
      setLoading(false);
    }
  };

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
      borderColor: 'blue.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
      outline: 'none',
    },
    _disabled: { opacity: 0.6 },
  };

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
        maxW="2xl"
        direction="column"
        overflow="hidden"
        maxH="92vh"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Flex align="center" gap={3.5}>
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
              <Icon icon="material-symbols:account-circle" width={24} height={24} />
            </Flex>
            <Box>
              <HStack gap={2}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {usuarioParaEditar ? 'Editar Usuário' : 'Novo Usuário'}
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
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                >
                  {usuarioParaEditar ? `ID #${usuarioParaEditar.id}` : 'Gestão de Acessos'}
                </Box>
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Configure as credenciais de login, cargo e vínculo profissional
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            p={2}
            h="auto"
            minW="auto"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <VStack align="stretch" p={6} overflowY="auto" flex={1} gap={6}>
          {erro && (
            <HStack
              p={3.5}
              bg={{ base: '#fff1f2', _dark: 'rgba(76, 5, 25, 0.4)' }}
              color={{ base: '#be123c', _dark: '#fda4af' }}
              borderWidth="1px"
              borderColor={{ base: '#fecdd3', _dark: 'rgba(159, 18, 57, 0.6)' }}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              gap={2.5}
            >
              <Box as="span" color={{ base: '#e11d48', _dark: '#fb7185' }} flexShrink={0} display="inline-flex">
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <span>{erro}</span>
            </HStack>
          )}

          <chakra.form
            id="usuario-form"
            onSubmit={handleSubmit}
            display="flex"
            flexDirection="column"
            gap={6}
          >
            {/* SEÇÃO 1: CREDENCIAIS DE ACESSO */}
            <VStack
              align="stretch"
              p={5}
              rounded="2xl"
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
              borderWidth="1px"
              borderColor="border.subtle"
              gap={4}
            >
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
                  <Icon icon="lucide:key-round" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    1. Credenciais de Acesso e Cargo
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Identificação do usuário e nível de permissão base
                  </Text>
                </Box>
              </HStack>

              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Nome Completo{' '}
                    <Box as="span" color="#f43f5e">
                      *
                    </Box>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:user" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      required
                      placeholder="Nome completo do colaborador"
                      {...inputBaseProps}
                    />
                  </Box>
                </Box>

                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    {usuarioParaEditar ? 'Senha' : 'Senha temporária'}{' '}
                    {usuarioParaEditar ? (
                      <Box as="span" color="fg.muted" fontWeight="normal">
                        (altere em Minha conta)
                      </Box>
                    ) : (
                      <Box as="span" color="#f43f5e">
                        *
                      </Box>
                    )}
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:lock" width={16} height={16} />
                    </Box>
                    <Input
                      type="password"
                      value={formData.password}
                      disabled={!!usuarioParaEditar}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required={!usuarioParaEditar}
                      placeholder={usuarioParaEditar ? '••••••••' : 'Mínimo 6 caracteres'}
                      {...inputBaseProps}
                    />
                  </Box>
                </Box>

                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    CPF{' '}
                    <Box as="span" color="#f43f5e">
                      *
                    </Box>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:fingerprint" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={formData.cpf}
                      onChange={(event) =>
                        setFormData({ ...formData, cpf: maskCPF(event.target.value) })
                      }
                      required
                      disabled={!!usuarioParaEditar && !isAdmin}
                      maxLength={14}
                      placeholder="000.000.000-00"
                      fontFamily="mono"
                      {...inputBaseProps}
                    />
                  </Box>
                </Box>

                <Box>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    E-mail{' '}
                    <Box as="span" color="#f43f5e">
                      *
                    </Box>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:mail" width={16} height={16} />
                    </Box>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(event) =>
                        setFormData({ ...formData, email: event.target.value })
                      }
                      required
                      disabled={!!usuarioParaEditar && !isAdmin}
                      placeholder="usuario@clinica.com.br"
                      textTransform="lowercase"
                      {...inputBaseProps}
                    />
                  </Box>
                </Box>

                <Box gridColumn={{ sm: 'span 2' }}>
                  <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Nível de Acesso (Cargo){' '}
                    <Box as="span" color="#f43f5e">
                      *
                    </Box>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:shield" width={16} height={16} />
                    </Box>
                    {(() => {
                      const _col1 = createListCollection({ items: [...rolesDisponiveis.map((r) => ({ value: String(r.id), label: String(r.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={String((formData.role_id) ?? '') !== '' ? [String(formData.role_id)] : []} onValueChange={(details) => setFormData({ ...formData, role_id: (details.value[0] ?? '') })} disabled={carregandoRoles} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" _focus={{
                          borderColor: 'blue.500',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          outline: 'none',
                        }} _disabled={{ opacity: 0.6 }}>
                              <Select.ValueText placeholder={String(carregandoRoles ? 'Carregando cargos...' : 'Selecione um cargo...')} truncate />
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
              </SimpleGrid>
            </VStack>

            {/* SEÇÃO 2: VÍNCULO PROFISSIONAL */}
            <VStack
              align="stretch"
              p={5}
              rounded="2xl"
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
              borderWidth="1px"
              borderColor="border.subtle"
              gap={4}
            >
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
                    <Icon icon="lucide:stethoscope" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      2. Vínculo com Profissional Assistencial
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Ative caso este usuário seja médico, enfermeiro ou profissional clínico
                    </Text>
                  </Box>
                </HStack>

                <chakra.label display="inline-flex" alignItems="center" gap={2} cursor="pointer">
                  <Checkbox.Root ids={{ hiddenInput: 'vincular-profissional-checkbox' }} colorPalette="brand" size="sm" as="span" checked={Boolean(vincularProfissional)} onCheckedChange={(details) => setVincularProfissional(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Vincular
                  </Text>
                </chakra.label>
              </Flex>

              {vincularProfissional && (
                <VStack align="stretch" pt={3} borderTopWidth="1px" borderColor="border.subtle" gap={3}>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                  >
                    Buscar e Vincular Profissional{' '}
                    <Box as="span" color="#f43f5e">
                      *
                    </Box>
                  </chakra.label>

                  {!profissionalEncontrado ? (
                    <>
                      <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5}>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: "cpf", label: "Por CPF" }, { value: "nome", label: "Por Nome" }] });
                          return (
                            <Select.Root collection={_col2} value={String((tipoBusca) ?? '') !== '' ? [String(tipoBusca)] : []} onValueChange={(details) => {
                              setTipoBusca((details.value[0] ?? '') === 'nome' ? 'nome' : 'cpf');
                              setCpfBusca('');
                              setResultadosBusca([]);
                            }} w={{ base: 'full', sm: '9rem' }} flexShrink={0} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger px={3.5} py={2.5} h="auto" borderWidth="1px" borderColor="border.subtle" rounded="xl" color="fg.primary" bg="bg.surface" fontWeight="medium" fontSize="xs" cursor="pointer" _focus={{
                              borderColor: 'blue.500',
                              boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                              outline: 'none',
                            }}>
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

                        <Flex flex={1} gap={2}>
                          <Input
                            type="text"
                            value={cpfBusca}
                            onChange={(e) => handleTermoBuscaChange(e.target.value)}
                            placeholder={`Digite o ${tipoBusca.toUpperCase()} do profissional...`}
                            onKeyDown={(e) =>
                              e.key === 'Enter' && (e.preventDefault(), buscarMedico())
                            }
                            flex={1}
                            px={3.5}
                            py={2.5}
                            h="auto"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            rounded="xl"
                            color="fg.primary"
                            bg="bg.surface"
                            fontSize="sm"
                            _focus={{
                              borderColor: 'blue.500',
                              boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                              outline: 'none',
                            }}
                          />
                          <Button
                            type="button"
                            onClick={buscarMedico}
                            disabled={buscandoProfissional || !cpfBusca}
                            px={4}
                            py={2.5}
                            h="auto"
                            bg={{ base: '#0f172a', _dark: '#1e293b' }}
                            _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
                            color="white"
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                            gap={1.5}
                            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                          >
                            {buscandoProfissional ? (
                              <Spinner size="xs" color="white" />
                            ) : (
                              <Icon icon="lucide:search" width={16} height={16} />
                            )}
                            Buscar
                          </Button>
                        </Flex>
                      </Flex>

                      {resultadosBusca.length > 0 && (
                        <Box
                          mt={3}
                          borderWidth="1px"
                          borderColor="border.subtle"
                          rounded="xl"
                          overflow="hidden"
                          bg="bg.surface"
                          maxH="13rem"
                          overflowY="auto"
                        >
                          <Box
                            px={3.5}
                            py={2}
                            bg="bg.subtle"
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.muted"
                            borderBottomWidth="1px"
                            borderColor="border.subtle"
                          >
                            Selecione o profissional ({resultadosBusca.length} encontrados):
                          </Box>
                          <chakra.ul listStyleType="none" m={0} p={0}>
                            {resultadosBusca.map((p, index) => (
                              <chakra.li
                                key={p.id}
                                onClick={() => {
                                  setProfissionalEncontrado(p);
                                  setFormData((prev) => ({ ...prev, profissional_id: p.id }));
                                  setResultadosBusca([]);
                                }}
                                w="full"
                                px={4}
                                py={3}
                                textAlign="left"
                                borderTopWidth={index > 0 ? '1px' : 0}
                                borderColor="border.subtle"
                                _hover={{
                                  bg: { base: 'rgba(239, 246, 255, 0.5)', _dark: '#1e293b' },
                                }}
                                cursor="pointer"
                                transition="background-color 0.15s ease"
                              >
                                <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                                  Dr(a). {p.nome}
                                </Text>
                                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                                  CPF: {maskCPF(p.cpf)} • Registro: {p.registro_conselho || 'N/A'}
                                </Text>
                              </chakra.li>
                            ))}
                          </chakra.ul>
                        </Box>
                      )}
                    </>
                  ) : (
                    <Flex
                      p={3.5}
                      bg={{ base: '#ecfdf5', _dark: 'rgba(2, 44, 34, 0.3)' }}
                      borderWidth="1px"
                      borderColor={{ base: '#a7f3d0', _dark: 'rgba(6, 95, 70, 0.6)' }}
                      rounded="xl"
                      align="center"
                      justify="space-between"
                      gap={3}
                      color={{ base: '#065f46', _dark: '#6ee7b7' }}
                    >
                      <Flex align="center" gap={3} flex={1} minW={0}>
                        <Flex
                          w={9}
                          h={9}
                          rounded="xl"
                          bg={{ base: '#d1fae5', _dark: 'rgba(6, 78, 59, 0.5)' }}
                          align="center"
                          justify="center"
                          color={{ base: '#059669', _dark: '#34d399' }}
                          flexShrink={0}
                        >
                          <Icon icon="lucide:user-check" width={20} height={20} />
                        </Flex>
                        <Box flex={1} minW={0}>
                          <Text fontWeight="bold" fontSize="sm" truncate>
                            Dr(a). {profissionalEncontrado.nome}
                          </Text>
                          <Text fontSize="xs" opacity={0.8} truncate>
                            Registro: {profissionalEncontrado.registro_conselho || 'N/A'}
                          </Text>
                        </Box>
                      </Flex>
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setProfissionalEncontrado(null);
                          setFormData((prev) => ({ ...prev, profissional_id: null }));
                          setCpfBusca('');
                        }}
                        fontSize="xs"
                        fontWeight="semibold"
                        color={{ base: '#047857', _dark: '#6ee7b7' }}
                        _hover={{ bg: { base: '#d1fae5', _dark: 'rgba(6, 78, 59, 0.5)' } }}
                        px={3}
                        py={1.5}
                        h="auto"
                        rounded="lg"
                        flexShrink={0}
                      >
                        Trocar
                      </Button>
                    </Flex>
                  )}
                </VStack>
              )}
            </VStack>

            {/* SEÇÃO 3: STATUS DA CONTA */}
            <Flex
              p={4}
              rounded="2xl"
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
              borderWidth="1px"
              borderColor="border.subtle"
              align="center"
              justify="space-between"
              gap={4}
            >
              <Flex align="center" gap={3}>
                <Flex
                  w={8}
                  h={8}
                  rounded="lg"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon icon="lucide:power" width={16} height={16} />
                </Flex>
                <Box>
                  <chakra.label
                    htmlFor="ativo-checkbox"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.primary"
                    cursor="pointer"
                    display="block"
                  >
                    Permitir acesso ao sistema (Usuário Ativo)
                  </chakra.label>
                  <Text fontSize="11px" color="fg.muted">
                    Desative para bloquear temporariamente o login deste usuário
                  </Text>
                </Box>
              </Flex>

              <Checkbox.Root ids={{ hiddenInput: 'ativo-checkbox' }} colorPalette="brand" size="sm" checked={Boolean(formData.ativo)} onCheckedChange={(details) => setFormData({ ...formData, ativo: Boolean(details.checked) })}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
            </Flex>
          </chakra.form>
        </VStack>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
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
            _hover={{ bg: 'bg.muted' }}
            _disabled={{ opacity: 0.5 }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="usuario-form"
            disabled={loading}
            px={6}
            py={2.5}
            h="auto"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            _active={{ transform: 'scale(0.98)' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="md"
            gap={2}
            _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {usuarioParaEditar ? 'Salvar Alterações' : 'Cadastrar Usuário'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
