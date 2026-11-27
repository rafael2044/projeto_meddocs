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
import { ConselhoCadastroFormModal } from '@/components/conselho/ConselhoCadastroFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useConselhos } from './useConselhos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function ConselhosPage() {
  const {
    conselhos,
    loading,
    erro,
    conselhoParaExcluir,
    setConselhoParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    conselhoEditando,
    setConselhoEditando,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    handleBusca,
    confirmarExclusao,
    carregarConselhos,
  } = useConselhos();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarConselhos('', 1);
  };

  return (
    <ProtectedRoute permission="conselho:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* TOP HEADER & ACTION BAR CARD */}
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
            {/* TÍTULO E INDICADOR */}
            <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5}>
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
                <Icon icon="clarity:employee-group-line" width={28} height={28} />
              </Flex>
              <Box>
                <Flex wrap="wrap" align="center" gap={2.5}>
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Conselhos Profissionais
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
                      <Box
                        as="span"
                        w={1.5}
                        h={1.5}
                        rounded="full"
                        bg={{ base: 'blue.600', _dark: 'blue.400' }}
                      />
                      {totalRegistros} {totalRegistros === 1 ? 'conselho' : 'conselhos'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerencie os órgãos e conselhos de classe vinculados aos profissionais de saúde
                </Text>
              </Box>
            </Flex>

            {/* BOTÃO DE AÇÃO */}
            <HStack gap={2.5}>
              <Can permission="conselho:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setConselhoEditando(null);
                    setIsModalOpen(true);
                  }}
                  colorPalette="blue"
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  px={4}
                  py={2.5}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  shadow="lg"
                  gap={2}
                  w={{ base: 'full', sm: 'auto' }}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Novo Conselho
                </Button>
              </Can>
            </HStack>
          </Flex>

          {/* BARRA DE BUSCA E ATUALIZAÇÃO */}
          <Flex
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap={3}
          >
            <Box flex={1} maxW="md">
              <form onSubmit={handleBusca}>
                <Flex align="center" gap={2}>
                  <Box position="relative" flex={1}>
                    <Flex
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
                    </Flex>
                    <Input
                      type="text"
                      placeholder="Buscar conselho por nome ou sigla..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      w="full"
                      pl={10}
                      pr={9}
                      py={2}
                      h="auto"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
                      fontSize="sm"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        bg: 'bg.surface',
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                      }}
                      outline="none"
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        onClick={limparBusca}
                        aria-label="Limpar busca"
                        title="Limpar busca"
                        variant="ghost"
                        size="xs"
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        _hover={{ color: 'fg.primary' }}
                        rounded="md"
                        minW="auto"
                        h="auto"
                        p={1}
                      >
                        <Icon icon="lucide:x" width={14} height={14} />
                      </IconButton>
                    )}
                  </Box>
                  <Button
                    type="submit"
                    px={4}
                    py={2}
                    h="auto"
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: '#0f172a', _dark: '#1e293b' }}
                    _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
                    color="white"
                    flexShrink={0}
                  >
                    Buscar
                  </Button>
                </Flex>
              </form>
            </Box>

            <Flex align="center" justify="flex-end" gap={2}>
              <Button
                type="button"
                onClick={() => carregarConselhos(buscaInput, paginaAtual)}
                disabled={loading}
                title="Atualizar lista"
                variant="outline"
                px={3}
                py={1.5}
                h="auto"
                rounded="xl"
                borderColor="border.subtle"
                fontSize="xs"
                color="fg.secondary"
                fontWeight="medium"
                gap={1.5}
                _hover={{ bg: 'bg.subtle' }}
              >
                <Box
                  as="span"
                  display="inline-flex"
                  color={loading ? 'blue.600' : undefined}
                  style={loading ? { animation: 'spin 1s linear infinite' } : undefined}
                >
                  <Icon icon="lucide:refresh-cw" width={14} height={14} />
                </Box>
                <Text as="span">Atualizar</Text>
              </Button>
            </Flex>
          </Flex>
        </Box>

        {/* CARD PRINCIPAL DA TABELA */}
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
          <Box flex={1} overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={3} />
              </Box>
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
                  bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                  align="center"
                  justify="center"
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Erro ao carregar conselhos
                </Text>
                <Text fontSize="xs" color={{ base: 'red.600', _dark: 'red.400' }} mt={1} maxW="md">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarConselhos(buscaInput, paginaAtual)}
                  mt={4}
                  px={4}
                  py={2}
                  h="auto"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={{ base: '#0f172a', _dark: '#1e293b' }}
                  color="white"
                  _hover={{ opacity: 0.9 }}
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : conselhos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum conselho encontrado"
                  description="Não há conselhos cadastrados para o termo de busca solicitado."
                  icon={<Icon icon="clarity:employee-group-line" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" w="full" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                  backdropFilter="blur(12px)"
                  zIndex={10}
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="none"
                    >
                      Nome do Conselho
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      w={48}
                      textTransform="none"
                    >
                      Sigla Oficial
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      w={28}
                      textAlign="right"
                      textTransform="none"
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {conselhos.map((conselho) => (
                    <Table.Row
                      key={conselho.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      transition="background-color 0.15s"
                      _hover={{
                        bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' },
                      }}
                    >
                      <Table.Cell px={5} py={3.5}>
                        <Flex align="center" gap={3}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            align="center"
                            justify="center"
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            flexShrink={0}
                          >
                            <Icon icon="lucide:building-2" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" color="fg.primary">
                            {conselho.nome}
                          </Text>
                        </Flex>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        <Badge
                          px={2.5}
                          py={1}
                          rounded="lg"
                          fontSize="xs"
                          fontWeight="bold"
                          textTransform="uppercase"
                          letterSpacing="wider"
                          bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                        >
                          {conselho.sigla}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right">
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
                          <Can permission="conselho:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => {
                                setConselhoEditando(conselho);
                                setIsModalOpen(true);
                              }}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              minW="auto"
                              h="auto"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                                shadow: 'xs',
                              }}
                              title="Editar Conselho"
                              aria-label="Editar Conselho"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="conselho:excluir">
                            <IconButton
                              type="button"
                              onClick={() => setConselhoParaExcluir(conselho)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              minW="auto"
                              h="auto"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'red.600', _dark: 'red.400' },
                                bg: 'bg.surface',
                                shadow: 'xs',
                              }}
                              title="Excluir Conselho"
                              aria-label="Excluir Conselho"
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

          {!loading && !erro && conselhos.length > 0 && (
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
      </Flex>

      <ConselhoCadastroFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paraEditar={conselhoEditando}
        onSuccess={() => carregarConselhos(buscaInput, paginaAtual)}
      />

      <ConfirmDeleteModal
        isOpen={!!conselhoParaExcluir}
        onClose={() => setConselhoParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Conselho"
        itemName={conselhoParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />
    </ProtectedRoute>
  );
}
