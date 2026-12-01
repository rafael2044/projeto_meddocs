'use client';

import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { CategoriaProdutoFormModal } from '@/components/categoria-produto/CategoriaProdutoFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useCategoriaProdutos, FiltroStatusCategoria } from './useCategoriaProdutos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';

export default function CategoriasProdutoPage() {
  const {
    categoriasFiltradas,
    loading,
    erro,
    categoriaParaExcluir,
    setCategoriaParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    categoriaEditando,
    setCategoriaEditando,
    buscaInput,
    setBuscaInput,
    filtroStatus,
    setFiltroStatus,
    handleBusca,
    nomeCategoriaPai,
    alternarStatus,
    confirmarExclusao,
    carregarCategorias,
  } = useCategoriaProdutos();

  return (
    <ProtectedRoute permission="categoria_produto:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* --- CARD DE CABEÇALHO E FILTROS --- */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'center' }} justify="space-between" gap={4}>
            {/* Título & Contador */}
            <HStack gap={3.5}>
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
                <Icon icon="lucide:tags" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} flexWrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Categorias de Produtos
                  </Heading>
                  {!loading && (
                    <Badge
                      display="inline-flex"
                      alignItems="center"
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
                      textTransform="none"
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg="blue.500" />
                      {categoriasFiltradas.length} {categoriasFiltradas.length === 1 ? 'categoria' : 'categorias'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerencie as categorias, subcategorias e regras de controle de produtos
                </Text>
              </Box>
            </HStack>

            {/* Botão Principal */}
            <Can permission="categoria_produto:criar">
              <Button
                type="button"
                onClick={() => {
                  setCategoriaEditando(null);
                  setIsModalOpen(true);
                }}
                px={4}
                py={2.5}
                h="auto"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontWeight="semibold"
                fontSize="sm"
                shadow="md"
                w={{ base: 'full', sm: 'auto' }}
                flexShrink={0}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Nova Categoria
              </Button>
            </Can>
          </Flex>

          {/* Barra de Busca e Filtro */}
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
              flex="1"
              maxW="xl"
              display="flex"
              alignItems="center"
              gap={2}
            >
              <Box position="relative" flex="1">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  pointerEvents="none"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por nome ou sigla da categoria..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  pl={10}
                  pr={4}
                  py={2}
                  h="auto"
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
                />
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
                color="fg.secondary"
                flexShrink={0}
              >
                Buscar
              </Button>
            </chakra.form>

            <HStack justify="flex-end" gap={2}>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: "ATIVAS", label: "Somente Ativas" }, { value: "INATIVAS", label: "Somente Inativas" }, { value: "TODAS", label: "Todas" }] });
                return (
                  <Select.Root collection={_col1} value={String((filtroStatus) ?? '') !== '' ? [String(filtroStatus)] : []} onValueChange={(details) => setFiltroStatus((details.value[0] ?? '') as FiltroStatusCategoria)} size="sm" w="165px" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger px={3.5} py={2} h="auto" fontSize="xs" fontWeight="semibold" rounded="xl" borderColor="border.subtle" bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.5)' }} color="fg.secondary">
                        <Select.ValueText placeholder='Selecione...' truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                          {_col1.items.map((item) => (
                            <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                              <Select.ItemText>{item.label}</Select.ItemText>
                              <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select.Positioner>
                    </Portal>
                  </Select.Root>
                );
              })()}

              <Button
                type="button"
                variant="outline"
                onClick={() => carregarCategorias()}
                disabled={loading}
                title="Atualizar lista"
                px={3}
                py={2}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                color="fg.secondary"
                bg="bg.subtle"
                _hover={{ bg: 'bg.muted' }}
                borderColor="border.subtle"
              >
                <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
                <Text as="span" display={{ base: 'none', sm: 'inline' }}>
                  Atualizar
                </Text>
              </Button>
            </HStack>
          </Flex>
        </Box>

        {/* --- CARD DA TABELA --- */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <TableSkeleton rows={8} cols={5} />
            ) : erro ? (
              <VStack h="full" align="center" justify="center" p={8} textAlign="center" gap={3}>
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                  align="center"
                  justify="center"
                  color="red.500"
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarCategorias()}
                  px={4}
                  py={2}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  rounded="xl"
                  bg="bg.subtle"
                  _hover={{ bg: 'bg.muted' }}
                  color="fg.secondary"
                >
                  Tentar novamente
                </Button>
              </VStack>
            ) : categoriasFiltradas.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma categoria encontrada"
                  description="Não há categorias cadastradas para o termo de busca solicitado."
                  icon={<Icon icon="lucide:tags" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                  zIndex={10}
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w="25%">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Sigla
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Categoria Pai
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Regras de Controle
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                      w={36}
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {categoriasFiltradas.map((categoria: CategoriaProduto) => {
                    const pai = nomeCategoriaPai(categoria);
                    return (
                      <Table.Row
                        key={categoria.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        opacity={!categoria.ativo ? 0.65 : 1}
                        _hover={{
                          bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' },
                        }}
                        transition="background 0.15s"
                      >
                        <Table.Cell px={5} py={3.5}>
                          <HStack gap={3}>
                            <Flex
                              w={8}
                              h={8}
                              rounded="lg"
                              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon icon="lucide:tag" width={16} height={16} />
                            </Flex>
                            <HStack gap={2}>
                              <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                                {categoria.nome}
                              </Text>
                              {!categoria.ativo && (
                                <Badge
                                  px={2}
                                  py={0.5}
                                  rounded="full"
                                  fontSize="10px"
                                  fontWeight="semibold"
                                  textTransform="uppercase"
                                  bg="bg.muted"
                                  color="fg.muted"
                                >
                                  Inativo
                                </Badge>
                              )}
                            </HStack>
                          </HStack>
                        </Table.Cell>

                        <Table.Cell px={5} py={3.5}>
                          <Badge
                            px={2.5}
                            py={1}
                            rounded="lg"
                            fontSize="xs"
                            fontFamily="mono"
                            fontWeight="semibold"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            borderWidth="1px"
                            borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
                          >
                            {categoria.sigla}
                          </Badge>
                        </Table.Cell>

                        <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="sm">
                          {pai !== '—' ? (
                            <HStack
                              display="inline-flex"
                              gap={1.5}
                              fontSize="xs"
                              fontWeight="medium"
                              color="fg.secondary"
                              bg="bg.subtle"
                              px={2.5}
                              py={1}
                              rounded="lg"
                            >
                              <Box color="fg.muted">
                                <Icon icon="lucide:folder-tree" width={14} height={14} />
                              </Box>
                              <Text as="span">{pai}</Text>
                            </HStack>
                          ) : (
                            <Text as="span" fontSize="xs" color="fg.muted">
                              —
                            </Text>
                          )}
                        </Table.Cell>

                        <Table.Cell px={5} py={3.5}>
                          <Flex flexWrap="wrap" gap={1.5}>
                            {categoria.is_antimicrobiano && (
                              <Badge
                                px={2.5}
                                py={0.5}
                                rounded="full"
                                fontSize="xs"
                                fontWeight="semibold"
                                bg={{ base: 'red.50', _dark: 'rgba(136, 19, 55, 0.25)' }}
                                color={{ base: 'red.700', _dark: 'red.400' }}
                                borderWidth="1px"
                                borderColor={{ base: 'red.200', _dark: 'rgba(159, 18, 57, 0.5)' }}
                                textTransform="none"
                              >
                                Antimicrobiano
                              </Badge>
                            )}
                            {categoria.is_psicotropico && (
                              <Badge
                                px={2.5}
                                py={0.5}
                                rounded="full"
                                fontSize="xs"
                                fontWeight="semibold"
                                bg={{ base: 'purple.50', _dark: 'rgba(88, 28, 135, 0.25)' }}
                                color={{ base: 'purple.700', _dark: 'purple.400' }}
                                borderWidth="1px"
                                borderColor={{ base: 'purple.200', _dark: 'rgba(107, 33, 168, 0.5)' }}
                                textTransform="none"
                              >
                                Psicotrópico
                              </Badge>
                            )}
                            {categoria.rastreia_lote_validade && (
                              <Badge
                                px={2.5}
                                py={0.5}
                                rounded="full"
                                fontSize="xs"
                                fontWeight="semibold"
                                bg={{ base: 'green.50', _dark: 'rgba(6, 78, 59, 0.25)' }}
                                color={{ base: 'green.700', _dark: 'green.400' }}
                                borderWidth="1px"
                                borderColor={{ base: 'green.200', _dark: 'rgba(6, 95, 70, 0.5)' }}
                                textTransform="none"
                              >
                                Rastreia lote
                              </Badge>
                            )}
                            {!categoria.is_antimicrobiano &&
                              !categoria.is_psicotropico &&
                              !categoria.rastreia_lote_validade && (
                                <Text as="span" fontSize="xs" color="fg.muted">
                                  —
                                </Text>
                              )}
                          </Flex>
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
                            <Can permission="categoria_produto:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar"
                                title="Editar"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: { base: 'white', _dark: '#334155' },
                                }}
                                onClick={() => {
                                  setCategoriaEditando(categoria);
                                  setIsModalOpen(true);
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={categoria.ativo ? 'Desativar' : 'Ativar'}
                                title={categoria.ativo ? 'Desativar' : 'Ativar'}
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: categoria.ativo
                                    ? { base: 'orange.600', _dark: 'orange.400' }
                                    : { base: 'green.600', _dark: 'green.400' },
                                  bg: { base: 'white', _dark: '#334155' },
                                }}
                                onClick={() => alternarStatus(categoria)}
                              >
                                <Icon icon="lucide:power" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="categoria_produto:excluir">
                              <IconButton
                                type="button"
                                aria-label="Excluir"
                                title="Excluir"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'red.600', _dark: 'red.400' },
                                  bg: { base: 'white', _dark: '#334155' },
                                }}
                                onClick={() => setCategoriaParaExcluir(categoria)}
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
        </Flex>
      </Flex>

      <CategoriaProdutoFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paraEditar={categoriaEditando}
        onSuccess={() => carregarCategorias()}
      />

      <ConfirmDeleteModal
        isOpen={!!categoriaParaExcluir}
        onClose={() => setCategoriaParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Categoria"
        itemName={categoriaParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />
    </ProtectedRoute>
  );
}
