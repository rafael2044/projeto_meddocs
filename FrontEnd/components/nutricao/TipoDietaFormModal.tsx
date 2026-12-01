'use client';

import { useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  chakra,
  Checkbox,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { dietaService, TipoDietaMedica } from '@/services/dietaService';
import { getApiErrorMessage } from '@/utils/apiError';

interface TipoDietaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tipoParaEditar?: TipoDietaMedica | null;
}

export function TipoDietaFormModal(props: TipoDietaFormModalProps) {
  if (!props.isOpen) return null;
  return <ConteudoTipoDietaForm key={props.tipoParaEditar?.id ?? 'novo'} {...props} />;
}

function ConteudoTipoDietaForm({ onClose, onSuccess, tipoParaEditar }: TipoDietaFormModalProps) {
  const tituloId = useId();
  const [nome, setNome] = useState(tipoParaEditar?.nome ?? '');
  const [ativo, setAtivo] = useState(tipoParaEditar?.ativo ?? true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;

    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro('Preencha o campo Nome.');
      return;
    }

    setSalvando(true);
    setErro('');

    try {
      await dietaService.salvarTipo({ nome: nomeLimpo, ativo }, tipoParaEditar?.id);
      toast.success(tipoParaEditar ? 'Tipo de dieta atualizado.' : 'Tipo de dieta criado.');
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o tipo de dieta.'));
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
              <Icon icon="lucide:utensils-crossed" width={18} height={18} />
            </Flex>
            <Heading as="h2" id={tituloId} fontSize="md" fontWeight="bold" color="fg.primary">
              {tipoParaEditar ? 'Editar Tipo de Dieta' : 'Novo Tipo de Dieta'}
            </Heading>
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
                <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Nome do tipo de dieta *
                </chakra.label>
                <Input
                  autoFocus
                  required
                  maxLength={100}
                  placeholder="Ex: Branda, Pastosa, Zero..."
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  h="40px"
                  px={3.5}
                  fontSize="xs"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  color="fg.primary"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                  }}
                />
              </Box>

              <HStack
                as="label"
                gap={2.5}
                p={3}
                rounded="xl"
                bg="bg.subtle"
                borderWidth="1px"
                borderColor="border.subtle"
                cursor="pointer"
              >
                <Checkbox.Root
                  as="span"
                  colorPalette="brand"
                  size="sm"
                  checked={ativo}
                  onCheckedChange={(details) => setAtivo(Boolean(details.checked))}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control cursor="pointer" />
                </Checkbox.Root>
                <Box>
                  <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                    Registro ativo
                  </Text>
                  <Text fontSize="2xs" color="fg.muted">
                    Disponível para seleção nas prescrições médicas
                  </Text>
                </Box>
              </HStack>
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
