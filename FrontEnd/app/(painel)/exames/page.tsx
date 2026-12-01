'use client';

import { useMemo, useState } from 'react';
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

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'true', label: 'Status: Ativos' },
          { value: 'false', label: 'Status: Inativos' },
          { value: 'all', label: 'Status: Todos' },
        ],
      }),
    []
  );

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarExames('', 1, filtroAtivo);
  };

  return (
    <ProtectedRoute permission="exame:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', sm: 'center' }}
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
              <Icon icon="healthicons:clinical-a" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Catálogo de Exames
                </Heading>
                <Badge
                  colorPalette="brand"
                  variant="subtle"
                  rounded="full"
                  px={2.5}
                  py={0.5}
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  {totalRegistros} {totalRegistros === 1 ? 'exame' : 'exames'}
                </Badge>
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Gestão e padronização dos exames laboratoriais e de imagem solicitáveis
              </Text>
            </Box>
          </Flex>

          <Flex wrap="wrap" align="center" gap={2} justify="flex-end">
            <Can permission="tipo_exame:ler">
              <Button
                type="button"
                size="sm"
                variant="outline"
                h="38px"
                px={3.5}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={() => setIsTipoExameModalOpen(true)}
              >
                <Icon icon="material-symbols:radiology-outline" width={15} height={15} />
                Tipos de Exame
              </Button>
            </Can>

            <Can permission="exame:criar">
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                h="38px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => {
                  setExameEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Novo Exame
              </Button>
            </Can>
          </Flex>
        </Flex>

        {/* ALERTA DE ERRO */}
        {erro && (
          <HStack
            p={3.5}
            bg={{ base: 'rose.50', _dark: 'rose.950/30' }}
            color={{ base: 'rose.600', _dark: 'rose.400' }}
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rose.900/50' }}
            gap={2.5}
            fontSize="xs"
            fontWeight="medium"
            flexShrink={0}
          >
            <Icon icon="lucide:alert-circle" width={16} height={16} />
            <Text>{erro}</Text>
          </HStack>
        )}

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
          {/* TOOLBAR */}
          <Flex
            px={4}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            gap={2.5}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            flexShrink={0}
          >
            <Flex as="form" onSubmit={handleBusca} flex="1" maxW="lg" align="center" gap={2}>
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
                  <Icon icon="lucide:search" width={15} height={15} />
                </Flex>
                <Input
                  type="text"
                  placeholder="Buscar por nome do exame ou instruções..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={9}
                  pr={9}
                  h="38px"
                  fontSize="xs"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                  }}
                />
                {buscaInput && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    title="Limpar busca"
                    onClick={limparBusca}
                    position="absolute"
                    right={1.5}
                    top="50%"
                    transform="translateY(-50%)"
                    size="xs"
                    variant="ghost"
                    rounded="lg"
                    color="fg.muted"
                    _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                  >
                    <Icon icon="lucide:x" width={13} height={13} />
                  </IconButton>
                )}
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
                <Text as="span" display={{ base: 'none', sm: 'inline' }}>Buscar</Text>
              </Button>
            </Flex>

            <HStack gap={2} justify="flex-end">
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
                  <Icon icon="lucide:filter" width={13} height={13} />
                </Flex>
                <Select.Root
                  collection={statusCollection}
                  value={String(filtroAtivo ?? '') !== '' ? [String(filtroAtivo)] : []}
                  onValueChange={(details) => {
                    setFiltroAtivo(details.value[0] ?? '');
                    setPaginaAtual(1);
                  }}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      pl={8}
                      pr={8}
                      h="36px"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="xl"
                      color="fg.secondary"
                      cursor="pointer"
                    >
                      <Select.ValueText placeholder="Status" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator color="fg.muted" />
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
              </Box>

              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                variant="outline"
                size="sm"
                h="36px"
                w="36px"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={() => carregarExames(buscaInput, paginaAtual, filtroAtivo)}
              >
                <Box display="inline-flex" color={loading ? 'brand.600' : undefined} css={loading ? { animation: 'spin 1s linear infinite' } : undefined}>
                  <Icon icon="lucide:refresh-cw" width={15} height={15} />
                </Box>
              </IconButton>
            </HStack>
          </Flex>

          <Box flex="1" overflow="auto">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={5} />
              </Box>
            ) : exames.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum exame encontrado"
                  description={
                    buscaInput
                      ? `Não encontramos resultados para "${buscaInput}". Tente outro termo.`
                      : 'Ainda não há exames cadastrados para os filtros selecionados.'
                  }
                  icon="healthicons:clinical-a"
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" variant="line" interactive>
                <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={10}>
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome do Exame
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={52}>
                      Tipo de Exame
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição / Instruções
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={28}>
                      Status
                    </Table.ColumnHeader>
                    <Can permissions={['exame:atualizar', 'exame:excluir']} matchAll={false}>
                      <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={32}>
                        Ações
                      </Table.ColumnHeader>
                    </Can>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {exames.map((exame) => (
                    <Table.Row
                      key={exame.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      opacity={!exame.ativo ? 0.65 : 1}
                      _hover={{ bg: 'bg.subtle' }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5}>
                        <Text fontSize="xs" fontWeight="semibold" color="fg.primary" textTransform="uppercase">
                          {exame.nome}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {exame.tipo_exame?.nome ? (
                          <Badge
                            colorPalette="brand"
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="2xs"
                            fontWeight="semibold"
                          >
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
                          colorPalette={exame.ativo ? 'emerald' : 'rose'}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="2xs"
                          fontWeight="semibold"
                        >
                          {exame.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Can permissions={['exame:atualizar', 'exame:excluir']} matchAll={false}>
                        <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                          <HStack justify="flex-end" gap={1}>
                            <Can permission="exame:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar Exame"
                                title="Editar Exame"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                color="fg.muted"
                                cursor="pointer"
                                _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                                onClick={() => {
                                  setExameEditando(exame);
                                  setIsModalOpen(true);
                                }}
                              >
                                <Icon icon="lucide:pencil" width={15} height={15} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={exame.ativo ? 'Desativar Exame' : 'Ativar Exame'}
                                title={exame.ativo ? 'Desativar Exame' : 'Ativar Exame'}
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                color="fg.muted"
                                cursor="pointer"
                                _hover={{
                                  color: exame.ativo ? 'amber.600' : 'emerald.600',
                                  bg: 'bg.subtle',
                                }}
                                onClick={() => setExameParaAlternarStatus(exame)}
                              >
                                <Icon icon={exame.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'} width={15} height={15} />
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
                                cursor="pointer"
                                _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                                onClick={() => setExameParaExcluir(exame)}
                              >
                                <Icon icon="lucide:trash-2" width={15} height={15} />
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
            <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0} mt="auto">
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
              <Box color="rose.500">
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
