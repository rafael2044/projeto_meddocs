'use client';

import { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { UsuarioFormModal } from '@/components/usuario/UsuarioFormModal';
import { ResetSenhaModal } from '@/components/usuario/ResetSenhaModal';
import { usuarioService } from '@/services/usuarioService';
import { useAuth } from '@/contexts/AuthContext';
import type { Usuario } from '@/types/accounts/auth';
import { UsuarioViewModal } from '@/components/usuario/UsuarioViewModal';
import { UsuarioPermissoesModal } from '@/components/usuario/UsuarioPermissoesModal';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useUsuarios } from './useUsuarios';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { maskCPF } from '@/utils/masks';

type FiltroRapido = 'todos' | 'ativos' | 'inativos' | 'profissionais';

export default function UsuariosPage() {
  const { user } = useAuth();
  const podeResetarSenha = user?.role_nome === 'ADMINISTRADOR';
  const {
    usuarios,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    usuarioEditando,
    setUsuarioEditando,
    usuarioParaExcluir,
    setUsuarioParaExcluir,
    isExcluindo,
    usuarioVisualizando,
    setUsuarioVisualizando,
    usuarioPermissoes,
    setUsuarioPermissoes,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarUsuarios,
  } = useUsuarios();

  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('todos');
  const [selecionadoId, setSelecionadoId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [usuarioParaReset, setUsuarioParaReset] = useState<Usuario | null>(null);

  const metricas = useMemo(() => {
    const ativos = usuarios.filter((u) => u.ativo).length;
    const inativos = usuarios.filter((u) => !u.ativo).length;
    const comProfissional = usuarios.filter((u) => Boolean(u.profissional_id)).length;
    return { ativos, inativos, comProfissional };
  }, [usuarios]);

  const usuariosFiltrados = useMemo(() => {
    if (filtroRapido === 'ativos') return usuarios.filter((u) => u.ativo);
    if (filtroRapido === 'inativos') return usuarios.filter((u) => !u.ativo);
    if (filtroRapido === 'profissionais') return usuarios.filter((u) => Boolean(u.profissional_id));
    return usuarios;
  }, [usuarios, filtroRapido]);

  const usuarioSelecionado = useMemo(
    () => usuarios.find((u) => u.id === selecionadoId) ?? null,
    [usuarios, selecionadoId],
  );

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'U';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const copiarCPF = (id: number, cpf?: string) => {
    if (!cpf) return;
    navigator.clipboard.writeText(maskCPF(cpf));
    setCopiedId(id);
    toast.success('CPF copiado para a área de transferência');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setFiltroRapido('todos');
    setPaginaAtual(1);
    carregarUsuarios('', 1);
  };

  const getRoleName = (roleData: any) =>
    typeof roleData === 'string' ? roleData : roleData?.nome || 'Sem cargo';

  const kpis: {
    id: FiltroRapido;
    label: string;
    value: number;
    icon: string;
    accent: string;
  }[] = [
    {
      id: 'todos',
      label: 'Total cadastrados',
      value: totalRegistros,
      icon: 'lucide:users',
      accent: 'brand.600',
    },
    {
      id: 'ativos',
      label: 'Ativos na página',
      value: metricas.ativos,
      icon: 'lucide:user-check',
      accent: 'emerald.600',
    },
    {
      id: 'inativos',
      label: 'Inativos na página',
      value: metricas.inativos,
      icon: 'lucide:user-x',
      accent: 'red.600',
    },
    {
      id: 'profissionais',
      label: 'Com vínculo clínico',
      value: metricas.comProfissional,
      icon: 'lucide:stethoscope',
      accent: 'purple.600',
    },
  ];

  const renderPainelDetalhes = (u: Usuario) => (
    <Flex
      direction="column"
      h="full"
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      rounded="xl"
      overflow="hidden"
    >
      <Flex
        px={5}
        py={4}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        align="center"
        justify="space-between"
        gap={3}
      >
        <HStack gap={3} minW={0}>
          <Flex
            w={10}
            h={10}
            rounded="lg"
            bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            align="center"
            justify="center"
            fontWeight="bold"
            fontSize="sm"
            flexShrink={0}
          >
            {obterIniciais(u.nome)}
          </Flex>
          <Box minW={0}>
            <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
              {u.nome}
            </Heading>
            <Text fontSize="xs" color="fg.muted" truncate>
              {getRoleName(u.role)}
            </Text>
          </Box>
        </HStack>
        <IconButton
          type="button"
          aria-label="Fechar detalhes"
          variant="ghost"
          size="xs"
          onClick={() => setSelecionadoId(null)}
          color="fg.muted"
        >
          <Icon icon="lucide:x" width={16} height={16} />
        </IconButton>
      </Flex>

      <Box flex={1} overflowY="auto" p={5}>
        <Stack gap={4}>
          <HStack gap={2} flexWrap="wrap">
            <Badge
              px={2.5}
              py={0.5}
              rounded="full"
              fontSize="xs"
              fontWeight="semibold"
              bg={
                u.ativo
                  ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' }
                  : { base: 'red.50', _dark: 'rgba(239, 68, 68, 0.16)' }
              }
              color={
                u.ativo
                  ? { base: 'emerald.700', _dark: 'emerald.400' }
                  : { base: 'red.700', _dark: 'red.400' }
              }
            >
              {u.ativo ? 'Ativo' : 'Inativo'}
            </Badge>
            {u.profissional_id && (
              <Badge
                px={2.5}
                py={0.5}
                rounded="full"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
              >
                Profissional vinculado
              </Badge>
            )}
          </HStack>

          <Stack gap={2.5}>
            <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="xs" color="fg.muted" mb={0.5}>
                CPF
              </Text>
              <Flex align="center" justify="space-between" gap={2}>
                <Text fontSize="sm" fontFamily="mono" fontWeight="medium" color="fg.primary">
                  {u.cpf ? maskCPF(u.cpf) : 'Não informado'}
                </Text>
                {u.cpf && (
                  <IconButton
                    type="button"
                    aria-label="Copiar CPF"
                    variant="ghost"
                    size="2xs"
                    onClick={() => copiarCPF(u.id, u.cpf)}
                    color={copiedId === u.id ? 'emerald.500' : 'fg.muted'}
                  >
                    <Icon
                      icon={copiedId === u.id ? 'lucide:check' : 'lucide:copy'}
                      width={14}
                      height={14}
                    />
                  </IconButton>
                )}
              </Flex>
            </Box>

            <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="xs" color="fg.muted" mb={0.5}>
                E-mail
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.primary" wordBreak="break-all">
                {u.email || 'Não informado'}
              </Text>
            </Box>

            <Box p={3} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Text fontSize="xs" color="fg.muted" mb={0.5}>
                Nível de acesso
              </Text>
              <Text fontSize="sm" fontWeight="medium" color="fg.primary">
                {getRoleName(u.role)}
              </Text>
            </Box>
          </Stack>

          <Stack gap={2} pt={2} borderTopWidth="1px" borderColor="border.subtle">
            <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Ações de acesso
            </Text>

            <Button
              type="button"
              size="sm"
              w="full"
              h="38px"
              rounded="xl"
              colorPalette="brand"
              bg="brand.600"
              color="white"
              justifyContent="flex-start"
              px={3.5}
              fontSize="xs"
              fontWeight="semibold"
              cursor="pointer"
              _hover={{ bg: 'brand.700' }}
              onClick={() => setUsuarioVisualizando(u)}
            >
              <Icon icon="lucide:eye" width={15} height={15} />
              Visualizar Permissões
            </Button>

            <Can permission="permissao:atualizar">
              <Button
                type="button"
                size="sm"
                w="full"
                h="38px"
                rounded="xl"
                variant="outline"
                borderColor="border.subtle"
                justifyContent="flex-start"
                px={3.5}
                fontSize="xs"
                fontWeight="medium"
                color="fg.primary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle' }}
                onClick={() => setUsuarioPermissoes(u)}
              >
                <Box color="amber.500" display="inline-flex">
                  <Icon icon="lucide:shield-plus" width={15} height={15} />
                </Box>
                Permissões de Exceção
              </Button>
            </Can>

            {podeResetarSenha && (
              <Button
                type="button"
                size="sm"
                w="full"
                h="38px"
                rounded="xl"
                variant="outline"
                borderColor="border.subtle"
                justifyContent="flex-start"
                px={3.5}
                fontSize="xs"
                fontWeight="medium"
                color="fg.primary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle' }}
                onClick={() => setUsuarioParaReset(u)}
              >
                <Box color="brand.500" display="inline-flex">
                  <Icon icon="lucide:key-round" width={15} height={15} />
                </Box>
                Resetar Senha
              </Button>
            )}

            <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted" mt={2}>
              Cadastro
            </Text>

            <Can permission="usuario:atualizar">
              <Button
                type="button"
                size="sm"
                w="full"
                h="36px"
                rounded="xl"
                variant="ghost"
                justifyContent="flex-start"
                px={3}
                fontSize="xs"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={() => {
                  setUsuarioEditando(u);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:pencil" width={15} height={15} />
                Editar / Alterar Status
              </Button>
            </Can>

            <Can permission="usuario:excluir">
              <Button
                type="button"
                size="sm"
                w="full"
                h="36px"
                rounded="xl"
                variant="ghost"
                justifyContent="flex-start"
                px={3}
                fontSize="xs"
                color={{ base: 'rose.600', _dark: 'rose.400' }}
                cursor="pointer"
                _hover={{ bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                onClick={() => setUsuarioParaExcluir(u)}
              >
                <Icon icon="lucide:trash-2" width={15} height={15} />
                Excluir Usuário
              </Button>
            </Can>
          </Stack>
        </Stack>
      </Box>
    </Flex>
  );

  return (
    <ProtectedRoute permission="usuario:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'flex-start', sm: 'center' }}
          justify="space-between"
          gap={3}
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
              <Icon icon="material-symbols:account-circle" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                Usuários
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Contas de acesso, cargos vinculados e permissões de exceção
              </Text>
            </Box>
          </HStack>

          <Can permission="usuario:criar">
            <Button
              type="button"
              size="sm"
              colorPalette="brand"
              bg="brand.600"
              color="white"
              h="38px"
              px={4}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              shadow="xs"
              cursor="pointer"
              _hover={{ bg: 'brand.700' }}
              onClick={() => {
                setUsuarioEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:user-plus" width={15} height={15} />
              Novo Acesso
            </Button>
          </Can>
        </Flex>

        {/* KPIs Clicáveis */}
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3} flexShrink={0}>
          {kpis.map((kpi) => {
            const ativo = filtroRapido === kpi.id;
            return (
              <chakra.button
                key={kpi.id}
                type="button"
                onClick={() => setFiltroRapido(kpi.id)}
                textAlign="left"
                p={3.5}
                rounded="xl"
                bg="bg.surface"
                borderWidth="1px"
                borderColor={ativo ? 'brand.500' : 'border.subtle'}
                boxShadow={ativo ? '0 0 0 1px var(--chakra-colors-brand-500)' : 'none'}
                transition="all 0.15s"
                cursor="pointer"
                _hover={{ borderColor: ativo ? 'brand.500' : 'border.strong' }}
              >
                <HStack justify="space-between" mb={1}>
                  <Text fontSize="xs" fontWeight="medium" color="fg.muted" truncate>
                    {kpi.label}
                  </Text>
                  <Box color={kpi.accent} display="inline-flex">
                    <Icon icon={kpi.icon} width={16} height={16} />
                  </Box>
                </HStack>
                <Text
                  fontSize="xl"
                  fontWeight="bold"
                  color="fg.primary"
                  fontVariantNumeric="tabular-nums"
                >
                  {kpi.value}
                </Text>
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* Toolbar */}
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="xl"
          p={3}
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="md">
            <Box position="relative" flex={1}>
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                pointerEvents="none"
                display="inline-flex"
              >
                <Icon icon="lucide:search" width={15} height={15} />
              </Box>
              <Input
                type="text"
                placeholder="Buscar por nome, CPF ou e-mail..."
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                h="38px"
                pl={9}
                pr={8}
                rounded="lg"
                bg="bg.subtle"
                borderColor="border.input"
                fontSize="sm"
              />
              {buscaInput && (
                <IconButton
                  type="button"
                  onClick={limparBusca}
                  aria-label="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={2}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                >
                  <Icon icon="lucide:x" width={14} height={14} />
                </IconButton>
              )}
            </Box>
            <Button type="submit" size="sm" h="38px" px={4} rounded="xl" fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" cursor="pointer" flexShrink={0}>
              Buscar
            </Button>
          </chakra.form>

          <HStack gap={2} justify="flex-end">
            {filtroRapido !== 'todos' && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                rounded="lg"
                cursor="pointer"
                onClick={() => setFiltroRapido('todos')}
                color="fg.muted"
              >
                <Icon icon="lucide:x" width={13} height={13} />
                Limpar filtro
              </Button>
            )}
            <IconButton
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="xl"
              borderColor="border.subtle"
              color="fg.secondary"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              disabled={loading}
              cursor="pointer"
              onClick={() => carregarUsuarios(buscaInput, paginaAtual)}
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Box
                as="span"
                display="inline-flex"
                animation={loading ? 'spin 1s linear infinite' : undefined}
              >
                <Icon icon="lucide:refresh-cw" width={15} height={15} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Área Principal: Tabela + Master-Detail */}
        <Flex flex={1} minH={0} gap={4}>
          <Flex
            flex={1}
            direction="column"
            minH={0}
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="xl"
            overflow="hidden"
          >
            <Box flex={1} overflowX="auto" overflowY="auto" w="full">
              {loading ? (
                <Box p={4}>
                  <TableSkeleton rows={8} cols={5} />
                </Box>
              ) : erro ? (
                <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    Erro ao carregar usuários
                  </Text>
                  <Text fontSize="xs" color="red.500" mt={1}>
                    {erro}
                  </Text>
                  <Button
                    type="button"
                    size="sm"
                    mt={4}
                    onClick={() => carregarUsuarios(buscaInput, paginaAtual)}
                    bg="brand.600"
                    color="white"
                  >
                    Tentar novamente
                  </Button>
                </Flex>
              ) : usuariosFiltrados.length === 0 ? (
                <Flex h="full" align="center" justify="center">
                  <EmptyState
                    title="Nenhum usuário encontrado"
                    description="Ajuste a busca ou os filtros rápidos para visualizar registros."
                    icon={<Icon icon="lucide:users" width={28} height={28} />}
                  />
                </Flex>
              ) : (
                <Table.Root size="sm" w="full" whiteSpace="nowrap">
                  <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={5}>
                    <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Usuário
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        CPF
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Cargo
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Status
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                        Ações
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body fontSize="sm">
                    {usuariosFiltrados.map((usuario) => {
                      const selecionado = selecionadoId === usuario.id;
                      return (
                        <Table.Row
                          key={usuario.id}
                          onClick={() => setSelecionadoId(selecionado ? null : usuario.id)}
                          cursor="pointer"
                          borderBottomWidth="1px"
                          borderColor="border.subtle"
                          bg={selecionado ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.12)' } : undefined}
                          _hover={{ bg: selecionado ? undefined : 'bg.subtle' }}
                          opacity={!usuario.ativo ? 0.65 : 1}
                        >
                          <Table.Cell px={4} py={3}>
                            <HStack gap={3}>
                              <Flex
                                w={9}
                                h={9}
                                rounded="lg"
                                bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                                color={{ base: 'brand.600', _dark: 'brand.400' }}
                                align="center"
                                justify="center"
                                fontWeight="bold"
                                fontSize="xs"
                                flexShrink={0}
                              >
                                {obterIniciais(usuario.nome)}
                              </Flex>
                              <Box minW={0}>
                                <Text fontWeight="semibold" color="fg.primary" truncate>
                                  {usuario.nome}
                                </Text>
                                <Text fontSize="xs" color="fg.muted" truncate>
                                  {usuario.email || 'Sem e-mail'}
                                </Text>
                              </Box>
                            </HStack>
                          </Table.Cell>

                          <Table.Cell px={4} py={3}>
                            {usuario.cpf ? (
                              <Text fontFamily="mono" fontSize="xs" color="fg.secondary">
                                {maskCPF(usuario.cpf)}
                              </Text>
                            ) : (
                              <Text fontSize="xs" color="fg.muted">
                                —
                              </Text>
                            )}
                          </Table.Cell>

                          <Table.Cell px={4} py={3}>
                            <Badge
                              px={2.5}
                              py={0.5}
                              rounded="md"
                              fontSize="xs"
                              fontWeight="medium"
                              bg="bg.subtle"
                              color="fg.secondary"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              textTransform="none"
                            >
                              {getRoleName(usuario.role)}
                            </Badge>
                          </Table.Cell>

                          <Table.Cell px={4} py={3}>
                            <Badge
                              px={2}
                              py={0.5}
                              rounded="full"
                              fontSize="xs"
                              fontWeight="semibold"
                              bg={
                                usuario.ativo
                                  ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' }
                                  : { base: 'red.50', _dark: 'rgba(239, 68, 68, 0.16)' }
                              }
                              color={
                                usuario.ativo
                                  ? { base: 'emerald.700', _dark: 'emerald.400' }
                                  : { base: 'red.700', _dark: 'red.400' }
                              }
                            >
                              {usuario.ativo ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </Table.Cell>

                          <Table.Cell px={4} py={3} textAlign="right" onClick={(e) => e.stopPropagation()}>
                            <HStack justify="flex-end" gap={1.5}>
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="brand"
                                rounded="lg"
                                px={2.5}
                                fontWeight="semibold"
                                cursor="pointer"
                                onClick={() => setUsuarioVisualizando(usuario)}
                              >
                                <Icon icon="lucide:shield-check" width={13} height={13} />
                                Permissões
                              </Button>
                              <Can permission="usuario:atualizar">
                                <IconButton
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  rounded="lg"
                                  aria-label="Editar usuário"
                                  title="Editar cadastro"
                                  color="fg.muted"
                                  cursor="pointer"
                                  _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                                  onClick={() => {
                                    setUsuarioEditando(usuario);
                                    setIsModalOpen(true);
                                  }}
                                >
                                  <Icon icon="lucide:pencil" width={14} height={14} />
                                </IconButton>
                              </Can>
                              <IconButton
                                type="button"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                aria-label="Abrir painel de ações"
                                title="Mais ações e resumo"
                                color={selecionado ? 'brand.600' : 'fg.muted'}
                                bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/60' } : 'transparent'}
                                cursor="pointer"
                                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                                onClick={() => setSelecionadoId(selecionado ? null : usuario.id)}
                              >
                                <Icon icon="lucide:panel-right-open" width={14} height={14} />
                              </IconButton>
                            </HStack>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>
              )}
            </Box>

            {!loading && !erro && usuarios.length > 0 && (
              <Box px={4} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
                <Pagination
                  paginaAtual={paginaAtual}
                  totalPaginas={totalPaginas}
                  totalRegistros={totalRegistros}
                  onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
                />
              </Box>
            )}
          </Flex>

          {/* Painel Lateral Master-Detail (Desktop) */}
          {usuarioSelecionado && (
            <Box display={{ base: 'none', xl: 'block' }} w="320px" flexShrink={0} h="full">
              {renderPainelDetalhes(usuarioSelecionado)}
            </Box>
          )}
        </Flex>

        {/* Drawer Responsivo (< xl) */}
        {usuarioSelecionado && (
          <Flex
            display={{ base: 'flex', xl: 'none' }}
            position="fixed"
            inset={0}
            bg="rgba(15, 23, 42, 0.5)"
            zIndex={150}
            justify="flex-end"
            onClick={() => setSelecionadoId(null)}
          >
            <Box w="full" maxW="360px" h="full" p={3} onClick={(e) => e.stopPropagation()}>
              {renderPainelDetalhes(usuarioSelecionado)}
            </Box>
          </Flex>
        )}
      </Flex>

      {/* Modais */}
      {usuarioParaReset && (
        <ResetSenhaModal
          nome={usuarioParaReset.nome}
          onClose={() => setUsuarioParaReset(null)}
          onReset={(senha) => usuarioService.resetarSenha(usuarioParaReset.id, senha)}
        />
      )}
      <ConfirmDeleteModal
        isOpen={!!usuarioParaExcluir}
        title="Excluir Usuário?"
        itemName={usuarioParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setUsuarioParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
      <UsuarioViewModal
        isOpen={!!usuarioVisualizando}
        onClose={() => setUsuarioVisualizando(null)}
        usuario={usuarioVisualizando}
      />
      <UsuarioFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setUsuarioEditando(null);
        }}
        onSuccess={() => carregarUsuarios(buscaInput, paginaAtual)}
        usuarioParaEditar={usuarioEditando}
      />
      <UsuarioPermissoesModal
        isOpen={!!usuarioPermissoes}
        onClose={() => {
          setUsuarioPermissoes(null);
          carregarUsuarios(buscaInput, paginaAtual);
        }}
        usuario={usuarioPermissoes}
      />
    </ProtectedRoute>
  );
}
