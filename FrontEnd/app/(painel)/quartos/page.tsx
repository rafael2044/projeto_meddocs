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
  SimpleGrid,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { QuartoFormModal, type QuartoCatalogo } from '@/components/leito/QuartoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { catalogoLeitoService } from '@/services/catalogoLeitoService';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

export default function QuartosPage() {
  const [quartos, setQuartos] = useState<QuartoCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quartoEditando, setQuartoEditando] = useState<QuartoCatalogo | null>(null);
  const [quartoParaExcluir, setQuartoParaExcluir] = useState<QuartoCatalogo | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const temFiltrosAtivos = Boolean(filtroNome || buscaAplicada);

  const carregarQuartos = useCallback(async (pagina: number, nomeFiltro: string, ordenacao?: string) => {
    setLoading(true);
    setErro('');
    try {
      const resposta = await catalogoLeitoService.quartos.listar(
        (pagina - 1) * LIMITE,
        LIMITE,
        nomeFiltro.trim() || undefined,
        undefined,
        ordenacao
      );
      setQuartos(resposta.dados);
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
    void carregarQuartos(paginaAtual, buscaAplicada, ordering);
  }, [paginaAtual, buscaAplicada, ordering, carregarQuartos]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBuscaAplicada(filtroNome);
  };

  const limparFiltros = () => {
    setFiltroNome('');
    setBuscaAplicada('');
    setPaginaAtual(1);
  };

  const confirmarExclusao = async () => {
    if (!quartoParaExcluir || isExcluindo) return;
    setIsExcluindo(true);
    try {
      await catalogoLeitoService.quartos.excluir(quartoParaExcluir.id);
      toast.success('Registro excluído.');
      setQuartoParaExcluir(null);
      await carregarQuartos(paginaAtual, buscaAplicada, ordering);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsExcluindo(false);
    }
  };

  const resumoPagina = useMemo(() => {
    const isolamento = quartos.filter((q) => q.is_isolamento).length;
    const convencionais = quartos.length - isolamento;
    return { isolamento, convencionais };
  }, [quartos]);

  const kpis = [
    { label: '01 / TOTAL QUARTOS', valor: totalRegistros, nota: 'Quartos e enfermarias' },
    { label: '02 / ISOLAMENTO', valor: resumoPagina.isolamento, nota: 'Nesta página' },
    { label: '03 / CONVENCIONAIS', valor: resumoPagina.convencionais, nota: 'Nesta página' },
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
    <ProtectedRoute permissions={['quarto:pagina', 'quarto:ler']} matchAll>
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
              ESTRUTURA HOSPITALAR • MEDDOCS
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
              Quartos
            </Heading>
          </Box>

          <Can permission="quarto:criar">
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
                setQuartoEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Quarto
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
                placeholder="Buscar por nome..."
                value={filtroNome}
                onChange={(e) => setFiltroNome(e.target.value)}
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
              {quartos.length} exibidos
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
              onClick={() => void carregarQuartos(paginaAtual, buscaAplicada, ordering)}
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
              <TableSkeleton rows={8} cols={4} />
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
                onClick={() => void carregarQuartos(paginaAtual, buscaAplicada, ordering)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : quartos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum quarto encontrado"
                description="Não há quartos para os filtros selecionados."
                icon={<Icon icon="lucide:door-open" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SETOR" field="setor__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="ISOLAMENTO" field="is_isolamento" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {quartos.map((quarto) => (
                  <Table.Row
                    key={quarto.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {quarto.nome}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                      {quarto.setor?.nome ?? '—'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={quarto.is_isolamento ? { base: 'amber.500', _dark: 'amber.400' } : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text
                          fontSize="xs"
                          fontFamily="mono"
                          fontWeight="600"
                          color={quarto.is_isolamento ? { base: 'amber.700', _dark: 'amber.400' } : swissFgMuted}
                        >
                          {quarto.is_isolamento ? 'Sim' : 'Não'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={3}>
                        <Can permission="quarto:atualizar">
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
                              setQuartoEditando(quarto);
                              setIsModalOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                        </Can>
                        <Can permission="quarto:excluir">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissDanger}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            onClick={() => setQuartoParaExcluir(quarto)}
                          >
                            Excluir
                          </chakra.button>
                        </Can>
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
        isOpen={!!quartoParaExcluir}
        title="Excluir Quarto?"
        itemName={quartoParaExcluir?.nome ?? ''}
        isLoading={isExcluindo}
        onClose={() => {
          if (!isExcluindo) setQuartoParaExcluir(null);
        }}
        onConfirm={confirmarExclusao}
      />

      <QuartoFormModal
        isOpen={isModalOpen}
        quartoParaEditar={quartoEditando}
        onClose={() => {
          setIsModalOpen(false);
          setQuartoEditando(null);
        }}
        onSuccess={() => void carregarQuartos(paginaAtual, buscaAplicada, ordering)}
      />
    </ProtectedRoute>
  );
}
