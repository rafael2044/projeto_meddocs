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

  const swissBorder = "border.subtle";
  const swissBorderStrong = "border.strong";
  const swissSurface = "bg.surface";
  const swissSubtle = "bg.subtle";
  const swissFgPrimary = "fg.primary";
  const swissFgSecondary = "fg.secondary";
  const swissFgMuted = "fg.muted";
  const swissAccent = { base: "brand.600", _dark: "brand.400" };
  const swissInk = { base: "brand.600", _dark: "brand.500" };
  const swissInkHover = { base: "brand.700", _dark: "brand.400" };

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
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          p={{ base: 2, sm: 4 }}
        >
          <Flex
            bg={swissSurface}
            borderWidth="1px"
            borderColor={swissBorder}
            borderTopWidth="2.5px"
            borderTopColor={swissAccent}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="6xl"
            overflow="hidden"
            direction="column"
            h="88vh"
            maxH="900px"
            style={{ fontFamily: "var(--font-public-sans), system-ui, sans-serif" }}
          >
            {/* Cabeçalho Editorial */}
            <Flex
              px={6}
              py={4.5}
              borderBottomWidth="1px"
              borderColor={swissBorder}
              justify="space-between"
              align="flex-start"
              gap={4}
              flexShrink={0}
            >
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={swissAccent}
                  mb={1}
                >
                  BANCO DE SANGUE • HEMOCOMPONENTES
                </Text>
                <Heading
                  as="h2"
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  color={swissFgPrimary}
                  style={{ fontFamily: "var(--font-libre-bodoni), Georgia, serif" }}
                >
                  Gestão de Hemocomponentes
                </Heading>
                <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                  Cadastro e configuração técnica de componentes do Banco de Sangue
                </Text>
              </Box>
              <IconButton
                type="button"
                onClick={onClose}
                aria-label="Fechar modal"
                variant="ghost"
                size="xs"
                h="30px"
                w="30px"
                rounded="sm"
                color={swissFgMuted}
                cursor="pointer"
                _hover={{ bg: swissSubtle, color: swissFgPrimary }}
              >
                <Icon icon="lucide:x" width={16} height={16} />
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
                borderColor={swissBorder}
                bg={swissSurface}
                overflowY="auto"
              >
                <Box
                  p={4}
                  rounded="sm"
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                >
                  <Stack gap={4}>
                    <Box pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.14em"
                        textTransform="uppercase"
                        color={swissFgPrimary}
                      >
                        {itemEditando
                          ? "01 / Editar Hemocomponente"
                          : "01 / Novo Hemocomponente"}
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                        Preencha os parâmetros técnicos do componente
                      </Text>
                    </Box>

                    {erro && (
                      <HStack
                        px={3.5}
                        py={2.5}
                        bg={{ base: "rose.50", _dark: "rgba(244, 63, 94, 0.12)" }}
                        color={{ base: "rose.700", _dark: "rose.300" }}
                        borderWidth="1px"
                        borderColor={{
                          base: "rose.200",
                          _dark: "rgba(244, 63, 94, 0.3)",
                        }}
                        borderLeftWidth="3px"
                        borderLeftColor={{ base: "rose.600", _dark: "rose.400" }}
                        rounded="sm"
                        fontSize="xs"
                        gap={2.5}
                      >
                        <Box flexShrink={0}>
                          <Icon
                            icon="lucide:alert-circle"
                            width={15}
                            height={15}
                          />
                        </Box>
                        <Text fontWeight="medium" wordBreak="break-word">
                          {erro}
                        </Text>
                      </HStack>
                    )}

                    <chakra.form onSubmit={handleSubmit}>
                      <Stack gap={4}>
                        <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                          <GridItem colSpan={{ base: 2, sm: 1 }}>
                            <chakra.label
                              display="block"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                              mb={1.5}
                            >
                              Código <Box as="span" color={swissAccent}>*</Box>
                            </chakra.label>
                            <Input
                              type="text"
                              value={codigo}
                              onChange={(e) => setCodigo(e.target.value)}
                              required
                              placeholder="Ex: CH01"
                              h="38px"
                              px={3}
                              fontSize="sm"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              rounded="sm"
                              borderColor={swissBorder}
                              bg={swissSurface}
                              color={swissFgPrimary}
                              _focus={{ borderColor: swissBorderStrong, boxShadow: "none" }}
                            />
                          </GridItem>

                          <GridItem colSpan={{ base: 2, sm: 1 }}>
                            <chakra.label
                              display="block"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                              mb={1.5}
                            >
                              Tipo de Componente <Box as="span" color={swissAccent}>*</Box>
                            </chakra.label>
                            {(() => {
                              const _col1 = createListCollection({ items: [...OPCOES_TIPO_HEMO.map((tipo) => ({ value: String(tipo), label: String(tipo.replace(/_/g, " ")) }))] });
                              return (
                                <Select.Root collection={_col1} value={String((tipoHemocomponente) ?? '') !== '' ? [String(tipoHemocomponente)] : []} onValueChange={(details) => setTipoHemocomponente((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                  <Select.HiddenSelect />
                                  <Select.Control>
                                    <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                      <Select.ValueText placeholder='Selecione...' truncate />
                                    </Select.Trigger>
                                    <Select.IndicatorGroup>
                                      <Select.Indicator />
                                    </Select.IndicatorGroup>
                                  </Select.Control>
                                  <Portal>
                                    <Select.Positioner zIndex={2000}>
                                      <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto">
                                        {_col1.items.map((item) => (
                                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                            <Select.ItemText>{item.label}</Select.ItemText>
                                            <Select.ItemIndicator color={swissAccent} />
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
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color={swissFgMuted}
                            mb={1.5}
                          >
                            Descrição <Box as="span" color={swissAccent}>*</Box>
                          </chakra.label>
                          <Textarea
                            value={descricao}
                            onChange={(e) => setDescricao(e.target.value)}
                            required
                            rows={2}
                            placeholder="Ex: Concentrado de Hemácias Filtrado e Irradiado"
                            px={3}
                            py={2}
                            fontSize="sm"
                            rounded="sm"
                            borderColor={swissBorder}
                            bg={swissSurface}
                            color={swissFgPrimary}
                            resize="none"
                            _focus={{ borderColor: swissBorderStrong, boxShadow: "none" }}
                          />
                        </Box>

                        <SimpleGrid columns={2} gap={4}>
                          <Box>
                            <chakra.label
                              display="block"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                              mb={1.5}
                            >
                              Tempo Valid. <Box as="span" color={swissAccent}>*</Box>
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
                              h="38px"
                              px={3}
                              fontSize="sm"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              rounded="sm"
                              borderColor={swissBorder}
                              bg={swissSurface}
                              color={swissFgPrimary}
                              _focus={{ borderColor: swissBorderStrong, boxShadow: "none" }}
                            />
                          </Box>

                          <Box>
                            <chakra.label
                              display="block"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                              mb={1.5}
                            >
                              Unidade <Box as="span" color={swissAccent}>*</Box>
                            </chakra.label>
                            {(() => {
                              const _col2 = createListCollection({ items: [...OPCOES_UNIDADE_TEMPO.map((unidade) => ({ value: String(unidade), label: String(unidade) }))] });
                              return (
                                <Select.Root collection={_col2} value={String((unidadeValidade) ?? '') !== '' ? [String(unidadeValidade)] : []} onValueChange={(details) => setUnidadeValidade((details.value[0] ?? ''))} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                                  <Select.HiddenSelect />
                                  <Select.Control>
                                    <Select.Trigger aria-required="true" h="38px" px={3} fontSize="sm" fontFamily="mono" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                      <Select.ValueText placeholder='Selecione...' truncate />
                                    </Select.Trigger>
                                    <Select.IndicatorGroup>
                                      <Select.Indicator />
                                    </Select.IndicatorGroup>
                                  </Select.Control>
                                  <Portal>
                                    <Select.Positioner zIndex={2000}>
                                      <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                                        {_col2.items.map((item) => (
                                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" fontFamily="mono" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                            <Select.ItemText>{item.label}</Select.ItemText>
                                            <Select.ItemIndicator color={swissAccent} />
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
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color={swissFgMuted}
                            mb={1.5}
                          >
                            Temp. Armazenamento <Box as="span" color={swissAccent}>*</Box>
                          </chakra.label>
                          <Input
                            type="text"
                            value={temperatura}
                            onChange={(e) => setTemperatura(e.target.value)}
                            required
                            placeholder="Ex: 2°C a 6°C"
                            h="38px"
                            px={3}
                            fontSize="sm"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            rounded="sm"
                            borderColor={swissBorder}
                            bg={swissSurface}
                            color={swissFgPrimary}
                            _focus={{ borderColor: swissBorderStrong, boxShadow: "none" }}
                          />
                        </Box>

                        <Stack gap={2} pt={1}>
                          <Can permission="banco_sangue:hemocomponente:criar">
                            <Button
                              type="submit"
                              disabled={
                                loadingForm ||
                                !codigo.trim() ||
                                !descricao.trim()
                              }
                              w="full"
                              h="36px"
                              rounded="sm"
                              fontWeight="600"
                              letterSpacing="0.02em"
                              fontSize="xs"
                              bg={swissInk}
                              color="white"
                              cursor="pointer"
                              _hover={{ bg: swissInkHover }}
                              _disabled={{ opacity: 0.5, cursor: "not-allowed" }}
                              gap={1.5}
                            >
                              {loadingForm ? (
                                <Spinner size="xs" color="white" />
                              ) : itemEditando ? (
                                <>
                                  <Icon
                                    icon="lucide:check"
                                    width={14}
                                    height={14}
                                  />
                                  Atualizar
                                </>
                              ) : (
                                <>
                                  <Icon
                                    icon="lucide:plus"
                                    width={14}
                                    height={14}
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
                              h="36px"
                              variant="outline"
                              bg={swissSurface}
                              borderColor={swissBorder}
                              color={swissFgSecondary}
                              _hover={{
                                borderColor: swissBorderStrong,
                                color: swissFgPrimary,
                              }}
                              fontWeight="600"
                              fontSize="xs"
                              rounded="sm"
                              cursor="pointer"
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
                bg={swissSubtle}
                direction="column"
                minH={0}
              >
                <Box mb={4} flexShrink={0}>
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.14em"
                    textTransform="uppercase"
                    color={swissFgPrimary}
                  >
                    02 / Componentes Cadastrados
                  </Text>
                  <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                    Pesquise, edite ou altere a disponibilidade dos hemocomponentes
                  </Text>
                </Box>

                <Flex
                  direction={{ base: "column", sm: "row" }}
                  gap={2.5}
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
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color={swissFgMuted}
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={15} height={15} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por código ou descrição..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      w="full"
                      h="38px"
                      pl={9}
                      pr={20}
                      fontSize="sm"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: "none" }}
                    />
                    <Button
                      type="submit"
                      position="absolute"
                      right={1.5}
                      top="50%"
                      transform="translateY(-50%)"
                      px={3}
                      h="28px"
                      bg={swissInk}
                      _hover={{ bg: swissInkHover }}
                      color="white"
                      rounded="sm"
                      fontSize="11px"
                      fontWeight="600"
                      cursor="pointer"
                    >
                      Buscar
                    </Button>
                  </chakra.form>

                  <Box minW="128px">
                    {(() => {
                      const _col3 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "all", label: "Todos" }] });
                      return (
                        <Select.Root collection={_col3} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                          setFiltroAtivo((details.value[0] ?? ''));
                          setPaginaAtual(1);
                        }} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h="38px" px={3} fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                              <Select.ValueText placeholder='Selecione...' truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                                {_col3.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={swissAccent} />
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
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  rounded="sm"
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
                        <Spinner size="md" color={swissAccent} />
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="600"
                          color={swissFgMuted}
                        >
                          CARREGANDO...
                        </Text>
                      </Flex>
                    ) : hemocomponentes.length === 0 ? (
                      <Flex
                        p={8}
                        textAlign="center"
                        fontSize="xs"
                        fontWeight="medium"
                        color={swissFgMuted}
                        h="full"
                        align="center"
                        justify="center"
                      >
                        Nenhum hemocomponente encontrado.
                      </Flex>
                    ) : (
                      <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                        {hemocomponentes.map((item) => (
                          <Flex
                            key={item.id}
                            w="full"
                            px={4}
                            py={3.5}
                            textAlign="left"
                            justify="space-between"
                            align="flex-start"
                            gap={4}
                            transition="background 0.15s"
                            bg={
                              itemEditando?.id === item.id
                                ? { base: "brand.50", _dark: "brand.900/45" }
                                : undefined
                            }
                            borderLeftWidth={itemEditando?.id === item.id ? "3px" : "0px"}
                            borderLeftColor={swissAccent}
                            opacity={!item.ativo ? 0.6 : 1}
                            _hover={{
                              bg: swissSubtle,
                            }}
                          >
                            <Box flex={1} minW={0}>
                              <HStack
                                fontWeight="600"
                                fontSize="sm"
                                color={swissFgPrimary}
                                gap={2}
                              >
                                <Badge
                                  bg={swissSubtle}
                                  color={swissFgSecondary}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  px={1.5}
                                  py={0.5}
                                  rounded="xs"
                                  fontSize="11px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  fontVariantNumeric="tabular-nums"
                                >
                                  {item.codigo}
                                </Badge>
                                <Text truncate>{item.descricao}</Text>
                                {!item.ativo && (
                                  <Badge
                                    bg={{ base: "rose.50", _dark: "rgba(244, 63, 94, 0.14)" }}
                                    color={{ base: "rose.700", _dark: "rose.300" }}
                                    borderWidth="1px"
                                    borderColor={{ base: "rose.200", _dark: "rgba(244, 63, 94, 0.3)" }}
                                    fontSize="10px"
                                    fontFamily="mono"
                                    textTransform="uppercase"
                                    px={1.5}
                                    py={0.5}
                                    rounded="xs"
                                    fontWeight="700"
                                  >
                                    Inativo
                                  </Badge>
                                )}
                              </HStack>
                              <Flex
                                flexWrap="wrap"
                                align="center"
                                columnGap={3}
                                rowGap={1}
                                fontSize="11px"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                color={swissFgMuted}
                                mt={1.5}
                              >
                                <HStack gap={1}>
                                  <Icon
                                    icon="lucide:clock"
                                    width={12}
                                    height={12}
                                  />
                                  <Text>
                                    {item.valor_validade}{" "}
                                    {item.unidade_validade}
                                  </Text>
                                </HStack>
                                <HStack gap={1}>
                                  <Icon
                                    icon="lucide:thermometer"
                                    width={12}
                                    height={12}
                                  />
                                  <Text>{item.temperatura}</Text>
                                </HStack>
                                <Badge
                                  bg={swissSubtle}
                                  color={swissFgSecondary}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  px={1.5}
                                  py={0.5}
                                  rounded="xs"
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="600"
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
                                  size="xs"
                                  h="28px"
                                  w="28px"
                                  rounded="sm"
                                  color={swissFgMuted}
                                  cursor="pointer"
                                  _hover={{
                                    color: swissAccent,
                                    bg: { base: "brand.50", _dark: "brand.900/45" },
                                  }}
                                  title="Editar"
                                  aria-label="Editar hemocomponente"
                                >
                                  <Icon
                                    icon="lucide:pencil"
                                    width={15}
                                    height={15}
                                  />
                                </IconButton>
                                <IconButton
                                  type="button"
                                  onClick={() =>
                                    setItemParaAlternarStatus(item)
                                  }
                                  variant="ghost"
                                  size="xs"
                                  h="28px"
                                  w="28px"
                                  rounded="sm"
                                  color={swissFgMuted}
                                  cursor="pointer"
                                  _hover={
                                    item.ativo
                                      ? {
                                          color: { base: "rose.600", _dark: "rose.400" },
                                          bg: {
                                            base: "rose.50",
                                            _dark: "rgba(244, 63, 94, 0.14)",
                                          },
                                        }
                                      : {
                                          color: { base: "emerald.600", _dark: "emerald.400" },
                                          bg: {
                                            base: "emerald.50",
                                            _dark: "rgba(16, 185, 129, 0.14)",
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
                                      width={15}
                                      height={15}
                                    />
                                  ) : (
                                    <Icon
                                      icon="lucide:refresh-cw"
                                      width={15}
                                      height={15}
                                    />
                                  )}
                                </IconButton>
                              </Can>
                              <Can permission="banco_sangue:hemocomponente:excluir">
                                <IconButton
                                  type="button"
                                  onClick={() => setItemParaExcluir(item)}
                                  variant="ghost"
                                  size="xs"
                                  h="28px"
                                  w="28px"
                                  rounded="sm"
                                  color={swissFgMuted}
                                  cursor="pointer"
                                  _hover={{
                                    color: { base: "rose.600", _dark: "rose.400" },
                                    bg: { base: "rose.50", _dark: "rgba(244, 63, 94, 0.14)" },
                                  }}
                                  title="Excluir"
                                  aria-label="Excluir hemocomponente"
                                >
                                  <Icon
                                    icon="lucide:trash-2"
                                    width={15}
                                    height={15}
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
                      px={4}
                      py={3}
                      bg={swissSubtle}
                      borderTopWidth="1px"
                      borderColor={swissBorder}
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

            {/* Rodapé Editorial */}
            <Flex
              px={6}
              py={3.5}
              borderTopWidth="1px"
              borderColor={swissBorder}
              bg={swissSubtle}
              align="center"
              justify="space-between"
              gap={3}
              flexShrink={0}
            >
              <Text
                fontSize="11px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                color={swissFgMuted}
              >
                {totalRegistros}{' '}
                {totalRegistros === 1 ? 'componente cadastrado' : 'componentes cadastrados'}
              </Text>
              <Button
                type="button"
                onClick={onClose}
                variant="outline"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                Fechar
              </Button>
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
