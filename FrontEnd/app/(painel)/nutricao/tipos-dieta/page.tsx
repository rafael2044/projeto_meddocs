'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort, sortClientRows } from '@/components/SortableColumnHeader';
import { TipoDietaFormModal } from '@/components/nutricao/TipoDietaFormModal';
import { dietaService, TipoDietaMedica } from '@/services/dietaService';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 20;

export default function TiposDietaPage() {
  return (
    <ProtectedRoute permission="dieta:gerenciar">
      <TiposDieta />
    </ProtectedRoute>
  );
}

function TiposDieta() {
  const [buscaInput, setBuscaInput] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [tipos, setTipos] = useState<TipoDietaMedica[]>([]);
  const { ordering, toggleSort } = useTableSort();
  const tiposOrdenados = useMemo(() => sortClientRows(tipos, ordering), [tipos, ordering]);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tipoEditando, setTipoEditando] = useState<TipoDietaMedica | null>(null);

  const temFiltrosAtivos = Boolean(buscaInput || buscaAplicada);

  const carregarTipos = useCallback(async (pagina: number, termo: string) => {
    setLoading(true);
    setErro('');
    try {
      const resposta = await dietaService.listarTipos((pagina - 1) * LIMITE, LIMITE, termo.trim(), true);
      setTipos(resposta.dados);
      const ultimaPagina = Math.max(1, resposta.total_paginas || 1);
      setTotalPaginas(ultimaPagina);
      setTotalRegistros(resposta.total);
      if (pagina > ultimaPagina) {
        setPaginaAtual(ultimaPagina);
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os tipos de dieta.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregarTipos(paginaAtual, buscaAplicada);
  }, [paginaAtual, buscaAplicada, carregarTipos]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBuscaAplicada(buscaInput);
  };

  const limparFiltros = () => {
    setBuscaInput('');
    setBuscaAplicada('');
    setPaginaAtual(1);
  };

  const resumoPagina = useMemo(() => {
    const ativos = tipos.filter((t) => t.ativo).length;
    const inativos = tipos.filter((t) => !t.ativo).length;
    return { ativos, inativos };
  }, [tipos]);

  const kpis = [
    { label: '01 / TOTAL TIPOS', valor: totalRegistros, nota: 'Prescrição médica' },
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

  return (
    <>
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
              NUTRIÇÃO CLÍNICA • MEDDOCS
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
              Tipos de Dieta
            </Heading>
          </Box>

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

        {/* Barra de Busca Minimalista */}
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
                aria-label="Buscar tipo de dieta"
                placeholder="Buscar tipo de dieta..."
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                h="36px"
                pl={9}
                pr={8}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              {temFiltrosAtivos && (
                <IconButton
                  type="button"
                  aria-label="Limpar Filtros"
                  title="Limpar Filtros"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={limparFiltros}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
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

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {tiposOrdenados.length} exibidos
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
              onClick={() => void carregarTipos(paginaAtual, buscaAplicada)}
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
                onClick={() => void carregarTipos(paginaAtual, buscaAplicada)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : tipos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum tipo de dieta encontrado"
                description="Não há tipos de dieta para os filtros selecionados."
                icon={<Icon icon="lucide:utensils-crossed" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SITUAÇÃO" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader
                    px={4}
                    py={3}
                    fontSize="xs"
                    fontWeight="700"
                    color={swissFgMuted}
                    textAlign="right"
                  >
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {tiposOrdenados.map((tipo) => (
                  <Table.Row
                    key={tipo.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!tipo.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {tipo.nome}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={tipo.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="600"
                          color={tipo.ativo ? swissFgPrimary : swissFgMuted}
                        >
                          {tipo.ativo ? 'Ativo' : 'Inativo'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <chakra.button
                          type="button"
                          fontSize="xs"
                          fontWeight="600"
                          color={swissFgPrimary}
                          textDecoration="underline"
                          textUnderlineOffset="3px"
                          bg="transparent"
                          border="none"
                          cursor="pointer"
                          _hover={{ color: swissAccent }}
                          onClick={() => {
                            setTipoEditando(tipo);
                            setIsModalOpen(true);
                          }}
                        >
                          Editar
                        </chakra.button>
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

      <TipoDietaFormModal
        isOpen={isModalOpen}
        tipoParaEditar={tipoEditando}
        onClose={() => {
          setIsModalOpen(false);
          setTipoEditando(null);
        }}
        onSuccess={() => void carregarTipos(paginaAtual, buscaAplicada)}
      />
    </>
  );
}
