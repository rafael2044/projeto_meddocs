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
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { bancoSangueService } from '@/services/bancoSangueService';
import { PedidoSangue, BolsaSangue, AtenderPedidoItemDTO } from '@/types/internacao/bancoSangue';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { Icon } from '@iconify/react';

interface AtenderPedidoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pedido: PedidoSangue | null;
}

export function AtenderPedidoModal({ isOpen, onClose, onSuccess, pedido }: AtenderPedidoModalProps) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [bolsasDisponiveis, setBolsasDisponiveis] = useState<BolsaSangue[]>([]);
  const [observacao, setObservacao] = useState('');

  // Mapeia item_id para lista de BolsaSangue selecionadas
  const [selecaoBolsas, setSelecaoBolsas] = useState<Record<number, BolsaSangue[]>>({});

  useEffect(() => {
    if (isOpen && pedido) {
      setErro('');
      setObservacao('');
      setSelecaoBolsas({});
      carregarBolsasDisponiveis();
    }
  }, [isOpen, pedido]);

  async function carregarBolsasDisponiveis() {
    try {
      // Carrega as bolsas disponíveis do tipo sanguíneo do paciente (aumentamos o limite para garantir que apareçam no atendimento)
      const res = await bancoSangueService.listarBolsas(0, 100, 'DISPONIVEL', pedido?.tipo_sanguineo_paciente);

      // Ordena por validade (FIFO - First Expired First Out)
      const ordenadas = res.dados.sort((a, b) =>
        new Date(a.data_validade).getTime() - new Date(b.data_validade).getTime()
      );

      setBolsasDisponiveis(ordenadas);
    } catch (error) {
      console.error(error);
    }
  }

  const handleSelecionarBolsa = (itemId: number, bolsaId: number, max: number) => {
    const bolsa = bolsasDisponiveis.find(b => b.id === bolsaId);
    if (!bolsa) return;

    const selecionadas = selecaoBolsas[itemId] || [];

    if (selecionadas.find(b => b.id === bolsa.id)) {
      toast.error('Esta bolsa já foi selecionada para este item.');
      return;
    }

    if (selecionadas.length >= max) {
      toast.error(`A quantidade máxima (${max}) para este item já foi atingida.`);
      return;
    }

    // Verifica se a bolsa está sendo usada em outro item (embora improvável se filtrado corretamente)
    const jaEmUso = Object.values(selecaoBolsas).flat().some(b => b.id === bolsa.id);
    if (jaEmUso) {
      toast.error('Esta bolsa já está selecionada em outro item deste pedido.');
      return;
    }

    setSelecaoBolsas({ ...selecaoBolsas, [itemId]: [...selecionadas, bolsa] });
  };

  const removerBolsa = (itemId: number, bolsaId: number) => {
    const selecionadas = selecaoBolsas[itemId] || [];
    setSelecaoBolsas({ ...selecaoBolsas, [itemId]: selecionadas.filter(b => b.id !== bolsaId) });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pedido) return;

    setErro('');

    const itensParaAtender: AtenderPedidoItemDTO[] = pedido.itens
      .filter(item => (selecaoBolsas[item.id] || []).length > 0)
      .map(item => ({
        item_id: item.id,
        bolsa_ids: (selecaoBolsas[item.id] || []).map(b => b.id)
      }));

    if (itensParaAtender.length === 0) {
      setErro('Selecione pelo menos uma bolsa para atender o pedido.');
      return;
    }

    try {
      setLoading(true);
      await bancoSangueService.atenderPedido({
        pedido_id: pedido.id,
        observacao,
        itens: itensParaAtender
      });
      toast.success('Pedido atendido com sucesso!');
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao atender pedido.');
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - new Date().getTime();
    const days = diff / (1000 * 60 * 60 * 24);
    if (days < 0) return 'fg.muted'; // Vencida
    if (days < 3) return { base: 'rose.700', _dark: 'rose.300' }; // Crítico
    if (days < 7) return { base: 'amber.700', _dark: 'amber.300' }; // Alerta
    return { base: 'emerald.700', _dark: 'emerald.300' };
  };

  if (!isOpen || !pedido) return null;

  const totalBolsasSelecionadas = Object.values(selecaoBolsas).reduce((acc, list) => acc + list.length, 0);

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
        maxW="5xl"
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
              BANCO DE SANGUE • DISPENSAÇÃO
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
              Atender Pedido
            </Heading>
            <Flex flexWrap="wrap" align="center" columnGap={2.5} rowGap={1} mt={1} fontSize="xs" color={swissFgMuted}>
              <Text fontFamily="mono" fontVariantNumeric="tabular-nums">
                PEDIDO {pedido.codigo_pedido}
              </Text>
              <Text color={swissBorderStrong} display={{ base: 'none', sm: 'inline' }}>•</Text>
              <Text fontWeight="600" color={swissFgPrimary}>
                {pedido.internacao?.paciente?.nome || 'N/I'}
              </Text>
              <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="11px" color={swissFgMuted}>
                PRONT: {pedido.internacao?.paciente?.numero_prontuario || 'N/I'}
              </Text>
              <Badge
                px={2}
                py={0.5}
                rounded="xs"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                fontVariantNumeric="tabular-nums"
                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' }}
                color={{ base: 'rose.700', _dark: 'rose.300' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
              >
                {pedido.tipo_sanguineo_paciente}
              </Badge>
            </Flex>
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

              <Stack gap={5}>
                {pedido.itens.map(item => {
                  const qtdeFaltante = item.quantidade_solicitada - item.quantidade_atendida;
                  if (qtdeFaltante <= 0) return null;

                  const selecionadas = selecaoBolsas[item.id] || [];
                  const idsGeralmenteSelecionados = Object.values(selecaoBolsas).flat().map(b => b.id);

                  // Filtra bolsas que batem com o hemocomponente e não estão selecionadas em outros itens
                  const bolsasDisponiveisParaItem = bolsasDisponiveis.filter(b =>
                    b.hemocomponente_id === item.hemocomponente_id &&
                    !idsGeralmenteSelecionados.includes(b.id)
                  );

                  const completo = selecionadas.length === qtdeFaltante;

                  return (
                    <Box
                      key={item.id}
                      p={4}
                      rounded="sm"
                      bg={swissSubtle}
                      borderWidth="1px"
                      borderColor={swissBorder}
                    >
                      <Stack gap={4}>
                        <Flex
                          direction={{ base: 'column', md: 'row' }}
                          align={{ md: 'center' }}
                          justify="space-between"
                          gap={3}
                          pb={3}
                          borderBottomWidth="1px"
                          borderColor={swissBorder}
                        >
                          <Box>
                            <Heading as="h3" fontSize="sm" fontWeight="700" color={swissFgPrimary}>
                              {item.hemocomponente?.descricao || 'Componente não identificado'}
                            </Heading>
                            <Text
                              fontSize="11px"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              color={swissFgMuted}
                              mt={0.5}
                            >
                              SOLICITADO: {item.quantidade_solicitada} UN • ATENDIDO: {item.quantidade_atendida} UN
                            </Text>
                          </Box>

                          <Badge
                            px={2.5}
                            py={1}
                            rounded="xs"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            textTransform="uppercase"
                            fontVariantNumeric="tabular-nums"
                            alignSelf={{ base: 'flex-start', md: 'auto' }}
                            bg={completo
                              ? { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' }
                              : { base: 'brand.50', _dark: 'brand.900/45' }}
                            color={completo
                              ? { base: 'emerald.700', _dark: 'emerald.300' }
                              : { base: 'brand.700', _dark: 'brand.200' }}
                            borderWidth="1px"
                            borderColor={completo
                              ? { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }
                              : { base: 'brand.200', _dark: 'brand.700' }}
                          >
                            {selecionadas.length} / {qtdeFaltante} selecionadas
                          </Badge>
                        </Flex>

                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={5}>
                          {/* BUSCA DE BOLSAS */}
                          <Stack gap={3}>
                            <Text
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              textTransform="uppercase"
                              color={swissFgMuted}
                            >
                              Pesquisar Bolsa no Estoque
                            </Text>
                            <BuscadorAutocomplete
                              items={bolsasDisponiveisParaItem}
                              placeholder="Pesquise pelo código da bolsa..."
                              onSelect={(id) => handleSelecionarBolsa(item.id, Number(id), qtdeFaltante)}
                              renderItem={(bolsa: BolsaSangue) => `${bolsa.codigo_externo} (${bolsa.volume_ml}ml)`}
                              renderOption={(bolsa: BolsaSangue) => (
                                <Flex justify="space-between" align="center" w="full">
                                  <Text fontFamily="mono" fontVariantNumeric="tabular-nums">
                                    {bolsa.codigo_externo} ({bolsa.volume_ml}ml)
                                  </Text>
                                  <Text fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgMuted}>
                                    Val: {new Date(bolsa.data_validade).toLocaleDateString()}
                                  </Text>
                                </Flex>
                              )}
                            />

                            <Box
                              p={3.5}
                              bg={swissSurface}
                              borderWidth="1px"
                              borderColor={swissBorder}
                              rounded="sm"
                            >
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.1em"
                                textTransform="uppercase"
                                color={swissFgMuted}
                                mb={2.5}
                              >
                                Sugestões (Prioridade FIFO)
                              </Text>
                              <Box maxH="168px" overflowY="auto" pr={1}>
                                <Stack gap={1.5}>
                                  {bolsasDisponiveisParaItem.slice(0, 5).map(bolsa => (
                                    <chakra.button
                                      key={bolsa.id}
                                      type="button"
                                      onClick={() => handleSelecionarBolsa(item.id, bolsa.id, qtdeFaltante)}
                                      w="full"
                                      display="flex"
                                      alignItems="center"
                                      justifyContent="space-between"
                                      px={3}
                                      py={2}
                                      rounded="sm"
                                      bg="transparent"
                                      borderWidth="1px"
                                      borderColor={swissBorder}
                                      textAlign="left"
                                      cursor="pointer"
                                      transition="all 0.15s"
                                      _hover={{
                                        bg: swissSubtle,
                                        borderColor: swissBorderStrong,
                                      }}
                                    >
                                      <Box>
                                        <Text
                                          fontSize="xs"
                                          fontFamily="mono"
                                          fontWeight="700"
                                          fontVariantNumeric="tabular-nums"
                                          color={swissFgPrimary}
                                        >
                                          {bolsa.codigo_externo}
                                        </Text>
                                        <Text
                                          fontSize="11px"
                                          fontFamily="mono"
                                          fontVariantNumeric="tabular-nums"
                                          color={swissFgMuted}
                                        >
                                          {bolsa.volume_ml}ml • Coleta: {new Date(bolsa.data_coleta).toLocaleDateString()}
                                        </Text>
                                      </Box>
                                      <Text
                                        fontSize="11px"
                                        fontFamily="mono"
                                        fontWeight="700"
                                        fontVariantNumeric="tabular-nums"
                                        color={getUrgencyColor(bolsa.data_validade)}
                                      >
                                        VAL {new Date(bolsa.data_validade).toLocaleDateString()}
                                      </Text>
                                    </chakra.button>
                                  ))}
                                  {bolsasDisponiveisParaItem.length === 0 && (
                                    <Text fontSize="xs" color={swissFgMuted} textAlign="center" py={4}>
                                      Sem bolsas disponíveis para este tipo
                                    </Text>
                                  )}
                                </Stack>
                              </Box>
                            </Box>
                          </Stack>

                          {/* LISTA DE SELECIONADAS */}
                          <Stack gap={3}>
                            <HStack gap={1.5}>
                              <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                                <Icon icon="lucide:check-circle" width={13} height={13} />
                              </Box>
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.1em"
                                textTransform="uppercase"
                                color={swissFgMuted}
                              >
                                Bolsas Selecionadas para Liberação
                              </Text>
                            </HStack>
                            <Box
                              bg={swissSurface}
                              borderWidth="1px"
                              borderColor={swissBorder}
                              rounded="sm"
                              overflow="hidden"
                            >
                              {selecionadas.length === 0 ? (
                                <Flex p={8} direction="column" align="center" justify="center" color={swissFgMuted}>
                                  <Box mb={1.5} opacity={0.45}>
                                    <Icon icon="lucide:plus" width={22} height={22} />
                                  </Box>
                                  <Text fontSize="xs" fontWeight="medium">
                                    Nenhuma bolsa selecionada
                                  </Text>
                                </Flex>
                              ) : (
                                <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                                  {selecionadas.map(bolsa => (
                                    <Flex
                                      key={bolsa.id}
                                      px={3.5}
                                      py={2.5}
                                      align="center"
                                      justify="space-between"
                                      borderLeftWidth="3px"
                                      borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                                    >
                                      <Box>
                                        <Text
                                          fontSize="xs"
                                          fontFamily="mono"
                                          fontWeight="700"
                                          fontVariantNumeric="tabular-nums"
                                          color={swissFgPrimary}
                                        >
                                          {bolsa.codigo_externo}
                                        </Text>
                                        <HStack
                                          gap={3}
                                          fontSize="11px"
                                          fontFamily="mono"
                                          fontVariantNumeric="tabular-nums"
                                          color={swissFgMuted}
                                          mt={0.5}
                                        >
                                          <Text>{bolsa.volume_ml}ml</Text>
                                          <Text>•</Text>
                                          <Text>VAL {new Date(bolsa.data_validade).toLocaleDateString()}</Text>
                                        </HStack>
                                      </Box>
                                      <IconButton
                                        type="button"
                                        onClick={() => removerBolsa(item.id, bolsa.id)}
                                        aria-label="Remover bolsa selecionada"
                                        variant="ghost"
                                        size="xs"
                                        h="28px"
                                        w="28px"
                                        rounded="sm"
                                        color={swissFgMuted}
                                        cursor="pointer"
                                        _hover={{ color: { base: 'rose.600', _dark: 'rose.400' }, bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' } }}
                                      >
                                        <Icon icon="lucide:trash-2" width={15} height={15} />
                                      </IconButton>
                                    </Flex>
                                  ))}
                                </Stack>
                              )}
                            </Box>
                          </Stack>
                        </SimpleGrid>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>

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
                  Observações do Atendimento
                </chakra.label>
                <Textarea
                  value={observacao}
                  onChange={e => setObservacao(e.target.value)}
                  px={3.5}
                  py={2.5}
                  fontSize="sm"
                  rounded="sm"
                  borderColor={swissBorder}
                  bg={swissSurface}
                  color={swissFgPrimary}
                  minH="90px"
                  resize="none"
                  placeholder="Ex: Liberado conforme estoque disponível. Provas cruzadas realizadas..."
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
            <Text
              fontSize="11px"
              fontFamily="mono"
              fontVariantNumeric="tabular-nums"
              color={swissFgMuted}
            >
              {totalBolsasSelecionadas}{' '}
              {totalBolsasSelecionadas === 1 ? 'bolsa selecionada para liberação' : 'bolsas selecionadas para liberação'}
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
                {loading ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:check" width={14} height={14} />
                )}
                Confirmar Liberação
              </Button>
            </HStack>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
