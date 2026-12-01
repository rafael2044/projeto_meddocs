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
import { hemocomponenteService } from '@/services/hemocomponenteService';
import { internacaoService } from '@/services/internacaoService';
import { TipoSanguineo, CreatePedidoDTO, CreatePedidoItemDTO } from '@/types/internacao/bancoSangue';
import { Hemocomponente } from '@/types/internacao/hemocomponente';
import { Internacao } from '@/types/internacao/internacao';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { Icon } from '@iconify/react';

interface NovoPedidoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ItemSelecionado {
  hemocomponente: Hemocomponente;
  quantidade: number;
}

export function NovoPedidoModal({ isOpen, onClose, onSuccess }: NovoPedidoModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadingHemo, setLoadingHemo] = useState(false);
  const [erro, setErro] = useState('');

  const [internacoes, setInternacoes] = useState<Internacao[]>([]);
  const [internacaoSelecionada, setInternacaoSelecionada] = useState<Internacao | null>(null);
  const [hemocomponentes, setHemocomponentes] = useState<Hemocomponente[]>([]);
  const [itensSelecionados, setItensSelecionados] = useState<ItemSelecionado[]>([]);

  const [formData, setFormData] = useState<Omit<CreatePedidoDTO, 'itens'>>({
    internacao_id: 0,
    tipo_sanguineo_paciente: 'O+',
    observacao: '',
    prescricao_id: null
  });

  useEffect(() => {
    if (isOpen) {
      setErro('');
      setInternacaoSelecionada(null);
      setFormData({
        internacao_id: 0,
        tipo_sanguineo_paciente: 'O+',
        observacao: '',
        prescricao_id: null
      });
      setItensSelecionados([]);
      carregarInternacoes();
      carregarHemocomponentes();
    }
  }, [isOpen]);

  async function carregarInternacoes() {
    try {
      const resposta = await internacaoService.listar(0, 100, undefined, undefined, 'ATIVA');
      setInternacoes(resposta.dados);
    } catch (error) {
      console.error(error);
    }
  }

  async function carregarHemocomponentes() {
    try {
      setLoadingHemo(true);
      const res = await hemocomponenteService.listar(0, 100, { ativo: true });
      setHemocomponentes(res.dados);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingHemo(false);
    }
  }

  const handleSelectInternacao = (id: string) => {
    const selected = internacoes.find(i => i.id === Number(id));
    if (selected) {
      setInternacaoSelecionada(selected);
      setFormData({ ...formData, internacao_id: selected.id });
    }
  };

  const handleAdicionarItem = (id: string) => {
    const hemo = hemocomponentes.find(h => h.id === Number(id));
    if (hemo && !itensSelecionados.find(i => i.hemocomponente.id === hemo.id)) {
      setItensSelecionados([...itensSelecionados, { hemocomponente: hemo, quantidade: 1 }]);
    }
  };

  const removerItem = (id: number) => {
    setItensSelecionados(itensSelecionados.filter(i => i.hemocomponente.id !== id));
  };

  const atualizarQuantidade = (id: number, qtde: number) => {
    setItensSelecionados(itensSelecionados.map(item =>
      item.hemocomponente.id === id ? { ...item, quantidade: Math.max(1, qtde) } : item
    ));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (!formData.internacao_id) {
      setErro('Por favor, selecione um paciente internado.');
      return;
    }

    if (itensSelecionados.length === 0) {
      setErro('Por favor, selecione pelo menos um hemocomponente.');
      return;
    }

    try {
      setLoading(true);

      const itensAPI: CreatePedidoItemDTO[] = itensSelecionados.map(item => ({
        hemocomponente_id: item.hemocomponente.id,
        quantidade_solicitada: item.quantidade
      }));

      await bancoSangueService.criarPedido({ ...formData, itens: itensAPI });
      toast.success('Pedido de bolsa solicitado com sucesso!');
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao criar pedido.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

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
        maxW="2xl"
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
              <Icon icon="lucide:clipboard-list" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Novo Pedido de Sangue
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Solicitação de hemocomponentes para paciente internado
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

              {/* Seção 1: Paciente */}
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
                      <Icon icon="lucide:user" width={16} height={16} />
                    </Flex>
                    <Box>
                      <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                        Identificação do Paciente
                      </Heading>
                      <Text fontSize="11px" color="fg.muted">
                        Selecione o paciente internado e confirme o tipo sanguíneo
                      </Text>
                    </Box>
                  </Flex>

                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        mb={1.5}
                      >
                        Paciente Internado
                      </chakra.label>
                      <BuscadorAutocomplete
                        items={internacoes}
                        placeholder="Busque pelo nome..."
                        onSelect={handleSelectInternacao}
                        renderItem={(item: Internacao) => `${item.paciente?.nome} (Leito: ${item.leito?.numero})`}
                      />
                    </Box>

                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        mb={1.5}
                      >
                        Tipo Sanguíneo do Paciente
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
                          <Icon icon="lucide:droplet" width={16} height={16} />
                        </Box>
                        {(() => {
                          const _col1 = createListCollection({ items: [...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((tipo) => ({ value: String(tipo), label: String(tipo) }))] });
                          return (
                            <Select.Root collection={_col1} value={String((formData.tipo_sanguineo_paciente) ?? '') !== '' ? [String(formData.tipo_sanguineo_paciente)] : []} onValueChange={(details) => setFormData({ ...formData, tipo_sanguineo_paciente: (details.value[0] ?? '') as TipoSanguineo })} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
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
                  </SimpleGrid>

                  {internacaoSelecionada && (
                    <Box
                      p={3.5}
                      bg={{ base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(23, 37, 84, 0.3)' }}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={{ base: 'blue.200', _dark: 'rgba(30, 58, 138, 0.5)' }}
                    >
                      <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                        {internacaoSelecionada.paciente?.nome}
                      </Text>
                      <Text fontSize="xs" color="fg.secondary" mt={0.5}>
                        Localização: {internacaoSelecionada.setor?.nome} · Leito {internacaoSelecionada.leito?.numero}
                      </Text>
                    </Box>
                  )}
                </Stack>
              </Box>

              {/* Seção 2: Hemocomponentes */}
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
                    justify="space-between"
                    pb={2}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Flex align="center" gap={2.5}>
                      <Flex
                        w={7}
                        h={7}
                        rounded="lg"
                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        align="center"
                        justify="center"
                      >
                        <Icon icon="lucide:droplet" width={16} height={16} />
                      </Flex>
                      <Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                          Hemocomponentes Solicitados
                        </Heading>
                        <Text fontSize="11px" color="fg.muted">
                          Adicione os itens e informe a quantidade de bolsas
                        </Text>
                      </Box>
                    </Flex>
                    {loadingHemo && (
                      <Text fontSize="xs" color={{ base: 'blue.600', _dark: 'blue.400' }} fontWeight="semibold">
                        Carregando...
                      </Text>
                    )}
                  </Flex>

                  <BuscadorAutocomplete
                    items={hemocomponentes.filter(h => !itensSelecionados.find(s => s.hemocomponente.id === h.id))}
                    placeholder="Busque por código ou descrição do componente..."
                    onSelect={handleAdicionarItem}
                    renderItem={(item: Hemocomponente) => `${item.codigo} - ${item.descricao}`}
                  />

                  <Stack gap={2.5}>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      Itens do Pedido ({itensSelecionados.length})
                    </Text>

                    {itensSelecionados.length === 0 ? (
                      <Flex
                        p={6}
                        borderWidth="2px"
                        borderStyle="dashed"
                        borderColor="border.subtle"
                        rounded="2xl"
                        direction="column"
                        align="center"
                        justify="center"
                        color="fg.muted"
                      >
                        <Box mb={2} opacity={0.4}>
                          <Icon icon="lucide:droplet" width={28} height={28} />
                        </Box>
                        <Text fontSize="xs" fontWeight="medium">
                          Nenhum componente selecionado
                        </Text>
                      </Flex>
                    ) : (
                      <Stack gap={2}>
                        {itensSelecionados.map((item) => (
                          <Flex
                            key={item.hemocomponente.id}
                            align="center"
                            justify="space-between"
                            p={3.5}
                            bg="bg.surface"
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <Flex align="center" gap={3} flex={1} minW={0}>
                              <Flex
                                p={2}
                                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
                                rounded="xl"
                                color={{ base: 'red.600', _dark: 'red.400' }}
                                flexShrink={0}
                              >
                                <Icon icon="lucide:droplet" width={16} height={16} />
                              </Flex>
                              <Box flex={1} minW={0}>
                                <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                                  {item.hemocomponente.descricao}
                                </Text>
                                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                                  Código: {item.hemocomponente.codigo} · {item.hemocomponente.tipo_hemocomponente.replace(/_/g, ' ')}
                                </Text>
                              </Box>
                            </Flex>

                            <HStack gap={3} flexShrink={0} ml={3}>
                              <Flex direction="column" align="flex-end">
                                <chakra.label fontSize="11px" fontWeight="medium" color="fg.muted" mb={0.5}>
                                  Qtd. Bolsas
                                </chakra.label>
                                <Input
                                  type="number"
                                  min={1}
                                  value={item.quantidade}
                                  onChange={(e) => atualizarQuantidade(item.hemocomponente.id, Number(e.target.value))}
                                  w={16}
                                  px={2}
                                  py={1}
                                  h="auto"
                                  bg="bg.subtle"
                                  borderColor="border.subtle"
                                  color="fg.primary"
                                  rounded="lg"
                                  fontSize="xs"
                                  fontWeight="bold"
                                  textAlign="center"
                                />
                              </Flex>
                              <IconButton
                                type="button"
                                onClick={() => removerItem(item.hemocomponente.id)}
                                aria-label="Remover item"
                                variant="ghost"
                                size="sm"
                                rounded="xl"
                                color="fg.muted"
                                _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
                              >
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              </IconButton>
                            </HStack>
                          </Flex>
                        ))}
                      </Stack>
                    )}
                  </Stack>
                </Stack>
              </Box>

              <Box>
                <chakra.label
                  display="block"
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
                  mb={1.5}
                >
                  Observações / Justificativa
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
                  minH="80px"
                  resize="none"
                  placeholder="Ex: Paciente com hemoglobina baixa, necessidade cirúrgica..."
                />
              </Box>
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
              {loading ? 'Processando...' : 'Solicitar Pedido'}
            </Button>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
