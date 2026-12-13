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
import { Pagination } from '@/components/Pagination';
import { CargoPermissoesModal } from '@/components/cargo/CargoPermissoesModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { CargoFormModal } from '@/components/cargo/CargoFormModal';
import { useRoles } from './useRoles';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function RolesPage() {
  const {
    roles,
    loading,
    erro,
    isFormOpen,
    setIsFormOpen,
    roleEditando,
    setRoleEditando,
    rolePermissoes,
    setRolePermissoes,
    roleParaExcluir,
    setRoleParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarRoles,
  } = useRoles();

  const [selecionadoId, setSelecionadoId] = useState<number | null>(null);

  const metricas = useMemo(() => {
    const comPermissoes = roles.filter((r) => (r.permissoes?.length ?? 0) > 0).length;
    const totalPerms = roles.reduce((acc, r) => acc + (r.permissoes?.length ?? 0), 0);
    const media = roles.length > 0 ? Math.round(totalPerms / roles.length) : 0;
    return { comPermissoes, media };
  }, [roles]);

  const roleSelecionada = useMemo(
    () => roles.find((r) => r.id === selecionadoId) ?? null,
    [roles, selecionadoId],
  );

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarRoles('', 1);
  };

  const renderPainelDetalhes = (role: (typeof roles)[number]) => (
    <Flex
      direction="column"
      h="full"
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      rounded="xl"
      overflow="hidden"
    >
      <Flex px={5} py={4} borderBottomWidth="1px" borderColor="border.subtle" align="center" justify="space-between" gap={3}>
        <HStack gap={3} minW={0}>
          <Flex
            w={9}
            h={9}
            rounded="lg"
            bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Icon icon="lucide:shield" width={17} height={17} />
          </Flex>
          <Box minW={0}>
            <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
              {role.nome}
            </Heading>
            <Text fontSize="xs" color="fg.muted">
              {role.permissoes?.length ?? 0} permissões vinculadas
            </Text>
          </Box>
        </HStack>
        <IconButton type="button" aria-label="Fechar" variant="ghost" size="xs" onClick={() => setSelecionadoId(null)} color="fg.muted">
          <Icon icon="lucide:x" width={16} height={16} />
        </IconButton>
      </Flex>

      <Box flex={1} overflowY="auto" p={5}>
        <Stack gap={4}>
          <Box p={3.5} rounded="lg" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
            <Text fontSize="xs" color="fg.muted" mb={1}>
              Descrição
            </Text>
            <Text fontSize="sm" color="fg.primary">
              {role.descricao || 'Sem descrição informada.'}
            </Text>
          </Box>

          <Stack gap={2} pt={2} borderTopWidth="1px" borderColor="border.subtle">
            <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
              Permissões
            </Text>
            <Can permission="role:gerenciar_permissoes">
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
                onClick={() => setRolePermissoes(role)}
              >
                <Icon icon="lucide:shield-check" width={15} height={15} />
                Gerenciar Permissões
              </Button>
            </Can>

            <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted" mt={2}>
              Cadastro
            </Text>
            <Can permission="role:atualizar">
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
                  setRoleEditando(role);
                  setIsFormOpen(true);
                }}
              >
                <Icon icon="lucide:pencil" width={15} height={15} />
                Editar Cargo
              </Button>
            </Can>
            <Can permission="role:excluir">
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
                onClick={() => setRoleParaExcluir(role)}
              >
                <Icon icon="lucide:trash-2" width={15} height={15} />
                Excluir Cargo
              </Button>
            </Can>
          </Stack>
        </Stack>
      </Box>
    </Flex>
  );

  return (
    <ProtectedRoute permission="role:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex direction={{ base: 'column', sm: 'row' }} align={{ base: 'flex-start', sm: 'center' }} justify="space-between" gap={3} flexShrink={0}>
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
              <Icon icon="material-symbols:badge-outline-sharp" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                Cargos
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Perfis funcionais e matrizes de permissões base da instituição
              </Text>
            </Box>
          </HStack>
          <Can permission="role:criar">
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
                setRoleEditando(null);
                setIsFormOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Novo Cargo
            </Button>
          </Can>
        </Flex>

        {/* KPIs */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} flexShrink={0}>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Total de cargos
              </Text>
              <Box color="brand.600" display="inline-flex">
                <Icon icon="lucide:shield" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {totalRegistros}
            </Text>
          </Box>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Com permissões (página)
              </Text>
              <Box color="emerald.600" display="inline-flex">
                <Icon icon="lucide:shield-check" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {metricas.comPermissoes}
            </Text>
          </Box>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Média de permissões / cargo
              </Text>
              <Box color="purple.600" display="inline-flex">
                <Icon icon="lucide:layers" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {metricas.media}
            </Text>
          </Box>
        </SimpleGrid>

        {/* Toolbar */}
        <Flex bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" p={3} direction={{ base: 'column', sm: 'row' }} align={{ base: 'stretch', sm: 'center' }} justify="space-between" gap={3} flexShrink={0}>
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="md">
            <Box position="relative" flex={1}>
              <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" display="inline-flex">
                <Icon icon="lucide:search" width={15} height={15} />
              </Box>
              <Input
                type="text"
                placeholder="Buscar cargo por nome ou descrição..."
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
                <IconButton type="button" onClick={limparBusca} aria-label="Limpar busca" variant="ghost" size="2xs" position="absolute" right={2} top="50%" transform="translateY(-50%)" color="fg.muted">
                  <Icon icon="lucide:x" width={14} height={14} />
                </IconButton>
              )}
            </Box>
            <Button type="submit" size="sm" h="38px" px={4} rounded="xl" fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" cursor="pointer" flexShrink={0}>
              Buscar
            </Button>
          </chakra.form>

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
            onClick={() => carregarRoles(buscaInput, paginaAtual)}
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
          >
            <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
              <Icon icon="lucide:refresh-cw" width={15} height={15} />
            </Box>
          </IconButton>
        </Flex>

        {/* Tabela + Master-Detail */}
        <Flex flex={1} minH={0} gap={4}>
          <Flex flex={1} direction="column" minH={0} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
            <Box flex={1} overflowX="auto" overflowY="auto" w="full">
              {loading ? (
                <Box p={4}>
                  <TableSkeleton rows={8} cols={3} />
                </Box>
              ) : erro ? (
                <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    Erro ao carregar cargos
                  </Text>
                  <Text fontSize="xs" color="red.500" mt={1}>
                    {erro}
                  </Text>
                  <Button type="button" size="sm" mt={4} onClick={() => carregarRoles(buscaInput, paginaAtual)} bg="brand.600" color="white">
                    Tentar novamente
                  </Button>
                </Flex>
              ) : roles.length === 0 ? (
                <Flex h="full" align="center" justify="center">
                  <EmptyState
                    title="Nenhum cargo encontrado"
                    description="Não há cargos cadastrados para o termo informado."
                    icon={<Icon icon="lucide:briefcase" width={28} height={28} />}
                  />
                </Flex>
              ) : (
                <Table.Root size="sm" w="full" whiteSpace="nowrap">
                  <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={5}>
                    <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Cargo
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Descrição
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                        Ações
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body fontSize="sm">
                    {roles.map((role) => {
                      const selecionado = selecionadoId === role.id;
                      return (
                        <Table.Row
                          key={role.id}
                          onClick={() => setSelecionadoId(selecionado ? null : role.id)}
                          cursor="pointer"
                          borderBottomWidth="1px"
                          borderColor="border.subtle"
                          bg={selecionado ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.12)' } : undefined}
                          _hover={{ bg: selecionado ? undefined : 'bg.subtle' }}
                        >
                          <Table.Cell px={4} py={3}>
                            <HStack gap={3}>
                              <Flex
                                w={8}
                                h={8}
                                rounded="lg"
                                bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                                color={{ base: 'brand.600', _dark: 'brand.400' }}
                                align="center"
                                justify="center"
                                flexShrink={0}
                              >
                                <Icon icon="lucide:shield" width={15} height={15} />
                              </Flex>
                              <Box>
                                <Text fontWeight="semibold" color="fg.primary">
                                  {role.nome}
                                </Text>
                                {role.permissoes && (
                                  <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" bg="bg.subtle" color="fg.muted" textTransform="none">
                                    {role.permissoes.length} {role.permissoes.length === 1 ? 'permissão' : 'permissões'}
                                  </Badge>
                                )}
                              </Box>
                            </HStack>
                          </Table.Cell>

                          <Table.Cell px={4} py={3} fontSize="xs" color="fg.secondary" whiteSpace="normal" maxW="xl">
                            {role.descricao || (
                              <Text as="span" color="fg.muted" fontStyle="italic">
                                Sem descrição
                              </Text>
                            )}
                          </Table.Cell>

                          <Table.Cell px={4} py={3} textAlign="right" onClick={(e) => e.stopPropagation()}>
                            <HStack justify="flex-end" gap={1.5}>
                              <Can permission="role:gerenciar_permissoes">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="subtle"
                                  colorPalette="brand"
                                  rounded="lg"
                                  px={2.5}
                                  fontWeight="semibold"
                                  cursor="pointer"
                                  onClick={() => setRolePermissoes(role)}
                                >
                                  <Icon icon="lucide:shield-check" width={13} height={13} />
                                  Permissões
                                </Button>
                              </Can>
                              <Can permission="role:atualizar">
                                <IconButton
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  rounded="lg"
                                  aria-label="Editar cargo"
                                  title="Editar cadastro"
                                  color="fg.muted"
                                  cursor="pointer"
                                  _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                                  onClick={() => {
                                    setRoleEditando(role);
                                    setIsFormOpen(true);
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
                                onClick={() => setSelecionadoId(selecionado ? null : role.id)}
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

            {!loading && !erro && roles.length > 0 && (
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

          {roleSelecionada && (
            <Box display={{ base: 'none', xl: 'block' }} w="320px" flexShrink={0} h="full">
              {renderPainelDetalhes(roleSelecionada)}
            </Box>
          )}
        </Flex>

        {roleSelecionada && (
          <Flex display={{ base: 'flex', xl: 'none' }} position="fixed" inset={0} bg="rgba(15, 23, 42, 0.5)" zIndex={150} justify="flex-end" onClick={() => setSelecionadoId(null)}>
            <Box w="full" maxW="360px" h="full" p={3} onClick={(e) => e.stopPropagation()}>
              {renderPainelDetalhes(roleSelecionada)}
            </Box>
          </Flex>
        )}
      </Flex>

      <ConfirmDeleteModal
        isOpen={!!roleParaExcluir}
        title="Excluir Cargo?"
        itemName={roleParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setRoleParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
      <CargoFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={() => carregarRoles(buscaInput, paginaAtual)}
        roleParaEditar={roleEditando}
      />
      <CargoPermissoesModal
        isOpen={!!rolePermissoes}
        onClose={() => setRolePermissoes(null)}
        role={rolePermissoes}
        onSuccess={() => carregarRoles(buscaInput, paginaAtual)}
      />
    </ProtectedRoute>
  );
}
