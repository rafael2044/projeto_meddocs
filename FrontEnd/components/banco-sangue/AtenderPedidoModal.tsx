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
    if (days < 0) return 'slate.400'; // Vencida
    if (days < 3) return 'red.600'; // Crítico
    if (days < 7) return 'amber.600'; // Alerta
    return 'emerald.600';
  };

  if (!isOpen || !pedido) return null;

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
        maxW="5xl"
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
              bg={{ base: 'emerald.100', _dark: 'rgba(6, 78, 59, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'emerald.600', _dark: 'emerald.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:check-circle" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Atender Pedido
              </Heading>
              <Flex flexWrap="wrap" align="center" columnGap={2.5} rowGap={1} mt={0.5} fontSize="xs" color="fg.muted">
                <Text>Pedido {pedido.codigo_pedido}</Text>
                <Box w={1} h={1} rounded="full" bg="border.subtle" display={{ base: 'none', sm: 'block' }} />
                <Text fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  {pedido.internacao?.paciente?.nome || 'N/I'} (Pront: {pedido.internacao?.paciente?.numero_prontuario || 'N/I'})
                </Text>
                <Box w={1} h={1} rounded="full" bg="border.subtle" display={{ base: 'none', sm: 'block' }} />
                <HStack gap={1} fontWeight="semibold" color={{ base: 'red.600', _dark: 'red.400' }}>
                  <Icon icon="lucide:droplet" width={12} height={12} />
                  <Text>{pedido.tipo_sanguineo_paciente}</Text>
                </HStack>
              </Flex>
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

                  return (
                    <Box
                      key={item.id}
                      p={5}
                      rounded="2xl"
                      bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.3)' }}
                      borderWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Stack gap={4}>
                        <Flex
                          direction={{ base: 'column', md: 'row' }}
                          align={{ md: 'center' }}
                          justify="space-between"
                          gap={3}
                          pb={3}
                          borderBottomWidth="1px"
                          borderColor="border.subtle"
                        >
                          <Flex align="center" gap={3}>
                            <Flex
                              w={8}
                              h={8}
                              rounded="lg"
                              bg={{ base: 'red.100', _dark: 'rgba(127, 29, 29, 0.3)' }}
                              color={{ base: 'red.600', _dark: 'red.400' }}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon icon="lucide:droplet" width={16} height={16} />
                            </Flex>
                            <Box>
                              <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                                {item.hemocomponente?.descricao || 'Componente não identificado'}
                              </Heading>
                              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                                Solicitado: {item.quantidade_solicitada} un · Atendido: {item.quantidade_atendida} un
                              </Text>
                            </Box>
                          </Flex>

                          <Badge
                            colorPalette={selecionadas.length === qtdeFaltante ? 'emerald' : 'blue'}
                            variant="subtle"
                            px={2.5}
                            py={1}
                            rounded="full"
                            fontSize="xs"
                            fontWeight="semibold"
                            alignSelf={{ base: 'flex-start', md: 'auto' }}
                          >
                            {selecionadas.length} de {qtdeFaltante} selecionadas
                          </Badge>
                        </Flex>

                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
                          {/* BUSCA DE BOLSAS */}
                          <Stack gap={3}>
                            <HStack gap={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                              <Box color="fg.muted" display="inline-flex">
                                <Icon icon="lucide:search" width={14} height={14} />
                              </Box>
                              <Text>Pesquisar Bolsa no Estoque</Text>
                            </HStack>
                            <BuscadorAutocomplete
                              items={bolsasDisponiveisParaItem}
                              placeholder="Pesquise pelo código da bolsa..."
                              onSelect={(id) => handleSelecionarBolsa(item.id, Number(id), qtdeFaltante)}
                              renderItem={(bolsa: BolsaSangue) => `${bolsa.codigo_externo} (${bolsa.volume_ml}ml)`}
                              renderOption={(bolsa: BolsaSangue) => (
                                <Flex justify="space-between" align="center" w="full">
                                  <Text>{bolsa.codigo_externo} ({bolsa.volume_ml}ml)</Text>
                                  <Text fontSize="xs" color="fg.muted">
                                    Validade: {new Date(bolsa.data_validade).toLocaleDateString()}
                                  </Text>
                                </Flex>
                              )}
                            />

                            <Box
                              p={3.5}
                              bg="bg.surface"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              rounded="xl"
                            >
                              <Text fontSize="xs" fontWeight="semibold" color="fg.muted" mb={2.5}>
                                Sugestões (Prioridade FIFO)
                              </Text>
                              <Box maxH="160px" overflowY="auto" pr={1}>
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
                                      p={2.5}
                                      rounded="xl"
                                      borderWidth="1px"
                                      borderColor="transparent"
                                      textAlign="left"
                                      cursor="pointer"
                                      transition="all 0.15s"
                                      _hover={{
                                        bg: { base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(30, 58, 138, 0.2)' },
                                        borderColor: { base: 'blue.200', _dark: 'blue.800' },
                                      }}
                                    >
                                      <Box>
                                        <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                                          {bolsa.codigo_externo}
                                        </Text>
                                        <Text fontSize="11px" color="fg.muted">
                                          {bolsa.volume_ml}ml · Coleta: {new Date(bolsa.data_coleta).toLocaleDateString()}
                                        </Text>
                                      </Box>
                                      <Text fontSize="xs" fontWeight="semibold" color={getUrgencyColor(bolsa.data_validade)}>
                                        Val: {new Date(bolsa.data_validade).toLocaleDateString()}
                                      </Text>
                                    </chakra.button>
                                  ))}
                                  {bolsasDisponiveisParaItem.length === 0 && (
                                    <Text fontSize="xs" color="fg.muted" textAlign="center" py={4}>
                                      Sem bolsas disponíveis para este tipo
                                    </Text>
                                  )}
                                </Stack>
                              </Box>
                            </Box>
                          </Stack>

                          {/* LISTA DE SELECIONADAS */}
                          <Stack gap={3}>
                            <HStack gap={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary">
                              <Box color="emerald.500" display="inline-flex">
                                <Icon icon="lucide:check-circle" width={14} height={14} />
                              </Box>
                              <Text>Bolsas Selecionadas para Liberação</Text>
                            </HStack>
                            <Box
                              bg="bg.surface"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              rounded="xl"
                              overflow="hidden"
                            >
                              {selecionadas.length === 0 ? (
                                <Flex p={8} direction="column" align="center" justify="center" color="fg.muted">
                                  <Box mb={1.5} opacity={0.4}>
                                    <Icon icon="lucide:plus" width={28} height={28} />
                                  </Box>
                                  <Text fontSize="xs" fontWeight="medium">
                                    Nenhuma bolsa selecionada
                                  </Text>
                                </Flex>
                              ) : (
                                <Stack gap={0} divideY="1px" divideColor="border.subtle">
                                  {selecionadas.map(bolsa => (
                                    <Flex key={bolsa.id} p={3} align="center" justify="space-between">
                                      <HStack gap={3}>
                                        <Flex
                                          p={1.5}
                                          bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                          rounded="lg"
                                          color="blue.500"
                                        >
                                          <Icon icon="lucide:droplet" width={14} height={14} />
                                        </Flex>
                                        <Box>
                                          <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                                            {bolsa.codigo_externo}
                                          </Text>
                                          <HStack gap={3} fontSize="11px" color="fg.muted">
                                            <HStack gap={1}>
                                              <Icon icon="lucide:history" width={12} height={12} />
                                              <Text>{bolsa.volume_ml}ml</Text>
                                            </HStack>
                                            <HStack gap={1}>
                                              <Icon icon="lucide:calendar" width={12} height={12} />
                                              <Text>Exp: {new Date(bolsa.data_validade).toLocaleDateString()}</Text>
                                            </HStack>
                                          </HStack>
                                        </Box>
                                      </HStack>
                                      <IconButton
                                        type="button"
                                        onClick={() => removerBolsa(item.id, bolsa.id)}
                                        aria-label="Remover bolsa selecionada"
                                        variant="ghost"
                                        size="xs"
                                        rounded="lg"
                                        color="fg.muted"
                                        _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
                                      >
                                        <Icon icon="lucide:trash-2" width={16} height={16} />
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
                  fontSize="xs"
                  fontWeight="semibold"
                  color="fg.secondary"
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
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.surface"
                  color="fg.primary"
                  minH="90px"
                  resize="none"
                  placeholder="Ex: Liberado conforme estoque disponível. Provas cruzadas realizadas..."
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
              colorPalette="emerald"
              size="sm"
              px={5}
              py={2.5}
              h="auto"
              bg="emerald.600"
              color="white"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              shadow="sm"
              _hover={{ bg: 'emerald.700' }}
              _disabled={{ bg: 'slate.400', cursor: 'not-allowed' }}
              gap={2}
            >
              {loading ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check-circle" width={16} height={16} />
              )}
              Confirmar Liberação
            </Button>
          </Flex>
        </chakra.form>
      </Flex>
    </Flex>
  );
}
