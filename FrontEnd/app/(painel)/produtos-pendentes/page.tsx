'use client';

import Link from 'next/link';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  Input,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { MedicamentoFormModal } from '@/components/medicamento/MedicamentoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useProdutosPendentes, FiltroResponsavel, FiltroStatus } from './useProdutosPendentes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function ProdutosPendentesPage() {
  const {
    produtos,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    produtoSelecionado,
    buscaInput,
    setBuscaInput,
    filtroResponsavel,
    setFiltroResponsavel,
    filtroStatus,
    setFiltroStatus,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    handleBusca,
    categoriaLabel,
    abrirMedicamento,
    carregarProdutos,
    busca,
  } = useProdutosPendentes();

  return (
    <>
      <ProtectedRoute permission="medicamento:pagina">
        {/* CONTAINER PRINCIPAL */}
        <Flex
          direction="column"
          h="calc(100vh - 5rem)"
          minH={0}
          overflow="hidden"
          color="fg.primary"
        >
          {/* CABEÇALHO */}
          <Flex
            p={6}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap={6}
            flexShrink={0}
          >
            <HStack gap={3}>
              <Flex
                p={2}
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                rounded="lg"
                flexShrink={0}
                align="center"
                justify="center"
              >
                <Icon icon="lucide:pill" width={32} height={32} />
              </Flex>
              <Box>
                <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Medicamentos
                </Heading>
                <Text
                  fontSize="2xs"
                  fontWeight="black"
                  color="fg.muted"
                  textTransform="uppercase"
                  letterSpacing="widest"
                  mt={0.5}
                >
                  Gerencie o cadastro dos medicamentos e produtos farmacêuticos
                </Text>
              </Box>
            </HStack>

            <Flex
              direction={{ base: 'column', sm: 'row' }}
              align={{ base: 'stretch', sm: 'center' }}
              gap={3}
              w={{ base: 'full', sm: 'auto' }}
            >
              <chakra.form onSubmit={handleBusca} position="relative" w={{ base: 'full', sm: 'auto' }}>
                <Box
                  position="absolute"
                  left={3}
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
                  placeholder="Buscar produto..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w={{ base: 'full', sm: '64' }}
                  pl={10}
                  pr={4}
                  py={2.5}
                  h="auto"
                  borderColor="border.subtle"
                  rounded="xl"
                  bg="bg.surface"
                  fontSize="sm"
                  fontWeight="medium"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 25%, transparent)',
                  }}
                />
                <chakra.button type="submit" display="none">
                  Buscar
                </chakra.button>
              </chakra.form>

              {(() => {
                const _col1 = createListCollection({ items: [{ value: "TODOS", label: "Todos" }, { value: "FARMACIA", label: "Farmácia" }, { value: "NUTRICAO", label: "Nutrição" }] });
                return (
                  <Select.Root collection={_col1} value={String((filtroResponsavel) ?? '') !== '' ? [String(filtroResponsavel)] : []} onValueChange={(details) => {
                    setFiltroResponsavel((details.value[0] ?? '') as FiltroResponsavel);
                    setPaginaAtual(1);
                  }} size="sm" w={{ base: 'full', sm: 'auto' }} minW="130px" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger borderColor="border.subtle" rounded="xl" bg="bg.surface" fontSize="sm" fontWeight="medium" color="fg.primary">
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

              {(() => {
                const _col2 = createListCollection({ items: [{ value: "TODOS", label: "Todos status" }, { value: "PENDENTE", label: "Pendentes" }, { value: "COMPLETO", label: "Completos" }] });
                return (
                  <Select.Root collection={_col2} value={String((filtroStatus) ?? '') !== '' ? [String(filtroStatus)] : []} onValueChange={(details) => {
                    setFiltroStatus((details.value[0] ?? '') as FiltroStatus);
                    setPaginaAtual(1);
                  }} size="sm" w={{ base: 'full', sm: 'auto' }} minW="140px" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger borderColor="border.subtle" rounded="xl" bg="bg.surface" fontSize="sm" fontWeight="medium" color="fg.primary">
                        <Select.ValueText placeholder='Selecione...' truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                          {_col2.items.map((item) => (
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
            </Flex>
          </Flex>

          {/* ÁREA DA TABELA */}
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <TableSkeleton rows={8} cols={4} />
            ) : erro ? (
              <Box
                p={8}
                textAlign="center"
                fontSize="2xs"
                fontWeight="black"
                color="red.500"
                textTransform="uppercase"
                letterSpacing="widest"
              >
                {erro}
              </Box>
            ) : produtos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum medicamento encontrado"
                  description="Nenhum produto corresponde aos filtros selecionados."
                  icon={<Icon icon="lucide:pill" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" w="full">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.8)' }}
                  backdropFilter="blur(4px)"
                  zIndex={10}
                >
                  <Table.Row borderColor="border.subtle">
                    <Table.ColumnHeader
                      px={6}
                      py={4}
                      fontSize="2xs"
                      fontWeight="black"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="widest"
                      w="33%"
                    >
                      Produto
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={6}
                      py={4}
                      fontSize="2xs"
                      fontWeight="black"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="widest"
                    >
                      Categoria
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={6}
                      py={4}
                      fontSize="2xs"
                      fontWeight="black"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="widest"
                    >
                      Saldo Global
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={6}
                      py={4}
                      fontSize="2xs"
                      fontWeight="black"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="widest"
                      textAlign="center"
                      w="56"
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {produtos.map((produto) => (
                    <Table.Row
                      key={produto.id}
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'bg.subtle', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background-color 0.15s"
                    >
                      <Table.Cell px={6} py={4} fontWeight="bold" fontSize="sm" color="fg.primary" whiteSpace="nowrap">
                        <HStack gap={2} display="inline-flex" align="center">
                          <Text>{produto.nome}</Text>
                          <Badge
                            px={2}
                            py={0.5}
                            rounded="full"
                            fontSize="2xs"
                            fontWeight="black"
                            textTransform="uppercase"
                            bg="orange.100"
                            color="orange.700"
                          >
                            Pendente
                          </Badge>
                          {produto.gerenciado_por && (
                            <Badge
                              px={2}
                              py={0.5}
                              rounded="full"
                              fontSize="2xs"
                              fontWeight="black"
                              textTransform="uppercase"
                              bg={produto.gerenciado_por === 'FARMACIA' ? 'blue.100' : 'green.100'}
                              color={produto.gerenciado_por === 'FARMACIA' ? 'blue.700' : 'green.700'}
                            >
                              {produto.gerenciado_por === 'FARMACIA' ? 'Farmácia' : 'Nutrição'}
                            </Badge>
                          )}
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={6} py={4} color="fg.secondary" fontSize="sm" fontWeight="medium" whiteSpace="normal">
                        <Text lineClamp={2}>{categoriaLabel(produto)}</Text>
                      </Table.Cell>
                      <Table.Cell px={6} py={4} color="fg.secondary" fontSize="sm" fontWeight="medium" whiteSpace="nowrap">
                        {Number(produto.estoque_atual || 0).toLocaleString('pt-BR')}
                      </Table.Cell>
                      <Table.Cell px={6} py={4} whiteSpace="nowrap">
                        <Flex justify="center" gap={2}>
                          {produto.gerenciado_por === 'NUTRICAO' ? (
                            <Can permission="dieta:gerenciar">
                              <Box
                                asChild
                                fontSize="sm"
                                fontWeight="semibold"
                                color={{ base: 'blue.600', _dark: 'blue.400' }}
                                _hover={{ textDecoration: 'underline' }}
                              >
                                <Link href="/nutricao/dietas">Abrir Dietas</Link>
                              </Box>
                            </Can>
                          ) : produto.status_cadastro === 'PENDENTE' ? (
                            <Can permission="medicamento:criar">
                              <Button
                                type="button"
                                onClick={() => abrirMedicamento(produto)}
                                px={4}
                                py={2.5}
                                h="auto"
                                bg="blue.600"
                                _hover={{ bg: 'blue.700' }}
                                color="white"
                                rounded="xl"
                                fontWeight="black"
                                fontSize="2xs"
                                textTransform="uppercase"
                                letterSpacing="0.2em"
                                shadow="md"
                              >
                                <HStack gap={2}>
                                  <Icon icon="lucide:clipboard-check" width={16} height={16} />
                                  <Text>Completar Cadastro</Text>
                                </HStack>
                              </Button>
                            </Can>
                          ) : (
                            <Can permission="medicamento:atualizar">
                              <Button
                                type="button"
                                onClick={() => abrirMedicamento(produto)}
                                px={4}
                                py={2.5}
                                h="auto"
                                bg="green.600"
                                _hover={{ bg: 'green.700' }}
                                color="white"
                                rounded="xl"
                                fontWeight="black"
                                fontSize="2xs"
                                textTransform="uppercase"
                                letterSpacing="0.2em"
                                shadow="md"
                              >
                                <HStack gap={2}>
                                  <Icon icon="lucide:pencil" width={16} height={16} />
                                  <Text>Editar</Text>
                                </HStack>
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
            <Box p={4} borderTopWidth="1px" borderColor="border.subtle">
              <Pagination
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                onPageChange={setPaginaAtual}
                totalRegistros={totalRegistros}
              />
            </Box>
          )}
        </Flex>

        <MedicamentoFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          produto={produtoSelecionado}
          onSuccess={() => carregarProdutos(busca)}
        />
      </ProtectedRoute>
    </>
  );
}
