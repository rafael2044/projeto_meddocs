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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={zIndex}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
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
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        overflow="hidden"
      >
        {/* Cabeçalho */}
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
              <Icon icon="lucide:droplets" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" id={tituloId} fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                {itemParaEditar ? 'Editar Item do Balanço' : 'Novo Item do Balanço'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {itemParaEditar
                  ? 'Atualize os dados do item de balanço hídrico'
                  : 'Opção usada nos lançamentos de entrada e saída'}
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar formulário"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
            disabled={salvando}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo */}
        <Box flex="1" overflowY="auto" minH={0} p={6}>
          <chakra.fieldset disabled={salvando} border="none" p={0} m={0}>
            <Stack gap={4}>
              {erro && (
                <Flex
                  role="alert"
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'red.950' }}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  align="center"
                  gap={2}
                >
                  <Box flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text as="span">{erro}</Text>
                </Flex>
              )}

              <Box>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Descrição{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </chakra.label>
                <Input
                  type="text"
                  autoFocus
                  required
                  maxLength={200}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: Diurese, Soro Fisiológico, Dieta Oral..."
                  px={3.5}
                  py={2.5}
                  h="auto"
                  fontSize="sm"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
                />
              </Box>

              <Box>
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Classificação{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </chakra.label>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Selecione" }, ...Object.entries(CLASSIFICACOES_BALANCO).map(([valor, rotulo]) => ({ value: String(valor), label: String(rotulo) }))] });
                  return (
                    <Select.Root collection={_col1} value={[String((classificacao) ?? '')]} onValueChange={(details) => setClassificacao((details.value[0] ?? '') as ClassificacaoBalanco | '')} size="md" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger aria-required="true" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary" fontSize="sm">
                          <Select.ValueText placeholder="Selecione" truncate />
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

              <chakra.label
                display="flex"
                alignItems="center"
                gap={2.5}
                p={3}
                rounded="xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                cursor="pointer"
              >
                <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(ativo)} onCheckedChange={(details) => setAtivo(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                <Text as="span">Item ativo</Text>
              </chakra.label>
            </Stack>
          </chakra.fieldset>
        </Box>

        {/* Rodapé */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="flex-end"
          align="center"
          gap={2.5}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={salvando}
            px={4}
            h={9}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: 'bg.muted' }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={salvando || !descricao.trim() || !classificacao}
            px={5}
            h={9}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            color="white"
            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
          >
            {salvando ? (
              <Spinner size="xs" color="white" />
            ) : itemParaEditar ? (
              <HStack gap={1.5}>
                <Icon icon="lucide:check" width={15} height={15} />
                <Text as="span">Salvar Alterações</Text>
              </HStack>
            ) : (
              <HStack gap={1.5}>
                <Icon icon="lucide:plus" width={15} height={15} />
                <Text as="span">Cadastrar</Text>
              </HStack>
            )}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
