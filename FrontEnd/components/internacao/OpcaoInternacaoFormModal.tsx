'use client';

import { useState, FormEvent, useEffect } from 'react';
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
import {
  admissaoService,
  cadastrosInternacao,
  OpcaoInternacao,
  TipoCadastroInternacao,
} from '@/services/admissaoService';
import { getApiErrorMessage } from '@/utils/apiError';

interface OpcaoInternacaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tipo: TipoCadastroInternacao;
  paraEditar?: OpcaoInternacao | null;
}

export function OpcaoInternacaoFormModal({
  isOpen,
  onClose,
  onSuccess,
  tipo,
  paraEditar,
}: OpcaoInternacaoFormModalProps) {
  const [nome, setNome] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNome(paraEditar?.nome || '');
      setErro('');
    }
  }, [isOpen, paraEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 1 || nome.trim().length > 150) {
      setErro('O nome deve ter entre 1 e 150 caracteres.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        nome: nome.trim(),
        ativo: paraEditar?.ativo ?? true,
      };

      if (paraEditar) {
        await admissaoService.salvar(tipo, payload, paraEditar.id);
        toast.success('Opção atualizada!');
        onSuccess();
        onClose();
      } else {
        await admissaoService.salvar(tipo, payload);
        toast.success('Opção cadastrada!');
        setNome('');
        onSuccess();
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao salvar a opção.'));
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
              INTERNAÇÃO • CADASTROS AUXILIARES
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
              {paraEditar ? 'Editar Opção' : 'Nova Opção'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Categoria:{' '}
              <Text as="span" fontWeight="600" color={swissFgSecondary}>
                {cadastrosInternacao[tipo]}
              </Text>
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar modal"
            onClick={onClose}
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
          <chakra.form id="opcao-internacao-form" onSubmit={handleSubmit}>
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
                  Nome da Opção{' '}
                  <Box as="span" color={swissAccent}>
                    *
                  </Box>
                </chakra.label>
                <Input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  maxLength={150}
                  placeholder="Digite o nome da opção..."
                  h="38px"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  fontSize="sm"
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
              form="opcao-internacao-form"
              disabled={loading || !nome.trim()}
              h="36px"
              px={5}
              bg={swissInk}
              _hover={{ bg: swissInkHover }}
              color="white"
              rounded="sm"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              gap={1.5}
              cursor="pointer"
            >
              {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {paraEditar ? 'Salvar alterações' : 'Cadastrar opção'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
