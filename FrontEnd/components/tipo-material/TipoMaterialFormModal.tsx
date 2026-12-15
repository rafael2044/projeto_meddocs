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
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { notaFiscalService } from '@/services/financeiroDocumentoService';
import type { CadastroFinanceiro } from '@/types/financeiro/contaPagar';
import { getApiErrorMessage } from '@/utils/apiError';

interface TipoMaterialFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tipoParaEditar?: CadastroFinanceiro | null;
  zIndex?: number;
}

export function TipoMaterialFormModal({
  isOpen,
  onClose,
  onSuccess,
  tipoParaEditar = null,
  zIndex = 60,
}: TipoMaterialFormModalProps) {
  const tituloId = useId();
  const [nome, setNome] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setNome('');
      setErro('');
      return;
    }
    setNome(tipoParaEditar?.nome ?? '');
    setErro('');
  }, [isOpen, tipoParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (salvando) return;

    const nomeLimpo = nome.trim();
    if (nomeLimpo.length < 2 || nomeLimpo.length > 100) {
      setErro('O nome deve ter entre 2 e 100 caracteres.');
      return;
    }

    setErro('');
    setSalvando(true);
    try {
      if (tipoParaEditar) {
        await notaFiscalService.updateMaterialType(tipoParaEditar.id, { nome: nomeLimpo });
        toast.success('Tipo de material atualizado com sucesso.');
      } else {
        await notaFiscalService.createMaterialType(nomeLimpo);
        toast.success('Tipo de material cadastrado com sucesso.');
      }
      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o tipo de material.'));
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
              FINANCEIRO & SUPRIMENTOS • MEDDOCS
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
              {tipoParaEditar ? 'Editar Tipo de Material' : 'Novo Tipo de Material'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {tipoParaEditar
                ? 'Atualize os dados do tipo de material'
                : 'Cadastro de tipo de material usado nas notas fiscais'}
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

        {/* Corpo */}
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
                Nome <Box as="span" color={swissAccent}>*</Box>
              </chakra.label>
              <Input
                type="text"
                autoFocus
                required
                minLength={2}
                maxLength={100}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Material Hospitalar, Medicamentos..."
                h="38px"
                fontSize="sm"
                rounded="sm"
                borderColor={swissBorder}
                bg={swissSurface}
                color={swissFgPrimary}
                _placeholder={{ color: swissFgMuted }}
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
            </Box>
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
            * Campo obrigatório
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
              disabled={salvando || !nome.trim()}
              px={5}
              h="36px"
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
              ) : (
                <Icon icon="lucide:check" width={14} height={14} />
              )}
              <Text as="span">{tipoParaEditar ? 'Salvar alterações' : 'Cadastrar'}</Text>
            </Button>
          </HStack>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
