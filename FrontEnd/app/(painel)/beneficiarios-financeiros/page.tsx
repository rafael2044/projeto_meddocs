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
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import {
  BeneficiarioFinanceiroFormModal,
  tiposBeneficiarioFinanceiro,
} from '@/components/financeiro/BeneficiarioFinanceiroFormModal';
import { listarCadastroFinanceiro } from '@/components/financeiro/listarCadastroFinanceiro';
import { beneficiarioFinanceiroService } from '@/services/beneficiarioFinanceiroService';
import type { BeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE_POR_PAGINA = 15;
const listarBeneficiarios = listarCadastroFinanceiro(() => beneficiarioFinanceiroService.list(true));

export default function BeneficiariosFinanceirosPage() {
  const [registros, setRegistros] = useState<BeneficiarioFinanceiro[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('true');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editando, setEditando] = useState<BeneficiarioFinanceiro | null>(null);
  const [itemParaAlternar, setItemParaAlternar] = useState<BeneficiarioFinanceiro | null>(null);
  const [isAlternando, setIsAlternando] = useState(false);

  const temFiltrosAtivos = Boolean(filtroNome || buscaAplicada || filtroStatus !== 'true');

  const carregarRegistros = useCallback(
    async (pagina: number, busca: string, status: string) => {
      setLoading(true);
      setErro('');
      try {
        const ativo = status !== 'todos' ? status === 'true' : undefined;
        const res = await listarBeneficiarios(
          (pagina - 1) * LIMITE_POR_PAGINA,
          LIMITE_POR_PAGINA,
          busca || undefined,
          ativo,
        );
        const maxPagina = Math.max(1, res.total_paginas);
        if (pagina > maxPagina) {
          setPaginaAtual(maxPagina);
          return;
        }
        setRegistros(res.dados);
        setTotalRegistros(res.total);
        setTotalPaginas(maxPagina);
      } catch (error) {
        setErro(getApiErrorMessage(error, 'Não foi possível carregar os beneficiários.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    carregarRegistros(paginaAtual, buscaAplicada, filtroStatus);
  }, [carregarRegistros, paginaAtual, buscaAplicada, filtroStatus]);

  function handleBusca(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const termo = filtroNome.trim();
    if (paginaAtual !== 1) setPaginaAtual(1);
    if (termo !== buscaAplicada) {
      setBuscaAplicada(termo);
    } else if (paginaAtual === 1) {
      carregarRegistros(1, termo, filtroStatus);
    }
    setShowMobileFilters(false);
  }

  function limparFiltros() {
    setFiltroNome('');
    setBuscaAplicada('');
    setFiltroStatus('true');
    setPaginaAtual(1);
    setShowMobileFilters(false);
  }

  async function confirmarAlternarStatus() {
    if (!itemParaAlternar || isAlternando) return;
    setIsAlternando(true);
    try {
      await beneficiarioFinanceiroService.update(itemParaAlternar.id, {
        ativo: !itemParaAlternar.ativo,
      });
      toast.success(itemParaAlternar.ativo ? 'Registro desativado.' : 'Registro ativado.');
      setItemParaAlternar(null);
      carregarRegistros(paginaAtual, buscaAplicada, filtroStatus);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsAlternando(false);
    }
  }

  return (
    <ProtectedRoute permission="beneficiario_financeiro:ler">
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
                <Icon icon="lucide:contact-round" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Outros Beneficiários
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
                      {totalRegistros} {totalRegistros === 1 ? 'beneficiário' : 'beneficiários'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Cadastre funcionários, órgãos públicos, prestadores e concessionárias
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
                onClick={() => carregarRegistros(paginaAtual, buscaAplicada, filtroStatus)}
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

              <Can permission="beneficiario_financeiro:criar">
                <Button
                  type="button"
                  onClick={() => {
                    setEditando(null);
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
                  Novo beneficiário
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
                    setFiltroStatus((details.value[0] ?? ''));
                    setPaginaAtual(1);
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
              <TableSkeleton rows={8} cols={5} />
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
                  onClick={() => carregarRegistros(paginaAtual, buscaAplicada, filtroStatus)}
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
            ) : registros.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum beneficiário encontrado"
                  description="Não foram encontrados beneficiários com os critérios selecionados."
                  icon={<Icon icon="lucide:contact-round" width={24} height={24} />}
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
                      Tipo
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Documento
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
                  {registros.map((registro) => (
                    <Table.Row
                      key={registro.id}
                      _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}
                    >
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
                            <Icon icon="lucide:contact-round" width={16} height={16} />
                          </Flex>
                          <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                            {registro.nome}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette="blue"
                          variant="subtle"
                          rounded="lg"
                          px={2.5}
                          py={1}
                          fontSize="xs"
                          fontWeight="semibold"
                        >
                          {tiposBeneficiarioFinanceiro[registro.tipo]}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontSize="sm" color="fg.secondary" fontFamily={registro.documento ? 'mono' : undefined}>
                          {registro.documento || '—'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette={registro.ativo ? 'emerald' : 'slate'}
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
                          <Box w={1.5} h={1.5} rounded="full" bg={registro.ativo ? 'emerald.500' : 'slate.400'} />
                          {registro.ativo ? 'Ativo' : 'Inativo'}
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
                          <Can permission="beneficiario_financeiro:atualizar">
                            <IconButton
                              type="button"
                              aria-label={`Editar ${registro.nome}`}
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
                                setEditando(registro);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="beneficiario_financeiro:atualizar">
                            <IconButton
                              type="button"
                              aria-label={registro.ativo ? `Desativar ${registro.nome}` : `Ativar ${registro.nome}`}
                              title={registro.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: registro.ativo
                                  ? { base: 'red.600', _dark: 'red.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: 'bg.surface',
                              }}
                              onClick={() => setItemParaAlternar(registro)}
                            >
                              <Icon icon={registro.ativo ? 'lucide:ban' : 'lucide:refresh-cw'} width={16} height={16} />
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
      <InfoModal
        isOpen={!!itemParaAlternar}
        onClose={() => setItemParaAlternar(null)}
        onConfirm={confirmarAlternarStatus}
        title={itemParaAlternar?.ativo ? 'Desativar cadastro?' : 'Ativar cadastro?'}
        isLoading={isAlternando}
        confirmText={itemParaAlternar?.ativo ? 'Desativar' : 'Ativar'}
        cancelText="Voltar"
        confirmButtonColor={itemParaAlternar?.ativo ? 'red' : 'emerald'}
      >
        <Text>
          Confirme a alteração de status de <strong>{itemParaAlternar?.nome}</strong>.
        </Text>
      </InfoModal>

      <BeneficiarioFinanceiroFormModal
        open={isModalOpen}
        item={editando}
        onClose={() => {
          setIsModalOpen(false);
          setEditando(null);
        }}
        onSaved={() => carregarRegistros(paginaAtual, buscaAplicada, filtroStatus)}
      />
    </ProtectedRoute>
  );
}
