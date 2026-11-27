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
  NativeSelect,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { catalogoLeitoService, type EnfermariaCatalogoLeito } from '@/services/catalogoLeitoService';
import type { Quarto } from '@/types/internacao/leito';
import { getApiErrorMessage } from '@/utils/apiError';

export type QuartoCatalogo = Quarto & { enfermaria?: EnfermariaCatalogoLeito };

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
  const [enfermariaId, setEnfermariaId] = useState(String(quartoParaEditar?.enfermaria_id ?? ''));
  const [isIsolamento, setIsIsolamento] = useState(Boolean(quartoParaEditar?.is_isolamento));
  const [enfermarias, setEnfermarias] = useState<EnfermariaCatalogoLeito[]>();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void catalogoLeitoService
      .enfermarias(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setEnfermarias(dados);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar as enfermarias.'));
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
    if (!enfermariaId) {
      setErro('Selecione uma enfermaria.');
      return;
    }

    setOcupado(true);
    setErro('');

    try {
      await catalogoLeitoService.quartos.salvar(
        {
          nome: nomeLimpo,
          enfermaria_id: Number(enfermariaId),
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
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:door-open" width={20} height={20} />
            </Flex>
            <Heading as="h2" id={tituloId} fontSize="lg" fontWeight="bold" color="fg.primary">
              {quartoParaEditar ? 'Editar Quarto' : 'Novo Quarto'}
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
                  _focus={{ borderColor: 'blue.500' }}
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
                  Enfermaria{' '}
                  <Text as="span" color="red.500">
                    *
                  </Text>
                </chakra.label>
                <NativeSelect.Root disabled={!enfermarias?.length}>
                  <NativeSelect.Field
                    name="enfermaria_id"
                    aria-required="true"
                    value={enfermariaId}
                    onChange={(event) => setEnfermariaId(event.target.value)}
                    h={10}
                    fontSize="sm"
                    rounded="xl"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    color="fg.primary"
                  >
                    <option value="">
                      {!enfermarias
                        ? 'Carregando enfermarias…'
                        : enfermarias.length
                          ? 'Selecione'
                          : 'Nenhuma enfermaria cadastrada'}
                    </option>
                    {enfermarias?.map((enfermaria) => (
                      <option key={enfermaria.id} value={enfermaria.id}>
                        {enfermaria.nome}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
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
                <chakra.input
                  type="checkbox"
                  name="is_isolamento"
                  checked={isIsolamento}
                  onChange={(e) => setIsIsolamento(e.target.checked)}
                  w={4}
                  h={4}
                  accentColor="blue.600"
                />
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
            disabled={ocupado || !enfermarias?.length}
            rounded="xl"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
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
