'use client';

import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { InfoModal } from '@/components/InfoModal';
import { FornecedorFormModal } from '@/components/fornecedor/FornecedorFormModal';
import { FornecedorViewModal } from '@/components/fornecedor/FornecedorViewModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { maskCNPJ, maskTelefone } from '@/utils/masks';
import { useFornecedores } from './useFornecedores';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function FornecedoresPage() {
  const {
    fornecedores,
    loading,
    erro,
    buscaInput,
    setBuscaInput,
    buscaCNPJ,
    setBuscaCNPJ,
    filtroAtivo,
    setFiltroAtivo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    fornecedorEditando,
    setFornecedorEditando,
    isFormModalOpen,
    setIsFormModalOpen,
    fornecedorParaAlternarStatus,
    setFornecedorParaAlternarStatus,
    fornecedorParaExcluir,
    setFornecedorParaExcluir,
    isAlterandoStatus,
    isExcluindo,
    fornecedorVisualizando,
    isViewModalOpen,
    setIsViewModalOpen,
    handleBusca,
    confirmarAlteracaoStatus,
    confirmarExclusao,
    handleVisualizarFornecedor,
    carregarFornecedores,
  } = useFornecedores();

  const temFiltros = Boolean(buscaInput || buscaCNPJ || filtroAtivo !== 'true');

  return (
    <ProtectedRoute permission="fornecedor:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* --- CARD DE CABEÇALHO E FILTROS --- */}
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
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* Título & Contador */}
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
                <Icon icon="lucide:truck" width={24} height={24} />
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
                    Fornecedores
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
                      borderWidth="1px"
                      borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                      textTransform="none"
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg="blue.500" />
                      {totalRegistros} {totalRegistros === 1 ? 'fornecedor' : 'fornecedores'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerenciamento de empresas parceiras, fabricantes e prestadores
                </Text>
              </Box>
            </Flex>

            {/* Botões Principais */}
            <HStack gap={2.5} w={{ base: 'full', sm: 'auto' }}>
              <Button
                type="button"
                variant="outline"
                onClick={() => carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo)}
                disabled={loading}
                title="Atualizar lista"
                px={3}
                py={2.5}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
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
                  <Text display={{ base: 'none', md: 'inline' }}>Atualizar</Text>
                </HStack>
              </Button>

              <Can permission="fornecedor:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setFornecedorEditando(null);
                    setIsFormModalOpen(true);
                  }}
                  flex={{ base: '1', sm: 'none' }}
                  px={4}
                  py={2.5}
                  h="auto"
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  fontWeight="semibold"
                  fontSize="sm"
                  shadow="md"
                  flexShrink={0}
                >
                  <HStack gap={2}>
                    <Icon icon="lucide:plus" width={16} height={16} />
                    <Text>Novo Fornecedor</Text>
                  </HStack>
                </Button>
              </Can>
            </HStack>
          </Flex>

          {/* Barra de Filtros */}
          <chakra.form
            onSubmit={handleBusca}
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
          >
            <Grid
              templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
              gap={3}
              alignItems="end"
            >
              {/* Razão Social / Fantasia */}
              <GridItem colSpan={{ base: 1, lg: 4 }}>
                <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  Razão Social ou Nome Fantasia
                </Text>
                <Box position="relative">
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
                    placeholder="Buscar por nome..."
                    value={buscaInput}
                    onChange={(e) => setBuscaInput(e.target.value)}
                    pl={10}
                    pr={3.5}
                    py={2}
                    h="auto"
                    fontSize="xs"
                    fontWeight="medium"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{
                      bg: 'bg.surface',
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}
                  />
                </Box>
              </GridItem>

              {/* CNPJ */}
              <GridItem colSpan={{ base: 1, lg: 3 }}>
                <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  CNPJ
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                  >
                    <Icon icon="lucide:building-2" width={16} height={16} />
                  </Box>
                  <Input
                    type="text"
                    placeholder="Filtrar por CNPJ..."
                    value={buscaCNPJ}
                    onChange={(e) => setBuscaCNPJ(e.target.value)}
                    pl={10}
                    pr={3.5}
                    py={2}
                    h="auto"
                    fontSize="xs"
                    fontFamily="mono"
                    fontWeight="medium"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{
                      bg: 'bg.surface',
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                    }}
                  />
                </Box>
              </GridItem>

              {/* Status */}
              <GridItem colSpan={{ base: 1, lg: 3 }}>
                <Text as="label" display="block" fontSize="2xs" fontWeight="semibold" color="fg.muted" mb={1}>
                  Status
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todos os Status" }, { value: "true", label: "Apenas Ativos" }, { value: "false", label: "Apenas Inativos" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((filtroAtivo) ?? '')]} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger fontSize="xs" fontWeight="medium" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                          <Select.ValueText placeholder="Todos os Status" truncate />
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
              </GridItem>

              {/* Botões Filtrar / Limpar */}
              <GridItem colSpan={{ base: 1, sm: 2, lg: 2 }}>
                <HStack gap={2}>
                  <Button
                    type="submit"
                    flex="1"
                    bg="blue.600"
                    _hover={{ bg: 'blue.700' }}
                    color="white"
                    px={4}
                    py={2}
                    h="auto"
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    shadow="md"
                  >
                    <HStack gap={1.5}>
                      <Icon icon="lucide:filter" width={14} height={14} />
                      <Text>Filtrar</Text>
                    </HStack>
                  </Button>
                  {temFiltros && (
                    <IconButton
                      type="button"
                      aria-label="Limpar Filtros"
                      title="Limpar Filtros"
                      size="sm"
                      onClick={async () => {
                        setBuscaInput('');
                        setBuscaCNPJ('');
                        setFiltroAtivo('');
                        setPaginaAtual(1);
                        await carregarFornecedores(1, '', '', '');
                      }}
                      bg="bg.subtle"
                      _hover={{ bg: 'bg.muted' }}
                      color="fg.secondary"
                      rounded="xl"
                    >
                      <Icon icon="lucide:filter-x" width={16} height={16} />
                    </IconButton>
                  )}
                </HStack>
              </GridItem>
            </Grid>
          </chakra.form>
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
                  onClick={() => carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo)}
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
            ) : fornecedores.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum fornecedor encontrado"
                  description="Tente ajustar seus filtros ou termos de busca."
                  icon={<Icon icon="lucide:truck" width={24} height={24} />}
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
                      Razão Social / Fantasia
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      CNPJ
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Contato Comercial
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w="28">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="36">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {fornecedores.map((fornecedor) => (
                    <Table.Row
                      key={fornecedor.id}
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                      transition="background-color 0.15s"
                      opacity={!fornecedor.ativo ? 0.65 : 1}
                    >
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={3}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            fontWeight="bold"
                            fontSize="xs"
                            textTransform="uppercase"
                            flexShrink={0}
                          >
                            {fornecedor.razao_social?.slice(0, 2) || 'FN'}
                          </Flex>
                          <Box>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {fornecedor.razao_social}
                            </Text>
                            {fornecedor.nome_fantasia && (
                              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                                {fornecedor.nome_fantasia}
                              </Text>
                            )}
                          </Box>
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
                          bg="bg.subtle"
                          color="fg.secondary"
                          textTransform="none"
                        >
                          {maskCNPJ(fornecedor.cnpj)}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Stack gap={0.5}>
                          <HStack gap={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                            <Box color="fg.muted" flexShrink={0}>
                              <Icon icon="lucide:phone" width={14} height={14} />
                            </Box>
                            <Text>{maskTelefone(fornecedor.telefone || '') || 'Não informado'}</Text>
                          </HStack>
                          <HStack gap={1.5} fontSize="xs" color="fg.muted" textTransform="lowercase">
                            <Box color="fg.muted" flexShrink={0}>
                              <Icon icon="lucide:mail" width={14} height={14} />
                            </Box>
                            <Text>{fornecedor.email || 'Sem e-mail'}</Text>
                          </HStack>
                        </Stack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {fornecedor.ativo ? (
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
                            Ativo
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
                            Inativo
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
                          <IconButton
                            type="button"
                            aria-label="Ver Cadastro"
                            title="Ver Cadastro"
                            variant="ghost"
                            size="xs"
                            onClick={() => handleVisualizarFornecedor(fornecedor.id)}
                            color="fg.muted"
                            _hover={{
                              color: { base: 'blue.600', _dark: 'blue.400' },
                              bg: 'bg.surface',
                            }}
                            rounded="lg"
                          >
                            <Icon icon="lucide:eye" width={16} height={16} />
                          </IconButton>
                          <Can permission="fornecedor:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              onClick={() => {
                                setFornecedorEditando(fornecedor);
                                setIsFormModalOpen(true);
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
                              aria-label={fornecedor.ativo ? 'Desativar' : 'Ativar'}
                              title={fornecedor.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              onClick={() => setFornecedorParaAlternarStatus(fornecedor)}
                              color="fg.muted"
                              _hover={{
                                color: fornecedor.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'green.600', _dark: 'green.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon
                                icon={fornecedor.ativo ? 'lucide:lock' : 'lucide:lock-open'}
                                width={16}
                                height={16}
                              />
                            </IconButton>
                          </Can>
                          <Can permission="fornecedor:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              onClick={() => setFornecedorParaExcluir(fornecedor)}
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

          {/* PAGINAÇÃO */}
          {!loading && !erro && (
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
                onPageChange={setPaginaAtual}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      {/* MODAIS */}
      <FornecedorFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setFornecedorEditando(null);
        }}
        onSuccess={() => carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo)}
        fornecedorParaEditar={fornecedorEditando}
      />

      <FornecedorViewModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        fornecedor={fornecedorVisualizando}
      />

      <InfoModal
        isOpen={!!fornecedorParaAlternarStatus}
        onClose={() => setFornecedorParaAlternarStatus(null)}
        title={fornecedorParaAlternarStatus?.ativo ? 'Desativar Fornecedor?' : 'Reativar Fornecedor?'}
        icon={
          fornecedorParaAlternarStatus?.ativo ? (
            <Box color="red.500">
              <Icon icon="lucide:alert-circle" width={48} height={48} />
            </Box>
          ) : (
            <Box color="green.500">
              <Icon icon="lucide:refresh-cw" width={48} height={48} />
            </Box>
          )
        }
        confirmText={fornecedorParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
        cancelText="Cancelar"
        confirmButtonColor={fornecedorParaAlternarStatus?.ativo ? 'red' : 'emerald'}
        onConfirm={confirmarAlteracaoStatus}
        isLoading={isAlterandoStatus}
      >
        <Text color="fg.secondary">
          Tem certeza que deseja {fornecedorParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o cadastro de{' '}
          <Text as="strong" color="fg.primary" textTransform="uppercase">
            {fornecedorParaAlternarStatus?.razao_social}
          </Text>
          ?
        </Text>
      </InfoModal>

      <ConfirmDeleteModal
        isOpen={!!fornecedorParaExcluir}
        title="Excluir Fornecedor?"
        itemName={fornecedorParaExcluir?.razao_social || ''}
        isLoading={isExcluindo}
        onClose={() => setFornecedorParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
    </ProtectedRoute>
  );
}
