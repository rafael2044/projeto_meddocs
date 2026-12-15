'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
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
  Table,
  Text,
  Textarea,
} from '@chakra-ui/react';
import {
  pedidoEstoqueService,
  type ItensDevolucaoPedidoResponse,
} from '@/services/pedidoEstoqueService';
import { getApiErrorMessage } from '@/utils/apiError';

interface DevolucaoPedidoEstoqueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pedidoId: number;
  codigoPedido: string;
  entreEstoques?: boolean;
  subtitulo?: string;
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

export function DevolucaoPedidoEstoqueModal({
  isOpen,
  onClose,
  onSuccess,
  pedidoId,
  codigoPedido,
  entreEstoques = false,
  subtitulo,
}: DevolucaoPedidoEstoqueModalProps) {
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
        const res = await pedidoEstoqueService.listarItensDevolucao(pedidoId, false);
        if (!cancelado) {
          setDados(res);
        }
      } catch (err) {
        if (!cancelado) {
          setErro(getApiErrorMessage(err, 'Erro ao carregar itens atendidos para devolução.'));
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
      toast.error('Informe a quantidade a devolver de pelo menos um item.');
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
        false
      );
      toast.success(
        entreEstoques
          ? 'Devolução entre estoques registrada e saldos atualizados com sucesso!'
          : 'Devolução registrada e saldo estornado ao estoque com sucesso!'
      );
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erro ao registrar devolução.'));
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
      zIndex={70}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg={swissSurface}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="5xl"
        maxH={{ base: '95vh', sm: '90vh' }}
        overflow="hidden"
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* CABEÇALHO EDITORIAL */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSurface}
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
              {entreEstoques ? 'ESTORNO ENTRE ESTOQUES • MEDDOCS' : 'DEVOLUÇÃO AO ESTOQUE • MEDDOCS'}
            </Text>
            <HStack gap={2.5} wrap="wrap" align="center">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {entreEstoques
                  ? 'Devolução de Pedido entre Estoques'
                  : 'Devolução de Pedido ao Estoque'}
              </Heading>
              <Box
                as="span"
                px={2}
                py={0.5}
                rounded="sm"
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="11px"
                fontWeight="700"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                bg={swissSubtle}
                color={swissFgSecondary}
              >
                {codigoPedido}
              </Box>
            </HStack>
            {subtitulo && (
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                {subtitulo}
              </Text>
            )}
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            onClick={onClose}
            disabled={salvando}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box flex="1" overflowY="auto" p={{ base: 4, sm: 6 }}>
          {carregando ? (
            <Flex py={12} align="center" justify="center" gap={3} color={swissFgMuted}>
              <Spinner size="sm" color="brand.600" />
              <Text fontSize="sm">Carregando itens atendidos...</Text>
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
              gap={2.5}
            >
              <Icon icon="lucide:alert-circle" width={15} height={15} />
              <Text fontWeight="medium">{erro}</Text>
            </HStack>
          ) : !dados || dados.itens.length === 0 ? (
            <Box p={8} textAlign="center" color={swissFgMuted} fontSize="sm">
              Nenhum item liberado encontrado para este pedido.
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
                py={3}
                rounded="sm"
                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.18)' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                borderLeftWidth="3px"
                borderLeftColor={swissAccent}
              >
                <HStack gap={2} fontSize="xs" color={{ base: 'brand.800', _dark: 'brand.200' }}>
                  <Box flexShrink={0} color={swissAccent}>
                    <Icon icon="lucide:info" width={15} height={15} />
                  </Box>
                  <Text>
                    {entreEstoques ? (
                      <>
                        Cada item será estornado do <strong>Estoque Solicitante</strong> de volta ao{' '}
                        <strong>Estoque Atendedor</strong>, no mesmo lote original.
                      </>
                    ) : (
                      <>
                        Cada item será devolvido automaticamente ao <strong>mesmo estoque e lote</strong> de onde foi liberado.
                      </>
                    )}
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
                      bg={swissSurface}
                      borderColor={swissBorder}
                      color={swissFgPrimary}
                      fontWeight="600"
                      cursor="pointer"
                      _hover={{ borderColor: swissBorderStrong }}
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
                      color={swissFgSecondary}
                      fontWeight="600"
                      cursor="pointer"
                      _hover={{ bg: swissSubtle, color: swissFgPrimary }}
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
                  color={{ base: 'emerald.800', _dark: 'emerald.300' }}
                  fontSize="xs"
                  fontWeight="600"
                  gap={2}
                >
                  <Icon icon="lucide:check-circle-2" width={15} height={15} />
                  <Text>Todos os itens liberados neste pedido já foram totalmente devolvidos.</Text>
                </HStack>
              )}

              {/* Tabela de Itens */}
              <Box borderWidth="1px" borderColor={swissBorder} rounded="sm" overflowX="auto">
                <Table.Root size="sm">
                  <Table.Header bg={swissSubtle}>
                    <Table.Row borderBottomWidth="1px" borderColor={swissBorder}>
                      <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted}>
                        Produto / Material
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted}>
                        {entreEstoques ? 'Retorno / Lote' : 'Estoque / Lote'}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                        Atendido
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                        Já Devolvido
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                        Disponível
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right" w="160px">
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
                        <Table.Row key={item.movimentacao_origem_id} opacity={esgotado ? 0.6 : 1} borderBottomWidth="1px" borderColor={swissBorder}>
                          <Table.Cell px={4} py={3}>
                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                              {item.produto_nome}
                            </Text>
                            <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgMuted}>
                              Liberado em {formatarDataHora(item.data_dispensacao)}
                            </Text>
                          </Table.Cell>
                          <Table.Cell px={4} py={3}>
                            <Text fontSize="xs" fontWeight="medium" color={swissFgSecondary}>
                              {entreEstoques && item.estoque_solicitante_nome
                                ? `${item.estoque_solicitante_nome} → ${item.estoque_nome || '—'}`
                                : item.estoque_nome || '—'}
                            </Text>
                            <Text fontSize="11px" color={swissFgMuted} fontFamily="mono" fontVariantNumeric="tabular-nums">
                              LOTE: {item.numero_lote || 'S/N'}
                            </Text>
                          </Table.Cell>
                          <Table.Cell px={4} py={3} textAlign="right" fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="600" color={swissFgPrimary}>
                            {formatarNumero(item.quantidade_dispensada)} {item.unidade_sigla}
                          </Table.Cell>
                          <Table.Cell px={4} py={3} textAlign="right" fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgMuted}>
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
                            color={esgotado ? swissFgMuted : swissAccent}
                          >
                            {formatarNumero(item.quantidade_disponivel)} {item.unidade_sigla}
                          </Table.Cell>
                          <Table.Cell px={4} py={3} textAlign="right">
                            <Input
                              type="number"
                              size="sm"
                              h="36px"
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
                              rounded="sm"
                              borderColor={excedeu ? { base: 'rose.500', _dark: 'rose.400' } : swissBorder}
                              bg={esgotado ? swissSubtle : swissSurface}
                              color={swissFgPrimary}
                              _focus={{ borderColor: excedeu ? 'rose.600' : swissBorderStrong, boxShadow: 'none' }}
                            />
                            {excedeu && (
                              <Text fontSize="10px" fontFamily="mono" color={{ base: 'rose.600', _dark: 'rose.400' }} mt={0.5} fontWeight="700">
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
                    Motivo / Observação da Devolução (opcional)
                  </chakra.label>
                  <Textarea
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    rows={2}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    placeholder="Ex: Excedente no setor, solicitação incorreta, ajuste de estoque..."
                    disabled={salvando}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>
              )}

              {/* Histórico de devoluções anteriores */}
              {dados.devolucoes.length > 0 && (
                <Stack gap={2.5} pt={3} borderTopWidth="1px" borderColor={swissBorder}>
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                  >
                    Devoluções registradas anteriormente ({dados.devolucoes.length})
                  </Text>
                  {dados.devolucoes.map((dev) => (
                    <Box
                      key={dev.id}
                      p={3.5}
                      rounded="sm"
                      bg={swissSubtle}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      fontSize="xs"
                    >
                      <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
                        <HStack gap={2}>
                          <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700" color={swissFgPrimary}>
                            {dev.codigo_pedido}
                          </Text>
                          <Text fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="11px" color={swissFgMuted}>
                            • {formatarDataHora(dev.data_movimentacao)}
                          </Text>
                        </HStack>
                        {dev.usuario_nome && (
                          <Text fontSize="11px" color={swissFgMuted}>Por: {dev.usuario_nome}</Text>
                        )}
                      </Flex>
                      <Text color={swissFgSecondary} mt={1.5}>
                        {dev.itens
                          .map((i) => `${i.produto_nome} (${formatarNumero(i.quantidade)})`)
                          .join(' • ')}
                      </Text>
                      {dev.observacao && (
                        <Text color={swissFgMuted} mt={1} fontStyle="italic">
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
          borderColor={swissBorder}
          bg={swissSubtle}
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} fontVariantNumeric="tabular-nums">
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
              bg={swissSurface}
              borderColor={swissBorder}
              fontSize="xs"
              fontWeight="600"
              color={swissFgSecondary}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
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
              bg={swissInk}
              color="white"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              gap={1.5}
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
              disabled={salvando || carregando || itensSelecionados.length === 0 || algumExcedido}
              onClick={handleConfirmar}
            >
              {salvando ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:undo-2" width={14} height={14} />}
              {salvando ? 'Registrando...' : 'Confirmar Devolução'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
