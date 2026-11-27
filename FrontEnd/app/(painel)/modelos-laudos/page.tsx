'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useModelosLaudos } from './useModelosLaudos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { ModeloLaudoFormModal } from '@/components/modelo-laudo/ModeloLaudoFormModal';

export default function ModelosLaudosPage() {
  const {
    modelos,
    loading,
    erro,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    isModalOpen,
    setIsModalOpen,
    modeloEditando,
    setModeloEditando,
    modeloParaExcluir,
    setModeloParaExcluir,
    isExcluindo,
    carregarModelos,
    confirmarExclusao,
  } = useModelosLaudos();

  return (
    <ProtectedRoute permission="ficha_exame:pagina">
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
          <Flex direction={{ base: 'column', sm: 'row' }} align={{ base: 'stretch', sm: 'center' }} justify="space-between" gap={4}>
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
                <Icon icon="lucide:file-stack" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Templates de Laudo
                  </Heading>
                  {!loading && (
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
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Modelos pré-preenchidos para laudos de exame
                </Text>
              </Box>
            </HStack>

            <Can permission="ficha_exame:criar">
              <Button
                type="button"
                onClick={() => {
                  setModeloEditando(null);
                  setIsModalOpen(true);
                }}
                px={4}
                py={2.5}
                h="auto"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontWeight="semibold"
                fontSize="xs"
                shadow="sm"
                flexShrink={0}
              >
                <HStack gap={2}>
                  <Icon icon="lucide:plus" width={16} height={16} />
                  <Text>Novo Template</Text>
                </HStack>
              </Button>
            </Can>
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
                  title="Nenhum template cadastrado"
                  description="Crie templates para pré-preencher os campos do laudo automaticamente."
                  icon={<Icon icon="lucide:file-stack" width={28} height={28} />}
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
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w="25%">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Tipo de Exame
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                      w={28}
                    >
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
                      opacity={!modelo.ativo ? 0.6 : 1}
                      _hover={{ bg: { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} fontWeight="semibold" fontSize="sm" color="fg.primary" whiteSpace="nowrap">
                        <HStack gap={2}>
                          <Text>{modelo.nome}</Text>
                          {!modelo.ativo && (
                            <Badge
                              display="inline-flex"
                              alignItems="center"
                              gap={1.5}
                              px={2}
                              py={0.5}
                              fontSize="11px"
                              fontWeight="semibold"
                              rounded="full"
                              borderWidth="1px"
                              textTransform="none"
                              bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.3)' }}
                              color={{ base: 'rose.700', _dark: 'rose.300' }}
                              borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                            >
                              <Box w={1.5} h={1.5} rounded="full" bg="rose.500" />
                              Inativo
                            </Badge>
                          )}
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="sm" whiteSpace="nowrap">
                        {modelo.tipo_exame?.nome || (
                          <Text as="span" color="fg.muted" fontStyle="italic" fontSize="xs">
                            Todos
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="sm" whiteSpace="normal">
                        {modelo.descricao ? (
                          <Text lineClamp={2}>{modelo.descricao}</Text>
                        ) : (
                          <Text as="span" color="fg.muted" fontStyle="italic" fontSize="xs">
                            Sem descrição
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack justify="flex-end" gap={1}>
                          <Can permission="ficha_exame:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              size="sm"
                              variant="ghost"
                              rounded="xl"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'amber.600', _dark: 'amber.400' },
                                bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.2)' },
                              }}
                              onClick={() => {
                                setModeloEditando(modelo);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="ficha_exame:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              size="sm"
                              variant="ghost"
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

          {!loading && !erro && totalRegistros > 0 && (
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

      {/* MODAIS */}
      <ModeloLaudoFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setModeloEditando(null);
        }}
        onSuccess={() => carregarModelos(paginaAtual)}
        modeloParaEditar={modeloEditando}
      />

      <ConfirmDeleteModal
        isOpen={!!modeloParaExcluir}
        title="Excluir Template?"
        itemName={modeloParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setModeloParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
    </ProtectedRoute>
  );
}
