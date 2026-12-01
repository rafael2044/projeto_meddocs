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
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';

import type { Setor } from '@/types/estoque/estoque';
import type { CatalogosLeito, Leito, LeitoCreate } from '@/types/internacao/leito';
import { setorService } from '@/services/setorService';
import { leitoService } from '@/services/leitoService';
import { getApiErrorMessage } from '@/utils/apiError';

interface LeitoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  leitoParaEditar?: Leito | null;
}

const statusInicial = '1';

export function LeitoFormModal(props: LeitoFormModalProps) {
  return props.isOpen ? <ConteudoLeitoForm key={props.leitoParaEditar?.id ?? 'novo'} {...props} /> : null;
}

function ConteudoLeitoForm({ onClose, onSuccess, leitoParaEditar }: LeitoFormModalProps) {
  const [numero, setNumero] = useState(leitoParaEditar?.numero ?? '');
  const [tipo, setTipo] = useState(leitoParaEditar?.tipo_id.toString() ?? '');
  const [status, setStatus] = useState(leitoParaEditar?.status_id.toString() ?? statusInicial);
  const [setorId, setSetorId] = useState(leitoParaEditar?.setor_id.toString() ?? '');
  const [quartoId, setQuartoId] = useState(leitoParaEditar?.quarto_id?.toString() ?? '');
  const [atributoId, setAtributoId] = useState(leitoParaEditar?.atributo_leito_id?.toString() ?? '');

  const [setores, setSetores] = useState<Setor[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosLeito>();
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const resetarFormulario = () => {
    setNumero('');
    setTipo('');
    setStatus(statusInicial);
    setSetorId('');
    setQuartoId('');
    setAtributoId('');
    setErro('');
  };

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      setorService.lists(0, 100, undefined, true, { possui_leitos: true }),
      leitoService.catalogos(controller.signal),
    ])
      .then(([resposta, dados]) => {
        if (controller.signal.aborted) return;
        setSetores(resposta.dados);
        setCatalogos(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os cadastros do leito.'));
        }
      });
    return () => controller.abort();
  }, []);

  const quartos = catalogos?.quartos.filter((quarto) => quarto.setor_id === Number(setorId));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!catalogos || !setorId || !tipo || !status) return setErro('Preencha os campos obrigatórios.');

    setLoading(true);
    setErro('');

    try {
      const payload: LeitoCreate = {
        numero,
        tipo_id: Number(tipo),
        status_id: Number(status),
        setor_id: Number(setorId),
        quarto_id: quartoId ? Number(quartoId) : null,
        atributo_leito_id: atributoId ? Number(atributoId) : null,
      };

      if (leitoParaEditar) {
        await leitoService.atualizar(leitoParaEditar.id, payload);
        toast.success('Leito atualizado!');
        onSuccess();
        onClose();
      } else {
        await leitoService.criar(payload);
        toast.success('Leito cadastrado!');
        onSuccess();
        resetarFormulario();
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao processar leito.'));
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
        maxW="lg"
        maxH="90vh"
        overflow="hidden"
        direction="column"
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
              bg={{ base: 'brand.100', _dark: 'brand.950' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:bed" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {leitoParaEditar ? 'Editar Leito' : 'Novo Leito'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {leitoParaEditar
                  ? 'Atualize os dados e a situação do leito'
                  : 'Preencha os dados para cadastrar um novo leito'}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            onClick={onClose}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box p={6} overflowY="auto">
          <Stack gap={5}>
            {erro && (
              <HStack
                p={3.5}
                bg={{ base: 'red.50', _dark: 'red.950' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'red.800' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                gap={2.5}
              >
                <Box flexShrink={0} display="flex">
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text>{erro}</Text>
              </HStack>
            )}

            <chakra.form id="leito-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Identificação / Número{' '}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                      display="flex"
                    >
                      <Icon icon="lucide:hash" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value.toUpperCase())}
                      required
                      placeholder="Ex: 101-A"
                      pl={10}
                      pr={3.5}
                      h={10}
                      fontSize="sm"
                      fontFamily="mono"
                      rounded="xl"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      _focus={{ borderColor: 'brand.500' }}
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
                    Setor{' '}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                      display="flex"
                    >
                      <Icon icon="lucide:building-2" width={16} height={16} />
                    </Box>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "Selecione um setor..." }, ...setores.map((setor) => ({ value: String(setor.id), label: String(setor.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={[String((setorId) ?? '')]} onValueChange={(details) => {
                          setSetorId((details.value[0] ?? ''));
                          setQuartoId('');
                        }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" pl={10} pr={8} h={10} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
                              <Select.ValueText placeholder="Selecione um setor..." truncate />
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

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Tipo de Leito{' '}
                      <Text as="span" color="red.500">
                        *
                      </Text>
                    </chakra.label>
                    {(() => {
                      const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...(catalogos?.tipos
                          .filter((item) => item.status || item.id === leitoParaEditar?.tipo_id).map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? [])] });
                      return (
                        <Select.Root collection={_col2} value={[String((tipo) ?? '')]} onValueChange={(details) => setTipo((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h={10} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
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

                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Status Atual{' '}
                      <Text as="span" color="red.500">
                        *
                      </Text>
                    </chakra.label>
                    {(() => {
                      const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...(catalogos?.status
                          .filter((item) => item.status || item.id === leitoParaEditar?.status_id).map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? [])] });
                      return (
                        <Select.Root collection={_col3} value={[String((status) ?? '')]} onValueChange={(details) => setStatus((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h={10} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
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
                </SimpleGrid>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Quarto
                    </chakra.label>
                    {(() => {
                      const _col4 = createListCollection({ items: [{ value: '', label: "Sem quarto" }, ...(quartos ?? []).map((quarto) => ({ value: String(quarto.id), label: `${quarto.nome}${quarto.is_isolamento ? ' (isolamento)' : ''}` }))] });
                      return (
                        <Select.Root collection={_col4} value={[String((quartoId) ?? '')]} onValueChange={(details) => setQuartoId((details.value[0] ?? ''))} disabled={!quartos?.length} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h={10} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
                              <Select.ValueText placeholder="Sem quarto" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col4.items.map((item) => (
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
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Atributo do leito
                    </chakra.label>
                    {(() => {
                      const _col5 = createListCollection({ items: [{ value: '', label: "Sem atributo" }, ...(catalogos?.atributos
                          .filter((item) => item.status || item.id === leitoParaEditar?.atributo_leito_id).map((item) => ({ value: String(item.id), label: String(item.nome) })) ?? [])] });
                      return (
                        <Select.Root collection={_col5} value={[String((atributoId) ?? '')]} onValueChange={(details) => setAtributoId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h={10} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
                              <Select.ValueText placeholder="Sem atributo" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col5.items.map((item) => (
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
                </SimpleGrid>
              </Stack>
            </chakra.form>
          </Stack>
        </Box>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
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
            rounded="xl"
            px={4}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="leito-form"
            disabled={loading || !catalogos}
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            rounded="xl"
            px={5}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
          >
            {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
            {leitoParaEditar ? 'Salvar Alterações' : 'Cadastrar Leito'}
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
