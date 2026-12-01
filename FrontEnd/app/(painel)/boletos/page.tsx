'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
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
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { BoletoFormModal } from '@/components/financeiro/BoletoFormModal';
import { BoletoDetalhesModal } from '@/components/financeiro/BoletoDetalhesModal';
import { boletoService } from '@/services/financeiroDocumentoService';
import { Boleto, StatusBoleto } from '@/types/financeiro/financeiroDocumento';
import { getApiErrorMessage } from '@/utils/apiError';

const PAGE_SIZE = 20;

const statusPalette: Record<StatusBoleto, string> = {
  PENDENTE: 'amber',
  PAGO: 'emerald',
  VENCIDO: 'red',
  CANCELADO: 'slate',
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
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setErro('');
    try {
      const response = await boletoService.list({
        busca: busca || undefined,
        status: status || undefined,
        pagina,
        limit: PAGE_SIZE,
      });
      setBoletos(response.dados);
      setTotal(response.total);
      setTotalPaginas(response.total_paginas || 1);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os boletos.'));
    } finally {
      setLoading(false);
    }
  }, [busca, status, pagina]);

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

  return (
    <ProtectedRoute permission="boleto:pagina">
      <Flex h="calc(100vh - 5.5rem)" minH={0} direction="column" gap={4} color="fg.primary">
        <Flex
          as="header"
          flexShrink={0}
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', sm: 'center' }}
          gap={3}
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
              <Icon icon="lucide:barcode" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Boletos
              </Heading>
              <Text mt={0.5} fontSize="xs" color="fg.muted">
                Contas a pagar e vencimentos
              </Text>
            </Box>
          </Flex>

          <Can permission="boleto:criar">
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
              onClick={() => setOpen(true)}
            >
              <Icon icon="lucide:plus" width={15} height={15} />
              Novo Boleto
            </Button>
          </Can>
        </Flex>

        <Box
          flexShrink={0}
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          px={4}
          py={3}
          shadow="xs"
        >
          <Box>
            <Box display={{ base: 'block', md: 'none' }}>
              <chakra.button
                type="button"
                onClick={() => setShowMobileFilters((value) => !value)}
                display="flex"
                w="full"
                alignItems="center"
                justifyContent="space-between"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={4}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                shadow="xs"
                cursor="pointer"
              >
                <HStack gap={2} color={{ base: 'brand.600', _dark: 'brand.400' }}>
                  <Icon icon="lucide:filter" width={16} height={16} />
                  <Text as="span">Filtros e busca</Text>
                </HStack>
                <Box
                  as="span"
                  display="inline-flex"
                  transition="transform 0.15s"
                  transform={showMobileFilters ? 'rotate(180deg)' : undefined}
                >
                  <Icon icon="lucide:chevron-down" width={16} height={16} />
                </Box>
              </chakra.button>
            </Box>

            <Grid
              display={{ base: showMobileFilters ? 'grid' : 'none', md: 'grid' }}
              mt={{ base: showMobileFilters ? 3 : 0, md: 0 }}
              templateColumns={{ base: '1fr', md: 'minmax(260px, 2fr) minmax(180px, 1fr) auto' }}
              alignItems="end"
              gap={3}
            >
              <chakra.label display="block">
                <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Buscar
                </Text>
                <Box position="relative">
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:search" width={16} height={16} />
                  </Box>
                  <Input
                    value={busca}
                    onChange={(event) => {
                      setBusca(event.target.value);
                      setPagina(1);
                    }}
                    placeholder="Documento, beneficiário ou nosso número"
                    w="full"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    py={2.5}
                    pl={10}
                    pr={4}
                    fontSize="sm"
                    fontWeight="medium"
                    _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
                  />
                </Box>
              </chakra.label>

              <chakra.label display="block">
                <Text as="span" mb={1.5} display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Status
                </Text>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todos os status" }, { value: "PENDENTE", label: "Pendente" }, { value: "PAGO", label: "Pago" }, { value: "VENCIDO", label: "Vencido" }, { value: "CANCELADO", label: "Cancelado" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((status) ?? '')]} onValueChange={(details) => {
                      setStatus((details.value[0] ?? ''));
                      setPagina(1);
                    }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="sm" fontWeight="medium" cursor="pointer">
                          <Select.ValueText placeholder="Todos os status" truncate />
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
              </chakra.label>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setBusca('');
                  setStatus('');
                  setPagina(1);
                }}
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                px={4}
                py={2.5}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                gap={1.5}
                _hover={{ bg: 'bg.muted' }}
              >
                <Icon icon="lucide:rotate-ccw" width={14} height={14} />
                Limpar
              </Button>
            </Grid>
          </Box>
        </Box>

        <Flex
          flex="1"
          minH={0}
          direction="column"
          overflow="hidden"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          shadow="xs"
        >
          <Box w="full" flex="1" overflow="auto">
            {loading ? (
              <TableSkeleton rows={10} cols={9} />
            ) : erro ? (
              <Flex
                role="alert"
                m={5}
                align="center"
                gap={2}
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                p={4}
                fontSize="sm"
                fontWeight="semibold"
                color={{ base: 'red.600', _dark: 'red.400' }}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:circle-alert" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </Flex>
            ) : boletos.length === 0 ? (
              <Flex h="full" align="center" justify="center">
                <EmptyState
                  title="Nenhum boleto encontrado"
                  description="Tente ajustar os filtros ou cadastre um novo boleto."
                  icon={<Icon icon="lucide:barcode" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" whiteSpace="nowrap">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    {['ID', 'Documento', 'Beneficiário', 'Nota fiscal', 'Vencimento', 'Valor', 'Pago', 'Status', 'Ações'].map(
                      (label) => (
                        <Table.ColumnHeader
                          key={label}
                          px={5}
                          py={3.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.muted"
                          textTransform="none"
                        >
                          {label}
                        </Table.ColumnHeader>
                      ),
                    )}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {boletos.map((boleto) => {
                    const palette = statusPalette[boleto.status];
                    return (
                      <Table.Row
                        key={boleto.id}
                        transition="background 0.15s"
                        _hover={{ bg: { base: 'brand.50/40', _dark: 'slate.800/50' } }}
                      >
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.muted"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          #{boleto.id}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary" fontVariantNumeric="tabular-nums">
                            {boleto.numero_documento}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                            {boleto.nosso_numero ? `Nosso nº ${boleto.nosso_numero}` : 'Nosso número não informado'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Text maxW="56" truncate fontSize="sm" fontWeight="semibold" color="fg.primary">
                            {boleto.beneficiario_nome}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                            {boleto.beneficiario_cnpj_cpf || 'Documento não informado'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="sm" borderColor="border.subtle">
                          {boleto.nota_fiscal ? (
                            <>
                              <Text as="span" fontWeight="semibold" color="fg.primary" fontVariantNumeric="tabular-nums">
                                NF {boleto.nota_fiscal.numero}
                              </Text>
                              {boleto.nota_fiscal.serie && (
                                <Text as="span" display="block" fontSize="xs" color="fg.muted">
                                  Série {boleto.nota_fiscal.serie}
                                </Text>
                              )}
                            </>
                          ) : (
                            <Text as="span" color="fg.muted">
                              Avulso
                            </Text>
                          )}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          color="fg.secondary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {new Date(`${boleto.data_vencimento}T00:00:00`).toLocaleDateString('pt-BR')}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          fontWeight="semibold"
                          color="fg.primary"
                          fontVariantNumeric="tabular-nums"
                          borderColor="border.subtle"
                        >
                          {Number(boleto.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </Table.Cell>
                        <Table.Cell
                          px={5}
                          py={3.5}
                          fontSize="sm"
                          fontWeight="semibold"
                          fontVariantNumeric="tabular-nums"
                          color={
                            Number(boleto.valor_pago) > 0
                              ? { base: 'emerald.600', _dark: 'emerald.400' }
                              : 'fg.muted'
                          }
                          borderColor="border.subtle"
                        >
                          {Number(boleto.valor_pago) > 0
                            ? Number(boleto.valor_pago).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                            : '—'}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <Badge
                            colorPalette={palette}
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="semibold"
                            borderWidth="1px"
                            borderColor={{ base: `${palette}.200`, _dark: `${palette}.800` }}
                          >
                            {boleto.status}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                          <HStack gap={1}>
                            <IconButton
                              type="button"
                              onClick={() => setViewing(boleto)}
                              title="Visualizar boleto"
                              aria-label={`Visualizar boleto ${boleto.numero_documento}`}
                              variant="ghost"
                              colorPalette="brand"
                              size="sm"
                              rounded="lg"
                            >
                              <Icon icon="lucide:eye" width={16} height={16} />
                            </IconButton>
                            {boleto.anexo_nome_original && (
                              <IconButton
                                type="button"
                                onClick={() => boletoService.download(boleto.id, boleto.anexo_nome_original!)}
                                title="Baixar boleto"
                                aria-label="Baixar boleto"
                                variant="ghost"
                                colorPalette="brand"
                                size="sm"
                                rounded="lg"
                              >
                                <Icon icon="lucide:paperclip" width={16} height={16} />
                              </IconButton>
                            )}
                            {boleto.comprovante_nome_original && (
                              <IconButton
                                type="button"
                                onClick={() => boletoService.downloadReceipt(boleto.id, boleto.comprovante_nome_original!)}
                                title="Baixar comprovante"
                                aria-label="Baixar comprovante"
                                variant="ghost"
                                colorPalette="emerald"
                                size="sm"
                                rounded="lg"
                              >
                                <Icon icon="lucide:file-check-2" width={16} height={16} />
                              </IconButton>
                            )}
                            {!['PAGO', 'CANCELADO'].includes(boleto.status) && (
                              <Can permission="boleto:atualizar">
                                <IconButton
                                  type="button"
                                  onClick={() => void cancelBoleto(boleto)}
                                  title="Cancelar boleto"
                                  aria-label="Cancelar boleto"
                                  variant="ghost"
                                  colorPalette="amber"
                                  size="sm"
                                  rounded="lg"
                                >
                                  <Icon icon="lucide:ban" width={16} height={16} />
                                </IconButton>
                              </Can>
                            )}
                            {boleto.status === 'CANCELADO' && (
                              <Can permission="boleto:excluir">
                                <IconButton
                                  type="button"
                                  onClick={() => void deleteBoleto(boleto)}
                                  title="Excluir boleto"
                                  aria-label="Excluir boleto"
                                  variant="ghost"
                                  colorPalette="red"
                                  size="sm"
                                  rounded="lg"
                                >
                                  <Icon icon="lucide:trash-2" width={16} height={16} />
                                </IconButton>
                              </Can>
                            )}
                          </HStack>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && (
            <Box
              mt="auto"
              flexShrink={0}
              borderTopWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              px={5}
              py={3.5}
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
