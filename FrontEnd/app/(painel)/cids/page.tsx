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
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { CidFormModal } from '@/components/cid/CidFormModal';
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { useCids } from './useCids';

export default function CidsPage() {
  const {
    cids,
    loading,
    erro,
    isModalOpen, setIsModalOpen,
    cidEditando, setCidEditando,
    cidParaExcluir, setCidParaExcluir,
    isExcluindo,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput, setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarCids
  } = useCids();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarCids('', 1);
  };

  return (
    <ProtectedRoute permission="cid:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* CABEÇALHO LIMPO + AÇÕES PRINCIPAIS */}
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
              <Icon icon="material-symbols:view-list-sharp" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center" flexWrap="wrap">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                  Tabela de CIDs
                </Heading>
                <Badge rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" textTransform="none">
                  {totalRegistros} {totalRegistros === 1 ? 'CID' : 'CIDs'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Catálogo de Classificação Internacional de Doenças (CID-10)
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <Can permission="cid:criar">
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
                  setCidEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Novo CID
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Barra de Busca e Filtros */}
        <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" px={4} py={3} shadow="xs" flexShrink={0}>
          <Flex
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
                  placeholder="Buscar por código (Ex: J01) ou descrição da patologia..."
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
                  _focus={{ borderColor: 'brand.500', bg: 'bg.surface' }}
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
              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                variant="outline"
                size="sm"
                onClick={() => carregarCids(buscaInput, paginaAtual)}
                rounded="xl"
                borderColor="border.subtle"
                bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
                color="fg.muted"
                _hover={{
                  color: { base: 'brand.600', _dark: 'brand.400' },
                  borderColor: { base: 'brand.200', _dark: 'brand.800' },
                }}
              >
                <Box
                  display="inline-flex"
                  color={loading ? 'brand.600' : undefined}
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
              <TableSkeleton rows={8} cols={3} />
            ) : cids.length === 0 ? (
              <EmptyState
                title="Nenhum CID encontrado"
                description={
                  buscaInput
                    ? `Não encontramos resultados para "${buscaInput}". Tente outro código ou descrição.`
                    : 'Ainda não há códigos CID cadastrados no sistema.'
                }
                icon="material-symbols:view-list-sharp"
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
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={40}>
                      Código
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição da Patologia
                    </Table.ColumnHeader>
                    <Can permissions={["cid:atualizar", "cid:excluir"]} matchAll={false}>
                      <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={32}>
                        Ações
                      </Table.ColumnHeader>
                    </Can>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {cids.map((cid) => (
                    <Table.Row
                      key={cid.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{
                        bg: { base: 'rgba(239, 246, 255, 0.45)', _dark: 'rgba(30, 41, 59, 0.5)' },
                      }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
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
                          bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
                          color={{ base: 'brand.600', _dark: 'brand.400' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800/50' }}
                          textTransform="uppercase"
                        >
                          <Box opacity={0.7} display="inline-flex">
                            <Icon icon="lucide:hash" width={14} height={14} />
                          </Box>
                          {cid.codigo}
                        </Badge>
                      </Table.Cell>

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
                            <Icon icon="lucide:file-text" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" color="fg.primary">
                            {cid.descricao}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Can permissions={["cid:atualizar", "cid:excluir"]} matchAll={false}>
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
                            <Can permission="cid:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar CID"
                                title="Editar CID"
                                variant="ghost"
                                size="xs"
                                onClick={() => {
                                  setCidEditando(cid);
                                  setIsModalOpen(true);
                                }}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'brand.600', _dark: 'brand.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission="cid:excluir">
                              <IconButton
                                type="button"
                                aria-label="Excluir CID"
                                title="Excluir CID"
                                variant="ghost"
                                size="xs"
                                onClick={() => setCidParaExcluir(cid)}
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

          {!loading && !erro && cids.length > 0 && (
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

        {/* Modais */}
        <CidFormModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setCidEditando(null);
          }}
          cidParaEditar={cidEditando}
          onSuccess={() => carregarCids(buscaInput, paginaAtual)}
        />

        <ConfirmDeleteModal
          isOpen={!!cidParaExcluir}
          title="Excluir CID?"
          itemName={cidParaExcluir ? `${cidParaExcluir.codigo} - ${cidParaExcluir.descricao}` : ''}
          isLoading={isExcluindo}
          onClose={() => setCidParaExcluir(null)}
          onConfirm={confirmarExclusao}
        />
      </Flex>
    </ProtectedRoute>
  );
}
