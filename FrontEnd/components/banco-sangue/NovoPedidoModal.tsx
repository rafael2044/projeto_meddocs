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
  Input,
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
        maxW="2xl"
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
              BANCO DE SANGUE • SOLICITAÇÃO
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
              Novo Pedido de Sangue
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Solicitação de hemocomponentes para paciente internado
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

              {/* Seção 1: Paciente */}
              <Box
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
              >
                <Stack gap={4}>
                  <Box pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.14em"
                      textTransform="uppercase"
                      color={swissFgPrimary}
                    >
                      01 / Identificação do Paciente
                    </Text>
                    <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                      Selecione o paciente internado e confirme a tipagem sanguínea
                    </Text>
                  </Box>

                  <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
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
                        Paciente Internado <Box as="span" color={swissAccent}>*</Box>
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
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                        mb={1.5}
                      >
                        Tipo Sanguíneo do Paciente <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      {(() => {
                        const _col1 = createListCollection({ items: [...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((tipo) => ({ value: String(tipo), label: String(tipo) }))] });
                        return (
                          <Select.Root collection={_col1} value={String((formData.tipo_sanguineo_paciente) ?? '') !== '' ? [String(formData.tipo_sanguineo_paciente)] : []} onValueChange={(details) => setFormData({ ...formData, tipo_sanguineo_paciente: (details.value[0] ?? '') as TipoSanguineo })} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger h="38px" px={3} fontSize="sm" fontFamily="mono" fontWeight="600" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgPrimary}>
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
                                    <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" fontFamily="mono" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                  </SimpleGrid>

                  {internacaoSelecionada && (
                    <Flex
                      px={3.5}
                      py={3}
                      bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                      borderLeftWidth="3px"
                      borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                      align="center"
                      justify="space-between"
                      gap={3}
                    >
                      <Box minW={0}>
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                          {internacaoSelecionada.paciente?.nome}
                        </Text>
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          color={swissFgMuted}
                          mt={0.5}
                        >
                          SETOR: {internacaoSelecionada.setor?.nome || 'N/I'} • LEITO {internacaoSelecionada.leito?.numero || 'N/I'}
                        </Text>
                      </Box>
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
                        flexShrink={0}
                      >
                        {formData.tipo_sanguineo_paciente}
                      </Badge>
                    </Flex>
                  )}
                </Stack>
              </Box>

              {/* Seção 2: Hemocomponentes */}
              <Box
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
              >
                <Stack gap={4}>
                  <Flex
                    align="center"
                    justify="space-between"
                    pb={2.5}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                  >
                    <Box>
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.14em"
                        textTransform="uppercase"
                        color={swissFgPrimary}
                      >
                        02 / Hemocomponentes Solicitados <Box as="span" color={swissAccent}>*</Box>
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                        Adicione os itens e informe a quantidade de bolsas
                      </Text>
                    </Box>
                    {loadingHemo && (
                      <HStack gap={1.5} color={swissAccent}>
                        <Spinner size="xs" />
                        <Text fontSize="11px" fontFamily="mono" fontWeight="700">
                          CARREGANDO
                        </Text>
                      </HStack>
                    )}
                  </Flex>

                  <BuscadorAutocomplete
                    items={hemocomponentes.filter(h => !itensSelecionados.find(s => s.hemocomponente.id === h.id))}
                    placeholder="Busque por código ou descrição do componente..."
                    onSelect={handleAdicionarItem}
                    renderItem={(item: Hemocomponente) => `${item.codigo} - ${item.descricao}`}
                  />

                  <Stack gap={2.5}>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      textTransform="uppercase"
                      fontVariantNumeric="tabular-nums"
                      color={swissFgMuted}
                    >
                      Itens do Pedido ({itensSelecionados.length})
                    </Text>

                    {itensSelecionados.length === 0 ? (
                      <Flex
                        p={6}
                        borderWidth="1px"
                        borderStyle="dashed"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        rounded="sm"
                        direction="column"
                        align="center"
                        justify="center"
                        color={swissFgMuted}
                      >
                        <Box mb={2} opacity={0.5}>
                          <Icon icon="lucide:droplet" width={22} height={22} />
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
                            px={3.5}
                            py={3}
                            bg={swissSurface}
                            rounded="sm"
                            borderWidth="1px"
                            borderColor={swissBorder}
                          >
                            <Box flex={1} minW={0}>
                              <HStack gap={2}>
                                <Badge
                                  px={1.5}
                                  py={0.5}
                                  rounded="xs"
                                  bg={swissSubtle}
                                  color={swissFgSecondary}
                                  borderWidth="1px"
                                  borderColor={swissBorder}
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                >
                                  {item.hemocomponente.codigo}
                                </Badge>
                                <Text fontSize="xs" fontWeight="600" color={swissFgPrimary} truncate>
                                  {item.hemocomponente.descricao}
                                </Text>
                              </HStack>
                              <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} mt={1}>
                                {item.hemocomponente.tipo_hemocomponente.replace(/_/g, ' ')}
                              </Text>
                            </Box>

                            <HStack gap={3} flexShrink={0} ml={3}>
                              <Flex direction="column" align="flex-end">
                                <chakra.label
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  letterSpacing="0.08em"
                                  textTransform="uppercase"
                                  color={swissFgMuted}
                                  mb={1}
                                >
                                  Qtd. Bolsas
                                </chakra.label>
                                <Input
                                  type="number"
                                  min={1}
                                  value={item.quantidade}
                                  onChange={(e) => atualizarQuantidade(item.hemocomponente.id, Number(e.target.value))}
                                  w="68px"
                                  h="34px"
                                  px={2}
                                  bg={swissSubtle}
                                  borderColor={swissBorder}
                                  color={swissFgPrimary}
                                  rounded="sm"
                                  fontSize="xs"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  fontVariantNumeric="tabular-nums"
                                  textAlign="center"
                                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                                />
                              </Flex>
                              <IconButton
                                type="button"
                                onClick={() => removerItem(item.hemocomponente.id)}
                                aria-label="Remover item"
                                variant="ghost"
                                size="xs"
                                h="30px"
                                w="30px"
                                rounded="sm"
                                color={swissFgMuted}
                                cursor="pointer"
                                _hover={{ color: { base: 'rose.600', _dark: 'rose.400' }, bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' } }}
                              >
                                <Icon icon="lucide:trash-2" width={15} height={15} />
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
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissFgMuted}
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
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  minH="84px"
                  resize="none"
                  placeholder="Ex: Paciente com hemoglobina baixa, necessidade cirúrgica..."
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
                {loading ? 'Processando...' : 'Solicitar Pedido'}
              </Button>
            </HStack>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
