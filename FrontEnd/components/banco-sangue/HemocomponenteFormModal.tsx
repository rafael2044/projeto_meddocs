"use client";

import { useState, useEffect, FormEvent } from "react";
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import toast from "react-hot-toast";
import { Can } from "@/components/Can";
import { Pagination } from "@/components/Pagination";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { InfoModal } from "@/components/InfoModal";
import { ProtectedModal } from "@/components/ProtectedModal";
import { AxiosError } from "axios";
import { ErrorResponse } from "@/types/core/error";
import { Hemocomponente, HemocomponenteFiltros } from "@/types/internacao/hemocomponente";
import { hemocomponenteService } from "@/services/hemocomponenteService"; // Serviço apontando para /banco-sangue/hemocomponente
import { Icon } from "@iconify/react";

interface HemocomponenteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const OPCOES_UNIDADE_TEMPO = ["HORAS", "DIAS"];
const OPCOES_TIPO_HEMO = [
  "CONCENTRADO_HEMACIAS",
  "CONCENTRADO_PLAQUETAS",
  "PLASMA_FRESCO",
  "CRIOPRECIPITADO",
];

export function HemocomponenteFormModal({
  isOpen,
  onClose,
  onSuccess,
}: HemocomponenteFormModalProps) {
  // Estados do Formulário
  const [codigo, setCodigo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [unidadeValidade, setUnidadeValidade] = useState("DIAS");
  const [valorValidade, setValorValidade] = useState<number | "">("");
  const [temperatura, setTemperatura] = useState("");
  const [tipoHemocomponente, setTipoHemocomponente] = useState(
    "CONCENTRADO_HEMACIAS",
  );

  // Estados da Listagem e Busca
  const [hemocomponentes, setHemocomponentes] = useState<Hemocomponente[]>([]);
  const [busca, setBusca] = useState("");
  const [buscaInput, setBuscaInput] = useState("");
  const [filtroAtivo, setFiltroAtivo] = useState<string>("true");

  // Estados de Controle
  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState("");
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  // Controle de Edição, Exclusão e Status
  const [itemEditando, setItemEditando] = useState<Hemocomponente | null>(null);
  const [itemParaExcluir, setItemParaExcluir] = useState<Hemocomponente | null>(
    null,
  );
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [itemParaAlternarStatus, setItemParaAlternarStatus] =
    useState<Hemocomponente | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      resetarFormulario();
      setBusca("");
      setBuscaInput("");
      setErro("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      carregarHemocomponentes(buscaInput, paginaAtual, filtroAtivo);
    }
  }, [isOpen, paginaAtual, filtroAtivo]);

  const resetarFormulario = () => {
    setItemEditando(null);
    setCodigo("");
    setDescricao("");
    setUnidadeValidade("DIAS");
    setValorValidade("");
    setTemperatura("");
    setTipoHemocomponente("CONCENTRADO_HEMACIAS");
    setErro("");
  };

  async function carregarHemocomponentes(
    termoBusca: string,
    pagina: number,
    ativoStr?: string,
    tipoStr?: string,
  ) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;

      // Converte a string do select para booleano ou undefined
      const valorFiltroAtivo = ativoStr || filtroAtivo;
      const ativoBool =
        valorFiltroAtivo === "all" ? undefined : valorFiltroAtivo === "true";

      // Monta o objeto de filtros
      const filtros: HemocomponenteFiltros = {
        ativo: ativoBool,
        tipo: tipoStr !== "all" ? tipoStr : undefined,
        // Se você usa apenas um input de busca na tela, pode mandar o termo para a descrição
        // ou implementar uma lógica para identificar se o usuário digitou um código
        descricao: termoBusca ? termoBusca : undefined,
      };

      const resposta = await hemocomponenteService.listar(skip, limit, filtros);
      setHemocomponentes(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        axiosError.response?.data?.detail ||
          "Erro ao carregar hemocomponentes.",
      );
    } finally {
      setLoadingList(false);
    }
  }

  const handleEditarClick = (item: Hemocomponente) => {
    setItemEditando(item);
    setCodigo(item.codigo);
    setDescricao(item.descricao);
    setUnidadeValidade(item.unidade_validade);
    setValorValidade(item.valor_validade);
    setTemperatura(item.temperatura);
    setTipoHemocomponente(item.tipo_hemocomponente);
    setErro("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");

    if (!codigo.trim() || codigo.length > 50)
      return setErro("Código inválido ou excede 50 caracteres.");
    if (!descricao.trim() || descricao.length > 200)
      return setErro("Descrição inválida ou excede 200 caracteres.");
    if (!temperatura.trim() || temperatura.length > 100)
      return setErro("Temperatura inválida ou excede 100 caracteres.");
    if (valorValidade === "" || valorValidade <= 0)
      return setErro("Valor de validade deve ser maior que zero.");

    setLoadingForm(true);

    try {
      const payload = {
        codigo,
        descricao,
        unidade_validade: unidadeValidade as any,
        valor_validade: Number(valorValidade),
        temperatura,
        tipo_hemocomponente: tipoHemocomponente as any,
      };

      if (itemEditando) {
        await hemocomponenteService.update(itemEditando.id, payload);
        toast.success("Hemocomponente atualizado com sucesso.");
      } else {
        await hemocomponenteService.criar(payload);
        toast.success("Hemocomponente cadastrado com sucesso.");
      }

      resetarFormulario();
      await carregarHemocomponentes(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(
        axiosError.response?.data?.detail || "Erro ao salvar o hemocomponente.",
      );
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!itemParaExcluir) return;
    setIsExcluindo(true);
    try {
      await hemocomponenteService.excluir(itemParaExcluir.id);
      toast.success("Hemocomponente excluído com sucesso!");
      setItemParaExcluir(null);
      await carregarHemocomponentes(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        axiosError.response?.data?.detail ||
          "Não é possível excluir (pode estar vinculado ao estoque).",
      );
      setItemParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const confirmarAlteracaoStatus = async () => {
    if (!itemParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !itemParaAlternarStatus.ativo;
      await hemocomponenteService.update(itemParaAlternarStatus.id, {
        ativo: novoStatus,
      });
      toast.success(
        `Hemocomponente ${novoStatus ? "ativado" : "desativado"} com sucesso!`,
      );
      setItemParaAlternarStatus(null);
      await carregarHemocomponentes(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        axiosError.response?.data?.detail ||
          "Não foi possível alterar o status.",
      );
      setItemParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBusca(buscaInput);
    carregarHemocomponentes(buscaInput, 1, filtroAtivo);
  };

  if (!isOpen) return null;

  return (
    <>
      <ProtectedModal
        onClose={onClose}
        permission="banco_sangue:hemocomponente:ler"
      >
        <Flex
          position="fixed"
          inset={0}
          zIndex={60}
          align="center"
          justify="center"
          bg="rgba(15, 23, 42, 0.6)"
          backdropFilter="blur(4px)"
          p={{ base: 2, sm: 4 }}
        >
          <Flex
            bg="bg.surface"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="6xl"
            overflow="hidden"
            direction="column"
            h="88vh"
            maxH="900px"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            {/* Cabeçalho */}
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              bg={{ base: "slate.50", _dark: "rgba(2, 6, 23, 0.8)" }}
              justify="space-between"
              align="center"
              flexShrink={0}
            >
              <Flex align="center" gap={3.5}>
                <Flex
                  w={11}
                  h={11}
                  rounded="xl"
                  bg={{ base: "blue.100", _dark: "rgba(30, 58, 138, 0.3)" }}
                  align="center"
                  justify="center"
                  color={{ base: "blue.600", _dark: "blue.400" }}
                  flexShrink={0}
                >
                  <Icon icon="lucide:droplet" width={20} height={20} />
                </Flex>
                <Box>
                  <Heading
                    as="h2"
                    fontSize="lg"
                    fontWeight="bold"
                    color="fg.primary"
                    lineHeight="tight"
                  >
                    Gestão de Hemocomponentes
                  </Heading>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Cadastro e configuração de componentes do Banco de Sangue
                  </Text>
                </Box>
              </Flex>
              <IconButton
                type="button"
                onClick={onClose}
                aria-label="Fechar modal"
                variant="ghost"
                size="sm"
                rounded="xl"
                color="fg.muted"
                _hover={{
                  color: "red.500",
                  bg: { base: "slate.100", _dark: "slate.800" },
                }}
              >
                <Icon icon="lucide:x" width={20} height={20} />
              </IconButton>
            </Flex>

            {/* Corpo do Modal */}
            <Flex
              direction={{ base: "column", md: "row" }}
              flex={1}
              minH={0}
              overflow="hidden"
            >
              {/* LADO ESQUERDO: Formulário */}
              <Box
                w={{ base: "full", md: "41.666667%" }}
                p={6}
                borderBottomWidth={{ base: "1px", md: "0px" }}
                borderRightWidth={{ base: "0px", md: "1px" }}
                borderColor="border.subtle"
                bg="bg.surface"
                overflowY="auto"
              >
                <Box
                  p={5}
                  rounded="2xl"
                  bg={{
                    base: "rgba(248, 250, 252, 0.7)",
                    _dark: "rgba(30, 41, 59, 0.3)",
                  }}
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Stack gap={4}>
                    <Flex
                      align="center"
                      gap={2.5}
                      pb={2}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: "blue.100", _dark: "rgba(30, 58, 138, 0.3)" }}
                        color={{ base: "blue.600", _dark: "blue.400" }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:pencil" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading
                          as="h3"
                          fontSize="xs"
                          fontWeight="bold"
                          color="fg.primary"
                        >
                          {itemEditando
                            ? "1. Editar Hemocomponente"
                            : "1. Novo Hemocomponente"}
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Preencha os parâmetros técnicos do componente
                        </Text>
                      </Box>
                    </Flex>

                    {erro && (
                      <Flex
                        p={3.5}
                        bg={{ base: "red.50", _dark: "rgba(127, 29, 29, 0.2)" }}
                        color={{ base: "red.600", _dark: "red.400" }}
                        borderWidth="1px"
                        borderColor={{
                          base: "red.200",
                          _dark: "rgba(153, 27, 27, 0.5)",
                        }}
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        align="center"
                        gap={2}
                      >
                        <Box flexShrink={0}>
                          <Icon
                            icon="lucide:alert-circle"
                            width={16}
                            height={16}
                          />
                        </Box>
                        <Text wordBreak="break-word">{erro}</Text>
                      </Flex>
                    )}

                    <chakra.form onSubmit={handleSubmit}>
                      <Stack gap={4}>
                        <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                          <GridItem colSpan={{ base: 2, sm: 1 }}>
                            <chakra.label
                              display="block"
                              fontSize="xs"
                              fontWeight="semibold"
                              color="fg.secondary"
                              mb={1.5}
                            >
                              Código*
                            </chakra.label>
                            <Input
                              type="text"
                              value={codigo}
                              onChange={(e) => setCodigo(e.target.value)}
                              required
                              placeholder="Ex: CH01"
                              px={3.5}
                              py={2.5}
                              h="auto"
                              fontSize="sm"
                              rounded="xl"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              color="fg.primary"
                            />
                          </GridItem>

                          <GridItem colSpan={{ base: 2, sm: 1 }}>
                            <chakra.label
                              display="block"
                              fontSize="xs"
                              fontWeight="semibold"
                              color="fg.secondary"
                              mb={1.5}
                            >
                              Tipo de Componente*
                            </chakra.label>
                            {(() => {
                              const _col1 = createListCollection({ items: [...OPCOES_TIPO_HEMO.map((tipo) => ({ value: String(tipo), label: String(tipo.replace(/_/g, " ")) }))] });
                              return (
                                <Select.Root collection={_col1} value={String((tipoHemocomponente) ?? '') !== '' ? [String(tipoHemocomponente)] : []} onValueChange={(details) => setTipoHemocomponente((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                  <Select.HiddenSelect />
                                  <Select.Control>
                                    <Select.Trigger aria-required="true" px={3.5} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                      <Select.ValueText placeholder='Selecione...' truncate />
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
                          </GridItem>
                        </Grid>

                        <Box>
                          <chakra.label
                            display="block"
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.secondary"
                            mb={1.5}
                          >
                            Descrição*
                          </chakra.label>
                          <Textarea
                            value={descricao}
                            onChange={(e) => setDescricao(e.target.value)}
                            required
                            rows={2}
                            placeholder="Ex: Concentrado de Hemácias Filtrado e Irradiado"
                            px={3.5}
                            py={2.5}
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                            resize="none"
                          />
                        </Box>

                        <SimpleGrid columns={2} gap={4}>
                          <Box>
                            <chakra.label
                              display="block"
                              fontSize="xs"
                              fontWeight="semibold"
                              color="fg.secondary"
                              mb={1.5}
                            >
                              Tempo Valid.*
                            </chakra.label>
                            <Input
                              type="number"
                              value={valorValidade}
                              onChange={(e) =>
                                setValorValidade(
                                  e.target.value ? Number(e.target.value) : "",
                                )
                              }
                              required
                              min={1}
                              placeholder="Ex: 35"
                              px={3.5}
                              py={2.5}
                              h="auto"
                              fontSize="sm"
                              rounded="xl"
                              borderColor="border.subtle"
                              bg="bg.surface"
                              color="fg.primary"
                            />
                          </Box>

                          <Box>
                            <chakra.label
                              display="block"
                              fontSize="xs"
                              fontWeight="semibold"
                              color="fg.secondary"
                              mb={1.5}
                            >
                              Unidade*
                            </chakra.label>
                            {(() => {
                              const _col2 = createListCollection({ items: [...OPCOES_UNIDADE_TEMPO.map((unidade) => ({ value: String(unidade), label: String(unidade) }))] });
                              return (
                                <Select.Root collection={_col2} value={String((unidadeValidade) ?? '') !== '' ? [String(unidadeValidade)] : []} onValueChange={(details) => setUnidadeValidade((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                  <Select.HiddenSelect />
                                  <Select.Control>
                                    <Select.Trigger aria-required="true" px={3.5} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                      <Select.ValueText placeholder='Selecione...' truncate />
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
                        </SimpleGrid>

                        <Box>
                          <chakra.label
                            display="block"
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.secondary"
                            mb={1.5}
                          >
                            Temp. Armazenamento*
                          </chakra.label>
                          <Input
                            type="text"
                            value={temperatura}
                            onChange={(e) => setTemperatura(e.target.value)}
                            required
                            placeholder="Ex: 2°C a 6°C"
                            px={3.5}
                            py={2.5}
                            h="auto"
                            fontSize="sm"
                            rounded="xl"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                          />
                        </Box>

                        <Stack gap={2.5} pt={2}>
                          <Can permission="banco_sangue:hemocomponente:criar">
                            <Button
                              type="submit"
                              disabled={
                                loadingForm ||
                                !codigo.trim() ||
                                !descricao.trim()
                              }
                              w="full"
                              py={2.5}
                              h="auto"
                              rounded="xl"
                              fontWeight="semibold"
                              fontSize="xs"
                              shadow="sm"
                              colorPalette="blue"
                              bg="blue.600"
                              color="white"
                              _hover={{ bg: "blue.700" }}
                              _disabled={{ opacity: 0.5, cursor: "not-allowed" }}
                              gap={2}
                            >
                              {loadingForm ? (
                                <Spinner size="xs" color="white" />
                              ) : itemEditando ? (
                                <>
                                  <Icon
                                    icon="lucide:check"
                                    width={16}
                                    height={16}
                                  />
                                  Atualizar
                                </>
                              ) : (
                                <>
                                  <Icon
                                    icon="lucide:plus"
                                    width={16}
                                    height={16}
                                  />
                                  Cadastrar
                                </>
                              )}
                            </Button>
                          </Can>

                          {itemEditando && (
                            <Button
                              type="button"
                              onClick={resetarFormulario}
                              disabled={loadingForm}
                              w="full"
                              py={2.5}
                              h="auto"
                              variant="subtle"
                              color="fg.secondary"
                              bg={{
                                base: "rgba(226, 232, 240, 0.7)",
                                _dark: "slate.800",
                              }}
                              _hover={{
                                bg: { base: "slate.200", _dark: "slate.700" },
                              }}
                              fontWeight="semibold"
                              fontSize="xs"
                              rounded="xl"
                            >
                              Cancelar Edição
                            </Button>
                          )}
                        </Stack>
                      </Stack>
                    </chakra.form>
                  </Stack>
                </Box>
              </Box>

              {/* LADO DIREITO: Busca e Listagem */}
              <Flex
                w={{ base: "full", md: "58.333333%" }}
                p={6}
                bg={{
                  base: "rgba(248, 250, 252, 0.5)",
                  _dark: "rgba(2, 6, 23, 0.3)",
                }}
                direction="column"
                minH={0}
              >
                <HStack gap={2} mb={4} flexShrink={0}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: "blue.100", _dark: "rgba(30, 58, 138, 0.3)" }}
                    color={{ base: "blue.600", _dark: "blue.400" }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:droplet" width={16} height={16} />
                  </Flex>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.primary"
                  >
                    2. Componentes Cadastrados
                  </Heading>
                </HStack>

                <Flex
                  direction={{ base: "column", sm: "row" }}
                  gap={3}
                  mb={4}
                  flexShrink={0}
                >
                  <chakra.form
                    onSubmit={handleBusca}
                    position="relative"
                    flex={1}
                  >
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por código ou descrição..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      w="full"
                      pl={10}
                      pr={20}
                      py={2}
                      h="auto"
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                    />
                    <Button
                      type="submit"
                      position="absolute"
                      right={1.5}
                      top="50%"
                      transform="translateY(-50%)"
                      px={3}
                      py={1}
                      h="auto"
                      bg={{ base: "slate.900", _dark: "slate.100" }}
                      _hover={{ bg: { base: "slate.800", _dark: "white" } }}
                      color={{ base: "white", _dark: "slate.900" }}
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                    >
                      Buscar
                    </Button>
                  </chakra.form>

                  <Box minW="120px">
                    {(() => {
                      const _col3 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "all", label: "Todos" }] });
                      return (
                        <Select.Root collection={_col3} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                          setFiltroAtivo((details.value[0] ?? ''));
                          setPaginaAtual(1);
                        }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger px={3.5} py={2} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder='Selecione...' truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col3.items.map((item) => (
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
                </Flex>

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
                  <Box flex={1} overflowY="auto">
                    {loadingList ? (
                      <Flex
                        p={8}
                        textAlign="center"
                        direction="column"
                        align="center"
                        justify="center"
                        gap={3}
                        h="full"
                      >
                        <Spinner size="md" color="blue.600" />
                        <Text
                          fontSize="xs"
                          fontWeight="semibold"
                          color="fg.muted"
                        >
                          Carregando...
                        </Text>
                      </Flex>
                    ) : hemocomponentes.length === 0 ? (
                      <Flex
                        p={8}
                        textAlign="center"
                        fontSize="xs"
                        fontWeight="medium"
                        color="fg.muted"
                        h="full"
                        align="center"
                        justify="center"
                      >
                        Nenhum hemocomponente encontrado.
                      </Flex>
                    ) : (
                      <Stack gap={0} divideY="1px" divideColor="border.subtle">
                        {hemocomponentes.map((item) => (
                          <Flex
                            key={item.id}
                            w="full"
                            p={4}
                            textAlign="left"
                            justify="space-between"
                            align="flex-start"
                            gap={4}
                            transition="background 0.15s"
                            bg={
                              itemEditando?.id === item.id
                                ? {
                                    base: "rgba(239, 246, 255, 0.6)",
                                    _dark: "rgba(23, 37, 84, 0.2)",
                                  }
                                : undefined
                            }
                            opacity={!item.ativo ? 0.6 : 1}
                            _hover={{
                              bg: {
                                base: "rgba(248, 250, 252, 0.8)",
                                _dark: "rgba(30, 41, 59, 0.4)",
                              },
                            }}
                          >
                            <Box flex={1} minW={0}>
                              <HStack
                                fontWeight="bold"
                                fontSize="sm"
                                color="fg.primary"
                                gap={2}
                              >
                                <Badge
                                  bg="bg.subtle"
                                  color="fg.secondary"
                                  px={2}
                                  py={0.5}
                                  rounded="md"
                                  fontSize="xs"
                                  fontFamily="mono"
                                >
                                  {item.codigo}
                                </Badge>
                                <Text truncate>{item.descricao}</Text>
                                {!item.ativo && (
                                  <Badge
                                    colorPalette="red"
                                    variant="subtle"
                                    fontSize="xs"
                                    px={2}
                                    py={0.5}
                                    rounded="full"
                                    fontWeight="semibold"
                                  >
                                    Inativo
                                  </Badge>
                                )}
                              </HStack>
                              <Flex
                                flexWrap="wrap"
                                align="center"
                                columnGap={4}
                                rowGap={1}
                                fontSize="xs"
                                color="fg.muted"
                                mt={1.5}
                              >
                                <HStack gap={1}>
                                  <Icon
                                    icon="lucide:clock"
                                    width={14}
                                    height={14}
                                  />
                                  <Text>
                                    {item.valor_validade}{" "}
                                    {item.unidade_validade}
                                  </Text>
                                </HStack>
                                <HStack gap={1}>
                                  <Icon
                                    icon="lucide:thermometer"
                                    width={14}
                                    height={14}
                                  />
                                  <Text>{item.temperatura}</Text>
                                </HStack>
                                <Badge
                                  bg="bg.subtle"
                                  color="fg.secondary"
                                  px={2}
                                  py={0.5}
                                  rounded="full"
                                  fontSize="xs"
                                  fontWeight="medium"
                                >
                                  {item.tipo_hemocomponente.replace(/_/g, " ")}
                                </Badge>
                              </Flex>
                            </Box>

                            <HStack gap={1} flexShrink={0}>
                              <Can permission="banco_sangue:hemocomponente:atualizar">
                                <IconButton
                                  type="button"
                                  onClick={() => handleEditarClick(item)}
                                  variant="ghost"
                                  size="sm"
                                  rounded="xl"
                                  color="fg.muted"
                                  _hover={{
                                    color: "blue.600",
                                    bg: { base: "blue.50", _dark: "slate.800" },
                                  }}
                                  title="Editar"
                                  aria-label="Editar hemocomponente"
                                >
                                  <Icon
                                    icon="lucide:pencil"
                                    width={16}
                                    height={16}
                                  />
                                </IconButton>
                                <IconButton
                                  type="button"
                                  onClick={() =>
                                    setItemParaAlternarStatus(item)
                                  }
                                  variant="ghost"
                                  size="sm"
                                  rounded="xl"
                                  color="fg.muted"
                                  _hover={
                                    item.ativo
                                      ? {
                                          color: "red.600",
                                          bg: {
                                            base: "red.50",
                                            _dark: "slate.800",
                                          },
                                        }
                                      : {
                                          color: "emerald.600",
                                          bg: {
                                            base: "emerald.50",
                                            _dark: "slate.800",
                                          },
                                        }
                                  }
                                  title={item.ativo ? "Desativar" : "Ativar"}
                                  aria-label={
                                    item.ativo
                                      ? "Desativar hemocomponente"
                                      : "Ativar hemocomponente"
                                  }
                                >
                                  {item.ativo ? (
                                    <Icon
                                      icon="lucide:alert-circle"
                                      width={16}
                                      height={16}
                                    />
                                  ) : (
                                    <Icon
                                      icon="lucide:refresh-cw"
                                      width={16}
                                      height={16}
                                    />
                                  )}
                                </IconButton>
                              </Can>
                              <Can permission="banco_sangue:hemocomponente:excluir">
                                <IconButton
                                  type="button"
                                  onClick={() => setItemParaExcluir(item)}
                                  variant="ghost"
                                  size="sm"
                                  rounded="xl"
                                  color="fg.muted"
                                  _hover={{
                                    color: "red.600",
                                    bg: { base: "red.50", _dark: "slate.800" },
                                  }}
                                  title="Excluir"
                                  aria-label="Excluir hemocomponente"
                                >
                                  <Icon
                                    icon="lucide:trash-2"
                                    width={16}
                                    height={16}
                                  />
                                </IconButton>
                              </Can>
                            </HStack>
                          </Flex>
                        ))}
                      </Stack>
                    )}
                  </Box>

                  {!loadingList && !erro && (
                    <Box
                      px={5}
                      py={3.5}
                      bg={{
                        base: "rgba(248, 250, 252, 0.6)",
                        _dark: "rgba(2, 6, 23, 0.4)",
                      }}
                      borderTopWidth="1px"
                      borderColor="border.subtle"
                      flexShrink={0}
                      mt="auto"
                    >
                      <Pagination
                        paginaAtual={paginaAtual}
                        totalPaginas={totalPaginas}
                        totalRegistros={totalRegistros}
                        onPageChange={setPaginaAtual}
                      />
                    </Box>
                  )}
                </Flex>
              </Flex>
            </Flex>
          </Flex>
        </Flex>

        <ConfirmDeleteModal
          isOpen={!!itemParaExcluir}
          title="Excluir Hemocomponente?"
          itemName={`${itemParaExcluir?.codigo} - ${itemParaExcluir?.descricao}`}
          isLoading={isExcluindo}
          onClose={() => setItemParaExcluir(null)}
          onConfirm={confirmarExclusao}
        />

        <InfoModal
          isOpen={!!itemParaAlternarStatus}
          onClose={() => setItemParaAlternarStatus(null)}
          title={
            itemParaAlternarStatus?.ativo
              ? "Desativar Hemocomponente?"
              : "Reativar Hemocomponente?"
          }
          icon={
            itemParaAlternarStatus?.ativo ? (
              <Box color="red.500">
                <Icon icon="lucide:alert-circle" width={48} height={48} />
              </Box>
            ) : (
              <Box color="emerald.500">
                <Icon icon="lucide:refresh-cw" width={48} height={48} />
              </Box>
            )
          }
          confirmText={
            itemParaAlternarStatus?.ativo ? "Sim, desativar" : "Sim, ativar"
          }
          cancelText="Voltar"
          confirmButtonColor={
            itemParaAlternarStatus?.ativo ? "red" : "emerald"
          }
          onConfirm={confirmarAlteracaoStatus}
          isLoading={isAlterandoStatus}
        >
          <Text color="fg.secondary">
            Tem certeza que deseja{" "}
            {itemParaAlternarStatus?.ativo ? "desativar" : "ativar"} o
            componente{" "}
            <chakra.strong color="fg.primary" textTransform="uppercase">
              {itemParaAlternarStatus?.codigo}
            </chakra.strong>
            ?
          </Text>
        </InfoModal>
      </ProtectedModal>
    </>
  );
}
