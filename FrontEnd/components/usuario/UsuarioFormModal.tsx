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
        ativo: boolean;
        profissional_id: number | null;
      } = {
        ...formData,
        nome: formData.nome.trim(),
        cpf,
        email,
        role_id: Number(formData.role_id),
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
        maxW="2xl"
        direction="column"
        overflow="hidden"
        maxH="90vh"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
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
              <Icon icon="lucide:user-cog" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                {usuarioParaEditar ? 'Editar Usuário' : 'Novo Usuário'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Credenciais de login, cargo e vínculo profissional
              </Text>
            </Box>
          </HStack>
          <IconButton type="button" onClick={onClose} aria-label="Fechar" variant="ghost" size="sm" color="fg.muted">
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* Abas */}
        <HStack gap={1} px={6} borderBottomWidth="1px" borderColor="border.subtle" bg="bg.subtle" flexShrink={0}>
          {[
            { id: 'acesso' as const, label: '1. Acesso e Cargo' },
            { id: 'vinculo' as const, label: '2. Vínculo e Status' },
          ].map((aba) => {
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

              {abaAtiva === 'acesso' && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Nome completo *
                    </chakra.label>
                    <Input
                      type="text"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      required
                      placeholder="Nome do colaborador"
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </Box>

                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      {usuarioParaEditar ? 'Senha (altere em Minha conta)' : 'Senha temporária *'}
                    </chakra.label>
                    <Input
                      type="password"
                      value={formData.password}
                      disabled={!!usuarioParaEditar}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required={!usuarioParaEditar}
                      placeholder={usuarioParaEditar ? '••••••••' : 'Mínimo 6 caracteres'}
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </Box>

                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      CPF *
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
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </Box>

                  <Box>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      E-mail *
                    </chakra.label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(event) => setFormData({ ...formData, email: event.target.value })}
                      required
                      disabled={!!usuarioParaEditar && !isAdmin}
                      placeholder="usuario@clinica.com.br"
                      textTransform="lowercase"
                      h="40px"
                      rounded="lg"
                      borderColor="border.input"
                      bg="bg.surface"
                      fontSize="sm"
                    />
                  </Box>

                  <Box gridColumn={{ sm: 'span 2' }}>
                    <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Nível de acesso (Cargo) *
                    </chakra.label>
                    <Select.Root
                      collection={rolesCollection}
                      value={String(formData.role_id ?? '') !== '' ? [String(formData.role_id)] : []}
                      onValueChange={(details) =>
                        setFormData({ ...formData, role_id: details.value[0] ?? '' })
                      }
                      disabled={carregandoRoles}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="40px" rounded="lg" borderColor="border.input" bg="bg.surface" fontSize="sm">
                          <Select.ValueText
                            placeholder={carregandoRoles ? 'Carregando cargos...' : 'Selecione um cargo...'}
                            truncate
                          />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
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
                </SimpleGrid>
              )}

              {abaAtiva === 'vinculo' && (
                <Stack gap={4}>
                  {/* Vínculo Profissional */}
                  <Box p={4} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                    <Flex align="center" justify="space-between" gap={3}>
                      <Box>
                        <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                          Vínculo com profissional clínico
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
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
                        <Text as="span" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                          Vincular
                        </Text>
                      </chakra.label>
                    </Flex>

                    {vincularProfissional && (
                      <Stack gap={3} mt={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
                        {!profissionalEncontrado ? (
                          <>
                            <HStack gap={1} p={1} bg="bg.surface" rounded="lg" borderWidth="1px" borderColor="border.subtle" w="fit-content">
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
                                  rounded="md"
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  bg={tipoBusca === modo ? 'brand.600' : 'transparent'}
                                  color={tipoBusca === modo ? 'white' : 'fg.muted'}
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
                                h="38px"
                                rounded="lg"
                                bg="bg.surface"
                                borderColor="border.input"
                                fontSize="sm"
                              />
                              <Button
                                type="button"
                                onClick={buscarMedico}
                                disabled={buscandoProfissional || !cpfBusca}
                                h="38px"
                                px={4}
                                rounded="lg"
                                bg="brand.600"
                                color="white"
                                fontSize="xs"
                                fontWeight="semibold"
                                _hover={{ bg: 'brand.700' }}
                              >
                                {buscandoProfissional ? <Spinner size="xs" color="white" /> : 'Buscar'}
                              </Button>
                            </HStack>

                            {resultadosBusca.length > 0 && (
                              <Box borderWidth="1px" borderColor="border.subtle" rounded="lg" bg="bg.surface" maxH="180px" overflowY="auto">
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
                                    borderColor="border.subtle"
                                    cursor="pointer"
                                    _hover={{ bg: 'bg.subtle' }}
                                  >
                                    <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                                      {p.nome}
                                    </Text>
                                    <Text fontSize="xs" color="fg.muted">
                                      CPF: {maskCPF(p.cpf)} • Registro: {p.registro_conselho || 'N/A'}
                                    </Text>
                                  </Box>
                                ))}
                              </Box>
                            )}
                          </>
                        ) : (
                          <Flex
                            p={3}
                            bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' }}
                            borderWidth="1px"
                            borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                            rounded="lg"
                            align="center"
                            justify="space-between"
                            gap={3}
                          >
                            <Box minW={0}>
                              <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                                {profissionalEncontrado.nome}
                              </Text>
                              <Text fontSize="xs" color="fg.muted">
                                Registro: {profissionalEncontrado.registro_conselho || 'N/A'}
                              </Text>
                            </Box>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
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
                    rounded="xl"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    align="center"
                    justify="space-between"
                    gap={4}
                  >
                    <Box>
                      <chakra.label
                        htmlFor="ativo-checkbox"
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.primary"
                        cursor="pointer"
                        display="block"
                      >
                        Usuário ativo
                      </chakra.label>
                      <Text fontSize="xs" color="fg.muted">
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

        {/* Rodapé */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={2.5}
          flexShrink={0}
        >
          <Button type="button" variant="outline" onClick={onClose} disabled={loading} h="38px" px={4} rounded="lg" borderColor="border.input" fontSize="xs" color="fg.secondary">
            Cancelar
          </Button>
          <Button
            type="submit"
            form="usuario-form"
            disabled={loading}
            h="38px"
            px={5}
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            rounded="lg"
            fontWeight="semibold"
            fontSize="xs"
            gap={1.5}
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={15} height={15} />}
            {usuarioParaEditar ? 'Salvar alterações' : 'Cadastrar usuário'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
