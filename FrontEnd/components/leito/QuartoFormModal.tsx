'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { catalogoLeitoService, type SetorCatalogoLeito } from '@/services/catalogoLeitoService';
import type { Quarto } from '@/types/internacao/leito';
import { getApiErrorMessage } from '@/utils/apiError';

export type QuartoCatalogo = Quarto & { setor?: SetorCatalogoLeito };

interface QuartoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  quartoParaEditar?: QuartoCatalogo | null;
}

export function QuartoFormModal(props: QuartoFormModalProps) {
  if (!props.isOpen) return null;
  return <ConteudoQuartoForm key={props.quartoParaEditar?.id ?? 'novo'} {...props} />;
}

function ConteudoQuartoForm({ onClose, onSuccess, quartoParaEditar }: QuartoFormModalProps) {
  const tituloId = useId();
  const [nome, setNome] = useState(quartoParaEditar?.nome ?? '');
  const [setorId, setSetorId] = useState(String(quartoParaEditar?.setor_id ?? ''));
  const [isIsolamento, setIsIsolamento] = useState(Boolean(quartoParaEditar?.is_isolamento));
  const [setores, setSetores] = useState<SetorCatalogoLeito[]>();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void catalogoLeitoService
      .setores(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setSetores(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar os setores de internação.'));
        }
      });
    return () => controller.abort();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;

    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro('Preencha o campo Nome.');
      return;
    }
    if (!setorId) {
      setErro('Selecione um setor.');
      return;
    }

    setOcupado(true);
    setErro('');

    try {
      await catalogoLeitoService.quartos.salvar(
        {
          nome: nomeLimpo,
          setor_id: Number(setorId),
          is_isolamento: isIsolamento,
        },
        quartoParaEditar?.id
      );
      toast.success(quartoParaEditar ? 'Cadastro atualizado.' : 'Cadastro criado.');
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o cadastro.'));
    } finally {
      setOcupado(false);
    }
  }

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
      zIndex={60}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <chakra.form
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        onSubmit={handleSubmit}
        display="flex"
        flexDirection="column"
        maxH="90vh"
        w="full"
        maxW="md"
        overflow="hidden"
        rounded="md"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        bg={swissSurface}
        shadow="xl"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        <Flex
          as="header"
          flexShrink={0}
          align="flex-start"
          justify="space-between"
          gap={4}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          px={6}
          py={4.5}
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
              CATÁLOGO DE LEITOS • QUARTOS
            </Text>
            <Heading
              as="h2"
              id={tituloId}
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {quartoParaEditar ? 'Editar Quarto / Enfermaria' : 'Novo Quarto / Enfermaria'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Identificação física, setor vinculado e regime de isolamento
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar formulário"
            onClick={onClose}
            disabled={ocupado}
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

        <Box flex="1" minH={0} overflowY="auto" p={6}>
          <chakra.fieldset disabled={ocupado} border="none" m={0} p={0}>
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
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
                  Nome{' '}
                  <Box as="span" color={swissAccent}>
                    *
                  </Box>
                </chakra.label>
                <Input
                  name="nome"
                  required
                  autoFocus
                  maxLength={150}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Quarto 101"
                  h="38px"
                  fontSize="sm"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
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
                  Setor{' '}
                  <Box as="span" color={swissAccent}>
                    *
                  </Box>
                </chakra.label>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: String(!setores
                        ? 'Carregando setores…'
                        : setores.length
                          ? 'Selecione'
                          : 'Nenhum setor com leitos cadastrado') }, ...(setores ?? []).map((setor) => ({ value: String(setor.id), label: String(setor.nome) }))] });
                  return (
                    <Select.Root collection={_col1} value={[String((setorId) ?? '')]} onValueChange={(details) => setSetorId((details.value[0] ?? ''))} disabled={!setores?.length} name="setor_id" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger aria-required="true" h="38px" fontSize="sm" rounded="sm" bg={!setores?.length ? swissSubtle : swissSurface} borderColor={swissBorder} color={swissFgPrimary}>
                          <Select.ValueText placeholder={String(!setores
                        ? 'Carregando setores…'
                        : setores.length
                          ? 'Selecione'
                          : 'Nenhum setor com leitos cadastrado')} truncate />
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

              <Flex
                p={3.5}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                align="center"
                justify="space-between"
                gap={3}
              >
                <Box>
                  <chakra.label
                    htmlFor={`${tituloId}-isolamento`}
                    fontSize="sm"
                    fontWeight="600"
                    color={swissFgPrimary}
                    cursor="pointer"
                    display="block"
                  >
                    Quarto de isolamento
                  </chakra.label>
                  <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                    Sinaliza precaução de isolamento para alocação de leitos
                  </Text>
                </Box>
                <Checkbox.Root
                  ids={{ hiddenInput: `${tituloId}-isolamento` }}
                  colorPalette="brand"
                  size="sm"
                  checked={Boolean(isIsolamento)}
                  name="is_isolamento"
                  onCheckedChange={(details) => setIsIsolamento(Boolean(details.checked))}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control cursor="pointer" />
                </Checkbox.Root>
              </Flex>
            </Stack>
          </chakra.fieldset>
        </Box>

        <Flex
          as="footer"
          flexShrink={0}
          align="center"
          justify="space-between"
          gap={3}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          px={6}
          py={3.5}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={ocupado}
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
              disabled={ocupado || !setores?.length}
              rounded="sm"
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              px={5}
              h="36px"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              gap={1.5}
              color="white"
              cursor="pointer"
            >
              {ocupado ? (
                <>
                  <Spinner size="xs" color="white" />
                  Salvando…
                </>
              ) : (
                <>
                  <Icon icon="lucide:check" width={14} height={14} />
                  Salvar
                </>
              )}
            </Button>
          </HStack>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
