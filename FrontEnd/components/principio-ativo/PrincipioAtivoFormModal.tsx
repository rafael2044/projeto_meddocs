'use client';

import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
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
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { principioAtivoService } from '@/services/principioAtivoService';
import type { PrincipioAtivo } from '@/types/estoque/medicamento';
import { getApiErrorMessage } from '@/utils/apiError';

interface PrincipioAtivoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  principioParaEditar?: PrincipioAtivo | null;
}

export function PrincipioAtivoFormModal({
  isOpen,
  onClose,
  onSuccess,
  principioParaEditar = null,
}: PrincipioAtivoFormModalProps) {
  const [nome, setNome] = useState('');
  const [classeTerapeutica, setClasseTerapeutica] = useState('');
  const [descricao, setDescricao] = useState('');
  const [statusAtivo, setStatusAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErro('');
    if (principioParaEditar) {
      setNome(principioParaEditar.nome || '');
      setClasseTerapeutica(principioParaEditar.classe_terapeutica || '');
      setDescricao(principioParaEditar.descricao || '');
      setStatusAtivo(principioParaEditar.status ?? principioParaEditar.ativo ?? true);
    } else {
      setNome('');
      setClasseTerapeutica('');
      setDescricao('');
      setStatusAtivo(true);
    }
  }, [isOpen, principioParaEditar]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    const nomeLimpo = nome.trim();
    if (nomeLimpo.length < 2 || nomeLimpo.length > 150) {
      setErro('O nome deve ter entre 2 e 150 caracteres.');
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        nome: nomeLimpo,
        classe_terapeutica: classeTerapeutica.trim() || null,
        descricao: descricao.trim() || null,
        status: statusAtivo,
      };

      if (principioParaEditar) {
        await principioAtivoService.atualizar(principioParaEditar.id, payload);
        toast.success('Princípio ativo atualizado com sucesso.');
      } else {
        await principioAtivoService.criar(payload);
        toast.success('Princípio ativo cadastrado com sucesso.');
      }

      onSuccess();
      onClose();
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao salvar o princípio ativo.'));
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
      zIndex={80}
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
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              FARMÁCIA & ESTOQUE • MEDDOCS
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
              {principioParaEditar ? 'Editar Princípio Ativo' : 'Novo Princípio Ativo'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Informe os dados do princípio ativo farmacológico
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            onClick={onClose}
            color={swissFgMuted}
            rounded="sm"
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Formulário */}
        <Box p={6} overflowY="auto" flex={1}>
          <chakra.form id="principio-ativo-form" onSubmit={handleSubmit}>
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
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              <Box>
                <chakra.label
                  htmlFor="pa-nome"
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
                  id="pa-nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Dipirona Sódica, Amoxicilina..."
                  h="38px"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  fontSize="sm"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              <Box>
                <chakra.label
                  htmlFor="pa-classe"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Classe Terapêutica
                </chakra.label>
                <Input
                  id="pa-classe"
                  type="text"
                  value={classeTerapeutica}
                  onChange={(e) => setClasseTerapeutica(e.target.value)}
                  placeholder="Ex.: Analgésico e Antitérmico, Antibiótico Beta-lactâmico..."
                  h="38px"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  fontSize="sm"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              <Box>
                <chakra.label
                  htmlFor="pa-descricao"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Descrição
                </chakra.label>
                <Textarea
                  id="pa-descricao"
                  rows={3}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Observações clínicas, mecanismo de ação ou informações complementares..."
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  fontSize="sm"
                  resize="none"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>

              <Box>
                <chakra.label
                  htmlFor="pa-status"
                  display="block"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
                  mb={1.5}
                >
                  Status
                </chakra.label>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Ativo" }, { value: "false", label: "Inativo" }] });
                  return (
                    <Select.Root ids={{ trigger: 'pa-status' }} collection={_col1} value={[statusAtivo ? 'true' : 'false']} onValueChange={(details) => setStatusAtivo((details.value[0] ?? '') === 'true')} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="38px" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary} fontSize="sm">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                            {_col1.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={swissAccent} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                  );
                })()}
              </Box>
            </Stack>
          </chakra.form>
        </Box>

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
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
              form="principio-ativo-form"
              disabled={salvando}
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
              {salvando ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              {principioParaEditar ? 'Salvar alterações' : 'Cadastrar'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
