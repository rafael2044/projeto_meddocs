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
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import dynamic from 'next/dynamic';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useModelosPrescricao } from './useModelosPrescricao';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

const ModeloPrescricaoFormModal = dynamic(() => import('@/components/modelo-prescricao/ModeloPrescricaoFormModal').then(m => m.ModeloPrescricaoFormModal));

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

        {/* CABEÇALHO */}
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
            align={{ lg: 'center' }}
            justify="space-between"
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
                <Icon icon="material-symbols-light:prescriptions" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Modelos de Prescrição
                  </Heading>
                  {!loading && (
                    <Badge
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Templates globais para prescrições médicas
                </Text>
              </Box>
            </HStack>

            <Flex direction={{ base: 'column', sm: 'row' }} align={{ base: 'stretch', sm: 'center' }} gap={2.5}>
              <chakra.form onSubmit={handleBusca} position="relative" w={{ base: 'full', sm: 'auto' }}>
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
                  placeholder="Buscar modelo..."
                  value={buscaInput}
                  onChange={(e) => setBuscaInput(e.target.value)}
                  w={{ base: 'full', sm: '16rem' }}
                  pl={10}
                  pr={3.5}
                  size="md"
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
                  color="fg.primary"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
                />
                <chakra.button type="submit" display="none">Buscar</chakra.button>
              </chakra.form>

              <Can permission="modelo_prescricao:criar">
                <Button
                  type="button"
                  colorPalette="blue"
                  size="md"
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="xs"
                  shadow="sm"
                  flexShrink={0}
                  onClick={() => {
                    setModeloEditando(null);
                    setIsFormOpen(true);
                  }}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Novo Modelo
                </Button>
              </Can>
            </Flex>
          </Flex>
        </Box>

        {/* CARD DA TABELA */}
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
              <TableSkeleton rows={8} cols={4} />
            ) : erro ? (
              <Box p={8} textAlign="center" fontSize="xs" fontWeight="semibold" color="rose.500">
                {erro}
              </Box>
            ) : modelos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum modelo encontrado"
                  description="Não há modelos cadastrados para o termo de busca solicitado."
                  icon={<Icon icon="lucide:file-text" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" variant="line">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(4px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome do Modelo
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Qtd. Itens
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Orientações
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="8rem">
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
                      _hover={{ bg: { base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                          {modelo.nome}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          rounded="full"
                          px={2.5}
                          py={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          borderWidth="1px"
                          bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                          color={{ base: 'blue.700', _dark: 'blue.300' }}
                          borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                        >
                          <Box w={1.5} h={1.5} rounded="full" bg="blue.500" />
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
                              size="sm"
                              rounded="xl"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'amber.600', _dark: 'amber.400' },
                                bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.2)' },
                              }}
                              onClick={() => {
                                setModeloEditando(modelo);
                                setIsFormOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="modelo_prescricao:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="sm"
                              rounded="xl"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'rose.600', _dark: 'rose.400' },
                                bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
                              }}
                              onClick={() => setModeloParaExcluir(modelo)}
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

          {!loading && !erro && (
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
      </Flex>

      {/* MODAIS */}
      <ConfirmDeleteModal
        isOpen={!!modeloParaExcluir}
        title="Excluir Modelo de Prescrição?"
        itemName={modeloParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setModeloParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      {isFormOpen && <ModeloPrescricaoFormModal
        isOpen
        onClose={() => setIsFormOpen(false)}
        onSuccess={() => carregarModelos(buscaInput, paginaAtual)}
        modeloParaEditar={modeloEditando}
      />}
    </ProtectedRoute>
  );
}
