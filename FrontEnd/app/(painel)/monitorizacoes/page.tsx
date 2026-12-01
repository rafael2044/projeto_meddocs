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
  Table,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { MonitorizacaoFormModal } from '@/components/monitorizacao/MonitorizacaoFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useMonitorizacoes } from './useMonitorizacoes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function MonitorizacoesPage() {
  const {
    monitorizacoes,
    loading,
    erro,
    monitorizacaoParaExcluir,
    setMonitorizacaoParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    monitorizacaoEditando,
    setMonitorizacaoEditando,
    monitorizacaoParaAlternarStatus,
    setMonitorizacaoParaAlternarStatus,
    isAlterandoStatus,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    filtroAtivo,
    setFiltroAtivo,
    handleBusca,
    confirmarExclusao,
    alternarStatus,
    carregarMonitorizacoes,
  } = useMonitorizacoes();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarMonitorizacoes('', 1, filtroAtivo);
  };

  return (
    <ProtectedRoute permission="monitorizacao:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">

        {/* Cabeçalho */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', lg: 'center' }}
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3} align="center">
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
              <Icon icon="lucide:heart-pulse" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center" flexWrap="wrap">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                  Monitorizações
                </Heading>
                <Badge
                  rounded="full"
                  px={2.5}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                  textTransform="none"
                >
                  {totalRegistros} {totalRegistros === 1 ? 'Monitorização' : 'Monitorizações'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Gerencie os parâmetros e rotinas de monitoramento clínico de pacientes
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <Can permission="monitorizacao:criar">
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                px={4}
                h="38px"
                rounded="xl"
                fontWeight="semibold"
                fontSize="xs"
                shadow="xs"
                cursor="pointer"
                onClick={() => {
                  setMonitorizacaoEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Nova Monitorização
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Toolbar de Busca e Filtros */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          px={4}
          py={3}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            gap={3}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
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
                <Input
                  type="text"
                  placeholder="Buscar por nome ou descrição da monitorização..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={10}
                  pr={9}
                  size="sm"
                  fontSize="sm"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  rounded="xl"
                  color="fg.primary"
                  _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    title="Limpar busca"
                    variant="ghost"
                    size="xs"
                    position="absolute"
                    right={2}
                    top="50%"
                    transform="translateY(-50%)"
                    rounded="lg"
                    color="fg.muted"
                    onClick={limparBusca}
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                  </IconButton>
                )}
              </Box>
              <Button
                type="submit"
                size="sm"
                px={3.5}
                variant="subtle" colorPalette="brand" cursor="pointer"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                flexShrink={0}
              >
                <Icon icon="lucide:search" width={14} height={14} />
                <Text as="span" display={{ base: 'none', sm: 'inline' }}>Buscar</Text>
              </Button>
            </chakra.form>

            <HStack gap={2} alignSelf={{ base: 'flex-end', sm: 'auto' }}>
              <Box position="relative">
                <Flex
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
                </Flex>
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
                rounded="xl"
                borderColor="border.subtle"
                bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
                color="fg.muted"
                _hover={{
                  color: { base: 'brand.600', _dark: 'brand.400' },
                  borderColor: { base: 'brand.200', _dark: 'brand.800' },
                }}
                onClick={() => carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo)}
              >
                {loading ? (
                  <Spinner size="xs" color="brand.600" />
                ) : (
                  <Icon icon="lucide:refresh-cw" width={16} height={16} />
                )}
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
            <Icon icon="lucide:alert-circle" width={16} height={16} />
            <Text>{erro}</Text>
          </HStack>
        )}

        {/* Tabela Principal */}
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
          <Box flex="1" overflow="auto">
            {loading ? (
              <TableSkeleton rows={8} cols={4} />
            ) : monitorizacoes.length === 0 ? (
              <EmptyState
                title="Nenhuma monitorização encontrada"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro termo.`
                    : 'Ainda não há monitorizações cadastradas para os filtros selecionados.'
                }
                icon="lucide:activity"
              />
            ) : (
              <Table.Root size="sm" variant="line">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome da Monitorização
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w="8rem">
                      Status
                    </Table.ColumnHeader>
                    <Can permissions={['monitorizacao:atualizar', 'monitorizacao:excluir']} matchAll={false}>
                      <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="9rem">
                        Ações
                      </Table.ColumnHeader>
                    </Can>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {monitorizacoes.map((monitorizacao) => (
                    <Table.Row
                      key={monitorizacao.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      opacity={!monitorizacao.ativo ? 0.6 : 1}
                      bg={!monitorizacao.ativo ? { base: 'rgba(248, 250, 252, 0.4)', _dark: 'rgba(15, 23, 42, 0.4)' } : undefined}
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5}>
                        <HStack gap={3}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:activity" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" color="fg.primary">
                            {monitorizacao.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        {monitorizacao.descricao ? (
                          <Text fontSize="xs" color="fg.secondary" lineClamp={2} maxW="md">
                            {monitorizacao.descricao}
                          </Text>
                        ) : (
                          <Text as="span" fontSize="xs" color="fg.muted" fontStyle="italic">
                            Não informado
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          rounded="full"
                          px={2.5}
                          py={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          borderWidth="1px"
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                          bg={
                            monitorizacao.ativo
                              ? { base: 'emerald.50', _dark: 'rgba(2, 44, 34, 0.4)' }
                              : { base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }
                          }
                          color={
                            monitorizacao.ativo
                              ? { base: 'emerald.700', _dark: 'emerald.400' }
                              : { base: 'red.700', _dark: 'red.400' }
                          }
                          borderColor={
                            monitorizacao.ativo
                              ? { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.5)' }
                              : { base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }
                          }
                        >
                          <Box
                            w={1.5}
                            h={1.5}
                            rounded="full"
                            bg={monitorizacao.ativo ? 'emerald.500' : 'red.500'}
                          />
                          {monitorizacao.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Can permissions={['monitorizacao:atualizar', 'monitorizacao:excluir']} matchAll={false}>
                        <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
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
                            <Can permission="monitorizacao:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar Monitorização"
                                title="Editar Monitorização"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'brand.600', _dark: 'brand.400' },
                                  bg: { base: 'white', _dark: 'slate.700' },
                                }}
                                onClick={() => {
                                  setMonitorizacaoEditando(monitorizacao);
                                  setIsModalOpen(true);
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={monitorizacao.ativo ? 'Desativar' : 'Ativar'}
                                title={monitorizacao.ativo ? 'Desativar' : 'Ativar'}
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: monitorizacao.ativo
                                    ? { base: 'amber.600', _dark: 'amber.400' }
                                    : { base: 'emerald.600', _dark: 'emerald.400' },
                                  bg: { base: 'white', _dark: 'slate.700' },
                                }}
                                onClick={() => setMonitorizacaoParaAlternarStatus(monitorizacao)}
                              >
                                <Icon
                                  icon={monitorizacao.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                  width={16}
                                  height={16}
                                />
                              </IconButton>
                            </Can>
                            <Can permission="monitorizacao:excluir">
                              <IconButton
                                type="button"
                                aria-label="Excluir Monitorização"
                                title="Excluir Monitorização"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'red.600', _dark: 'red.400' },
                                  bg: { base: 'white', _dark: 'slate.700' },
                                }}
                                onClick={() => setMonitorizacaoParaExcluir(monitorizacao)}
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

          {!loading && !erro && monitorizacoes.length > 0 && (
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
                onPageChange={setPaginaAtual}
                totalRegistros={totalRegistros}
              />
            </Box>
          )}
        </Flex>

        {/* Modais */}
        <MonitorizacaoFormModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setMonitorizacaoEditando(null);
          }}
          simpleMode
          paraEditar={monitorizacaoEditando}
          onSuccess={() => {
            carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
            setIsModalOpen(false);
            setMonitorizacaoEditando(null);
          }}
        />

        <ConfirmDeleteModal
          isOpen={!!monitorizacaoParaExcluir}
          onClose={() => setMonitorizacaoParaExcluir(null)}
          onConfirm={confirmarExclusao}
          title="Excluir Monitorização?"
          itemName={monitorizacaoParaExcluir?.nome || ''}
          isLoading={isExcluindo}
        />

        <InfoModal
          isOpen={!!monitorizacaoParaAlternarStatus}
          onClose={() => setMonitorizacaoParaAlternarStatus(null)}
          onConfirm={alternarStatus}
          title={monitorizacaoParaAlternarStatus?.ativo ? 'Desativar Monitorização?' : 'Reativar Monitorização?'}
          icon={
            monitorizacaoParaAlternarStatus?.ativo ? (
              <Box color="red.500">
                <Icon icon="lucide:alert-circle" width={48} height={48} />
              </Box>
            ) : (
              <Box color="emerald.500">
                <Icon icon="lucide:refresh-cw" width={48} height={48} />
              </Box>
            )
          }
          confirmText={monitorizacaoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
          confirmButtonColor={monitorizacaoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
          cancelText="Voltar"
          isLoading={isAlterandoStatus}
        >
          <Text color="fg.secondary">
            Tem certeza que deseja {monitorizacaoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a monitorização{' '}
            <Text as="strong" color="fg.primary" textTransform="uppercase">
              {monitorizacaoParaAlternarStatus?.nome}
            </Text>?
          </Text>
        </InfoModal>
      </Flex>
    </ProtectedRoute>
  );
}
