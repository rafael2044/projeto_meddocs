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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={70}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={{ base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="5xl"
        maxH={{ base: '95vh', sm: '90vh' }}
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.35)' }}
              align="center"
              justify="center"
              color={{ base: 'amber.700', _dark: 'amber.300' }}
              flexShrink={0}
            >
              <Icon icon="lucide:undo-2" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2} wrap="wrap">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
                  {entreEstoques
                    ? 'Devolução de Pedido entre Estoques'
                    : 'Devolução de Pedido ao Estoque'}
                </Heading>
                <Badge
                  px={2.5}
                  py={0.5}
                  rounded="full"
                  fontSize="xs"
                  fontWeight="semibold"
                  fontFamily="mono"
                  bg="bg.subtle"
                  color="fg.secondary"
                >
                  {codigoPedido}
                </Badge>
              </HStack>
              {subtitulo && (
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  {subtitulo}
                </Text>
              )}
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
            onClick={onClose}
            disabled={salvando}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box flex="1" overflowY="auto" p={{ base: 4, sm: 6 }}>
          {carregando ? (
            <Flex py={12} align="center" justify="center" gap={3} color="fg.muted">
              <Spinner size="sm" />
              <Text fontSize="sm">Carregando itens atendidos...</Text>
            </Flex>
          ) : erro ? (
            <Box
              p={4}
              rounded="xl"
              bg={{ base: '#fff1f2', _dark: 'rgba(136, 19, 55, 0.2)' }}
              borderWidth="1px"
              borderColor={{ base: '#fecdd3', _dark: 'rgba(159, 18, 57, 0.5)' }}
              color={{ base: '#e11d48', _dark: '#fb7185' }}
              fontSize="sm"
              fontWeight="medium"
            >
              {erro}
            </Box>
          ) : !dados || dados.itens.length === 0 ? (
            <Box p={8} textAlign="center" color="fg.muted" fontSize="sm">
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
                p={3.5}
                rounded="xl"
                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              >
                <HStack gap={2} fontSize="xs" color={{ base: 'brand.700', _dark: 'brand.300' }}>
                  <Box flexShrink={0}>
                    <Icon icon="lucide:info" width={16} height={16} />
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
                      variant="outline"
                      rounded="lg"
                      onClick={handleDevolverTudo}
                    >
                      Devolver tudo
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      rounded="lg"
                      onClick={handleZerar}
                    >
                      Zerar
                    </Button>
                  </HStack>
                )}
              </Flex>

              {itensDisponiveis.length === 0 && (
                <Box
                  p={3.5}
                  rounded="xl"
                  bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.25)' }}
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                  color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  Todos os itens liberados neste pedido já foram totalmente devolvidos.
                </Box>
              )}

              {/* Tabela de Itens */}
              <Box borderWidth="1px" borderColor="border.subtle" rounded="xl" overflowX="auto">
                <Table.Root size="sm">
                  <Table.Header bg="bg.subtle">
                    <Table.Row>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" color="fg.muted">
                        Produto / Material
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" color="fg.muted">
                        {entreEstoques ? 'Retorno / Lote' : 'Estoque / Lote'}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" color="fg.muted" textAlign="right">
                        Atendido
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" color="fg.muted" textAlign="right">
                        Já Devolvido
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" color="fg.muted" textAlign="right">
                        Disponível
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" color="fg.muted" textAlign="right" w="160px">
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
                            <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                              {item.produto_nome}
                            </Text>
                            <Text fontSize="11px" color="fg.muted">
                              Liberado em {formatarDataHora(item.data_dispensacao)}
                            </Text>
                          </Table.Cell>
                          <Table.Cell px={4} py={3}>
                            <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                              {entreEstoques && item.estoque_solicitante_nome
                                ? `${item.estoque_solicitante_nome} → ${item.estoque_nome || '—'}`
                                : item.estoque_nome || '—'}
                            </Text>
                            <Text fontSize="11px" color="fg.muted" fontFamily="mono">
                              Lote: {item.numero_lote || 'S/N'}
                            </Text>
                          </Table.Cell>
                          <Table.Cell px={4} py={3} textAlign="right" fontSize="xs" fontWeight="semibold">
                            {formatarNumero(item.quantidade_dispensada)} {item.unidade_sigla}
                          </Table.Cell>
                          <Table.Cell px={4} py={3} textAlign="right" fontSize="xs" color="fg.muted">
                            {formatarNumero(item.quantidade_devolvida)} {item.unidade_sigla}
                          </Table.Cell>
                          <Table.Cell
                            px={4}
                            py={3}
                            textAlign="right"
                            fontSize="xs"
                            fontWeight="bold"
                            color={esgotado ? 'fg.muted' : { base: 'brand.600', _dark: 'brand.400' }}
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
                              rounded="lg"
                              borderColor={excedeu ? 'red.500' : 'border.subtle'}
                              bg="bg.surface"
                              color="fg.primary"
                            />
                            {excedeu && (
                              <Text fontSize="10px" color="red.500" mt={0.5} fontWeight="semibold">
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
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Motivo / Observação da Devolução (opcional)
                  </Text>
                  <Textarea
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    rows={2}
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    color="fg.primary"
                    placeholder="Ex: Excedente no setor, solicitação incorreta, ajuste de estoque..."
                    disabled={salvando}
                  />
                </Box>
              )}

              {/* Histórico de devoluções anteriores */}
              {dados.devolucoes.length > 0 && (
                <Stack gap={2} pt={2} borderTopWidth="1px" borderColor="border.subtle">
                  <Text fontSize="xs" fontWeight="bold" color="fg.secondary">
                    Devoluções registradas anteriormente ({dados.devolucoes.length})
                  </Text>
                  {dados.devolucoes.map((dev) => (
                    <Box
                      key={dev.id}
                      p={3}
                      rounded="xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      fontSize="xs"
                    >
                      <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
                        <HStack gap={2}>
                          <Text fontFamily="mono" fontWeight="bold" color="fg.primary">
                            {dev.codigo_pedido}
                          </Text>
                          <Text color="fg.muted">• {formatarDataHora(dev.data_movimentacao)}</Text>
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

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="xs" color="fg.muted">
            {itensSelecionados.length > 0
              ? `${itensSelecionados.length} ${itensSelecionados.length === 1 ? 'item selecionado' : 'itens selecionados'} para devolução`
              : 'Informe a quantidade dos itens que retornarão ao estoque'}
          </Text>
          <HStack gap={2.5}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              rounded="xl"
              onClick={onClose}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              rounded="xl"
              px={5}
              bg="amber.600"
              color="white"
              _hover={{ bg: 'amber.700' }}
              disabled={salvando || carregando || itensSelecionados.length === 0 || algumExcedido}
              onClick={handleConfirmar}
            >
              <Icon icon="lucide:undo-2" width={16} height={16} />
              {salvando ? 'Registrando...' : 'Confirmar Devolução'}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
