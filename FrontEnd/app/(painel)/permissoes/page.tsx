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
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Pagination } from '@/components/Pagination';
import { PermissaoFormModal } from '@/components/permissao/PermissaoFormModal';
import { Can } from '@/components/Can';
import { usePermissoes } from './usePermissoes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { Icon } from '@iconify/react';

export default function PermissoesPage() {
  const {
    permissoes,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    permissaoEditando,
    setPermissaoEditando,
    permissaoParaExcluir,
    setPermissaoParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarPermissoes,
  } = usePermissoes();

  const metricas = useMemo(() => {
    const modulos = new Set(permissoes.map((p) => p.nome.split(':')[0])).size;
    const comDescricao = permissoes.filter((p) => Boolean(p.descricao?.trim())).length;
    return { modulos, comDescricao };
  }, [permissoes]);

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarPermissoes('', 1);
  };

  const copiarChave = (chave: string) => {
    navigator.clipboard.writeText(chave);
    toast.success(`Chave "${chave}" copiada!`);
  };

  return (
    <ProtectedRoute permission="permissao:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex direction={{ base: 'column', sm: 'row' }} align={{ base: 'flex-start', sm: 'center' }} justify="space-between" gap={3} flexShrink={0}>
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
                Chaves de acesso granulares disponíveis para cargos e usuários
              </Text>
            </Box>
          </Flex>
          <Can permission="permissao:criar">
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
                setPermissaoEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Nova Permissão
            </Button>
          </Can>
        </Flex>

        {/* KPIs */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} flexShrink={0}>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Total cadastradas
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
                Módulos na página
              </Text>
              <Box color="purple.600" display="inline-flex">
                <Icon icon="lucide:layers" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {metricas.modulos}
            </Text>
          </Box>
          <Box p={3.5} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" color="fg.muted">
                Documentadas (página)
              </Text>
              <Box color="emerald.600" display="inline-flex">
                <Icon icon="lucide:file-text" width={16} height={16} />
              </Box>
            </HStack>
            <Text fontSize="xl" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
              {metricas.comDescricao}
            </Text>
          </Box>
        </SimpleGrid>

        {/* Toolbar */}
        <Flex bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" p={3} direction={{ base: 'column', sm: 'row' }} align={{ base: 'stretch', sm: 'center' }} justify="space-between" gap={3} flexShrink={0}>
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="lg">
            <Box position="relative" flex={1}>
              <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" display="inline-flex">
                <Icon icon="lucide:search" width={15} height={15} />
              </Box>
              <Input
                type="text"
                placeholder="Buscar por chave (ex: paciente:criar) ou descrição..."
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
            onClick={() => carregarPermissoes(buscaInput, paginaAtual)}
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
          >
            <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
              <Icon icon="lucide:refresh-cw" width={15} height={15} />
            </Box>
          </IconButton>
        </Flex>

        {/* Tabela */}
        <Flex flex={1} direction="column" minH={0} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
          <Box flex={1} overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={10} cols={3} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button type="button" size="sm" mt={3} onClick={() => carregarPermissoes(buscaInput, paginaAtual)} bg="brand.600" color="white">
                  Tentar novamente
                </Button>
              </Flex>
            ) : permissoes.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma permissão encontrada"
                  description="Ajuste a busca ou cadastre uma nova permissão."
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
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {permissoes.map((permissao) => {
                    const [modulo] = permissao.nome.split(':');
                    return (
                      <Table.Row key={permissao.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
                        <Table.Cell px={4} py={3}>
                          <HStack gap={2}>
                            <Badge
                              px={2.5}
                              py={1}
                              rounded="md"
                              fontFamily="mono"
                              fontSize="xs"
                              fontWeight="semibold"
                              bg={{ base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.16)' }}
                              color={{ base: 'brand.700', _dark: 'brand.300' }}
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
                              <Badge display={{ base: 'none', md: 'inline-flex' }} px={2} py={0.5} rounded="md" fontSize="2xs" bg="bg.subtle" color="fg.muted">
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

                        <Table.Cell px={4} py={3} textAlign="right">
                          <HStack justify="flex-end" gap={1.5}>
                            <Can permission="permissao:atualizar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="brand"
                                rounded="lg"
                                px={2.5}
                                fontWeight="semibold"
                                cursor="pointer"
                                onClick={() => {
                                  setPermissaoEditando(permissao);
                                  setIsModalOpen(true);
                                }}
                              >
                                <Icon icon="lucide:pencil" width={13} height={13} />
                                Editar
                              </Button>
                            </Can>
                            <Can permission="permissao:excluir">
                              <IconButton
                                type="button"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                color="fg.muted"
                                cursor="pointer"
                                _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                                title="Excluir permissão"
                                aria-label="Excluir permissão"
                                onClick={() => setPermissaoParaExcluir(permissao)}
                              >
                                <Icon icon="lucide:trash-2" width={14} height={14} />
                              </IconButton>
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

      <ConfirmDeleteModal
        isOpen={!!permissaoParaExcluir}
        title="Excluir Permissão?"
        itemName={permissaoParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setPermissaoParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
      <PermissaoFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPermissaoEditando(null);
        }}
        onSuccess={() => carregarPermissoes(buscaInput, paginaAtual)}
        permissaoParaEditar={permissaoEditando}
      />
    </ProtectedRoute>
  );
}
