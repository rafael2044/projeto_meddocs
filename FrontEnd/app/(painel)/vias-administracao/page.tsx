'use client';

import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ViaAdministracaoFormModal } from '@/components/via-administracao/ViaAdministracaoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { useViasAdministracao } from './useViasAdministracao';

export default function ViasAdministracaoPage() {
  const {
    viasAdministracao,
    loading,
    erro,
    viaAdministracaoParaExcluir,
    setViaAdministracaoParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    viaAdministracaoEditando,
    setViaAdministracaoEditando,
    viaAdministracaoParaAlternarStatus,
    setViaAdministracaoParaAlternarStatus,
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
    carregarViasAdministracao,
  } = useViasAdministracao();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarViasAdministracao('', 1, filtroAtivo);
  };

  return (
    <ProtectedRoute permission="via_administracao:pagina">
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
                <Icon icon="lucide:route" width={24} height={24} />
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
                    Vias de Administração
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
                    <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                    {totalRegistros} {totalRegistros === 1 ? 'Via' : 'Vias'}
                  </Badge>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Catálogo de vias de administração de medicamentos (oral, intravenosa, intramuscular, tópica)
                </Text>
              </Box>
            </Flex>

            <Flex wrap="wrap" align="center" gap={2.5} w={{ base: 'full', lg: 'auto' }} justify="flex-end">
              <Can permission="via_administracao:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setViaAdministracaoEditando(null);
                    setIsModalOpen(true);
                  }}
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  px={4}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="sm"
                  shadow="md"
                  w={{ base: 'full', sm: 'auto' }}
                >
                  <HStack gap={2}>
                    <Icon icon="lucide:plus" width={16} height={16} />
                    <Text>Nova Via de Administração</Text>
                  </HStack>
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
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por nome da via de administração..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  pl={10}
                  pr={9}
                  py={2}
                  h="auto"
                  fontSize="sm"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  rounded="xl"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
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
                    right={2}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                    rounded="lg"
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
                bg={{ base: '#0f172a', _dark: '#1e293b' }}
                _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
                color="white"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                flexShrink={0}
                borderWidth="1px"
                borderColor={{ base: 'transparent', _dark: 'border.subtle' }}
              >
                <HStack gap={1.5}>
                  <Icon icon="lucide:search" width={14} height={14} />
                  <Text display={{ base: 'none', sm: 'inline' }}>Buscar</Text>
                </HStack>
              </Button>
            </chakra.form>

            <HStack gap={2} alignSelf={{ base: 'flex-end', sm: 'auto' }}>
              <Box position="relative" display="flex" alignItems="center">
                <Box
                  position="absolute"
                  left={3}
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
                </Box>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Status: Ativos" }, { value: "false", label: "Status: Inativos" }, { value: "all", label: "Status: Todos" }] });
                  return (
                    <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} size="sm" w="auto" minW="160px" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger pl={8} fontSize="xs" fontWeight="semibold" bg="bg.subtle" borderColor="border.subtle" rounded="xl" color="fg.primary" cursor="pointer">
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
                onClick={() => carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo)}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                color={loading ? 'blue.600' : 'fg.muted'}
                _hover={{
                  color: { base: 'blue.600', _dark: 'blue.400' },
                  borderColor: { base: 'blue.200', _dark: 'blue.800' },
                }}
              >
                <Box
                  display="inline-flex"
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
          <Flex
            p={3.5}
            bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
            color={{ base: 'red.600', _dark: 'red.400' }}
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
            align="center"
            gap={2.5}
            fontSize="sm"
            fontWeight="medium"
            flexShrink={0}
          >
            <Box flexShrink={0}>
              <Icon icon="lucide:alert-circle" width={16} height={16} />
            </Box>
            <Text>{erro}</Text>
          </Flex>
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
              <TableSkeleton rows={8} cols={3} />
            ) : viasAdministracao.length === 0 ? (
              <EmptyState
                title="Nenhuma via de administração encontrada"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro termo.`
                    : 'Ainda não há vias de administração cadastradas para os filtros selecionados.'
                }
                icon="lucide:route"
              />
            ) : (
              <Table.Root size="sm" variant="line" w="full">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                  zIndex={10}
                >
                  <Table.Row borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome da Via de Administração
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w="32">
                      Status
                    </Table.ColumnHeader>
                    <Can permissions={['via_administracao:atualizar', 'via_administracao:excluir']} matchAll={false}>
                      <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="36">
                        Ações
                      </Table.ColumnHeader>
                    </Can>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {viasAdministracao.map((via) => (
                    <Table.Row
                      key={via.id}
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background-color 0.15s"
                      opacity={!via.ativo ? 0.6 : 1}
                      bg={!via.ativo ? 'bg.subtle' : undefined}
                    >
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
                            <Icon icon="lucide:route" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" color="fg.primary">
                            {via.nome}
                          </Text>
                        </HStack>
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
                          bg={
                            via.ativo
                              ? { base: 'green.50', _dark: 'rgba(6, 78, 59, 0.4)' }
                              : { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.4)' }
                          }
                          color={
                            via.ativo
                              ? { base: 'green.700', _dark: 'green.400' }
                              : { base: 'red.700', _dark: 'red.400' }
                          }
                          borderWidth="1px"
                          borderColor={
                            via.ativo
                              ? { base: 'green.200', _dark: 'rgba(6, 95, 70, 0.5)' }
                              : { base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }
                          }
                          textTransform="none"
                        >
                          <Box w={1.5} h={1.5} rounded="full" bg={via.ativo ? 'green.500' : 'red.500'} />
                          {via.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Can permissions={['via_administracao:atualizar', 'via_administracao:excluir']} matchAll={false}>
                        <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                          <HStack
                            display="inline-flex"
                            justify="flex-end"
                            gap={1}
                            bg="bg.subtle"
                            p={1}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <Can permission="via_administracao:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar Via de Administração"
                                title="Editar Via de Administração"
                                variant="ghost"
                                size="xs"
                                onClick={() => {
                                  setViaAdministracaoEditando(via);
                                  setIsModalOpen(true);
                                }}
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                                rounded="lg"
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={via.ativo ? 'Desativar' : 'Ativar'}
                                title={via.ativo ? 'Desativar' : 'Ativar'}
                                variant="ghost"
                                size="xs"
                                onClick={() => setViaAdministracaoParaAlternarStatus(via)}
                                color="fg.muted"
                                _hover={{
                                  color: via.ativo
                                    ? { base: 'orange.600', _dark: 'orange.400' }
                                    : { base: 'green.600', _dark: 'green.400' },
                                  bg: 'bg.surface',
                                }}
                                rounded="lg"
                              >
                                <Icon
                                  icon={via.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                  width={16}
                                  height={16}
                                />
                              </IconButton>
                            </Can>
                            <Can permission="via_administracao:excluir">
                              <IconButton
                                type="button"
                                aria-label="Excluir Via de Administração"
                                title="Excluir Via de Administração"
                                variant="ghost"
                                size="xs"
                                onClick={() => setViaAdministracaoParaExcluir(via)}
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'red.600', _dark: 'red.400' },
                                  bg: 'bg.surface',
                                }}
                                rounded="lg"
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

          {!loading && !erro && viasAdministracao.length > 0 && (
            <Box
              px={5}
              py={3.5}
              bg="bg.subtle"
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

        {/* Modais */}
        <ViaAdministracaoFormModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setViaAdministracaoEditando(null);
          }}
          paraEditar={viaAdministracaoEditando}
          onSuccess={() => {
            carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
            setIsModalOpen(false);
            setViaAdministracaoEditando(null);
          }}
          simpleMode
        />

        <ConfirmDeleteModal
          isOpen={!!viaAdministracaoParaExcluir}
          title="Excluir Via de Administração?"
          itemName={viaAdministracaoParaExcluir ? viaAdministracaoParaExcluir.nome : ''}
          isLoading={isExcluindo}
          onClose={() => setViaAdministracaoParaExcluir(null)}
          onConfirm={confirmarExclusao}
        />

        <InfoModal
          isOpen={!!viaAdministracaoParaAlternarStatus}
          onClose={() => setViaAdministracaoParaAlternarStatus(null)}
          title={
            viaAdministracaoParaAlternarStatus?.ativo
              ? 'Desativar Via de Administração?'
              : 'Reativar Via de Administração?'
          }
          icon={
            viaAdministracaoParaAlternarStatus?.ativo ? (
              <Box color="red.500">
                <Icon icon="lucide:alert-circle" width={48} height={48} />
              </Box>
            ) : (
              <Box color="green.500">
                <Icon icon="lucide:refresh-cw" width={48} height={48} />
              </Box>
            )
          }
          confirmText={viaAdministracaoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
          cancelText="Voltar"
          confirmButtonColor={viaAdministracaoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
          onConfirm={alternarStatus}
          isLoading={isAlterandoStatus}
        >
          <Text color="fg.secondary">
            Tem certeza que deseja {viaAdministracaoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a via de
            administração{' '}
            <Text as="strong" color="fg.primary" textTransform="uppercase">
              {viaAdministracaoParaAlternarStatus?.nome}
            </Text>
            ?
          </Text>
        </InfoModal>
      </Flex>
    </ProtectedRoute>
  );
}
