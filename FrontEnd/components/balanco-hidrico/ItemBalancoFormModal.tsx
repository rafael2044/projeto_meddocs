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
import { balancoHidricoService } from '@/services/balancoHidricoService';
import type { ClassificacaoBalanco, ItemBalancoHidrico } from '@/types/internacao/balancoHidrico';
import { getApiErrorMessage } from '@/utils/apiError';

export const CLASSIFICACOES_BALANCO: Record<ClassificacaoBalanco, string> = {
  GANHO: 'Ganho (entrada)',
  PERDA: 'Perda (saída)',
  AMBOS: 'Ambos',
};

interface ItemBalancoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  itemParaEditar?: ItemBalancoHidrico | null;
  zIndex?: number;
}

export function ItemBalancoFormModal({
  isOpen,
  onClose,
  onSuccess,
  itemParaEditar = null,
  zIndex = 60,
}: ItemBalancoFormModalProps) {
  const tituloId = useId();
  const [descricao, setDescricao] = useState('');
  const [classificacao, setClassificacao] = useState<ClassificacaoBalanco | ''>('');
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setDescricao('');
      setClassificacao('');
      setAtivo(true);
      setErro('');
      return;
    }
    setDescricao(itemParaEditar?.descricao ?? '');
    setClassificacao(itemParaEditar?.classificacao ?? '');
    setAtivo(itemParaEditar?.ativo ?? true);
    setErro('');
  }, [isOpen, itemParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (salvando || !descricao.trim() || !classificacao) return;

    setSalvando(true);
    setErro('');
    try {
      const dados = { descricao: descricao.trim(), classificacao, ativo };
      if (itemParaEditar) {
        await balancoHidricoService.atualizarItem(itemParaEditar.id, dados);
        toast.success('Item atualizado.');
      } else {
        await balancoHidricoService.criarItem(dados);
        toast.success('Item cadastrado.');
      }
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o item.'));
    } finally {
      setSalvando(false);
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
      inset={0}
      zIndex={zIndex}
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
        w="full"
        maxW="md"
        maxH="90vh"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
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
              BALANÇO HÍDRICO • INTERNAÇÃO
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
              {itemParaEditar ? 'Editar Item do Balanço' : 'Novo Item do Balanço'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {itemParaEditar
                ? 'Atualize os dados do item de balanço hídrico'
                : 'Opção usada nos lançamentos de entrada e saída'}
            </Text>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar formulário"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            onClick={onClose}
            disabled={salvando}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex="1" overflowY="auto" minH={0} p={6}>
          <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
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
                  <Box flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text as="span" fontWeight="medium">{erro}</Text>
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
                  Descrição{' '}
                  <Box as="span" color={swissAccent}>
                    *
                  </Box>
                </chakra.label>
                <Input
                  type="text"
                  autoFocus
                  required
                  maxLength={200}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: Diurese, Soro Fisiológico, Dieta Oral..."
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
                  Classificação{' '}
                  <Box as="span" color={swissAccent}>
                    *
                  </Box>
                </chakra.label>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Selecione" }, ...Object.entries(CLASSIFICACOES_BALANCO).map(([valor, rotulo]) => ({ value: String(valor), label: String(rotulo) }))] });
                  return (
                    <Select.Root collection={_col1} value={[String((classificacao) ?? '')]} onValueChange={(details) => setClassificacao((details.value[0] ?? '') as ClassificacaoBalanco | '')} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger aria-required="true" h="38px" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary} fontSize="sm">
                          <Select.ValueText placeholder="Selecione" truncate />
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
                    htmlFor={`${tituloId}-ativo`}
                    fontSize="sm"
                    fontWeight="600"
                    color={swissFgPrimary}
                    cursor="pointer"
                    display="block"
                  >
                    Item ativo
                  </chakra.label>
                  <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                    Disponível para seleção nos registros de balanço hídrico
                  </Text>
                </Box>
                <Checkbox.Root
                  ids={{ hiddenInput: `${tituloId}-ativo` }}
                  colorPalette="brand"
                  size="sm"
                  checked={Boolean(ativo)}
                  onCheckedChange={(details) => setAtivo(Boolean(details.checked))}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control cursor="pointer" />
                </Checkbox.Root>
              </Flex>
            </Stack>
          </chakra.fieldset>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          justify="space-between"
          align="center"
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
              disabled={salvando}
              px={4}
              h="36px"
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
              disabled={salvando || !descricao.trim() || !classificacao}
              px={5}
              h="36px"
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              cursor="pointer"
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            >
              {salvando ? (
                <Spinner size="xs" color="white" />
              ) : itemParaEditar ? (
                <HStack gap={1.5}>
                  <Icon icon="lucide:check" width={14} height={14} />
                  <Text as="span">Salvar Alterações</Text>
                </HStack>
              ) : (
                <HStack gap={1.5}>
                  <Icon icon="lucide:plus" width={14} height={14} />
                  <Text as="span">Cadastrar</Text>
                </HStack>
              )}
            </Button>
          </HStack>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
