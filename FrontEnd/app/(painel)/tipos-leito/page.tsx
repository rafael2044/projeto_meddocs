'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { TipoLeitoFormModal } from '@/components/leito/TipoLeitoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { catalogoLeitoService } from '@/services/catalogoLeitoService';
import type { TipoLeitoCadastro } from '@/types/internacao/leito';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

export default function TiposLeitoPage() {
  const [tipos, setTipos] = useState<TipoLeitoCadastro[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroDescricao, setFiltroDescricao] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('true');
  const [aplicados, setAplicados] = useState({ descricao: '', status: 'true' });

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tipoEditando, setTipoEditando] = useState<TipoLeitoCadastro | null>(null);
  const [tipoParaExcluir, setTipoParaExcluir] = useState<TipoLeitoCadastro | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const temFiltrosAtivos = Boolean(
    filtroDescricao || filtroStatus !== 'true' || aplicados.descricao || aplicados.status !== 'true'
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

  const carregarTipos = useCallback(async (pagina: number, filtros: { descricao: string; status: string }, ordenacao?: string) => {
    setLoading(true);
    setErro('');
    try {
      const ativoParam = filtros.status === '' ? undefined : filtros.status === 'true';
      const resposta = await catalogoLeitoService.tipos.listar(
        (pagina - 1) * LIMITE,
        LIMITE,
        filtros.descricao.trim() || undefined,
        ativoParam,
        ordenacao
      );
      setTipos(resposta.dados);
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
    void carregarTipos(paginaAtual, aplicados, ordering);
  }, [paginaAtual, aplicados, ordering, carregarTipos]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setAplicados({ descricao: filtroDescricao, status: filtroStatus });
  };

  const limparFiltros = () => {
    setFiltroDescricao('');
    setFiltroStatus('true');
    setAplicados({ descricao: '', status: 'true' });
    setPaginaAtual(1);
  };

  const confirmarExclusao = async () => {
    if (!tipoParaExcluir || isExcluindo) return;
    setIsExcluindo(true);
    try {
      await catalogoLeitoService.tipos.excluir(tipoParaExcluir.id);
      toast.success('Registro excluído.');
      setTipoParaExcluir(null);
      await carregarTipos(paginaAtual, aplicados, ordering);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsExcluindo(false);
    }
  };

  const resumoPagina = useMemo(() => {
    const ativos = tipos.filter((t) => t.status).length;
    const inativos = tipos.length - ativos;
    return { ativos, inativos };
  }, [tipos]);

  const kpis = [
    { label: '01 / TOTAL TIPOS', valor: totalRegistros, nota: 'Registros filtrados' },
    { label: '02 / ATIVOS', valor: resumoPagina.ativos, nota: 'Nesta página' },
    { label: '03 / INATIVOS', valor: resumoPagina.inativos, nota: 'Nesta página' },
  ];

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permissions={['tipo_leito:pagina', 'tipo_leito:ler']} matchAll>
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        bg={swissSurface}
        color={swissFgPrimary}
        borderWidth="1px"
        borderColor={swissBorder}
        rounded="md"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'flex-start', lg: 'flex-end' }}
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              CATÁLOGO DE LEITOS • MEDDOCS
            </Text>
            <Heading
              as="h1"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="700"
              letterSpacing="-0.03em"
              lineHeight="1.1"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Tipos de Leito
            </Heading>
          </Box>

          <Can permission="tipo_leito:criar">
            <Button
              type="button"
              size="sm"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
              onClick={() => {
                setTipoEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Tipo
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: '0px', sm: idx < 2 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', sm: '0px' }}
              borderColor={swissBorder}
            >
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" color={swissFgMuted}>
                {m.label}
              </Text>
              <Text
                fontSize="2xl"
                fontWeight="700"
                color={swissFgPrimary}
                mt={0.5}
                fontVariantNumeric="tabular-nums"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
              >
                {String(m.valor).padStart(2, '0')}
              </Text>
              <Text fontSize="11px" color={swissFgMuted}>
                {m.nota}
              </Text>
            </Box>
          ))}
        </SimpleGrid>

        {/* Barra de Busca e Filtros Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="520px">
            <Box position="relative" flex={1}>
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                pointerEvents="none"
                display="inline-flex"
              >
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                type="text"
                placeholder="Buscar por descrição..."
                value={filtroDescricao}
                onChange={(e) => setFiltroDescricao(e.target.value)}
                h="36px"
                pl={9}
                pr={3}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
            </Box>
            <Button
              type="submit"
              size="xs"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontWeight="600"
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
            >
              Pesquisar
            </Button>
          </chakra.form>

          <HStack gap={2.5} flexWrap="wrap">
            <Select.Root
              collection={statusCollection}
              value={[String(filtroStatus ?? '')]}
              onValueChange={(details) => {
                const val = details.value[0] ?? '';
                setFiltroStatus(val);
                setPaginaAtual(1);
                setAplicados({ descricao: filtroDescricao, status: val });
              }}
              size="sm"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger h="34px" px={3} fontSize="xs" fontWeight="500" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary} cursor="pointer">
                  <Select.ValueText placeholder="Status" truncate />
                </Select.Trigger>
                <Select.IndicatorGroup>
                  <Select.Indicator />
                </Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)">
                    {statusCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="sm"
                        px={2.5}
                        py={2}
                        fontSize="xs"
                        cursor="pointer"
                        _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                      >
                        <Select.ItemText>{item.label}</Select.ItemText>
                        <Select.ItemIndicator color={swissAccent} />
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
                size="xs"
                h="34px"
                w="34px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                <Icon icon="lucide:filter-x" width={14} height={14} />
              </IconButton>
            )}

            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {tipos.length} exibidos
            </Text>

            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              size="xs"
              h="34px"
              w="34px"
              rounded="sm"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              color={swissFgSecondary}
              disabled={loading}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={() => void carregarTipos(paginaAtual, aplicados, ordering)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={3} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                _hover={{ bg: swissInkHover }}
                onClick={() => void carregarTipos(paginaAtual, aplicados, ordering)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : tipos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum tipo encontrado"
                description="Não há tipos de leito para os filtros selecionados."
                icon={<Icon icon="lucide:list" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="DESCRIÇÃO" field="descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="status" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {tipos.map((tipo) => (
                  <Table.Row
                    key={tipo.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {tipo.descricao}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={tipo.status ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="600"
                          color={tipo.status ? { base: 'emerald.700', _dark: 'emerald.400' } : swissFgMuted}
                        >
                          {tipo.status ? 'Ativo' : 'Inativo'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={3}>
                        <Can permission="tipo_leito:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissFgPrimary}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            onClick={() => {
                              setTipoEditando(tipo);
                              setIsModalOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                        </Can>
                        {tipo.id !== 1 && (
                          <Can permission="tipo_leito:excluir">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                              onClick={() => setTipoParaExcluir(tipo)}
                            >
                              Excluir
                            </chakra.button>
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

        {/* Paginação Fixa no Rodapé */}
        {!loading && !erro && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            flexShrink={0}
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

      <ConfirmDeleteModal
        isOpen={!!tipoParaExcluir}
        title="Excluir Tipo de Leito?"
        itemName={tipoParaExcluir?.descricao ?? ''}
        isLoading={isExcluindo}
        onClose={() => {
          if (!isExcluindo) setTipoParaExcluir(null);
        }}
        onConfirm={confirmarExclusao}
      />

      <TipoLeitoFormModal
        isOpen={isModalOpen}
        tipoParaEditar={tipoEditando}
        onClose={() => {
          setIsModalOpen(false);
          setTipoEditando(null);
        }}
        onSuccess={() => void carregarTipos(paginaAtual, aplicados, ordering)}
      />
    </ProtectedRoute>
  );
}
