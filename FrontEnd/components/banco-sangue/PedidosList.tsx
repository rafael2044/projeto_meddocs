'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { PedidoSangue, StatusPedido } from '@/types/internacao/bancoSangue';
import { bancoSangueService } from '@/services/bancoSangueService';
import { NovoPedidoModal } from './NovoPedidoModal';
import { AtenderPedidoModal } from './AtenderPedidoModal';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';

export function PedidosList() {
  const [pedidos, setPedidos] = useState<PedidoSangue[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFiltro, setStatusFiltro] = useState<StatusPedido | undefined>('PENDENTE');
  const [expandedPedidoId, setExpandedPedidoId] = useState<number | null>(null);

  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  const [isNovoPedidoModalOpen, setIsNovoPedidoModalOpen] = useState(false);
  const [isAtenderModalOpen, setIsAtenderModalOpen] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState<PedidoSangue | null>(null);

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos Status' },
          { value: 'PENDENTE', label: 'Pendente' },
          { value: 'PARCIALMENTE_ATENDIDO', label: 'Parcial' },
          { value: 'ATENDIDO', label: 'Atendido' },
          { value: 'CANCELADO', label: 'Cancelado' },
        ],
      }),
    [],
  );

  const resumo = useMemo(() => {
    const pendentes = pedidos.filter((p) => p.status === 'PENDENTE').length;
    const parciais = pedidos.filter((p) => p.status === 'PARCIALMENTE_ATENDIDO').length;
    const atendidos = pedidos.filter((p) => p.status === 'ATENDIDO').length;
    return { pendentes, parciais, atendidos };
  }, [pedidos]);

  useEffect(() => {
    setPagina(1);
  }, [statusFiltro]);

  useEffect(() => {
    carregarPedidos();
  }, [statusFiltro, pagina]);

  async function carregarPedidos() {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const res = await bancoSangueService.listarPedidos(skip, limit, statusFiltro);
      setPedidos(res.dados);
      setTotalPaginas(res.total_paginas || 1);
      setTotalRegistros(res.total || 0);
    } catch (error) {
      console.error('Erro ao carregar pedidos', error);
    } finally {
      setLoading(false);
    }
  }

  const handleAtender = (pedido: PedidoSangue) => {
    setPedidoSelecionado(pedido);
    setIsAtenderModalOpen(true);
  };

  const handleCancel = async (id: number) => {
    if (!confirm('Tem certeza que deseja cancelar este pedido?')) return;
    try {
      await bancoSangueService.atualizarStatusPedido(id, 'CANCELADO');
      toast.success('Pedido cancelado com sucesso!');
      carregarPedidos();
    } catch (error) {
      toast.error('Erro ao cancelar pedido.');
    }
  };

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

  const getStatusStyle = (status: StatusPedido) => {
    switch (status) {
      case 'PENDENTE':
        return {
          dot: '#F59E0B',
          color: { base: 'amber.700', _dark: 'amber.400' },
          label: 'PENDENTE',
        };
      case 'PARCIALMENTE_ATENDIDO':
        return {
          dot: '#3B82F6',
          color: swissAccent,
          label: 'PARCIAL',
        };
      case 'ATENDIDO':
        return {
          dot: '#10B981',
          color: { base: 'emerald.700', _dark: 'emerald.400' },
          label: 'ATENDIDO',
        };
      case 'CANCELADO':
      default:
        return {
          dot: '#94A3B8',
          color: swissFgMuted,
          label: 'CANCELADO',
        };
    }
  };

  const kpis: {
    id: string;
    label: string;
    valor: number;
    nota: string;
    filterValue: StatusPedido | undefined;
  }[] = [
    { id: 'total', label: '01 / TOTAL', valor: totalRegistros, nota: 'Pedidos no filtro', filterValue: undefined },
    { id: 'pendentes', label: '02 / PENDENTES', valor: resumo.pendentes, nota: 'Nesta página', filterValue: 'PENDENTE' },
    { id: 'parciais', label: '03 / PARCIAIS', valor: resumo.parciais, nota: 'Nesta página', filterValue: 'PARCIALMENTE_ATENDIDO' },
    { id: 'atendidos', label: '04 / ATENDIDOS', valor: resumo.atendidos, nota: 'Nesta página', filterValue: 'ATENDIDO' },
  ];

  return (
    <Flex direction="column" flex={1} minH={0}>
      {/* Faixa de Métricas em Grade 1px */}
      <SimpleGrid
        columns={{ base: 2, md: 4 }}
        borderBottomWidth="1px"
        borderColor={swissBorder}
        flexShrink={0}
      >
        {kpis.map((m, idx) => {
          const active = statusFiltro === m.filterValue;
          return (
            <chakra.button
              key={m.id}
              type="button"
              onClick={() => setStatusFiltro(m.filterValue)}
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

      {/* Barra de Filtros e Ação */}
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
        <Box w={{ base: 'full', sm: '210px' }}>
          <Select.Root
            collection={statusCollection}
            value={[String(statusFiltro || '')]}
            onValueChange={(details) =>
              setStatusFiltro(((details.value[0] ?? '') || undefined) as StatusPedido | undefined)
            }
            size="sm"
            positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
          >
            <Select.HiddenSelect />
            <Select.Control>
              <Select.Trigger
                h="36px"
                px={3}
                fontSize="xs"
                fontWeight="600"
                rounded="sm"
                borderColor={swissBorder}
                bg={swissSurface}
                color={swissFgPrimary}
                cursor="pointer"
              >
                <Select.ValueText placeholder="Todos Status" truncate />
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
                  maxH="260px"
                  overflowY="auto"
                  className="custom-scrollbar"
                >
                  {statusCollection.items.map((item) => (
                    <Select.Item
                      key={item.value}
                      item={item}
                      rounded="sm"
                      px={2.5}
                      py={2}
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

        <HStack gap={2.5} flexWrap="wrap">
          <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
            {pedidos.length} exibidos
          </Text>
          <IconButton
            type="button"
            aria-label="Atualizar pedidos"
            title="Atualizar pedidos"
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
            onClick={carregarPedidos}
          >
            <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
              <Icon icon="lucide:refresh-cw" width={14} height={14} />
            </Box>
          </IconButton>

          <Can permission="banco_sangue:pedido:criar">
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
              onClick={() => setIsNovoPedidoModalOpen(true)}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Pedido
            </Button>
          </Can>
        </HStack>
      </Flex>

      {/* Tabela Editorial */}
      <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
        {loading ? (
          <Box p={6}>
            <TableSkeleton rows={8} cols={7} />
          </Box>
        ) : pedidos.length === 0 ? (
          <Flex h="full" align="center" justify="center" p={6}>
            <EmptyState
              title="Nenhum pedido encontrado"
              description="Não há solicitações de sangue com os filtros selecionados."
              icon={<Icon icon="lucide:clipboard-list" width={26} height={26} />}
            />
          </Flex>
        ) : (
          <Table.Root size="sm" w="full" whiteSpace="nowrap">
            <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
              <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                <Table.ColumnHeader w={10} px={4} py={3} />
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  CÓD. PEDIDO
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  PACIENTE
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  ITENS
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  DATA PEDIDO
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  STATUS
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                  AÇÕES
                </Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {pedidos.map((pedido) => {
                const isExpanded = expandedPedidoId === pedido.id;
                const st = getStatusStyle(pedido.status);
                return (
                  <React.Fragment key={pedido.id}>
                    <Table.Row
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      bg={isExpanded ? swissActiveBg : 'transparent'}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: isExpanded ? swissActiveBg : swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <IconButton
                          type="button"
                          onClick={() => setExpandedPedidoId(isExpanded ? null : pedido.id)}
                          variant="ghost"
                          size="xs"
                          rounded="sm"
                          color={swissFgMuted}
                          cursor="pointer"
                          _hover={{ color: swissFgPrimary, bg: swissSubtle }}
                          aria-label={isExpanded ? 'Recolher itens do pedido' : 'Expandir itens do pedido'}
                        >
                          <Icon icon={isExpanded ? 'lucide:chevron-up' : 'lucide:chevron-down'} width={15} height={15} />
                        </IconButton>
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box w={2} h={2} rounded="full" bg={st.dot} flexShrink={0} />
                          <Box>
                            <Text fontSize="xs" fontFamily="mono" fontWeight="700" color={swissFgPrimary}>
                              {pedido.codigo_pedido}
                            </Text>
                            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                              Internação #{pedido.internacao_id}
                            </Text>
                          </Box>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5}>
                        <Box>
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {pedido.internacao?.paciente?.nome || 'Paciente não identificado'}
                          </Text>
                          <HStack gap={2} mt={0.5} fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                            <Text>PRONT {pedido.internacao?.paciente?.numero_prontuario || 'N/I'}</Text>
                            <Text>•</Text>
                            <HStack gap={1} fontWeight="700" color={swissDanger}>
                              <Icon icon="lucide:droplet" width={11} height={11} />
                              <Text>{pedido.tipo_sanguineo_paciente}</Text>
                            </HStack>
                          </HStack>
                        </Box>
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5} fontSize="xs" fontFamily="mono" color={swissFgSecondary}>
                        {pedido.itens.length} tipo(s)
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5} fontSize="xs" fontFamily="mono" color={swissFgSecondary}>
                        {new Date(pedido.data_pedido).toLocaleString('pt-BR')}
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5}>
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={st.color}
                        >
                          {st.label}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={3}>
                          {(pedido.status === 'PENDENTE' || pedido.status === 'PARCIALMENTE_ATENDIDO') && (
                            <Can permission="banco_sangue:pedido:atender">
                              <chakra.button
                                type="button"
                                fontSize="xs"
                                fontWeight="600"
                                color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                                textDecoration="underline"
                                textUnderlineOffset="3px"
                                bg="transparent"
                                border="none"
                                cursor="pointer"
                                onClick={() => handleAtender(pedido)}
                              >
                                Atender
                              </chakra.button>
                            </Can>
                          )}
                          {pedido.status === 'PENDENTE' && (
                            <Can permission="banco_sangue:pedido:cancelar">
                              <chakra.button
                                type="button"
                                fontSize="xs"
                                fontWeight="500"
                                color={swissDanger}
                                bg="transparent"
                                border="none"
                                cursor="pointer"
                                _hover={{ opacity: 0.8 }}
                                onClick={() => handleCancel(pedido.id)}
                              >
                                Cancelar
                              </chakra.button>
                            </Can>
                          )}
                        </HStack>
                      </Table.Cell>
                    </Table.Row>

                    {isExpanded && (
                      <Table.Row bg={swissSubtle} borderBottomWidth="1px" borderColor={swissBorder}>
                        <Table.Cell colSpan={7} px={{ base: 5, md: 10 }} py={4} whiteSpace="normal">
                          <Stack gap={3}>
                            <Heading
                              as="h4"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.12em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                            >
                              Itens do Pedido
                            </Heading>
                            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
                              {pedido.itens.map((item) => (
                                <Flex
                                  key={item.id}
                                  align="center"
                                  justify="space-between"
                                  p={3}
                                  bg={swissSurface}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  rounded="sm"
                                >
                                  <HStack gap={2.5}>
                                    <Box color={swissDanger} display="inline-flex">
                                      <Icon icon="lucide:droplet" width={14} height={14} />
                                    </Box>
                                    <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                                      {item.hemocomponente?.descricao || 'N/A'}
                                    </Text>
                                  </HStack>
                                  <HStack gap={4}>
                                    <Flex direction="column" align="flex-end">
                                      <Text fontSize="10px" fontFamily="mono" color={swissFgMuted}>
                                        SOLICITADO
                                      </Text>
                                      <Text fontSize="xs" fontFamily="mono" fontWeight="700" color={swissFgPrimary}>
                                        {item.quantidade_solicitada} un
                                      </Text>
                                    </Flex>
                                    <Flex direction="column" align="flex-end">
                                      <Text fontSize="10px" fontFamily="mono" color={swissFgMuted}>
                                        ATENDIDO
                                      </Text>
                                      <Text
                                        fontSize="xs"
                                        fontFamily="mono"
                                        fontWeight="700"
                                        color={
                                          item.quantidade_atendida >= item.quantidade_solicitada
                                            ? { base: 'emerald.700', _dark: 'emerald.400' }
                                            : { base: 'amber.700', _dark: 'amber.400' }
                                        }
                                      >
                                        {item.quantidade_atendida} un
                                      </Text>
                                    </Flex>
                                  </HStack>
                                </Flex>
                              ))}
                            </SimpleGrid>

                            {pedido.observacao && (
                              <Flex
                                gap={3}
                                p={3}
                                bg={swissSurface}
                                borderWidth="1px"
                                borderColor={swissBorder}
                                rounded="sm"
                              >
                                <Box w="3px" bg={swissAccent} flexShrink={0} />
                                <Box>
                                  <Text
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    letterSpacing="0.1em"
                                    textTransform="uppercase"
                                    color={swissAccent}
                                    mb={0.5}
                                  >
                                    Observação do Médico
                                  </Text>
                                  <Text fontSize="xs" color={swissFgSecondary}>
                                    {pedido.observacao}
                                  </Text>
                                </Box>
                              </Flex>
                            )}
                          </Stack>
                        </Table.Cell>
                      </Table.Row>
                    )}
                  </React.Fragment>
                );
              })}
            </Table.Body>
          </Table.Root>
        )}
      </Box>

      {/* Paginação Fixa no Rodapé */}
      {!loading && pedidos.length > 0 && (
        <Box
          px={{ base: 5, md: 7 }}
          py={3}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          <Pagination
            paginaAtual={pagina}
            totalPaginas={totalPaginas}
            totalRegistros={totalRegistros}
            onPageChange={setPagina}
          />
        </Box>
      )}

      <NovoPedidoModal
        isOpen={isNovoPedidoModalOpen}
        onClose={() => setIsNovoPedidoModalOpen(false)}
        onSuccess={carregarPedidos}
      />
      <AtenderPedidoModal
        isOpen={isAtenderModalOpen}
        onClose={() => setIsAtenderModalOpen(false)}
        onSuccess={carregarPedidos}
        pedido={pedidoSelecionado}
      />
    </Flex>
  );
}
