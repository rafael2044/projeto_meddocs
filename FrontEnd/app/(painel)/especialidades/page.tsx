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
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { EspecialidadeCadastroFormModal } from '@/components/especialidade/EspecialidadeCadastroFormModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useEspecialidades } from './useEspecialidades';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function EspecialidadesPage() {
  const {
    especialidades,
    loading,
    erro,
    especialidadeParaExcluir,
    setEspecialidadeParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    especialidadeEditando,
    setEspecialidadeEditando,
    especialidadeParaAlternarStatus,
    setEspecialidadeParaAlternarStatus,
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
    alternarStatus,
    carregarEspecialidades,
  } = useEspecialidades();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarEspecialidades('', 1, filtroAtivo);
  };

  return (
    <ProtectedRoute permission="especialidade:pagina">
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
                <Icon
                  icon="material-symbols:medical-information-outline-rounded"
                  width={28}
                  height={28}
                />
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
                    Especialidades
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
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerencie o catálogo de especialidades médicas e áreas de atuação clínica
                </Text>
              </Box>
            </Flex>

            {/* BOTÃO DE AÇÃO */}
            <HStack gap={2.5}>
              <Can permission="especialidade:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setEspecialidadeEditando(null);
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
                  Nova Especialidade
                </Button>
              </Can>
            </HStack>
          </Flex>

          {/* BARRA DE BUSCA E FILTRO DE STATUS */}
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
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              align={{ base: 'stretch', sm: 'center' }}
              gap={2.5}
              flex={1}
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
                        placeholder="Buscar especialidade por nome..."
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

              {(() => {
                const _col1 = createListCollection({ items: [{ value: "true", label: "Apenas Ativos" }, { value: "false", label: "Apenas Inativos" }, { value: "all", label: "Todos os Status" }] });
                return (
                  <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                    setFiltroAtivo((details.value[0] ?? ''));
                    setPaginaAtual(1);
                  }} w={{ base: 'full', sm: 40 }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger px={3.5} py={2} h="auto" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }} fontSize="xs" fontWeight="medium" color="fg.primary" cursor="pointer">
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
            </Flex>

            <Flex align="center" justify="flex-end" gap={2}>
              <Button
                type="button"
                onClick={() => carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo)}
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
                <TableSkeleton rows={8} cols={4} />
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
                  Erro ao carregar especialidades
                </Text>
                <Text fontSize="xs" color={{ base: 'red.600', _dark: 'red.400' }} mt={1} maxW="md">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo)}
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
            ) : especialidades.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhuma especialidade encontrada"
                  description="Não há especialidades cadastradas para o termo de busca ou filtro solicitado."
                  icon={
                    <Icon
                      icon="material-symbols:medical-information-outline-rounded"
                      width={28}
                      height={28}
                    />
                  }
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
                      w="33.333%"
                      textTransform="none"
                    >
                      Especialidade
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textTransform="none"
                    >
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      w={32}
                      textTransform="none"
                    >
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      w={32}
                      textAlign="right"
                      textTransform="none"
                    >
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body fontSize="sm">
                  {especialidades.map((especialidade) => (
                    <Table.Row
                      key={especialidade.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      opacity={!especialidade.ativo ? 0.65 : 1}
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
                            <Icon icon="lucide:stethoscope" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" color="fg.primary">
                            {especialidade.nome}
                          </Text>
                        </Flex>
                      </Table.Cell>

                      <Table.Cell
                        px={5}
                        py={3.5}
                        color="fg.secondary"
                        fontSize="xs"
                        whiteSpace="normal"
                        maxW="xl"
                      >
                        {especialidade.descricao ? (
                          <Text lineClamp={2} lineHeight="relaxed">
                            {especialidade.descricao}
                          </Text>
                        ) : (
                          <Text color="fg.muted" fontStyle="italic">
                            Sem descrição informada
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5}>
                        {especialidade.ativo ? (
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                            px={2.5}
                            py={0.5}
                            rounded="full"
                            fontSize="xs"
                            fontWeight="semibold"
                            bg={{ base: 'green.50', _dark: 'rgba(6, 78, 59, 0.4)' }}
                            color={{ base: 'green.700', _dark: 'green.300' }}
                            borderWidth="1px"
                            borderColor={{ base: 'green.200', _dark: 'rgba(6, 95, 70, 0.5)' }}
                            textTransform="none"
                          >
                            <Box as="span" w={1.5} h={1.5} rounded="full" bg="green.500" />
                            Ativo
                          </Badge>
                        ) : (
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                            px={2.5}
                            py={0.5}
                            rounded="full"
                            fontSize="xs"
                            fontWeight="semibold"
                            bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
                            color={{ base: 'red.700', _dark: 'red.300' }}
                            borderWidth="1px"
                            borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                            textTransform="none"
                          >
                            <Box as="span" w={1.5} h={1.5} rounded="full" bg="red.500" />
                            Inativo
                          </Badge>
                        )}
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
                          <Can permission="especialidade:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => {
                                setEspecialidadeEditando(especialidade);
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
                              title="Editar Especialidade"
                              aria-label="Editar Especialidade"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              onClick={() => setEspecialidadeParaAlternarStatus(especialidade)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              minW="auto"
                              h="auto"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: especialidade.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'green.600', _dark: 'green.400' },
                                bg: 'bg.surface',
                                shadow: 'xs',
                              }}
                              title={especialidade.ativo ? 'Desativar' : 'Ativar'}
                              aria-label={especialidade.ativo ? 'Desativar' : 'Ativar'}
                            >
                              <Icon
                                icon={
                                  especialidade.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'
                                }
                                width={16}
                                height={16}
                              />
                            </IconButton>
                          </Can>
                          <Can permission="especialidade:excluir">
                            <IconButton
                              type="button"
                              onClick={() => setEspecialidadeParaExcluir(especialidade)}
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
                              title="Excluir Especialidade"
                              aria-label="Excluir Especialidade"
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

          {!loading && !erro && especialidades.length > 0 && (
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

      <EspecialidadeCadastroFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        paraEditar={especialidadeEditando}
        onSuccess={() => carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo)}
      />

      <ConfirmDeleteModal
        isOpen={!!especialidadeParaExcluir}
        onClose={() => setEspecialidadeParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Especialidade"
        itemName={especialidadeParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />

      <InfoModal
        isOpen={!!especialidadeParaAlternarStatus}
        onClose={() => setEspecialidadeParaAlternarStatus(null)}
        onConfirm={alternarStatus}
        title={
          especialidadeParaAlternarStatus?.ativo
            ? 'Desativar Especialidade'
            : 'Ativar Especialidade'
        }
        confirmText={especialidadeParaAlternarStatus?.ativo ? 'Desativar' : 'Ativar'}
        confirmButtonColor={especialidadeParaAlternarStatus?.ativo ? 'red' : 'blue'}
        cancelText="Cancelar"
        isLoading={isAlterandoStatus}
      >
        <Text>
          Tem certeza que deseja{' '}
          {especialidadeParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a especialidade &quot;
          {especialidadeParaAlternarStatus?.nome}&quot;?
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {especialidadeParaAlternarStatus?.ativo
            ? 'Ela não aparecerá em novos cadastros.'
            : 'Ela voltará a aparecer nos cadastros.'}
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
