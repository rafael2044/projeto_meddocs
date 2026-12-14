"use client";

import { useState, useEffect, useMemo } from "react";
import {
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
} from "@chakra-ui/react";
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

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: "", label: "Todos Status" },
          { value: "DISPONIVEL", label: "Disponível" },
          { value: "RESERVADA", label: "Reservada" },
          { value: "UTILIZADA", label: "Utilizada" },
          { value: "DESCARTADA", label: "Descartada" },
        ],
      }),
    [],
  );

  const tipoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: "", label: "Todos Tipos" },
          ...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((t) => ({
            value: t,
            label: t,
          })),
        ],
      }),
    [],
  );

  const resumo = useMemo(() => {
    const disponiveis = bolsas.filter((b) => b.status === "DISPONIVEL").length;
    const reservadas = bolsas.filter((b) => b.status === "RESERVADA").length;
    const volumeTotal = bolsas.reduce((acc, b) => acc + (Number(b.volume_ml) || 0), 0);
    return { disponiveis, reservadas, volumeTotal };
  }, [bolsas]);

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

  const swissBorder = "border.subtle";
  const swissBorderStrong = "border.strong";
  const swissSurface = "bg.surface";
  const swissSubtle = "bg.subtle";
  const swissHover = { base: "brand.50/40", _dark: "whiteAlpha.50" };
  const swissActiveBg = { base: "brand.50/70", _dark: "brand.950/35" };
  const swissFgPrimary = "fg.primary";
  const swissFgSecondary = "fg.secondary";
  const swissFgMuted = "fg.muted";
  const swissInk = { base: "brand.600", _dark: "brand.500" };
  const swissInkHover = { base: "brand.700", _dark: "brand.400" };
  const swissAccent = { base: "brand.600", _dark: "brand.400" };
  const swissDanger = { base: "rose.600", _dark: "rose.400" };

  const getStatusStyle = (status: StatusBolsa) => {
    switch (status) {
      case "DISPONIVEL":
        return {
          dot: "#10B981",
          color: { base: "emerald.700", _dark: "emerald.400" },
          label: "DISPONÍVEL",
        };
      case "RESERVADA":
        return {
          dot: "#F59E0B",
          color: { base: "amber.700", _dark: "amber.400" },
          label: "RESERVADA",
        };
      case "UTILIZADA":
        return {
          dot: "#3B82F6",
          color: swissAccent,
          label: "UTILIZADA",
        };
      case "DESCARTADA":
      default:
        return {
          dot: "#E11D48",
          color: swissDanger,
          label: "DESCARTADA",
        };
    }
  };

  const kpis: {
    id: string;
    label: string;
    valor: string;
    nota: string;
    filterValue?: StatusBolsa | null;
  }[] = [
    {
      id: "total",
      label: "01 / TOTAL",
      valor: String(totalRegistros).padStart(2, "0"),
      nota: "Registros no filtro",
      filterValue: null,
    },
    {
      id: "disponiveis",
      label: "02 / DISPONÍVEIS",
      valor: String(resumo.disponiveis).padStart(2, "0"),
      nota: "Nesta página",
      filterValue: "DISPONIVEL",
    },
    {
      id: "reservadas",
      label: "03 / RESERVADAS",
      valor: String(resumo.reservadas).padStart(2, "0"),
      nota: "Nesta página",
      filterValue: "RESERVADA",
    },
    {
      id: "volume",
      label: "04 / VOLUME",
      valor: String(resumo.volumeTotal).padStart(2, "0"),
      nota: "mL nesta página",
    },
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
          const clickable = m.filterValue !== undefined;
          const active =
            (m.filterValue === null && statusFiltro === undefined) ||
            (m.filterValue !== undefined && m.filterValue !== null && statusFiltro === m.filterValue);

          if (!clickable) {
            return (
              <Box
                key={m.id}
                px={{ base: 4, md: 6 }}
                py={3.5}
                borderRightWidth={{ base: idx % 2 === 0 ? "1px" : "0px", md: idx < 3 ? "1px" : "0px" }}
                borderBottomWidth={{ base: idx < 2 ? "1px" : "0px", md: "0px" }}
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
                  style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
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
              onClick={() => setStatusFiltro(m.filterValue ?? undefined)}
              textAlign="left"
              px={{ base: 4, md: 6 }}
              py={3.5}
              bg={active ? swissActiveBg : "transparent"}
              borderRightWidth={{ base: idx % 2 === 0 ? "1px" : "0px", md: idx < 3 ? "1px" : "0px" }}
              borderBottomWidth={{ base: idx < 2 ? "1px" : "0px", md: "0px" }}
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
                style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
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
        <HStack gap={2.5} flexWrap="wrap">
          <Box w={{ base: "full", sm: "190px" }}>
            <Select.Root
              collection={statusCollection}
              value={[String(statusFiltro || "")]}
              onValueChange={(details) =>
                setStatusFiltro(((details.value[0] ?? "") || undefined) as StatusBolsa | undefined)
              }
              size="sm"
              positioning={{ sameWidth: false, placement: "bottom-start", gutter: 4 }}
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
                          bg: { base: "brand.50", _dark: "brand.900/45" },
                          color: { base: "brand.700", _dark: "brand.200" },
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

          <Box w={{ base: "full", sm: "160px" }}>
            <Select.Root
              collection={tipoCollection}
              value={[String(tipoSanguineoFiltro || "")]}
              onValueChange={(details) =>
                setTipoSanguineoFiltro(
                  ((details.value[0] ?? "") || undefined) as TipoSanguineo | undefined,
                )
              }
              size="sm"
              positioning={{ sameWidth: false, placement: "bottom-start", gutter: 4 }}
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
                  <Select.ValueText placeholder="Todos Tipos" truncate />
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
                    {tipoCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="sm"
                        px={2.5}
                        py={2}
                        fontSize="xs"
                        cursor="pointer"
                        _highlighted={{
                          bg: { base: "brand.50", _dark: "brand.900/45" },
                          color: { base: "brand.700", _dark: "brand.200" },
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
        </HStack>

        <HStack gap={2.5} flexWrap="wrap">
          <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
            {bolsas.length} exibidas
          </Text>
          <IconButton
            type="button"
            aria-label="Atualizar bolsas"
            title="Atualizar bolsas"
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
            onClick={carregarBolsas}
          >
            <Box display="inline-flex" animation={loading ? "spin 1s linear infinite" : undefined}>
              <Icon icon="lucide:refresh-cw" width={14} height={14} />
            </Box>
          </IconButton>

          <Can permission="banco_sangue:bolsa:criar">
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
              onClick={() => setIsNovaBolsaModalOpen(true)}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Nova Bolsa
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
        ) : bolsas.length === 0 ? (
          <Flex h="full" align="center" justify="center" p={6}>
            <EmptyState
              title="Nenhuma bolsa encontrada"
              description="Não há bolsas registradas com os filtros selecionados."
              icon={<Icon icon="lucide:droplet" width={26} height={26} />}
            />
          </Flex>
        ) : (
          <Table.Root size="sm" w="full" whiteSpace="nowrap">
            <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
              <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  CÓD. EXTERNO
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  TIPO
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  HEMOCOMPONENTE
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  VOLUME
                </Table.ColumnHeader>
                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                  VALIDADE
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
              {bolsas.map((bolsa) => {
                const st = getStatusStyle(bolsa.status);
                return (
                  <Table.Row
                    key={bolsa.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box w={2} h={2} rounded="full" bg={st.dot} flexShrink={0} />
                        <Text fontSize="xs" fontFamily="mono" fontWeight="700" color={swissFgPrimary}>
                          {bolsa.codigo_externo}
                        </Text>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={1.5} fontSize="xs" fontFamily="mono" fontWeight="700" color={swissDanger}>
                        <Icon icon="lucide:droplet" width={13} height={13} />
                        <Text>{bolsa.tipo_sanguineo}</Text>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5} fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                      {bolsa.hemocomponente?.descricao || "N/A"}
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5} fontSize="xs" fontFamily="mono" color={swissFgSecondary}>
                      {bolsa.volume_ml} mL
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5} fontSize="xs" fontFamily="mono" color={swissFgSecondary}>
                      {new Date(bolsa.data_validade).toLocaleDateString("pt-BR")}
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
                        {bolsa.status === "DISPONIVEL" && (
                          <Can permission="banco_sangue:bolsa:movimentar">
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
                              onClick={() => handleMovimentar(bolsa)}
                            >
                              Movimentar
                            </chakra.button>
                          </Can>
                        )}
                        <chakra.button
                          type="button"
                          fontSize="xs"
                          fontWeight="500"
                          color={swissFgMuted}
                          bg="transparent"
                          border="none"
                          cursor="pointer"
                          _hover={{ color: swissFgPrimary }}
                          onClick={() => handleHistorico(bolsa)}
                        >
                          Histórico
                        </chakra.button>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Root>
        )}
      </Box>

      {/* Paginação Fixa no Rodapé */}
      {!loading && bolsas.length > 0 && (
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
