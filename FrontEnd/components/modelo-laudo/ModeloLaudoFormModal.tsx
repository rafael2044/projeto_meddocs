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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="2xl"
        maxH="90vh"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* CABEÇALHO */}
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
              <Icon icon="lucide:file-stack" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
                {isEdicao ? 'Editar Template' : 'Novo Template'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Modelo pré-preenchido para laudos de exame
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

        {/* CORPO */}
        <Box p={6} overflowY="auto">
          {erro && (
            <HStack
              mb={4}
              p={3.5}
              bg={{ base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' }}
              color={{ base: 'rose.600', _dark: 'rose.400' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rgba(159, 18, 57, 0.5)' }}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              gap={2}
            >
              <Box flexShrink={0}>
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text>{erro}</Text>
            </HStack>
          )}

          <form id="modelo-form" onSubmit={handleSubmit}>
            <Stack gap={5}>
              {/* Identificação */}
              <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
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
                        Nome, tipo de exame e descrição
                      </Text>
                    </Box>
                  </HStack>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Nome{' '}
                        <Text as="span" color="rose.500">
                          *
                        </Text>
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
                          <Icon icon="lucide:file-text" width={16} height={16} />
                        </Flex>
                        <Input
                          type="text"
                          value={nome}
                          onChange={(e) => setNome(e.target.value)}
                          required
                          placeholder="Ex: US Abdominal, Endoscopia..."
                          w="full"
                          pl={10}
                          pr={3.5}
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
                    </Box>

                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Tipo de Exame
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
                          <Icon icon="lucide:flask-conical" width={16} height={16} />
                        </Flex>
                        {(() => {
                          const _col1 = createListCollection({ items: [{ value: String(0), label: "Todos (geral)" }, ...tiposExame.map((t) => ({ value: String(t.id), label: String(t.nome) }))] });
                          return (
                            <Select.Root collection={_col1} value={String((tipoExameId) ?? '') !== '' ? [String(tipoExameId)] : []} onValueChange={(details) => setTipoExameId(Number((details.value[0] ?? '')))} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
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
                    </Box>
                  </SimpleGrid>

                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Descrição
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
                        <Icon icon="lucide:align-left" width={16} height={16} />
                      </Flex>
                      <Input
                        type="text"
                        value={descricao}
                        onChange={(e) => setDescricao(e.target.value)}
                        placeholder="Descrição curta do template..."
                        w="full"
                        pl={10}
                        pr={3.5}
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
                  </Box>
                </Stack>
              </Box>

              {/* Conteúdo */}
              <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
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
                        Conteúdo do Laudo
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Texto base do modelo
                      </Text>
                    </Box>
                  </HStack>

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
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      resize="vertical"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                    <Text fontSize="11px" color="fg.muted" mt={1.5}>
                      Use quebras de linhas para estruturar o modelo do laudo.
                    </Text>
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </form>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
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
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="modelo-form"
            disabled={desabilitado}
            px={5}
            py={2.5}
            h="auto"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            rounded="xl"
            shadow="sm"
          >
            <HStack gap={2}>
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
              <Text>{isEdicao ? 'Atualizar' : 'Criar'}</Text>
            </HStack>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
