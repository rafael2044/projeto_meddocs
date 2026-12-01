"use client";

import { useState, FormEvent, useEffect } from "react";
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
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

  return (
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
        maxW="xl"
        overflow="hidden"
        direction="column"
        maxH="90vh"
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
              <Icon icon="lucide:plus" width={20} height={20} />
            </Flex>
            <Box>
              <Heading
                as="h2"
                fontSize="lg"
                fontWeight="bold"
                color="fg.primary"
                lineHeight="tight"
              >
                Nova Bolsa
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Entrada de hemocomponente no estoque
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
            _hover={{ color: "red.500", bg: { base: "slate.100", _dark: "slate.800" } }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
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
                <Flex
                  p={4}
                  bg={{ base: "red.50", _dark: "rgba(127, 29, 29, 0.2)" }}
                  borderWidth="1px"
                  borderColor={{ base: "red.200", _dark: "rgba(153, 27, 27, 0.5)" }}
                  rounded="xl"
                  align="center"
                  gap={3}
                  color={{ base: "red.600", _dark: "red.400" }}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={20} height={20} />
                  </Box>
                  <Text fontSize="xs" fontWeight="semibold">
                    {erro}
                  </Text>
                </Flex>
              )}

              <Box
                p={5}
                rounded="2xl"
                bg={{ base: "rgba(248, 250, 252, 0.7)", _dark: "rgba(30, 41, 59, 0.3)" }}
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
                      <Icon icon="lucide:droplet" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Dados da Bolsa
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Identificação, tipo sanguíneo e validade
                      </Text>
                    </Box>
                  </Flex>

                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        mb={1.5}
                      >
                        Código Externo / Identificador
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
                          <Icon icon="lucide:barcode" width={16} height={16} />
                        </Box>
                        <Input
                          type="text"
                          value={formData.codigo_externo}
                          onChange={(e) =>
                            setFormData({ ...formData, codigo_externo: e.target.value })
                          }
                          pl={10}
                          pr={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          placeholder="Ex: BOLSA12345"
                        />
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
                        Volume (ml)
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
                          <Icon icon="lucide:flask-conical" width={16} height={16} />
                        </Box>
                        <Input
                          type="number"
                          value={formData.volume_ml}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              volume_ml: Number(e.target.value),
                            })
                          }
                          pl={10}
                          pr={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                        />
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
                          const _col1 = createListCollection({ items: [...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((tipo) => ({ value: String(tipo), label: String(tipo) }))] });
                          return (
                            <Select.Root collection={_col1} value={String((formData.tipo_sanguineo) ?? '') !== '' ? [String(formData.tipo_sanguineo)] : []} onValueChange={(details) => setFormData({
                                ...formData,
                                tipo_sanguineo: (details.value[0] ?? '') as TipoSanguineo,
                              })} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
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
                        Hemocomponente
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
                          <Icon icon="lucide:layers" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col2 = createListCollection({ items: [{ value: String(0), label: "Selecione um componente", disabled: Boolean(true) }, ...hemocomponentes.map((h) => ({ value: String(h.id), label: `${h.descricao}(${h.codigo})` }))] });
                          return (
                            <Select.Root collection={_col2} value={String((formData.hemocomponente_id) ?? '') !== '' ? [String(formData.hemocomponente_id)] : []} onValueChange={(details) => setFormData({
                                ...formData,
                                hemocomponente_id: Number((details.value[0] ?? '')),
                              })} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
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
                    </Box>

                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        mb={1.5}
                      >
                        Data de Coleta
                      </chakra.label>
                      <Input
                        type="datetime-local"
                        value={formData.data_coleta}
                        onChange={(e) =>
                          setFormData({ ...formData, data_coleta: e.target.value })
                        }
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
                        Data de Validade
                      </chakra.label>
                      <Input
                        type="datetime-local"
                        value={formData.data_validade}
                        onChange={(e) =>
                          setFormData({ ...formData, data_validade: e.target.value })
                        }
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
                  </SimpleGrid>
                </Stack>
              </Box>
            </Stack>
          </Box>

          {/* Rodapé */}
          <Flex
            px={6}
            py={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg={{ base: "rgba(248, 250, 252, 0.8)", _dark: "rgba(2, 6, 23, 0.8)" }}
            justify="flex-end"
            gap={3}
            flexShrink={0}
          >
            <Button
              type="button"
              onClick={onClose}
              variant="ghost"
              size="sm"
              px={4}
              py={2.5}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              _hover={{ bg: { base: "rgba(226, 232, 240, 0.7)", _dark: "slate.800" } }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              colorPalette="blue"
              size="sm"
              px={5}
              py={2.5}
              h="auto"
              bg="blue.600"
              color="white"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              shadow="sm"
              _hover={{ bg: "blue.700" }}
              _disabled={{ bg: "slate.400", cursor: "not-allowed" }}
              gap={2}
            >
              {loading ? "Processando..." : "Registrar Bolsa"}
            </Button>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
