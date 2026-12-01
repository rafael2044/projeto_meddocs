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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="lg"
        maxH="92vh"
        overflow="hidden"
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
              bg={{ base: 'brand.50', _dark: 'rgba(23, 37, 84, 0.6)' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="heroicons:square-3-stack-3d" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                {pacoteParaEditar ? 'Editar Pacote' : 'Novo Pacote'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Configure os dados e valores do pacote
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <Box p={6} overflowY="auto">
          {erro && (
            <HStack
              mb={5}
              p={4}
              bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
              color={{ base: 'red.600', _dark: 'red.400' }}
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
              rounded="xl"
              fontSize="sm"
              fontWeight="semibold"
              gap={2}
            >
              <Box flexShrink={0}>
                <Icon icon="lucide:circle-alert" width={16} height={16} />
              </Box>
              <Text>{erro}</Text>
            </HStack>
          )}

          <form id="pacote-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                <Stack gap={4}>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Nome do Pacote *
                    </Text>
                    <Input
                      type="text"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      required
                      w="full"
                      px={3.5}
                      py={2.5}
                      h="auto"
                      fontSize="sm"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                  </Box>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Especialidade *
                      </Text>
                      {(() => {
                        const _col1 = createListCollection({ items: [{ value: String(0), label: "Selecione..." }, ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) }))] });
                        return (
                          <Select.Root collection={_col1} value={String((formData.especialidade_id || 0) ?? '') !== '' ? [String(formData.especialidade_id || 0)] : []} onValueChange={(details) => setFormData({ ...formData, especialidade_id: Number((details.value[0] ?? '')) || null })} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger aria-required="true" px={3.5} pr={8} py={2.5} h="auto" fontSize="sm" fontWeight="medium" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
                                <Select.ValueText placeholder='Selecione...' truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator color="fg.muted" />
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

                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Qtd. Sessões *
                      </Text>
                      <Input
                        type="number"
                        min={1}
                        value={formData.quant_sessoes}
                        onChange={(e) => setFormData({ ...formData, quant_sessoes: Number(e.target.value) || '' })}
                        required
                        w="full"
                        px={3.5}
                        py={2.5}
                        h="auto"
                        fontSize="sm"
                        fontVariantNumeric="tabular-nums"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.primary"
                        _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                      />
                    </Box>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Valor por Sessão (R$) *
                      </Text>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.valor_sessao}
                        onChange={(e) => setFormData({ ...formData, valor_sessao: parseFloat(e.target.value) || '' })}
                        required
                        w="full"
                        px={3.5}
                        py={2.5}
                        h="auto"
                        fontSize="sm"
                        fontVariantNumeric="tabular-nums"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.primary"
                        _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                      />
                    </Box>

                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Valor Total Base (R$) *
                      </Text>
                      <Input
                        type="number"
                        step="0.01"
                        value={formData.valor_base}
                        onChange={(e) => setFormData({ ...formData, valor_base: parseFloat(e.target.value) || '' })}
                        required
                        w="full"
                        px={3.5}
                        py={2.5}
                        h="auto"
                        fontSize="sm"
                        fontWeight="semibold"
                        fontVariantNumeric="tabular-nums"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.primary"
                        _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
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
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
                cursor="pointer"
              >
                <Text fontSize="sm" fontWeight="medium" color="fg.primary">
                  Pacote Ativo (Disponível para venda)
                </Text>
                <Checkbox.Root colorPalette="brand" size="sm" checked={Boolean(formData.ativo)} onCheckedChange={(details) => setFormData({ ...formData, ativo: Boolean(details.checked) })}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              </Flex>
            </Stack>
          </form>
        </Box>

        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            px={4}
            py={2.5}
            h="auto"
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            fontWeight="semibold"
            fontSize="sm"
            _hover={{ bg: 'bg.subtle' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="pacote-form"
            disabled={loading}
            px={5}
            py={2.5}
            h="auto"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="sm"
            shadow="sm"
          >
            <HStack gap={2}>
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
              <Text>{pacoteParaEditar ? 'Salvar Alterações' : 'Cadastrar Pacote'}</Text>
            </HStack>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
