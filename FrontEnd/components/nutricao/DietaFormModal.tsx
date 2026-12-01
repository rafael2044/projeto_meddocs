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

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={60}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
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
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="2xl"
      >
        <Flex
          as="header"
          flexShrink={0}
          align="center"
          justify="space-between"
          gap={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <HStack gap={3}>
            <Flex
              h={10}
              w={10}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.950' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              <Icon icon="lucide:utensils" width={18} height={18} />
            </Flex>
            <Box minW={0}>
              <Heading as="h2" id={tituloId} fontSize="md" fontWeight="bold" color="fg.primary">
                {produto.dieta ? 'Editar Ficha da Dieta' : 'Completar Cadastro da Dieta'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" truncate>
                {produto.nome}
                {produto.unidade_dispensacao ? ` · ${produto.unidade_dispensacao}` : ''}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar formulário"
            onClick={onClose}
            disabled={salvando}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        <Box flex="1" minH={0} overflowY="auto" p={6}>
          <chakra.fieldset disabled={salvando} border="none" m={0} p={0}>
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
                  p={3.5}
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  color={{ base: 'rose.600', _dark: 'rose.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.900/50' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  gap={2}
                >
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                  <Text>{erro}</Text>
                </HStack>
              )}

              <Box>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Tipo de dieta *
                </Text>
                <Select.Root
                  collection={tipoDietaCollection}
                  value={String(ficha.tipo ?? '') !== '' ? [String(ficha.tipo)] : []}
                  onValueChange={(details) =>
                    setFicha({ ...ficha, tipo: (details.value[0] ?? 'ORAL') as DietaCadastro['tipo'] })
                  }
                  disabled={salvando}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      h="40px"
                      px={3.5}
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.subtle"
                      color="fg.primary"
                      fontSize="xs"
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
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        rounded="xl"
                        shadow="lg"
                        p={1.5}
                        minW="var(--reference-width)"
                      >
                        {tipoDietaCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="lg"
                            px={2.5}
                            py={2}
                            fontSize="xs"
                            cursor="pointer"
                            _highlighted={{
                              bg: { base: 'brand.50', _dark: 'brand.900/45' },
                              color: { base: 'brand.700', _dark: 'brand.200' },
                            }}
                          >
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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

        <Flex
          as="footer"
          flexShrink={0}
          align="center"
          justify="flex-end"
          gap={2}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            h="38px"
            px={4}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            cursor="pointer"
            _hover={{ bg: 'bg.muted', color: 'fg.primary' }}
            onClick={onClose}
            disabled={salvando}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            size="sm"
            colorPalette="brand"
            bg="brand.600"
            color="white"
            h="38px"
            px={4}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            cursor="pointer"
            _hover={{ bg: 'brand.700' }}
            disabled={salvando}
          >
            {salvando ? <Spinner size="xs" /> : <Icon icon="lucide:check" width={15} height={15} />}
            {salvando ? 'Salvando...' : 'Salvar'}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
