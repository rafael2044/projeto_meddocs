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
import { Pagination } from '@/components/Pagination';
import { CargoPermissoesModal } from '@/components/cargo/CargoPermissoesModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { CargoFormModal } from '@/components/cargo/CargoFormModal';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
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
    ordering,
    toggleSort,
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

  const kpis = [
    { label: '01 / TOTAL CARGOS', valor: totalRegistros, nota: 'Perfis da instituição' },
    { label: '02 / COM PERMISSÕES', valor: metricas.comPermissoes, nota: 'Nesta página' },
    { label: '03 / MÉDIA / CARGO', valor: metricas.media, nota: 'Chaves vinculadas' },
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
    <ProtectedRoute permission="role:pagina">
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
              CONTROLE DE ACESSO • MEDDOCS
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
              Cargos
            </Heading>
          </Box>

          <Can permission="role:criar">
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
                setRoleEditando(null);
                setIsFormOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Cargo
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: '0px', sm: idx < 2 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', sm: '0px' }}
              borderColor={swissBorder}
            >
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" color={swissFgMuted}>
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
            </Box>
          ))}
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
                placeholder="Filtrar cargo por nome..."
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
              {roles.length} exibidos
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
              onClick={() => carregarRoles(buscaInput, paginaAtual)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Faixa Contextual do Cargo Selecionado */}
        {roleSelecionada && (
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
                  {roleSelecionada.nome}
                </Text>
                <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} truncate>
                  {roleSelecionada.permissoes?.length ?? 0} permissões vinculadas
                </Text>
              </Box>
            </HStack>
            <HStack gap={1.5} flexWrap="wrap">
              <Can permission="role:gerenciar_permissoes">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg={swissInk}
                  color="white"
                  cursor="pointer"
                  _hover={{ bg: swissInkHover }}
                  onClick={() => setRolePermissoes(roleSelecionada)}
                >
                  Gerenciar Permissões
                </Button>
              </Can>
              <Can permission="role:atualizar">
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
                    setRoleEditando(roleSelecionada);
                    setIsFormOpen(true);
                  }}
                >
                  Editar Cargo
                </Button>
              </Can>
              <Can permission="role:excluir">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg="transparent"
                  color={swissDanger}
                  cursor="pointer"
                  onClick={() => setRoleParaExcluir(roleSelecionada)}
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
              <TableSkeleton rows={8} cols={4} />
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
                onClick={() => carregarRoles(buscaInput, paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : roles.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum cargo encontrado"
                description="Ajuste a busca ou cadastre um novo cargo."
                icon={<Icon icon="lucide:shield" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="CARGO" field="nome" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    DESCRIÇÃO
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    PERMISSÕES
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {roles.map((role) => {
                  const selecionado = selecionadoId === role.id;
                  const qtd = role.permissoes?.length ?? 0;
                  return (
                    <Table.Row
                      key={role.id}
                      onClick={() => setSelecionadoId(selecionado ? null : role.id)}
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
                      transition="background-color 0.12s ease"
                      _hover={{ bg: selecionado ? swissActiveBg : swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="sm" fontWeight="600" fontFamily="mono" color={swissFgPrimary}>
                          {role.nome}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} maxW="md" truncate>
                        {role.descricao || (
                          <Text as="span" fontStyle="italic" color={swissFgMuted}>
                            Sem descrição
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={qtd > 0 ? swissAccent : swissFgMuted}>
                          {qtd} {qtd === 1 ? 'chave' : 'chaves'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
                        <HStack justify="flex-end" gap={2.5}>
                          <Can permission="role:gerenciar_permissoes">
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
                              onClick={() => setRolePermissoes(role)}
                            >
                              Permissões
                            </chakra.button>
                          </Can>
                          <Can permission="role:atualizar">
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
                                setRoleEditando(role);
                                setIsFormOpen(true);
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
        {!loading && !erro && (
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
      <CargoFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setRoleEditando(null);
        }}
        onSuccess={() => carregarRoles(buscaInput, paginaAtual)}
        roleParaEditar={roleEditando}
      />
      <CargoPermissoesModal
        isOpen={!!rolePermissoes}
        onClose={() => setRolePermissoes(null)}
        onSuccess={() => carregarRoles(buscaInput, paginaAtual)}
        role={rolePermissoes}
      />
      <ConfirmDeleteModal
        isOpen={!!roleParaExcluir}
        title="Excluir Cargo?"
        itemName={roleParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setRoleParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
    </ProtectedRoute>
  );
}
