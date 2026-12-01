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
import { UnidadeMedidaFormModal } from '@/components/unidade-medida/UnidadeMedidaFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useUnidadesMedida } from './useUnidadesMedida';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function UnidadesMedidaPage() {
  const {
    unidades,
    loading,
    erro,
    unidadeParaExcluir,
    setUnidadeParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    unidadeEditando,
    setUnidadeEditando,
    buscaInput,
    setBuscaInput,
    filtroStatus,
    setFiltroStatus,
    handleBusca,
    confirmarExclusao,
    alternarStatus,
    carregarUnidades,
  } = useUnidadesMedida();

  const limparBusca = () => {
    setBuscaInput('');
    carregarUnidades('', filtroStatus);
  };

  return (
    <ProtectedRoute permission="unidade_medida:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* Cabeçalho */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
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
              <Icon icon="lucide:ruler" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center" flexWrap="wrap">
                <Heading
                  as="h1"
                  fontSize="xl"
                  fontWeight="bold"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                >
                  Unidades de Medida
                </Heading>
                {!loading && (
                  <Badge
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    variant="subtle"
                    colorPalette="brand"
                    textTransform="none"
                  >
                    {unidades.length} {unidades.length === 1 ? 'unidade' : 'unidades'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Gerencie as unidades de armazenamento e dispensação dos produtos
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <Can permission="unidade_medida:criar">
              <Button
                type="button"
                onClick={() => {
                  setUnidadeEditando(null);
                  setIsModalOpen(true);
                }}
                size="sm"
                colorPalette="brand"
                px={4}
                h="38px"
                bg="brand.600"
                _hover={{ bg: 'brand.700' }}
                color="white"
                rounded="xl"
                fontWeight="semibold"
                fontSize="xs"
                shadow="xs"
                cursor="pointer"
                flexShrink={0}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Nova Unidade
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Toolbar de Busca e Filtro */}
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
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por nome ou sigla..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  pl={10}
                  pr={9}
                  py={2}
                  h="auto"
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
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
                    _hover={{ color: 'fg.primary' }}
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

            <HStack justify="flex-end" gap={2}>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: "ATIVAS", label: "Somente Ativas" }, { value: "INATIVAS", label: "Somente Inativas" }, { value: "TODAS", label: "Todas" }] });
                return (
                  <Select.Root collection={_col1} value={String((filtroStatus) ?? '') !== '' ? [String(filtroStatus)] : []} onValueChange={(details) => setFiltroStatus((details.value[0] ?? '') as 'ATIVAS' | 'INATIVAS' | 'TODAS')} size="sm" w="auto" minW="150px" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger rounded="xl" fontSize="xs" fontWeight="semibold" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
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
                onClick={() => carregarUnidades(buscaInput, filtroStatus)}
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
                <HStack gap={1.5}>
                  <Box
                    display="inline-flex"
                    animation={loading ? 'spin 1s linear infinite' : undefined}
                  >
                    <Icon icon="lucide:refresh-cw" width={14} height={14} />
                  </Box>
                  <Text display={{ base: 'none', sm: 'inline' }}>Atualizar</Text>
                </HStack>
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
              <Flex
                h="full"
                direction="column"
                align="center"
                justify="center"
                p={8}
                textAlign="center"
              >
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
                  onClick={() => carregarUnidades(buscaInput, filtroStatus)}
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
            ) : unidades.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma unidade encontrada"
                  description="Não há unidades de medida cadastradas para o filtro selecionado."
                  icon={<Icon icon="lucide:ruler" width={24} height={24} />}
                />
              </Flex>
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
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Sigla
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w="32">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="32">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {unidades.map((unidade) => (
                    <Table.Row
                      key={unidade.id}
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'brand.50/50', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background-color 0.15s"
                      opacity={!unidade.ativo ? 0.65 : 1}
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={3}>
                          <Flex
                            w={8}
                            h={8}
                            rounded="lg"
                            bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
                            color={{ base: 'brand.600', _dark: 'brand.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:ruler" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {unidade.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          px={2.5}
                          py={1}
                          rounded="lg"
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="semibold"
                          bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800/50' }}
                          textTransform="none"
                        >
                          {unidade.sigla}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="sm" whiteSpace="normal" maxW="xs">
                        {unidade.descricao ? (
                          <Text lineClamp={2}>{unidade.descricao}</Text>
                        ) : (
                          <Text fontSize="xs" fontStyle="italic" color="fg.muted">
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {unidade.ativo ? (
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                            px={2.5}
                            py={1}
                            rounded="full"
                            fontSize="xs"
                            fontWeight="semibold"
                            bg={{ base: 'green.50', _dark: 'rgba(6, 78, 59, 0.25)' }}
                            color={{ base: 'green.700', _dark: 'green.400' }}
                            borderWidth="1px"
                            borderColor={{ base: 'green.200', _dark: 'rgba(6, 95, 70, 0.5)' }}
                            textTransform="none"
                          >
                            <Box w={1.5} h={1.5} rounded="full" bg="green.500" />
                            Ativa
                          </Badge>
                        ) : (
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                            px={2.5}
                            py={1}
                            rounded="full"
                            fontSize="xs"
                            fontWeight="semibold"
                            bg="bg.subtle"
                            color="fg.muted"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            textTransform="none"
                          >
                            <Box w={1.5} h={1.5} rounded="full" bg="fg.muted" />
                            Inativa
                          </Badge>
                        )}
                      </Table.Cell>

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
                          <Can permission="unidade_medida:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              onClick={() => {
                                setUnidadeEditando(unidade);
                                setIsModalOpen(true);
                              }}
                              color="fg.muted"
                              _hover={{
                                color: { base: 'brand.600', _dark: 'brand.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="unidade_medida:atualizar">
                            <IconButton
                              type="button"
                              aria-label={unidade.ativo ? 'Desativar' : 'Ativar'}
                              title={unidade.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              onClick={() => alternarStatus(unidade)}
                              color="fg.muted"
                              _hover={{
                                color: unidade.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'green.600', _dark: 'green.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon
                                icon={unidade.ativo ? 'lucide:ban' : 'lucide:check-circle'}
                                width={16}
                                height={16}
                              />
                            </IconButton>
                          </Can>
                          <Can permission="unidade_medida:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              onClick={() => setUnidadeParaExcluir(unidade)}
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
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>
        </Flex>
      </Flex>

      <UnidadeMedidaFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paraEditar={unidadeEditando}
        onSuccess={() => carregarUnidades(buscaInput, filtroStatus)}
      />

      <ConfirmDeleteModal
        isOpen={!!unidadeParaExcluir}
        onClose={() => setUnidadeParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Unidade de Medida"
        itemName={unidadeParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />
    </ProtectedRoute>
  );
}
