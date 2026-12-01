'use client';

import { useState, FormEvent, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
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
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { AxiosError } from 'axios';

import { pacienteService } from '@/services/pacienteService';
import { PacienteFormData, Paciente } from '@/types/assistencial/paciente';
import { maskCPF, maskTelefone, maskCartaoSUS, removerMascara } from '@/utils/masks';
import { ErrorResponse } from '@/types/core/error';

interface PacienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pacienteParaEditar?: Paciente | null;
  onPacienteCreated?: (paciente: Paciente) => void;
}

export function PacienteFormModal({
  isOpen,
  onClose,
  onSuccess,
  pacienteParaEditar,
  onPacienteCreated,
}: PacienteFormModalProps) {
  const estadoInicial: PacienteFormData = {
    nome: '',
    cpf: '',
    data_nascimento: '',
    telefone: '',
    email: '',
    cartao_sus: '',
    endereco: '',
    raca_cor: '',
    religiao: '',
    sexo: '',
    nome_mae: '',
    nome_pai: '',
  };

  const [formData, setFormData] = useState<PacienteFormData>(estadoInicial);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setErro('');
    if (isOpen && pacienteParaEditar) {
      setFormData({
        nome: pacienteParaEditar.nome || '',
        cpf: maskCPF(pacienteParaEditar.cpf || ''),
        data_nascimento: pacienteParaEditar.data_nascimento
          ? pacienteParaEditar.data_nascimento.split('T')[0]
          : '',
        telefone: maskTelefone(pacienteParaEditar.telefone || ''),
        email: pacienteParaEditar.email || '',
        cartao_sus: maskCartaoSUS(pacienteParaEditar.cartao_sus || ''),
        endereco: pacienteParaEditar.endereco || '',
        raca_cor: pacienteParaEditar.raca_cor || '',
        religiao: pacienteParaEditar.religiao || '',
        sexo: pacienteParaEditar.sexo || '',
        nome_mae: pacienteParaEditar.nome_mae || '',
        nome_pai: pacienteParaEditar?.nome_pai || '',
      });
    } else if (isOpen) {
      setFormData(estadoInicial);
    }
  }, [isOpen, pacienteParaEditar]);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (!name) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.trim().length < 3) return setErro('Informe o nome completo do paciente (mínimo 3 caracteres).');
    if (removerMascara(formData.cpf).length !== 11) return setErro('O CPF informado deve conter 11 dígitos válidos.');
    if (!formData.sexo) return setErro('Selecione o sexo do paciente.');
    if (!formData.raca_cor) return setErro('Selecione a raça/cor do paciente.');
    if (!formData.religiao) return setErro('Selecione a religião do paciente.');

    setLoading(true);
    setErro('');

    try {
      const payload = {
        ...formData,
        cpf: removerMascara(formData.cpf),
        cartao_sus: removerMascara(formData.cartao_sus || '') || undefined,
        telefone: removerMascara(formData.telefone || '') || undefined,
        email: formData.email || undefined,
        nome_pai: formData.nome_pai || undefined,
        endereco: formData.endereco || undefined,
      };

      if (pacienteParaEditar) {
        await pacienteService.atualizar(pacienteParaEditar.id, payload);
        toast.success('Paciente atualizado!');
        onSuccess();
        onClose();
      } else {
        const novoPaciente = await pacienteService.criar(payload);
        toast.success('Paciente cadastrado!');
        onSuccess();
        if (onPacienteCreated && novoPaciente) {
          onPacienteCreated(novoPaciente);
        }
        setFormData(estadoInicial);
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao salvar paciente.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyles = {
    w: 'full',
    pl: 10,
    pr: 3.5,
    py: 2.5,
    fontSize: 'sm',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: 'border.subtle',
    bg: 'bg.surface',
    color: 'fg.primary',
    _focus: { borderColor: 'blue.500' },
  } as const;

  const labelStyles = {
    display: 'block',
    fontSize: 'xs',
    fontWeight: 'semibold',
    color: 'fg.secondary',
    mb: 1.5,
  } as const;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="3xl"
        overflow="hidden"
        direction="column"
        maxH="92vh"
      >
        {/* CABEÇALHO DO MODAL */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon
                icon={pacienteParaEditar ? 'lucide:user-pen' : 'lucide:user-plus'}
                width={20}
                height={20}
              />
            </Flex>
            <Box>
              <HStack gap={2}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {pacienteParaEditar ? 'Editar Cadastro do Paciente' : 'Novo Cadastro de Paciente'}
                </Heading>
                <Badge
                  display={{ base: 'none', sm: 'inline-flex' }}
                  px={2}
                  py={0.5}
                  rounded="md"
                  fontSize="2xs"
                  fontWeight="semibold"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  textTransform="none"
                >
                  {pacienteParaEditar ? `ID #${pacienteParaEditar.id}` : 'Prontuário Geral'}
                </Badge>
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Preencha os dados obrigatórios (<Text as="span" color="rose.500" fontWeight="bold">*</Text>) para manter o prontuário atualizado
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            rounded="xl"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO DO FORMULÁRIO */}
        <Box p={6} overflowY="auto" flex={1}>
          <Stack gap={6}>
            {erro && (
              <HStack
                p={3.5}
                bg={{ base: 'rose.50', _dark: 'rgba(76, 5, 25, 0.4)' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                gap={2.5}
              >
                <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text as="span">{erro}</Text>
              </HStack>
            )}

            <chakra.form id="paciente-form" onSubmit={handleSubmit}>
              <Stack gap={6}>
                {/* SEÇÃO 1: IDENTIFICAÇÃO BÁSICA */}
                <Box
                  p={5}
                  rounded="2xl"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Stack gap={4}>
                    <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:id-card" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          1. Identificação Civil e Documentos
                        </Heading>
                        <Text fontSize="2xs" color="fg.muted">
                          Dados principais para abertura de ficha e emissão de documentos médicos
                        </Text>
                      </Box>
                    </HStack>

                    <Grid templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }} gap={4}>
                      <GridItem colSpan={{ base: 1, sm: 12 }}>
                        <Text as="label" {...labelStyles}>
                          Nome Completo <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:user" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="nome"
                            placeholder="Ex.: Maria Aparecida dos Santos"
                            value={formData.nome}
                            onChange={handleChange}
                            required
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <Text as="label" {...labelStyles}>
                          CPF <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:fingerprint" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="cpf"
                            placeholder="000.000.000-00"
                            value={formData.cpf}
                            onChange={(e) => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                            required
                            fontFamily="mono"
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <Text as="label" {...labelStyles}>
                          Data de Nascimento <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:calendar" width={16} height={16} />
                          </Box>
                          <Input
                            type="date"
                            name="data_nascimento"
                            value={formData.data_nascimento}
                            onChange={handleChange}
                            required
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <Text as="label" {...labelStyles}>
                          Cartão Nacional de Saúde (SUS)
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:credit-card" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="cartao_sus"
                            placeholder="000 0000 0000 0000"
                            value={formData.cartao_sus}
                            onChange={(e) =>
                              setFormData({ ...formData, cartao_sus: maskCartaoSUS(e.target.value) })
                            }
                            fontFamily="mono"
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 6 }}>
                        <Text as="label" {...labelStyles}>
                          Sexo Biológico / Identidade <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:venus-and-mars" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col1 = createListCollection({ items: [{ value: '', label: "Selecione..." }, { value: "M", label: "Masculino" }, { value: "F", label: "Feminino" }, { value: "O", label: "Outro" }] });
                            return (
                              <Select.Root collection={_col1} value={[String((formData.sexo) ?? '')]} onValueChange={(details) => (handleChange)({ target: { value: details.value[0] ?? '', name: "sexo" }, currentTarget: { value: details.value[0] ?? '', name: "sexo" } } as never)} name="sexo" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                                    <Select.ValueText placeholder="Selecione..." truncate />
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
                      </GridItem>
                    </Grid>
                  </Stack>
                </Box>

                {/* SEÇÃO 2: DADOS COMPLEMENTARES E FILIAÇÃO */}
                <Box
                  p={5}
                  rounded="2xl"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Stack gap={4}>
                    <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:users" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          2. Perfil Demográfico e Filiação
                        </Heading>
                        <Text fontSize="2xs" color="fg.muted">
                          Informações exigidas no prontuário hospitalar e censo clínico
                        </Text>
                      </Box>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <Text as="label" {...labelStyles}>
                          Raça / Cor <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:globe" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...['Branca', 'Preta', 'Parda', 'Amarela', 'Indígena', 'Sem Informação'].map((c) => ({ value: String(c), label: String(c) }))] });
                            return (
                              <Select.Root collection={_col2} value={[String((formData.raca_cor) ?? '')]} onValueChange={(details) => (handleChange)({ target: { value: details.value[0] ?? '', name: "raca_cor" }, currentTarget: { value: details.value[0] ?? '', name: "raca_cor" } } as never)} name="raca_cor" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                                    <Select.ValueText placeholder="Selecione..." truncate />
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
                        <Text as="label" {...labelStyles}>
                          Religião <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:heart-handshake" width={16} height={16} />
                          </Box>
                          {(() => {
                            const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...[
                                'Católica',
                                'Evangélica',
                                'Espírita',
                                'Matriz Africana',
                                'Judaica',
                                'Islâmica',
                                'Sem Religião',
                                'Outra',
                              ].map((r) => ({ value: String(r), label: String(r) }))] });
                            return (
                              <Select.Root collection={_col3} value={[String((formData.religiao) ?? '')]} onValueChange={(details) => (handleChange)({ target: { value: details.value[0] ?? '', name: "religiao" }, currentTarget: { value: details.value[0] ?? '', name: "religiao" } } as never)} name="religiao" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" pl={10} pr={8} rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary" fontSize="sm">
                                    <Select.ValueText placeholder="Selecione..." truncate />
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
                      </Box>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <Text as="label" {...labelStyles}>
                          Nome Completo da Mãe <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:user-check" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="nome_mae"
                            placeholder="Nome completo da filiação materna"
                            value={formData.nome_mae}
                            onChange={handleChange}
                            required
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <Text as="label" {...labelStyles}>
                          Nome Completo do Pai
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:user" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="nome_pai"
                            placeholder="Nome completo da filiação paterna (opcional)"
                            value={formData.nome_pai}
                            onChange={handleChange}
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>
                    </SimpleGrid>
                  </Stack>
                </Box>

                {/* SEÇÃO 3: CONTATO E ENDEREÇO */}
                <Box
                  p={5}
                  rounded="2xl"
                  bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Stack gap={4}>
                    <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'emerald.100', _dark: 'emerald.950' }}
                        color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:map-pin" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          3. Contato e Localização
                        </Heading>
                        <Text fontSize="2xs" color="fg.muted">
                          Meios de comunicação para avisos de exames, consultas e endereço residencial
                        </Text>
                      </Box>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <Text as="label" {...labelStyles}>
                          Telefone / WhatsApp
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:phone" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="telefone"
                            placeholder="(00) 00000-0000"
                            value={formData.telefone}
                            onChange={(e) =>
                              setFormData({ ...formData, telefone: maskTelefone(e.target.value) })
                            }
                            {...inputStyles}
                          />
                        </Box>
                      </Box>

                      <Box>
                        <Text as="label" {...labelStyles}>
                          E-mail
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:mail" width={16} height={16} />
                          </Box>
                          <Input
                            type="email"
                            name="email"
                            placeholder="paciente@email.com"
                            value={formData.email}
                            onChange={handleChange}
                            textTransform="lowercase"
                            {...inputStyles}
                          />
                        </Box>
                      </Box>

                      <GridItem colSpan={{ base: 1, sm: 2 }}>
                        <Text as="label" {...labelStyles}>
                          Endereço Completo
                        </Text>
                        <Box position="relative">
                          <Box
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                            display="inline-flex"
                          >
                            <Icon icon="lucide:home" width={16} height={16} />
                          </Box>
                          <Input
                            type="text"
                            name="endereco"
                            placeholder="Rua, Número, Bairro, Cidade - UF, CEP"
                            value={formData.endereco}
                            onChange={handleChange}
                            {...inputStyles}
                          />
                        </Box>
                      </GridItem>
                    </SimpleGrid>
                  </Stack>
                </Box>
              </Stack>
            </chakra.form>
          </Stack>
        </Box>

        {/* RODAPÉ DO MODAL */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            px={4}
            py={2.5}
            h="auto"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="paciente-form"
            disabled={loading}
            px={6}
            py={2.5}
            h="auto"
            bg="blue.600"
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="md"
            _hover={{ bg: 'blue.700' }}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {pacienteParaEditar ? 'Salvar Alterações' : 'Cadastrar Paciente'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
