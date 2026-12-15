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
      p={4}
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
        maxW="lg"
        maxH="90vh"
        overflow="hidden"
        direction="column"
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
              GESTÃO DE LEITOS • INTERNAÇÃO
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
              {leitoParaEditar ? 'Editar Leito' : 'Novo Leito'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {leitoParaEditar
                ? 'Atualize os dados e a situação do leito'
                : 'Preencha os dados para cadastrar um novo leito'}
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            onClick={onClose}
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Box flex={1} minH={0} p={6} overflowY="auto">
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
                <Box flexShrink={0} display="flex">
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                </Box>
                <Text fontWeight="medium">{erro}</Text>
              </HStack>
            )}

            <chakra.form id="leito-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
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
                    Identificação / Número{' '}
                    <Box as="span" color={swissAccent}>
                      *
                    </Box>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color={swissFgMuted}
                      pointerEvents="none"
                      zIndex={1}
                      display="flex"
                    >
                      <Icon icon="lucide:hash" width={15} height={15} />
                    </Box>
                    <Input
                      type="text"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value.toUpperCase())}
                      required
                      placeholder="Ex: 101-A"
                      pl={9}
                      pr={3.5}
                      h="38px"
                      fontSize="sm"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      rounded="sm"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      color={swissFgPrimary}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                  </Box>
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
                    Setor{' '}
                    <Box as="span" color={swissAccent}>
                      *
                    </Box>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color={swissFgMuted}
                      pointerEvents="none"
                      zIndex={1}
                      display="flex"
                    >
                      <Icon icon="lucide:building-2" width={15} height={15} />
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
                            <Select.Trigger aria-required="true" pl={9} pr={8} h="38px" fontSize="sm" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary}>
                              <Select.ValueText placeholder="Selecione um setor..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto" className="custom-scrollbar">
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
                      );
                    })()}
                  </Box>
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
                      Tipo de Leito{' '}
                      <Box as="span" color={swissAccent}>
                        *
                      </Box>
                    </chakra.label>
                    {(() => {
                      const _col2 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...(catalogos?.tipos
                          .filter((item) => item.status || item.id === leitoParaEditar?.tipo_id).map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? [])] });
                      return (
                        <Select.Root collection={_col2} value={[String((tipo) ?? '')]} onValueChange={(details) => setTipo((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h="38px" fontSize="sm" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary}>
                              <Select.ValueText placeholder="Selecione..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {_col2.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                      Status Atual{' '}
                      <Box as="span" color={swissAccent}>
                        *
                      </Box>
                    </chakra.label>
                    {(() => {
                      const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...(catalogos?.status
                          .filter((item) => item.status || item.id === leitoParaEditar?.status_id).map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? [])] });
                      return (
                        <Select.Root collection={_col3} value={[String((status) ?? '')]} onValueChange={(details) => setStatus((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h="38px" fontSize="sm" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary}>
                              <Select.ValueText placeholder="Selecione..." truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {_col3.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                      Quarto
                    </chakra.label>
                    {(() => {
                      const _col4 = createListCollection({ items: [{ value: '', label: "Sem quarto" }, ...(quartos ?? []).map((quarto) => ({ value: String(quarto.id), label: `${quarto.nome}${quarto.is_isolamento ? ' (isolamento)' : ''}` }))] });
                      return (
                        <Select.Root collection={_col4} value={[String((quartoId) ?? '')]} onValueChange={(details) => setQuartoId((details.value[0] ?? ''))} disabled={!quartos?.length} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h="38px" fontSize="sm" rounded="sm" bg={!quartos?.length ? swissSubtle : swissSurface} borderColor={swissBorder} color={swissFgPrimary}>
                              <Select.ValueText placeholder="Sem quarto" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {_col4.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                      Atributo do leito
                    </chakra.label>
                    {(() => {
                      const _col5 = createListCollection({ items: [{ value: '', label: "Sem atributo" }, ...(catalogos?.atributos
                          .filter((item) => item.status || item.id === leitoParaEditar?.atributo_leito_id).map((item) => ({ value: String(item.id), label: String(item.nome) })) ?? [])] });
                      return (
                        <Select.Root collection={_col5} value={[String((atributoId) ?? '')]} onValueChange={(details) => setAtributoId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h="38px" fontSize="sm" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary}>
                              <Select.ValueText placeholder="Sem atributo" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto" className="custom-scrollbar">
                                {_col5.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
            </chakra.form>
          </Stack>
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
              rounded="sm"
              px={4}
              h="36px"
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
              form="leito-form"
              disabled={loading || !catalogos}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              rounded="sm"
              px={5}
              h="36px"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              gap={1.5}
              cursor="pointer"
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {leitoParaEditar ? 'Salvar Alterações' : 'Cadastrar Leito'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
