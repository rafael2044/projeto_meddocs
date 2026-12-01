'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Spinner,
  Text,
  VStack,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { modeloPrescricaoService } from '@/services/modeloPrescricaoService';
import { ModeloPrescricaoListItem, ModeloPrescricao } from '@/types/internacao/modeloPrescricao';

interface ModeloPrescricaoSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (modelo: ModeloPrescricao) => void;
  onSkip: () => void;
}

export function ModeloPrescricaoSelectModal({ isOpen, onClose, onSelect, onSkip }: ModeloPrescricaoSelectModalProps) {
  const [modelos, setModelos] = useState<ModeloPrescricaoListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingSelect, setLoadingSelect] = useState(false);
  const [modeloSelecionadoId, setModeloSelecionadoId] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      carregarModelos();
    }
  }, [isOpen]);

  async function carregarModelos() {
    try {
      setLoading(true);
      const res = await modeloPrescricaoService.listar(0, 100);
      setModelos(res.dados);
    } catch (error) {
      console.error('Erro ao carregar modelos:', error);
      toast.error('Erro ao carregar modelos de prescrição.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSelecionar() {
    if (!modeloSelecionadoId) {
      toast.error('Selecione um modelo para continuar.');
      return;
    }

    try {
      setLoadingSelect(true);
      const modelo = await modeloPrescricaoService.buscarPorId(modeloSelecionadoId);
      onSelect(modelo);
    } catch (error) {
      console.error('Erro ao buscar modelo:', error);
      toast.error('Erro ao carregar modelo selecionado.');
    } finally {
      setLoadingSelect(false);
    }
  }

  const modeloSelecionado = modelos.find(m => m.id === modeloSelecionadoId);

  if (!isOpen) return null;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.7)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Box
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="md"
        borderWidth="1px"
        borderColor="border.subtle"
        overflow="hidden"
      >
        <Box bg="blue.600" p={4} color="white">
          <HStack gap={3}>
            <Icon icon="material-symbols-light:prescriptions" width={32} height={32} />
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="black" textTransform="uppercase" letterSpacing="tight">
                Modelos de Prescrição
              </Heading>
              <Text fontSize="xs" opacity={0.8}>Selecione um modelo para iniciar a prescrição</Text>
            </Box>
          </HStack>
        </Box>

        <Box p={6}>
          <Text fontSize="sm" color="fg.secondary" mb={4}>
            Esta é a primeira prescrição para este paciente. Você pode selecionar um modelo de prescrição para carregar os itens automaticamente ou iniciar uma prescrição em branco.
          </Text>

          {loading ? (
            <HStack justify="center" py={8} gap={2}>
              <Spinner size="md" color="blue.600" />
              <Text fontSize="sm" color="fg.muted">Carregando modelos...</Text>
            </HStack>
          ) : modelos.length === 0 ? (
            <VStack textAlign="center" py={8} gap={1}>
              <Box color="slate.300" mb={2}>
                <Icon icon="lucide:file-text" width={48} height={48} />
              </Box>
              <Text fontSize="sm" fontWeight="medium" color="fg.muted">Nenhum modelo disponível</Text>
              <Text fontSize="xs" color="fg.muted">Crie modelos na página de gerenciamento</Text>
            </VStack>
          ) : (
            <Box>
              <Text
                as="label"
                display="block"
                fontSize="0.625rem"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="widest"
                mb={2}
              >
                Selecione o Modelo
              </Text>
              {(() => {
                const _col1 = createListCollection({ items: [{ value: '', label: "Selecione um modelo..." }, ...modelos.map((modelo) => ({ value: String(modelo.id), label: `${modelo.nome}(${modelo.total_itens}${modelo.total_itens === 1 ? 'item' : 'itens'})${!modelo.usuario_id ? ' - Global' : ''}` }))] });
                return (
                  <Select.Root collection={_col1} value={[String((modeloSelecionadoId || '') ?? '')]} onValueChange={(details) => setModeloSelecionadoId((details.value[0] ?? '') ? Number((details.value[0] ?? '')) : null)} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger px={4} py={3} h="auto" bg={{ base: 'slate.50', _dark: 'slate.800' }} borderColor="border.subtle" rounded="xl" fontSize="sm" fontWeight="bold" color="fg.primary" cursor="pointer">
                        <Select.ValueText placeholder="Selecione um modelo..." truncate />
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

              {modeloSelecionado && (
                <Box
                  mt={3}
                  p={3}
                  bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                  rounded="xl"
                >
                  <HStack gap={2}>
                    <Box color="blue.600">
                      <Icon icon="lucide:check-circle-2" width={16} height={16} />
                    </Box>
                    <Text fontSize="xs" fontWeight="bold" color={{ base: 'blue.700', _dark: 'blue.300' }}>
                      {modeloSelecionado.nome}
                    </Text>
                  </HStack>
                  <HStack gap={3} mt={1} ml={6}>
                    <Text fontSize="0.625rem" fontWeight="bold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                      {modeloSelecionado.total_itens} {modeloSelecionado.total_itens === 1 ? 'item' : 'itens'}
                    </Text>
                    {!modeloSelecionado.usuario_id && (
                      <Badge colorPalette="emerald" variant="subtle" fontSize="0.625rem" fontWeight="bold" px={2} py={0.5} rounded="full">
                        Global
                      </Badge>
                    )}
                  </HStack>
                </Box>
              )}
            </Box>
          )}
        </Box>

        <Flex
          p={4}
          bg={{ base: 'slate.50', _dark: 'slate.950' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
        >
          <Button
            type="button"
            variant="ghost"
            onClick={onSkip}
            px={4}
            py={2.5}
            fontSize="sm"
            fontWeight="bold"
            color="fg.secondary"
          >
            Iniciar em Branco
          </Button>
          <HStack gap={2}>
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              px={4}
              py={2.5}
              fontSize="sm"
              fontWeight="bold"
              color="fg.secondary"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSelecionar}
              disabled={!modeloSelecionadoId || loadingSelect}
              px={6}
              py={2.5}
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              color="white"
              rounded="xl"
              fontSize="sm"
              fontWeight="black"
              textTransform="uppercase"
              letterSpacing="widest"
              shadow="lg"
            >
              {loadingSelect ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={16} height={16} />
              )}
              Usar Modelo
            </Button>
          </HStack>
        </Flex>
      </Box>
    </Flex>
  );
}
