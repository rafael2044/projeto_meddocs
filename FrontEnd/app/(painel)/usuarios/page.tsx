'use client';

import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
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

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [usuarioParaReset, setUsuarioParaReset] = useState<Usuario | null>(null);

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
    setPaginaAtual(1);
    carregarUsuarios('', 1);
  };

  const renderBadgeRole = (roleData: any) => {
    const roleName =
      typeof roleData === 'string' ? roleData : roleData?.nome || 'Desconhecido';
    return (
      <HStack
        as="span"
        display="inline-flex"
        gap={1.5}
        px={2.5}
        py={1}
        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
        color={{ base: 'blue.600', _dark: 'blue.400' }}
        fontSize="xs"
        fontWeight="semibold"
        rounded="lg"
      >
        <Icon icon="lucide:shield" width={14} height={14} />
        <span>{roleName}</span>
      </HStack>
    );
  };

  const renderBadgeStatus = (ativo: boolean) => {
    return ativo ? (
      <HStack
        as="span"
        display="inline-flex"
        gap={1.5}
        px={2.5}
        py={0.5}
        rounded="full"
        fontSize="xs"
        fontWeight="semibold"
        bg={{ base: '#ecfdf5', _dark: 'rgba(2, 44, 34, 0.4)' }}
        color={{ base: '#047857', _dark: '#6ee7b7' }}
        borderWidth="1px"
        borderColor={{ base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.5)' }}
      >
        <Box as="span" w="6px" h="6px" rounded="full" bg="#10b981" />
        <span>Ativo</span>
      </HStack>
    ) : (
      <HStack
        as="span"
        display="inline-flex"
        gap={1.5}
        px={2.5}
        py={0.5}
        rounded="full"
        fontSize="xs"
        fontWeight="semibold"
        bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
        color={{ base: 'red.700', _dark: 'red.300' }}
        borderWidth="1px"
        borderColor={{ base: 'rgba(254, 202, 202, 0.7)', _dark: 'rgba(153, 27, 27, 0.5)' }}
      >
        <Box as="span" w="6px" h="6px" rounded="full" bg="red.500" />
        <span>Inativo</span>
      </HStack>
    );
  };

  return (
    <ProtectedRoute permission="usuario:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* TOP HEADER & ACTION BAR CARD */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* TÍTULO E INDICADOR */}
            <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="material-symbols:account-circle" width={28} height={28} />
              </Flex>
              <Box>
                <Flex wrap="wrap" align="center" gap={2.5}>
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Usuários
                  </Heading>
                  {!loading && (
                    <HStack
                      as="span"
                      display="inline-flex"
                      gap={1.5}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Box
                        as="span"
                        w="6px"
                        h="6px"
                        rounded="full"
                        bg={{ base: 'blue.600', _dark: 'blue.400' }}
                      />
                      <span>
                        {totalRegistros} {totalRegistros === 1 ? 'usuário' : 'usuários'}
                      </span>
                    </HStack>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerencie contas de acesso, cargos vinculados e permissões granulares do sistema
                </Text>
              </Box>
            </Flex>

            {/* BOTÃO DE AÇÃO */}
            <Flex align="center" gap={2.5}>
              <Can permission="usuario:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setUsuarioEditando(null);
                    setIsModalOpen(true);
                  }}
                  size="sm"
                  px={4}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg="blue.600"
                  color="white"
                  _hover={{ bg: 'blue.700' }}
                  _active={{ transform: 'scale(0.98)' }}
                  shadow="md"
                  w={{ base: 'full', sm: 'auto' }}
                  gap={2}
                >
                  <Icon icon="lucide:user-plus" width={16} height={16} />
                  Novo Acesso
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* BARRA DE BUSCA E ATUALIZAÇÃO */}
          <Flex
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap={3}
          >
            <chakra.form
              onSubmit={handleBusca}
              display="flex"
              alignItems="center"
              gap={2}
              flex={1}
              maxW="md"
            >
              <Box position="relative" flex={1}>
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar usuário por nome, CPF ou e-mail..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={10}
                  pr={9}
                  py={2}
                  h="auto"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
                  fontSize="sm"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    outline: 'none',
                  }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    onClick={limparBusca}
                    title="Limpar busca"
                    aria-label="Limpar busca"
                    variant="ghost"
                    size="2xs"
                    position="absolute"
                    right={2}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    _hover={{ color: 'fg.primary' }}
                    rounded="md"
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                  </IconButton>
                )}
              </Box>
              <Button
                type="submit"
                size="sm"
                px={4}
                py={2}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: '#0f172a', _dark: '#1e293b' }}
                color="white"
                _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
                flexShrink={0}
              >
                Buscar
              </Button>
            </chakra.form>

            <Flex align="center" justify="flex-end" gap={2}>
              <Button
                type="button"
                onClick={() => carregarUsuarios(buscaInput, paginaAtual)}
                disabled={loading}
                title="Atualizar lista"
                variant="outline"
                size="sm"
                px={3}
                py={1.5}
                h="auto"
                rounded="xl"
                borderColor="border.subtle"
                fontSize="xs"
                fontWeight="medium"
                color="fg.secondary"
                _hover={{ bg: 'bg.subtle' }}
                gap={1.5}
              >
                <Box
                  as="span"
                  display="inline-flex"
                  color={loading ? 'blue.600' : undefined}
                  animation={loading ? 'spin 1s linear infinite' : undefined}
                >
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
                <span>Atualizar</span>
              </Button>
            </Flex>
          </Flex>
        </Box>

        {/* CARD PRINCIPAL DA TABELA */}
        <Flex
          flex={1}
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex={1} overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={6} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                  align="center"
                  justify="center"
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Erro ao carregar usuários
                </Text>
                <Text fontSize="xs" color={{ base: 'red.600', _dark: 'red.400' }} mt={1} maxW="md">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarUsuarios(buscaInput, paginaAtual)}
                  mt={4}
                  px={4}
                  py={2}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: '#0f172a', _dark: '#1e293b' }}
                  color="white"
                  _hover={{ opacity: 0.9 }}
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : usuarios.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum usuário encontrado"
                  description="Não foram encontrados usuários com os critérios selecionados."
                  icon={<Icon icon="lucide:shield-user" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(12px)"
                  zIndex={10}
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Usuário
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none" w="11rem">
                      CPF
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      E-mail
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none" w="11rem">
                      Nível de Acesso
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none" w="8rem">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none" w="9rem" textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {usuarios.map((usuario) => (
                    <Table.Row
                      key={usuario.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background-color 0.15s ease"
                      opacity={!usuario.ativo ? 0.65 : 1}
                    >
                      {/* USUÁRIO (AVATAR + NOME + ID) */}
                      <Table.Cell px={5} py={3.5}>
                        <Flex align="center" gap={3.5}>
                          <Flex
                            w={10}
                            h={10}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            align="center"
                            justify="center"
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                            <HStack gap={2} mt={0.5} fontSize="xs" color="fg.muted">
                              <Text as="span" fontSize="11px" fontWeight="medium" color="fg.muted">
                                ID #{usuario.id}
                              </Text>
                              {usuario.profissional_id && (
                                <>
                                  <Text as="span" opacity={0.5}>•</Text>
                                  <HStack
                                    as="span"
                                    display="inline-flex"
                                    gap={1}
                                    fontSize="11px"
                                    fontWeight="medium"
                                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                                  >
                                    <Icon icon="lucide:stethoscope" width={12} height={12} />
                                    <span>Profissional vinculado</span>
                                  </HStack>
                                </>
                              )}
                            </HStack>
                          </Box>
                        </Flex>
                      </Table.Cell>

                      {/* CPF */}
                      <Table.Cell px={5} py={3.5}>
                        {usuario.cpf ? (
                          <HStack
                            display="inline-flex"
                            gap={1.5}
                            fontFamily="mono"
                            fontSize="xs"
                            fontWeight="medium"
                            color="fg.secondary"
                            bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.4)' }}
                            px={2.5}
                            py={1}
                            rounded="lg"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <span>{maskCPF(usuario.cpf)}</span>
                            <IconButton
                              type="button"
                              onClick={() => copiarCPF(usuario.id, usuario.cpf)}
                              title="Copiar CPF"
                              aria-label="Copiar CPF"
                              variant="ghost"
                              size="2xs"
                              minW="auto"
                              h="auto"
                              p={0.5}
                              color={copiedId === usuario.id ? '#10b981' : 'fg.muted'}
                              _hover={{ color: { base: 'blue.600', _dark: 'blue.400' } }}
                            >
                              <Icon
                                icon={copiedId === usuario.id ? 'lucide:check' : 'lucide:copy'}
                                width={14}
                                height={14}
                              />
                            </IconButton>
                          </HStack>
                        ) : (
                          <Text as="span" fontSize="xs" color="fg.muted" fontStyle="italic">
                            Não informado
                          </Text>
                        )}
                      </Table.Cell>

                      {/* E-MAIL */}
                      <Table.Cell px={5} py={3.5}>
                        <HStack
                          display="inline-flex"
                          gap={1.5}
                          fontSize="xs"
                          fontWeight="medium"
                          color="fg.secondary"
                          textTransform="lowercase"
                        >
                          <Box as="span" color="fg.muted" flexShrink={0} display="inline-flex">
                            <Icon icon="lucide:mail" width={14} height={14} />
                          </Box>
                          <span>{usuario.email || '-'}</span>
                        </HStack>
                      </Table.Cell>

                      {/* CARGO / ROLE */}
                      <Table.Cell px={5} py={3.5}>{renderBadgeRole(usuario.role?.nome)}</Table.Cell>

                      {/* STATUS */}
                      <Table.Cell px={5} py={3.5}>{renderBadgeStatus(usuario.ativo)}</Table.Cell>

                      {/* AÇÕES */}
                      <Table.Cell px={5} py={3.5} textAlign="right">
                        <HStack
                          display="inline-flex"
                          justify="flex-end"
                          gap={1}
                          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <IconButton
                            type="button"
                            onClick={() => setUsuarioVisualizando(usuario)}
                            variant="ghost"
                            size="xs"
                            p={1.5}
                            h="auto"
                            minW="auto"
                            color="fg.muted"
                            _hover={{
                              color: { base: '#059669', _dark: '#34d399' },
                              bg: 'bg.surface',
                            }}
                            rounded="lg"
                            title="Visualizar Permissões"
                            aria-label="Visualizar Permissões"
                          >
                            <Icon icon="lucide:eye" width={16} height={16} />
                          </IconButton>

                          <Can permission="usuario:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => {
                                setUsuarioEditando(usuario);
                                setIsModalOpen(true);
                              }}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              h="auto"
                              minW="auto"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                              title="Editar / Desativar"
                              aria-label="Editar / Desativar"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>

                          {podeResetarSenha && (
                            <IconButton
                              type="button"
                              onClick={() => setUsuarioParaReset(usuario)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              h="auto"
                              minW="auto"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                              title="Resetar senha"
                              aria-label={`Resetar senha de ${usuario.nome}`}
                            >
                              <Icon icon="lucide:key-round" width={16} height={16} />
                            </IconButton>
                          )}

                          <Can permission="permissao:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => setUsuarioPermissoes(usuario)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              h="auto"
                              minW="auto"
                              color="fg.muted"
                              _hover={{
                                color: { base: '#d97706', _dark: '#fbbf24' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                              title="Gerenciar Permissões de Exceção"
                              aria-label="Gerenciar Permissões de Exceção"
                            >
                              <Icon icon="lucide:shield-plus" width={16} height={16} />
                            </IconButton>
                          </Can>

                          <Can permission="usuario:excluir">
                            <IconButton
                              type="button"
                              onClick={() => setUsuarioParaExcluir(usuario)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              h="auto"
                              minW="auto"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'red.600', _dark: 'red.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                              title="Excluir Usuário"
                              aria-label="Excluir Usuário"
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && usuarios.length > 0 && (
            <Box
              px={5}
              py={3.5}
              bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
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
      </Flex>

      {/* --- MODAIS --- */}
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
