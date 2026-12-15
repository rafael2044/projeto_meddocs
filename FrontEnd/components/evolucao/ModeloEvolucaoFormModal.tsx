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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={50}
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
        maxW="2xl"
        direction="column"
        overflow="hidden"
        maxH="90vh"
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
              PRONTUÁRIO CLÍNICO • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {modeloParaEditar ? 'Editar Modelo de Evolução' : 'Novo Modelo de Evolução'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Texto estruturado por conselho profissional para evoluções clínicas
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
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex="1" minH={0} overflowY="auto" p={6}>
          <chakra.form id="modelo-evolucao-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {/* 01 / Identificação */}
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
                      color={swissAccent}
                    >
                      01 / IDENTIFICAÇÃO
                    </Text>
                    <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                      Título e conselho profissional do modelo
                    </Text>
                  </Box>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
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
                        Título do Modelo <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="text"
                        required
                        value={titulo}
                        onChange={(e) => setTitulo(e.target.value)}
                        placeholder="Ex: Evolução Padrão UTI"
                        h="38px"
                        fontSize="sm"
                        rounded="sm"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgPrimary}
                        _placeholder={{ color: swissFgMuted }}
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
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
                        Conselho (Filtro) <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      {(() => {
                        const _col1 = createListCollection({ items: [...conselhos.map((c) => ({ value: String(c.id), label: String(c.nome) }))] });
                        return (
                          <Select.Root
                            collection={_col1}
                            value={String((conselhoId) ?? '') !== '' ? [String(conselhoId)] : []}
                            onValueChange={(details) => setConselhoId((details.value[0] ?? ''))}
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                aria-required="true"
                                h="38px"
                                fontSize="sm"
                                rounded="sm"
                                bg={swissSurface}
                                borderColor={swissBorder}
                                color={swissFgPrimary}
                                cursor="pointer"
                                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                              >
                                <Select.ValueText placeholder="Selecione o conselho..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator color={swissFgMuted} />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content
                                  bg={swissSurface}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  rounded="md"
                                  shadow="lg"
                                  p={1}
                                  maxH="240px"
                                  overflowY="auto"
                                >
                                  {_col1.items.map((item) => (
                                    <Select.Item
                                      key={item.value}
                                      item={item}
                                      rounded="sm"
                                      px={2.5}
                                      py={2}
                                      fontSize="sm"
                                      cursor="pointer"
                                      _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                                    >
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
                </Stack>
              </Box>

              {/* 02 / Conteúdo */}
              <Box
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
              >
                <Stack gap={3.5}>
                  <Box pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.14em"
                      textTransform="uppercase"
                      color={swissAccent}
                    >
                      02 / CONTEÚDO DO MODELO
                    </Text>
                    <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                      Texto base utilizado nas evoluções clínicas
                    </Text>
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
                      Conteúdo <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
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
                      resize="vertical"
                      rounded="sm"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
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
              variant="outline"
              onClick={onClose}
              disabled={loading}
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
              form="modelo-evolucao-form"
              disabled={desabilitado}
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
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={14} height={14} />
              )}
              {modeloParaEditar ? 'Atualizar modelo' : 'Salvar modelo'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
