"use client";

import { useState, FormEvent, useEffect } from "react";
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import toast from "react-hot-toast";
import { bancoSangueService } from "@/services/bancoSangueService";
import { hemocomponenteService } from "@/services/hemocomponenteService";
import { TipoSanguineo, CreateBolsaDTO } from "@/types/internacao/bancoSangue";
import { Hemocomponente } from "@/types/internacao/hemocomponente";
import { AxiosError } from "axios";
import { ErrorResponse } from "@/types/core/error";
import { Icon } from "@iconify/react";

interface NovaBolsaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function NovaBolsaModal({
  isOpen,
  onClose,
  onSuccess,
}: NovaBolsaModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [hemocomponentes, setHemocomponentes] = useState<Hemocomponente[]>([]);

  // Helper para obter a data atual no fuso de Brasília formatada para o input
  const getBrazilNow = () => {
    const now = new Date();
    // sv-SE retorna YYYY-MM-DD HH:mm:ss, substituímos o espaço por T e pegamos os primeiros 16 caracteres
    return now
      .toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" })
      .replace(" ", "T")
      .slice(0, 16);
  };

  const [formData, setFormData] = useState<CreateBolsaDTO>({
    codigo_externo: "",
    tipo_sanguineo: "O+",
    hemocomponente_id: 0,
    volume_ml: 450,
    data_coleta: getBrazilNow(),
    data_validade: "",
  });

  useEffect(() => {
    if (isOpen) {
      setErro("");
      carregarHemocomponentes();
      setFormData({
        codigo_externo: "",
        tipo_sanguineo: "O+",
        hemocomponente_id: 0,
        volume_ml: 450,
        data_coleta: getBrazilNow(),
        data_validade: "",
      });
    }
  }, [isOpen]);

  async function carregarHemocomponentes() {
    try {
      const res = await hemocomponenteService.listar(0, 100, { ativo: true });
      setHemocomponentes(res.dados);
      if (res.dados.length > 0) {
        setFormData((prev) => ({
          ...prev,
          hemocomponente_id: res.dados[0].id,
        }));
      }
    } catch (error) {
      console.error("Erro ao carregar hemocomponentes:", error);
      toast.error("Erro ao carregar lista de hemocomponentes.");
    }
  }

  // Cálculo automático da validade baseado no hemocomponente selecionado
  useEffect(() => {
    if (
      formData.hemocomponente_id &&
      formData.data_coleta &&
      hemocomponentes.length > 0
    ) {
      const componente = hemocomponentes.find(
        (h) => h.id === formData.hemocomponente_id,
      );
      if (componente) {
        const dataColeta = new Date(formData.data_coleta);
        const dataValidade = new Date(dataColeta);

        if (componente.unidade_validade === "DIAS") {
          dataValidade.setDate(
            dataValidade.getDate() + componente.valor_validade,
          );
        } else {
          dataValidade.setHours(
            dataValidade.getHours() + componente.valor_validade,
          );
        }

        // Formata para o fuso de Brasília (YYYY-MM-DDTHH:mm)
        const formatted = dataValidade
          .toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" })
          .replace(" ", "T")
          .slice(0, 16);

        setFormData((prev) => ({ ...prev, data_validade: formatted }));
      }
    }
  }, [formData.hemocomponente_id, formData.data_coleta, hemocomponentes]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");

    if (
      !formData.codigo_externo ||
      !formData.data_validade ||
      !formData.hemocomponente_id
    ) {
      setErro("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    try {
      setLoading(true);

      // Adiciona o fuso horário de Brasília (-03:00) ao enviar para a API
      const payload: CreateBolsaDTO = {
        ...formData,
        data_coleta: `${formData.data_coleta}:00-03:00`,
        data_validade: `${formData.data_validade}:00-03:00`,
      };

      await bancoSangueService.criarBolsa(payload);
      toast.success("Bolsa registrada com sucesso!");
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || "Erro ao registrar bolsa.");
    } finally {
      setLoading(false);
    }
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
        maxW="xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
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
              BANCO DE SANGUE • ESTOQUE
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
              Nova Bolsa
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Entrada de hemocomponente no estoque com cálculo automático de validade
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

        {/* Corpo */}
        <chakra.form
          onSubmit={handleSubmit}
          flex={1}
          minH={0}
          display="flex"
          flexDirection="column"
          overflow="hidden"
        >
          <Box flex={1} overflowY="auto" p={6}>
            <Stack gap={5}>
              {erro && (
                <HStack
                  px={3.5}
                  py={2.5}
                  bg={{ base: "rose.50", _dark: "rgba(244, 63, 94, 0.12)" }}
                  color={{ base: "rose.700", _dark: "rose.300" }}
                  borderWidth="1px"
                  borderColor={{ base: "rose.200", _dark: "rgba(244, 63, 94, 0.3)" }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: "rose.600", _dark: "rose.400" }}
                  rounded="sm"
                  fontSize="xs"
                  gap={2.5}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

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
                      Dados da Bolsa
                    </Text>
                    <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                      Identificação, tipagem ABO/Rh, volume e janela de validade
                    </Text>
                  </Box>

                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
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
                        Código Externo <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="text"
                        value={formData.codigo_externo}
                        onChange={(e) =>
                          setFormData({ ...formData, codigo_externo: e.target.value })
                        }
                        h="38px"
                        px={3}
                        fontSize="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        rounded="sm"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        color={swissFgPrimary}
                        placeholder="Ex: BOLSA12345"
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
                        Volume (ml)
                      </chakra.label>
                      <Input
                        type="number"
                        value={formData.volume_ml}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            volume_ml: Number(e.target.value),
                          })
                        }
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
                        Tipo Sanguíneo <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      {(() => {
                        const _col1 = createListCollection({ items: [...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((tipo) => ({ value: String(tipo), label: String(tipo) }))] });
                        return (
                          <Select.Root collection={_col1} value={String((formData.tipo_sanguineo) ?? '') !== '' ? [String(formData.tipo_sanguineo)] : []} onValueChange={(details) => setFormData({
                              ...formData,
                              tipo_sanguineo: (details.value[0] ?? '') as TipoSanguineo,
                            })} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger h="38px" px={3} fontSize="sm" fontFamily="mono" fontWeight="600" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                                <Select.ValueText placeholder='Selecione...' truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                                  {_col1.items.map((item) => (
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
                        Hemocomponente <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      {(() => {
                        const _col2 = createListCollection({ items: [{ value: String(0), label: "Selecione um componente", disabled: Boolean(true) }, ...hemocomponentes.map((h) => ({ value: String(h.id), label: `${h.descricao} (${h.codigo})` }))] });
                        return (
                          <Select.Root collection={_col2} value={String((formData.hemocomponente_id) ?? '') !== '' ? [String(formData.hemocomponente_id)] : []} onValueChange={(details) => setFormData({
                              ...formData,
                              hemocomponente_id: Number((details.value[0] ?? '')),
                            })} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                                <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto">
                                  {_col2.items.map((item) => (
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
                        Data de Coleta <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="datetime-local"
                        value={formData.data_coleta}
                        onChange={(e) =>
                          setFormData({ ...formData, data_coleta: e.target.value })
                        }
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
                        Data de Validade <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="datetime-local"
                        value={formData.data_validade}
                        onChange={(e) =>
                          setFormData({ ...formData, data_validade: e.target.value })
                        }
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
                  </SimpleGrid>
                </Stack>
              </Box>
            </Stack>
          </Box>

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
            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
              * Campos obrigatórios
            </Text>
            <HStack gap={2}>
              <Button
                type="button"
                onClick={onClose}
                disabled={loading}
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
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                h="36px"
                px={5}
                bg={swissInk}
                color="white"
                rounded="sm"
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                _disabled={{ opacity: 0.5, cursor: "not-allowed" }}
                gap={1.5}
              >
                {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
                {loading ? "Processando..." : "Registrar Bolsa"}
              </Button>
            </HStack>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
