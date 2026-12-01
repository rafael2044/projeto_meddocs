'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { PacoteFormModal } from '@/components/pacote/PacoteFormModal';
import { usePacotes } from './usePacotes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { ProtectedRoute } from '@/components/ProtectedRoute';

export default function PacotesPage() {
  const {
    pacotes,
    especialidades,
    loading,
    erro,
    filtroEspecialidade,
    filtroAtivo,
    isModalOpen,
    setIsModalOpen,
    pacoteEditando,
    setPacoteEditando,
    pacoteParaExcluir,
    setPacoteParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    handleBusca,
    handleFiltroEspecialidade,
    handleFiltroAtivo,
    confirmarExclusao,
    carregarPacotes,
  } = usePacotes();

  // Função utilitária para formatar moeda
  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(valor);
  };

  return (
    <ProtectedRoute permission="pacote:pagina">
      {/* CONTAINER PRINCIPAL */}
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO E FILTROS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Stack gap={4}>
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              align={{ base: 'stretch', sm: 'center' }}
              justify="space-between"
              gap={4}
            >
              <HStack gap={3.5}>
                <Flex
                  w={11}
                  h={11}
                  rounded="xl"
                  bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.6)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
                  align="center"
                  justify="center"
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  flexShrink={0}
                >
                  <Icon icon="heroicons:square-3-stack-3d" width={20} height={20} />
                </Flex>
                <Box>
                  <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                    Pacotes
                  </Heading>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Gestão de pacotes e convênios
                  </Text>
                </Box>
              </HStack>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={{ base: 2, sm: 3 }} w={{ base: 'full', sm: 'auto' }}>
                <Button
                  type="button"
                  onClick={() => {
                    setPacoteEditando(null);
                    setIsModalOpen(true);
                  }}
                  px={5}
                  py={2.5}
                  h="auto"
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="sm"
                  shadow="sm"
                  w={{ base: 'full', sm: 'auto' }}
                  flexShrink={0}
                >
                  <HStack gap={2}>
                    <Icon icon="lucide:plus" width={16} height={16} />
                    <Text>Novo Pacote</Text>
                  </HStack>
                </Button>
              </Flex>
            </Flex>

            {/* ÁREA DE FILTROS */}
            <Flex
              borderTopWidth="1px"
              borderColor="border.subtle"
              pt={4}
              direction={{ base: 'column', md: 'row' }}
              gap={3}
              align="center"
            >
              <Box flex="1" w="full" position="relative">
                <Flex
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Flex>
                <form onSubmit={handleBusca}>
                  <Input
                    type="text"
                    placeholder="Buscar por nome do pacote..."
                    value={buscaInput}
                    onChange={(e) => setBuscaInput(e.target.value)}
                    w="full"
                    pl={10}
                    pr={4}
                    py={2.5}
                    h="auto"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="xl"
                    bg="bg.subtle"
                    fontSize="sm"
                    fontWeight="medium"
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{
                      bg: 'bg.surface',
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}
                  />
                </form>
              </Box>

              <Box w={{ base: 'full', md: 56 }} position="relative">
                <Flex
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:filter" width={16} height={16} />
                </Flex>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todas Especialidades" }, ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) }))] });
                  return (
                    <Select.Root collection={_col1} value={[String((filtroEspecialidade || '') ?? '')]} onValueChange={(details) => handleFiltroEspecialidade((details.value[0] ?? ''))} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger w="full" pl={10} pr={9} py={2.5} h="auto" borderWidth="1px" borderColor="border.subtle" rounded="xl" bg="bg.subtle" fontSize="sm" fontWeight="medium" color="fg.primary" cursor="pointer" _focus={{
                      bg: 'bg.surface',
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}>
                          <Select.ValueText placeholder="Todas Especialidades" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator color="fg.muted" />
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
              </Box>

              <Box w={{ base: 'full', md: 48 }} position="relative">
                <Flex
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:filter" width={16} height={16} />
                </Flex>
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: '', label: "Todos Status" }, { value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }] });
                  return (
                    <Select.Root collection={_col2} value={[String((filtroAtivo === undefined ? '' : String(filtroAtivo)) ?? '')]} onValueChange={(details) => handleFiltroAtivo((details.value[0] ?? ''))} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger w="full" pl={10} pr={9} py={2.5} h="auto" borderWidth="1px" borderColor="border.subtle" rounded="xl" bg="bg.subtle" fontSize="sm" fontWeight="medium" color="fg.primary" cursor="pointer" _focus={{
                      bg: 'bg.surface',
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}>
                          <Select.ValueText placeholder="Todos Status" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator color="fg.muted" />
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
              </Box>
            </Flex>
          </Stack>
        </Box>

        {/* ÁREA DA TABELA */}
        <Flex
          flex="1"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          direction="column"
          overflow="hidden"
        >
          <Box flex="1" overflow="auto" w="full">
            {loading ? (
              <TableSkeleton rows={8} cols={6} />
            ) : erro ? (
              <HStack
                role="alert"
                m={5}
                p={4}
                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                rounded="xl"
                fontSize="sm"
                fontWeight="semibold"
                gap={2}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:circle-alert" width={16} height={16} />
                </Box>
                <Text>{erro}</Text>
              </HStack>
            ) : pacotes.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum pacote encontrado"
                  description="Tente ajustar seus filtros ou termos de busca."
                  icon={<Icon icon="lucide:package" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" variant="line">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(4px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Especialidade
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Sessões
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Valor da Sessão
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="center"
                    >
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="center"
                      w={28}
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {pacotes.map((pacote) => (
                    <Table.Row
                      key={pacote.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      opacity={!pacote.ativo ? 0.6 : 1}
                      filter={!pacote.ativo ? 'grayscale(30%)' : undefined}
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.3)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} fontWeight="semibold" fontSize="sm" color="fg.primary" whiteSpace="nowrap">
                        {pacote.nome}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          px={2.5}
                          py={0.5}
                          bg="bg.subtle"
                          color="fg.secondary"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          fontSize="xs"
                          fontWeight="semibold"
                          rounded="lg"
                          textTransform="none"
                        >
                          {pacote.especialidade.nome}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell
                        px={5}
                        py={3.5}
                        fontSize="sm"
                        color="fg.secondary"
                        fontWeight="medium"
                        fontVariantNumeric="tabular-nums"
                        whiteSpace="nowrap"
                      >
                        {pacote.quant_sessoes}
                      </Table.Cell>
                      <Table.Cell
                        px={5}
                        py={3.5}
                        fontSize="sm"
                        fontWeight="semibold"
                        color="fg.primary"
                        fontVariantNumeric="tabular-nums"
                        whiteSpace="nowrap"
                      >
                        {formatarMoeda(pacote.valor_sessao)}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} textAlign="center" whiteSpace="nowrap">
                        <Badge
                          display="inline-flex"
                          alignItems="center"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          borderWidth="1px"
                          textTransform="none"
                          bg={
                            pacote.ativo
                              ? { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.6)' }
                              : { base: 'red.50', _dark: 'rgba(69, 10, 10, 0.6)' }
                          }
                          color={
                            pacote.ativo
                              ? { base: 'emerald.700', _dark: 'emerald.400' }
                              : { base: 'red.700', _dark: 'red.400' }
                          }
                          borderColor={
                            pacote.ativo
                              ? { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' }
                              : { base: 'red.200', _dark: 'rgba(153, 27, 27, 0.6)' }
                          }
                        >
                          {pacote.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack justify="center" gap={1}>
                          <IconButton
                            type="button"
                            aria-label="Editar"
                            title="Editar"
                            size="sm"
                            variant="ghost"
                            rounded="lg"
                            color="fg.muted"
                            _hover={{
                              color: { base: 'blue.600', _dark: 'blue.400' },
                              bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' },
                            }}
                            onClick={() => {
                              setPacoteEditando(pacote);
                              setIsModalOpen(true);
                            }}
                          >
                            <Icon icon="lucide:pencil" width={16} height={16} />
                          </IconButton>
                          <IconButton
                            type="button"
                            aria-label="Excluir"
                            title="Excluir"
                            size="sm"
                            variant="ghost"
                            rounded="lg"
                            color="fg.muted"
                            _hover={{
                              color: { base: 'red.600', _dark: 'red.400' },
                              bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' },
                            }}
                            onClick={() => setPacoteParaExcluir(pacote)}
                          >
                            <Icon icon="lucide:trash-2" width={16} height={16} />
                          </IconButton>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && (
            <Box px={5} py={3.5} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0} mt="auto">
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
        isOpen={!!pacoteParaExcluir}
        title="Excluir Pacote?"
        itemName={pacoteParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setPacoteParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      <PacoteFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPacoteEditando(null);
        }}
        onSuccess={() => carregarPacotes(buscaInput, paginaAtual)}
        pacoteParaEditar={pacoteEditando}
      />
    </ProtectedRoute>
  );
}
