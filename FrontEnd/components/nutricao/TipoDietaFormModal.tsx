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
              NUTRIÇÃO CLÍNICA • TIPOS DE DIETA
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
              {tipoParaEditar ? 'Editar Tipo de Dieta' : 'Novo Tipo de Dieta'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Classificação para prescrição nutricional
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
                  Nome do tipo de dieta <Box as="span" color={swissAccent}>*</Box>
                </chakra.label>
                <Input
                  autoFocus
                  required
                  maxLength={100}
                  placeholder="Ex: Branda, Pastosa, Zero..."
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  h="38px"
                  fontSize="sm"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              <Flex
                as="label"
                align="center"
                justify="space-between"
                gap={4}
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                cursor="pointer"
              >
                <Box>
                  <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                    Registro ativo
                  </Text>
                  <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                    Disponível para seleção nas prescrições médicas
                  </Text>
                </Box>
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
              </Flex>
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
