'use client';

import { useState, useEffect, FormEvent } from 'react';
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
  Select,
  Portal,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';

import { modeloLaudoService } from '@/services/modeloLaudoService';
import { tipoExameService } from '@/services/tipoExameService';
import { ModeloLaudo, ModeloLaudoFormData, TipoExame } from '@/types/assistencial/fichaExame';

interface ModeloLaudoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  modeloParaEditar?: ModeloLaudo | null;
}

export function ModeloLaudoFormModal({ isOpen, onClose, onSuccess, modeloParaEditar }: ModeloLaudoFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [tiposExame, setTiposExame] = useState<TipoExame[]>([]);

  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [tipoExameId, setTipoExameId] = useState<number>(0);
  const [conteudo, setConteudo] = useState('');

  const isEdicao = !!modeloParaEditar;

  useEffect(() => {
    if (isOpen) {
      tipoExameService
        .listar(0, 100, true)
        .then((res) => setTiposExame(res.dados))
        .catch(console.error);

      if (modeloParaEditar) {
        setNome(modeloParaEditar.nome);
        setDescricao(modeloParaEditar.descricao || '');
        setTipoExameId(modeloParaEditar.tipo_exame_id || 0);
        setConteudo(modeloParaEditar.conteudo || '');
      } else {
        setNome('');
        setDescricao('');
        setTipoExameId(0);
        setConteudo('');
      }
      setErro('');
    }
  }, [isOpen, modeloParaEditar]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2) return setErro('O nome deve ter pelo menos 2 caracteres.');

    setLoading(true);
    setErro('');

    try {
      const payload: ModeloLaudoFormData = {
        nome: nome.trim(),
        descricao: descricao.trim() || undefined,
        tipo_exame_id: tipoExameId || undefined,
        conteudo: conteudo || undefined,
      };

      if (isEdicao && modeloParaEditar) {
        await modeloLaudoService.atualizar(modeloParaEditar.id, payload);
        toast.success('Template atualizado!');
      } else {
        await modeloLaudoService.criar(payload);
        toast.success('Template criado!');
      }
      onSuccess();
      onClose();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { detail?: string } } }).response?.data?.detail || 'Erro ao salvar template.';
      setErro(message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const desabilitado = loading || nome.trim().length < 2;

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
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="2xl"
        maxH="90vh"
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
              LAUDOS E DIAGNÓSTICO • MEDDOCS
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
              {isEdicao ? 'Editar Template de Laudo' : 'Novo Template de Laudo'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Modelo pré-preenchido para emissão de laudos de exame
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
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} minH={0} overflowY="auto" p={6}>
          <chakra.form id="modelo-form" onSubmit={handleSubmit}>
            <Stack gap={4}>
              {erro && (
                <HStack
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
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              {/* 01 / Identificação */}
              <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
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
                      Nome, tipo de exame e descrição do template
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
                        Nome <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                        placeholder="Ex: US Abdominal, Endoscopia..."
                        w="full"
                        h="38px"
                        fontSize="sm"
                        rounded="sm"
                        borderWidth="1px"
                        borderColor={swissBorder}
                        bg={swissSurface}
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
                        Tipo de Exame
                      </chakra.label>
                      {(() => {
                        const _col1 = createListCollection({ items: [{ value: String(0), label: "Todos (geral)" }, ...tiposExame.map((t) => ({ value: String(t.id), label: String(t.nome) }))] });
                        return (
                          <Select.Root
                            collection={_col1}
                            value={String((tipoExameId) ?? '') !== '' ? [String(tipoExameId)] : []}
                            onValueChange={(details) => setTipoExameId(Number((details.value[0] ?? '')))}
                            w="full"
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger
                                h="38px"
                                fontSize="sm"
                                rounded="sm"
                                borderWidth="1px"
                                borderColor={swissBorder}
                                bg={swissSurface}
                                color={swissFgPrimary}
                                cursor="pointer"
                                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                              >
                                <Select.ValueText placeholder='Selecione...' truncate />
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
                      Descrição
                    </chakra.label>
                    <Input
                      type="text"
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      placeholder="Descrição curta do template..."
                      w="full"
                      h="38px"
                      fontSize="sm"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>
                </Stack>
              </Box>

              {/* 02 / Conteúdo */}
              <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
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
                      02 / CONTEÚDO DO LAUDO
                    </Text>
                    <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                      Texto base do modelo com quebras de linha preservadas
                    </Text>
                  </Box>

                  <Box>
                    <Textarea
                      value={conteudo}
                      onChange={(e) => setConteudo(e.target.value)}
                      rows={15}
                      placeholder="Monte o modelo do laudo aqui. Use quebras de linhas para formatar o documento..."
                      w="full"
                      px={3.5}
                      py={2.5}
                      fontSize="sm"
                      fontFamily="mono"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      resize="vertical"
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                    <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} mt={1.5}>
                      Use quebras de linhas para estruturar o modelo do laudo.
                    </Text>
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
              variant="outline"
              onClick={onClose}
              disabled={loading}
              h="36px"
              px={4}
              rounded="sm"
              bg={swissSurface}
              borderColor={swissBorder}
              color={swissFgSecondary}
              fontWeight="600"
              fontSize="xs"
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="modelo-form"
              disabled={desabilitado}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
              color="white"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              rounded="sm"
              gap={1.5}
              cursor="pointer"
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {isEdicao ? 'Atualizar template' : 'Criar template'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
