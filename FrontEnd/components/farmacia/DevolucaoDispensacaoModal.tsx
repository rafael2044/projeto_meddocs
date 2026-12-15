'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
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
  Table,
  Text,
  Textarea,
} from '@chakra-ui/react';
import {
  pedidoEstoqueService,
  type ItensDevolucaoPedidoResponse,
} from '@/services/pedidoEstoqueService';
import { getApiErrorMessage } from '@/utils/apiError';

interface DevolucaoDispensacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pedidoId: number;
  codigoPedido: string;
  pacienteNome: string;
  prescricaoId: number;
}

function formatarNumero(val: number) {
  return Number(val || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

function formatarDataHora(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
}

export function DevolucaoDispensacaoModal({
  isOpen,
  onClose,
  onSuccess,
  pedidoId,
  codigoPedido,
  pacienteNome,
  prescricaoId,
}: DevolucaoDispensacaoModalProps) {
  const [dados, setDados] = useState<ItensDevolucaoPedidoResponse | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [quantidades, setQuantidades] = useState<Record<number, string>>({});
  const [observacao, setObservacao] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelado = false;

    async function carregar() {
      setCarregando(true);
      setErro('');
      setQuantidades({});
      setObservacao('');
      try {
        const res = await pedidoEstoqueService.listarItensDevolucao(pedidoId, true);
        if (!cancelado) {
          setDados(res);
        }
      } catch (err) {
        if (!cancelado) {
          setErro(getApiErrorMessage(err, 'Erro ao carregar itens dispensados para devolução.'));
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    }

    carregar();
    return () => {
      cancelado = true;
    };
  }, [isOpen, pedidoId]);

  if (!isOpen) return null;

  const itensDisponiveis = (dados?.itens || []).filter((it) => it.quantidade_disponivel > 0);

  const itensSelecionados = (dados?.itens || [])
    .map((it) => ({
      item: it,
      qtd: Number(String(quantidades[it.movimentacao_origem_id] || '').replace(',', '.')),
    }))
    .filter((entry) => Number.isFinite(entry.qtd) && entry.qtd > 0);

  const algumExcedido = itensSelecionados.some(
    (entry) => entry.qtd > entry.item.quantidade_disponivel + 1e-6
  );

  const handleDevolverTudo = () => {
    const next: Record<number, string> = {};
    for (const it of itensDisponiveis) {
      next[it.movimentacao_origem_id] = String(it.quantidade_disponivel);
    }
    setQuantidades(next);
  };

  const handleZerar = () => {
    setQuantidades({});
  };

  const handleConfirmar = async () => {
    if (itensSelecionados.length === 0) {
      toast.error('Informe a quantidade a devolver de pelo menos uma medicação.');
      return;
    }
    if (algumExcedido) {
      toast.error('Há item com quantidade a devolver superior ao saldo disponível.');
      return;
    }

    try {
      setSalvando(true);
      await pedidoEstoqueService.devolver(
        pedidoId,
        {
          itens: itensSelecionados.map((entry) => ({
            movimentacao_origem_id: entry.item.movimentacao_origem_id,
            quantidade: entry.qtd,
          })),
          observacao: observacao.trim() || undefined,
        },
        true
      );
      toast.success('Devolução registrada e saldo estornado ao estoque com sucesso!');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erro ao registrar devolução ao estoque.'));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="md"
        shadow="xl"
        w="full"
        maxW="5xl"
        maxH={{ base: '95vh', sm: '90vh' }}
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* CABEÇALHO EDITORIAL */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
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
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb={1}
            >
              FARMÁCIA • ESTORNO DE ESTOQUE
            </Text>
            <HStack gap={2.5} wrap="wrap" align="center">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Devolução de Medicamentos ao Estoque
              </Heading>
              <Badge
                px={2}
                py={0.5}
                rounded="sm"
                fontSize="10px"
                fontWeight="700"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                bg="bg.subtle"
                color="fg.secondary"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                {codigoPedido}
              </Badge>
            </HStack>
            <Text fontSize="xs" color="fg.muted" mt={1}>
              Paciente:{' '}
              <Box as="strong" color="fg.secondary">
                {pacienteNome}
              </Box>{' '}
              • Prescrição{' '}
              <Box as="span" fontFamily="mono" fontVariantNumeric="tabular-nums">
                #{prescricaoId}
              </Box>
            </Text>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color="fg.muted"
            cursor="pointer"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            onClick={onClose}
            disabled={salvando}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box flex="1" overflowY="auto" p={{ base: 4, sm: 6 }}>
          {carregando ? (
            <Flex py={12} align="center" justify="center" gap={3} color="fg.muted">
              <Spinner size="sm" />
              <Text fontSize="sm">Carregando itens dispensados...</Text>
            </Flex>
          ) : erro ? (
            <HStack
              px={3.5}
              py={2.5}
              rounded="sm"
              bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
              fontSize="xs"
              fontWeight="500"
              gap={2.5}
            >
              <Icon icon="lucide:alert-circle" width={15} height={15} />
              <Text>{erro}</Text>
            </HStack>
          ) : !dados || dados.itens.length === 0 ? (
            <Box p={8} textAlign="center" color="fg.muted" fontSize="sm">
              Nenhum item de saída encontrado para este pedido.
            </Box>
          ) : (
            <Stack gap={5}>
              {/* Aviso + atalhos */}
              <Flex
                direction={{ base: 'column', sm: 'row' }}
                align={{ sm: 'center' }}
                justify="space-between"
                gap={3}
                px={3.5}
                py={2.5}
                rounded="sm"
                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                borderLeftWidth="3px"
                borderLeftColor={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                <HStack gap={2} fontSize="xs" color={{ base: 'brand.800', _dark: 'brand.200' }}>
                  <Box flexShrink={0}>
                    <Icon icon="lucide:info" width={15} height={15} />
                  </Box>
                  <Text>
                    Cada medicação será devolvida automaticamente ao <strong>mesmo estoque e lote</strong> de onde foi dispensada.
                  </Text>
                </HStack>
                {itensDisponiveis.length > 0 && (
                  <HStack gap={2} flexShrink={0}>
                    <Button
                      type="button"
                      size="xs"
                      h="28px"
                      px={3}
                      variant="outline"
                      rounded="sm"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      color="fg.primary"
                      fontSize="xs"
                      fontWeight="600"
                      cursor="pointer"
                      _hover={{ borderColor: 'border.strong' }}
                      onClick={handleDevolverTudo}
                    >
                      Devolver tudo
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      h="28px"
                      px={2.5}
                      variant="ghost"
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="600"
                      color="fg.secondary"
                      cursor="pointer"
                      onClick={handleZerar}
                    >
                      Zerar
                    </Button>
                  </HStack>
                )}
              </Flex>

              {itensDisponiveis.length === 0 && (
                <HStack
                  px={3.5}
                  py={2.5}
                  rounded="sm"
                  bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                  fontSize="xs"
                  fontWeight="600"
                  gap={2}
                >
                  <Icon icon="lucide:check-circle-2" width={15} height={15} />
                  <Text>
                    Todos os itens dispensados neste pedido já foram totalmente devolvidos ao estoque.
                  </Text>
                </HStack>
              )}

              {/* Tabela de Itens */}
              <Box
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="sm"
                overflowX="auto"
              >
                <Table.Root size="sm">
                  <Table.Header bg="bg.subtle">
                    <Table.Row>
                      <Table.ColumnHeader
                        px={4}
                        py={3}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        Medicação
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        px={4}
                        py={3}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                      >
                        Estoque / Lote
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        px={4}
                        py={3}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                        textAlign="right"
                      >
                        Dispensado
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        px={4}
                        py={3}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                        textAlign="right"
                      >
                        Já Devolvido
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        px={4}
                        py={3}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                        textAlign="right"
                      >
                        Disponível
                      </Table.ColumnHeader>
                      <Table.ColumnHeader
                        px={4}
                        py={3}
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        textTransform="uppercase"
                        color="fg.muted"
                        textAlign="right"
                        w="160px"
                      >
                        Qtd. a Devolver
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {dados.itens.map((item) => {
                      const valorStr = quantidades[item.movimentacao_origem_id] ?? '';
                      const valorNum = Number(valorStr.replace(',', '.'));
                      const excedeu =
                        Number.isFinite(valorNum) && valorNum > item.quantidade_disponivel + 1e-6;
                      const esgotado = item.quantidade_disponivel <= 0;

                      return (
                        <Table.Row key={item.movimentacao_origem_id} opacity={esgotado ? 0.6 : 1}>
                          <Table.Cell px={4} py={3}>
                            <Text fontSize="sm" fontWeight="600" color="fg.primary">
                              {item.produto_nome}
                            </Text>
                            <Text
                              fontSize="11px"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              color="fg.muted"
                            >
                              Dispensado em {formatarDataHora(item.data_dispensacao)}
                            </Text>
                          </Table.Cell>
                          <Table.Cell px={4} py={3}>
                            <Text fontSize="xs" fontWeight="500" color="fg.secondary">
                              {item.estoque_nome || '—'}
                            </Text>
                            <Text
                              fontSize="11px"
                              color="fg.muted"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                            >
                              Lote: {item.numero_lote || 'S/N'}
                            </Text>
                          </Table.Cell>
                          <Table.Cell
                            px={4}
                            py={3}
                            textAlign="right"
                            fontSize="xs"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontWeight="600"
                          >
                            {formatarNumero(item.quantidade_dispensada)} {item.unidade_sigla}
                          </Table.Cell>
                          <Table.Cell
                            px={4}
                            py={3}
                            textAlign="right"
                            fontSize="xs"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            color="fg.muted"
                          >
                            {formatarNumero(item.quantidade_devolvida)} {item.unidade_sigla}
                          </Table.Cell>
                          <Table.Cell
                            px={4}
                            py={3}
                            textAlign="right"
                            fontSize="xs"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontWeight="700"
                            color={esgotado ? 'fg.muted' : { base: 'brand.600', _dark: 'brand.400' }}
                          >
                            {formatarNumero(item.quantidade_disponivel)} {item.unidade_sigla}
                          </Table.Cell>
                          <Table.Cell px={4} py={3} textAlign="right">
                            <Input
                              type="number"
                              h="38px"
                              min={0}
                              max={item.quantidade_disponivel}
                              step="any"
                              disabled={esgotado || salvando}
                              value={valorStr}
                              onChange={(e) =>
                                setQuantidades((prev) => ({
                                  ...prev,
                                  [item.movimentacao_origem_id]: e.target.value,
                                }))
                              }
                              placeholder="0"
                              textAlign="right"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontWeight="700"
                              fontSize="sm"
                              rounded="sm"
                              borderColor={excedeu ? 'rose.500' : 'border.subtle'}
                              bg={esgotado ? 'bg.subtle' : 'bg.surface'}
                              color="fg.primary"
                              _focus={{
                                borderColor: excedeu ? 'rose.600' : 'border.strong',
                                boxShadow: 'none',
                              }}
                            />
                            {excedeu && (
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                color={{ base: 'rose.600', _dark: 'rose.400' }}
                                mt={0.5}
                                fontWeight="600"
                              >
                                Máx: {formatarNumero(item.quantidade_disponivel)}
                              </Text>
                            )}
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>
              </Box>

              {/* Motivo / Observação */}
              {itensDisponiveis.length > 0 && (
                <Box>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Motivo / Observação da Devolução (opcional)
                  </Text>
                  <Textarea
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    rows={2}
                    fontSize="sm"
                    rounded="sm"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    placeholder="Ex: Suspensão médica, alta hospitalar, recusa do paciente..."
                    disabled={salvando}
                    _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
                  />
                </Box>
              )}

              {/* Histórico de devoluções anteriores */}
              {dados.devolucoes.length > 0 && (
                <Stack gap={2.5} pt={3} borderTopWidth="1px" borderColor="border.subtle">
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Devoluções registradas anteriormente ({dados.devolucoes.length})
                  </Text>
                  {dados.devolucoes.map((dev) => (
                    <Box
                      key={dev.id}
                      p={3}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      fontSize="xs"
                    >
                      <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
                        <HStack gap={2}>
                          <Text
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontWeight="700"
                            color="fg.primary"
                          >
                            {dev.codigo_pedido}
                          </Text>
                          <Text
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="11px"
                            color="fg.muted"
                          >
                            • {formatarDataHora(dev.data_movimentacao)}
                          </Text>
                        </HStack>
                        {dev.usuario_nome && (
                          <Text color="fg.muted">Por: {dev.usuario_nome}</Text>
                        )}
                      </Flex>
                      <Text color="fg.secondary" mt={1}>
                        {dev.itens
                          .map((i) => `${i.produto_nome} (${formatarNumero(i.quantidade)})`)
                          .join(' • ')}
                      </Text>
                      {dev.observacao && (
                        <Text color="fg.muted" mt={1} fontStyle="italic">
                          Motivo: {dev.observacao}
                        </Text>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </Stack>
          )}
        </Box>

        {/* RODAPÉ EDITORIAL */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <Text
            fontSize="11px"
            fontFamily="mono"
            fontVariantNumeric="tabular-nums"
            color="fg.muted"
          >
            {itensSelecionados.length > 0
              ? `${itensSelecionados.length} ${itensSelecionados.length === 1 ? 'item selecionado' : 'itens selecionados'} para devolução`
              : 'Informe a quantidade dos itens que retornarão ao estoque'}
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              h="36px"
              px={4}
              rounded="sm"
              bg="bg.surface"
              borderColor="border.subtle"
              fontSize="xs"
              fontWeight="600"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
              onClick={onClose}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              h="36px"
              px={5}
              rounded="sm"
              bg={{ base: 'brand.600', _dark: 'brand.500' }}
              color="white"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              gap={1.5}
              cursor="pointer"
              _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
              disabled={salvando || carregando || itensSelecionados.length === 0 || algumExcedido}
              onClick={handleConfirmar}
            >
              <Icon icon="lucide:undo-2" width={15} height={15} />
              {salvando ? 'Registrando...' : 'Confirmar Devolução'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
