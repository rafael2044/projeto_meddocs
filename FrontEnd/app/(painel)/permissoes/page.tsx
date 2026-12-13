'use client';

import { useMemo } from 'react';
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
  Spinner,
  Stack,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Pagination } from '@/components/Pagination';
import { Can } from '@/components/Can';
import { FiltroStatusPermissao, usePermissoes } from './usePermissoes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { Icon } from '@iconify/react';

export default function PermissoesPage() {
  const {
    permissoes,
    loading,
    erro,
    filtroStatus,
    alterarFiltroStatus,
    permissaoParaAlternar,
    setPermissaoParaAlternar,
    isAlternando,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    handleBusca,
    confirmarAlternarStatus,
    carregarPermissoes,
  } = usePermissoes();

  const metricas = useMemo(() => {
    const ativas = permissoes.filter((p) => p.ativo !== false).length;
    const inativas = permissoes.filter((p) => p.ativo === false).length;
    return { ativas, inativas };
  }, [permissoes]);

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarPermissoes('', 1, filtroStatus);
  };

  const copiarChave = (chave: string) => {
    navigator.clipboard.writeText(chave);
    toast.success(`Chave "${chave}" copiada!`);
  };

  return (
    <ProtectedRoute permission="permissao:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'flex-start', sm: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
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
              <Icon icon="lucide:key-round" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                Permissões
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Catálogo de chaves de acesso do sistema — ative ou desative globalmente para perfis não-administradores
              </Text>
            </Box>
          </Flex>
        </Flex>

        {/* KPIs */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} flexShrink={0}>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Total encontradas
              </Text>
              <Box color="brand.600" display="inline-flex">
                <Icon icon="lucide:key-round" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {totalRegistros}
            </Text>
          </Box>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Ativas (página)
              </Text>
              <Box color="emerald.600" display="inline-flex">
                <Icon icon="lucide:shield-check" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {metricas.ativas}
            </Text>
          </Box>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Inativas (página)
              </Text>
              <Box color="rose.600" display="inline-flex">
                <Icon icon="lucide:shield-off" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {metricas.inativas}
            </Text>
          </Box>
        </SimpleGrid>

        {/* Toolbar */}
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="xl"
          p={3}
          direction={{ base: 'column', md: 'row' }}
          align={{ base: 'stretch', md: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="lg">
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
                placeholder="Buscar por chave (ex: paciente:criar)..."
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
            <Button
              type="submit"
              size="sm"
              h="38px"
              px={4}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              variant="subtle"
              colorPalette="brand"
              cursor="pointer"
              flexShrink={0}
            >
              Buscar
            </Button>
          </chakra.form>

          <HStack gap={2} justify="flex-end">
            <HStack p={1} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" gap={0.5}>
              {(
                [
                  { id: 'TODAS', label: 'Todas' },
                  { id: 'ATIVAS', label: 'Ativas' },
                  { id: 'INATIVAS', label: 'Inativas' },
                ] as { id: FiltroStatusPermissao; label: string }[]
              ).map((opt) => (
                <chakra.button
                  key={opt.id}
                  type="button"
                  onClick={() => alterarFiltroStatus(opt.id)}
                  px={3}
                  py={1.5}
                  rounded="lg"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={filtroStatus === opt.id ? 'bg.surface' : 'transparent'}
                  color={filtroStatus === opt.id ? 'fg.primary' : 'fg.muted'}
                  shadow={filtroStatus === opt.id ? 'xs' : 'none'}
                  cursor="pointer"
                >
                  {opt.label}
                </chakra.button>
              ))}
            </HStack>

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
              onClick={() => carregarPermissoes(buscaInput, paginaAtual, filtroStatus)}
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={15} height={15} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Tabela */}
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
                <TableSkeleton rows={10} cols={4} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  size="sm"
                  mt={3}
                  onClick={() => carregarPermissoes(buscaInput, paginaAtual, filtroStatus)}
                  bg="brand.600"
                  color="white"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : permissoes.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma permissão encontrada"
                  description="Ajuste a busca ou o filtro de status."
                  icon={<Icon icon="lucide:key-round" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" whiteSpace="nowrap">
                <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={5}>
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Chave
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                      Ação
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {permissoes.map((permissao) => {
                    const [modulo] = permissao.nome.split(':');
                    const ativa = permissao.ativo !== false;
                    return (
                      <Table.Row
                        key={permissao.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        opacity={ativa ? 1 : 0.72}
                        _hover={{ bg: 'bg.subtle' }}
                      >
                        <Table.Cell px={4} py={3}>
                          <HStack gap={2}>
                            <Badge
                              px={2.5}
                              py={1}
                              rounded="md"
                              fontFamily="mono"
                              fontSize="xs"
                              fontWeight="semibold"
                              bg={
                                ativa
                                  ? { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }
                                  : { base: 'slate.100', _dark: 'slate.800' }
                              }
                              color={
                                ativa
                                  ? { base: 'brand.700', _dark: 'brand.300' }
                                  : 'fg.muted'
                              }
                              textTransform="none"
                            >
                              {permissao.nome}
                            </Badge>
                            <IconButton
                              type="button"
                              onClick={() => copiarChave(permissao.nome)}
                              title="Copiar chave"
                              aria-label="Copiar chave"
                              variant="ghost"
                              size="2xs"
                              color="fg.muted"
                              _hover={{ color: 'brand.600' }}
                            >
                              <Icon icon="lucide:copy" width={13} height={13} />
                            </IconButton>
                            {modulo && (
                              <Badge
                                display={{ base: 'none', md: 'inline-flex' }}
                                px={2}
                                py={0.5}
                                rounded="md"
                                fontSize="2xs"
                                bg="bg.subtle"
                                color="fg.muted"
                              >
                                {modulo}
                              </Badge>
                            )}
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px={4} py={3} color="fg.secondary" fontSize="sm" maxW="md" truncate>
                          {permissao.descricao || (
                            <Text as="span" fontSize="xs" fontStyle="italic" color="fg.muted">
                              Sem descrição
                            </Text>
                          )}
                        </Table.Cell>

                        <Table.Cell px={4} py={3}>
                          <Badge
                            px={2.5}
                            py={0.5}
                            rounded="full"
                            fontSize="2xs"
                            fontWeight="semibold"
                            bg={
                              ativa
                                ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' }
                                : { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.16)' }
                            }
                            color={
                              ativa
                                ? { base: 'emerald.700', _dark: 'emerald.300' }
                                : { base: 'rose.700', _dark: 'rose.300' }
                            }
                          >
                            {ativa ? 'Ativa' : 'Inativa'}
                          </Badge>
                        </Table.Cell>

                        <Table.Cell px={4} py={3} textAlign="right">
                          <HStack justify="flex-end" gap={1.5}>
                            <Can permission="permissao:atualizar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette={ativa ? 'rose' : 'emerald'}
                                rounded="lg"
                                px={2.5}
                                fontWeight="semibold"
                                cursor="pointer"
                                onClick={() => setPermissaoParaAlternar(permissao)}
                              >
                                <Icon
                                  icon={ativa ? 'lucide:shield-off' : 'lucide:shield-check'}
                                  width={13}
                                  height={13}
                                />
                                {ativa ? 'Desativar' : 'Ativar'}
                              </Button>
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

          {!loading && !erro && (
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
      </Flex>

      {/* Modal de Confirmação de Ativação/Desativação */}
      {permissaoParaAlternar && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={1000}
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          align="center"
          justify="center"
          p={4}
          onClick={() => !isAlternando && setPermissaoParaAlternar(null)}
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="xl"
            maxW="md"
            w="full"
            p={6}
            onClick={(e) => e.stopPropagation()}
          >
            <Stack gap={4}>
              <Flex align="center" gap={3}>
                <Flex
                  w={10}
                  h={10}
                  rounded="xl"
                  align="center"
                  justify="center"
                  flexShrink={0}
                  bg={
                    permissaoParaAlternar.ativo
                      ? { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.16)' }
                      : { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.16)' }
                  }
                  color={
                    permissaoParaAlternar.ativo
                      ? { base: 'rose.600', _dark: 'rose.400' }
                      : { base: 'emerald.600', _dark: 'emerald.400' }
                  }
                >
                  <Icon
                    icon={permissaoParaAlternar.ativo ? 'lucide:shield-off' : 'lucide:shield-check'}
                    width={20}
                    height={20}
                  />
                </Flex>
                <Box>
                  <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                    {permissaoParaAlternar.ativo ? 'Desativar permissão?' : 'Reativar permissão?'}
                  </Heading>
                  <Text fontSize="xs" fontFamily="mono" color="fg.muted" mt={0.5}>
                    {permissaoParaAlternar.nome}
                  </Text>
                </Box>
              </Flex>

              <Text fontSize="sm" color="fg.secondary" lineHeight="relaxed">
                {permissaoParaAlternar.ativo
                  ? 'Ao desativar esta permissão, todos os usuários e cargos (exceto ADMINISTRADOR) perderão imediatamente o acesso a esta ação. Os vínculos dos cargos são preservados para quando desejar reativar.'
                  : 'Ao reativar esta permissão, todos os cargos e usuários que já possuíam vínculo voltarão a ter acesso automaticamente.'}
              </Text>

              <HStack justify="flex-end" gap={2} pt={2}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  rounded="xl"
                  borderColor="border.input"
                  disabled={isAlternando}
                  onClick={() => setPermissaoParaAlternar(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  rounded="xl"
                  colorPalette={permissaoParaAlternar.ativo ? 'rose' : 'emerald'}
                  bg={permissaoParaAlternar.ativo ? 'rose.600' : 'emerald.600'}
                  color="white"
                  _hover={{ bg: permissaoParaAlternar.ativo ? 'rose.700' : 'emerald.700' }}
                  disabled={isAlternando}
                  onClick={confirmarAlternarStatus}
                >
                  {isAlternando && <Spinner size="xs" mr={1.5} />}
                  {permissaoParaAlternar.ativo ? 'Desativar' : 'Ativar'}
                </Button>
              </HStack>
            </Stack>
          </Box>
        </Flex>
      )}
    </ProtectedRoute>
  );
}
