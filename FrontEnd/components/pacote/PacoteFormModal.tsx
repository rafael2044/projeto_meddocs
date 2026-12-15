'use client';

import { useState, useEffect, FormEvent } from 'react';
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
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { toast } from 'react-hot-toast';

import { pacoteService } from '@/services/pacoteService';
import { especialidadeService } from '@/services/especialidadeService';
import { CreatePacote, Pacote } from '@/types/assistencial/pacote';
import { Especialidade } from '@/types/accounts/profissional';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface PacoteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pacoteParaEditar?: Pacote | null;
}

export function PacoteFormModal({ isOpen, onClose, onSuccess, pacoteParaEditar }: PacoteFormModalProps) {
  const estadoInicial: CreatePacote = {
    nome: '',
    especialidade_id: 0,
    quant_sessoes: '',
    valor_sessao: '',
    valor_base: '',
    ativo: true,
  };

  const [formData, setFormData] = useState<CreatePacote>(estadoInicial);

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);

  useEffect(() => {
    if (isOpen) {
      especialidadeService
        .listar(0, 100)
        .then((res) => setEspecialidades(res.dados))
        .catch(console.error);

      if (pacoteParaEditar) {
        setFormData({
          nome: pacoteParaEditar.nome,
          especialidade_id: pacoteParaEditar.especialidade_id,
          quant_sessoes: pacoteParaEditar.quant_sessoes,
          valor_sessao: pacoteParaEditar.valor_sessao,
          valor_base: pacoteParaEditar.valor_base,
          ativo: pacoteParaEditar.ativo,
        });
      } else {
        setFormData(estadoInicial);
      }
    }
  }, [isOpen, pacoteParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.length < 3) return setErro('Nome muito curto.');
    if (!formData.especialidade_id) return setErro('Selecione uma especialidade.');

    setLoading(true);
    setErro('');

    try {
      if (pacoteParaEditar) {
        await pacoteService.atualizar(pacoteParaEditar.id, formData);
        toast.success('Pacote atualizado!');
        onSuccess();
        onClose();
      } else {
        await pacoteService.criar(formData);
        toast.success('Pacote cadastrado!');
        onSuccess();
        setFormData(estadoInicial);
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao processar pacote.');
    } finally {
      setLoading(false);
    }
  };


  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const labelProps = {
    display: 'block',
    fontSize: '10px',
    fontFamily: 'mono',
    fontWeight: '700',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'fg.muted',
    mb: 1.5,
  } as const;
  const inputProps = {
    w: 'full',
    h: '38px',
    fontSize: 'sm',
    rounded: 'sm',
    borderWidth: '1px',
    borderColor: swissBorder,
    bg: 'bg.surface',
    color: 'fg.primary',
    _placeholder: { color: 'fg.muted' },
    _focus: { borderColor: swissBorderStrong, boxShadow: 'none' },
  } as const;
  const _col1 = createListCollection({
    items: [
      { value: String(0), label: 'Selecione...' },
      ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) })),
    ],
  });

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="lg"
        maxH="92vh"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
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
              PACOTES • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color="fg.primary"
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {pacoteParaEditar ? 'Editar Pacote' : 'Novo Pacote'}
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt={0.5}>
              Configure os dados e valores do pacote
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color="fg.muted"
            cursor="pointer"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        <Box flex={1} overflowY="auto" p={6}>
          {erro && (
            <HStack
              mb={5}
              px={3.5}
              py={2.5}
              bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              rounded="sm"
              fontSize="xs"
              gap={2.5}
            >
              <Box flexShrink={0}>
                <Icon icon="lucide:circle-alert" width={15} height={15} />
              </Box>
              <Text fontWeight="medium">{erro}</Text>
            </HStack>
          )}

          <form id="pacote-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Box p={4} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor={swissBorder}>
                <Stack gap={4}>
                  <Box>
                    <chakra.label {...labelProps}>
                      Nome do Pacote <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Input
                      type="text"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      required
                      {...inputProps}
                    />
                  </Box>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <chakra.label {...labelProps}>
                        Especialidade <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Select.Root collection={_col1} value={String((formData.especialidade_id || 0) ?? '') !== '' ? [String(formData.especialidade_id || 0)] : []} onValueChange={(details) => setFormData({ ...formData, especialidade_id: Number((details.value[0] ?? '')) || null })} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger aria-required="true" px={3.5} pr={8} h="38px" fontSize="sm" rounded="sm" borderWidth="1px" borderColor={swissBorder} bg="bg.surface" color="fg.primary" cursor="pointer" _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}>
                            <Select.ValueText placeholder='Selecione...' truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator color="fg.muted" />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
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
                    </Box>

                    <Box>
                      <chakra.label {...labelProps}>
                        Qtd. Sessões <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="number"
                        min={1}
                        value={formData.quant_sessoes}
                        onChange={(e) => setFormData({ ...formData, quant_sessoes: Number(e.target.value) || '' })}
                        required
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputProps}
                      />
                    </Box>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <chakra.label {...labelProps}>
                        Valor por Sessão (R$) <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.valor_sessao}
                        onChange={(e) => setFormData({ ...formData, valor_sessao: parseFloat(e.target.value) || '' })}
                        required
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        {...inputProps}
                      />
                    </Box>

                    <Box>
                      <chakra.label {...labelProps}>
                        Valor Total Base (R$) <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.valor_base}
                        onChange={(e) => setFormData({ ...formData, valor_base: parseFloat(e.target.value) || '' })}
                        required
                        fontFamily="mono"
                        fontWeight="semibold"
                        fontVariantNumeric="tabular-nums"
                        {...inputProps}
                      />
                    </Box>
                  </SimpleGrid>
                </Stack>
              </Box>

              <Flex
                as="label"
                align="center"
                justify="space-between"
                gap={3}
                p={4}
                rounded="sm"
                borderWidth="1px"
                borderColor={swissBorder}
                bg="bg.subtle"
                cursor="pointer"
              >
                <Text fontSize="sm" fontWeight="600" color="fg.primary">
                  Pacote Ativo (Disponível para venda)
                </Text>
                <Checkbox.Root colorPalette="brand" size="sm" checked={Boolean(formData.ativo)} onCheckedChange={(details) => setFormData({ ...formData, ativo: Boolean(details.checked) })}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              </Flex>
            </Stack>
          </form>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color="fg.muted">
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              h="36px"
              px={4}
              rounded="sm"
              borderColor={swissBorder}
              bg="bg.surface"
              color="fg.secondary"
              fontWeight="600"
              fontSize="xs"
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: 'fg.primary' }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="pacote-form"
              disabled={loading}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {pacoteParaEditar ? 'Salvar Alterações' : 'Cadastrar Pacote'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
