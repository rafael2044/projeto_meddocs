'use client';

import { useState, FormEvent, useEffect } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  IconButton,
  SimpleGrid,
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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={60}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="lg"
        overflow="hidden"
        direction="column"
        maxH="90vh"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Flex align="center" gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:arrow-right-left" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Movimentar Bolsa
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Bolsa {bolsa.codigo_externo}
              </Text>
            </Box>
          </Flex>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'red.500', bg: { base: 'slate.100', _dark: 'slate.800' } }}
          >
            <Icon icon="lucide:x" width={20} height={20} />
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
                <Flex
                  p={4}
                  bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                  rounded="xl"
                  align="center"
                  gap={3}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={20} height={20} />
                  </Box>
                  <Text fontSize="xs" fontWeight="semibold">
                    {erro}
                  </Text>
                </Flex>
              )}

              <Box
                p={5}
                rounded="2xl"
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Stack gap={4}>
                  <Flex
                    align="center"
                    gap={2.5}
                    pb={2}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Flex
                      w={7}
                      h={7}
                      rounded="lg"
                      bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      align="center"
                      justify="center"
                    >
                      <Icon icon="lucide:info" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Informações Atuais
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Dados da bolsa selecionada
                      </Text>
                    </Box>
                  </Flex>
                  <SimpleGrid columns={2} gap={4}>
                    <Box>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Tipo Sanguíneo
                      </Text>
                      <Text fontSize="sm" fontWeight="bold" color={{ base: 'red.600', _dark: 'red.400' }} mt={0.5}>
                        {bolsa.tipo_sanguineo}
                      </Text>
                    </Box>
                    <Box>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Hemocomponente
                      </Text>
                      <Text fontSize="sm" fontWeight="bold" color="fg.primary" mt={0.5}>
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
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Tipo de Movimentação
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:arrow-right-left" width={16} height={16} />
                    </Box>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: "SAIDA", label: "Saída (Utilizada)" }, { value: "RESERVA", label: "Reserva" }, { value: "DESCARTE", label: "Descarte" }] });
                      return (
                        <Select.Root collection={_col1} value={String((formData.tipo_movimentacao) ?? '') !== '' ? [String(formData.tipo_movimentacao)] : []} onValueChange={(details) => setFormData({ ...formData, tipo_movimentacao: (details.value[0] ?? '') as any })} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder='Selecione...' truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Observação / Justificativa
                  </chakra.label>
                  <Textarea
                    value={formData.observacao}
                    onChange={e => setFormData({ ...formData, observacao: e.target.value })}
                    px={3.5}
                    py={2.5}
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    minH="100px"
                    resize="none"
                    placeholder="Ex: Utilizada na cirurgia do leito 202"
                  />
                </Box>
              </Stack>
            </Stack>
          </Box>

          {/* Rodapé */}
          <Flex
            px={6}
            py={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
            justify="flex-end"
            gap={3}
            flexShrink={0}
          >
            <Button
              type="button"
              onClick={onClose}
              variant="ghost"
              size="sm"
              px={4}
              py={2.5}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              _hover={{ bg: { base: 'rgba(226, 232, 240, 0.7)', _dark: 'slate.800' } }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              colorPalette="blue"
              size="sm"
              px={5}
              py={2.5}
              h="auto"
              bg="blue.600"
              color="white"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              shadow="sm"
              _hover={{ bg: 'blue.700' }}
              _disabled={{ bg: 'slate.400', cursor: 'not-allowed' }}
              gap={2}
            >
              {loading ? 'Processando...' : 'Confirmar Movimentação'}
            </Button>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
