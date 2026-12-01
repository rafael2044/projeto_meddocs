'use client';

import { useState, useEffect } from 'react';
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
  Stack,
  Text,
  Textarea,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { modeloEvolucaoService } from '@/services/modeloEvolucaoService';
import { conselhoService } from '@/services/conselhoService';
import { ModeloEvolucao } from '@/types/internacao/evolucao';
import { Conselho } from '@/types/accounts/profissional';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface ModeloEvolucaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  modeloParaEditar?: ModeloEvolucao | null;
}

export function ModeloEvolucaoFormModal({ isOpen, onClose, onSuccess, modeloParaEditar }: ModeloEvolucaoFormModalProps) {
  const [titulo, setTitulo] = useState('');
  const [conteudo, setConteudo] = useState('');
  const [conselhoId, setConselhoId] = useState('');
  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      conselhoService.listar(0, 100).then(r => setConselhos(r.dados));
      if (modeloParaEditar) {
        setTitulo(modeloParaEditar.titulo);
        setConteudo(modeloParaEditar.conteudo);
        setConselhoId(String(modeloParaEditar.conselho_id));
      } else {
        setTitulo('');
        setConteudo('');
        setConselhoId('');
      }
    }
  }, [isOpen, modeloParaEditar]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { titulo, conteudo, conselho_id: Number(conselhoId) };
      if (modeloParaEditar) {
        await modeloEvolucaoService.atualizar(modeloParaEditar.id, payload);
        toast.success('Modelo atualizado!');
      } else {
        await modeloEvolucaoService.criar(payload);
        toast.success('Modelo criado!');
      }
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao salvar modelo.' + (axiosError.response?.data.detail || axiosError.message));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const desabilitado = loading || !titulo.trim() || !conteudo.trim() || !conselhoId;

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={50}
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
        maxW="2xl"
        direction="column"
        overflow="hidden"
        maxH="95vh"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Header */}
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
          <HStack gap={3}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="fluent:document-text-link-24-regular" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
                {modeloParaEditar ? 'Editar Modelo' : 'Novo Modelo'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Modelos de Evolução
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{
              color: 'rose.500',
              bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
            }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Form Body */}
        <Box flex="1" minH={0} overflowY="auto" p={6}>
          <chakra.form id="modelo-evolucao-form" onSubmit={handleSubmit}>
            <Stack gap={5}>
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
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:info" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Identificação
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Título e conselho do modelo
                      </Text>
                    </Box>
                  </HStack>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Título do Modelo <Text as="span" color="rose.500">*</Text>
                      </Text>
                      <Box position="relative">
                        <Flex
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          pointerEvents="none"
                          color="fg.muted"
                          zIndex={1}
                        >
                          <Icon icon="lucide:type" width={16} height={16} />
                        </Flex>
                        <Input
                          type="text"
                          required
                          value={titulo}
                          onChange={(e) => setTitulo(e.target.value)}
                          placeholder="Ex: Evolução Padrão UTI"
                          pl={10}
                          pr={3.5}
                          size="md"
                          fontSize="sm"
                          rounded="xl"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          color="fg.primary"
                          _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                        />
                      </Box>
                    </Box>

                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Conselho (Filtro) <Text as="span" color="rose.500">*</Text>
                      </Text>
                      <Box position="relative">
                        <Flex
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          pointerEvents="none"
                          color="fg.muted"
                          zIndex={1}
                        >
                          <Icon icon="lucide:badge-check" width={16} height={16} />
                        </Flex>
                        {(() => {
                          const _col1 = createListCollection({ items: [...conselhos.map((c) => ({ value: String(c.id), label: String(c.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={String((conselhoId) ?? '') !== '' ? [String(conselhoId)] : []} onValueChange={(details) => setConselhoId((details.value[0] ?? ''))} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger aria-required="true" pl={10} pr={8} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
                                  <Select.ValueText placeholder="Selecione o conselho..." truncate />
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
                  </SimpleGrid>
                </Stack>
              </Box>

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
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:file-pen-line" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Conteúdo do Modelo
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Texto base para as evoluções
                      </Text>
                    </Box>
                  </HStack>

                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Conteúdo <Text as="span" color="rose.500">*</Text>
                    </Text>
                    <Textarea
                      required
                      rows={12}
                      value={conteudo}
                      onChange={(e) => setConteudo(e.target.value)}
                      placeholder="Digite o texto base para as evoluções aqui..."
                      px={3.5}
                      py={2.5}
                      fontSize="sm"
                      fontFamily="mono"
                      resize="none"
                      rounded="xl"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      color="fg.primary"
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: { base: 'slate.200', _dark: 'slate.800' } }}
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="modelo-evolucao-form"
            colorPalette="brand"
            size="sm"
            px={5}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            shadow="sm"
            disabled={desabilitado}
          >
            {loading ? (
              <Spinner size="xs" color="white" />
            ) : (
              <Icon icon="lucide:check" width={16} height={16} />
            )}
            {modeloParaEditar ? 'Atualizar Modelo' : 'Salvar Modelo'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
