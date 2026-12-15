'use client';

import { useState, FormEvent, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { bancoSangueService } from '@/services/bancoSangueService';
import { BolsaSangue, MovimentarBolsaDTO } from '@/types/internacao/bancoSangue';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface MovimentarBolsaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  bolsa: BolsaSangue | null;
}

export function MovimentarBolsaModal({ isOpen, onClose, onSuccess, bolsa }: MovimentarBolsaModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const [formData, setFormData] = useState<MovimentarBolsaDTO>({
    tipo_movimentacao: 'SAIDA',
    observacao: ''
  });

  useEffect(() => {
    if (isOpen) {
      setErro('');
      setFormData({
        tipo_movimentacao: 'SAIDA',
        observacao: ''
      });
    }
  }, [isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bolsa) return;

    setErro('');

    if (!formData.observacao) {
      setErro('Por favor, informe uma observação para a movimentação.');
      return;
    }

    try {
      setLoading(true);
      await bancoSangueService.movimentarBolsa(bolsa.id, formData);
      toast.success(`Bolsa movimentada como ${formData.tipo_movimentacao}!`);
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao movimentar bolsa.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !bolsa) return null;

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
      zIndex={60}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={{ base: 2, sm: 4 }}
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
        maxW="lg"
        overflow="hidden"
        direction="column"
        maxH="90vh"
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
              BANCO DE SANGUE • MOVIMENTAÇÃO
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
              Movimentar Bolsa
            </Heading>
            <Text
              fontSize="xs"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              color={swissFgMuted}
              mt={0.5}
            >
              BOLSA {bolsa.codigo_externo}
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
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Formulário */}
        <chakra.form
          onSubmit={handleSubmit}
          flex={1}
          minH={0}
          display="flex"
          flexDirection="column"
          overflow="hidden"
        >
          <Box flex={1} overflowY="auto" p={6}>
            <Stack gap={5}>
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

              <Box
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
              >
                <Stack gap={3.5}>
                  <Flex
                    align="center"
                    justify="space-between"
                    pb={2.5}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                  >
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.14em"
                      textTransform="uppercase"
                      color={swissFgMuted}
                    >
                      Informações Atuais da Bolsa
                    </Text>
                    <Badge
                      px={2}
                      py={0.5}
                      rounded="xs"
                      fontSize="11px"
                      fontFamily="mono"
                      fontWeight="700"
                      fontVariantNumeric="tabular-nums"
                      bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' }}
                      color={{ base: 'rose.700', _dark: 'rose.300' }}
                      borderWidth="1px"
                      borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                    >
                      {bolsa.tipo_sanguineo}
                    </Badge>
                  </Flex>
                  <SimpleGrid columns={2} gap={4}>
                    <Box>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        Tipo Sanguíneo
                      </Text>
                      <Text
                        fontSize="sm"
                        fontFamily="mono"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                        color={{ base: 'rose.700', _dark: 'rose.300' }}
                        mt={1}
                      >
                        {bolsa.tipo_sanguineo}
                      </Text>
                    </Box>
                    <Box>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                      >
                        Hemocomponente
                      </Text>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} mt={1}>
                        {bolsa.hemocomponente?.descricao || 'N/A'}
                      </Text>
                    </Box>
                  </SimpleGrid>
                </Stack>
              </Box>

              <Stack gap={4}>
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
                    Tipo de Movimentação <Box as="span" color={swissAccent}>*</Box>
                  </chakra.label>
                  <Box position="relative">
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: "SAIDA", label: "Saída (Utilizada)" }, { value: "RESERVA", label: "Reserva" }, { value: "DESCARTE", label: "Descarte" }] });
                      return (
                        <Select.Root collection={_col1} value={String((formData.tipo_movimentacao) ?? '') !== '' ? [String(formData.tipo_movimentacao)] : []} onValueChange={(details) => setFormData({ ...formData, tipo_movimentacao: (details.value[0] ?? '') as any })} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h="38px" px={3} fontSize="sm" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
                              <Select.ValueText placeholder='Selecione...' truncate />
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
                    Observação / Justificativa <Box as="span" color={swissAccent}>*</Box>
                  </chakra.label>
                  <Textarea
                    value={formData.observacao}
                    onChange={e => setFormData({ ...formData, observacao: e.target.value })}
                    px={3.5}
                    py={2.5}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    minH="100px"
                    resize="none"
                    placeholder="Ex: Utilizada na cirurgia do leito 202"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>
              </Stack>
            </Stack>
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
              * Campos obrigatórios
            </Text>
            <HStack gap={2}>
              <Button
                type="button"
                onClick={onClose}
                disabled={loading}
                variant="outline"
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
                disabled={loading}
                h="36px"
                px={5}
                bg={swissInk}
                color="white"
                rounded="sm"
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                gap={1.5}
              >
                {loading ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
                {loading ? 'Processando...' : 'Confirmar Movimentação'}
              </Button>
            </HStack>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
