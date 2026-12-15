'use client';

import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { PedidoEstoque, StatusPedido } from '@/types/estoque/estoque';
import { tratamentoAntimicrobianoService } from '@/services/tratamentoAntimicrobianoService';
import { getApiErrorMessage } from '@/utils/apiError';
import { IndicadoresMedicamento } from './IndicadoresMedicamento';
import { Icon } from '@iconify/react';

interface PedidoEstoqueViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  pedido: PedidoEstoque | null;
}

type DadosTratamento = Awaited<ReturnType<typeof tratamentoAntimicrobianoService.consultar>>;

function PainelCartaAntimicrobiano({ id }: { id: number }) {
  const [dados, setDados] = useState<DadosTratamento>();
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro('');
    tratamentoAntimicrobianoService
      .consultar(id)
      .then((res) => {
        if (ativo) setDados(res);
      })
      .catch((error) => {
        if (ativo) setErro(getApiErrorMessage(error, 'Não foi possível carregar o tratamento.'));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [id]);

  if (erro) {
    return (
      <HStack
        mt={3}
        px={3}
        py={2}
        bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
        color={{ base: 'rose.700', _dark: 'rose.300' }}
        borderWidth="1px"
        borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
        borderLeftWidth="3px"
        borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
        rounded="sm"
        fontSize="xs"
        gap={2}
      >
        <Icon icon="lucide:alert-circle" width={14} height={14} />
        <Text role="alert" fontWeight="medium">
          {erro}
        </Text>
      </HStack>
    );
  }

  if (carregando || !dados) {
    return (
      <HStack mt={3} pt={3} borderTopWidth="1px" borderColor="border.subtle" gap={2} fontSize="xs" color="fg.muted">
        <Spinner size="xs" color="brand.600" />
        <Text role="status">Carregando tratamento...</Text>
      </HStack>
    );
  }

  const posologiaCarta = [
    dados.carta.dose || [dados.carta.dose_quantidade, dados.carta.dose_unidade].filter(Boolean).join(' '),
    dados.carta.via_original || dados.carta.via,
    dados.carta.frequencia_original || dados.carta.frequencia,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Grid
      mt={3}
      pt={3}
      borderTopWidth="1px"
      borderColor="border.subtle"
      templateColumns={{ base: '1fr', lg: 'repeat(12, 1fr)' }}
      gap={3}
      fontSize="xs"
    >
      {/* Coluna Esquerda: Carta de Controle Antimicrobiano */}
      <GridItem colSpan={{ base: 1, lg: 7 }}>
        <Stack
          rounded="sm"
          bg="bg.subtle"
          borderWidth="1px"
          borderColor="border.subtle"
          p={3.5}
          gap={2.5}
        >
          <Flex wrap="wrap" align="center" justify="space-between" gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
            <HStack gap={2}>
              <Box color={{ base: 'amber.600', _dark: 'amber.400' }} flexShrink={0}>
                <Icon icon="lucide:shield-check" width={15} height={15} />
              </Box>
              <Text fontWeight="700" color="fg.primary" fontVariantNumeric="tabular-nums">
                {dados.nome} · D{dados.dia} de {dados.duracao}
              </Text>
            </HStack>
            <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.muted">
              Carta original de{' '}
              <Box as="strong" color="fg.secondary">{dados.profissional}</Box> ·{' '}
              {new Date(dados.inicio).toLocaleDateString('pt-BR')}
              {dados.prescricao_origem_id ? ` · Prescrição #${dados.prescricao_origem_id}` : ''}
            </Text>
          </Flex>

          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5}>
            <Box>
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">Indicação</Text>
              <Text fontWeight="medium" color="fg.primary">{dados.carta.indicacao || 'Não informada'}</Text>
            </Box>
            <Box>
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">Posologia da Carta</Text>
              <Text fontWeight="medium" color="fg.primary">{posologiaCarta || 'Não informada'}</Text>
            </Box>
            {dados.carta.foco_infeccioso && (
              <Box>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">Foco infeccioso</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.foco_infeccioso}</Text>
              </Box>
            )}
            {dados.carta.justificativa && (
              <Box>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">Justificativa</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.justificativa}</Text>
              </Box>
            )}
            {dados.carta.informacoes_clinicas && (
              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">Informações clínicas</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.informacoes_clinicas}</Text>
              </GridItem>
            )}
            {dados.carta.orientacao_original && (
              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">Orientações</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.orientacao_original}</Text>
              </GridItem>
            )}
          </Grid>

          {!!dados.carta.culturas?.length && (
            <Box pt={1.5} borderTopWidth="1px" borderColor="border.subtle">
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted" mb={1}>Culturas</Text>
              <Stack as="ul" gap={1} listStyleType="none" m={0} p={0}>
                {dados.carta.culturas.map((cultura, index) => (
                  <Box
                    as="li"
                    key={index}
                    px={2.5}
                    py={1}
                    rounded="sm"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    color="fg.secondary"
                  >
                    {[cultura.cultura, cultura.data, cultura.material, cultura.microorganismo, cultura.sensibilidade]
                      .filter(Boolean)
                      .join(' · ')}
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          {dados.motivo_suspensao && (
            <Box
              px={3}
              py={2}
              rounded="sm"
              bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
              borderWidth="1px"
              borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
              borderLeftWidth="3px"
              borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
              color={{ base: 'rose.700', _dark: 'rose.300' }}
              fontWeight="600"
            >
              Suspenso: {dados.motivo_suspensao}
            </Box>
          )}
        </Stack>
      </GridItem>

      {/* Coluna Direita: Histórico de Liberações */}
      <GridItem colSpan={{ base: 1, lg: 5 }}>
        <Flex
          direction="column"
          h="full"
          rounded="sm"
          bg="bg.subtle"
          borderWidth="1px"
          borderColor="border.subtle"
          p={3.5}
        >
          <Flex align="center" justify="space-between" gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle" mb={2}>
            <HStack as="h4" fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.primary" gap={1.5}>
              <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                <Icon icon="lucide:history" width={14} height={14} />
              </Box>
              <Text>Liberações registradas</Text>
            </HStack>
            <Box
              as="span"
              px={2}
              py={0.5}
              rounded="sm"
              fontSize="11px"
              fontFamily="mono"
              fontWeight="700"
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
              color="fg.secondary"
              fontVariantNumeric="tabular-nums"
            >
              {dados.liberacoes.length}
            </Box>
          </Flex>

          {dados.liberacoes.length ? (
            <Box maxH={36} overflowY="auto" pr={1}>
              <Stack as="ul" gap={1.5} listStyleType="none" m={0} p={0}>
                {dados.liberacoes.map((liberacao, indice) => (
                  <Flex
                    as="li"
                    key={`${liberacao.movimentacao_id}-${indice}`}
                    p={2}
                    rounded="sm"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    align="center"
                    justify="space-between"
                    gap={2}
                  >
                    <Box minW={0}>
                      <Text fontWeight="600" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.primary" truncate>
                        {Number(liberacao.quantidade).toLocaleString('pt-BR')} unid.
                        {liberacao.lote ? ` · Lote ${liberacao.lote}` : ''}
                      </Text>
                      <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.muted" truncate>
                        {new Date(liberacao.data).toLocaleString('pt-BR')} · {liberacao.usuario}
                      </Text>
                    </Box>
                    <Box
                      as="span"
                      px={2}
                      py={0.5}
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      fontSize="10px"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontWeight="700"
                      color="fg.muted"
                      flexShrink={0}
                    >
                      Mov. #{liberacao.movimentacao_id}
                    </Box>
                  </Flex>
                ))}
              </Stack>
            </Box>
          ) : (
            <Text color="fg.muted" my="auto" py={3} textAlign="center">
              Sem liberações registradas.
            </Text>
          )}
        </Flex>
      </GridItem>
    </Grid>
  );
}

export function PedidoEstoqueViewModal({ isOpen, onClose, pedido }: PedidoEstoqueViewModalProps) {
  const [cartasAbertas, setCartasAbertas] = useState<Record<number, boolean>>({});

  if (!isOpen || !pedido) return null;

  const toggleCarta = (tratamentoId: number) => {
    setCartasAbertas((prev) => ({ ...prev, [tratamentoId]: !prev[tratamentoId] }));
  };

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
  };

  const renderBadgeStatus = (status: StatusPedido) => {
    const config: Record<StatusPedido, {
      bg: { base: string; _dark: string };
      color: { base: string; _dark: string };
      borderColor: { base: string; _dark: string };
      dot: { base: string; _dark: string };
      label: string;
    }> = {
      [StatusPedido.PENDENTE]: {
        bg: { base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.14)' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        borderColor: { base: 'amber.200', _dark: 'rgba(245, 158, 11, 0.3)' },
        dot: { base: 'amber.500', _dark: 'amber.400' },
        label: 'Pendente',
      },
      [StatusPedido.VALIDADO]: {
        bg: { base: 'purple.50', _dark: 'rgba(139, 92, 246, 0.14)' },
        color: { base: 'purple.700', _dark: 'purple.300' },
        borderColor: { base: 'purple.200', _dark: 'rgba(139, 92, 246, 0.3)' },
        dot: { base: 'purple.500', _dark: 'purple.400' },
        label: 'Validado pela Farmácia',
      },
      [StatusPedido.PARCIALMENTE_ATENDIDO]: {
        bg: { base: 'brand.50', _dark: 'rgba(59, 130, 246, 0.14)' },
        color: { base: 'brand.700', _dark: 'brand.300' },
        borderColor: { base: 'brand.200', _dark: 'rgba(59, 130, 246, 0.3)' },
        dot: { base: 'brand.600', _dark: 'brand.400' },
        label: 'Atendido Parcialmente',
      },
      [StatusPedido.ATENDIDO]: {
        bg: { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' },
        color: { base: 'emerald.700', _dark: 'emerald.300' },
        borderColor: { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' },
        dot: { base: 'emerald.600', _dark: 'emerald.400' },
        label: 'Atendido',
      },
      [StatusPedido.CANCELADO]: {
        bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' },
        color: { base: 'rose.700', _dark: 'rose.300' },
        borderColor: { base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' },
        dot: { base: 'rose.600', _dark: 'rose.400' },
        label: 'Cancelado',
      },
    };

    const item = config[status] || {
      bg: { base: 'bg.subtle', _dark: 'bg.subtle' },
      color: { base: 'fg.secondary', _dark: 'fg.secondary' },
      borderColor: { base: 'border.subtle', _dark: 'border.subtle' },
      dot: { base: 'fg.muted', _dark: 'fg.muted' },
      label: status,
    };

    return (
      <Flex
        as="span"
        display="inline-flex"
        align="center"
        gap={1.5}
        px={2}
        py={0.5}
        fontSize="10px"
        fontFamily="mono"
        fontWeight="700"
        letterSpacing="0.06em"
        textTransform="uppercase"
        rounded="sm"
        borderWidth="1px"
        w="fit-content"
        bg={item.bg}
        color={item.color}
        borderColor={item.borderColor}
      >
        <Box as="span" w={1.5} h={1.5} rounded="full" bg={item.dot} />
        {item.label}
      </Flex>
    );
  };

  const getInfoCabecalho = () => {
    const origem = pedido.estoque_origem?.nome || 'Almoxarifado de Origem';
    let destino = 'Setor / Destino';
    let subtituloDestino = '';

    if (pedido.setor) {
      destino = pedido.setor.nome;
      subtituloDestino = 'Setor solicitante';
    } else if (pedido.estoque_destino) {
      destino = pedido.estoque_destino.nome;
      subtituloDestino = 'Estoque de destino';
    } else if (pedido.internacao) {
      destino = pedido.internacao.paciente?.nome || 'Paciente Internado';
      const enf = pedido.internacao.setor?.nome || 'N/A';
      const leito = pedido.internacao.leito?.numero || 'N/A';
      subtituloDestino = `Internação • Enf. ${enf} / Leito ${leito}`;
    } else if (pedido.atendimento || pedido.atendimento_id) {
      destino = pedido.atendimento?.paciente?.nome || 'Atendimento Externo';
      const ficha = pedido.atendimento?.num_ficha || pedido.atendimento_id;
      subtituloDestino = `Atendimento • Ficha #${ficha}`;
    }

    return { origem, destino, subtituloDestino };
  };

  const { origem, destino, subtituloDestino } = getInfoCabecalho();

  const valorTotalPedido = pedido.itens.reduce((acc, item) => {
    const valorUnit = item.produto?.valor_unitario || 0;
    return acc + item.quantidade_solicitada * valorUnit;
  }, 0);

  const valorTotalAtendido = pedido.itens.reduce((acc, item) => {
    const valorUnit = item.produto?.valor_unitario || 0;
    return acc + Number(item.quantidade_atendida || 0) * valorUnit;
  }, 0);

  // Une posologias prescritas com os itens do pedido para vincular tratamento_id (Carta e Liberações)
  const posologiasBase = pedido.posologias || [];
  const idsEmPosologias = new Set(posologiasBase.map((p) => p.produto_id));
  const itensComTratamentoSemPosologia = pedido.itens
    .filter((i) => i.tratamento_id && !idsEmPosologias.has(i.produto_id))
    .map((i) => ({
      produto_id: i.produto_id,
      produto_nome: i.produto?.nome || 'Medicamento',
      dosagem: i.dose_solicitada ? String(i.dose_solicitada) : null,
      tipo_dosagem: i.tipo_dosagem?.nome || null,
      frequencia: null,
      observacoes: null,
    }));

  const listaPosologias = [...posologiasBase, ...itensComTratamentoSemPosologia];
  const exibirSecaoPosologia =
    pedido.codigo_pedido.startsWith('PRESC-') || itensComTratamentoSemPosologia.length > 0;

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={100}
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
        maxW="4xl"
        maxH="90vh"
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
              PEDIDOS DE ESTOQUE • MEDDOCS
            </Text>
            <Flex align="center" gap={2.5} wrap="wrap">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Detalhes do Pedido
              </Heading>
              <Box
                as="span"
                px={2}
                py={0.5}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="11px"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontWeight="700"
                color={swissFgSecondary}
              >
                {pedido.codigo_pedido}
              </Box>
              {renderBadgeStatus(pedido.status)}
            </Flex>
            <Text fontSize="xs" color={swissFgMuted} mt={1}>
              Solicitado em{' '}
              <Box as="span" fontFamily="mono" fontVariantNumeric="tabular-nums">
                {new Date(pedido.criado_em).toLocaleString('pt-BR')}
              </Box>{' '}
              por{' '}
              <Box as="strong" fontWeight="600" color={swissFgSecondary}>
                {pedido.usuario?.nome || 'N/A'}
              </Box>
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
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            flexShrink={0}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* CORPO DO MODAL */}
        <Box flex="1" overflowY="auto" p={6}>
          <Stack gap={5}>
            {/* 1. RESUMO DE ORIGEM, DESTINO E VÍNCULO */}
            <Stack
              as="section"
              p={4}
              rounded="sm"
              bg={swissSubtle}
              borderWidth="1px"
              borderColor={swissBorder}
              gap={3.5}
            >
              <Grid templateColumns={{ base: '1fr', md: 'repeat(11, 1fr)' }} gap={3} alignItems="center">
                {/* Origem */}
                <GridItem colSpan={{ base: 1, md: 5 }}>
                  <HStack bg={swissSurface} p={3} rounded="sm" borderWidth="1px" borderColor={swissBorder} gap={3}>
                    <Flex w={8} h={8} rounded="sm" bg={swissSubtle} color={swissFgSecondary} align="center" justify="center" flexShrink={0}>
                      <Icon icon="lucide:warehouse" width={15} height={15} />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color={swissFgMuted}>
                        Origem da Dispensação
                      </Text>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                        {origem}
                      </Text>
                    </Box>
                  </HStack>
                </GridItem>

                {/* Seta central */}
                <GridItem colSpan={{ base: 1, md: 1 }}>
                  <Flex align="center" justify="center">
                    <Flex
                      w={7}
                      h={7}
                      rounded="sm"
                      bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      color={swissAccent}
                      align="center"
                      justify="center"
                    >
                      <Box transform={{ base: 'rotate(90deg)', md: 'none' }}>
                        <Icon icon="lucide:arrow-right" width={14} height={14} />
                      </Box>
                    </Flex>
                  </Flex>
                </GridItem>

                {/* Destino */}
                <GridItem colSpan={{ base: 1, md: 5 }}>
                  <HStack bg={swissSurface} p={3} rounded="sm" borderWidth="1px" borderColor={swissBorder} gap={3}>
                    <Flex
                      w={8}
                      h={8}
                      rounded="sm"
                      bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={swissAccent}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon
                        icon={
                          pedido.internacao
                            ? 'lucide:bed'
                            : pedido.atendimento || pedido.atendimento_id
                            ? 'lucide:user-check'
                            : 'lucide:building-2'
                        }
                        width={15}
                        height={15}
                      />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color={swissFgMuted}>
                        Destino {subtituloDestino ? `(${subtituloDestino})` : ''}
                      </Text>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                        {destino}
                      </Text>
                    </Box>
                  </HStack>
                </GridItem>
              </Grid>

              {/* Detalhes clínicos quando vinculado a Internação */}
              {pedido.internacao && (
                <Flex pt={3} borderTopWidth="1px" borderColor={swissBorder} wrap="wrap" align="center" justify="space-between" gap={3} fontSize="xs">
                  <Flex wrap="wrap" align="center" columnGap={5} rowGap={1.5} color={swissFgSecondary}>
                    <Text>
                      Prontuário:{' '}
                      <Box as="strong" fontWeight="600" fontFamily="mono" color={swissFgPrimary} fontVariantNumeric="tabular-nums">
                        {pedido.internacao.paciente?.numero_prontuario || 'N/A'}
                      </Box>
                    </Text>
                    <Text>
                      Leito:{' '}
                      <Box as="strong" fontWeight="600" color={swissFgPrimary}>
                        {pedido.internacao.leito?.numero || 'N/A'} • {pedido.internacao.setor?.nome || 'N/A'}
                      </Box>
                    </Text>
                    {pedido.prescricao?.profissional && (
                      <Text>
                        Prescrito por:{' '}
                        <Box as="strong" fontWeight="600" color={swissFgPrimary}>
                          {pedido.prescricao.profissional.nome}
                        </Box>
                      </Text>
                    )}
                    {!pedido.prescricao?.profissional && pedido.atendimento?.profissional && (
                      <Text>
                        Profissional:{' '}
                        <Box as="strong" fontWeight="600" color={swissFgPrimary}>
                          {pedido.atendimento.profissional.nome}
                        </Box>
                      </Text>
                    )}
                  </Flex>

                  <Flex wrap="wrap" align="center" gap={1.5}>
                    <Box
                      as="span"
                      px={2}
                      py={0.5}
                      bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      color={{ base: 'brand.700', _dark: 'brand.300' }}
                      fontSize="11px"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      fontWeight="700"
                      rounded="sm"
                    >
                      Internação #{pedido.internacao?.num_ficha || pedido.internacao_id}
                    </Box>
                    {pedido.atendimento_id && (
                      <Box
                        as="span"
                        px={2}
                        py={0.5}
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        fontSize="11px"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontWeight="700"
                        rounded="sm"
                      >
                        Ficha #{pedido.atendimento?.num_ficha || pedido.atendimento_id}
                      </Box>
                    )}
                    {pedido.prescricao_id && (
                      <Box
                        as="span"
                        px={2}
                        py={0.5}
                        bg={{ base: 'purple.50', _dark: 'rgba(76, 29, 149, 0.3)' }}
                        borderWidth="1px"
                        borderColor={{ base: 'purple.200', _dark: 'purple.800' }}
                        color={{ base: 'purple.700', _dark: 'purple.300' }}
                        fontSize="11px"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontWeight="700"
                        rounded="sm"
                      >
                        Prescrição #{pedido.prescricao_id}
                      </Box>
                    )}
                  </Flex>
                </Flex>
              )}

              {/* Detalhes clínicos quando vinculado apenas a Atendimento */}
              {!pedido.internacao && (pedido.atendimento_id || pedido.atendimento) && (
                <Flex pt={3} borderTopWidth="1px" borderColor={swissBorder} wrap="wrap" align="center" justify="space-between" gap={3} fontSize="xs">
                  <Flex wrap="wrap" align="center" columnGap={5} rowGap={1.5} color={swissFgSecondary}>
                    <Text>
                      Prontuário:{' '}
                      <Box as="strong" fontWeight="600" fontFamily="mono" color={swissFgPrimary} fontVariantNumeric="tabular-nums">
                        {pedido.atendimento?.paciente?.numero_prontuario || 'N/A'}
                      </Box>
                    </Text>
                    {pedido.atendimento?.profissional && (
                      <Text>
                        Profissional:{' '}
                        <Box as="strong" fontWeight="600" color={swissFgPrimary}>
                          {pedido.atendimento.profissional.nome}
                        </Box>
                      </Text>
                    )}
                    {pedido.atendimento?.especialidade && (
                      <Text>
                        Especialidade:{' '}
                        <Box as="strong" fontWeight="600" color={swissFgPrimary}>
                          {pedido.atendimento.especialidade.nome}
                        </Box>
                      </Text>
                    )}
                  </Flex>

                  <Box
                    as="span"
                    px={2}
                    py={0.5}
                    bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.3)' }}
                    borderWidth="1px"
                    borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                    color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                    fontSize="11px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="700"
                    rounded="sm"
                  >
                    Ficha #{pedido.atendimento?.num_ficha || pedido.atendimento?.id || pedido.atendimento_id}
                  </Box>
                </Flex>
              )}

              {/* Observação do pedido (se houver) */}
              {pedido.observacao && (
                <Flex pt={3} borderTopWidth="1px" borderColor={swissBorder} align="flex-start" gap={2.5}>
                  <Box color={swissFgMuted} flexShrink={0} mt={0.5}>
                    <Icon icon="lucide:message-square-text" width={15} height={15} />
                  </Box>
                  <Box fontSize="xs">
                    <Box as="span" fontWeight="600" color={swissFgSecondary}>Observação: </Box>
                    <Box as="span" color={swissFgMuted}>{pedido.observacao}</Box>
                  </Box>
                </Flex>
              )}
            </Stack>

            {/* 2. POSOLOGIA PRESCRITA E CARTA DE LIBERAÇÃO ANTIMICROBIANA */}
            {exibirSecaoPosologia && (
              <Stack
                as="section"
                aria-label="Posologia prescrita"
                p={4}
                rounded="sm"
                bg={swissSubtle}
                borderWidth="1px"
                borderColor={swissBorder}
                gap={3}
              >
                <HStack gap={2.5} pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="sm"
                    bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    color={swissAccent}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:pill" width={14} height={14} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="11px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color={swissFgPrimary}>
                      Posologia Prescrita e Controle Antimicrobiano
                    </Heading>
                    <Text fontSize="11px" color={swissFgMuted}>
                      Orientações de dosagem, frequência e carta de liberação de antimicrobianos
                    </Text>
                  </Box>
                </HStack>

                {listaPosologias.length ? (
                  <Stack as="ul" gap={2.5} listStyleType="none" m={0} p={0}>
                    {listaPosologias.map((posologia, index) => {
                      const itemRelacionado = pedido.itens.find((i) => i.produto_id === posologia.produto_id);
                      const tratamentoId = itemRelacionado?.tratamento_id;
                      const cartaAberta = tratamentoId ? !!cartasAbertas[tratamentoId] : false;

                      return (
                        <Box
                          as="li"
                          key={index}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          p={3.5}
                        >
                          <Flex wrap="wrap" align="center" justify="space-between" gap={2}>
                            <Flex wrap="wrap" align="center" gap={2}>
                              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                                {posologia.produto_nome}
                              </Text>
                              <IndicadoresMedicamento
                                antimicrobiano={!!tratamentoId || itemRelacionado?.produto?.is_antimicrobiano}
                                psicotropico={itemRelacionado?.produto?.is_psicotropico}
                              />
                            </Flex>

                            <Flex wrap="wrap" align="center" gap={1.5} fontSize="11px">
                              <Box as="span" px={2} py={0.5} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder} color={swissFgSecondary} fontFamily="mono">
                                Dose: <strong>{posologia.dosagem || 'Não informada'}</strong>
                              </Box>
                              <Box as="span" px={2} py={0.5} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder} color={swissFgSecondary} fontFamily="mono">
                                Unid.: <strong>{posologia.tipo_dosagem || 'Não informado'}</strong>
                              </Box>
                              <Box
                                as="span"
                                px={2}
                                py={0.5}
                                rounded="sm"
                                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                borderWidth="1px"
                                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                color={{ base: 'brand.700', _dark: 'brand.300' }}
                                fontFamily="mono"
                                fontWeight="700"
                              >
                                Freq.: {posologia.frequencia || 'Não informada'}
                              </Box>

                              {tratamentoId && (
                                <chakra.button
                                  type="button"
                                  aria-expanded={cartaAberta}
                                  onClick={() => toggleCarta(tratamentoId)}
                                  display="inline-flex"
                                  alignItems="center"
                                  gap={1.5}
                                  px={2.5}
                                  py={0.5}
                                  rounded="sm"
                                  fontSize="11px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  borderWidth="1px"
                                  cursor="pointer"
                                  transition="colors 0.15s"
                                  bg={
                                    cartaAberta
                                      ? { base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.5)' }
                                      : { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.25)' }
                                  }
                                  color={
                                    cartaAberta
                                      ? { base: 'amber.900', _dark: 'amber.200' }
                                      : { base: 'amber.800', _dark: 'amber.300' }
                                  }
                                  borderColor={
                                    cartaAberta
                                      ? { base: 'amber.400', _dark: 'amber.600' }
                                      : { base: 'amber.200', _dark: 'rgba(146, 64, 14, 0.6)' }
                                  }
                                >
                                  <Icon icon="lucide:file-check-2" width={13} height={13} />
                                  Carta e liberações
                                  <Icon
                                    icon={cartaAberta ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                                    width={13}
                                    height={13}
                                  />
                                </chakra.button>
                              )}
                            </Flex>
                          </Flex>

                          {posologia.observacoes && (
                            <Text
                              fontSize="xs"
                              color={swissFgMuted}
                              whiteSpace="pre-wrap"
                              wordBreak="break-word"
                              borderTopWidth="1px"
                              borderColor={swissBorder}
                              pt={2}
                              mt={2}
                            >
                              <Box as="span" fontWeight="600" color={swissFgSecondary}>Obs: </Box>
                              {posologia.observacoes}
                            </Text>
                          )}

                          {tratamentoId && cartaAberta && <PainelCartaAntimicrobiano id={tratamentoId} />}
                        </Box>
                      );
                    })}
                  </Stack>
                ) : (
                  <Text fontSize="xs" color={swissFgMuted}>
                    Nenhuma posologia disponível para este pedido.
                  </Text>
                )}
              </Stack>
            )}

            {/* 3. TABELA DE ITENS SOLICITADOS */}
            <Stack gap={3}>
              <Flex wrap="wrap" justify="space-between" align="center" gap={3}>
                <HStack gap={2}>
                  <Heading as="h3" fontSize="11px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgPrimary}>
                    Itens do Pedido
                  </Heading>
                  <Flex
                    as="span"
                    display="inline-flex"
                    align="center"
                    gap={1.5}
                    px={2}
                    py={0.5}
                    rounded="sm"
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    fontSize="10px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="700"
                    bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={swissAccent}
                  >
                    <Box as="span" w={1.5} h={1.5} rounded="full" bg={swissAccent} />
                    {pedido.itens.length} {pedido.itens.length === 1 ? 'item' : 'itens'}
                  </Flex>
                </HStack>

                <HStack
                  gap={4}
                  bg={swissSubtle}
                  px={3.5}
                  py={2}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={swissBorder}
                >
                  <Box textAlign="right">
                    <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color={swissFgMuted}>
                      Total solicitado
                    </Text>
                    <Text fontSize="xs" fontFamily="mono" fontWeight="700" color={swissFgSecondary} fontVariantNumeric="tabular-nums">
                      {formatarMoeda(valorTotalPedido)}
                    </Text>
                  </Box>
                  <Box h={6} w="1px" bg={swissBorder} />
                  <Box textAlign="right">
                    <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color={swissFgMuted}>
                      Total atendido
                    </Text>
                    <Text fontSize="sm" fontFamily="mono" fontWeight="700" color={{ base: 'emerald.600', _dark: 'emerald.400' }} fontVariantNumeric="tabular-nums">
                      {formatarMoeda(valorTotalAtendido)}
                    </Text>
                  </Box>
                </HStack>
              </Flex>

              <Box bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" overflow="hidden">
                <Box overflowX="auto">
                  <Table.Root size="sm">
                    <Table.Header bg={swissSubtle}>
                      <Table.Row borderBottomWidth="1px" borderColor={swissBorder}>
                        <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted}>
                          Produto / Material
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={3} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="center">
                          Status
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={3} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                          Solicitado
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={3} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                          Atendido
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={3} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                          Devolvido
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={3} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                          V. Unit.
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3} fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} textAlign="right">
                          Subtotal
                        </Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {pedido.itens.map((item) => {
                        const valorUnit = item.produto?.valor_unitario || 0;
                        const quantidadeSolicitada = Number(item.quantidade_solicitada || 0);
                        const quantidadeAtendida = Number(item.quantidade_atendida || 0);
                        const quantidadeDevolvida = Number(item.quantidade_devolvida || 0);
                        const atendimentoParcial = quantidadeAtendida > 0 && quantidadeAtendida < quantidadeSolicitada;
                        const valorTotal = quantidadeAtendida * valorUnit;
                        const siglaUnidade =
                          item.produto?.unidade?.sigla || '';

                        const statusItemLabel = atendimentoParcial
                          ? 'Parcial'
                          : item.status === 'ATENDIDO'
                          ? 'Atendido'
                          : item.status === 'CANCELADO'
                          ? 'Cancelado'
                          : 'Pendente';

                        const statusStyle = atendimentoParcial
                          ? {
                              bg: { base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.14)' },
                              color: { base: 'amber.700', _dark: 'amber.300' },
                              borderColor: { base: 'amber.200', _dark: 'rgba(245, 158, 11, 0.3)' },
                            }
                          : item.status === 'ATENDIDO'
                          ? {
                              bg: { base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.14)' },
                              color: { base: 'emerald.700', _dark: 'emerald.300' },
                              borderColor: { base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' },
                            }
                          : item.status === 'CANCELADO'
                          ? {
                              bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' },
                              color: { base: 'rose.700', _dark: 'rose.300' },
                              borderColor: { base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' },
                            }
                          : {
                              bg: { base: 'bg.subtle', _dark: 'bg.subtle' },
                              color: { base: 'fg.muted', _dark: 'fg.muted' },
                              borderColor: { base: 'border.subtle', _dark: 'border.subtle' },
                            };

                        return (
                          <Table.Row
                            key={item.id}
                            borderBottomWidth="1px"
                            borderColor={swissBorder}
                            _hover={{ bg: swissSubtle }}
                          >
                            <Table.Cell px={4} py={3}>
                              <Flex wrap="wrap" align="center" gap={2}>
                                <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                                  {item.produto?.nome}
                                </Text>
                                {siglaUnidade && (
                                  <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                                    ({siglaUnidade})
                                  </Text>
                                )}
                              </Flex>

                              <Flex wrap="wrap" align="center" gap={1.5} mt={1}>
                                {item.dose_solicitada && item.tipo_dosagem && (
                                  <Box
                                    as="span"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontVariantNumeric="tabular-nums"
                                    bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                    color={{ base: 'brand.700', _dark: 'brand.300' }}
                                    borderWidth="1px"
                                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                    px={2}
                                    py={0.5}
                                    rounded="sm"
                                    fontWeight="700"
                                  >
                                    Dose:{' '}
                                    {Number(item.dose_solicitada).toLocaleString('pt-BR', {
                                      maximumFractionDigits: 2,
                                    })}{' '}
                                    {item.tipo_dosagem.nome}
                                  </Box>
                                )}
                                <IndicadoresMedicamento
                                  antimicrobiano={!!item.tratamento_id || item.produto?.is_antimicrobiano}
                                  psicotropico={item.produto?.is_psicotropico}
                                />
                                {item.tratamento_suspenso && (
                                  <Box
                                    as="span"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    color={{ base: 'rose.700', _dark: 'rose.300' }}
                                    bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' }}
                                    borderWidth="1px"
                                    borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                                    px={2}
                                    py={0.5}
                                    rounded="sm"
                                  >
                                    Tratamento suspenso
                                  </Box>
                                )}
                                {item.tratamento_periodo_encerrado && !item.tratamento_suspenso && (
                                  <Box
                                    as="span"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    color={{ base: 'amber.700', _dark: 'amber.300' }}
                                    bg={{ base: 'amber.50', _dark: 'rgba(245, 158, 11, 0.14)' }}
                                    borderWidth="1px"
                                    borderColor={{ base: 'amber.200', _dark: 'rgba(245, 158, 11, 0.3)' }}
                                    px={2}
                                    py={0.5}
                                    rounded="sm"
                                  >
                                    Período de liberação encerrado
                                  </Box>
                                )}
                              </Flex>
                            </Table.Cell>

                            <Table.Cell px={3} py={3} textAlign="center">
                              <Box
                                as="span"
                                display="inline-flex"
                                alignItems="center"
                                px={2}
                                py={0.5}
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                letterSpacing="0.06em"
                                rounded="sm"
                                borderWidth="1px"
                                bg={statusStyle.bg}
                                color={statusStyle.color}
                                borderColor={statusStyle.borderColor}
                              >
                                {statusItemLabel}
                              </Box>
                            </Table.Cell>

                            <Table.Cell px={3} py={3} textAlign="right" fontSize="xs" fontFamily="mono" fontWeight="600" color={swissFgSecondary} fontVariantNumeric="tabular-nums">
                              {quantidadeSolicitada.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            </Table.Cell>

                            <Table.Cell
                              px={3}
                              py={3}
                              textAlign="right"
                              fontSize="xs"
                              fontFamily="mono"
                              fontWeight="700"
                              fontVariantNumeric="tabular-nums"
                              color={
                                atendimentoParcial
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : quantidadeAtendida > 0
                                  ? { base: 'emerald.600', _dark: 'emerald.400' }
                                  : swissFgMuted
                              }
                            >
                              {quantidadeAtendida.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            </Table.Cell>

                            <Table.Cell
                              px={3}
                              py={3}
                              textAlign="right"
                              fontSize="xs"
                              fontFamily="mono"
                              fontWeight={quantidadeDevolvida > 0 ? '700' : 'medium'}
                              fontVariantNumeric="tabular-nums"
                              color={
                                quantidadeDevolvida > 0
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : swissFgMuted
                              }
                            >
                              {quantidadeDevolvida.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            </Table.Cell>

                            <Table.Cell px={3} py={3} textAlign="right" fontSize="xs" fontFamily="mono" color={swissFgMuted} fontWeight="medium" fontVariantNumeric="tabular-nums">
                              {formatarMoeda(valorUnit)}
                            </Table.Cell>

                            <Table.Cell px={4} py={3} textAlign="right" fontSize="xs" fontFamily="mono" fontWeight="700" color={swissFgPrimary} fontVariantNumeric="tabular-nums">
                              {formatarMoeda(valorTotal)}
                            </Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table.Body>
                  </Table.Root>
                </Box>
              </Box>
            </Stack>
          </Stack>
        </Box>

        {/* RODAPÉ EDITORIAL */}
        <Flex
          px={6}
          py={3.5}
          borderTopWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          justify="flex-end"
          align="center"
          gap={2}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            h="36px"
            rounded="sm"
            px={5}
            fontSize="xs"
            fontWeight="600"
            bg={swissSurface}
            borderColor={swissBorder}
            color={swissFgSecondary}
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            onClick={onClose}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
