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
  Checkbox,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { formaFarmaceuticaService, type FormaFarmaceutica } from '@/services/formaFarmaceuticaService';
import { getApiErrorMessage } from '@/utils/apiError';

interface FormaFarmaceuticaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  formaParaEditar?: FormaFarmaceutica | null;
  zIndex?: number;
}

export function FormaFarmaceuticaFormModal({
  isOpen,
  onClose,
  onSuccess,
  formaParaEditar = null,
  zIndex = 60,
}: FormaFarmaceuticaFormModalProps) {
  const tituloId = useId();
  const [nome, setNome] = useState('');
  const [permiteReconstituicao, setPermiteReconstituicao] = useState(false);
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setNome('');
      setPermiteReconstituicao(false);
      setAtivo(true);
      setErro('');
      return;
    }
    setNome(formaParaEditar?.nome ?? '');
    setPermiteReconstituicao(formaParaEditar?.permite_reconstituicao ?? false);
    setAtivo(formaParaEditar?.ativo ?? true);
    setErro('');
  }, [isOpen, formaParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (salvando || !nome.trim()) return;

    setSalvando(true);
    setErro('');
    try {
      const dados = { nome: nome.trim(), permite_reconstituicao: permiteReconstituicao };
      if (formaParaEditar) {
        await formaFarmaceuticaService.atualizar(formaParaEditar.id, { ...dados, ativo });
        toast.success('Forma farmacêutica atualizada com sucesso.');
      } else {
        await formaFarmaceuticaService.criar(dados);
        toast.success('Forma farmacêutica cadastrada com sucesso.');
      }
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar a forma farmacêutica.'));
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
              FARMACOLOGIA • MEDDOCS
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
              {formaParaEditar ? 'Editar Forma Farmacêutica' : 'Nova Forma Farmacêutica'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {formaParaEditar
                ? 'Atualize os dados da forma farmacêutica'
                : 'Cadastro de forma usada em medicamentos'}
            </Text>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar"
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

        {/* Corpo rolável */}
        <Box flex="1" overflowY="auto" minH={0} p={6}>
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
                type="text"
                autoFocus
                required
                maxLength={100}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Comprimido, Pó Liófilo para Injeção..."
                h="38px"
                px={3}
                fontSize="sm"
                rounded="sm"
                borderColor={swissBorder}
                bg={swissSurface}
                color={swissFgPrimary}
                _placeholder={{ color: swissFgMuted }}
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
            </Box>

            <chakra.label
              display="flex"
              alignItems="center"
              gap={3}
              p={3}
              rounded="sm"
              bg={swissSubtle}
              borderWidth="1px"
              borderColor={swissBorder}
              _hover={{ borderColor: swissBorderStrong }}
              transition="border-color 0.15s"
              cursor="pointer"
            >
              <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(permiteReconstituicao)} onCheckedChange={(details) => setPermiteReconstituicao(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
              <Text as="span" fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                Permite reconstituição
              </Text>
            </chakra.label>

            {formaParaEditar && (
              <chakra.label
                display="flex"
                alignItems="center"
                gap={3}
                p={3}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                _hover={{ borderColor: swissBorderStrong }}
                transition="border-color 0.15s"
                cursor="pointer"
              >
                <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(ativo)} onCheckedChange={(details) => setAtivo(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                <Text as="span" fontSize="xs" fontWeight="500" color={swissFgPrimary}>
                  Forma farmacêutica ativa
                </Text>
              </chakra.label>
            )}
          </Stack>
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
              h="36px"
              px={4}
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
              disabled={salvando || !nome.trim()}
              h="36px"
              px={5}
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              gap={1.5}
              cursor="pointer"
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            >
              {salvando ? (
                <Spinner size="xs" color="white" />
              ) : formaParaEditar ? (
                <>
                  <Icon icon="lucide:check" width={14} height={14} />
                  Salvar alterações
                </>
              ) : (
                <>
                  <Icon icon="lucide:plus" width={14} height={14} />
                  Cadastrar
                </>
              )}
            </Button>
          </HStack>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
