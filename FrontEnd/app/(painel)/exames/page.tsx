'use client';

import { useState } from 'react';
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
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ExameFormModal } from '@/components/exame/ExameFormModal';
import { TipoExameFormModal } from '@/components/tipo-exame/TipoExameFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { useExames } from './useExames';

export default function ExamesPage() {
  const {
    exames,
    loading,
    erro,
    exameParaExcluir,
    setExameParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    exameEditando,
    setExameEditando,
    exameParaAlternarStatus,
    setExameParaAlternarStatus,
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
    alternarStatusExame,
    carregarExames,
  } = useExames();

  const [isTipoExameModalOpen, setIsTipoExameModalOpen] = useState(false);

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarExames('', 1, filtroAtivo);
  };

  return (
    <ProtectedRoute permission="exame:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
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
                <Icon icon="healthicons:clinical-a" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Catálogo de Exames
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
                    {totalRegistros} {totalRegistros === 1 ? 'Exame' : 'Exames'}
                  </Badge>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gestão e padronização dos exames laboratoriais e de imagem solicitáveis
                </Text>
              </Box>
            </HStack>

            <Flex wrap="wrap" align="center" gap={2.5} w={{ base: 'full', lg: 'auto' }} justify="flex-end">
              <Can permission="tipo_exame:ler">
                <Button
                  type="button"
                  onClick={() => setIsTipoExameModalOpen(true)}
                  bg={{ base: 'slate.100', _dark: 'slate.800' }}
                  _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
                  color="fg.primary"
                  px={4}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="sm"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  w={{ base: 'full', sm: 'auto' }}
                >
                  <HStack gap={2}>
                    <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                      <Icon icon="material-symbols:radiology-outline" width={16} height={16} />
                    </Box>
                    <Text>Tipos de Exame</Text>
                  </HStack>
                </Button>
              </Can>

              <Can permission="exame:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setExameEditando(null);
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
                    <Text>Novo Exame</Text>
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
            <Box as="form" onSubmit={handleBusca} position="relative" flex="1" maxW="xl" display="flex" alignItems="center" gap={2}>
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
                  placeholder="Buscar por nome do exame ou instruções..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={10}
                  pr={9}
                  py={2}
                  h="auto"
                  fontSize="sm"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    title="Limpar busca"
                    onClick={limparBusca}
                    position="absolute"
                    right={2}
                    top="50%"
                    transform="translateY(-50%)"
                    size="xs"
                    variant="ghost"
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
                px={3.5}
                py={2}
                h="auto"
                bg={{ base: 'slate.900', _dark: 'slate.800' }}
                _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                color="white"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                flexShrink={0}
                borderWidth="1px"
                borderColor={{ base: 'transparent', _dark: 'slate.700' }}
              >
                <HStack gap={1.5}>
                  <Icon icon="lucide:search" width={14} height={14} />
                  <Text display={{ base: 'none', sm: 'inline' }}>Buscar</Text>
                </HStack>
              </Button>
            </Box>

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
                        <Select.Trigger pl={8} pr={8} py={2} h="auto" fontSize="xs" fontWeight="semibold" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="xl" color="fg.secondary" cursor="pointer" _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
                          <Select.ValueText placeholder='Selecione...' truncate />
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

              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                onClick={() => carregarExames(buscaInput, paginaAtual, filtroAtivo)}
                p={2}
                h="auto"
                minW="auto"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                color="fg.muted"
                _hover={{
                  color: { base: 'blue.600', _dark: 'blue.400' },
                  borderColor: { base: 'blue.200', _dark: 'blue.800' },
                }}
              >
                <Box
                  display="inline-flex"
                  animation={loading ? 'spin' : undefined}
                  color={loading ? 'blue.600' : undefined}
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
            <Box flexShrink={0}>
              <Icon icon="lucide:alert-circle" width={16} height={16} />
            </Box>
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
              <TableSkeleton rows={8} cols={5} />
            ) : exames.length === 0 ? (
              <EmptyState
                title="Nenhum exame encontrado"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro termo.`
                    : 'Ainda não há exames cadastrados para os filtros selecionados.'
                }
                icon="healthicons:clinical-a"
              />
            ) : (
              <Table.Root size="sm" w="full" variant="line">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(8px)"
                  zIndex={10}
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome do Exame
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={52}>
                      Tipo de Exame
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição / Instruções
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={28}>
                      Status
                    </Table.ColumnHeader>
                    <Can permissions={['exame:atualizar', 'exame:excluir']} matchAll={false}>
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
                    </Can>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {exames.map((exame) => (
                    <Table.Row
                      key={exame.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      opacity={!exame.ativo ? 0.6 : 1}
                      bg={!exame.ativo ? 'bg.subtle' : 'transparent'}
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background 0.15s"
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
                            <Icon icon="healthicons:clinical-a" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" color="fg.primary" textTransform="uppercase">
                            {exame.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {exame.tipo_exame?.nome ? (
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                            px={2.5}
                            py={1}
                            rounded="lg"
                            fontSize="xs"
                            fontWeight="semibold"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            borderWidth="1px"
                            borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                            textTransform="none"
                          >
                            <Icon icon="material-symbols:radiology-outline" width={14} height={14} />
                            {exame.tipo_exame.nome}
                          </Badge>
                        ) : (
                          <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                            Sem tipo definido
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        {exame.descricao ? (
                          <Text fontSize="xs" color="fg.secondary" lineClamp={2} maxW="md">
                            {exame.descricao}
                          </Text>
                        ) : (
                          <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                            Sem instruções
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
                            exame.ativo
                              ? { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.4)' }
                              : { base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }
                          }
                          color={
                            exame.ativo
                              ? { base: 'emerald.700', _dark: 'emerald.400' }
                              : { base: 'red.700', _dark: 'red.400' }
                          }
                          borderColor={
                            exame.ativo
                              ? { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.5)' }
                              : { base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }
                          }
                        >
                          <Box w={1.5} h={1.5} rounded="full" bg={exame.ativo ? 'emerald.500' : 'red.500'} />
                          {exame.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Can permissions={['exame:atualizar', 'exame:excluir']} matchAll={false}>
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
                            <Can permission="exame:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar Exame"
                                title="Editar Exame"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{ color: { base: 'blue.600', _dark: 'blue.400' }, bg: 'bg.surface' }}
                                onClick={() => {
                                  setExameEditando(exame);
                                  setIsModalOpen(true);
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={exame.ativo ? 'Desativar Exame' : 'Ativar Exame'}
                                title={exame.ativo ? 'Desativar Exame' : 'Ativar Exame'}
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: exame.ativo
                                    ? { base: 'amber.600', _dark: 'amber.400' }
                                    : { base: 'emerald.600', _dark: 'emerald.400' },
                                  bg: 'bg.surface',
                                }}
                                onClick={() => setExameParaAlternarStatus(exame)}
                              >
                                <Icon icon={exame.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'} width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="exame:excluir">
                              <IconButton
                                type="button"
                                aria-label="Excluir Exame"
                                title="Excluir Exame"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{ color: { base: 'red.600', _dark: 'red.400' }, bg: 'bg.surface' }}
                                onClick={() => setExameParaExcluir(exame)}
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

          {!loading && !erro && exames.length > 0 && (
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

        {/* Modais */}
        <ExameFormModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setExameEditando(null);
          }}
          exameParaEditar={exameEditando}
          onSuccess={() => carregarExames(buscaInput, paginaAtual, filtroAtivo)}
        />

        <TipoExameFormModal
          isOpen={isTipoExameModalOpen}
          onClose={() => setIsTipoExameModalOpen(false)}
          onSuccess={() => carregarExames(buscaInput, paginaAtual, filtroAtivo)}
        />

        <ConfirmDeleteModal
          isOpen={!!exameParaExcluir}
          title="Excluir Exame?"
          itemName={exameParaExcluir ? exameParaExcluir.nome : ''}
          isLoading={isExcluindo}
          onClose={() => setExameParaExcluir(null)}
          onConfirm={confirmarExclusao}
        />

        <InfoModal
          isOpen={!!exameParaAlternarStatus}
          onClose={() => setExameParaAlternarStatus(null)}
          title={exameParaAlternarStatus?.ativo ? 'Desativar Exame?' : 'Reativar Exame?'}
          icon={
            exameParaAlternarStatus?.ativo ? (
              <Box color="red.500">
                <Icon icon="lucide:alert-circle" width={48} height={48} />
              </Box>
            ) : (
              <Box color="emerald.500">
                <Icon icon="lucide:refresh-cw" width={48} height={48} />
              </Box>
            )
          }
          confirmText={exameParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
          cancelText="Voltar"
          confirmButtonColor={exameParaAlternarStatus?.ativo ? 'red' : 'emerald'}
          onConfirm={alternarStatusExame}
          isLoading={isAlterandoStatus}
        >
          <Text color="fg.secondary">
            Tem certeza que deseja {exameParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o exame{' '}
            <Text as="strong" color="fg.primary" textTransform="uppercase">
              {exameParaAlternarStatus?.nome}
            </Text>
            ?
          </Text>
        </InfoModal>
      </Flex>
    </ProtectedRoute>
  );
}
