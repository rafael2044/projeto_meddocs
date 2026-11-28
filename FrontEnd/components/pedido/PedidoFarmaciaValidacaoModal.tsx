'use client';

import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import { tratamentoAntimicrobianoService } from '@/services/tratamentoAntimicrobianoService';
import { IndicadoresMedicamento } from './IndicadoresMedicamento';
import { CartaAntimicrobianoViewModal } from '@/components/prescricao/CartaAntimicrobianoViewModal';
import type { PedidoEstoque, PosologiaDispensacao } from '@/types/estoque/estoque';
import type { CartaAntimicrobianoDados } from '@/types/internacao/prescricao';
import { getApiErrorMessage } from '@/utils/apiError';

interface PedidoFarmaciaValidacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  pedido: PedidoEstoque | null;
}

interface ItemValidacao {
  item_id: number;
  produto_id: number;
  produto_nome: string;
  diluente_de_nome?: string | null;
  antimicrobiano: boolean;
  psicotropico: boolean;
  tratamento_id?: number | null;
  tratamento_dia?: number | null;
  tratamento_duracao?: number | null;
  bloqueado: boolean;
  motivo_bloqueio?: string;
  unidade: string;
  quantidade_solicitada: number;
  quantidade_liberada: string;
  dose_solicitada?: number;
  tipo_dosagem_nome?: string;
}

