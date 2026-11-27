"use client";

import { useState, FormEvent, useEffect } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  Textarea,
  VStack,
  chakra,
} from "@chakra-ui/react";
import { Icon } from "@iconify/react";
import toast from "react-hot-toast";
import { atendimentoService } from "@/services/atendimentoService";
import { Atendimento, StatusAtendimento } from "@/types/assistencial/atendimento";
import { maskCPF } from "@/utils/masks";
import { AxiosError } from "axios";
import { ErrorResponse } from "@/types/core/error";

interface TriagemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  atendimento: Atendimento;
}

export function TriagemModal({
  isOpen,
  onClose,
  onSuccess,
  atendimento,
}: TriagemModalProps) {
  const [loading, setLoading] = useState(false);

  // Estados do formulário
  const [queixaPrincipal, setQueixaPrincipal] = useState("");
  const [pressaoArterial, setPressaoArterial] = useState("");
  const [frequenciaCardiaca, setFrequenciaCardiaca] = useState("");
  const [frequenciaRespiratoria, setFrequenciaRespiratoria] = useState("");
  const [saturacao, setSaturacao] = useState("");
  const [temperatura, setTemperatura] = useState("");
  const [escalaDor, setEscalaDor] = useState("");

  useEffect(() => {
    if (isOpen) {
      setQueixaPrincipal(atendimento?.queixa_principal || "");
      setPressaoArterial(atendimento?.pressao_arterial || "");
      setFrequenciaCardiaca(atendimento?.frequencia_card?.toString() || "");
      setFrequenciaRespiratoria(
        atendimento?.frequencia_respiratoria?.toString() || "",
      );
      setSaturacao(atendimento?.saturacao_oxigenio?.toString() || "");
      setTemperatura(atendimento?.temperatura?.toString() || "");
      setEscalaDor(atendimento?.escala_de_dor?.toString() || "");
    }
  }, [isOpen, atendimento]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        queixa_principal: queixaPrincipal.toUpperCase(),
        pressao_arterial: pressaoArterial,
        frequencia_card: Number(frequenciaCardiaca),
        frequencia_respiratoria: Number(frequenciaRespiratoria),
        saturacao_oxigenio: Number(saturacao),
        temperatura: Number(temperatura),
        escala_de_dor: Number(escalaDor),
        data_termino_triagem: new Date().toISOString(),
        status: StatusAtendimento.AGUARDANDO_ATENDIMENTO,
      };

      await atendimentoService.update(atendimento.id, payload);
      onClose();
      if (onSuccess) onSuccess();
      toast.success("Triagem registrada com sucesso!");
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        "Erro ao registrar a triagem. Tente novamente." +
          (axiosError.response?.data.detail || axiosError.message),
      );
    } finally {
      setLoading(false);
    }
  };

  const calcularIdade = (dataStr?: string) => {
    if (!dataStr) return "--";
    const hoje = new Date();
    const nascimento = new Date(dataStr);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const m = hoje.getMonth() - nascimento.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < nascimento.getDate())) {
      idade--;
    }
    return idade;
  };

  const inputStyles = {
    w: "full",
    pl: 10,
    pr: 3.5,
    py: 2.5,
    h: "auto",
    fontSize: "sm",
    rounded: "xl",
    borderWidth: "1px",
    borderColor: "border.subtle",
    bg: "bg.surface",
    color: "fg.primary",
    _placeholder: { color: "fg.muted" },
    _focus: { borderColor: "blue.500", boxShadow: "0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)" },
  };

  const labelStyles = {
    display: "block",
    fontSize: "xs",
    fontWeight: "semibold",
    color: "fg.secondary",
    mb: 1.5,
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={100}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="2xl"
        w="full"
        maxW="2xl"
        direction="column"
        overflow="hidden"
        maxH="92vh"
      >
        {/* Header */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: "blue.100", _dark: "blue.900/30" }}
              align="center"
              justify="center"
              color={{ base: "blue.600", _dark: "blue.400" }}
              flexShrink={0}
            >
              <Icon icon="mdi:clipboard-vitals" width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Nova Triagem
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Registro de queixa principal e sinais vitais do paciente
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            onClick={onClose}
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            aria-label="Fechar"
            title="Fechar"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Form Body */}
        <Box flex={1} overflowY="auto">
          <chakra.form id="triagem-form" onSubmit={handleSubmit}>
            <VStack p={6} gap={5} align="stretch">
              {/* Informações do Paciente */}
              {atendimento?.paciente && (
                <Flex
                  p={4}
                  bg={{ base: "blue.50", _dark: "blue.900/20" }}
                  borderWidth="1px"
                  borderColor={{ base: "blue.200", _dark: "blue.800/50" }}
                  rounded="2xl"
                  direction={{ base: "column", sm: "row" }}
                  align={{ sm: "center" }}
                  justify="space-between"
                  gap={4}
                >
                  <HStack gap={3.5}>
                    <Flex
                      w={11}
                      h={11}
                      bg={{ base: "blue.100", _dark: "blue.900/50" }}
                      rounded="xl"
                      align="center"
                      justify="center"
                      color={{ base: "blue.600", _dark: "blue.400" }}
                      fontWeight="bold"
                      fontSize="md"
                      flexShrink={0}
                    >
                      {atendimento.paciente.nome.charAt(0)}
                    </Flex>
                    <Box>
                      <Heading as="h4" fontWeight="semibold" color="fg.primary" fontSize="sm">
                        {atendimento.paciente.nome}
                      </Heading>
                      <Flex flexWrap="wrap" align="center" gap={3} mt={1}>
                        <HStack gap={1} fontSize="xs" fontWeight="medium" color="fg.secondary">
                          <Box color="fg.muted">
                            <Icon icon="lucide:credit-card" width={14} height={14} />
                          </Box>
                          <Text>{maskCPF(atendimento.paciente.cpf)}</Text>
                        </HStack>
                        <HStack gap={1} fontSize="xs" fontWeight="medium" color="fg.secondary">
                          <Box color="fg.muted">
                            <Icon icon="lucide:calendar" width={14} height={14} />
                          </Box>
                          <Text>
                            {calcularIdade(atendimento.paciente.data_nascimento)} anos
                          </Text>
                        </HStack>
                      </Flex>
                    </Box>
                  </HStack>
                  <Box flexShrink={0}>
                    <Box
                      as="span"
                      display="inline-flex"
                      alignItems="center"
                      px={3}
                      py={1}
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg="blue.600"
                      color="white"
                      boxShadow="2xs"
                      fontFamily="mono"
                    >
                      Ficha #{atendimento.num_ficha || atendimento.id}
                    </Box>
                  </Box>
                </Flex>
              )}

              {/* Seção 1: Queixa Principal */}
              <VStack
                p={5}
                rounded="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap={4}
                align="stretch"
              >
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: "blue.100", _dark: "blue.900/30" }}
                    color={{ base: "blue.600", _dark: "blue.400" }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:file-text" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Queixa Principal
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Relato inicial e sintomas informados pelo paciente
                    </Text>
                  </Box>
                </HStack>

                <Box>
                  <chakra.label {...labelStyles}>
                    Descrição dos Sintomas{" "}
                    <chakra.span color="rose.500">*</chakra.span>
                  </chakra.label>
                  <Textarea
                    required
                    placeholder="Descreva os sintomas relatados pelo paciente..."
                    value={queixaPrincipal}
                    onChange={(e) => setQueixaPrincipal(e.target.value)}
                    rows={3}
                    w="full"
                    px={3.5}
                    py={2.5}
                    fontSize="sm"
                    rounded="xl"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    _placeholder={{ color: "fg.muted" }}
                    _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)" }}
                    resize="none"
                  />
                </Box>
              </VStack>

              {/* Seção 2: Sinais Vitais */}
              <VStack
                p={5}
                rounded="2xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                gap={4}
                align="stretch"
              >
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: "blue.100", _dark: "blue.900/30" }}
                    color={{ base: "blue.600", _dark: "blue.400" }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:activity" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Sinais Vitais
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Parâmetros clínicos aferidos na triagem
                    </Text>
                  </Box>
                </HStack>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label {...labelStyles}>Pressão Arterial (mmHg)</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:heart-pulse" width={16} height={16} />
                      </Box>
                      <Input
                        type="text"
                        placeholder="Ex: 120x80"
                        value={pressaoArterial}
                        onChange={(e) => setPressaoArterial(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Frequência Cardíaca (bpm)</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:activity" width={16} height={16} />
                      </Box>
                      <Input
                        type="number"
                        placeholder="Ex: 85"
                        value={frequenciaCardiaca}
                        onChange={(e) => setFrequenciaCardiaca(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Frequência Respiratória (irpm)</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:wind" width={16} height={16} />
                      </Box>
                      <Input
                        type="number"
                        placeholder="Ex: 18"
                        value={frequenciaRespiratoria}
                        onChange={(e) => setFrequenciaRespiratoria(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>SatO2 (%)</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:droplet" width={16} height={16} />
                      </Box>
                      <Input
                        type="number"
                        placeholder="Ex: 96"
                        value={saturacao}
                        onChange={(e) => setSaturacao(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Temperatura (°C)</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:thermometer" width={16} height={16} />
                      </Box>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="Ex: 36.5"
                        value={temperatura}
                        onChange={(e) => setTemperatura(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>

                  <Box>
                    <chakra.label {...labelStyles}>Escala de Dor (0-10)</chakra.label>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:gauge" width={16} height={16} />
                      </Box>
                      <Input
                        type="number"
                        min="0"
                        max="10"
                        placeholder="0 = sem dor, 10 = pior dor"
                        value={escalaDor}
                        onChange={(e) => setEscalaDor(e.target.value)}
                        {...inputStyles}
                      />
                    </Box>
                  </Box>
                </SimpleGrid>
              </VStack>
            </VStack>
          </chakra.form>
        </Box>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          align="center"
          justify="end"
          gap={2.5}
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={onClose}
            disabled={loading}
            variant="outline"
            bg="bg.surface"
            borderColor="border.subtle"
            color="fg.secondary"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            px={4}
            py={2.5}
            h="auto"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="triagem-form"
            disabled={loading}
            colorPalette="blue"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            px={5}
            py={2.5}
            h="auto"
            boxShadow="xs"
            gap={2}
          >
            {loading ? (
              <Spinner size="xs" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            Finalizar Triagem
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
