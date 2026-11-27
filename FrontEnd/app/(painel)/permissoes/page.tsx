'use client';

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
        {/* --- CARD DE CABEÇALHO E BUSCA --- */}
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
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* Título & Contador */}
            <Flex align="center" gap={3.5}>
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
                <Icon icon="lucide:key-round" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Gestão de Permissões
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
                      borderWidth="1px"
                      borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
                    >
                      <Box as="span" w="6px" h="6px" rounded="full" bg="blue.500" />
                      <span>
                        {totalRegistros} {totalRegistros === 1 ? 'permissão' : 'permissões'}
                      </span>
                    </HStack>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Administre as regras de acesso granulares do sistema
                </Text>
              </Box>
            </Flex>

            {/* Botão Principal */}
            <Can permission="permissao:criar">
              <Button
                type="button"
                onClick={() => {
                  setPermissaoEditando(null);
                  setIsModalOpen(true);
                }}
                px={4}
                py={2.5}
                h="auto"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                _active={{ transform: 'scale(0.98)' }}
                color="white"
                rounded="xl"
                fontWeight="semibold"
                fontSize="sm"
                shadow="md"
                gap={2}
                w={{ base: 'full', sm: 'auto' }}
                flexShrink={0}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Nova Permissão
              </Button>
            </Can>
          </Flex>

          {/* Barra de Busca e Ações Rápidas */}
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
              position="relative"
              flex={1}
              maxW="xl"
              display="flex"
              alignItems="center"
              gap={2}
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
                  placeholder="Buscar por chave (ex: paciente:criar) ou descrição..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={10}
                  pr={9}
                  py={2}
                  h="auto"
                  fontSize="sm"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.5)' }}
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
                    rounded="md"
                    color="fg.muted"
                    _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                  </IconButton>
                )}
              </Box>
              <Button
                type="submit"
                px={3.5}
                py={2}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg="bg.subtle"
                _hover={{ bg: 'bg.muted' }}
                color="fg.primary"
                flexShrink={0}
              >
                Buscar
              </Button>
            </chakra.form>

            <Flex align="center" justify="flex-end" gap={2}>
              <Button
                type="button"
                onClick={() => carregarPermissoes(buscaInput, paginaAtual)}
                disabled={loading}
                title="Atualizar lista"
                variant="outline"
                px={3}
                py={2}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                color="fg.secondary"
                bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.6)' }}
                _hover={{ bg: 'bg.subtle' }}
                borderColor="border.subtle"
                gap={1.5}
              >
                <Box
                  as="span"
                  display="inline-flex"
                  animation={loading ? 'spin 1s linear infinite' : undefined}
                >
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
                <Box as="span" display={{ base: 'none', sm: 'inline' }}>
                  Atualizar
                </Box>
              </Button>
            </Flex>
          </Flex>
        </Box>

        {/* --- CARD DA TABELA --- */}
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
              <TableSkeleton rows={10} cols={3} />
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                  align="center"
                  justify="center"
                  color="red.500"
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarPermissoes(buscaInput, paginaAtual)}
                  mt={3}
                  px={4}
                  py={2}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  rounded="xl"
                  bg="bg.subtle"
                  _hover={{ bg: 'bg.muted' }}
                  color="fg.primary"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : permissoes.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma permissão encontrada"
                  description="Tente ajustar seus filtros ou cadastre uma nova permissão."
                  icon={<Icon icon="lucide:key-round" width={24} height={24} />}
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
                      Nome (Chave)
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none" textAlign="right" w="7rem">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {permissoes.map((permissao) => {
                    const [modulo] = permissao.nome.split(':');
                    return (
                      <Table.Row
                        key={permissao.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                        transition="background-color 0.15s ease"
                      >
                        <Table.Cell px={5} py={3.5}>
                          <HStack display="inline-flex" gap={2}>
                            <HStack
                              as="span"
                              display="inline-flex"
                              gap={1.5}
                              fontFamily="mono"
                              fontSize="xs"
                              fontWeight="semibold"
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              borderWidth="1px"
                              borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
                              px={3}
                              py={1}
                              rounded="lg"
                            >
                              <Icon icon="lucide:key" width={14} height={14} />
                              <span>{permissao.nome}</span>
                            </HStack>
                            <IconButton
                              type="button"
                              onClick={() => copiarChave(permissao.nome)}
                              title="Copiar chave"
                              aria-label="Copiar chave"
                              variant="ghost"
                              size="2xs"
                              p={1.5}
                              h="auto"
                              minW="auto"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' },
                              }}
                            >
                              <Icon icon="lucide:copy" width={14} height={14} />
                            </IconButton>
                            {modulo && (
                              <Box
                                as="span"
                                display={{ base: 'none', md: 'inline-flex' }}
                                alignItems="center"
                                px={2}
                                py={0.5}
                                rounded="md"
                                fontSize="0.6875rem"
                                fontWeight="semibold"
                                textTransform="uppercase"
                                letterSpacing="wide"
                                bg="bg.subtle"
                                color="fg.muted"
                              >
                                {modulo}
                              </Box>
                            )}
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="sm" maxW="md" truncate>
                          {permissao.descricao || (
                            <Text as="span" fontSize="xs" fontStyle="italic" color="fg.muted">
                              Sem descrição informada
                            </Text>
                          )}
                        </Table.Cell>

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
                            <Can permission="permissao:atualizar">
                              <IconButton
                                type="button"
                                onClick={() => {
                                  setPermissaoEditando(permissao);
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
                                title="Editar permissão"
                                aria-label="Editar permissão"
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="permissao:excluir">
                              <IconButton
                                type="button"
                                onClick={() => setPermissaoParaExcluir(permissao)}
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
                                title="Excluir permissão"
                                aria-label="Excluir permissão"
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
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

          {/* --- PAGINAÇÃO --- */}
          {!loading && !erro && (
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
