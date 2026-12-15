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
import { exameService } from '@/services/exameService';
import { Exame, ExameFormData } from '@/types/assistencial/clinico';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { TipoExameSelect } from './TipoExameSelect';

interface ExameFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  exameParaEditar?: Exame | null;
}

export function ExameFormModal({ isOpen, onClose, onSuccess, exameParaEditar }: ExameFormModalProps) {
  const estadoInicial: ExameFormData = { nome: '', descricao: '', tipo_exame_id: null };
  const [formData, setFormData] = useState<ExameFormData>(estadoInicial);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen && exameParaEditar) {
      setFormData({
        nome: exameParaEditar.nome,
        descricao: exameParaEditar.descricao || '',
        tipo_exame_id: exameParaEditar.tipo_exame_id || null,
      });
      setErro('');
    } else if (isOpen) {
      setFormData(estadoInicial);
      setErro('');
    }
  }, [isOpen, exameParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (formData.nome.length < 3) return setErro('Nome muito curto.');

    setLoading(true);
    setErro('');

    try {
      if (exameParaEditar) {
        await exameService.atualizar(exameParaEditar.id, formData);
        toast.success('Exame atualizado!');
        onSuccess();
        onClose();
      } else {
        await exameService.criar(formData);
        toast.success('Exame cadastrado!');
        onSuccess();
        setFormData(estadoInicial);
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e: any) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Erro ao salvar exame.';
      setErro(mensagem);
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
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        direction="column"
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
              CATÁLOGO CLÍNICO • MEDDOCS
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
              {exameParaEditar ? 'Editar Exame' : 'Novo Exame'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Cadastro de exames clínicos e laboratoriais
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
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} minH={0} overflowY="auto" p={6}>
          <chakra.form id="exame-form" onSubmit={handleSubmit}>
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
                  <Box flexShrink={0}>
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
                  Nome do Exame <Box as="span" color={swissAccent}>*</Box>
                </chakra.label>
                <Input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  required
                  autoFocus
                  placeholder="Ex: HEMOGRAMA COMPLETO"
                  w="full"
                  h="38px"
                  fontSize="sm"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  textTransform="uppercase"
                  _placeholder={{ color: swissFgMuted, textTransform: 'none' }}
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
                  Tipo de Exame
                </chakra.label>
                <TipoExameSelect
                  value={String(formData.tipo_exame_id || '')}
                  onChange={(id) => setFormData({ ...formData, tipo_exame_id: id ? Number(id) : null })}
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
                  Descrição / Instruções{' '}
                  <Box as="span" fontWeight="400" textTransform="none" letterSpacing="normal">
                    (Opcional)
                  </Box>
                </chakra.label>
                <Textarea
                  value={formData.descricao}
                  onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                  rows={4}
                  placeholder="Instruções de preparo, jejum ou observações..."
                  w="full"
                  px={3}
                  py={2.5}
                  fontSize="sm"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  resize="none"
                  _placeholder={{ color: swissFgMuted }}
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
              form="exame-form"
              disabled={loading}
              h="36px"
              px={5}
              bg={swissInk}
              color="white"
              rounded="sm"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {exameParaEditar ? 'Salvar alterações' : 'Cadastrar exame'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
