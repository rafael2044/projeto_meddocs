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
      <Box mt={3} pt={3} borderTopWidth="1px" borderColor="border.subtle">
        <Text role="alert" fontSize="xs" fontWeight="medium" color={{ base: 'red.600', _dark: 'red.400' }}>
          {erro}
        </Text>
      </Box>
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
          rounded="xl"
          bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.4)' }}
          borderWidth="1px"
          borderColor="border.subtle"
          p={3.5}
          gap={2.5}
        >
          <Flex wrap="wrap" align="center" justify="space-between" gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
            <HStack gap={2}>
              <Box color={{ base: '#d97706', _dark: '#fbbf24' }} flexShrink={0}>
                <Icon icon="lucide:shield-check" width={16} height={16} />
              </Box>
              <Text fontWeight="bold" color="fg.primary">
                {dados.nome} · D{dados.dia} de {dados.duracao}
              </Text>
            </HStack>
            <Text fontSize="11px" fontWeight="medium" color="fg.muted">
              Carta original de{' '}
              <Box as="strong" color="fg.secondary">{dados.profissional}</Box> ·{' '}
              {new Date(dados.inicio).toLocaleDateString('pt-BR')}
              {dados.prescricao_origem_id ? ` · Prescrição #${dados.prescricao_origem_id}` : ''}
            </Text>
          </Flex>

          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5}>
            <Box>
              <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Indicação</Text>
              <Text fontWeight="medium" color="fg.primary">{dados.carta.indicacao || 'Não informada'}</Text>
            </Box>
            <Box>
              <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Posologia da Carta</Text>
              <Text fontWeight="medium" color="fg.primary">{posologiaCarta || 'Não informada'}</Text>
            </Box>
            {dados.carta.foco_infeccioso && (
              <Box>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Foco infeccioso</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.foco_infeccioso}</Text>
              </Box>
            )}
            {dados.carta.justificativa && (
              <Box>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Justificativa</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.justificativa}</Text>
              </Box>
            )}
            {dados.carta.informacoes_clinicas && (
              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Informações clínicas</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.informacoes_clinicas}</Text>
              </GridItem>
            )}
            {dados.carta.orientacao_original && (
              <GridItem colSpan={{ base: 1, sm: 2 }}>
                <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Orientações</Text>
                <Text fontWeight="medium" color="fg.primary">{dados.carta.orientacao_original}</Text>
              </GridItem>
            )}
          </Grid>

          {!!dados.carta.culturas?.length && (
            <Box pt={1.5} borderTopWidth="1px" borderColor="border.subtle">
              <Text fontSize="11px" fontWeight="semibold" color="fg.muted" mb={1}>Culturas</Text>
              <Stack as="ul" gap={1} listStyleType="none" m={0} p={0}>
                {dados.carta.culturas.map((cultura, index) => (
                  <Box
                    as="li"
                    key={index}
                    px={2.5}
                    py={1}
                    rounded="lg"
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
              rounded="lg"
              bg={{ base: '#fff1f2', _dark: 'rgba(136, 19, 55, 0.2)' }}
              borderWidth="1px"
              borderColor={{ base: '#fecdd3', _dark: 'rgba(159, 18, 57, 0.5)' }}
              color={{ base: '#be123c', _dark: '#fda4af' }}
              fontWeight="semibold"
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
          rounded="xl"
          bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.4)' }}
          borderWidth="1px"
          borderColor="border.subtle"
          p={3.5}
        >
          <Flex align="center" justify="space-between" gap={2} pb={2} borderBottomWidth="1px" borderColor="border.subtle" mb={2}>
            <HStack as="h4" fontWeight="bold" color="fg.primary" gap={1.5}>
              <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                <Icon icon="lucide:history" width={14} height={14} />
              </Box>
              <Text>Liberações registradas</Text>
            </HStack>
            <Box
              as="span"
              px={2}
              py={0.5}
              rounded="full"
              fontSize="11px"
              fontWeight="semibold"
              bg="bg.muted"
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
                    rounded="lg"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    align="center"
                    justify="space-between"
                    gap={2}
                  >
                    <Box minW={0}>
                      <Text fontWeight="semibold" color="fg.primary" truncate>
                        {Number(liberacao.quantidade).toLocaleString('pt-BR')} unid.
                        {liberacao.lote ? ` · Lote ${liberacao.lote}` : ''}
                      </Text>
                      <Text fontSize="11px" color="fg.muted" truncate>
                        {new Date(liberacao.data).toLocaleString('pt-BR')} · {liberacao.usuario}
                      </Text>
                    </Box>
                    <Box
                      as="span"
                      px={2}
                      py={0.5}
                      rounded="md"
                      bg="bg.subtle"
                      fontSize="11px"
                      fontFamily="mono"
                      fontWeight="semibold"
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
      dot: string;
      label: string;
    }> = {
      [StatusPedido.PENDENTE]: {
        bg: { base: 'rgba(245, 158, 11, 0.1)', _dark: 'rgba(245, 158, 11, 0.15)' },
        color: { base: '#b45309', _dark: '#fcd34d' },
        borderColor: { base: 'rgba(245, 158, 11, 0.2)', _dark: 'rgba(245, 158, 11, 0.3)' },
        dot: '#f59e0b',
        label: 'Pendente',
      },
      [StatusPedido.VALIDADO]: {
        bg: { base: 'rgba(99, 102, 241, 0.1)', _dark: 'rgba(99, 102, 241, 0.18)' },
        color: { base: '#4338ca', _dark: '#a5b4fc' },
        borderColor: { base: 'rgba(99, 102, 241, 0.25)', _dark: 'rgba(99, 102, 241, 0.35)' },
        dot: '#6366f1',
        label: 'Validado pela Farmácia',
      },
      [StatusPedido.PARCIALMENTE_ATENDIDO]: {
        bg: { base: 'rgba(59, 130, 246, 0.1)', _dark: 'color-mix(in srgb, var(--chakra-colors-brand-500) 15%, transparent)' },
        color: { base: '#1d4ed8', _dark: '#93c5fd' },
        borderColor: { base: 'color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)', _dark: 'rgba(59, 130, 246, 0.3)' },
        dot: '#3b82f6',
        label: 'Atendido Parcialmente',
      },
      [StatusPedido.ATENDIDO]: {
        bg: { base: 'rgba(16, 185, 129, 0.1)', _dark: 'rgba(16, 185, 129, 0.15)' },
        color: { base: '#047857', _dark: '#6ee7b7' },
        borderColor: { base: 'rgba(16, 185, 129, 0.2)', _dark: 'rgba(16, 185, 129, 0.3)' },
        dot: '#10b981',
        label: 'Atendido',
      },
      [StatusPedido.CANCELADO]: {
        bg: { base: 'rgba(244, 63, 94, 0.1)', _dark: 'rgba(244, 63, 94, 0.15)' },
        color: { base: '#be123c', _dark: '#fda4af' },
        borderColor: { base: 'rgba(244, 63, 94, 0.2)', _dark: 'rgba(244, 63, 94, 0.3)' },
        dot: '#f43f5e',
        label: 'Cancelado',
      },
    };

    const item = config[status] || {
      bg: { base: '#f1f5f9', _dark: '#1e293b' },
      color: { base: '#334155', _dark: '#cbd5e1' },
      borderColor: { base: '#e2e8f0', _dark: '#334155' },
      dot: '#94a3b8',
      label: status,
    };

    return (
      <Flex
        as="span"
        display="inline-flex"
        align="center"
        gap={1.5}
        px={2.5}
        py={0.5}
        fontSize="xs"
        fontWeight="semibold"
        rounded="full"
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
    const valorUnit = item.produto?.valor_dispensacao || item.produto?.valor_unitario || 0;
    return acc + item.quantidade_solicitada * valorUnit;
  }, 0);

  const valorTotalAtendido = pedido.itens.reduce((acc, item) => {
    const valorUnit = item.produto?.valor_dispensacao || item.produto?.valor_unitario || 0;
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

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={100}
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
        maxW="4xl"
        maxH="90vh"
        overflow="hidden"
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* CABEÇALHO DO MODAL */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          gap={4}
          flexShrink={0}
        >
          <HStack gap={3} minW={0}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:clipboard-list" width={20} height={20} />
            </Flex>
            <Box minW={0}>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Detalhes do Pedido
                </Heading>
                <Box
                  as="span"
                  px={2}
                  py={0.5}
                  rounded="md"
                  bg="bg.muted"
                  fontSize="xs"
                  fontFamily="mono"
                  fontWeight="semibold"
                  color="fg.secondary"
                >
                  {pedido.codigo_pedido}
                </Box>
                {renderBadgeStatus(pedido.status)}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Solicitado em {new Date(pedido.criado_em).toLocaleString('pt-BR')} por{' '}
                <Box as="strong" fontWeight="semibold" color="fg.secondary">
                  {pedido.usuario?.nome || 'N/A'}
                </Box>
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            flexShrink={0}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* CORPO DO MODAL */}
        <Box flex="1" overflowY="auto" p={6}>
          <Stack gap={5}>
            {/* 1. RESUMO DE ORIGEM, DESTINO E VÍNCULO */}
            <Stack
              as="section"
              p={5}
              rounded="2xl"
              bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.3)' }}
              borderWidth="1px"
              borderColor="border.subtle"
              gap={4}
            >
              <Grid templateColumns={{ base: '1fr', md: 'repeat(11, 1fr)' }} gap={3} alignItems="center">
                {/* Origem */}
                <GridItem colSpan={{ base: 1, md: 5 }}>
                  <HStack bg="bg.surface" p={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" gap={3}>
                    <Flex w={9} h={9} rounded="xl" bg="bg.subtle" color="fg.secondary" align="center" justify="center" flexShrink={0}>
                      <Icon icon="lucide:warehouse" width={16} height={16} />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                        Origem da Dispensação
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                        {origem}
                      </Text>
                    </Box>
                  </HStack>
                </GridItem>

                {/* Seta central */}
                <GridItem colSpan={{ base: 1, md: 1 }}>
                  <Flex align="center" justify="center">
                    <Flex
                      w={8}
                      h={8}
                      rounded="full"
                      bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      align="center"
                      justify="center"
                    >
                      <Box transform={{ base: 'rotate(90deg)', md: 'none' }}>
                        <Icon icon="lucide:arrow-right" width={16} height={16} />
                      </Box>
                    </Flex>
                  </Flex>
                </GridItem>

                {/* Destino */}
                <GridItem colSpan={{ base: 1, md: 5 }}>
                  <HStack bg="bg.surface" p={3.5} rounded="xl" borderWidth="1px" borderColor="border.subtle" gap={3}>
                    <Flex
                      w={9}
                      h={9}
                      rounded="xl"
                      bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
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
                        width={16}
                        height={16}
                      />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                        Destino {subtituloDestino ? `(${subtituloDestino})` : ''}
                      </Text>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                        {destino}
                      </Text>
                    </Box>
                  </HStack>
                </GridItem>
              </Grid>

              {/* Detalhes clínicos quando vinculado a Internação */}
              {pedido.internacao && (
                <Flex pt={3} borderTopWidth="1px" borderColor="border.subtle" wrap="wrap" align="center" justify="space-between" gap={3} fontSize="xs">
                  <Flex wrap="wrap" align="center" columnGap={5} rowGap={1.5} color="fg.secondary">
                    <Text>
                      Prontuário:{' '}
                      <Box as="strong" fontWeight="semibold" color="fg.primary" fontVariantNumeric="tabular-nums">
                        {pedido.internacao.paciente?.numero_prontuario || 'N/A'}
                      </Box>
                    </Text>
                    <Text>
                      Leito:{' '}
                      <Box as="strong" fontWeight="semibold" color="fg.primary">
                        {pedido.internacao.leito?.numero || 'N/A'} • {pedido.internacao.setor?.nome || 'N/A'}
                      </Box>
                    </Text>
                    {pedido.prescricao?.profissional && (
                      <Text>
                        Prescrito por:{' '}
                        <Box as="strong" fontWeight="semibold" color="fg.primary">
                          {pedido.prescricao.profissional.nome}
                        </Box>
                      </Text>
                    )}
                    {!pedido.prescricao?.profissional && pedido.atendimento?.profissional && (
                      <Text>
                        Profissional:{' '}
                        <Box as="strong" fontWeight="semibold" color="fg.primary">
                          {pedido.atendimento.profissional.nome}
                        </Box>
                      </Text>
                    )}
                  </Flex>

                  <Flex wrap="wrap" align="center" gap={1.5}>
                    <Box
                      as="span"
                      px={2.5}
                      py={0.5}
                      bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                      color={{ base: 'brand.700', _dark: 'brand.300' }}
                      fontSize="xs"
                      fontWeight="semibold"
                      rounded="md"
                    >
                      Internação #{pedido.internacao?.num_ficha || pedido.internacao_id}
                    </Box>
                    {pedido.atendimento_id && (
                      <Box as="span" px={2.5} py={0.5} bg="bg.muted" color="fg.secondary" fontSize="xs" fontWeight="semibold" rounded="md">
                        Ficha #{pedido.atendimento?.num_ficha || pedido.atendimento_id}
                      </Box>
                    )}
                    {pedido.prescricao_id && (
                      <Box
                        as="span"
                        px={2.5}
                        py={0.5}
                        bg={{ base: '#ede9fe', _dark: 'rgba(76, 29, 149, 0.3)' }}
                        color={{ base: '#6d28d9', _dark: '#c4b5fd' }}
                        fontSize="xs"
                        fontWeight="semibold"
                        rounded="md"
                      >
                        Prescrição #{pedido.prescricao_id}
                      </Box>
                    )}
                  </Flex>
                </Flex>
              )}

              {/* Detalhes clínicos quando vinculado apenas a Atendimento */}
              {!pedido.internacao && (pedido.atendimento_id || pedido.atendimento) && (
                <Flex pt={3} borderTopWidth="1px" borderColor="border.subtle" wrap="wrap" align="center" justify="space-between" gap={3} fontSize="xs">
                  <Flex wrap="wrap" align="center" columnGap={5} rowGap={1.5} color="fg.secondary">
                    <Text>
                      Prontuário:{' '}
                      <Box as="strong" fontWeight="semibold" color="fg.primary" fontVariantNumeric="tabular-nums">
                        {pedido.atendimento?.paciente?.numero_prontuario || 'N/A'}
                      </Box>
                    </Text>
                    {pedido.atendimento?.profissional && (
                      <Text>
                        Profissional:{' '}
                        <Box as="strong" fontWeight="semibold" color="fg.primary">
                          {pedido.atendimento.profissional.nome}
                        </Box>
                      </Text>
                    )}
                    {pedido.atendimento?.especialidade && (
                      <Text>
                        Especialidade:{' '}
                        <Box as="strong" fontWeight="semibold" color="fg.primary">
                          {pedido.atendimento.especialidade.nome}
                        </Box>
                      </Text>
                    )}
                  </Flex>

                  <Box
                    as="span"
                    px={2.5}
                    py={0.5}
                    bg={{ base: '#d1fae5', _dark: 'rgba(6, 78, 59, 0.3)' }}
                    color={{ base: '#047857', _dark: '#6ee7b7' }}
                    fontSize="xs"
                    fontWeight="semibold"
                    rounded="md"
                  >
                    Ficha #{pedido.atendimento?.num_ficha || pedido.atendimento?.id || pedido.atendimento_id}
                  </Box>
                </Flex>
              )}

              {/* Observação do pedido (se houver) */}
              {pedido.observacao && (
                <Flex pt={3} borderTopWidth="1px" borderColor="border.subtle" align="flex-start" gap={2.5}>
                  <Box color="fg.muted" flexShrink={0} mt={0.5}>
                    <Icon icon="lucide:message-square-text" width={16} height={16} />
                  </Box>
                  <Box fontSize="xs">
                    <Box as="span" fontWeight="semibold" color="fg.secondary">Observação: </Box>
                    <Box as="span" color="fg.muted">{pedido.observacao}</Box>
                  </Box>
                </Flex>
              )}
            </Stack>

            {/* 2. POSOLOGIA PRESCRITA E CARTA DE LIBERAÇÃO ANTIMICROBIANA */}
            {exibirSecaoPosologia && (
              <Stack
                as="section"
                aria-label="Posologia prescrita"
                p={5}
                rounded="2xl"
                bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                gap={3}
              >
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:pill" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Posologia Prescrita e Controle Antimicrobiano
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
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
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          p={3.5}
                        >
                          <Flex wrap="wrap" align="center" justify="space-between" gap={2}>
                            <Flex wrap="wrap" align="center" gap={2}>
                              <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                                {posologia.produto_nome}
                              </Text>
                              <IndicadoresMedicamento
                                antimicrobiano={!!tratamentoId || itemRelacionado?.produto?.is_antimicrobiano}
                                psicotropico={itemRelacionado?.produto?.is_psicotropico}
                              />
                            </Flex>

                            <Flex wrap="wrap" align="center" gap={1.5} fontSize="xs">
                              <Box as="span" px={2} py={0.5} rounded="md" bg="bg.subtle" color="fg.secondary" fontWeight="medium">
                                Dose: <strong>{posologia.dosagem || 'Não informada'}</strong>
                              </Box>
                              <Box as="span" px={2} py={0.5} rounded="md" bg="bg.subtle" color="fg.secondary" fontWeight="medium">
                                Unid.: <strong>{posologia.tipo_dosagem || 'Não informado'}</strong>
                              </Box>
                              <Box
                                as="span"
                                px={2}
                                py={0.5}
                                rounded="md"
                                bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                color={{ base: 'brand.700', _dark: 'brand.300' }}
                                fontWeight="semibold"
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
                                  rounded="md"
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  borderWidth="1px"
                                  cursor="pointer"
                                  transition="colors 0.15s"
                                  bg={
                                    cartaAberta
                                      ? { base: '#fef3c7', _dark: 'rgba(120, 53, 15, 0.5)' }
                                      : { base: '#fffbeb', _dark: 'rgba(120, 53, 15, 0.25)' }
                                  }
                                  color={
                                    cartaAberta
                                      ? { base: '#78350f', _dark: '#fde68a' }
                                      : { base: '#92400e', _dark: '#fcd34d' }
                                  }
                                  borderColor={
                                    cartaAberta
                                      ? { base: '#fcd34d', _dark: '#b45309' }
                                      : { base: '#fde68a', _dark: 'rgba(146, 64, 14, 0.6)' }
                                  }
                                >
                                  <Icon icon="lucide:file-check-2" width={14} height={14} />
                                  Carta e liberações
                                  <Icon
                                    icon={cartaAberta ? 'lucide:chevron-up' : 'lucide:chevron-down'}
                                    width={14}
                                    height={14}
                                  />
                                </chakra.button>
                              )}
                            </Flex>
                          </Flex>

                          {posologia.observacoes && (
                            <Text
                              fontSize="xs"
                              color="fg.muted"
                              whiteSpace="pre-wrap"
                              wordBreak="break-word"
                              borderTopWidth="1px"
                              borderColor="border.subtle"
                              pt={2}
                              mt={2}
                            >
                              <Box as="span" fontWeight="semibold" color="fg.secondary">Obs: </Box>
                              {posologia.observacoes}
                            </Text>
                          )}

                          {tratamentoId && cartaAberta && <PainelCartaAntimicrobiano id={tratamentoId} />}
                        </Box>
                      );
                    })}
                  </Stack>
                ) : (
                  <Text fontSize="xs" color="fg.muted">
                    Nenhuma posologia disponível para este pedido.
                  </Text>
                )}
              </Stack>
            )}

            {/* 3. TABELA DE ITENS SOLICITADOS */}
            <Stack gap={3}>
              <Flex wrap="wrap" justify="space-between" align="center" gap={3}>
                <HStack gap={2}>
                  <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                    Itens do Pedido
                  </Heading>
                  <Flex
                    as="span"
                    display="inline-flex"
                    align="center"
                    gap={1.5}
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                  >
                    <Box as="span" w={1.5} h={1.5} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                    {pedido.itens.length} {pedido.itens.length === 1 ? 'item' : 'itens'}
                  </Flex>
                </HStack>

                <HStack
                  gap={4}
                  bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.4)' }}
                  px={3.5}
                  py={2}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Box textAlign="right">
                    <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                      Total solicitado
                    </Text>
                    <Text fontSize="xs" fontWeight="bold" color="fg.secondary" fontVariantNumeric="tabular-nums">
                      {formatarMoeda(valorTotalPedido)}
                    </Text>
                  </Box>
                  <Box h={6} w="1px" bg="border.subtle" />
                  <Box textAlign="right">
                    <Text fontSize="11px" fontWeight="medium" color="fg.muted">
                      Total atendido
                    </Text>
                    <Text fontSize="sm" fontWeight="bold" color={{ base: '#059669', _dark: '#34d399' }} fontVariantNumeric="tabular-nums">
                      {formatarMoeda(valorTotalAtendido)}
                    </Text>
                  </Box>
                </HStack>
              </Flex>

              <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" overflow="hidden" shadow="xs">
                <Box overflowX="auto">
                  <Table.Root size="sm">
                    <Table.Header bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.9)' }}>
                      <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                        <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                          Produto / Material
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="center">
                          Status
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                          Solicitado
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                          Atendido
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                          Devolvido
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={4} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                          V. Unit.
                        </Table.ColumnHeader>
                        <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                          Subtotal
                        </Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {pedido.itens.map((item) => {
                        const valorUnit = item.produto?.valor_dispensacao || item.produto?.valor_unitario || 0;
                        const quantidadeSolicitada = Number(item.quantidade_solicitada || 0);
                        const quantidadeAtendida = Number(item.quantidade_atendida || 0);
                        const quantidadeDevolvida = Number(item.quantidade_devolvida || 0);
                        const atendimentoParcial = quantidadeAtendida > 0 && quantidadeAtendida < quantidadeSolicitada;
                        const valorTotal = quantidadeAtendida * valorUnit;
                        const siglaUnidade =
                          item.produto?.unidade_dispensacao?.sigla || item.produto?.unidade?.sigla || '';

                        const statusItemLabel = atendimentoParcial
                          ? 'Parcial'
                          : item.status === 'ATENDIDO'
                          ? 'Atendido'
                          : item.status === 'CANCELADO'
                          ? 'Cancelado'
                          : 'Pendente';

                        const statusStyle = atendimentoParcial
                          ? {
                              bg: { base: 'rgba(245, 158, 11, 0.1)', _dark: 'rgba(245, 158, 11, 0.15)' },
                              color: { base: '#b45309', _dark: '#fcd34d' },
                              borderColor: { base: 'rgba(245, 158, 11, 0.2)', _dark: 'rgba(245, 158, 11, 0.3)' },
                            }
                          : item.status === 'ATENDIDO'
                          ? {
                              bg: { base: 'rgba(16, 185, 129, 0.1)', _dark: 'rgba(16, 185, 129, 0.15)' },
                              color: { base: '#047857', _dark: '#6ee7b7' },
                              borderColor: { base: 'rgba(16, 185, 129, 0.2)', _dark: 'rgba(16, 185, 129, 0.3)' },
                            }
                          : item.status === 'CANCELADO'
                          ? {
                              bg: { base: 'rgba(244, 63, 94, 0.1)', _dark: 'rgba(244, 63, 94, 0.15)' },
                              color: { base: '#be123c', _dark: '#fda4af' },
                              borderColor: { base: 'rgba(244, 63, 94, 0.2)', _dark: 'rgba(244, 63, 94, 0.3)' },
                            }
                          : {
                              bg: { base: '#f1f5f9', _dark: '#1e293b' },
                              color: { base: '#475569', _dark: '#94a3b8' },
                              borderColor: { base: '#e2e8f0', _dark: '#334155' },
                            };

                        return (
                          <Table.Row
                            key={item.id}
                            borderBottomWidth="1px"
                            borderColor="border.subtle"
                            _hover={{ bg: { base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                          >
                            <Table.Cell px={5} py={3.5}>
                              <Flex wrap="wrap" align="center" gap={2}>
                                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                                  {item.produto?.nome}
                                </Text>
                                {siglaUnidade && (
                                  <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                                    ({siglaUnidade})
                                  </Text>
                                )}
                              </Flex>

                              <Flex wrap="wrap" align="center" gap={1.5} mt={1}>
                                {item.dose_solicitada && item.tipo_dosagem && (
                                  <Box
                                    as="span"
                                    fontSize="11px"
                                    bg={{ base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                    color={{ base: 'brand.700', _dark: 'brand.300' }}
                                    borderWidth="1px"
                                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                    px={2}
                                    py={0.5}
                                    rounded="md"
                                    fontWeight="semibold"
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
                                    fontSize="11px"
                                    fontWeight="semibold"
                                    color={{ base: '#be123c', _dark: '#fda4af' }}
                                    bg={{ base: '#fff1f2', _dark: 'rgba(136, 19, 55, 0.3)' }}
                                    px={2}
                                    py={0.5}
                                    rounded="md"
                                  >
                                    Tratamento suspenso
                                  </Box>
                                )}
                                {item.tratamento_periodo_encerrado && !item.tratamento_suspenso && (
                                  <Box
                                    as="span"
                                    fontSize="11px"
                                    fontWeight="semibold"
                                    color={{ base: '#b45309', _dark: '#fcd34d' }}
                                    bg={{ base: '#fffbeb', _dark: 'rgba(120, 53, 15, 0.3)' }}
                                    px={2}
                                    py={0.5}
                                    rounded="md"
                                  >
                                    Período de liberação encerrado
                                  </Box>
                                )}
                              </Flex>
                            </Table.Cell>

                            <Table.Cell px={4} py={3.5} textAlign="center">
                              <Box
                                as="span"
                                display="inline-flex"
                                alignItems="center"
                                px={2.5}
                                py={0.5}
                                fontSize="xs"
                                fontWeight="semibold"
                                rounded="full"
                                borderWidth="1px"
                                bg={statusStyle.bg}
                                color={statusStyle.color}
                                borderColor={statusStyle.borderColor}
                              >
                                {statusItemLabel}
                              </Box>
                            </Table.Cell>

                            <Table.Cell px={4} py={3.5} textAlign="right" fontSize="sm" fontWeight="semibold" color="fg.secondary" fontVariantNumeric="tabular-nums">
                              {quantidadeSolicitada.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            </Table.Cell>

                            <Table.Cell
                              px={4}
                              py={3.5}
                              textAlign="right"
                              fontSize="sm"
                              fontWeight="bold"
                              fontVariantNumeric="tabular-nums"
                              color={
                                atendimentoParcial
                                  ? { base: '#d97706', _dark: '#fbbf24' }
                                  : quantidadeAtendida > 0
                                  ? { base: '#059669', _dark: '#34d399' }
                                  : 'fg.muted'
                              }
                            >
                              {quantidadeAtendida.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            </Table.Cell>

                            <Table.Cell
                              px={4}
                              py={3.5}
                              textAlign="right"
                              fontSize="sm"
                              fontWeight={quantidadeDevolvida > 0 ? 'bold' : 'medium'}
                              fontVariantNumeric="tabular-nums"
                              color={
                                quantidadeDevolvida > 0
                                  ? { base: '#d97706', _dark: '#fbbf24' }
                                  : 'fg.muted'
                              }
                            >
                              {quantidadeDevolvida.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                            </Table.Cell>

                            <Table.Cell px={4} py={3.5} textAlign="right" fontSize="xs" color="fg.muted" fontWeight="medium" fontVariantNumeric="tabular-nums">
                              {formatarMoeda(valorUnit)}
                            </Table.Cell>

                            <Table.Cell px={5} py={3.5} textAlign="right" fontSize="sm" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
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

        {/* RODAPÉ DO MODAL */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            size="sm"
            rounded="xl"
            px={5}
            fontSize="xs"
            fontWeight="semibold"
            bg={{ base: '#0f172a', _dark: '#f1f5f9' }}
            color={{ base: 'white', _dark: '#0f172a' }}
            _hover={{ bg: { base: '#1e293b', _dark: 'white' } }}
            onClick={onClose}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
