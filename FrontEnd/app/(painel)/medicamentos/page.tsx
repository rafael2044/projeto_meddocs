'use client';

import Link from 'next/link';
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
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { MedicamentoFormModal } from '@/components/medicamento/MedicamentoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useMedicamentos, FiltroResponsavel, FiltroStatus } from './useMedicamentos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function MedicamentosPage() {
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
    abrirNovoMedicamento,
    carregarProdutos,
    busca,
  } = useMedicamentos();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarProdutos('');
  };

  return (
    <ProtectedRoute permission="medicamento:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH="0" gap="4" color="fg.primary">
        {/* TOP HEADER & ACTION BAR CARD */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: '4', sm: '5' }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap="4"
          >
            {/* TÍTULO E INDICADOR */}
            <Flex align={{ base: 'start', sm: 'center' }} gap="3.5">
              <Flex
                w="12"
                h="12"
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:pill" width={24} height={24} />
              </Flex>
              <Box>
                <Flex wrap="wrap" align="center" gap="2.5">
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Medicamentos
                  </Heading>
                  {!loading && (
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap="1.5"
                      px="2.5"
                      py="0.5"
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                    >
                      <Box
                        as="span"
                        w="1.5"
                        h="1.5"
                        rounded="full"
                        bg={{ base: 'blue.600', _dark: 'blue.400' }}
                      />
                      {totalRegistros} {totalRegistros === 1 ? 'medicamento' : 'medicamentos'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Gerencie o cadastro farmacêutico, princípios ativos, dosagens e vias de administração
                </Text>
              </Box>
            </Flex>

            <Can permission="medicamento:criar">
              <Button
                type="button"
                onClick={abrirNovoMedicamento}
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                px="4"
                h="10"
                fontWeight="semibold"
                fontSize="sm"
                w={{ base: 'full', sm: 'auto' }}
                flexShrink={0}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Novo Medicamento
              </Button>
            </Can>
          </Flex>

          {/* BARRA DE BUSCA, FILTROS E ATUALIZAÇÃO */}
          <Flex
            mt="4"
            pt="4"
            borderTopWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap="3"
          >
            <chakra.form
              onSubmit={handleBusca}
              display="flex"
              alignItems="center"
              gap="2"
              flex="1"
              maxW="xl"
            >
              <Box position="relative" flex="1">
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Pesquisar medicamento por nome..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  pl="10"
                  pr="9"
                  py="2"
                  h="auto"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  fontSize="sm"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px var(--chakra-colors-blue-500)',
                  }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    title="Limpar busca"
                    onClick={limparBusca}
                    variant="ghost"
                    size="xs"
                    position="absolute"
                    right="2"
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
                px="4"
                py="2"
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'gray.900', _dark: 'gray.800' }}
                color="white"
                _hover={{ bg: { base: 'gray.800', _dark: 'gray.700' } }}
                flexShrink={0}
              >
                Buscar
              </Button>
            </chakra.form>

            <Flex
              wrap="wrap"
              align="center"
              justify={{ base: 'space-between', sm: 'flex-end' }}
              gap="2"
              fontSize="xs"
              color="fg.muted"
            >
              <Box position="relative">
                <Box
                  position="absolute"
                  left="3"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:building-2" width={14} height={14} />
                </Box>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "TODOS", label: "Todos responsáveis" }, { value: "FARMACIA", label: "Farmácia" }, { value: "NUTRICAO", label: "Nutrição" }] });
                  return (
                    <Select.Root collection={_col1} value={String((filtroResponsavel) ?? '') !== '' ? [String(filtroResponsavel)] : []} onValueChange={(details) => {
                      setFiltroResponsavel((details.value[0] ?? '') as FiltroResponsavel);
                      setPaginaAtual(1);
                    }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="8" pr="8" rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="xs" fontWeight="medium" color="fg.secondary" cursor="pointer">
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
              </Box>

              <Box position="relative">
                <Box
                  position="absolute"
                  left="3"
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
                </Box>
                {(() => {
                  const _col2 = createListCollection({ items: [{ value: "TODOS", label: "Status: Todos" }, { value: "PENDENTE", label: "Status: Pendentes" }, { value: "COMPLETO", label: "Status: Completos" }] });
                  return (
                    <Select.Root collection={_col2} value={String((filtroStatus) ?? '') !== '' ? [String(filtroStatus)] : []} onValueChange={(details) => {
                      setFiltroStatus((details.value[0] ?? '') as FiltroStatus);
                      setPaginaAtual(1);
                    }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl="8" pr="8" rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="xs" fontWeight="medium" color="fg.secondary" cursor="pointer">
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
              </Box>

              <Button
                type="button"
                onClick={() => carregarProdutos(busca)}
                disabled={loading}
                title="Atualizar lista"
                variant="outline"
                size="sm"
                rounded="xl"
                borderColor="border.subtle"
                color="fg.secondary"
                fontSize="xs"
                fontWeight="medium"
                gap="1.5"
                _hover={{ bg: 'bg.subtle' }}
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
          flex="1"
          direction="column"
          minH="0"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p="4">
                <TableSkeleton rows={8} cols={5} />
              </Box>
            ) : erro ? (
              <Flex
                h="full"
                direction="column"
                align="center"
                justify="center"
                p="8"
                textAlign="center"
              >
                <Flex
                  w="12"
                  h="12"
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'red.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.900/50' }}
                  align="center"
                  justify="center"
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  mb="3"
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Erro ao carregar medicamentos
                </Text>
                <Text fontSize="xs" color={{ base: 'red.600', _dark: 'red.400' }} mt="1" maxW="md">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarProdutos(busca)}
                  mt="4"
                  px="4"
                  py="2"
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: 'gray.900', _dark: 'gray.800' }}
                  color="white"
                  _hover={{ opacity: 0.9 }}
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : produtos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum medicamento encontrado"
                  description={
                    buscaInput
                      ? `Não encontramos resultados para "${buscaInput}". Tente outro termo ou limpe o filtro.`
                      : 'Nenhum produto corresponde aos filtros selecionados.'
                  }
                  icon={<Icon icon="lucide:pill" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top="0"
                  zIndex={10}
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Medicamento
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted" w="56">
                      Categoria
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted" w="44">
                      Classificação / Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted" w="40">
                      Saldo Global
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      w="36"
                      textAlign="right"
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {produtos.map((produto) => (
                    <Table.Row
                      key={produto.id}
                      bg="transparent"
                      _hover={{ bg: { base: 'blue.50/40', _dark: 'gray.800/50' } }}
                      transition="background-color 0.15s"
                    >
                      {/* MEDICAMENTO (AVATAR + NOME + ID) */}
                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <HStack gap="3.5">
                          <Flex
                            w="10"
                            h="10"
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:pill" width={20} height={20} />
                          </Flex>
                          <Box minW="0">
                            <Text fontWeight="semibold" color="fg.primary" truncate>
                              {produto.nome}
                            </Text>
                            <HStack gap="2" mt="0.5" fontSize="xs" color="fg.muted">
                              <Text as="span" fontSize="11px" fontWeight="medium" color="fg.muted">
                                ID #{produto.id}
                              </Text>
                              {produto.gerenciado_por && (
                                <>
                                  <Text as="span" color="border.strong">
                                    •
                                  </Text>
                                  <HStack as="span" gap="1" fontSize="11px" fontWeight="medium" color="fg.muted">
                                    <Box as="span" color="blue.500" display="inline-flex">
                                      <Icon
                                        icon={
                                          produto.gerenciado_por === 'FARMACIA'
                                            ? 'lucide:flask-conical'
                                            : 'lucide:apple'
                                        }
                                        width={12}
                                        height={12}
                                      />
                                    </Box>
                                    <span>
                                      {produto.gerenciado_por === 'FARMACIA' ? 'Farmácia' : 'Nutrição'}
                                    </span>
                                  </HStack>
                                </>
                              )}
                            </HStack>
                          </Box>
                        </HStack>
                      </Table.Cell>

                      {/* CATEGORIA */}
                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <Badge
                          display="inline-flex"
                          alignItems="center"
                          gap="1.5"
                          px="2.5"
                          py="1"
                          rounded="lg"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg="bg.subtle"
                          color="fg.secondary"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                            <Icon icon="lucide:folder-tree" width={14} height={14} />
                          </Box>
                          {categoriaLabel(produto)}
                        </Badge>
                      </Table.Cell>

                      {/* CLASSIFICAÇÃO / STATUS */}
                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <Flex align="center" wrap="wrap" gap="1.5">
                          {produto.status_cadastro === 'PENDENTE' ? (
                            <Badge
                              display="inline-flex"
                              alignItems="center"
                              gap="1"
                              px="2.5"
                              py="0.5"
                              rounded="full"
                              fontSize="11px"
                              fontWeight="semibold"
                              bg={{ base: 'amber.50', _dark: 'amber.950/40' }}
                              color={{ base: 'amber.700', _dark: 'amber.400' }}
                              borderWidth="1px"
                              borderColor={{ base: 'amber.200', _dark: 'amber.800/50' }}
                            >
                              <Box as="span" w="1.5" h="1.5" rounded="full" bg="amber.500" />
                              Pendente
                            </Badge>
                          ) : (
                            <Badge
                              display="inline-flex"
                              alignItems="center"
                              gap="1"
                              px="2.5"
                              py="0.5"
                              rounded="full"
                              fontSize="11px"
                              fontWeight="semibold"
                              bg={{ base: 'emerald.50', _dark: 'emerald.950/40' }}
                              color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                              borderWidth="1px"
                              borderColor={{ base: 'emerald.200', _dark: 'emerald.800/50' }}
                            >
                              <Box as="span" w="1.5" h="1.5" rounded="full" bg="emerald.500" />
                              Completo
                            </Badge>
                          )}

                          {produto.is_antimicrobiano && (
                            <Badge
                              px="2"
                              py="0.5"
                              rounded="md"
                              fontSize="11px"
                              fontWeight="semibold"
                              bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                            >
                              Antimicrobiano
                            </Badge>
                          )}

                          {produto.is_psicotropico && (
                            <Badge
                              px="2"
                              py="0.5"
                              rounded="md"
                              fontSize="11px"
                              fontWeight="semibold"
                              bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                              color={{ base: 'rose.700', _dark: 'rose.400' }}
                              borderWidth="1px"
                              borderColor={{ base: 'rose.200', _dark: 'rose.800/50' }}
                            >
                              Psicotrópico
                            </Badge>
                          )}
                        </Flex>
                      </Table.Cell>

                      {/* SALDO GLOBAL */}
                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <Badge
                          display="inline-flex"
                          alignItems="center"
                          gap="1.5"
                          px="2.5"
                          py="1"
                          rounded="lg"
                          fontWeight="semibold"
                          fontSize="xs"
                          borderWidth="1px"
                          bg={
                            Number(produto.estoque_atual || 0) <= 0
                              ? { base: 'red.50', _dark: 'red.950/40' }
                              : { base: 'emerald.50', _dark: 'emerald.950/40' }
                          }
                          color={
                            Number(produto.estoque_atual || 0) <= 0
                              ? { base: 'red.600', _dark: 'red.400' }
                              : { base: 'emerald.700', _dark: 'emerald.400' }
                          }
                          borderColor={
                            Number(produto.estoque_atual || 0) <= 0
                              ? { base: 'red.200', _dark: 'red.800/50' }
                              : { base: 'emerald.200', _dark: 'emerald.800/50' }
                          }
                        >
                          <Icon icon="lucide:package" width={14} height={14} />
                          {Number(produto.estoque_atual || 0).toLocaleString('pt-BR', {
                            maximumFractionDigits: 2,
                          })}
                        </Badge>
                      </Table.Cell>

                      {/* AÇÕES */}
                      <Table.Cell px="5" py="3.5" textAlign="right" borderColor="border.subtle">
                        <HStack
                          display="inline-flex"
                          justify="flex-end"
                          gap="1"
                          bg="bg.subtle"
                          p="1"
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          {produto.gerenciado_por === 'NUTRICAO' ? (
                            <Can permission="dieta:gerenciar">
                              <Button
                                asChild
                                variant="ghost"
                                size="xs"
                                px="2.5"
                                py="1.5"
                                h="auto"
                                fontSize="xs"
                                fontWeight="semibold"
                                color="fg.secondary"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Link href="/nutricao/dietas">
                                  <Icon icon="lucide:external-link" width={14} height={14} />
                                  Abrir Dietas
                                </Link>
                              </Button>
                            </Can>
                          ) : produto.status_cadastro === 'PENDENTE' ? (
                            <Can permission="medicamento:criar">
                              <Button
                                type="button"
                                onClick={() => abrirMedicamento(produto)}
                                title="Completar cadastro"
                                variant="ghost"
                                size="xs"
                                px="2.5"
                                py="1.5"
                                h="auto"
                                gap="1.5"
                                fontSize="xs"
                                fontWeight="semibold"
                                color="fg.secondary"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                                  <Icon icon="lucide:clipboard-check" width={14} height={14} />
                                </Box>
                                <span>Completar</span>
                              </Button>
                            </Can>
                          ) : (
                            <Can permission="medicamento:atualizar">
                              <IconButton
                                type="button"
                                onClick={() => abrirMedicamento(produto)}
                                aria-label="Editar Medicamento"
                                title="Editar Medicamento"
                                variant="ghost"
                                size="xs"
                                p="1.5"
                                h="auto"
                                minW="auto"
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>
                          )}
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && produtos.length > 0 && (
            <Box
              px="5"
              py="3.5"
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
            >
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

      {/* --- MODAIS --- */}
      <MedicamentoFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        produto={produtoSelecionado}
        onSuccess={() => carregarProdutos(busca)}
      />
    </ProtectedRoute>
  );
}
