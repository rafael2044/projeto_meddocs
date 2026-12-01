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
import { Can } from '@/components/Can';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { StatusLeitoFormModal } from '@/components/leito/StatusLeitoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { catalogoLeitoService } from '@/services/catalogoLeitoService';
import type { StatusLeitoCadastro } from '@/types/internacao/leito';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;
const isStatusOperacional = (item: StatusLeitoCadastro) => item.id === 1 || item.id === 2;

export default function StatusLeitoPage() {
  const [statusList, setStatusList] = useState<StatusLeitoCadastro[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroDescricao, setFiltroDescricao] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState('true');
  const [aplicados, setAplicados] = useState({ descricao: '', ativo: 'true' });
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusEditando, setStatusEditando] = useState<StatusLeitoCadastro | null>(null);
  const [statusParaExcluir, setStatusParaExcluir] = useState<StatusLeitoCadastro | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const temFiltrosAtivos = Boolean(
    filtroDescricao || filtroAtivo !== 'true' || aplicados.descricao || aplicados.ativo !== 'true'
  );

  const carregarStatus = useCallback(async (pagina: number, filtros: { descricao: string; ativo: string }) => {
    setLoading(true);
    setErro('');
    try {
      const ativoParam = filtros.ativo === '' ? undefined : filtros.ativo === 'true';
      const resposta = await catalogoLeitoService.status.listar(
        (pagina - 1) * LIMITE,
        LIMITE,
        filtros.descricao.trim() || undefined,
        ativoParam
      );
      setStatusList(resposta.dados);
      const ultimaPagina = Math.max(1, resposta.total_paginas);
      setTotalPaginas(ultimaPagina);
      setTotalRegistros(resposta.total);
      if (pagina > ultimaPagina) {
        setPaginaAtual(ultimaPagina);
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os registros.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregarStatus(paginaAtual, aplicados);
  }, [paginaAtual, aplicados, carregarStatus]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setAplicados({ descricao: filtroDescricao, ativo: filtroAtivo });
    setShowMobileFilters(false);
  };

  const limparFiltros = () => {
    setFiltroDescricao('');
    setFiltroAtivo('true');
    setAplicados({ descricao: '', ativo: 'true' });
    setPaginaAtual(1);
    setShowMobileFilters(false);
  };

  const confirmarExclusao = async () => {
    if (!statusParaExcluir || isExcluindo) return;
    setIsExcluindo(true);
    try {
      await catalogoLeitoService.status.excluir(statusParaExcluir.id);
      toast.success('Registro excluído.');
      setStatusParaExcluir(null);
      await carregarStatus(paginaAtual, aplicados);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsExcluindo(false);
    }
  };

  return (
    <ProtectedRoute permissions={['status_leito:pagina', 'status_leito:ler']} matchAll>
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
                <Icon icon="lucide:activity" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Status de Leito
                  </Heading>
                  {!loading && !erro && (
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
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Configure as situações dos leitos e quais bloqueiam a ocupação.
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
                onClick={() => void carregarStatus(paginaAtual, aplicados)}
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

              <Can permission="status_leito:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setStatusEditando(null);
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
                  Novo Status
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
            onSubmit={handleBusca}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            mt={{ base: 3, lg: 4 }}
            pt={{ lg: 4 }}
            borderTopWidth={{ lg: '1px' }}
            borderColor="border.subtle"
            gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
            gap={3}
            alignItems="end"
          >
            <GridItem colSpan={{ lg: 6 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Descrição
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
                  placeholder="Buscar por descrição..."
                  value={filtroDescricao}
                  onChange={(e) => setFiltroDescricao(e.target.value)}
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

            <GridItem colSpan={{ lg: 3 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.muted" mb={1}>
                Status
              </chakra.label>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: '', label: "Todos" }] });
                return (
                  <Select.Root collection={_col1} value={[String((filtroAtivo) ?? '')]} onValueChange={(details) => setFiltroAtivo((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger h={9} fontSize="xs" fontWeight="medium" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
                        <Select.ValueText placeholder="Todos" truncate />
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

            <GridItem colSpan={{ sm: 2, lg: 3 }}>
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
                    onClick={limparFiltros}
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
                  onClick={() => void carregarStatus(paginaAtual, aplicados)}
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
            ) : statusList.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum status encontrado"
                  description="Não há status de leito para os filtros selecionados."
                  icon={<Icon icon="lucide:activity" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={44}>
                      Bloqueia ocupação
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
                  {statusList.map((item) => (
                    <Table.Row key={item.id} _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}>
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
                            <Icon icon="lucide:activity" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {item.descricao}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette={item.bloqueia_leito ? 'red' : 'slate'}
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
                          <Box
                            w={1.5}
                            h={1.5}
                            rounded="full"
                            bg={item.bloqueia_leito ? 'red.500' : 'slate.400'}
                          />
                          {item.bloqueia_leito ? 'Sim' : 'Não'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette={item.status ? 'emerald' : 'slate'}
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
                          <Box w={1.5} h={1.5} rounded="full" bg={item.status ? 'emerald.500' : 'slate.400'} />
                          {item.status ? 'Ativo' : 'Inativo'}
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
                          <Can permission="status_leito:atualizar">
                            <IconButton
                              type="button"
                              aria-label={`Editar ${item.descricao}`}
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
                                setStatusEditando(item);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          {!isStatusOperacional(item) && (
                            <Can permission="status_leito:excluir">
                              <IconButton
                                type="button"
                                aria-label={`Excluir ${item.descricao}`}
                                title="Excluir"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'red.600', _dark: 'red.400' },
                                  bg: 'bg.surface',
                                }}
                                onClick={() => setStatusParaExcluir(item)}
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              </IconButton>
                            </Can>
                          )}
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
      <ConfirmDeleteModal
        isOpen={!!statusParaExcluir}
        title="Excluir Status de Leito?"
        itemName={statusParaExcluir?.descricao ?? ''}
        isLoading={isExcluindo}
        onClose={() => {
          if (!isExcluindo) setStatusParaExcluir(null);
        }}
        onConfirm={confirmarExclusao}
      />

      <StatusLeitoFormModal
        isOpen={isModalOpen}
        statusParaEditar={statusEditando}
        onClose={() => {
          setIsModalOpen(false);
          setStatusEditando(null);
        }}
        onSuccess={() => void carregarStatus(paginaAtual, aplicados)}
      />
    </ProtectedRoute>
  );
}
