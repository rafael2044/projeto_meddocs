"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Icon } from "@iconify/react";
import {
  Badge,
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
} from "@chakra-ui/react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { TriagemModal } from "@/components/atendimento/TriagemFormModal";
import { Can } from "@/components/Can";
import { Pagination } from "@/components/Pagination";
import { useFilaTriagem } from "./useFilaTriagem";
import { CardSkeleton, EmptyState } from "@/components/Skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { notificarPainelAtendimento } from "@/utils/painelChamada";
import { Atendimento } from "@/types/assistencial/atendimento";
import { SeletorSalaEstacao } from "@/components/salas/SeletorSalaEstacao";
import { SortableColumnHeader, sortClientRows, useTableSort } from "@/components/SortableColumnHeader";

type FiltroOrigem = "TODOS" | "AGENDADO" | "AVULSO";

export default function FilaTriagemPage() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [salaTriagem, setSalaTriagem] = useState("");
  const [buscaNome, setBuscaNome] = useState("");
  const [filtroOrigem, setFiltroOrigem] = useState<FiltroOrigem>("TODOS");
  const { ordering, toggleSort } = useTableSort();
  const { user } = useAuth();

  const {
    fila,
    loading,
    erro,
    dataFila,
    setDataFila,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    exibirTriagemModal,
    setExibirTriagemModal,
    atendimentoSelecionado,
    setAtendimentoSelecionado,
    iniciarTriagem,
    carregarFila,
  } = useFilaTriagem();

  const chamarPacienteNoPainel = (atendimento: Atendimento) => {
    const local = salaTriagem.trim();
    if (!local) {
      toast.error("Cadastre ou selecione uma sala de triagem antes de chamar.");
      return;
    }
    const nomePaciente = atendimento?.paciente?.nome || "Paciente";
    notificarPainelAtendimento({
      nome: nomePaciente,
      consultorio: local,
      medico: user?.nome || "TRIAGEM",
      especialidade: atendimento?.especialidade?.nome || "TRIAGEM",
    });
    toast.success(`Paciente ${nomePaciente} chamado para ${local.toUpperCase()}`);
  };

  const resumo = useMemo(() => {
    const avulsos = fila.filter((a) => !a.agendamento_id).length;
    const agendados = fila.length - avulsos;
    return { agendados, avulsos };
  }, [fila]);

  const filaVisivel = useMemo(() => {
    const filtrados = fila.filter((a) => {
      const matchNome = (a.paciente?.nome || "").toLowerCase().includes(buscaNome.toLowerCase());
      const isAvulso = !a.agendamento_id;
      const matchOrigem =
        filtroOrigem === "TODOS" ||
        (filtroOrigem === "AVULSO" ? isAvulso : !isAvulso);
      return matchNome && matchOrigem;
    });
    return sortClientRows(filtrados, ordering);
  }, [fila, buscaNome, filtroOrigem, ordering]);

  const obterIniciais = (nome?: string) => {
    if (!nome) return "P";
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  return (
    <ProtectedRoute permission="atendimento:triagem:pagina">
      <Flex
        as="main"
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        bg="bg.surface"
        color="fg.primary"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="md"
        overflow="hidden"
        style={{ fontFamily: "var(--font-public-sans), system-ui, sans-serif" }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          direction={{ base: "column", lg: "row" }}
          align={{ base: "stretch", lg: "flex-end" }}
          justify="space-between"
          gap={4}
          flexShrink={0}
        >
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: "brand.600", _dark: "brand.400" }}
              mb={1}
            >
              ENFERMAGEM & CLASSIFICAÇÃO • MEDDOCS
            </Text>
            <HStack gap={3} align="baseline" flexWrap="wrap">
              <Heading
                as="h1"
                fontSize={{ base: "2xl", md: "3xl" }}
                fontWeight="700"
                letterSpacing="-0.02em"
                lineHeight={1.15}
                color="fg.primary"
                style={{ fontFamily: "var(--font-libre-bodoni), Georgia, serif" }}
              >
                Fila de Triagem
              </Heading>
              {!loading && !erro && (
                <Badge
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  fontVariantNumeric="tabular-nums"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  bg={{ base: "brand.50", _dark: "brand.950/50" }}
                  color={{ base: "brand.700", _dark: "brand.300" }}
                  borderWidth="1px"
                  borderColor={{ base: "brand.200", _dark: "brand.800" }}
                >
                  {totalRegistros} aguardando
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color="fg.muted" mt={1}>
              Aferição de sinais vitais e classificação de risco de enfermagem
            </Text>
          </Box>

          <HStack gap={2} flexWrap="wrap" justify={{ base: "flex-start", lg: "flex-end" }}>
            <SeletorSalaEstacao
              chaveEstacao="estacao_meddocs_sala_triagem"
              tipoPadrao="TRIAGEM"
              placeholder="Sala de triagem..."
              onSalaChange={setSalaTriagem}
            />
          </HStack>
        </Flex>

        {/* Faixa de KPIs — 3 colunas com divisórias de 1px */}
        <SimpleGrid
          columns={{ base: 1, sm: 3 }}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          flexShrink={0}
        >
          {[
            {
              id: "TODOS" as const,
              codigo: "01 / AGUARDANDO TRIAGEM",
              nota: "Total na data selecionada",
              valor: totalRegistros,
            },
            {
              id: "AGENDADO" as const,
              codigo: "02 / AGENDADOS (PÁGINA)",
              nota: "Consultas previamente marcadas",
              valor: resumo.agendados,
            },
            {
              id: "AVULSO" as const,
              codigo: "03 / DEMANDA ESPONTÂNEA",
              nota: "Atendimentos avulsos",
              valor: resumo.avulsos,
            },
          ].map((card, index) => {
            const ativo = filtroOrigem === card.id;
            return (
              <chakra.button
                key={card.id}
                type="button"
                onClick={() => setFiltroOrigem(card.id)}
                textAlign="left"
                position="relative"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={ativo ? { base: "brand.50/70", _dark: "brand.950/35" } : "bg.surface"}
                borderRightWidth={{ base: "0", sm: index < 2 ? "1px" : "0" }}
                borderBottomWidth={{ base: index < 2 ? "1px" : "0", sm: "0" }}
                borderColor="border.subtle"
                cursor="pointer"
                transition="background 0.15s ease"
                _hover={{
                  bg: ativo
                    ? { base: "brand.50/70", _dark: "brand.950/35" }
                    : { base: "brand.50/40", _dark: "whiteAlpha.50" },
                }}
              >
                {ativo && (
                  <Box
                    position="absolute"
                    left={0}
                    right={0}
                    bottom={0}
                    h="2px"
                    bg={{ base: "brand.600", _dark: "brand.400" }}
                  />
                )}
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={ativo ? { base: "brand.600", _dark: "brand.400" } : "fg.muted"}
                  truncate
                >
                  {card.codigo}
                </Text>
                <Text
                  fontSize="2xl"
                  fontFamily="mono"
                  fontWeight="700"
                  color="fg.primary"
                  lineHeight={1.2}
                  mt={1}
                  fontVariantNumeric="tabular-nums"
                >
                  {loading ? "—" : card.valor}
                </Text>
                <Text fontSize="11px" color="fg.muted" mt={0.5} truncate>
                  {card.nota}
                </Text>
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* Barra de Filtros & Busca */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          bg="bg.subtle"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          direction={{ base: "column", md: "row" }}
          align={{ base: "stretch", md: "center" }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Box position="relative" flex={1} maxW="md">
            <Box
              position="absolute"
              left={3}
              top="50%"
              transform="translateY(-50%)"
              color="fg.muted"
              pointerEvents="none"
              zIndex={1}
              display="inline-flex"
            >
              <Icon icon="lucide:search" width={15} height={15} />
            </Box>
            <Input
              type="text"
              placeholder="Filtrar paciente na fila..."
              value={buscaNome}
              onChange={(e) => setBuscaNome(e.target.value)}
              h="36px"
              pl={9}
              pr={8}
              rounded="sm"
              bg="bg.surface"
              borderColor="border.subtle"
              fontSize="sm"
              _focus={{ borderColor: "border.strong", boxShadow: "none" }}
            />
            {buscaNome && (
              <IconButton
                type="button"
                aria-label="Limpar busca"
                variant="ghost"
                size="xs"
                rounded="sm"
                onClick={() => setBuscaNome("")}
                position="absolute"
                right={1}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
              >
                <Icon icon="lucide:x" width={14} height={14} />
              </IconButton>
            )}
          </Box>

          <HStack gap={2} justify="flex-end" flexWrap="wrap">
            <Input
              type="date"
              value={dataFila}
              onChange={(e) => {
                setDataFila(e.target.value);
                setPaginaAtual(1);
              }}
              w="auto"
              h="36px"
              rounded="sm"
              bg="bg.surface"
              borderColor="border.subtle"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              fontSize="xs"
              _focus={{ borderColor: "border.strong", boxShadow: "none" }}
            />

            <HStack gap={0.5} p={0.5} bg="bg.surface" rounded="sm" borderWidth="1px" borderColor="border.subtle">
              <IconButton
                type="button"
                size="xs"
                h="28px"
                w="28px"
                minW="28px"
                aria-label="Cards"
                title="Cards"
                variant="ghost"
                rounded="sm"
                cursor="pointer"
                bg={viewMode === "grid" ? { base: "brand.50", _dark: "brand.950/50" } : "transparent"}
                color={viewMode === "grid" ? { base: "brand.600", _dark: "brand.400" } : "fg.muted"}
                onClick={() => setViewMode("grid")}
              >
                <Icon icon="lucide:layout-grid" width={14} height={14} />
              </IconButton>
              <IconButton
                type="button"
                size="xs"
                h="28px"
                w="28px"
                minW="28px"
                aria-label="Tabela"
                title="Tabela"
                variant="ghost"
                rounded="sm"
                cursor="pointer"
                bg={viewMode === "list" ? { base: "brand.50", _dark: "brand.950/50" } : "transparent"}
                color={viewMode === "list" ? { base: "brand.600", _dark: "brand.400" } : "fg.muted"}
                onClick={() => setViewMode("list")}
              >
                <Icon icon="lucide:table-2" width={14} height={14} />
              </IconButton>
            </HStack>

            <IconButton
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              minW="36px"
              rounded="sm"
              bg="bg.surface"
              borderColor="border.subtle"
              color="fg.secondary"
              aria-label="Atualizar fila"
              title="Atualizar fila"
              disabled={loading}
              cursor="pointer"
              onClick={() => carregarFila(paginaAtual)}
              _hover={{ bg: "bg.subtle", color: "fg.primary", borderColor: "border.strong" }}
            >
              <Box display="inline-flex" animation={loading ? "spin 1s linear infinite" : undefined}>
                <Icon icon="lucide:refresh-cw" width={15} height={15} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Conteúdo */}
        <Box flex={1} minH={0} overflow="auto">
          {loading ? (
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} p={{ base: 5, md: 6 }}>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </SimpleGrid>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                Não foi possível carregar a fila de triagem
              </Text>
              <Text fontSize="xs" color="fg.muted" mt={1}>
                {erro}
              </Text>
            </Flex>
          ) : filaVisivel.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Fila vazia"
                description="Não há pacientes aguardando triagem para a data selecionada."
                icon={<Icon icon="lucide:user-check" width={28} height={28} />}
              />
            </Flex>
          ) : viewMode === "grid" ? (
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} p={{ base: 5, md: 6 }}>
              {filaVisivel.map((atendimento) => {
                const dataObj = new Date(atendimento?.agendamento?.data_hora || atendimento.criado_em);
                const horaFormatada = dataObj.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
                const isAvulso = !atendimento.agendamento_id;
                const nomePaciente = atendimento?.paciente?.nome || "Paciente Desconhecido";

                return (
                  <Flex
                    key={atendimento.id}
                    direction="column"
                    justify="space-between"
                    gap={4}
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="sm"
                    p={4}
                    _hover={{ borderColor: "border.strong" }}
                    transition="border-color 0.15s"
                  >
                    <Box>
                      <Flex align="center" justify="space-between" gap={2} mb={3}>
                        <HStack gap={1.5}>
                          <Badge
                            px={2}
                            py={0.5}
                            rounded="sm"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            fontVariantNumeric="tabular-nums"
                            bg={{ base: "brand.50", _dark: "brand.950/50" }}
                            color={{ base: "brand.700", _dark: "brand.300" }}
                            borderWidth="1px"
                            borderColor={{ base: "brand.200", _dark: "brand.800" }}
                          >
                            {horaFormatada}
                          </Badge>
                          <Badge
                            px={2}
                            py={0.5}
                            rounded="sm"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            textTransform="uppercase"
                            bg={
                              isAvulso
                                ? { base: "amber.50", _dark: "amber.950/40" }
                                : { base: "emerald.50", _dark: "emerald.950/40" }
                            }
                            color={
                              isAvulso
                                ? { base: "amber.700", _dark: "amber.300" }
                                : { base: "emerald.700", _dark: "emerald.300" }
                            }
                            borderWidth="1px"
                            borderColor={
                              isAvulso
                                ? { base: "amber.200", _dark: "amber.800" }
                                : { base: "emerald.200", _dark: "emerald.800" }
                            }
                          >
                            {isAvulso ? "AVULSO" : "AGENDADO"}
                          </Badge>
                        </HStack>
                        {atendimento?.num_ficha && (
                          <Text fontSize="10px" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.muted">
                            FICHA {atendimento.num_ficha}
                          </Text>
                        )}
                      </Flex>

                      <HStack gap={3} align="flex-start">
                        <Flex
                          w="36px"
                          h="36px"
                          rounded="sm"
                          bg={{ base: "brand.50", _dark: "brand.950/50" }}
                          borderWidth="1px"
                          borderColor={{ base: "brand.200", _dark: "brand.800" }}
                          color={{ base: "brand.700", _dark: "brand.300" }}
                          align="center"
                          justify="center"
                          fontFamily="mono"
                          fontWeight="700"
                          fontSize="xs"
                          flexShrink={0}
                        >
                          {obterIniciais(nomePaciente)}
                        </Flex>
                        <Box minW={0}>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                            {nomePaciente}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" mt={0.5} truncate>
                            {atendimento?.especialidade?.nome || "Consulta Geral"}
                          </Text>
                        </Box>
                      </HStack>
                    </Box>

                    <HStack gap={2} pt={3} borderTopWidth="1px" borderColor="border.subtle">
                      <Button
                        type="button"
                        size="sm"
                        h="34px"
                        px={3}
                        variant="outline"
                        borderColor={{ base: "emerald.300", _dark: "emerald.800" }}
                        bg={{ base: "emerald.50", _dark: "emerald.950/35" }}
                        color={{ base: "emerald.700", _dark: "emerald.300" }}
                        _hover={{ bg: { base: "emerald.100", _dark: "emerald.900/50" } }}
                        rounded="sm"
                        fontSize="xs"
                        fontWeight="semibold"
                        cursor="pointer"
                        onClick={() => chamarPacienteNoPainel(atendimento)}
                      >
                        <Icon icon="lucide:volume-2" width={14} height={14} />
                        Chamar
                      </Button>
                      <Can permission="atendimento:atualizar">
                        <Button
                          type="button"
                          size="sm"
                          flex={1}
                          h="34px"
                          bg={{ base: "brand.600", _dark: "brand.500" }}
                          _hover={{ bg: { base: "brand.700", _dark: "brand.400" } }}
                          color="white"
                          rounded="sm"
                          fontSize="xs"
                          fontWeight="semibold"
                          cursor="pointer"
                          onClick={() => iniciarTriagem(atendimento.id)}
                        >
                          <Icon icon="lucide:play" width={14} height={14} />
                          Iniciar Triagem
                        </Button>
                      </Can>
                    </HStack>
                  </Flex>
                );
              })}
            </SimpleGrid>
          ) : (
            <Table.Root size="sm" interactive whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle">
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  <SortableColumnHeader
                    label="Paciente"
                    field="paciente__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="Horário / Origem"
                    field="criado_em"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="Especialidade"
                    field="especialidade__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader
                    px={5}
                    py={3}
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                    textAlign="right"
                  >
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {filaVisivel.map((atendimento) => {
                  const dataObj = new Date(atendimento?.agendamento?.data_hora || atendimento.criado_em);
                  const isAvulso = !atendimento.agendamento_id;
                  const nomePaciente = atendimento?.paciente?.nome || "Paciente Desconhecido";

                  return (
                    <Table.Row
                      key={atendimento.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ bg: { base: "brand.50/40", _dark: "whiteAlpha.50" } }}
                    >
                      <Table.Cell px={5} py={3}>
                        <HStack gap={3}>
                          <Flex
                            w="32px"
                            h="32px"
                            bg={{ base: "brand.50", _dark: "brand.950/50" }}
                            borderWidth="1px"
                            borderColor={{ base: "brand.200", _dark: "brand.800" }}
                            color={{ base: "brand.700", _dark: "brand.300" }}
                            rounded="sm"
                            align="center"
                            justify="center"
                            fontFamily="mono"
                            fontWeight="700"
                            fontSize="xs"
                            flexShrink={0}
                          >
                            {obterIniciais(nomePaciente)}
                          </Flex>
                          <Box minW={0}>
                            <Text fontWeight="semibold" color="fg.primary" fontSize="sm" truncate>
                              {nomePaciente}
                            </Text>
                            {atendimento?.num_ficha && (
                              <Text fontSize="10px" color="fg.muted" fontFamily="mono" fontVariantNumeric="tabular-nums">
                                FICHA {atendimento.num_ficha}
                              </Text>
                            )}
                          </Box>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={4} py={3}>
                        <HStack gap={2}>
                          <Text
                            fontSize="xs"
                            fontFamily="mono"
                            fontWeight="700"
                            color="fg.secondary"
                            fontVariantNumeric="tabular-nums"
                          >
                            {dataObj.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                          </Text>
                          <Badge
                            px={2}
                            py={0.5}
                            rounded="sm"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            bg={
                              isAvulso
                                ? { base: "amber.50", _dark: "amber.950/40" }
                                : { base: "emerald.50", _dark: "emerald.950/40" }
                            }
                            color={
                              isAvulso
                                ? { base: "amber.700", _dark: "amber.300" }
                                : { base: "emerald.700", _dark: "emerald.300" }
                            }
                          >
                            {isAvulso ? "AVULSO" : "AGENDADO"}
                          </Badge>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={4} py={3} fontSize="xs" color="fg.secondary">
                        {atendimento?.especialidade?.nome || "Consulta Geral"}
                      </Table.Cell>
                      <Table.Cell px={5} py={3} textAlign="right">
                        <HStack justify="flex-end" gap={1.5}>
                          <Button
                            type="button"
                            size="xs"
                            h="30px"
                            variant="outline"
                            borderColor={{ base: "emerald.300", _dark: "emerald.800" }}
                            bg={{ base: "emerald.50", _dark: "emerald.950/35" }}
                            color={{ base: "emerald.700", _dark: "emerald.300" }}
                            _hover={{ bg: { base: "emerald.100", _dark: "emerald.900/50" } }}
                            rounded="sm"
                            px={2.5}
                            fontWeight="semibold"
                            cursor="pointer"
                            onClick={() => chamarPacienteNoPainel(atendimento)}
                          >
                            <Icon icon="lucide:volume-2" width={13} height={13} />
                            Chamar
                          </Button>
                          <Can permission="atendimento:atualizar">
                            <Button
                              type="button"
                              size="xs"
                              h="30px"
                              bg={{ base: "brand.600", _dark: "brand.500" }}
                              _hover={{ bg: { base: "brand.700", _dark: "brand.400" } }}
                              color="white"
                              rounded="sm"
                              px={2.5}
                              fontWeight="semibold"
                              cursor="pointer"
                              onClick={() => iniciarTriagem(atendimento.id)}
                            >
                              <Icon icon="lucide:play" width={13} height={13} />
                              Iniciar Triagem
                            </Button>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Rodapé Editorial */}
        {!loading && !erro && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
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

      {exibirTriagemModal && atendimentoSelecionado && (
        <TriagemModal
          isOpen={exibirTriagemModal}
          onClose={() => setExibirTriagemModal(false)}
          onSuccess={() => {
            carregarFila(paginaAtual);
            setExibirTriagemModal(false);
            setAtendimentoSelecionado(null);
          }}
          atendimento={atendimentoSelecionado}
        />
      )}
    </ProtectedRoute>
  );
}
