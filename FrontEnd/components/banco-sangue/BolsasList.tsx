"use client";

import { useState, useEffect } from "react";
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  HStack,
  IconButton,
  SimpleGrid,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { BolsaSangue, StatusBolsa, TipoSanguineo } from "@/types/internacao/bancoSangue";
import { bancoSangueService } from "@/services/bancoSangueService";
import { NovaBolsaModal } from "./NovaBolsaModal";
import { MovimentarBolsaModal } from "./MovimentarBolsaModal";
import { BolsaHistoricoModal } from "./BolsaHistoricoModal";
import { TableSkeleton, EmptyState } from "@/components/Skeleton";
import { Can } from "@/components/Can";
import { Pagination } from "@/components/Pagination";
import { Icon } from "@iconify/react";

export function BolsasList() {
  const [bolsas, setBolsas] = useState<BolsaSangue[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFiltro, setStatusFiltro] = useState<StatusBolsa | undefined>(
    "DISPONIVEL",
  );
  const [tipoSanguineoFiltro, setTipoSanguineoFiltro] = useState<
    TipoSanguineo | undefined
  >(undefined);

  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 15;

  const [isNovaBolsaModalOpen, setIsNovaBolsaModalOpen] = useState(false);
  const [isMovimentarModalOpen, setIsMovimentarModalOpen] = useState(false);
  const [isHistoricoModalOpen, setIsHistoricoModalOpen] = useState(false);
  const [bolsaSelecionada, setBolsaSelecionada] = useState<BolsaSangue | null>(
    null,
  );

  useEffect(() => {
    setPagina(1);
  }, [statusFiltro, tipoSanguineoFiltro]);

  useEffect(() => {
    carregarBolsas();
  }, [statusFiltro, tipoSanguineoFiltro, pagina]);

  async function carregarBolsas() {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const res = await bancoSangueService.listarBolsas(
        skip,
        limit,
        statusFiltro,
        tipoSanguineoFiltro,
      );
      setBolsas(res.dados);
      setTotalPaginas(res.total_paginas || 1);
      setTotalRegistros(res.total || 0);
    } catch (error) {
      console.error("Erro ao carregar bolsas", error);
    } finally {
      setLoading(false);
    }
  }

  const handleMovimentar = (bolsa: BolsaSangue) => {
    setBolsaSelecionada(bolsa);
    setIsMovimentarModalOpen(true);
  };

  const handleHistorico = (bolsa: BolsaSangue) => {
    setBolsaSelecionada(bolsa);
    setIsHistoricoModalOpen(true);
  };

  const getStatusBadge = (status: StatusBolsa) => {
    const configs: Record<StatusBolsa, "emerald" | "blue" | "rose" | "amber"> =
      {
        DISPONIVEL: "emerald",
        UTILIZADA: "blue",
        DESCARTADA: "rose",
        RESERVADA: "amber",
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
        {status}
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
        direction={{ base: "column", md: "row" }}
        align={{ md: "flex-end" }}
        justify="space-between"
        gap={3}
      >
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3} flex={1} maxW="xl">
          <Box>
            <chakra.label
              display="block"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              mb={1.5}
            >
              Status da Bolsa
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
                const _col1 = createListCollection({ items: [{ value: '', label: "Todos Status" }, { value: "DISPONIVEL", label: "Disponível" }, { value: "RESERVADA", label: "Reservada" }, { value: "UTILIZADA", label: "Utilizada" }, { value: "DESCARTADA", label: "Descartada" }] });
                return (
                  <Select.Root collection={_col1} value={[String((statusFiltro || "") ?? '')]} onValueChange={(details) => setStatusFiltro(((details.value[0] ?? '') || undefined) as any)} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger pl={10} pr={8} py={2} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg={{ base: "rgba(248, 250, 252, 0.5)", _dark: "rgba(2, 6, 23, 0.5)" }} color="fg.primary">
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

          <Box>
            <chakra.label
              display="block"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              mb={1.5}
            >
              Tipo Sanguíneo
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
                <Icon icon="lucide:droplet" width={16} height={16} />
              </Box>
              {(() => {
                const _col2 = createListCollection({ items: [{ value: '', label: "Todos Tipos" }, ...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((t) => ({ value: String(t), label: String(t) }))] });
                return (
                  <Select.Root collection={_col2} value={[String((tipoSanguineoFiltro || "") ?? '')]} onValueChange={(details) => setTipoSanguineoFiltro(((details.value[0] ?? '') || undefined) as any)} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger pl={10} pr={8} py={2} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg={{ base: "rgba(248, 250, 252, 0.5)", _dark: "rgba(2, 6, 23, 0.5)" }} color="fg.primary">
                        <Select.ValueText placeholder="Todos Tipos" truncate />
                      </Select.Trigger>
                      <Select.IndicatorGroup>
                        <Select.Indicator />
                      </Select.IndicatorGroup>
                    </Select.Control>
                    <Portal>
                      <Select.Positioner zIndex={2000}>
                        <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                          {_col2.items.map((item) => (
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
        </SimpleGrid>

        <Can permission="banco_sangue:bolsa:criar">
          <Button
            type="button"
            onClick={() => setIsNovaBolsaModalOpen(true)}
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
            _hover={{ bg: "blue.700" }}
            gap={2}
          >
            <Icon icon="lucide:plus" width={16} height={16} />
            Nova Bolsa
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
          ) : bolsas.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={6}>
              <EmptyState
                title="Nenhuma bolsa encontrada"
                description="Não há bolsas registradas com os filtros selecionados."
                icon={<Icon icon="lucide:droplet" width={28} height={28} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" interactive whiteSpace="nowrap">
              <Table.Header
                position="sticky"
                top={0}
                zIndex={10}
                bg={{ base: "rgba(248, 250, 252, 0.95)", _dark: "rgba(2, 6, 23, 0.9)" }}
                backdropFilter="blur(4px)"
              >
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Cód. Externo
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Tipo
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Hemocomponente
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Volume
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Validade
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
                {bolsas.map((bolsa) => (
                  <Table.Row
                    key={bolsa.id}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    _hover={{ bg: { base: "rgba(248, 250, 252, 0.8)", _dark: "rgba(30, 41, 59, 0.4)" } }}
                  >
                    <Table.Cell px={5} py={3.5} fontSize="sm" fontWeight="bold" color="fg.primary">
                      {bolsa.codigo_externo}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      <HStack gap={1.5} fontSize="sm" fontWeight="bold" color={{ base: "red.600", _dark: "red.400" }}>
                        <Icon icon="lucide:droplet" width={14} height={14} />
                        <Text>{bolsa.tipo_sanguineo}</Text>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="medium" color="fg.secondary">
                      {bolsa.hemocomponente?.descricao || "N/A"}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.primary">
                      {bolsa.volume_ml} ml
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      <HStack gap={1.5} fontSize="xs" color="fg.muted">
                        <Icon icon="lucide:calendar" width={14} height={14} />
                        <Text>{new Date(bolsa.data_validade).toLocaleDateString()}</Text>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      {getStatusBadge(bolsa.status)}
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} textAlign="center">
                      <HStack justify="center" gap={1}>
                        {bolsa.status === "DISPONIVEL" && (
                          <Can permission="banco_sangue:bolsa:movimentar">
                            <IconButton
                              type="button"
                              onClick={() => handleMovimentar(bolsa)}
                              variant="ghost"
                              size="sm"
                              rounded="xl"
                              color={{ base: "blue.600", _dark: "blue.400" }}
                              _hover={{ bg: { base: "blue.100", _dark: "rgba(30, 58, 138, 0.3)" } }}
                              title="Movimentar Bolsa"
                              aria-label="Movimentar Bolsa"
                            >
                              <Icon icon="lucide:arrow-right-left" width={16} height={16} />
                            </IconButton>
                          </Can>
                        )}
                        <IconButton
                          type="button"
                          onClick={() => handleHistorico(bolsa)}
                          variant="ghost"
                          size="sm"
                          rounded="xl"
                          color="fg.muted"
                          _hover={{ bg: { base: "slate.100", _dark: "slate.800" } }}
                          title="Rastreabilidade Clínica"
                          aria-label="Rastreabilidade Clínica"
                        >
                          <Icon icon="lucide:history" width={16} height={16} />
                        </IconButton>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {!loading && bolsas.length > 0 && (
          <Box
            px={5}
            py={3.5}
            bg={{ base: "rgba(248, 250, 252, 0.6)", _dark: "rgba(2, 6, 23, 0.4)" }}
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

      <NovaBolsaModal
        isOpen={isNovaBolsaModalOpen}
        onClose={() => setIsNovaBolsaModalOpen(false)}
        onSuccess={carregarBolsas}
      />
      <MovimentarBolsaModal
        isOpen={isMovimentarModalOpen}
        onClose={() => setIsMovimentarModalOpen(false)}
        onSuccess={carregarBolsas}
        bolsa={bolsaSelecionada}
      />
      <BolsaHistoricoModal
        isOpen={isHistoricoModalOpen}
        onClose={() => setIsHistoricoModalOpen(false)}
        bolsa={bolsaSelecionada}
      />
    </Flex>
  );
}
