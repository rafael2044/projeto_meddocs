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
  Spinner,
  Stack,
  Table,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ProtectedModal } from "@/components/ProtectedModal";
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { useProcedimentos } from './useProcedimentos';

export default function ProcedimentosPage() {
  const {
    procedimentos,
    loading,
    erro,
    erroModal,
    procedimentoParaExcluir, setProcedimentoParaExcluir,
    isExcluindo,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    filtroAtivo, setFiltroAtivo,
    isModalOpen, setIsModalOpen,
    salvando,
    procedimentoParaAlternarStatus, setProcedimentoParaAlternarStatus,
    isAlterandoStatus,
    procedimentoEdit, setProcedimentoEdit,
    handleBusca,
    confirmarExclusao,
    alternarStatusProcedimento,
    abrirModalNovo,
    abrirModalEditar,
    salvarProcedimento,
    carregarProcedimentos
  } = useProcedimentos();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarProcedimentos('', 1, filtroAtivo);
  };

  return (
    <ProtectedRoute permission="procedimento:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* Card de Cabeçalho e Filtros */}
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
            direction={{ base: 'column', lg: 'row' }}
            justify="space-between"
            align={{ base: 'flex-start', lg: 'center' }}
            gap={4}
          >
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
                <Icon icon="material-symbols:medical-services-outline" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Catálogo de Procedimentos
                  </Heading>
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
                    textTransform="none"
                  >
                    <Box
                      w={1.5}
                      h={1.5}
                      rounded="full"
                      bg={{ base: 'blue.600', _dark: 'blue.400' }}
                    />
                    {totalRegistros} {totalRegistros === 1 ? 'Procedimento' : 'Procedimentos'}
                  </Badge>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gestão e padronização dos procedimentos clínicos e hospitalares
                </Text>
              </Box>
            </HStack>

            <Flex
              wrap="wrap"
              align="center"
              gap={2.5}
              w={{ base: 'full', lg: 'auto' }}
              justify="flex-end"
            >
              <Can permission="procedimento:criar">
                <Button
                  type="button"
                  onClick={abrirModalNovo}
                  bg="blue.600"
                  color="white"
                  px={4}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="sm"
                  shadow="md"
                  _hover={{ bg: 'blue.700' }}
                  w={{ base: 'full', sm: 'auto' }}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  <Text as="span">Novo Procedimento</Text>
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* Barra de Busca e Filtros */}
          <Flex
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            gap={3}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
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
                  display="inline-flex"
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por código ou nome do procedimento..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={10}
                  pr={9}
                  py={2}
                  fontSize="sm"
                  bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
                  borderColor="border.subtle"
                  rounded="xl"
                  color="fg.primary"
                  _focus={{ borderColor: 'blue.500', bg: 'bg.surface' }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    title="Limpar busca"
                    variant="ghost"
                    size="xs"
                    onClick={limparBusca}
                    position="absolute"
                    right={1.5}
                    top="50%"
                    transform="translateY(-50%)"
                    rounded="lg"
                    color="fg.muted"
                    _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                  </IconButton>
                )}
              </Box>
              <Button
                type="submit"
                size="sm"
                px={3.5}
                py={2}
                h="auto"
                bg={{ base: 'slate.900', _dark: 'slate.800' }}
                color="white"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                flexShrink={0}
              >
                <Icon icon="lucide:search" width={14} height={14} />
                <Text as="span" display={{ base: 'none', sm: 'inline' }}>
                  Buscar
                </Text>
              </Button>
            </chakra.form>

            <HStack gap={2} alignSelf={{ base: 'flex-end', sm: 'auto' }}>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                  display="inline-flex"
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
                </Box>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Status: Ativos" }, { value: "false", label: "Status: Inativos" }, { value: "all", label: "Status: Todos" }] });
                  return (
                    <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl={8} pr={8} fontSize="xs" fontWeight="semibold" bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }} borderColor="border.subtle" rounded="xl" color="fg.secondary" cursor="pointer">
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

              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                variant="outline"
                size="sm"
                onClick={() => carregarProcedimentos(buscaInput, paginaAtual, filtroAtivo)}
                rounded="xl"
                borderColor="border.subtle"
                bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
                color="fg.muted"
                _hover={{
                  color: { base: 'blue.600', _dark: 'blue.400' },
                  borderColor: { base: 'blue.200', _dark: 'blue.800' },
                }}
              >
                <Box
                  display="inline-flex"
                  color={loading ? 'blue.600' : undefined}
                  animation={loading ? 'spin 1s linear infinite' : undefined}
                >
                  <Icon icon="lucide:refresh-cw" width={16} height={16} />
                </Box>
              </IconButton>
            </HStack>
          </Flex>
        </Box>

        {/* Alerta de Erro */}
        {erro && (
          <HStack
            p={3.5}
            bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.3)' }}
            color={{ base: 'red.600', _dark: 'red.400' }}
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
            gap={2.5}
            fontSize="sm"
            fontWeight="medium"
            flexShrink={0}
          >
            <Box flexShrink={0} display="inline-flex">
              <Icon icon="lucide:alert-circle" width={16} height={16} />
            </Box>
            <Text as="span">{erro}</Text>
          </HStack>
        )}

        {/* Tabela Principal */}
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
          <Box flex={1} overflow="auto">
            {loading ? (
              <TableSkeleton rows={8} cols={5} />
            ) : procedimentos.length === 0 ? (
              <EmptyState
                title="Nenhum procedimento encontrado"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro código ou nome.`
                    : 'Ainda não há procedimentos cadastrados para os filtros selecionados.'
                }
                icon="material-symbols:medical-services-outline"
              />
            ) : (
              <Table.Root size="sm" interactive>
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                  zIndex={10}
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={36}>
                      Código
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Procedimento
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={28}>
                      Status
                    </Table.ColumnHeader>
                    <Can permissions={["procedimento:atualizar", "procedimento:excluir"]} matchAll={false}>
                      <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={36}>
                        Ações
                      </Table.ColumnHeader>
                    </Can>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {procedimentos.map((proc) => (
                    <Table.Row
                      key={proc.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      opacity={proc.ativo ? 1 : 0.6}
                      bg={proc.ativo ? undefined : { base: 'rgba(248, 250, 252, 0.4)', _dark: 'rgba(15, 23, 42, 0.4)' }}
                      _hover={{
                        bg: { base: 'rgba(239, 246, 255, 0.45)', _dark: 'rgba(30, 41, 59, 0.5)' },
                      }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {proc.codigo ? (
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                            px={2.5}
                            py={1}
                            rounded="lg"
                            fontSize="xs"
                            fontFamily="mono"
                            fontWeight="semibold"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            borderWidth="1px"
                            borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                            textTransform="uppercase"
                          >
                            <Box opacity={0.7} display="inline-flex">
                              <Icon icon="lucide:hash" width={14} height={14} />
                            </Box>
                            {proc.codigo}
                          </Badge>
                        ) : (
                          <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                            Sem código
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        <HStack gap={3}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="material-symbols:medical-services-outline" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" color="fg.primary">
                            {proc.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        {proc.descricao ? (
                          <Text fontSize="xs" color="fg.secondary" lineClamp={2} maxW="md">
                            {proc.descricao}
                          </Text>
                        ) : (
                          <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                            Não informada
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          rounded="full"
                          fontSize="xs"
                          fontWeight="semibold"
                          textTransform="none"
                          borderWidth="1px"
                          bg={
                            proc.ativo
                              ? { base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.4)' }
                              : { base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }
                          }
                          color={
                            proc.ativo
                              ? { base: 'emerald.700', _dark: 'emerald.400' }
                              : { base: 'red.700', _dark: 'red.400' }
                          }
                          borderColor={
                            proc.ativo
                              ? { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.5)' }
                              : { base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }
                          }
                        >
                          <Box
                            w={1.5}
                            h={1.5}
                            rounded="full"
                            bg={proc.ativo ? 'emerald.500' : 'red.500'}
                          />
                          {proc.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Can permissions={["procedimento:atualizar", "procedimento:excluir"]} matchAll={false}>
                        <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                          <HStack
                            display="inline-flex"
                            justify="flex-end"
                            gap={1}
                            bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
                            p={1}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <Can permission="procedimento:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar Procedimento"
                                title="Editar Procedimento"
                                variant="ghost"
                                size="xs"
                                onClick={() => abrirModalEditar(proc)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={proc.ativo ? 'Desativar Procedimento' : 'Ativar Procedimento'}
                                title={proc.ativo ? 'Desativar Procedimento' : 'Ativar Procedimento'}
                                variant="ghost"
                                size="xs"
                                onClick={() => setProcedimentoParaAlternarStatus(proc)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: proc.ativo
                                    ? { base: 'amber.600', _dark: 'amber.400' }
                                    : { base: 'emerald.600', _dark: 'emerald.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon
                                  icon={proc.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                  width={16}
                                  height={16}
                                />
                              </IconButton>
                            </Can>
                            <Can permission="procedimento:excluir">
                              <IconButton
                                type="button"
                                aria-label="Excluir Procedimento"
                                title="Excluir Procedimento"
                                variant="ghost"
                                size="xs"
                                onClick={() => setProcedimentoParaExcluir(proc)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'red.600', _dark: 'red.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              </IconButton>
                            </Can>
                          </HStack>
                        </Table.Cell>
                      </Can>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && procedimentos.length > 0 && (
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

        {/* Modal Criar/Editar Procedimento */}
        {isModalOpen && (
          <ProtectedModal
            onClose={() => setIsModalOpen(false)}
            permissions={["procedimento:criar", "procedimento:atualizar"]}
            matchAll={true}
          >
            <Flex
              position="fixed"
              inset={0}
              zIndex={50}
              align="center"
              justify="center"
              bg="rgba(2, 6, 23, 0.6)"
              backdropFilter="blur(4px)"
              p={4}
            >
              <Flex
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="2xl"
                shadow="2xl"
                w="full"
                maxW="md"
                overflow="hidden"
                direction="column"
              >
                {/* Header */}
                <Flex
                  px={6}
                  py={4}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  justify="space-between"
                  align="center"
                  bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.5)' }}
                >
                  <HStack gap={3.5}>
                    <Flex
                      w={11}
                      h={11}
                      rounded="xl"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      align="center"
                      justify="center"
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      flexShrink={0}
                    >
                      <Icon icon="material-symbols:medical-services-outline" width={24} height={24} />
                    </Flex>
                    <Box>
                      <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                        {procedimentoEdit.id ? 'Editar Procedimento' : 'Novo Procedimento'}
                      </Heading>
                      <Text fontSize="xs" color="fg.muted" mt={0.5}>
                        Catálogo de Procedimentos Clínicos
                      </Text>
                    </Box>
                  </HStack>
                  <IconButton
                    type="button"
                    aria-label="Fechar"
                    title="Fechar"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsModalOpen(false)}
                    color="fg.muted"
                    rounded="xl"
                    _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                  >
                    <Icon icon="lucide:x" width={20} height={20} />
                  </IconButton>
                </Flex>

                {/* Body */}
                <Box p={6}>
                  {erroModal && (
                    <HStack
                      mb={5}
                      p={3.5}
                      bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.3)' }}
                      color={{ base: 'red.600', _dark: 'red.400' }}
                      borderWidth="1px"
                      borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="medium"
                      gap={2.5}
                    >
                      <Box flexShrink={0} display="inline-flex">
                        <Icon icon="lucide:alert-circle" width={16} height={16} />
                      </Box>
                      <Text as="span">{erroModal}</Text>
                    </HStack>
                  )}

                  <chakra.form id="procedimento-form" onSubmit={salvarProcedimento}>
                    <Stack gap={4}>
                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Código TUSS / SUS{' '}
                          <Text as="span" color="fg.muted" fontWeight="normal">
                            (Opcional)
                          </Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:hash" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            value={procedimentoEdit.codigo || ''}
                            onChange={(e) => setProcedimentoEdit({ ...procedimentoEdit, codigo: e.target.value })}
                            placeholder="Ex: 10101012"
                            w="full"
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                            color="fg.primary"
                            textTransform="uppercase"
                            fontFamily="mono"
                            _focus={{ borderColor: 'blue.500' }}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Nome do Procedimento <Text as="span" color="red.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:activity" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            required
                            autoFocus
                            value={procedimentoEdit.nome || ''}
                            onChange={(e) => setProcedimentoEdit({ ...procedimentoEdit, nome: e.target.value })}
                            placeholder="Ex: Consulta em Consultório"
                            w="full"
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                            color="fg.primary"
                            _focus={{ borderColor: 'blue.500' }}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Descrição / Observações{' '}
                          <Text as="span" color="fg.muted" fontWeight="normal">
                            (Opcional)
                          </Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top={3}
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:file-text" width={16} height={16} />
                          </Box>
                          <Textarea
                            rows={3}
                            value={procedimentoEdit.descricao || ''}
                            onChange={(e) => setProcedimentoEdit({ ...procedimentoEdit, descricao: e.target.value })}
                            placeholder="Detalhes adicionais sobre o procedimento..."
                            w="full"
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                            color="fg.primary"
                            resize="none"
                            _focus={{ borderColor: 'blue.500' }}
                          />
                        </Box>
                      </Box>
                    </Stack>
                  </chakra.form>
                </Box>

                {/* Footer */}
                <Flex
                  px={6}
                  py={4}
                  bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
                  borderTopWidth="1px"
                  borderColor="border.subtle"
                  justify="flex-end"
                  align="center"
                  gap={2.5}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsModalOpen(false)}
                    px={4}
                    py={2}
                    h="auto"
                    fontSize="sm"
                    fontWeight="medium"
                    color="fg.muted"
                    rounded="xl"
                    _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    form="procedimento-form"
                    disabled={salvando || !procedimentoEdit.nome?.trim()}
                    px={5}
                    py={2.5}
                    h="auto"
                    bg="blue.600"
                    color="white"
                    rounded="xl"
                    fontWeight="semibold"
                    fontSize="sm"
                    shadow="md"
                    _hover={{ bg: 'blue.700' }}
                  >
                    {salvando ? (
                      <Spinner size="xs" color="white" />
                    ) : (
                      <Icon icon="lucide:check" width={16} height={16} />
                    )}
                    <Text as="span">
                      {procedimentoEdit.id ? 'Salvar Alterações' : 'Cadastrar Procedimento'}
                    </Text>
                  </Button>
                </Flex>
              </Flex>
            </Flex>
          </ProtectedModal>
        )}

        {/* Modal Excluir */}
        <ConfirmDeleteModal
          isOpen={!!procedimentoParaExcluir}
          title="Excluir Procedimento?"
          itemName={procedimentoParaExcluir ? procedimentoParaExcluir.nome : ''}
          isLoading={isExcluindo}
          onClose={() => setProcedimentoParaExcluir(null)}
          onConfirm={confirmarExclusao}
        />

        {/* Modal Alternar Status */}
        <InfoModal
          isOpen={!!procedimentoParaAlternarStatus}
          onClose={() => setProcedimentoParaAlternarStatus(null)}
          title={procedimentoParaAlternarStatus?.ativo ? "Desativar Procedimento?" : "Reativar Procedimento?"}
          icon={
            procedimentoParaAlternarStatus?.ativo ? (
              <Box color="red.500" display="inline-flex">
                <Icon icon="lucide:alert-circle" width={48} height={48} />
              </Box>
            ) : (
              <Box color="emerald.500" display="inline-flex">
                <Icon icon="lucide:refresh-cw" width={48} height={48} />
              </Box>
            )
          }
          confirmText={procedimentoParaAlternarStatus?.ativo ? "Sim, desativar" : "Sim, ativar"}
          cancelText="Voltar"
          confirmButtonColor={procedimentoParaAlternarStatus?.ativo ? "red" : "emerald"}
          onConfirm={alternarStatusProcedimento}
          isLoading={isAlterandoStatus}
        >
          <Text color="fg.secondary">
            Tem certeza que deseja {procedimentoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o procedimento{' '}
            <Text as="strong" color="fg.primary" textTransform="uppercase">
              {procedimentoParaAlternarStatus?.nome}
            </Text>
            ?
          </Text>
        </InfoModal>
      </Flex>
    </ProtectedRoute>
  );
}
