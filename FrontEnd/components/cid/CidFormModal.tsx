'use client';

import { useState, FormEvent, useEffect } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ProtectedModal } from "@/components/ProtectedModal";
import { cidService } from '@/services/cidService';
import { CID, CIDFormData } from '@/types/assistencial/clinico';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface CidFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  cidParaEditar?: CID | null;
}

export function CidFormModal({ isOpen, onClose, onSuccess, cidParaEditar }: CidFormModalProps) {
  const estadoInicial: CIDFormData = { codigo: '', descricao: '' };
  const [formData, setFormData] = useState<CIDFormData>(estadoInicial);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen && cidParaEditar) {
      setFormData({ codigo: cidParaEditar.codigo, descricao: cidParaEditar.descricao });
      setErro('');
    } else if (isOpen) {
      setFormData(estadoInicial);
      setErro('');
    }
  }, [isOpen, cidParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.codigo.length < 3) return setErro('Código inválido.');
    if (formData.descricao.length < 3) return setErro('Descrição muito curta.');

    setErro('');
    setLoading(true);

    try {
      if (cidParaEditar) {
        await cidService.atualizar(cidParaEditar.id, formData);
        toast.success('CID atualizado!');
        onSuccess();
        onClose();
      } else {
        await cidService.criar(formData);
        toast.success('CID cadastrado!');
        onSuccess();
        setFormData(estadoInicial);
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao processar CID.');
    } finally {
      setLoading(false);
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
    <ProtectedModal onClose={onClose} permissions={["cid:criar", "cid:atualizar"]} matchAll={true}>
      <Flex
        position="fixed"
        inset={0}
        zIndex={70}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
      >
        <Flex
          bg={swissSurface}
          borderWidth="1px"
          borderColor={swissBorder}
          borderTopWidth="2.5px"
          borderTopColor={swissAccent}
          rounded="md"
          shadow="xl"
          w="full"
          maxW="md"
          maxH="90vh"
          overflow="hidden"
          direction="column"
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
                CATÁLOGO CLÍNICO • CID-10
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {cidParaEditar ? 'Editar CID' : 'Novo CID'}
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Classificação Internacional de Doenças e patologias
              </Text>
            </Box>
            <IconButton
              type="button"
              aria-label="Fechar"
              title="Fechar"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              rounded="sm"
              onClick={onClose}
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* Corpo rolável */}
          <Box flex={1} overflowY="auto" p={6}>
            <chakra.form id="cid-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                {erro && (
                  <HStack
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
                    Código CID <Box as="span" color={swissAccent}>*</Box>
                  </chakra.label>
                  <Input
                    type="text"
                    value={formData.codigo}
                    onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                    required
                    autoFocus
                    placeholder="Ex: J01.9"
                    w="full"
                    h="38px"
                    px={3}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    textTransform="uppercase"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>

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
                    Descrição / Patologia <Box as="span" color={swissAccent}>*</Box>
                  </chakra.label>
                  <Textarea
                    value={formData.descricao}
                    onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                    required
                    rows={4}
                    placeholder="Descreva a patologia ou condição clínica..."
                    w="full"
                    px={3}
                    py={2.5}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    resize="none"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>
              </Stack>
            </chakra.form>
          </Box>

          {/* Rodapé Editorial */}
          <Flex
            px={6}
            py={3.5}
            bg={swissSubtle}
            borderTopWidth="1px"
            borderColor={swissBorder}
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
                disabled={loading}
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
                form="cid-form"
                disabled={loading}
                h="36px"
                px={5}
                bg={swissInk}
                _hover={{ bg: swissInkHover }}
                color="white"
                rounded="sm"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                gap={1.5}
                cursor="pointer"
              >
                {loading ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:check" width={14} height={14} />
                )}
                {cidParaEditar ? 'Salvar alterações' : 'Cadastrar CID'}
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>
    </ProtectedModal>
  );
}
