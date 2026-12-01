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
              <Icon icon="lucide:file-stack" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Templates de Laudo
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
                Modelos pré-preenchidos para laudos de exame
              </Text>
            </Box>
          </Flex>

          <Can permission="ficha_exame:criar">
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
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Novo Template
            </Button>
          </Can>
        </Flex>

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
                  title="Nenhum template cadastrado"
                  description="Crie templates para pré-preencher os campos do laudo automaticamente."
                  icon={<Icon icon="lucide:file-stack" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" variant="line" interactive>
                <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle">
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w="25%">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Tipo de Exame
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={28}>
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
                      opacity={!modelo.ativo ? 0.65 : 1}
                      _hover={{ bg: 'bg.subtle' }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} fontWeight="semibold" fontSize="xs" color="fg.primary" whiteSpace="nowrap">
                        <HStack gap={2}>
                          <Text>{modelo.nome}</Text>
                          {!modelo.ativo && (
                            <Badge colorPalette="rose" variant="subtle" rounded="full" px={2} py={0.5} fontSize="2xs" fontWeight="semibold">
                              Inativo
                            </Badge>
                          )}
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="xs" whiteSpace="nowrap">
                        {modelo.tipo_exame?.nome ? (
                          <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                            {modelo.tipo_exame.nome}
                          </Badge>
                        ) : (
                          <Text as="span" color="fg.muted" fontStyle="italic" fontSize="xs">
                            Todos
                          </Text>
                        )}
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} color="fg.secondary" fontSize="xs" whiteSpace="normal">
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
                              size="xs"
                              variant="ghost"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                              onClick={() => {
                                setModeloEditando(modelo);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                          </Can>
                          <Can permission="ficha_exame:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              size="xs"
                              variant="ghost"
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

          {!loading && !erro && totalRegistros > 0 && (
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
