'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { BoletoFormModal } from '@/components/financeiro/BoletoFormModal';
import { BoletoDetalhesModal } from '@/components/financeiro/BoletoDetalhesModal';
import { boletoService } from '@/services/financeiroDocumentoService';
import { Boleto, StatusBoleto } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';

const PAGE_SIZE = 20;

const statusCollection = createListCollection({
  items: [
    { value: '', label: 'Todos os status' },
    { value: 'PENDENTE', label: 'Pendente' },
    { value: 'PAGO', label: 'Pago' },
    { value: 'VENCIDO', label: 'Vencido' },
    { value: 'CANCELADO', label: 'Cancelado' },
  ],
});

const statusColor: Record<StatusBoleto, { base: string; _dark: string }> = {
  PENDENTE: { base: 'amber.700', _dark: 'amber.400' },
  PAGO: { base: 'emerald.700', _dark: 'emerald.400' },
  VENCIDO: { base: 'rose.600', _dark: 'rose.400' },
  CANCELADO: { base: 'fg.muted', _dark: 'fg.muted' },
};

const statusDot: Record<StatusBoleto, string> = {
  PENDENTE: '#D97706',
  PAGO: '#10B981',
  VENCIDO: '#E11D48',
  CANCELADO: '#94A3B8',
};

