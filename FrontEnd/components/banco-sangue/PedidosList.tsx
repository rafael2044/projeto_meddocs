'use client';

import React, { useState, useEffect } from 'react';
import {
  Badge,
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

  const getStatusBadge = (status: StatusPedido) => {
    const configs: Record<StatusPedido, 'amber' | 'blue' | 'emerald' | 'slate'> = {
      PENDENTE: 'amber',
      PARCIALMENTE_ATENDIDO: 'blue',
      ATENDIDO: 'emerald',
      CANCELADO: 'slate',
    };
    return (
      <Badge
        colorPalette={configs[status]}
        variant="subtle"
        px={2.5}
        py={0.5}
        rounded="full"
        fontSize="xs"
        fontWeight="semibold"
        borderWidth="1px"
      >
        {status.replace(/_/g, ' ')}
      </Badge>
    );
  };

  return (
    <Flex direction="column" flex={1} minH={0} gap={4}>
      {/* BARRA DE FILTROS E AÇÃO */}
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        p={4}
        shadow="xs"
        flexShrink={0}
        direction={{ base: 'column', md: 'row' }}
        align={{ md: 'flex-end' }}
        justify="space-between"
        gap={3}
      >
        <Box w="full" maxW={{ sm: 'xs' }}>
          <chakra.label
            display="block"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            mb={1.5}
          >
            Status do Pedido
          </chakra.label>
          <Box position="relative">
            <Box
              position="absolute"
              left={3.5}
              top="50%"
              transform="translateY(-50%)"
              pointerEvents="none"
              color="fg.muted"
              zIndex={1}
            >
              <Icon icon="lucide:activity" width={16} height={16} />
            </Box>
            {(() => {
              const _col1 = createListCollection({ items: [{ value: '', label: "Todos Status" }, { value: "PENDENTE", label: "Pendente" }, { value: "PARCIALMENTE_ATENDIDO", label: "Parcial" }, { value: "ATENDIDO", label: "Atendido" }, { value: "CANCELADO", label: "Cancelado" }] });
              return (
                <Select.Root collection={_col1} value={[String((statusFiltro || '') ?? '')]} onValueChange={(details) => setStatusFiltro(((details.value[0] ?? '') || undefined) as any)} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger pl={10} pr={8} py={2} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.5)' }} color="fg.primary">
                      <Select.ValueText placeholder="Todos Status" truncate />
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
          </Box>
        </Box>

        <Can permission="banco_sangue:pedido:criar">
          <Button
            type="button"
            onClick={() => setIsNovoPedidoModalOpen(true)}
            colorPalette="blue"
            size="sm"
            px={4}
            py={2.5}
            h="auto"
            bg="blue.600"
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="sm"
            _hover={{ bg: 'blue.700' }}
            gap={2}
          >
            <Icon icon="lucide:plus" width={16} height={16} />
            Novo Pedido
          </Button>
        </Can>
      </Flex>

      {/* CARD DA TABELA */}
      <Flex
        flex={1}
        minH={0}
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xs"
        direction="column"
        overflow="hidden"
      >
        <Box flex={1} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <TableSkeleton rows={8} cols={7} />
          ) : pedidos.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={6}>
              <EmptyState
                title="Nenhum pedido encontrado"
                description="Não há solicitações de sangue com os filtros selecionados."
                icon={<Icon icon="lucide:clipboard-list" width={28} height={28} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" interactive>
              <Table.Header
                position="sticky"
                top={0}
                zIndex={10}
                bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                backdropFilter="blur(4px)"
              >
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  <Table.ColumnHeader w={10} px={5} py={3.5} />
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Cód. Pedido
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Paciente
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Itens
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Data Pedido
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Status
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="center">
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {pedidos.map(pedido => {
                  const isExpanded = expandedPedidoId === pedido.id;
                  return (
                    <React.Fragment key={pedido.id}>
                      <Table.Row
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        bg={isExpanded ? { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' } : undefined}
                        _hover={{ bg: { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                      >
                        <Table.Cell px={5} py={3.5}>
                          <IconButton
                            type="button"
                            onClick={() => setExpandedPedidoId(isExpanded ? null : pedido.id)}
                            variant="ghost"
                            size="xs"
                            rounded="lg"
                            color="fg.muted"
                            _hover={{ bg: { base: 'rgba(226, 232, 240, 0.7)', _dark: 'slate.700' } }}
                            aria-label={isExpanded ? 'Recolher itens do pedido' : 'Expandir itens do pedido'}
                          >
                            {isExpanded ? (
                              <Icon icon="lucide:chevron-up" width={16} height={16} />
                            ) : (
                              <Icon icon="lucide:chevron-down" width={16} height={16} />
                            )}
                          </IconButton>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          <Flex direction="column">
                            <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                              {pedido.codigo_pedido}
                            </Text>
                            <Text fontSize="xs" color="fg.muted">
                              Internação #{pedido.internacao_id}
                            </Text>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          <Flex direction="column">
                            <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                              {pedido.internacao?.paciente?.nome || 'Paciente não identificado'}
                            </Text>
                            <HStack gap={2} mt={0.5} fontSize="xs" color="fg.muted">
                              <Text>Pront: {pedido.internacao?.paciente?.numero_prontuario || 'N/I'}</Text>
                              <Box w={1} h={1} rounded="full" bg="border.subtle" />
                              <HStack gap={1} fontWeight="semibold" color={{ base: 'red.600', _dark: 'red.400' }}>
                                <Icon icon="lucide:droplet" width={12} height={12} />
                                <Text>{pedido.tipo_sanguineo_paciente}</Text>
                              </HStack>
                            </HStack>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                            {pedido.itens.length} tipo(s)
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.muted">
                          {new Date(pedido.data_pedido).toLocaleString()}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          {getStatusBadge(pedido.status)}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="center">
                          <HStack justify="center" gap={1}>
                            {(pedido.status === 'PENDENTE' || pedido.status === 'PARCIALMENTE_ATENDIDO') && (
                              <Can permission="banco_sangue:pedido:atender">
                                <IconButton
                                  type="button"
                                  onClick={() => handleAtender(pedido)}
                                  variant="ghost"
                                  size="sm"
                                  rounded="xl"
                                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                                  _hover={{ bg: { base: 'emerald.100', _dark: 'rgba(6, 78, 59, 0.3)' } }}
                                  title="Atender Pedido"
                                  aria-label="Atender Pedido"
                                >
                                  <Icon icon="lucide:check-circle" width={16} height={16} />
                                </IconButton>
                              </Can>
                            )}
                            {pedido.status === 'PENDENTE' && (
                              <Can permission="banco_sangue:pedido:cancelar">
                                <IconButton
                                  type="button"
                                  onClick={() => handleCancel(pedido.id)}
                                  variant="ghost"
                                  size="sm"
                                  rounded="xl"
                                  color={{ base: 'red.600', _dark: 'red.400' }}
                                  _hover={{ bg: { base: 'red.100', _dark: 'rgba(127, 29, 29, 0.3)' } }}
                                  title="Cancelar Pedido"
                                  aria-label="Cancelar Pedido"
                                >
                                  <Icon icon="lucide:x-circle" width={16} height={16} />
                                </IconButton>
                              </Can>
                            )}
                          </HStack>
                        </Table.Cell>
                      </Table.Row>
                      {isExpanded && (
                        <Table.Row bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(15, 23, 42, 0.4)' }}>
                          <Table.Cell colSpan={7} px={10} py={4}>
                            <Stack gap={3}>
                              <Heading as="h4" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                                Itens do Pedido
                              </Heading>
                              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                                {pedido.itens.map(item => (
                                  <Flex
                                    key={item.id}
                                    align="center"
                                    justify="space-between"
                                    p={3.5}
                                    bg="bg.surface"
                                    borderWidth="1px"
                                    borderColor="border.subtle"
                                    rounded="xl"
                                    shadow="xs"
                                  >
                                    <HStack gap={3}>
                                      <Flex
                                        p={2}
                                        bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                                        rounded="lg"
                                        color={{ base: 'red.600', _dark: 'red.400' }}
                                      >
                                        <Icon icon="lucide:droplet" width={16} height={16} />
                                      </Flex>
                                      <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                                        {item.hemocomponente?.descricao || 'N/A'}
                                      </Text>
                                    </HStack>
                                    <HStack gap={4}>
                                      <Flex direction="column" align="flex-end">
                                        <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                                          Solicitado
                                        </Text>
                                        <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                                          {item.quantidade_solicitada} un
                                        </Text>
                                      </Flex>
                                      <Flex direction="column" align="flex-end">
                                        <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                                          Atendido
                                        </Text>
                                        <Text
                                          fontSize="xs"
                                          fontWeight="bold"
                                          color={
                                            item.quantidade_atendida >= item.quantidade_solicitada
                                              ? { base: 'emerald.600', _dark: 'emerald.400' }
                                              : { base: 'amber.600', _dark: 'amber.400' }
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
                                <Box
                                  p={3.5}
                                  bg={{ base: 'rgba(239, 246, 255, 0.6)', _dark: 'rgba(23, 37, 84, 0.2)' }}
                                  borderWidth="1px"
                                  borderColor={{ base: 'blue.200', _dark: 'rgba(30, 58, 138, 0.4)' }}
                                  rounded="xl"
                                >
                                  <Text
                                    fontSize="xs"
                                    fontWeight="semibold"
                                    color={{ base: 'blue.700', _dark: 'blue.400' }}
                                    mb={1}
                                  >
                                    Observação do Médico
                                  </Text>
                                  <Text fontSize="xs" color="fg.secondary">
                                    {pedido.observacao}
                                  </Text>
                                </Box>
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

        {!loading && pedidos.length > 0 && (
          <Box
            px={5}
            py={3.5}
            bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            mt="auto"
          >
            <Pagination
              paginaAtual={pagina}
              totalPaginas={totalPaginas}
              totalRegistros={totalRegistros}
              onPageChange={setPagina}
            />
          </Box>
        )}
      </Flex>

      <NovoPedidoModal isOpen={isNovoPedidoModalOpen} onClose={() => setIsNovoPedidoModalOpen(false)} onSuccess={carregarPedidos} />
      <AtenderPedidoModal isOpen={isAtenderModalOpen} onClose={() => setIsAtenderModalOpen(false)} onSuccess={carregarPedidos} pedido={pedidoSelecionado} />
    </Flex>
  );
}
