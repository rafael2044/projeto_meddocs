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
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import {
  BeneficiarioFinanceiroFormModal,
  tiposBeneficiarioFinanceiro,
} from '@/components/financeiro/BeneficiarioFinanceiroFormModal';
import { listarCadastroFinanceiro } from '@/components/financeiro/listarCadastroFinanceiro';
import { beneficiarioFinanceiroService } from '@/services/beneficiarioFinanceiroService';
import type { BeneficiarioFinanceiro } from '@/types/financeiro/beneficiarioFinanceiro';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE_POR_PAGINA = 15;

const statusCollection = createListCollection({
  items: [
    { value: 'true', label: 'Ativos' },
    { value: 'false', label: 'Inativos' },
    { value: 'todos', label: 'Todos' },
  ],
});

export default function BeneficiariosFinanceirosPage() {
  const [registros, setRegistros] = useState<BeneficiarioFinanceiro[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('true');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editando, setEditando] = useState<BeneficiarioFinanceiro | null>(null);
  const [itemParaAlternar, setItemParaAlternar] = useState<BeneficiarioFinanceiro | null>(null);
  const [isAlternando, setIsAlternando] = useState(false);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const temFiltrosAtivos = Boolean(filtroNome || buscaAplicada || filtroStatus !== 'true');

  const carregarRegistros = useCallback(
    async (pagina: number, busca: string, status: string, ordenacao?: string) => {
      setLoading(true);
      setErro('');
      try {
        const ativo = status !== 'todos' ? status === 'true' : undefined;
        const listarBeneficiarios = listarCadastroFinanceiro(() =>
          beneficiarioFinanceiroService.list(true, undefined, ordenacao),
        );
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
    carregarRegistros(paginaAtual, buscaAplicada, filtroStatus, ordering);
  }, [carregarRegistros, paginaAtual, buscaAplicada, filtroStatus, ordering]);

  function handleBusca(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const termo = filtroNome.trim();
    if (paginaAtual !== 1) setPaginaAtual(1);
    if (termo !== buscaAplicada) {
      setBuscaAplicada(termo);
    } else if (paginaAtual === 1) {
      carregarRegistros(1, termo, filtroStatus, ordering);
    }
  }

  function limparFiltros() {
    setFiltroNome('');
    setBuscaAplicada('');
    setFiltroStatus('true');
    setPaginaAtual(1);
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
      carregarRegistros(paginaAtual, buscaAplicada, filtroStatus, ordering);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsAlternando(false);
    }
  }

  const resumoPagina = useMemo(() => {
    const ativos = registros.filter((r) => r.ativo).length;
    const inativos = registros.filter((r) => !r.ativo).length;
    const comDocumento = registros.filter((r) => Boolean(r.documento)).length;
    return { ativos, inativos, comDocumento };
  }, [registros]);

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissActiveBg = { base: 'brand.50/70', _dark: 'brand.950/35' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  const kpis: { id: string; statusValue?: string; label: string; valor: number; nota: string }[] = [
    { id: 'todos', statusValue: 'todos', label: '01 / TOTAL', valor: totalRegistros, nota: 'Nesta consulta' },
    { id: 'true', statusValue: 'true', label: '02 / ATIVOS', valor: resumoPagina.ativos, nota: 'Nesta página' },
    { id: 'false', statusValue: 'false', label: '03 / INATIVOS', valor: resumoPagina.inativos, nota: 'Nesta página' },
    { id: 'doc', label: '04 / COM DOCUMENTO', valor: resumoPagina.comDocumento, nota: 'CPF/CNPJ informado' },
  ];

  return (
    <ProtectedRoute permission="beneficiario_financeiro:ler">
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
              CADASTROS FINANCEIROS • MEDDOCS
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
              Outros Beneficiários
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="beneficiario_financeiro:criar">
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
                  setEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Novo Beneficiário
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {kpis.map((m, idx) => {
            const clickable = Boolean(m.statusValue);
            const active = clickable && filtroStatus === m.statusValue;

            if (!clickable) {
              return (
                <Box
                  key={m.id}
                  px={{ base: 4, md: 6 }}
                  py={3.5}
                  borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
                  borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
                  borderColor={swissBorder}
                >
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    color={swissFgMuted}
                  >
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
              );
            }

            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => {
                  setFiltroStatus(m.statusValue!);
                  setPaginaAtual(1);
                }}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
                borderColor={swissBorder}
                position="relative"
                cursor="pointer"
                transition="background-color 0.15s ease"
                _hover={{ bg: active ? swissActiveBg : swissHover }}
              >
                {active && <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />}
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  color={active ? swissAccent : swissFgMuted}
                >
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
              </chakra.button>
            );
          })}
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
          <chakra.form
            onSubmit={handleBusca}
            display="flex"
            alignItems="center"
            gap={2}
            flex={1}
            flexWrap="wrap"
            maxW="680px"
          >
            <Box position="relative" flex={1} minW="200px">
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
              {filtroNome && (
                <IconButton
                  type="button"
                  aria-label="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={() => {
                    setFiltroNome('');
                    if (buscaAplicada) {
                      setBuscaAplicada('');
                      setPaginaAtual(1);
                    }
                  }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Box w={{ base: 'full', sm: '150px' }}>
              <Select.Root
                collection={statusCollection}
                value={String(filtroStatus ?? '') !== '' ? [String(filtroStatus)] : []}
                onValueChange={(details) => {
                  setFiltroStatus(details.value[0] ?? '');
                  setPaginaAtual(1);
                }}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    aria-label="Filtrar por status"
                    h="36px"
                    fontSize="xs"
                    fontWeight="500"
                    rounded="sm"
                    bg={swissSurface}
                    borderColor={swissBorder}
                    color={swissFgPrimary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Status..." truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content
                      bg={swissSurface}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      rounded="sm"
                      shadow="md"
                      p={1}
                      minW="var(--reference-width)"
                      maxW="min(440px, calc(100vw - 24px))"
                      maxH="260px"
                      overflowY="auto"
                      className="custom-scrollbar"
                    >
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="xs"
                          px={2.5}
                          py={1.5}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{
                            bg: { base: 'brand.50', _dark: 'brand.900/45' },
                            color: { base: 'brand.700', _dark: 'brand.200' },
                          }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={swissAccent} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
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
              Filtrar
            </Button>

            {temFiltrosAtivos && (
              <Button
                type="button"
                size="xs"
                h="36px"
                px={3}
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                fontWeight="500"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={limparFiltros}
              >
                Limpar
              </Button>
            )}
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {registros.length} exibidos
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
              onClick={() => carregarRegistros(paginaAtual, buscaAplicada, filtroStatus, ordering)}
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
              <TableSkeleton rows={8} cols={5} />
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
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => carregarRegistros(paginaAtual, buscaAplicada, filtroStatus, ordering)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : registros.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum beneficiário encontrado"
                description="Não foram encontrados beneficiários com os critérios selecionados."
                icon={<Icon icon="lucide:contact-round" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="TIPO" field="tipo" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="DOCUMENTO" field="documento" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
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
                {registros.map((registro) => (
                  <Table.Row
                    key={registro.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!registro.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={registro.ativo ? '#10B981' : swissDanger}
                          flexShrink={0}
                        />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {registro.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={swissAccent}>
                        {tiposBeneficiarioFinanceiro[registro.tipo]}
                      </Text>
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      color={swissFgSecondary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {registro.documento || '—'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        color={registro.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissDanger}
                      >
                        {registro.ativo ? 'ATIVO' : 'INATIVO'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <Can permission="beneficiario_financeiro:atualizar">
                          <chakra.button
                            type="button"
                            aria-label={`Editar ${registro.nome}`}
                            title="Editar"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissFgPrimary}
                            textDecoration="underline"
                            textUnderlineOffset="3px"
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            onClick={() => {
                              setEditando(registro);
                              setIsModalOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                        </Can>
                        <Can permission="beneficiario_financeiro:atualizar">
                          <chakra.button
                            type="button"
                            aria-label={
                              registro.ativo ? `Desativar ${registro.nome}` : `Ativar ${registro.nome}`
                            }
                            title={registro.ativo ? 'Desativar' : 'Ativar'}
                            fontSize="xs"
                            fontWeight="500"
                            color={
                              registro.ativo
                                ? swissDanger
                                : { base: 'emerald.700', _dark: 'emerald.400' }
                            }
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ opacity: 0.8 }}
                            onClick={() => setItemParaAlternar(registro)}
                          >
                            {registro.ativo ? 'Desativar' : 'Ativar'}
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

      {/* Modais */}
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
        onSaved={() => carregarRegistros(paginaAtual, buscaAplicada, filtroStatus, ordering)}
      />
    </ProtectedRoute>
  );
}
