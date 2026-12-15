'use client';

import { useState, FormEvent, useEffect } from 'react';
import {
  Badge,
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
import { especialidadeService } from '@/services/especialidadeService';
import { Especialidade } from '@/types/accounts/profissional';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface EspecialidadeCadastroFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  paraEditar?: Especialidade | null;
}

export function EspecialidadeCadastroFormModal({
  isOpen,
  onClose,
  onSuccess,
  paraEditar,
}: EspecialidadeCadastroFormModalProps) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNome(paraEditar?.nome || '');
      setDescricao(paraEditar?.descricao || '');
      setErro('');
    }
  }, [isOpen, paraEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 3 || nome.trim().length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }

    if (
      descricao.trim().length > 0 &&
      (descricao.trim().length < 10 || descricao.trim().length > 500)
    ) {
      setErro('A descrição deve ter entre 10 e 500 caracteres.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        nome: nome.trim(),
        descricao: descricao.trim() || undefined,
      };

      if (paraEditar) {
        await especialidadeService.update(paraEditar.id, payload);
        toast.success('Especialidade atualizada!');
        onSuccess();
        onClose();
      } else {
        await especialidadeService.criar(payload);
        toast.success('Especialidade cadastrada!');
        setNome('');
        setDescricao('');
        onSuccess();
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const detail = axiosError.response?.data?.detail;
      const mensagem = Array.isArray(detail)
        ? detail.map((e: any) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'Erro ao salvar a especialidade.';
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
      inset={0}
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
        maxW="lg"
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
            <HStack gap={2} mb={1}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={swissAccent}
              >
                ESPECIALIDADES CLÍNICAS • MEDDOCS
              </Text>
              {paraEditar && (
                <Badge
                  px={1.5}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  fontVariantNumeric="tabular-nums"
                  variant="subtle"
                  colorPalette="brand"
                >
                  ID #{paraEditar.id}
                </Badge>
              )}
            </HStack>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {paraEditar ? 'Editar Especialidade' : 'Nova Especialidade'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Catálogo de especialidades médicas e clínicas
            </Text>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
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
        <Box flex={1} overflowY="auto" p={6}>
          <chakra.form id="especialidade-form" onSubmit={handleSubmit}>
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
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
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
                  Nome da Especialidade <Box as="span" color={swissAccent}>*</Box>
                </chakra.label>
                <Box position="relative">
                  <Flex
                    position="absolute"
                    left={3}
                    top="50%"
                    transform="translateY(-50%)"
                    color={swissFgMuted}
                    pointerEvents="none"
                    zIndex={1}
                  >
                    <Icon icon="lucide:stethoscope" width={14} height={14} />
                  </Flex>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    placeholder="Ex.: Cardiologia, Ortopedia, Pediatria..."
                    w="full"
                    pl={9}
                    pr={3}
                    h="38px"
                    fontSize="sm"
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>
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
                  Descrição e Observações{' '}
                  <Box as="span" fontWeight="400" opacity={0.8}>
                    (opcional)
                  </Box>
                </chakra.label>
                <Textarea
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  rows={4}
                  placeholder="Informe detalhes ou escopo de atendimento desta especialidade..."
                  w="full"
                  px={3}
                  py={2.5}
                  fontSize="sm"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  _placeholder={{ color: swissFgMuted }}
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  resize="none"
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
          align="center"
          justify="space-between"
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
              form="especialidade-form"
              disabled={loading || !nome.trim()}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              h="36px"
              px={5}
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
              {paraEditar ? 'Salvar alterações' : 'Cadastrar especialidade'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
