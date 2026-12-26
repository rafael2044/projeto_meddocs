'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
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
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useUsuarios } from './useUsuarios';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { maskCPF } from '@/utils/masks';

type FiltroRapido = 'todos' | 'ativos' | 'inativos' | 'profissionais';

export default function UsuariosPage() {
  const { isAdmin } = useAuth();
  const podeResetarSenha = isAdmin;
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
    ordering,
    toggleSort,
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

  const copiarCPF = (id: number, cpf?: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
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

  const getRoleName = (roleData: Usuario['role'] | string | undefined) =>
    typeof roleData === 'string' ? roleData : roleData?.nome || 'Sem cargo';

  const kpis: { id: FiltroRapido; label: string; valor: number; nota: string }[] = [
    { id: 'todos', label: '01 / TOTAL', valor: totalRegistros, nota: 'Contas cadastradas' },
    { id: 'ativos', label: '02 / ATIVOS', valor: metricas.ativos, nota: 'Nesta página' },
    { id: 'inativos', label: '03 / INATIVOS', valor: metricas.inativos, nota: 'Acesso bloqueado' },
    { id: 'profissionais', label: '04 / CLÍNICOS', valor: metricas.comProfissional, nota: 'Com vínculo profissional' },
  ];

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissActiveBg = { base: 'brand.50/70', _dark: 'brand.950/35' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="usuario:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        bg={swissSurface}
        color={swissFgPrimary}
        borderWidth="1px"
        borderColor={swissBorder}
        rounded="md"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'flex-start', lg: 'flex-end' }}
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              GESTÃO DE ACESSOS • MEDDOCS
            </Text>
            <Heading
              as="h1"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="700"
              letterSpacing="-0.03em"
              lineHeight="1.1"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Usuários
            </Heading>
          </Box>

          <HStack gap={2}>
            <Can permission="usuario:criar">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissInk}
                color="white"
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => {
                  setUsuarioEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:user-plus" width={14} height={14} />
                Novo Usuário
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 2, md: 4 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => {
            const active = filtroRapido === m.id;
            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => setFiltroRapido(m.id)}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
                borderColor={swissBorder}
                position="relative"
                cursor="pointer"
                transition="background-color 0.15s ease"
                _hover={{ bg: active ? swissActiveBg : swissHover }}
              >
                {active && <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />}
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  color={active ? swissAccent : swissFgMuted}
                >
                  {m.label}
                </Text>
                <Text
                  fontSize="2xl"
                  fontWeight="700"
                  color={swissFgPrimary}
                  mt={0.5}
                  fontVariantNumeric="tabular-nums"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {String(m.valor).padStart(2, '0')}
                </Text>
                <Text fontSize="11px" color={swissFgMuted}>
                  {m.nota}
                </Text>
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* Barra de Busca Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="520px">
            <Box position="relative" flex={1}>
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                pointerEvents="none"
                display="inline-flex"
              >
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                placeholder="Filtrar por nome, CPF ou e-mail..."
                h="36px"
                pl={9}
                pr={8}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              {buscaInput && (
                <IconButton
                  type="button"
                  aria-label="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={limparBusca}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>
            <Button
              type="submit"
              size="xs"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontWeight="600"
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
            >
              Pesquisar
            </Button>
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {usuariosFiltrados.length} exibidos
            </Text>
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              size="xs"
              h="34px"
              w="34px"
              rounded="sm"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              color={swissFgSecondary}
              disabled={loading}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={() => carregarUsuarios(buscaInput, paginaAtual)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Faixa Contextual do Usuário Selecionado */}
        {usuarioSelecionado && (
          <Flex
            px={{ base: 5, md: 7 }}
            py={2.5}
            bg={swissActiveBg}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="center"
            flexWrap="wrap"
            gap={3}
            flexShrink={0}
          >
            <HStack gap={3} minW={0}>
              <Box w="3px" h="28px" bg={swissAccent} flexShrink={0} />
              <Box minW={0}>
                <Text fontSize="xs" fontWeight="700" color={swissFgPrimary} truncate>
                  {usuarioSelecionado.nome}
                </Text>
                <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} truncate>
                  {getRoleName(usuarioSelecionado.role)} • {usuarioSelecionado.email || 'Sem e-mail'}
                </Text>
              </Box>
            </HStack>

            <HStack gap={1.5} flexWrap="wrap">
              <Button
                type="button"
                size="xs"
                h="30px"
                rounded="sm"
                bg={swissInk}
                color="white"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => setUsuarioVisualizando(usuarioSelecionado)}
              >
                Ver Permissões
              </Button>
              <Can permission="usuario:gerenciar_permissoes">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                  onClick={() => setUsuarioPermissoes(usuarioSelecionado)}
                >
                  Permissões de Exceção
                </Button>
              </Can>
              {podeResetarSenha && (
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                  onClick={() => setUsuarioParaReset(usuarioSelecionado)}
                >
                  Resetar Senha
                </Button>
              )}
              <Can permission="usuario:atualizar">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                  onClick={() => {
                    setUsuarioEditando(usuarioSelecionado);
                    setIsModalOpen(true);
                  }}
                >
                  Editar
                </Button>
              </Can>
              <Can permission="usuario:excluir">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg="transparent"
                  color={swissDanger}
                  cursor="pointer"
                  onClick={() => setUsuarioParaExcluir(usuarioSelecionado)}
                >
                  Excluir
                </Button>
              </Can>
              <IconButton
                type="button"
                aria-label="Fechar barra"
                size="2xs"
                variant="ghost"
                color={swissFgMuted}
                onClick={() => setSelecionadoId(null)}
              >
                <Icon icon="lucide:x" width={13} height={13} />
              </IconButton>
            </HStack>
          </Flex>
        )}

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={5} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                onClick={() => carregarUsuarios(buscaInput, paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : usuariosFiltrados.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum usuário encontrado"
                description="Ajuste a busca ou os filtros rápidos para visualizar registros."
                icon={<Icon icon="lucide:users" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="USUÁRIO" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CPF" field="cpf" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CARGOS" field="role__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {usuariosFiltrados.map((usuario) => {
                  const selecionado = selecionadoId === usuario.id;
                  return (
                    <Table.Row
                      key={usuario.id}
                      onClick={() => setSelecionadoId(selecionado ? null : usuario.id)}
                      cursor="pointer"
                      bg={selecionado ? swissActiveBg : 'transparent'}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      boxShadow={
                        selecionado
                          ? {
                              base: 'inset 3px 0 0 0 var(--chakra-colors-brand-600)',
                              _dark: 'inset 3px 0 0 0 var(--chakra-colors-brand-400)',
                            }
                          : 'none'
                      }
                      opacity={!usuario.ativo ? 0.65 : 1}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: selecionado ? swissActiveBg : swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box
                            w={2}
                            h={2}
                            rounded="full"
                            bg={usuario.ativo ? '#10B981' : swissDanger}
                            flexShrink={0}
                          />
                          <Box minW={0}>
                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                              {usuario.nome}
                            </Text>
                            <Text fontSize="xs" color={swissFgMuted} truncate>
                              {usuario.email || 'Sem e-mail'}
                            </Text>
                          </Box>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        <HStack gap={1.5}>
                          <span>{usuario.cpf ? maskCPF(usuario.cpf) : '—'}</span>
                          {usuario.cpf && (
                            <IconButton
                              type="button"
                              aria-label="Copiar CPF"
                              title="Copiar CPF"
                              variant="ghost"
                              size="2xs"
                              color={copiedId === usuario.id ? '#10B981' : swissFgMuted}
                              onClick={(e) => copiarCPF(usuario.id, usuario.cpf, e)}
                            >
                              <Icon icon={copiedId === usuario.id ? 'lucide:check' : 'lucide:copy'} width={12} height={12} />
                            </IconButton>
                          )}
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={swissAccent}>
                          {usuario.roles?.map((cargo) => cargo.nome + (cargo.id === usuario.role_id ? ' (principal)' : '')).join(' · ') || getRoleName(usuario.role)}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={usuario.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissDanger}
                        >
                          {usuario.ativo ? 'ATIVO' : 'INATIVO'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
                        <HStack justify="flex-end" gap={2.5}>
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissFgPrimary}
                            textDecoration="underline"
                            textUnderlineOffset="3px"
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            onClick={() => setUsuarioVisualizando(usuario)}
                          >
                            Permissões
                          </chakra.button>
                          <Can permission="usuario:atualizar">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissFgMuted}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ color: swissFgPrimary }}
                              onClick={() => {
                                setUsuarioEditando(usuario);
                                setIsModalOpen(true);
                              }}
                            >
                              Editar
                            </chakra.button>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Paginação Fixa */}
        {!loading && !erro && usuarios.length > 0 && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            flexShrink={0}
          >
            <Pagination
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              totalRegistros={totalRegistros}
              onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
            />
          </Box>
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
