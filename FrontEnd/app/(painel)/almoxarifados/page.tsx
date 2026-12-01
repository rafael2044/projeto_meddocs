'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Pagination } from '@/components/Pagination';
import { InfoModal } from '@/components/InfoModal';
import { AlmoxarifadoFormModal } from '@/components/almoxarifado/AlmoxarifadoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { estoqueService } from '@/services/estoqueService';
import type { Estoque } from '@/types/estoque/estoque';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

export default function AlmoxarifadosPage() {
  const [almoxarifados, setAlmoxarifados] = useState<Estoque[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('true');
  const [statusAplicado, setStatusAplicado] = useState('true');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [estoqueEditando, setEstoqueEditando] = useState<Estoque | null>(null);
  const [estoqueParaAlternar, setEstoqueParaAlternar] = useState<Estoque | null>(null);
  const [isAlternandoStatus, setIsAlternandoStatus] = useState(false);

  const temFiltrosAtivos = Boolean(filtroNome || filtroStatus !== 'true' || buscaAplicada || statusAplicado !== 'true');

  const carregarAlmoxarifados = useCallback(
    async (pagina: number, busca = buscaAplicada, status = statusAplicado) => {
      try {
        setLoading(true);
        setErro('');
        const skip = (pagina - 1) * LIMITE;
        const ativo = status === 'todos' ? undefined : status === 'true';
        const resposta = await estoqueService.lists(skip, LIMITE, busca || undefined, ativo);
        if (pagina > Math.max(1, resposta.total_paginas)) {
          setPaginaAtual(Math.max(1, resposta.total_paginas));
          return;
        }
        setAlmoxarifados(resposta.dados);
        setTotalPaginas(resposta.total_paginas);
        setTotalRegistros(resposta.total);
      } catch (error) {
        setErro(getApiErrorMessage(error, 'Não foi possível carregar os almoxarifados.'));
      } finally {
        setLoading(false);
      }
    },
    [buscaAplicada, statusAplicado],
  );

  useEffect(() => {
    carregarAlmoxarifados(paginaAtual);
  }, [paginaAtual, carregarAlmoxarifados]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    const termo = filtroNome.trim();
    setBuscaAplicada(termo);
    setStatusAplicado(filtroStatus);
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarAlmoxarifados(1, termo, filtroStatus);
    }
  };

  const limparFiltros = () => {
    setFiltroNome('');
    setBuscaAplicada('');
    setFiltroStatus('true');
    setStatusAplicado('true');
    if (paginaAtual !== 1) {
      setPaginaAtual(1);
    } else {
      carregarAlmoxarifados(1, '', 'true');
    }
  };

  const confirmarAlternarStatus = async () => {
    if (!estoqueParaAlternar || isAlternandoStatus) return;
    setIsAlternandoStatus(true);
    try {
      const novoStatus = !estoqueParaAlternar.ativo;
      await estoqueService.update(estoqueParaAlternar.id, { ativo: novoStatus });
      toast.success(novoStatus ? 'Registro ativado.' : 'Registro desativado.');
      setEstoqueParaAlternar(null);
      await carregarAlmoxarifados(paginaAtual);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar o status do almoxarifado.'));
    } finally {
      setIsAlternandoStatus(false);
    }
  };

  return (
    <ProtectedRoute permissions={['estoque:pagina', 'estoque:ler']} matchAll>
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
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
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            {/* Título & Contador */}
            <HStack gap={3.5} align="center">
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:warehouse" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Almoxarifados
                  </Heading>
                  {!loading && (
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg="blue.500" />
                      {totalRegistros} {totalRegistros === 1 ? 'almoxarifado' : 'almoxarifados'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Gerencie os almoxarifados da unidade
                </Text>
              </Box>
            </HStack>

            {/* Botões de Ação */}
            <Flex
              direction={{ base: 'column', sm: 'row' }}
              wrap="wrap"
              align={{ base: 'stretch', sm: 'center' }}
              gap={2.5}
              w={{ base: 'full', lg: 'auto' }}
            >
              <Button
                type="button"
                onClick={() => carregarAlmoxarifados(paginaAtual)}
                disabled={loading}
                title="Atualizar lista"
                variant="outline"
                rounded="xl"
                px={3.5}
                h={10}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                bg="bg.subtle"
                borderColor="border.subtle"
                _hover={{ bg: 'bg.muted' }}
              >
                {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={14} height={14} />}
                <Text as="span" display={{ base: 'inline', sm: 'none', lg: 'inline' }}>
                  Atualizar
                </Text>
              </Button>

              <Can permission="estoque:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setEstoqueEditando(null);
                    setIsModalOpen(true);
                  }}
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  px={4}
                  h={10}
                  fontWeight="semibold"
                  fontSize="sm"
                  w={{ base: 'full', sm: 'auto' }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Novo Almoxarifado
                </Button>
              </Can>
            </Flex>
          </Flex>

          {/* Toggle de Filtros Mobile */}
          <Box display={{ base: 'block', lg: 'none' }} mt={4} pt={3} borderTopWidth="1px" borderColor="border.subtle">
            <Button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              justifyContent="space-between"
              px={3.5}
              h={9}
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.primary"
              variant="outline"
            >
              <HStack gap={2} color={{ base: 'blue.600', _dark: 'blue.400' }}>
                <Icon icon="lucide:filter" width={16} height={16} />
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
              </HStack>
              <Box
                display="inline-flex"
                transition="transform 0.2s"
                transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
              >
                <Icon icon="lucide:chevron-down" width={16} height={16} />
              </Box>
            </Button>
          </Box>

          {/* Barra de Filtros */}
          <chakra.form
            onSubmit={(e) => {
              handleBusca(e);
              setShowMobileFilters(false);
            }}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            mt={{ base: 3, lg: 4 }}
            pt={{ lg: 4 }}
            borderTopWidth={{ lg: '1px' }}
            borderColor="border.subtle"
            gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
            gap={3}
            alignItems="end"
          >
            {/* Nome */}
            <GridItem colSpan={{ lg: 7 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Nome
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  pointerEvents="none"
                  zIndex={1}
                  display="flex"
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por nome..."
                  value={filtroNome}
                  onChange={(e) => setFiltroNome(e.target.value)}
                  pl={10}
                  pr={3.5}
                  h={9}
                  fontSize="xs"
                  fontWeight="medium"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  _focus={{ bg: 'bg.surface', borderColor: 'blue.500' }}
                />
              </Box>
            </GridItem>

            {/* Status */}
            <GridItem colSpan={{ lg: 3 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Status
              </chakra.label>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "todos", label: "Todos" }] });
                return (
                  <Select.Root collection={_col1} value={String((filtroStatus) ?? '') !== '' ? [String(filtroStatus)] : []} onValueChange={(details) => {
                    const novoStatus = (details.value[0] ?? '');
                    setFiltroStatus(novoStatus);
                    setStatusAplicado(novoStatus);
                    if (paginaAtual !== 1) {
                      setPaginaAtual(1);
                    } else {
                      carregarAlmoxarifados(1, buscaAplicada, novoStatus);
                    }
                  }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger aria-label="Filtrar por status" h={9} fontSize="xs" fontWeight="medium" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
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
            </GridItem>

            {/* Botões Filtrar / Limpar */}
            <GridItem colSpan={{ sm: 2, lg: 2 }}>
              <HStack gap={2}>
                <Button
                  type="submit"
                  flex="1"
                  px={4}
                  h={9}
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
                  Filtrar
                </Button>
                {temFiltrosAtivos && (
                  <IconButton
                    type="button"
                    aria-label="Limpar Filtros"
                    title="Limpar Filtros"
                    onClick={() => {
                      limparFiltros();
                      setShowMobileFilters(false);
                    }}
                    variant="subtle"
                    h={9}
                    px={3}
                    rounded="xl"
                    color="fg.secondary"
                    bg="bg.subtle"
                    _hover={{ bg: 'bg.muted' }}
                  >
                    <Icon icon="lucide:filter-x" width={16} height={16} />
                  </IconButton>
                )}
              </HStack>
            </GridItem>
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
              <TableSkeleton rows={8} cols={4} />
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'red.50', _dark: 'red.950' }}
                  color="red.500"
                  align="center"
                  justify="center"
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => carregarAlmoxarifados(paginaAtual)}
                  mt={3}
                  size="sm"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : almoxarifados.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum almoxarifado encontrado"
                  description="Não foram encontrados almoxarifados com os critérios selecionados."
                  icon={<Icon icon="lucide:warehouse" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Status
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
                  {almoxarifados.map((estoque) => (
                    <Table.Row key={estoque.id} _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}>
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={3}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'blue.950' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:warehouse" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {estoque.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" maxW="md" truncate>
                        {estoque.descricao || (
                          <Text as="span" fontSize="xs" fontStyle="italic" color="fg.muted">
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette={estoque.ativo ? 'emerald' : 'gray'}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          display="inline-flex"
                          alignItems="center"
                          gap={1.5}
                        >
                          <Box w={1.5} h={1.5} rounded="full" bg={estoque.ativo ? 'emerald.500' : 'fg.muted'} />
                          {estoque.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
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
                          <Can permission="estoque:atualizar">
                            <IconButton
                              type="button"
                              aria-label={`Editar ${estoque.nome}`}
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              onClick={() => {
                                setEstoqueEditando(estoque);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={estoque.ativo ? `Desativar ${estoque.nome}` : `Ativar ${estoque.nome}`}
                              title={estoque.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: estoque.ativo
                                  ? { base: 'red.600', _dark: 'red.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: 'bg.surface',
                              }}
                              onClick={() => setEstoqueParaAlternar(estoque)}
                            >
                              <Icon icon={estoque.ativo ? 'lucide:ban' : 'lucide:refresh-cw'} width={16} height={16} />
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
                onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      {/* MODAIS */}
      <AlmoxarifadoFormModal
        simpleMode={true}
        estoqueParaEditar={estoqueEditando}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEstoqueEditando(null);
        }}
        onSuccess={() => carregarAlmoxarifados(paginaAtual)}
      />

      <InfoModal
        isOpen={!!estoqueParaAlternar}
        onClose={() => setEstoqueParaAlternar(null)}
        onConfirm={confirmarAlternarStatus}
        title={estoqueParaAlternar?.ativo ? 'Desativar cadastro?' : 'Ativar cadastro?'}
        isLoading={isAlternandoStatus}
        confirmText={estoqueParaAlternar?.ativo ? 'Desativar' : 'Ativar'}
        cancelText="Voltar"
      >
        <Text>
          Confirme a alteração de status de <strong>{estoqueParaAlternar?.nome}</strong>.
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
