'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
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
import { AtributoLeitoFormModal } from '@/components/leito/AtributoLeitoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { catalogoLeitoService } from '@/services/catalogoLeitoService';
import type { AtributoLeito } from '@/types/internacao/leito';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

export default function AtributosLeitoPage() {
  const [atributos, setAtributos] = useState<AtributoLeito[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('true');
  const [aplicados, setAplicados] = useState({ nome: '', status: 'true' });

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [atributoEditando, setAtributoEditando] = useState<AtributoLeito | null>(null);
  const [atributoParaExcluir, setAtributoParaExcluir] = useState<AtributoLeito | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const temFiltrosAtivos = Boolean(
    filtroNome || filtroStatus !== 'true' || aplicados.nome || aplicados.status !== 'true'
  );

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'true', label: 'Status: Ativos' },
          { value: 'false', label: 'Status: Inativos' },
          { value: '', label: 'Status: Todos' },
        ],
      }),
    []
  );

  const carregarAtributos = useCallback(async (pagina: number, filtros: { nome: string; status: string }) => {
    setLoading(true);
    setErro('');
    try {
      const ativoParam = filtros.status === '' ? undefined : filtros.status === 'true';
      const resposta = await catalogoLeitoService.atributos.listar(
        (pagina - 1) * LIMITE,
        LIMITE,
        filtros.nome.trim() || undefined,
        ativoParam
      );
      setAtributos(resposta.dados);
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
    void carregarAtributos(paginaAtual, aplicados);
  }, [paginaAtual, aplicados, carregarAtributos]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setAplicados({ nome: filtroNome, status: filtroStatus });
  };

  const limparFiltros = () => {
    setFiltroNome('');
    setFiltroStatus('true');
    setAplicados({ nome: '', status: 'true' });
    setPaginaAtual(1);
  };

  const confirmarExclusao = async () => {
    if (!atributoParaExcluir || isExcluindo) return;
    setIsExcluindo(true);
    try {
      await catalogoLeitoService.atributos.excluir(atributoParaExcluir.id);
      toast.success('Registro excluído.');
      setAtributoParaExcluir(null);
      await carregarAtributos(paginaAtual, aplicados);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsExcluindo(false);
    }
  };

  return (
    <ProtectedRoute permissions={['atributo_leito:pagina', 'atributo_leito:ler']} matchAll>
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
              <Icon icon="lucide:tags" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Atributos de Leito
                </Heading>
                {!loading && !erro && (
                  <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                    {totalRegistros} {totalRegistros === 1 ? 'atributo' : 'atributos'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Cadastre as características que podem ser vinculadas aos leitos
              </Text>
            </Box>
          </Flex>

          <Flex wrap="wrap" align="center" gap={2} justify="flex-end">
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              onClick={() => void carregarAtributos(paginaAtual, aplicados)}
              disabled={loading}
            >
              {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
            </IconButton>

            <Can permission="atributo_leito:criar">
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
                  setAtributoEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Novo Atributo
              </Button>
            </Can>
          </Flex>
        </Flex>

        {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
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
          <Flex
            as="form"
            onSubmit={handleBusca}
            px={4}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap={2.5}
            flexShrink={0}
          >
            <Flex flex="1" maxW="lg" align="center" gap={2}>
              <Box position="relative" flex="1">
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
                  <Icon icon="lucide:search" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por nome..."
                  value={filtroNome}
                  onChange={(e) => setFiltroNome(e.target.value)}
                  pl={9}
                  pr={3.5}
                  h="38px"
                  fontSize="xs"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                  }}
                />
              </Box>
              <Button
                type="submit"
                size="sm"
                h="38px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                variant="subtle"
                colorPalette="brand"
                cursor="pointer"
                flexShrink={0}
              >
                <Icon icon="lucide:search" width={14} height={14} />
                Buscar
              </Button>
            </Flex>

            <HStack gap={2} justify="flex-end">
              <Select.Root
                collection={statusCollection}
                value={[String(filtroStatus ?? '')]}
                onValueChange={(details) => {
                  const val = details.value[0] ?? '';
                  setFiltroStatus(val);
                  setPaginaAtual(1);
                  setAplicados({ nome: filtroNome, status: val });
                }}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="36px" px={3} fontSize="xs" fontWeight="semibold" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.secondary" cursor="pointer">
                    <Select.ValueText placeholder="Status" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)">
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>

              {temFiltrosAtivos && (
                <IconButton
                  type="button"
                  aria-label="Limpar Filtros"
                  title="Limpar Filtros"
                  onClick={limparFiltros}
                  variant="outline"
                  size="sm"
                  h="36px"
                  w="36px"
                  rounded="xl"
                  borderColor="border.subtle"
                  color="fg.secondary"
                  cursor="pointer"
                  _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                >
                  <Icon icon="lucide:filter-x" width={15} height={15} />
                </IconButton>
              )}
            </HStack>
          </Flex>

          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={4} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex w={12} h={12} rounded="2xl" bg={{ base: 'rose.50', _dark: 'rose.950/40' }} color="rose.500" align="center" justify="center" mb={3}>
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => void carregarAtributos(paginaAtual, aplicados)}
                  mt={3}
                  size="sm"
                  h="36px"
                  px={4}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : atributos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum atributo encontrado"
                  description="Não há atributos de leito para os filtros selecionados."
                  icon={<Icon icon="lucide:tags" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={28}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {atributos.map((atributo) => (
                    <Table.Row key={atributo.id} _hover={{ bg: 'bg.subtle' }} transition="background 0.15s">
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontWeight="semibold" fontSize="xs" color="fg.primary">
                          {atributo.nome}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.muted" maxW="md" truncate>
                        {atributo.descricao || '—'}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge colorPalette={atributo.status ? 'emerald' : 'gray'} variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                          {atributo.status ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack justify="flex-end" gap={1}>
                          <Can permission="atributo_leito:atualizar">
                            <IconButton
                              type="button"
                              aria-label={`Editar ${atributo.nome}`}
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                              onClick={() => {
                                setAtributoEditando(atributo);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                          </Can>
                          <Can permission="atributo_leito:excluir">
                            <IconButton
                              type="button"
                              aria-label={`Excluir ${atributo.nome}`}
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                              onClick={() => setAtributoParaExcluir(atributo)}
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

          {!loading && !erro && (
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

      <ConfirmDeleteModal
        isOpen={!!atributoParaExcluir}
        title="Excluir Atributo de Leito?"
        itemName={atributoParaExcluir?.nome ?? ''}
        isLoading={isExcluindo}
        onClose={() => {
          if (!isExcluindo) setAtributoParaExcluir(null);
        }}
        onConfirm={confirmarExclusao}
      />

      <AtributoLeitoFormModal
        isOpen={isModalOpen}
        atributoParaEditar={atributoEditando}
        onClose={() => {
          setIsModalOpen(false);
          setAtributoEditando(null);
        }}
        onSuccess={() => void carregarAtributos(paginaAtual, aplicados)}
      />
    </ProtectedRoute>
  );
}
