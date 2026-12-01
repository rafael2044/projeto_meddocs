'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Portal,
  Select,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { MedicamentoFormModal } from '@/components/medicamento/MedicamentoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { useProdutosPendentes, FiltroStatus, FiltroResponsavel } from './useProdutosPendentes';

export default function ProdutosPendentesPage() {
  const {
    produtos,
    loading,
    erro,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    busca,
    filtroStatus,
    setFiltroStatus,
    filtroResponsavel,
    setFiltroResponsavel,
    isModalOpen,
    setIsModalOpen,
    produtoSelecionado,
    handleBusca,
    abrirMedicamento,
    carregarProdutos,
    categoriaLabel,
  } = useProdutosPendentes();

  const responsavelCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'TODOS', label: 'Responsável: Todos' },
          { value: 'FARMACIA', label: 'Farmácia' },
          { value: 'NUTRICAO', label: 'Nutrição' },
        ],
      }),
    []
  );

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'TODOS', label: 'Status: Todos' },
          { value: 'PENDENTE', label: 'Pendentes' },
          { value: 'COMPLETO', label: 'Completos' },
        ],
      }),
    []
  );

  return (
    <ProtectedRoute permission="medicamento:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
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
              <Icon icon="lucide:package-plus" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Produtos Pendentes
                </Heading>
                {!loading && !erro && (
                  <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                    {totalRegistros} {totalRegistros === 1 ? 'produto' : 'produtos'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Gerencie o cadastro complementar dos medicamentos e produtos farmacêuticos
              </Text>
            </Box>
          </Flex>
        </Flex>

        {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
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
          <Flex
            px={4}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', md: 'row' }}
            align={{ base: 'stretch', md: 'center' }}
            justify="space-between"
            gap={2.5}
            flexShrink={0}
          >
            <Flex as="form" onSubmit={handleBusca} flex="1" maxW="lg" align="center" gap={2}>
              <Box position="relative" flex="1">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                >
                  <Icon icon="lucide:search" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar produto..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={9}
                  pr={3.5}
                  h="38px"
                  borderColor="border.subtle"
                  rounded="xl"
                  bg="bg.subtle"
                  fontSize="xs"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                  }}
                />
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
                <Icon icon="lucide:search" width={14} height={14} />
                Buscar
              </Button>
            </Flex>

            <HStack gap={2} justify="flex-end" flexWrap="wrap">
              <Select.Root
                collection={responsavelCollection}
                value={String(filtroResponsavel ?? '') !== '' ? [String(filtroResponsavel)] : []}
                onValueChange={(details) => {
                  setFiltroResponsavel((details.value[0] ?? 'TODOS') as FiltroResponsavel);
                  setPaginaAtual(1);
                }}
                size="sm"
                w="auto"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="36px" px={3} borderColor="border.subtle" rounded="xl" bg="bg.subtle" fontSize="xs" fontWeight="semibold" color="fg.secondary" cursor="pointer">
                    <Select.ValueText placeholder="Responsável" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)">
                      {responsavelCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>

              <Select.Root
                collection={statusCollection}
                value={String(filtroStatus ?? '') !== '' ? [String(filtroStatus)] : []}
                onValueChange={(details) => {
                  setFiltroStatus((details.value[0] ?? 'TODOS') as FiltroStatus);
                  setPaginaAtual(1);
                }}
                size="sm"
                w="auto"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="36px" px={3} borderColor="border.subtle" rounded="xl" bg="bg.subtle" fontSize="xs" fontWeight="semibold" color="fg.secondary" cursor="pointer">
                    <Select.ValueText placeholder="Status" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)">
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
            </HStack>
          </Flex>

          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={4} />
              </Box>
            ) : erro ? (
              <Box p={8} textAlign="center" fontSize="xs" fontWeight="semibold" color="rose.500">
                {erro}
              </Box>
            ) : produtos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum medicamento encontrado"
                  description="Nenhum produto corresponde aos filtros selecionados."
                  icon={<Icon icon="lucide:pill" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" w="full" interactive>
                <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={10}>
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w="36%">
                      Produto
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Categoria
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Saldo Global
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={44}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {produtos.map((produto) => (
                    <Table.Row key={produto.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }} transition="background 0.15s">
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={2} display="inline-flex" align="center">
                          <Text fontWeight="semibold" fontSize="xs" color="fg.primary">
                            {produto.nome}
                          </Text>
                          {produto.status_cadastro === 'PENDENTE' && (
                            <Badge colorPalette="amber" variant="subtle" rounded="full" px={2} py={0.5} fontSize="2xs" fontWeight="semibold">
                              Pendente
                            </Badge>
                          )}
                          {produto.gerenciado_por && (
                            <Badge
                              colorPalette={produto.gerenciado_por === 'FARMACIA' ? 'brand' : 'emerald'}
                              variant="subtle"
                              rounded="full"
                              px={2}
                              py={0.5}
                              fontSize="2xs"
                              fontWeight="semibold"
                            >
                              {produto.gerenciado_por === 'FARMACIA' ? 'Farmácia' : 'Nutrição'}
                            </Badge>
                          )}
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="xs" whiteSpace="normal">
                        <Text lineClamp={2}>{categoriaLabel(produto)}</Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="xs" fontWeight="medium" fontVariantNumeric="tabular-nums" whiteSpace="nowrap">
                        {Number(produto.estoque_atual || 0).toLocaleString('pt-BR')}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <Flex justify="flex-end" gap={1.5}>
                          {produto.gerenciado_por === 'NUTRICAO' ? (
                            <Can permission="dieta:gerenciar">
                              <Button
                                asChild
                                size="xs"
                                variant="subtle"
                                colorPalette="brand"
                                rounded="lg"
                                px={2.5}
                                fontSize="xs"
                                fontWeight="semibold"
                                cursor="pointer"
                              >
                                <Link href="/nutricao/dietas">
                                  <Icon icon="lucide:external-link" width={13} height={13} />
                                  Abrir Dietas
                                </Link>
                              </Button>
                            </Can>
                          ) : produto.status_cadastro === 'PENDENTE' ? (
                            <Can permission="medicamento:criar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="brand"
                                rounded="lg"
                                px={2.5}
                                fontSize="xs"
                                fontWeight="semibold"
                                cursor="pointer"
                                onClick={() => abrirMedicamento(produto)}
                              >
                                <Icon icon="lucide:clipboard-check" width={13} height={13} />
                                Completar
                              </Button>
                            </Can>
                          ) : (
                            <Can permission="medicamento:atualizar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="emerald"
                                rounded="lg"
                                px={2.5}
                                fontSize="xs"
                                fontWeight="semibold"
                                cursor="pointer"
                                onClick={() => abrirMedicamento(produto)}
                              >
                                <Icon icon="lucide:pencil" width={13} height={13} />
                                Editar
                              </Button>
                            </Can>
                          )}
                        </Flex>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && produtos.length > 0 && (
            <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0} mt="auto">
              <Pagination
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                onPageChange={setPaginaAtual}
                totalRegistros={totalRegistros}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      <MedicamentoFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        produto={produtoSelecionado}
        onSuccess={() => carregarProdutos(busca)}
      />
    </ProtectedRoute>
  );
}
