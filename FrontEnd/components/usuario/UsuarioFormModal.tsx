'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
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
  const { isAdmin } = useAuth();
  const estadoInicialForm = {
    nome: '',
    cpf: '',
    email: '',
    role_id: '',
    roles_ids: [] as string[],
    ativo: true,
    password: '',
    profissional_id: null as number | null,
  };

  const [abaAtiva, setAbaAtiva] = useState<'acesso' | 'vinculo'>('acesso');
  const [formData, setFormData] = useState(() =>
    usuarioParaEditar
      ? {
          nome: usuarioParaEditar.nome,
          cpf: maskCPF(usuarioParaEditar.cpf || ''),
          email: usuarioParaEditar.email || '',
          role_id: String(usuarioParaEditar.role_id || usuarioParaEditar.role?.id || ''),
          roles_ids: usuarioParaEditar.roles?.map((r) => String(r.id)) || [String(usuarioParaEditar.role_id || usuarioParaEditar.role?.id || '')].filter(Boolean),
          ativo: usuarioParaEditar.ativo,
          password: '',
          profissional_id: usuarioParaEditar.profissional_id || null,
        }
      : estadoInicialForm,
  );

  const [vincularProfissional, setVincularProfissional] = useState(
    !!usuarioParaEditar?.profissional_id,
  );
  const [cpfBusca, setCpfBusca] = useState(usuarioParaEditar?.profissional?.cpf || '');
  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome'>('cpf');
  const [profissionalEncontrado, setProfissionalEncontrado] = useState<Profissional | null>(
    usuarioParaEditar?.profissional || null,
  );
  const [resultadosBusca, setResultadosBusca] = useState<Profissional[]>([]);
  const [buscandoProfissional, setBuscandoProfissional] = useState(false);

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [rolesDisponiveis, setRolesDisponiveis] = useState<Role[]>([]);
  const [carregandoRoles, setCarregandoRoles] = useState(true);

  const rolesCollection = useMemo(() => {
    const filtrados = isAdmin
      ? rolesDisponiveis
      : rolesDisponiveis.filter((r) => {
          const upper = String(r.nome || '').toUpperCase();
          return upper !== 'ADMINISTRADOR' && upper !== 'SUPERADMIN';
        });
    return createListCollection({
      items: filtrados.map((r) => ({ value: String(r.id), label: String(r.nome) })),
    });
  }, [rolesDisponiveis, isAdmin]);

  const resetarFormulario = () => {
    setFormData(estadoInicialForm);
    setVincularProfissional(false);
    setCpfBusca('');
    setTipoBusca('cpf');
    setProfissionalEncontrado(null);
    setResultadosBusca([]);
    setErro('');
    setAbaAtiva('acesso');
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

    if (formData.nome.trim().length < 2 || formData.nome.trim().length > 150) {
      setAbaAtiva('acesso');
      setErro('O nome deve ter entre 2 e 150 caracteres.');
      return;
    }
    if (!formData.role_id) {
      setAbaAtiva('acesso');
      setErro('Selecione um nível de acesso (cargo).');
      return;
    }
    const cpf = removerMascara(formData.cpf);
    const email = formData.email.trim().toLowerCase();
    if (cpf.length !== 11 || !email) {
      setAbaAtiva('acesso');
      setErro(
        usuarioParaEditar && !isAdmin
          ? 'CPF e e-mail são obrigatórios. Solicite a atualização a um ADMINISTRADOR.'
          : 'Informe um CPF com 11 dígitos e um e-mail válido.',
      );
      return;
    }
    if (!usuarioParaEditar && (formData.password.length < 6 || formData.password.length > 72)) {
      setAbaAtiva('acesso');
      setErro('A senha temporária deve ter entre 6 e 72 caracteres.');
      return;
    }
    if (vincularProfissional && !formData.profissional_id) {
      setAbaAtiva('vinculo');
      setErro('Busque e selecione um profissional para concluir o vínculo.');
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
        roles_ids: number[];
        ativo: boolean;
        profissional_id: number | null;
      } = {
        ...formData,
        nome: formData.nome.trim(),
        cpf,
        email,
        role_id: Number(formData.role_id),
        roles_ids: formData.roles_ids.map(Number),
      };

      if (!vincularProfissional) dadosParaEnvio.profissional_id = null;
      if (usuarioParaEditar && !isAdmin) {
        delete dadosParaEnvio.cpf;
        delete dadosParaEnvio.email;
      }
      if (usuarioParaEditar && !dadosParaEnvio.password) {
        delete dadosParaEnvio.password;
      }

      if (usuarioParaEditar) {
        await usuarioService.atualizar(usuarioParaEditar.id, dadosParaEnvio);
        toast.success('Usuário atualizado com sucesso.');
        onSuccess();
        onClose();
      } else {
        await usuarioService.criar({
          ...dadosParaEnvio,
          cpf: dadosParaEnvio.cpf!,
          email: dadosParaEnvio.email!,
          password: dadosParaEnvio.password!,
        });
        toast.success('Novo usuário cadastrado.');
        onSuccess();
        resetarFormulario();
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao salvar usuário.'));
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
              GESTÃO DE ACESSOS • MEDDOCS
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
              {usuarioParaEditar ? 'Editar Usuário' : 'Novo Usuário'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Credenciais de login, nível de acesso e vínculo profissional
            </Text>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Abas Editoriais */}
        <HStack gap={5} px={6} borderBottomWidth="1px" borderColor={swissBorder} bg={swissSubtle} flexShrink={0}>
          {[
            { id: 'acesso' as const, label: '01 / ACESSO E CARGO' },
            { id: 'vinculo' as const, label: '02 / VÍNCULO E STATUS' },
          ].map((aba) => {
            const ativa = abaAtiva === aba.id;
            return (
              <chakra.button
                key={aba.id}
                type="button"
                onClick={() => setAbaAtiva(aba.id)}
                py={2.5}
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.08em"
                color={ativa ? swissAccent : swissFgMuted}
                borderBottomWidth="2px"
                borderColor={ativa ? swissAccent : 'transparent'}
                mb="-1px"
                bg="transparent"
                cursor="pointer"
                transition="color 0.15s ease"
                _hover={{ color: ativa ? swissAccent : swissFgPrimary }}
              >
                {aba.label}
              </chakra.button>
            );
          })}
        </HStack>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6}>
          <chakra.form id="usuario-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {erro && (
                <HStack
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
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              {abaAtiva === 'acesso' && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      mb={1.5}
                    >
                      Nome completo <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Input
                      type="text"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      required
                      placeholder="Nome do colaborador"
                      h="38px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      fontSize="sm"
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>

                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      mb={1.5}
                    >
                      {usuarioParaEditar ? 'Senha (altere em Minha conta)' : (
                        <>Senha temporária <Box as="span" color={swissAccent}>*</Box></>
                      )}
                    </chakra.label>
                    <Input
                      type="password"
                      value={formData.password}
                      disabled={!!usuarioParaEditar}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required={!usuarioParaEditar}
                      placeholder={usuarioParaEditar ? '••••••••' : 'Mínimo 6 caracteres'}
                      h="38px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={usuarioParaEditar ? swissSubtle : swissSurface}
                      color={swissFgPrimary}
                      fontSize="sm"
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>

                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      mb={1.5}
                    >
                      CPF <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Input
                      type="text"
                      value={formData.cpf}
                      onChange={(event) => setFormData({ ...formData, cpf: maskCPF(event.target.value) })}
                      required
                      disabled={!!usuarioParaEditar && !isAdmin}
                      maxLength={14}
                      placeholder="000.000.000-00"
                      fontFamily="mono"
                      h="38px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={!!usuarioParaEditar && !isAdmin ? swissSubtle : swissSurface}
                      color={swissFgPrimary}
                      fontSize="sm"
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>

                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      mb={1.5}
                    >
                      E-mail <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(event) => setFormData({ ...formData, email: event.target.value })}
                      required
                      disabled={!!usuarioParaEditar && !isAdmin}
                      placeholder="usuario@clinica.com.br"
                      textTransform="lowercase"
                      h="38px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={!!usuarioParaEditar && !isAdmin ? swissSubtle : swissSurface}
                      color={swissFgPrimary}
                      fontSize="sm"
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>

                  <Box gridColumn={{ sm: 'span 2' }}>
                    <chakra.label
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                      mb={1.5}
                    >
                      Cargos vinculados <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Select.Root
                      collection={rolesCollection}
                      multiple
                      closeOnSelect={false}
                      value={formData.roles_ids}
                      onValueChange={(details) =>
                        setFormData({ ...formData, roles_ids: details.value, role_id: details.value.includes(formData.role_id) ? formData.role_id : details.value[0] ?? '' })
                      }
                      disabled={carregandoRoles}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="38px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="sm">
                          <Select.ValueText
                            placeholder={carregandoRoles ? 'Carregando cargos...' : 'Selecione um ou mais cargos...'}
                            truncate
                          />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                            {rolesCollection.items.map((item) => (
                              <Select.Item
                                key={item.value}
                                item={item}
                                rounded="sm"
                                px={2.5}
                                py={2}
                                fontSize="sm"
                                cursor="pointer"
                                _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                              >
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={swissAccent} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                    <chakra.label htmlFor="usuario-cargo-principal" display="block" fontSize="10px" fontFamily="mono" fontWeight="700" color={swissFgMuted} mt={3} mb={1.5}>CARGO PRINCIPAL *</chakra.label>
                    <NativeSelect.Root disabled={carregandoRoles || !formData.roles_ids.length}><NativeSelect.Field id="usuario-cargo-principal" h="38px" rounded="sm" bg={swissSurface} borderColor={swissBorder} value={formData.role_id} onChange={(event) => setFormData({ ...formData, role_id: event.target.value })}>
                      <option value="">Selecione o cargo principal</option>
                      {rolesCollection.items.filter((item) => formData.roles_ids.includes(item.value)).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </NativeSelect.Field><NativeSelect.Indicator /></NativeSelect.Root>
                    <Text fontSize="11px" color={swissFgMuted} mt={1.5}>O login inicia no cargo principal. O usuário pode alternar entre os cargos vinculados pelo header.</Text>

                  </Box>
                </SimpleGrid>
              )}

              {abaAtiva === 'vinculo' && (
                <Stack gap={4}>
                  {/* Vínculo Profissional */}
                  <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
                    <Flex align="center" justify="space-between" gap={3}>
                      <Box>
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          Vínculo com profissional clínico
                        </Text>
                        <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                          Ative caso este usuário realize triagem, atendimento ou prescrição
                        </Text>
                      </Box>
                      <chakra.label display="inline-flex" alignItems="center" gap={2} cursor="pointer">
                        <Checkbox.Root
                          ids={{ hiddenInput: 'vincular-profissional-checkbox' }}
                          colorPalette="brand"
                          size="sm"
                          as="span"
                          checked={Boolean(vincularProfissional)}
                          onCheckedChange={(details) => setVincularProfissional(Boolean(details.checked))}
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control cursor="pointer" />
                        </Checkbox.Root>
                        <Text as="span" fontSize="11px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em" color={swissFgSecondary}>
                          Vincular
                        </Text>
                      </chakra.label>
                    </Flex>

                    {vincularProfissional && (
                      <Stack gap={3} mt={4} pt={4} borderTopWidth="1px" borderColor={swissBorder}>
                        {!profissionalEncontrado ? (
                          <>
                            <HStack gap={1} p={0.5} bg={swissSurface} rounded="sm" borderWidth="1px" borderColor={swissBorder} w="fit-content">
                              {(['cpf', 'nome'] as const).map((modo) => (
                                <chakra.button
                                  key={modo}
                                  type="button"
                                  onClick={() => {
                                    setTipoBusca(modo);
                                    setCpfBusca('');
                                    setResultadosBusca([]);
                                  }}
                                  px={3}
                                  py={1}
                                  rounded="xs"
                                  fontSize="11px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  textTransform="uppercase"
                                  letterSpacing="0.06em"
                                  bg={tipoBusca === modo ? swissInk : 'transparent'}
                                  color={tipoBusca === modo ? 'white' : swissFgMuted}
                                  cursor="pointer"
                                >
                                  {modo === 'cpf' ? 'Por CPF' : 'Por Nome'}
                                </chakra.button>
                              ))}
                            </HStack>

                            <HStack gap={2}>
                              <Input
                                type="text"
                                value={cpfBusca}
                                onChange={(e) => handleTermoBuscaChange(e.target.value)}
                                placeholder={`Digite o ${tipoBusca.toUpperCase()} do profissional...`}
                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarMedico())}
                                h="36px"
                                rounded="sm"
                                bg={swissSurface}
                                borderColor={swissBorder}
                                fontSize="xs"
                                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                              />
                              <Button
                                type="button"
                                onClick={buscarMedico}
                                disabled={buscandoProfissional || !cpfBusca}
                                h="36px"
                                px={4}
                                rounded="sm"
                                bg={swissInk}
                                color="white"
                                fontSize="xs"
                                fontWeight="600"
                                cursor="pointer"
                                _hover={{ bg: swissInkHover }}
                              >
                                {buscandoProfissional ? <Spinner size="xs" color="white" /> : 'Buscar'}
                              </Button>
                            </HStack>

                            {resultadosBusca.length > 0 && (
                              <Box borderWidth="1px" borderColor={swissBorder} rounded="sm" bg={swissSurface} maxH="180px" overflowY="auto">
                                {resultadosBusca.map((p, idx) => (
                                  <Box
                                    key={p.id}
                                    onClick={() => {
                                      setProfissionalEncontrado(p);
                                      setFormData((prev) => ({ ...prev, profissional_id: p.id }));
                                      setResultadosBusca([]);
                                    }}
                                    px={3.5}
                                    py={2.5}
                                    borderTopWidth={idx > 0 ? '1px' : 0}
                                    borderColor={swissBorder}
                                    cursor="pointer"
                                    _hover={{ bg: swissSubtle }}
                                  >
                                    <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                                      {p.nome}
                                    </Text>
                                    <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                                      CPF: {maskCPF(p.cpf)} • REGISTRO: {p.registro_conselho || 'N/A'}
                                    </Text>
                                  </Box>
                                ))}
                              </Box>
                            )}
                          </>
                        ) : (
                          <Flex
                            px={3.5}
                            py={3}
                            bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                            borderWidth="1px"
                            borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                            borderLeftWidth="3px"
                            borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                            rounded="sm"
                            align="center"
                            justify="space-between"
                            gap={3}
                          >
                            <Box minW={0}>
                              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                                {profissionalEncontrado.nome}
                              </Text>
                              <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                                REGISTRO: {profissionalEncontrado.registro_conselho || 'N/A'}
                              </Text>
                            </Box>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              h="28px"
                              px={3}
                              rounded="sm"
                              bg={swissSurface}
                              borderColor={swissBorder}
                              color={swissFgPrimary}
                              cursor="pointer"
                              onClick={() => {
                                setProfissionalEncontrado(null);
                                setFormData((prev) => ({ ...prev, profissional_id: null }));
                                setCpfBusca('');
                              }}
                            >
                              Trocar
                            </Button>
                          </Flex>
                        )}
                      </Stack>
                    )}
                  </Box>

                  {/* Status da Conta */}
                  <Flex
                    p={4}
                    rounded="sm"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    align="center"
                    justify="space-between"
                    gap={4}
                  >
                    <Box>
                      <chakra.label
                        htmlFor="ativo-checkbox"
                        fontSize="sm"
                        fontWeight="600"
                        color={swissFgPrimary}
                        cursor="pointer"
                        display="block"
                      >
                        Usuário ativo
                      </chakra.label>
                      <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                        Desative para bloquear temporariamente o acesso desta conta
                      </Text>
                    </Box>
                    <Checkbox.Root
                      ids={{ hiddenInput: 'ativo-checkbox' }}
                      colorPalette="brand"
                      size="sm"
                      checked={Boolean(formData.ativo)}
                      onCheckedChange={(details) =>
                        setFormData({ ...formData, ativo: Boolean(details.checked) })
                      }
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control cursor="pointer" />
                    </Checkbox.Root>
                  </Flex>
                </Stack>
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
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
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
            <Button
              type="submit"
              form="usuario-form"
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
              {usuarioParaEditar ? 'Salvar alterações' : 'Cadastrar usuário'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