export default function BoletosPage() {
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [viewing, setViewing] = useState<Boleto | null>(null);
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [open, setOpen] = useState(false);

  const resetarPagina = useCallback(() => setPagina(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const response = await boletoService.list({
        busca: busca || undefined,
        status: status || undefined,
        pagina,
        limit: PAGE_SIZE,
        ordering: ordering || undefined,
      });
      setBoletos(response.dados);
      setTotal(response.total);
      setTotalPaginas(response.total_paginas || 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os boletos.'));
    } finally {
      setLoading(false);
    }
  }, [busca, status, pagina, ordering]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  async function cancelBoleto(boleto: Boleto) {
    if (
      !window.confirm(
        `Cancelar o boleto "${boleto.numero_documento}"? A conta a pagar vinculada também será cancelada.`,
      )
    ) {
      return;
    }
    try {
      await boletoService.cancel(boleto.id);
      toast.success('Boleto cancelado!');
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível cancelar o boleto.'));
    }
  }

  async function deleteBoleto(boleto: Boleto) {
    if (!window.confirm(`Excluir definitivamente o boleto "${boleto.numero_documento}"?`)) return;
    try {
      await boletoService.remove(boleto.id);
      toast.success('Boleto excluído!');
      if (viewing?.id === boleto.id) setViewing(null);
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível excluir o boleto.'));
    }
  }

  const resumoPagina = useMemo(() => {
    const pendentes = boletos.filter((b) => b.status === 'PENDENTE').length;
    const vencidos = boletos.filter((b) => b.status === 'VENCIDO').length;
    const valorTotal = boletos.reduce((acc, b) => acc + Number(b.valor || 0), 0);
    return { pendentes, vencidos, valorTotal };
  }, [boletos]);

  const temFiltrosAtivos = Boolean(busca || status);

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

  const kpis: { id: string; statusValue?: string; label: string; valor: string; nota: string }[] = [
    {
      id: 'todos',
      statusValue: '',
      label: '01 / TOTAL',
      valor: String(total).padStart(2, '0'),
      nota: 'Boletos encontrados',
    },
    {
      id: 'PENDENTE',
      statusValue: 'PENDENTE',
      label: '02 / PENDENTES',
      valor: String(resumoPagina.pendentes).padStart(2, '0'),
      nota: 'Nesta página',
    },
    {
      id: 'VENCIDO',
      statusValue: 'VENCIDO',
      label: '03 / VENCIDOS',
      valor: String(resumoPagina.vencidos).padStart(2, '0'),
      nota: 'Nesta página',
    },
    {
      id: 'valor',
      label: '04 / VALOR NA PÁGINA',
      valor: resumoPagina.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      nota: 'Soma dos itens exibidos',
    },
  ];

  return (
    <ProtectedRoute permission="boleto:pagina">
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
              CONTAS A PAGAR • MEDDOCS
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
              Boletos
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="boleto:criar">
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
                onClick={() => setOpen(true)}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Novo Boleto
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
            const clickable = m.statusValue !== undefined;
            const active = clickable && status === m.statusValue;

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
                    fontSize={{ base: 'lg', md: 'xl' }}
                    fontWeight="700"
                    color={swissFgPrimary}
                    mt={1}
                    fontVariantNumeric="tabular-nums"
                    truncate
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                  >
                    {m.valor}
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
                  setStatus(m.statusValue!);
                  setPagina(1);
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
                  {m.valor}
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
          <Flex align="center" gap={2} flex={1} flexWrap="wrap" maxW="680px">
            <Box position="relative" flex={1} minW="220px">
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
                value={busca}
                onChange={(event) => {
                  setBusca(event.target.value);
                  setPagina(1);
                }}
                placeholder="Documento, beneficiário ou nosso número"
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
              {busca && (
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
                    setBusca('');
                    setPagina(1);
                  }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Box w={{ base: 'full', sm: '170px' }}>
              <Select.Root
                collection={statusCollection}
                value={[String(status ?? '')]}
                onValueChange={(details) => {
                  setStatus(details.value[0] ?? '');
                  setPagina(1);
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
                    <Select.ValueText placeholder="Todos os status" truncate />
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
                onClick={() => {
                  setBusca('');
                  setStatus('');
                  setPagina(1);
                }}
              >
                Limpar
              </Button>
            )}
          </Flex>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {boletos.length} exibidos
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
              onClick={() => void load()}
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
              <TableSkeleton rows={10} cols={9} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center" role="alert">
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
                onClick={() => void load()}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : boletos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum boleto encontrado"
                description="Tente ajustar os filtros ou cadastre um novo boleto."
                icon={<Icon icon="lucide:barcode" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="ID" field="id" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="DOCUMENTO" field="numero_documento" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="BENEFICIÁRIO" field="beneficiario_nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="NOTA FISCAL" field="nota_fiscal__numero" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VENCIMENTO" field="data_vencimento" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="VALOR" field="valor" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PAGO" field="valor_pago" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="status" ordering={ordering} onSort={toggleSort} />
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
                {boletos.map((boleto) => (
                  <Table.Row
                    key={boleto.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={boleto.status === 'CANCELADO' ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgMuted}
                      fontVariantNumeric="tabular-nums"
                    >
                      #{boleto.id}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontFamily="mono"
                        fontWeight="600"
                        color={swissFgPrimary}
                        fontVariantNumeric="tabular-nums"
                      >
                        {boleto.numero_documento}
                      </Text>
                      <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} fontVariantNumeric="tabular-nums">
                        {boleto.nosso_numero ? `Nosso nº ${boleto.nosso_numero}` : 'Nosso número não informado'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text maxW="56" truncate fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {boleto.beneficiario_nome}
                      </Text>
                      <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} fontVariantNumeric="tabular-nums">
                        {boleto.beneficiario_cnpj_cpf || 'Documento não informado'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs">
                      {boleto.nota_fiscal ? (
                        <>
                          <Text
                            as="span"
                            fontFamily="mono"
                            fontWeight="600"
                            color={swissFgPrimary}
                            fontVariantNumeric="tabular-nums"
                          >
                            NF {boleto.nota_fiscal.numero}
                          </Text>
                          {boleto.nota_fiscal.serie && (
                            <Text as="span" display="block" fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                              Série {boleto.nota_fiscal.serie}
                            </Text>
                          )}
                        </>
                      ) : (
                        <Text as="span" color={swissFgMuted}>
                          Avulso
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      color={swissFgSecondary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {new Date(`${boleto.data_vencimento}T00:00:00`).toLocaleDateString('pt-BR')}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="700"
                      color={swissFgPrimary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {Number(boleto.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </Table.Cell>

                    <Table.Cell
                      px={4}
                      py={3.5}
                      fontFamily="mono"
                      fontSize="xs"
                      fontWeight="700"
                      fontVariantNumeric="tabular-nums"
                      color={
                        Number(boleto.valor_pago) > 0
                          ? { base: 'emerald.700', _dark: 'emerald.400' }
                          : swissFgMuted
                      }
                    >
                      {Number(boleto.valor_pago) > 0
                        ? Number(boleto.valor_pago).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                        : '—'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box w={2} h={2} rounded="full" bg={statusDot[boleto.status]} flexShrink={0} />
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={statusColor[boleto.status]}
                        >
                          {boleto.status}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2}>
                        <chakra.button
                          type="button"
                          onClick={() => setViewing(boleto)}
                          title="Visualizar boleto"
                          aria-label={`Visualizar boleto ${boleto.numero_documento}`}
                          fontSize="xs"
                          fontWeight="600"
                          color={swissFgPrimary}
                          textDecoration="underline"
                          textUnderlineOffset="3px"
                          bg="transparent"
                          border="none"
                          cursor="pointer"
                          _hover={{ color: swissAccent }}
                        >
                          Detalhes
                        </chakra.button>

                        {boleto.anexo_nome_original && (
                          <IconButton
                            type="button"
                            onClick={() => boletoService.download(boleto.id, boleto.anexo_nome_original!)}
                            title="Baixar boleto"
                            aria-label="Baixar boleto"
                            variant="ghost"
                            size="2xs"
                            rounded="xs"
                            color={swissFgSecondary}
                            _hover={{ color: swissAccent }}
                          >
                            <Icon icon="lucide:paperclip" width={14} height={14} />
                          </IconButton>
                        )}

                        {boleto.comprovante_nome_original && (
                          <IconButton
                            type="button"
                            onClick={() => boletoService.downloadReceipt(boleto.id, boleto.comprovante_nome_original!)}
                            title="Baixar comprovante"
                            aria-label="Baixar comprovante"
                            variant="ghost"
                            size="2xs"
                            rounded="xs"
                            color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                            _hover={{ opacity: 0.8 }}
                          >
                            <Icon icon="lucide:file-check-2" width={14} height={14} />
                          </IconButton>
                        )}

                        {!['PAGO', 'CANCELADO'].includes(boleto.status) && (
                          <Can permission="boleto:atualizar">
                            <chakra.button
                              type="button"
                              onClick={() => void cancelBoleto(boleto)}
                              title="Cancelar boleto"
                              aria-label="Cancelar boleto"
                              fontSize="xs"
                              fontWeight="500"
                              color={{ base: 'amber.700', _dark: 'amber.400' }}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ opacity: 0.8 }}
                            >
                              Cancelar
                            </chakra.button>
                          </Can>
                        )}

                        {boleto.status === 'CANCELADO' && (
                          <Can permission="boleto:excluir">
                            <chakra.button
                              type="button"
                              onClick={() => void deleteBoleto(boleto)}
                              title="Excluir boleto"
                              aria-label="Excluir boleto"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissDanger}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ opacity: 0.8 }}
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
              paginaAtual={pagina}
              totalPaginas={totalPaginas}
              totalRegistros={total}
              onPageChange={setPagina}
            />
          </Box>
        )}
      </Flex>

      <BoletoFormModal
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setPagina(1);
          load();
        }}
      />
      <BoletoDetalhesModal
        boleto={viewing}
        onClose={() => setViewing(null)}
        onUpdated={(updated) => {
          setViewing(updated);
          load();
        }}
      />
    </ProtectedRoute>
  );
}
