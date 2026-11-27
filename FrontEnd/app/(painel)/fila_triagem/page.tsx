"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Icon } from "@iconify/react";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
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

export default function FilaTriagemPage() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [salaTriagem, setSalaTriagem] = useState("");
  const { user } = useAuth();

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

  return (
    <ProtectedRoute permission="atendimento:triagem:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* TOPO: TÍTULO + FILTROS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: "column", lg: "row" }}
            align={{ lg: "center" }}
            justify="space-between"
            gap={4}
          >
            {/* Identidade da página */}
            <Flex align="center" gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg="blue.100"
                color="blue.600"
                _dark={{ bg: "blue.900/30", color: "blue.400" }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="mdi:clipboard-vitals" width={28} height={28} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Fila de Triagem
                  </Heading>
                  {!loading && !erro && (
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg="blue.100"
                      color="blue.600"
                      _dark={{ bg: "blue.900/30", color: "blue.400" }}
                    >
                      <Box
                        as="span"
                        w={1.5}
                        h={1.5}
                        rounded="full"
                        bg="blue.600"
                        _dark={{ bg: "blue.400" }}
                        animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
                      />
                      {totalRegistros}{" "}
                      {totalRegistros === 1 ? "aguardando" : "aguardando"}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Pacientes aguardando aferição de sinais vitais e classificação
                  de enfermagem
                </Text>
              </Box>
            </Flex>

            {/* Controles: Sala + Toggle Grid/Lista + Filtro de Data */}
            <Flex wrap="wrap" align="center" gap={2.5}>
              <SeletorSalaEstacao
                chaveEstacao="estacao_meddocs_sala_triagem"
                tipoPadrao="TRIAGEM"
                placeholder="Sala de triagem..."
                onSalaChange={setSalaTriagem}
              />

              <Flex
                align="center"
                bg="bg.subtle"
                p={1}
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                flexShrink={0}
              >
                <chakra.button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  px={3}
                  py={1.5}
                  rounded="lg"
                  fontSize="xs"
                  fontWeight="semibold"
                  transition="all 0.2s"
                  cursor="pointer"
                  bg={viewMode === "grid" ? "bg.surface" : "transparent"}
                  color={viewMode === "grid" ? "blue.600" : "fg.muted"}
                  _dark={{
                    color: viewMode === "grid" ? "blue.400" : "fg.muted",
                  }}
                  _hover={
                    viewMode === "grid" ? undefined : { color: "fg.primary" }
                  }
                  shadow={viewMode === "grid" ? "xs" : "none"}
                  title="Visualização em Grade"
                >
                  <Icon icon="lucide:layout-grid" width={16} height={16} />
                  <Box as="span" display={{ base: "none", sm: "inline" }}>
                    Cards
                  </Box>
                </chakra.button>
                <chakra.button
                  type="button"
                  onClick={() => setViewMode("list")}
                  display="inline-flex"
                  alignItems="center"
                  gap={1.5}
                  px={3}
                  py={1.5}
                  rounded="lg"
                  fontSize="xs"
                  fontWeight="semibold"
                  transition="all 0.2s"
                  cursor="pointer"
                  bg={viewMode === "list" ? "bg.surface" : "transparent"}
                  color={viewMode === "list" ? "blue.600" : "fg.muted"}
                  _dark={{
                    color: viewMode === "list" ? "blue.400" : "fg.muted",
                  }}
                  _hover={
                    viewMode === "list" ? undefined : { color: "fg.primary" }
                  }
                  shadow={viewMode === "list" ? "xs" : "none"}
                  title="Visualização em Lista"
                >
                  <Icon icon="lucide:list" width={16} height={16} />
                  <Box as="span" display={{ base: "none", sm: "inline" }}>
                    Lista
                  </Box>
                </chakra.button>
              </Flex>

              <Box position="relative" flex={{ base: 1, sm: "initial" }}>
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:calendar" width={16} height={16} />
                </Box>
                <Input
                  type="date"
                  value={dataFila}
                  onChange={(e) => {
                    setDataFila(e.target.value);
                    setPaginaAtual(1);
                  }}
                  w={{ base: "full", sm: "auto" }}
                  pl={10}
                  pr={3.5}
                  py={2}
                  h="auto"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  fontSize="sm"
                  fontWeight="medium"
                  color="fg.primary"
                  _focus={{
                    bg: "bg.surface",
                    borderColor: "blue.500",
                    boxShadow: "0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)",
                  }}
                />
              </Box>
            </Flex>
          </Flex>
        </Box>

        {/* CARD PRINCIPAL DA FILA */}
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
          <Box flex={1} overflowY="auto" overflowX="auto">
            {loading ? (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} p={5}>
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
              </SimpleGrid>
            ) : erro ? (
              <Flex
                h="full"
                direction="column"
                align="center"
                justify="center"
                p={8}
                textAlign="center"
              >
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg="rose.50"
                  _dark={{ bg: "rose.950/40" }}
                  color="rose.500"
                  align="center"
                  justify="center"
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Não foi possível carregar a fila de triagem
                </Text>
                <Text fontSize="xs" color="fg.muted" mt={1} maxW="md">
                  {erro}
                </Text>
              </Flex>
            ) : fila.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Fila vazia!"
                  description="Não há pacientes aguardando triagem para a data selecionada."
                  icon={<Icon icon="lucide:user-check" width={28} height={28} />}
                />
              </Flex>
            ) : viewMode === "grid" ? (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} p={5}>
                {fila.map((atendimento) => {
                  const dataObj = new Date(
                    atendimento?.agendamento?.data_hora ||
                      atendimento.criado_em,
                  );
                  const horaFormatada = dataObj.toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const isAvulso = !atendimento.agendamento_id;
                  const nomePaciente =
                    atendimento?.paciente?.nome || "Paciente Desconhecido";
                  const iniciais = nomePaciente
                    .trim()
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p: string) => p[0]?.toUpperCase())
                    .join("");

                  return (
                    <Flex
                      key={atendimento.id}
                      direction="column"
                      justify="space-between"
                      gap={4}
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      p={5}
                      position="relative"
                      overflow="hidden"
                      shadow="2xs"
                      transition="all 0.2s"
                      _hover={{
                        borderColor: "blue.300",
                        bg: "bg.surface",
                      }}
                      _dark={{
                        _hover: {
                          borderColor: "blue.800",
                        },
                      }}
                    >
                      <Box
                        position="absolute"
                        left={0}
                        top={0}
                        bottom={0}
                        w={1}
                        bg="blue.600"
                        _dark={{ bg: "blue.500" }}
                      />

                      <Box>
                        <Flex align="center" justify="space-between" gap={2} mb={4}>
                          <Flex align="center" gap={2} wrap="wrap">
                            <Badge
                              display="inline-flex"
                              alignItems="center"
                              gap={1.5}
                              px={2.5}
                              py={1}
                              rounded="lg"
                              fontSize="xs"
                              fontWeight="semibold"
                              bg="blue.50"
                              color="blue.700"
                              borderWidth="1px"
                              borderColor="blue.200"
                              _dark={{
                                bg: "blue.900/30",
                                color: "blue.400",
                                borderColor: "blue.800",
                              }}
                            >
                              <Icon icon="lucide:clock" width={14} height={14} />
                              {horaFormatada}
                            </Badge>
                            {isAvulso ? (
                              <Badge
                                px={2.5}
                                py={1}
                                rounded="lg"
                                fontSize="xs"
                                fontWeight="medium"
                                bg="bg.muted"
                                color="fg.secondary"
                                borderWidth="1px"
                                borderColor="border.subtle"
                              >
                                Avulso
                              </Badge>
                            ) : (
                              <Badge
                                px={2.5}
                                py={1}
                                rounded="lg"
                                fontSize="xs"
                                fontWeight="medium"
                                bg="emerald.50"
                                color="emerald.700"
                                borderWidth="1px"
                                borderColor="emerald.200"
                                _dark={{
                                  bg: "emerald.950/40",
                                  color: "emerald.400",
                                  borderColor: "emerald.900",
                                }}
                              >
                                Agendado
                              </Badge>
                            )}
                          </Flex>
                          <Badge
                            px={2}
                            py={0.5}
                            rounded="md"
                            fontSize="11px"
                            fontWeight="semibold"
                            bg="bg.muted"
                            color="fg.muted"
                            fontFamily="mono"
                          >
                            Ficha #{atendimento?.num_ficha || atendimento?.id}
                          </Badge>
                        </Flex>

                        <Flex align="flex-start" gap={3}>
                          <Flex
                            w={10}
                            h={10}
                            rounded="xl"
                            bg="blue.100"
                            color="blue.600"
                            _dark={{ bg: "blue.900/30", color: "blue.400" }}
                            align="center"
                            justify="center"
                            fontWeight="bold"
                            fontSize="xs"
                            flexShrink={0}
                          >
                            {iniciais || "P"}
                          </Flex>
                          <Box minW={0} flex={1}>
                            <Heading
                              as="h3"
                              fontSize="sm"
                              fontWeight="semibold"
                              color="fg.primary"
                              truncate
                              title={nomePaciente}
                            >
                              {nomePaciente}
                            </Heading>
                            <Flex
                              align="center"
                              gap={1.5}
                              fontSize="xs"
                              color="fg.muted"
                              mt={0.5}
                            >
                              <Box flexShrink={0} color="fg.muted">
                                <Icon
                                  icon="lucide:stethoscope"
                                  width={14}
                                  height={14}
                                />
                              </Box>
                              <Text as="span" truncate>
                                {atendimento?.especialidade?.nome ||
                                  "Consulta Geral"}
                              </Text>
                            </Flex>
                          </Box>
                        </Flex>
                      </Box>

                      <Flex gap={2}>
                        <Button
                          type="button"
                          onClick={() => chamarPacienteNoPainel(atendimento)}
                          px={3.5}
                          py={2.5}
                          h="auto"
                          colorPalette="emerald"
                          bg="emerald.600"
                          _hover={{ bg: "emerald.700" }}
                          color="white"
                          rounded="xl"
                          fontSize="xs"
                          fontWeight="semibold"
                          gap={1.5}
                          shadow="xs"
                          flexShrink={0}
                          title="Chamar paciente no Painel de Atendimento"
                        >
                          <Icon icon="lucide:volume-2" width={14} height={14} />
                          Chamar
                        </Button>
                        <Can permission="atendimento:atualizar">
                          <Button
                            type="button"
                            onClick={() => iniciarTriagem(atendimento.id)}
                            flex={1}
                            px={4}
                            py={2.5}
                            h="auto"
                            colorPalette="blue"
                            bg="blue.600"
                            _hover={{ bg: "blue.700" }}
                            color="white"
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                            gap={2}
                            shadow="xs"
                          >
                            <Icon icon="lucide:play" width={14} height={14} />
                            Iniciar Triagem
                          </Button>
                        </Can>
                      </Flex>
                    </Flex>
                  );
                })}
              </SimpleGrid>
            ) : (
              /* VIEW EM LISTA (TABELA) */
              <Table.Root size="sm" minW="780px">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg="bg.subtle"
                  backdropFilter="blur(4px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                    >
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                    >
                      Horário / Origem
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                    >
                      Especialidade
                    </Table.ColumnHeader>
                    <Table.ColumnHeader
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign="right"
                    >
                      Ação
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {fila.map((atendimento) => {
                    const dataObj = new Date(
                      atendimento?.agendamento?.data_hora ||
                        atendimento.criado_em,
                    );
                    const isAvulso = !atendimento.agendamento_id;
                    const nomePaciente =
                      atendimento?.paciente?.nome || "Paciente Desconhecido";
                    const iniciais = nomePaciente
                      .trim()
                      .split(" ")
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p: string) => p[0]?.toUpperCase())
                      .join("");

                    return (
                      <Table.Row
                        key={atendimento.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        transition="background-color 0.2s"
                        _hover={{ bg: "bg.subtle" }}
                      >
                        <Table.Cell px={5} py={3.5}>
                          <Flex align="center" gap={3.5}>
                            <Flex
                              w={10}
                              h={10}
                              bg="blue.100"
                              color="blue.600"
                              _dark={{ bg: "blue.900/30", color: "blue.400" }}
                              rounded="xl"
                              align="center"
                              justify="center"
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {iniciais || "P"}
                            </Flex>
                            <Box minW={0}>
                              <Text
                                fontWeight="semibold"
                                color="fg.primary"
                                fontSize="sm"
                                truncate
                              >
                                {nomePaciente}
                              </Text>
                              <Text
                                fontSize="xs"
                                color="fg.muted"
                                mt={0.5}
                                fontFamily="mono"
                              >
                                Ficha #{atendimento?.num_ficha || atendimento?.id}
                              </Text>
                            </Box>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          <Flex align="center" gap={2.5}>
                            <Flex
                              as="span"
                              display="inline-flex"
                              align="center"
                              gap={1.5}
                              fontSize="sm"
                              fontWeight="medium"
                              color="fg.secondary"
                            >
                              <Box
                                as="span"
                                color="blue.600"
                                _dark={{ color: "blue.400" }}
                              >
                                <Icon icon="lucide:clock" width={14} height={14} />
                              </Box>
                              {dataObj.toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </Flex>
                            {isAvulso ? (
                              <Badge
                                px={2}
                                py={0.5}
                                rounded="md"
                                fontSize="xs"
                                fontWeight="medium"
                                bg="bg.muted"
                                color="fg.secondary"
                                borderWidth="1px"
                                borderColor="border.subtle"
                              >
                                Avulso
                              </Badge>
                            ) : (
                              <Badge
                                px={2}
                                py={0.5}
                                rounded="md"
                                fontSize="xs"
                                fontWeight="medium"
                                bg="emerald.50"
                                color="emerald.700"
                                borderWidth="1px"
                                borderColor="emerald.200"
                                _dark={{
                                  bg: "emerald.950/40",
                                  color: "emerald.400",
                                  borderColor: "emerald.900",
                                }}
                              >
                                Agendado
                              </Badge>
                            )}
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          <Badge
                            display="inline-flex"
                            alignItems="center"
                            gap={1.5}
                            px={2.5}
                            py={1}
                            rounded="lg"
                            fontSize="xs"
                            fontWeight="medium"
                            bg="bg.muted"
                            color="fg.secondary"
                          >
                            <Box as="span" color="fg.muted">
                              <Icon
                                icon="lucide:stethoscope"
                                width={14}
                                height={14}
                              />
                            </Box>
                            {atendimento?.especialidade?.nome ||
                              "Consulta Geral"}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right">
                          <Flex justify="flex-end" gap={2}>
                            <Button
                              type="button"
                              onClick={() => chamarPacienteNoPainel(atendimento)}
                              size="sm"
                              px={3}
                              py={2}
                              h="auto"
                              colorPalette="emerald"
                              bg="emerald.600"
                              _hover={{ bg: "emerald.700" }}
                              color="white"
                              rounded="xl"
                              fontSize="xs"
                              fontWeight="semibold"
                              gap={1.5}
                              shadow="xs"
                              title="Chamar paciente no Painel de Atendimento"
                            >
                              <Icon icon="lucide:volume-2" width={14} height={14} />
                              Chamar
                            </Button>
                            <Can permission="atendimento:atualizar">
                              <Button
                                type="button"
                                onClick={() => iniciarTriagem(atendimento.id)}
                                size="sm"
                                px={3.5}
                                py={2}
                                h="auto"
                                colorPalette="blue"
                                bg="blue.600"
                                _hover={{ bg: "blue.700" }}
                                color="white"
                                rounded="xl"
                                fontSize="xs"
                                fontWeight="semibold"
                                gap={1.5}
                                shadow="xs"
                              >
                                <Icon icon="lucide:play" width={14} height={14} />
                                Iniciar Triagem
                              </Button>
                            </Can>
                          </Flex>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && (
            <Box
              px={5}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              mt="auto"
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
      </Flex>

      {/* MODAL DE TRIAGEM */}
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
