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
              h={11}
              w={11}
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'brand.950' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
            >
              <Icon icon="lucide:door-open" width={20} height={20} />
            </Flex>
            <Heading as="h2" id={tituloId} fontSize="lg" fontWeight="bold" color="fg.primary">
              {quartoParaEditar ? 'Editar Quarto / Enfermaria' : 'Novo Quarto / Enfermaria'}
            </Heading>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar formulário"
            onClick={onClose}
            disabled={ocupado}
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        <Box flex="1" minH={0} overflowY="auto" p={6}>
          <chakra.fieldset disabled={ocupado} border="none" m={0} p={0}>
            <Stack gap={4}>
              {erro && (
                <HStack
                  role="alert"
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'red.950' }}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  gap={2}
                >
                  <Box flexShrink={0} display="flex">
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text>{erro}</Text>
                </HStack>
              )}

              <Box>
                <chakra.label
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Nome{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </chakra.label>
                <Input
                  name="nome"
                  required
                  autoFocus
                  maxLength={150}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Quarto 101"
                  h={10}
                  fontSize="sm"
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  _focus={{ borderColor: 'brand.500' }}
                />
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
                        <Select.Trigger aria-required="true" h={10} fontSize="sm" rounded="xl" bg="bg.surface" borderColor="border.subtle" color="fg.primary">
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
                gap={2}
                fontSize="xs"
                fontWeight="semibold"
                color="fg.secondary"
                cursor="pointer"
              >
                <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(isIsolamento)} name="is_isolamento" onCheckedChange={(details) => setIsIsolamento(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                Quarto de isolamento
              </chakra.label>
            </Stack>
          </chakra.fieldset>
        </Box>

        <Flex
          as="footer"
          flexShrink={0}
          justify="flex-end"
          gap={3}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          px={6}
          py={4}
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={ocupado}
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
            disabled={ocupado || !setores?.length}
            rounded="xl"
            bg="brand.600"
            _hover={{ bg: 'brand.700' }}
            px={4}
            h={10}
            fontSize="xs"
            fontWeight="semibold"
            color="white"
          >
            {ocupado ? (
              <>
                <Spinner size="xs" color="white" />
                Salvando…
              </>
            ) : (
              'Salvar'
            )}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