function parseQtd(val: unknown): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const parsed = Number(String(val).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatarQtd(val: number): string {
  return val.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

export function PedidoFarmaciaValidacaoModal({
  isOpen,
  onClose,
  onSuccess,
  pedido,
}: PedidoFarmaciaValidacaoModalProps) {
  const [itens, setItens] = useState<ItemValidacao[]>([]);
  const [observacaoFarmaceutica, setObservacaoFarmaceutica] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [cartaModal, setCartaModal] = useState<CartaAntimicrobianoDados | null>(null);
  const [abrindoCartaId, setAbrindoCartaId] = useState<number | null>(null);

  const posologiasPorProduto = useMemo(() => {
    const mapa = new Map<number, PosologiaDispensacao[]>();
    for (const pos of pedido?.posologias ?? []) {
      const lista = mapa.get(pos.produto_id) ?? [];
      lista.push(pos);
      mapa.set(pos.produto_id, lista);
    }
    return mapa;
  }, [pedido]);

  useEffect(() => {
    if (!isOpen || !pedido) return;

    const novosItens: ItemValidacao[] = pedido.itens.map((item) => {
      const unidadeArm = item.produto?.unidade?.sigla || 'UN';
      const unidadeDisp = item.produto?.unidade_dispensacao?.sigla || unidadeArm;
      const qtdSol = parseQtd(item.quantidade_solicitada);
      const bloqueado = Boolean(item.tratamento_suspenso || item.tratamento_periodo_encerrado);
      const motivo_bloqueio = item.tratamento_suspenso
        ? 'Tratamento antimicrobiano suspenso.'
        : item.tratamento_periodo_encerrado
          ? 'Período de vigência da prescrição/tratamento antimicrobiano encerrado.'
          : undefined;

      const qtdInicial = bloqueado
        ? 0
        : item.quantidade_liberada !== undefined && item.quantidade_liberada !== null
          ? parseQtd(item.quantidade_liberada)
          : qtdSol;

      return {
        item_id: item.id,
        produto_id: item.produto_id,
        produto_nome: item.produto?.nome || 'Medicamento',
        diluente_de_nome: item.diluente_de_nome,
        antimicrobiano: Boolean(item.tratamento_id || item.produto?.is_antimicrobiano),
        psicotropico: Boolean(item.produto?.is_psicotropico),
        tratamento_id: item.tratamento_id,
        tratamento_dia: item.tratamento_dia,
        tratamento_duracao: item.tratamento_duracao,
        bloqueado,
        motivo_bloqueio,
        unidade: unidadeDisp,
        quantidade_solicitada: qtdSol,
        quantidade_liberada: String(qtdInicial),
        dose_solicitada: item.dose_solicitada ? parseQtd(item.dose_solicitada) : undefined,
        tipo_dosagem_nome: item.tipo_dosagem?.nome,
      };
    });

    setItens(novosItens);
    setObservacaoFarmaceutica(pedido.observacao_farmaceutica || '');
  }, [isOpen, pedido]);

  if (!isOpen || !pedido) return null;

  const pacienteNome =
    pedido.internacao?.paciente?.nome || pedido.atendimento?.paciente?.nome || 'Paciente não informado';
  const localInternacao = [
    pedido.internacao?.enfermaria?.nome,
    pedido.internacao?.leito?.numero ? `Leito ${pedido.internacao.leito.numero}` : null,
  ]
    .filter(Boolean)
    .join(' • ');
  const prescritorNome = pedido.prescricao?.profissional?.nome || pedido.usuario?.nome || '—';

  const abrirCarta = async (tratamentoId: number) => {
    if (abrindoCartaId !== null) return;
    setAbrindoCartaId(tratamentoId);
    try {
      const dados = await tratamentoAntimicrobianoService.carta(tratamentoId);
      setCartaModal(dados);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível abrir a carta de antimicrobiano.'));
    } finally {
      setAbrindoCartaId(null);
    }
  };

  const handleAlterarQtd = (itemId: number, valor: string) => {
    setItens((prev) =>
      prev.map((it) => (it.item_id === itemId ? { ...it, quantidade_liberada: valor } : it)),
    );
  };

  const handleConfirmarValidacao = async () => {
    for (const item of itens) {
      const qtd = parseQtd(item.quantidade_liberada);
      if (qtd < 0) {
        toast.error(`Quantidade liberada inválida para ${item.produto_nome}.`);
        return;
      }
      if (item.bloqueado && qtd > 0) {
        toast.error(`Não é possível liberar ${item.produto_nome}: ${item.motivo_bloqueio}`);
        return;
      }
    }

    setSalvando(true);
    try {
      await pedidoEstoqueService.validarFarmacia(pedido.id, {
        itens: itens.map((it) => ({
          item_id: it.item_id,
          quantidade_liberada: it.bloqueado ? 0 : parseQtd(it.quantidade_liberada),
        })),
        observacao_farmaceutica: observacaoFarmaceutica.trim() || undefined,
      });
      toast.success('Pedido validado! Disponível para separação e baixa no estoque.');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao validar o pedido farmacêutico.'));
    } finally {
      setSalvando(false);
    }
  };

  const totalLiberados = itens.filter((it) => !it.bloqueado && parseQtd(it.quantidade_liberada) > 0).length;

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={90}
        align="center"
        justify="center"
        bg="rgba(2, 6, 23, 0.65)"
        backdropFilter="blur(4px)"
        p={4}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="4xl"
          maxH="92vh"
          direction="column"
          overflow="hidden"
        >
          {/* Cabeçalho */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            justify="space-between"
            align="center"
            gap={3}
            flexShrink={0}
          >
            <HStack gap={3} minW={0}>
              <Flex
                w={10}
                h={10}
                rounded="xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.35)' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="lucide:clipboard-check" width={20} height={20} />
              </Flex>
              <Box minW={0}>
                <HStack gap={2} wrap="wrap">
                  <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                    Validação Farmacêutica
                  </Heading>
                  <Badge
                    px={2}
                    py={0.5}
                    rounded="md"
                    fontSize="2xs"
                    fontFamily="mono"
                    fontWeight="bold"
                    bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
                    color={{ base: 'blue.700', _dark: 'blue.300' }}
                  >
                    {pedido.codigo_pedido}
                  </Badge>
                </HStack>
                <HStack gap={2} mt={0.5} fontSize="xs" color="fg.muted" wrap="wrap">
                  <Text fontWeight="semibold" color="fg.secondary">
                    {pacienteNome}
                  </Text>
                  {localInternacao && (
                    <>
                      <Text>•</Text>
                      <Text>{localInternacao}</Text>
                    </>
                  )}
                  <Text>•</Text>
                  <Text>Prescritor: {prescritorNome}</Text>
                </HStack>
              </Box>
            </HStack>

            <IconButton
              type="button"
              aria-label="Fechar modal"
              variant="ghost"
              size="sm"
              onClick={onClose}
              color="fg.muted"
              rounded="xl"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            >
              <Icon icon="lucide:x" width={18} height={18} />
            </IconButton>
          </Flex>

          {/* Corpo */}
          <Box flex={1} overflowY="auto" p={6}>
            <Stack gap={4}>
              <Flex
                align="center"
                gap={2.5}
                p={3.5}
                rounded="xl"
                bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                borderWidth="1px"
                borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
                fontSize="xs"
                color={{ base: 'blue.800', _dark: 'blue.200' }}
              >
                <Box flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:info" width={16} height={16} />
                </Box>
                <Text>
                  Revise a posologia prescrita e o controle de antimicrobianos. Informe a quantidade a ser liberada
                  de cada item (ou <strong>0</strong> para não liberar). A seleção de lote e a baixa física serão
                  feitas posteriormente em <strong>Pedidos de Materiais</strong>.
                </Text>
              </Flex>

              {itens.map((item) => {
                const posologias = posologiasPorProduto.get(item.produto_id) ?? [];
                return (
                  <Box
                    key={item.item_id}
                    p={4}
                    rounded="2xl"
                    borderWidth="1px"
                    borderColor={
                      item.bloqueado
                        ? { base: 'red.200', _dark: 'red.800/60' }
                        : 'border.subtle'
                    }
                    bg={item.bloqueado ? { base: 'red.50/50', _dark: 'red.950/20' } : 'bg.subtle'}
                  >
                    <Flex
                      direction={{ base: 'column', md: 'row' }}
                      justify="space-between"
                      align={{ base: 'stretch', md: 'flex-start' }}
                      gap={4}
                    >
                      {/* Informações do medicamento + Posologia + Antimicrobiano */}
                      <Box flex={1} minW={0}>
                        <Flex wrap="wrap" align="center" gap={2}>
                          <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                            {item.produto_nome}
                          </Text>
                          <IndicadoresMedicamento
                            antimicrobiano={item.antimicrobiano}
                            psicotropico={item.psicotropico}
                          />
                          {item.tratamento_id && item.tratamento_dia && item.tratamento_duracao && (
                            <Badge
                              px={2}
                              py={0.5}
                              rounded="full"
                              fontSize="2xs"
                              fontWeight="bold"
                              bg={{ base: 'amber.100', _dark: 'amber.900/40' }}
                              color={{ base: 'amber.800', _dark: 'amber.300' }}
                            >
                              ATB D{item.tratamento_dia} de {item.tratamento_duracao}
                            </Badge>
                          )}
                          {item.tratamento_id && (
                            <Button
                              type="button"
                              size="2xs"
                              variant="outline"
                              rounded="lg"
                              px={2}
                              py={1}
                              h="auto"
                              fontSize="2xs"
                              fontWeight="semibold"
                              borderColor={{ base: 'blue.300', _dark: 'blue.700' }}
                              color={{ base: 'blue.700', _dark: 'blue.300' }}
                              disabled={abrindoCartaId !== null}
                              onClick={() => abrirCarta(item.tratamento_id!)}
                            >
                              <Icon icon="lucide:file-text" width={12} height={12} />
                              {abrindoCartaId === item.tratamento_id ? 'Abrindo...' : 'Ver Carta ATB'}
                            </Button>
                          )}
                        </Flex>

                        {item.diluente_de_nome && (
                          <Text fontSize="xs" color="fg.muted" mt={1}>
                            Diluente / Reconstituição de: <Text as="strong">{item.diluente_de_nome}</Text>
                          </Text>
                        )}

                        {item.bloqueado && item.motivo_bloqueio && (
                          <HStack
                            gap={1.5}
                            mt={2}
                            fontSize="xs"
                            fontWeight="semibold"
                            color={{ base: 'red.600', _dark: 'red.400' }}
                          >
                            <Icon icon="lucide:ban" width={14} height={14} />
                            <Text>{item.motivo_bloqueio}</Text>
                          </HStack>
                        )}

                        {/* Posologia prescrita */}
                        {posologias.length > 0 ? (
                          <Stack gap={1.5} mt={2.5}>
                            {posologias.map((pos, idx) => (
                              <Box
                                key={idx}
                                px={3}
                                py={2}
                                rounded="xl"
                                bg="bg.surface"
                                borderWidth="1px"
                                borderColor="border.subtle"
                                fontSize="xs"
                              >
                                <Flex wrap="wrap" align="center" gap={2}>
                                  <Text fontWeight="semibold" color="fg.primary">
                                    Posologia:
                                  </Text>
                                  {pos.dosagem && (
                                    <Text color="fg.secondary">
                                      {pos.dosagem} {pos.tipo_dosagem || ''}
                                    </Text>
                                  )}
                                  {pos.via && (
                                    <Badge px={1.5} py={0} rounded="md" fontSize="2xs" bg="bg.subtle" color="fg.secondary">
                                      Via {pos.via}
                                    </Badge>
                                  )}
                                  {pos.frequencia && (
                                    <Text color="fg.secondary">• {pos.frequencia}</Text>
                                  )}
                                  {pos.se_necessario && (
                                    <Badge
                                      px={2}
                                      py={0}
                                      rounded="full"
                                      fontSize="2xs"
                                      fontWeight="bold"
                                      bg={{ base: 'purple.100', _dark: 'purple.900/40' }}
                                      color={{ base: 'purple.700', _dark: 'purple.300' }}
                                    >
                                      ACM / Se necessário
                                    </Badge>
                                  )}
                                </Flex>
                                {pos.observacoes && (
                                  <Text color="fg.muted" mt={1}>
                                    Obs.: {pos.observacoes}
                                  </Text>
                                )}
                              </Box>
                            ))}
                          </Stack>
                        ) : (
                          item.dose_solicitada && (
                            <Text fontSize="xs" color="fg.muted" mt={1.5}>
                              Dose prescrita: {formatarQtd(item.dose_solicitada)} {item.tipo_dosagem_nome || ''}
                            </Text>
                          )
                        )}
                      </Box>

                      {/* Controle de Quantidade a Liberar */}
                      <Box
                        w={{ base: 'full', md: '48' }}
                        flexShrink={0}
                        p={3}
                        rounded="xl"
                        bg="bg.surface"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Flex justify="space-between" align="center" mb={1.5}>
                          <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" textTransform="uppercase">
                            Qtd. a Liberar ({item.unidade})
                          </Text>
                          <Text fontSize="2xs" color="fg.muted">
                            Solic.: <strong>{formatarQtd(item.quantidade_solicitada)}</strong>
                          </Text>
                        </Flex>
                        <Input
                          type="number"
                          min={0}
                          step="any"
                          size="sm"
                          disabled={item.bloqueado || salvando}
                          value={item.quantidade_liberada}
                          onChange={(e) => handleAlterarQtd(item.item_id, e.target.value)}
                          rounded="lg"
                          fontFamily="mono"
                          fontWeight="bold"
                          textAlign="right"
                          bg={item.bloqueado ? 'bg.subtle' : 'bg.surface'}
                          borderColor="border.subtle"
                        />
                      </Box>
                    </Flex>
                  </Box>
                );
              })}

              {/* Observação farmacêutica */}
              <Box>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Observação / Orientação Farmacêutica (opcional)
                </Text>
                <Textarea
                  value={observacaoFarmaceutica}
                  onChange={(e) => setObservacaoFarmaceutica(e.target.value)}
                  placeholder="Ex.: Ajuste de dose validado, medicamento ACM liberado para retirada sob demanda..."
                  rows={2}
                  rounded="xl"
                  fontSize="sm"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                />
              </Box>
            </Stack>
          </Box>

          {/* Rodapé */}
          <Flex
            px={6}
            py={4}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="space-between"
            align="center"
            gap={3}
            flexShrink={0}
          >
            <Text fontSize="xs" color="fg.muted">
              Itens liberados:{' '}
              <Text as="strong" color="fg.primary">
                {totalLiberados} de {itens.length}
              </Text>
            </Text>
            <HStack gap={2.5}>
              <Button
                type="button"
                variant="outline"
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
                bg="blue.600"
                color="white"
                _hover={{ bg: 'blue.700' }}
                disabled={salvando}
                onClick={handleConfirmarValidacao}
                gap={1.5}
              >
                <Icon icon="lucide:check-circle-2" width={15} height={15} />
                {salvando
                  ? 'Validando...'
                  : totalLiberados > 0
                    ? 'Validar e Liberar Pedido'
                    : 'Recusar Todos os Itens'}
              </Button>
            </HStack>
          </Flex>
        </Flex>
      </Flex>

      {cartaModal && (
        <CartaAntimicrobianoViewModal
          isOpen
          {...cartaModal}
          onClose={() => setCartaModal(null)}
        />
      )}
    </>
  );
}
