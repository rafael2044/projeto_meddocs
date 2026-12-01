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
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import dynamic from 'next/dynamic';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useModelosPrescricao } from './useModelosPrescricao';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

const ModeloPrescricaoFormModal = dynamic(() =>
  import('@/components/modelo-prescricao/ModeloPrescricaoFormModal').then((m) => m.ModeloPrescricaoFormModal)
);

export default function ModelosPrescricaoPage() {
  const {
    modelos,
    loading,
    erro,
    isFormOpen,
    setIsFormOpen,
    modeloEditando,
    setModeloEditando,
    modeloParaExcluir,
    setModeloParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarModelos,
  } = useModelosPrescricao();

  return (
    <ProtectedRoute permission="modelo_prescricao:pagina">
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
              <Icon icon="material-symbols-light:prescriptions" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Modelos de Prescrição
                </Heading>
                {!loading && (
                  <Badge
                    colorPalette="brand"
                    variant="subtle"
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Templates globais para prescrições médicas
              </Text>
            </Box>
          </Flex>

          <Can permission="modelo_prescricao:criar">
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
                setModeloEditando(null);
                setIsFormOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Novo Modelo
            </Button>
          </Can>
        </Flex>

        {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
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
          <Flex
            as="form"
            onSubmit={handleBusca}
            px={4}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            align="center"
            justify="space-between"
            gap={2}
            flexShrink={0}
          >
            <Flex flex="1" maxW="md" align="center" gap={2}>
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
                  placeholder="Buscar modelo..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w="full"
                  pl={9}
                  pr={3.5}
                  h="38px"
                  fontSize="xs"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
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
                <Text as="span" display={{ base: 'none', sm: 'inline' }}>Buscar</Text>
              </Button>
            </Flex>
          </Flex>

          <Box flex="1" overflow="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={4} />
              </Box>
            ) : erro ? (
              <Box p={8} textAlign="center" fontSize="xs" fontWeight="semibold" color="rose.500">
                {erro}
              </Box>
            ) : modelos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum modelo encontrado"
                  description="Não há modelos cadastrados para o termo de busca solicitado."
                  icon={<Icon icon="lucide:file-text" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line" interactive>
                <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle">
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome do Modelo
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Qtd. Itens
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Orientações
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="8rem">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {modelos.map((modelo) => (
                    <Table.Row
                      key={modelo.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ bg: 'bg.subtle' }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontWeight="semibold" fontSize="xs" color="fg.primary">
                          {modelo.nome}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette="brand"
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="2xs"
                          fontWeight="semibold"
                        >
                          {modelo.total_itens} {modelo.total_itens === 1 ? 'item' : 'itens'}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5}>
                        <Text fontSize="xs" color="fg.muted" truncate maxW="sm">
                          {modelo.orientacoes_gerais || <Text as="span" fontStyle="italic">Sem orientações</Text>}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack justify="flex-end" gap={1}>
                          <Can permission="modelo_prescricao:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                              onClick={() => {
                                setModeloEditando(modelo);
                                setIsFormOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                          </Can>
                          <Can permission="modelo_prescricao:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                              onClick={() => setModeloParaExcluir(modelo)}
                            >
                              <Icon icon="lucide:trash-2" width={15} height={15} />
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

          {!loading && !erro && (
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
      </Flex>

      <ConfirmDeleteModal
        isOpen={!!modeloParaExcluir}
        title="Excluir Modelo de Prescrição?"
        itemName={modeloParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setModeloParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      {isFormOpen && (
        <ModeloPrescricaoFormModal
          isOpen
          onClose={() => setIsFormOpen(false)}
          onSuccess={() => carregarModelos(buscaInput, paginaAtual)}
          modeloParaEditar={modeloEditando}
        />
      )}
    </ProtectedRoute>
  );
}
