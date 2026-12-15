'use client';

import { useId, useMemo, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Portal,
  Select,
  Spinner,
  Stack,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { DietaCadastro, DietaCatalogo, dietaService } from '@/services/dietaService';
import { getApiErrorMessage } from '@/utils/apiError';

interface DietaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (atualizado: DietaCatalogo) => void;
  produto: DietaCatalogo | null;
}

export function DietaFormModal(props: DietaFormModalProps) {
  if (!props.isOpen || !props.produto) return null;
  return <ConteudoDietaForm key={props.produto.produto_id} {...props} produto={props.produto} />;
}

function ConteudoDietaForm({
  onClose,
  onSuccess,
  produto,
}: Omit<DietaFormModalProps, 'produto'> & { produto: DietaCatalogo }) {
  const tituloId = useId();
  const [ficha, setFicha] = useState<DietaCadastro>(produto.dieta ?? { tipo: 'ORAL' });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const tipoDietaCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'ORAL', label: 'Oral' },
          { value: 'ENTERAL', label: 'Enteral' },
        ],
      }),
    []
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;

    setSalvando(true);
    setErro('');
    try {
      const atualizado = await dietaService.salvar(produto.produto_id, ficha);
      toast.success('Ficha de dieta salva.');
      onSuccess(atualizado);
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar a dieta.'));
    } finally {
      setSalvando(false);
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
      p={{ base: 2, sm: 4 }}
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
        {/* Cabeçalho Editorial */}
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
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              NUTRIÇÃO CLÍNICA • DIETAS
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
              {produto.dieta ? 'Editar Ficha da Dieta' : 'Completar Cadastro da Dieta'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5} truncate>
              {produto.nome}
              {produto.unidade ? ` · ${produto.unidade}` : ''}
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar formulário"
            onClick={onClose}
            disabled={salvando}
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

        {/* Corpo rolável */}
        <Box flex="1" minH={0} overflowY="auto" p={6}>
          <chakra.fieldset disabled={salvando} border="none" m={0} p={0}>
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
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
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
                  Tipo de dieta <Box as="span" color={swissAccent}>*</Box>
                </chakra.label>
                <Select.Root
                  collection={tipoDietaCollection}
                  value={String(ficha.tipo ?? '') !== '' ? [String(ficha.tipo)] : []}
                  onValueChange={(details) =>
                    setFicha({ ...ficha, tipo: (details.value[0] ?? 'ORAL') as DietaCadastro['tipo'] })
                  }
                  disabled={salvando}
                  positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      h="38px"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      fontSize="sm"
                      cursor="pointer"
                    >
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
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
                        {tipoDietaCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="sm"
                            px={2.5}
                            py={2}
                            fontSize="sm"
                            cursor="pointer"
                            _highlighted={{
                              bg: { base: 'brand.50', _dark: 'brand.900/45' },
                              color: { base: 'brand.700', _dark: 'brand.200' },
                            }}
                          >
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </Box>
            </Stack>
          </chakra.fieldset>
        </Box>

        {/* Rodapé Editorial */}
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
              h="36px"
              px={4}
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              borderColor={swissBorder}
              bg={swissSurface}
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={onClose}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              bg={swissInk}
              color="white"
              h="36px"
              px={5}
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              gap={1.5}
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
              disabled={salvando}
            >
              {salvando ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {salvando ? 'Salvando...' : 'Salvar'}
            </Button>
          </HStack>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
