'use client';

import { useId, useState, type FormEvent } from 'react';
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
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { catalogoLeitoService } from '@/services/catalogoLeitoService';
import type { TipoLeitoCadastro } from '@/types/internacao/leito';
import { getApiErrorMessage } from '@/utils/apiError';

interface TipoLeitoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tipoParaEditar?: TipoLeitoCadastro | null;
}

export function TipoLeitoFormModal(props: TipoLeitoFormModalProps) {
  if (!props.isOpen) return null;
  return <ConteudoTipoLeitoForm key={props.tipoParaEditar?.id ?? 'novo'} {...props} />;
}

function ConteudoTipoLeitoForm({ onClose, onSuccess, tipoParaEditar }: TipoLeitoFormModalProps) {
  const tituloId = useId();
  const [descricao, setDescricao] = useState(tipoParaEditar?.descricao ?? '');
  const [ativo, setAtivo] = useState(tipoParaEditar?.status ?? true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;

    const descricaoLimpa = descricao.trim();
    if (!descricaoLimpa) {
      setErro('Preencha o campo Descrição.');
      return;
    }

    setOcupado(true);
    setErro('');

    try {
      await catalogoLeitoService.tipos.salvar(
        {
          descricao: descricaoLimpa,
          status: ativo,
        },
        tipoParaEditar?.id
      );
      toast.success(tipoParaEditar ? 'Cadastro atualizado.' : 'Cadastro criado.');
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
              CATÁLOGO DE LEITOS • TIPOS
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
              {tipoParaEditar ? 'Editar Tipo de Leito' : 'Novo Tipo de Leito'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Classificação assistencial e disponibilidade no cadastro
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
                  Descrição{' '}
                  <Box as="span" color={swissAccent}>
                    *
                  </Box>
                </chakra.label>
                <Input
                  name="descricao"
                  required
                  autoFocus
                  maxLength={150}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: UTI Adulto"
                  h="38px"
                  fontSize="sm"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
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
                    Tipo de leito ativo
                  </chakra.label>
                  <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                    Disponível para seleção ao cadastrar ou editar leitos
                  </Text>
                </Box>
                <Checkbox.Root
                  ids={{ hiddenInput: `${tituloId}-ativo` }}
                  colorPalette="brand"
                  size="sm"
                  checked={Boolean(ativo)}
                  name="ativo"
                  onCheckedChange={(details) => setAtivo(Boolean(details.checked))}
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
              disabled={ocupado}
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
