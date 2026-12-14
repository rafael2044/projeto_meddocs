'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Table,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort, sortClientRows } from '@/components/SortableColumnHeader';
import { DispensarPrescricaoModal } from '@/components/farmacia/DispensarPrescricaoModal';
import {
  dispensacaoPrescricaoService as service,
  type PrescricaoDetalheDispensacao,
  type PrescricaoParaDispensacao,
  type StatusDispensacaoFiltro,
} from '@/services/dispensacaoPrescricaoService';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import type { PedidoEstoque } from '@/types/estoque/estoque';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

const PedidoEstoqueBaixaModal = dynamic(() =>
  import('@/components/pedido/PedidoEstoqueBaixaModal').then((m) => m.PedidoEstoqueBaixaModal),
);
const EspelhoPedidoEstoqueModal = dynamic(() =>
  import('@/components/pedido/EspelhoPedidoEstoqueModal').then((m) => m.EspelhoPedidoEstoqueModal),
);
const PedidoEstoqueViewModal = dynamic(() =>
  import('@/components/pedido/PedidoEstoqueViewModal').then((m) => m.PedidoEstoqueViewModal),
);
const DevolucaoDispensacaoModal = dynamic(() =>
  import('@/components/farmacia/DevolucaoDispensacaoModal').then((m) => m.DevolucaoDispensacaoModal),
);

const LIMITE = 20;
const COLUNAS = ['Paciente', 'Médico / Tipo', 'Vigência', 'Itens', 'Status', 'Pedido Gerado', 'Ações'];

function formatarDataHora(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
}

function StatusFluxoBadge({ presc }: { presc: PrescricaoParaDispensacao }) {
  const pedidoStatus = presc.pedido_gerado?.status;

  if (presc.dispensacao_status === 'PENDENTE') {
    return (
      <HStack display="inline-flex" align="center" gap={1.5}>
        <Box as="span" h={1.5} w={1.5} rounded="full" bg="#f59e0b" flexShrink={0} />
        <Text
          as="span"
          fontSize="11px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.06em"
          color={{ base: 'amber.700', _dark: 'amber.400' }}
        >
          AGUARDANDO TRIAGEM
        </Text>
      </HStack>
    );
  }

  if (pedidoStatus === 'VALIDADO') {
    return (
      <HStack display="inline-flex" align="center" gap={1.5}>
        <Box as="span" h={1.5} w={1.5} rounded="full" bg="#6366f1" flexShrink={0} />
        <Text
          as="span"
          fontSize="11px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.06em"
          color={{ base: 'indigo.700', _dark: 'indigo.400' }}
        >
          VALIDADO
        </Text>
      </HStack>
    );
  }

  if (pedidoStatus === 'PARCIALMENTE_ATENDIDO') {
    return (
      <HStack display="inline-flex" align="center" gap={1.5}>
        <Box as="span" h={1.5} w={1.5} rounded="full" bg="#3b82f6" flexShrink={0} />
        <Text
          as="span"
          fontSize="11px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.06em"
          color={{ base: 'brand.700', _dark: 'brand.400' }}
        >
          PARCIAL
        </Text>
      </HStack>
    );
  }

  if (pedidoStatus === 'ATENDIDO') {
    return (
      <HStack display="inline-flex" align="center" gap={1.5}>
        <Box as="span" h={1.5} w={1.5} rounded="full" bg="#10b981" flexShrink={0} />
        <Text
          as="span"
          fontSize="11px"
          fontFamily="mono"
          fontWeight="700"
          letterSpacing="0.06em"
          color={{ base: 'emerald.700', _dark: 'emerald.400' }}
        >
          DISPENSADO
        </Text>
      </HStack>
    );
  }

  return (
    <HStack display="inline-flex" align="center" gap={1.5}>
      <Box as="span" h={1.5} w={1.5} rounded="full" bg="fg.muted" flexShrink={0} />
      <Text
        as="span"
        fontSize="11px"
        fontFamily="mono"
        fontWeight="700"
        letterSpacing="0.06em"
        color="fg.secondary"
      >
        TRIADA (SEM PEDIDO)
      </Text>
    </HStack>
  );
}

export default function DispensacaoPage() {
  return (
    <ProtectedRoute permission="dispensacao:pagina">
      <DispensacaoPrescricoes />
    </ProtectedRoute>
  );
}

function DispensacaoPrescricoes() {
  const [pacienteInput, setPacienteInput] = useState('');
  const [filtroPaciente, setFiltroPaciente] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<StatusDispensacaoFiltro>('EM_ABERTO');
  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);

  const [resultado, setResultado] = useState<PaginatedResponse<PrescricaoParaDispensacao>>();
  const { ordering, toggleSort } = useTableSort();
  const dadosOrdenados = useMemo(
    () => sortClientRows(resultado?.dados ?? [], ordering),
    [resultado?.dados, ordering],
  );
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [abrindoId, setAbrindoId] = useState<number | null>(null);
  const [modalTriagem, setModalTriagem] = useState<{
    detalhe: PrescricaoDetalheDispensacao;
    somenteLeitura: boolean;
  } | null>(null);

  const [abrindoBaixaId, setAbrindoBaixaId] = useState<number | null>(null);
  const [pedidoParaBaixa, setPedidoParaBaixa] = useState<PedidoEstoque | null>(null);
  const [pedidoParaImprimir, setPedidoParaImprimir] = useState<PedidoEstoque | null>(null);
  const [pedidoParaVisualizar, setPedidoParaVisualizar] = useState<PedidoEstoque | null>(null);
  const [devolucaoModal, setDevolucaoModal] = useState<{
    pedidoId: number;
    codigoPedido: string;
    pacienteNome: string;
    prescricaoId: number;
  } | null>(null);

  useEffect(() => {
    let ignorar = false;
    setCarregando(true);
    setErro('');

    service
      .listar((pagina - 1) * LIMITE, LIMITE, statusFiltro, filtroPaciente)
      .then((dados) => {
        if (ignorar) return;
        setResultado(dados);
        const ultimaPagina = Math.max(1, dados.total_paginas);
        if (pagina > ultimaPagina) setPagina(ultimaPagina);
      })
      .catch((error) => {
        if (!ignorar) {
          setErro(getApiErrorMessage(error, 'Não foi possível carregar as prescrições para dispensação.'));
        }
      })
      .finally(() => {
        if (!ignorar) setCarregando(false);
      });

    return () => {
      ignorar = true;
    };
  }, [filtroPaciente, statusFiltro, pagina, revisao]);

  const abrirModalTriagem = async (prescricaoId: number, somenteLeitura: boolean) => {
    if (abrindoId !== null) return;
    setAbrindoId(prescricaoId);
    try {
      const detalhe = await service.obterDetalhe(prescricaoId);
      setModalTriagem({ detalhe, somenteLeitura });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar os itens da prescrição.'));
    } finally {
      setAbrindoId(null);
    }
  };

  const abrirModalDispensacao = async (pedidoId: number) => {
    if (abrindoBaixaId !== null) return;
    setAbrindoBaixaId(pedidoId);
    try {
      const pedidoCompleto = await pedidoEstoqueService.getById(pedidoId, true);
      setPedidoParaBaixa(pedidoCompleto);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar o pedido para dispensação.'));
    } finally {
      setAbrindoBaixaId(null);
    }
  };

  const abrirSegundaVia = async (pedidoId: number) => {
    if (abrindoBaixaId !== null) return;
    setAbrindoBaixaId(pedidoId);
    try {
      const pedidoCompleto = await pedidoEstoqueService.getById(pedidoId, true);
      setPedidoParaImprimir(pedidoCompleto);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar a 2ª via do pedido.'));
    } finally {
      setAbrindoBaixaId(null);
    }
  };

  const abrirVisualizarPedido = async (pedidoId: number) => {
    if (abrindoBaixaId !== null) return;
    setAbrindoBaixaId(pedidoId);
    try {
      const pedidoCompleto = await pedidoEstoqueService.getById(pedidoId, true);
      setPedidoParaVisualizar(pedidoCompleto);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar os detalhes do pedido.'));
    } finally {
      setAbrindoBaixaId(null);
    }
  };

  const resumoPagina = useMemo(() => {
    const lista = resultado?.dados ?? [];
    const triagem = lista.filter((p) => p.dispensacao_status === 'PENDENTE').length;
    const validados = lista.filter(
      (p) =>
        p.pedido_gerado?.status === 'VALIDADO' ||
        p.pedido_gerado?.status === 'PARCIALMENTE_ATENDIDO',
    ).length;
    const dispensados = lista.filter((p) => p.pedido_gerado?.status === 'ATENDIDO').length;
    return { triagem, validados, dispensados };
  }, [resultado?.dados]);

  const kpis: { id: StatusDispensacaoFiltro; label: string; valor: number; nota: string }[] = [
    { id: 'EM_ABERTO', label: '01 / EM ABERTO', valor: resultado?.total ?? 0, nota: 'Total no filtro atual' },
    { id: 'PENDENTE', label: '02 / TRIAGEM', valor: resumoPagina.triagem, nota: 'Aguardando triagem (página)' },
    { id: 'VALIDADO', label: '03 / VALIDADOS', valor: resumoPagina.validados, nota: 'Aguardando baixa (página)' },
    { id: 'ATENDIDO', label: '04 / DISPENSADOS', valor: resumoPagina.dispensados, nota: 'Concluídos (página)' },
  ];

  const temFiltros = Boolean(pacienteInput || filtroPaciente || statusFiltro !== 'EM_ABERTO');

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissActiveBg = { base: 'brand.50/70', _dark: 'brand.950/35' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <Flex
      direction="column"
      h="calc(100vh - 5.5rem)"
      minH={0}
      bg={swissSurface}
      color={swissFgPrimary}
      borderWidth="1px"
      borderColor={swissBorder}
      rounded="md"
      overflow="hidden"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      {/* Cabeçalho Editorial */}
      <Flex
        as="header"
        px={{ base: 5, md: 7 }}
        py={{ base: 4, md: 5 }}
        borderBottomWidth="1px"
        borderColor={swissBorder}
        direction={{ base: 'column', lg: 'row' }}
        justify="space-between"
        align={{ base: 'flex-start', lg: 'flex-end' }}
        gap={4}
        flexShrink={0}
      >
        <Box>
          <Text
            fontSize="10px"
            fontWeight="700"
            letterSpacing="0.18em"
            textTransform="uppercase"
            color={swissAccent}
            mb={1}
          >
            FARMÁCIA CLÍNICA • MEDDOCS
          </Text>
          <Heading
            as="h1"
            fontSize={{ base: '2xl', md: '3xl' }}
            fontWeight="700"
            letterSpacing="-0.03em"
            lineHeight="1.1"
            color={swissFgPrimary}
            style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
          >
            Dispensação de Prescrições
          </Heading>
        </Box>

        <HStack gap={2}>
          <Text fontSize="xs" color={swissFgMuted} display={{ base: 'none', xl: 'block' }}>
            Triagem farmacêutica das prescrições e dispensação com seleção de lotes
          </Text>
        </HStack>
      </Flex>

      {/* Faixa de Métricas em Grade 1px */}
      <SimpleGrid columns={{ base: 2, md: 4 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
        {kpis.map((m, idx) => {
          const active = statusFiltro === m.id;
          return (
            <chakra.button
              key={m.id}
              type="button"
              onClick={() => {
                setStatusFiltro(m.id);
                setPagina(1);
              }}
              textAlign="left"
              px={{ base: 4, md: 6 }}
              py={3.5}
              bg={active ? swissActiveBg : 'transparent'}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
              borderColor={swissBorder}
              position="relative"
              cursor="pointer"
              transition="background-color 0.15s ease"
              _hover={{ bg: active ? swissActiveBg : swissHover }}
            >
              {active && <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />}
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                color={active ? swissAccent : swissFgMuted}
              >
                {m.label}
              </Text>
              <Text
                fontSize="2xl"
                fontWeight="700"
                color={swissFgPrimary}
                mt={0.5}
                fontVariantNumeric="tabular-nums"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
              >
                {String(m.valor).padStart(2, '0')}
              </Text>
              <Text fontSize="11px" color={swissFgMuted}>
                {m.nota}
              </Text>
            </chakra.button>
          );
        })}
      </SimpleGrid>

      {/* Barra de Busca e Filtros Minimalista */}
      <Flex
        px={{ base: 5, md: 7 }}
        py={3}
        borderBottomWidth="1px"
        borderColor={swissBorder}
        bg={swissSubtle}
        align={{ base: 'stretch', xl: 'flex-end' }}
        justify="space-between"
        gap={3}
        flexWrap="wrap"
        flexShrink={0}
      >
        <chakra.form
          onSubmit={(e) => {
            e.preventDefault();
            setPagina(1);
            setFiltroPaciente(pacienteInput.trim());
          }}
          display="flex"
          flexWrap="wrap"
          alignItems="flex-end"
          gap={2.5}
          flex={1}
        >
          <Box minW={{ base: 'full', sm: '240px' }} flex={1} maxW="420px">
            <Text
              as="label"
              display="block"
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.08em"
              textTransform="uppercase"
              color={swissFgMuted}
              mb={1}
            >
              Paciente
            </Text>
            <Box position="relative">
              <Box
                pointerEvents="none"
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                zIndex={1}
                display="inline-flex"
              >
                <Icon icon="lucide:user" width={14} height={14} />
              </Box>
              <Input
                value={pacienteInput}
                onChange={(e) => setPacienteInput(e.target.value)}
                maxLength={150}
                placeholder="Filtrar por nome do paciente..."
                h="36px"
                pl={9}
                pr={3}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
            </Box>
          </Box>

          <Box w={{ base: 'full', sm: '260px' }}>
            <Text
              as="label"
              display="block"
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.08em"
              textTransform="uppercase"
              color={swissFgMuted}
              mb={1}
            >
              Status
            </Text>
            {(() => {
              const _col1 = createListCollection({
                items: [
                  { value: 'EM_ABERTO', label: 'Em aberto (Triagem e Dispensação)' },
                  { value: 'PENDENTE', label: 'Aguardando Triagem' },
                  { value: 'VALIDADO', label: 'Validados (Aguardando Dispensação)' },
                  { value: 'ATENDIDO', label: 'Dispensados / Concluídos' },
                  { value: 'TODOS', label: 'Todos' },
                ],
              });
              return (
                <Select.Root
                  collection={_col1}
                  value={String(statusFiltro ?? '') !== '' ? [String(statusFiltro)] : []}
                  onValueChange={(details) => {
                    setStatusFiltro((details.value[0] ?? '') as StatusDispensacaoFiltro);
                    setPagina(1);
                  }}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="36px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="xs" color={swissFgPrimary}>
                      <Select.ValueText placeholder="Selecione..." truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col1.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={1.5} fontSize="xs" cursor="pointer" _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}>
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

          <HStack gap={2}>
            <Button
              type="submit"
              size="xs"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontWeight="600"
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
            >
              <Icon icon="lucide:search" width={14} height={14} />
              Buscar
            </Button>

            {temFiltros && (
              <IconButton
                type="button"
                aria-label="Limpar filtros"
                title="Limpar filtros"
                onClick={() => {
                  setPacienteInput('');
                  setFiltroPaciente('');
                  setStatusFiltro('EM_ABERTO');
                  setPagina(1);
                }}
                size="xs"
                h="36px"
                w="36px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              >
                <Icon icon="lucide:rotate-ccw" width={14} height={14} />
              </IconButton>
            )}
          </HStack>
        </chakra.form>

        <HStack gap={2.5} flexShrink={0}>
          <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
            {dadosOrdenados.length} exibidos
          </Text>
          <IconButton
            type="button"
            aria-label="Atualizar lista"
            title="Atualizar lista"
            size="xs"
            h="36px"
            w="36px"
            rounded="sm"
            bg={swissSurface}
            borderWidth="1px"
            borderColor={swissBorder}
            color={swissFgSecondary}
            disabled={carregando}
            cursor="pointer"
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            onClick={() => setRevisao((v) => v + 1)}
          >
            <Box as="span" display="inline-flex" animation={carregando ? 'spin 1s linear infinite' : undefined}>
              <Icon icon="lucide:refresh-cw" width={14} height={14} />
            </Box>
          </IconButton>
        </HStack>
      </Flex>

      {/* Tabela Editorial */}
      <Box as="section" flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
        {carregando ? (
          <Box p={6}>
            <TableSkeleton cols={COLUNAS.length} />
          </Box>
        ) : erro ? (
          <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
              {erro}
            </Text>
            <Button
              type="button"
              size="xs"
              mt={3}
              rounded="sm"
              bg={swissInk}
              color="white"
              _hover={{ bg: swissInkHover }}
              onClick={() => setRevisao((v) => v + 1)}
            >
              Tentar novamente
            </Button>
          </Flex>
        ) : !resultado?.dados.length ? (
          <Flex h="full" align="center" justify="center">
            <EmptyState
              title="Nenhuma prescrição encontrada"
              description={
                statusFiltro === 'EM_ABERTO'
                  ? 'Não há prescrições aguardando triagem ou dispensação no momento.'
                  : 'Nenhum registro encontrado para os filtros aplicados.'
              }
              icon={<Icon icon="lucide:package-check" width={26} height={26} />}
            />
          </Flex>
        ) : (
          <Table.Root size="sm" w="full" whiteSpace="nowrap">
            <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
              <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                <SortableColumnHeader label="PACIENTE" field="paciente" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="MÉDICO / TIPO" field="profissional" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="VIGÊNCIA" field="vigencia_inicio" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="ITENS" field="total_itens_farmacia" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="STATUS" field="dispensacao_status" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="PEDIDO GERADO" field="pedido_gerado.codigo_pedido" ordering={ordering} onSort={toggleSort} />
                <Table.ColumnHeader
                  scope="col"
                  px={4}
                  py={3}
                  fontSize="xs"
                  fontWeight="700"
                  color={swissFgMuted}
                  textAlign="right"
                >
                  AÇÕES
                </Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {dadosOrdenados.map((presc) => {
                const podeTriar =
                  presc.dispensacao_status === 'PENDENTE' && presc.status === 'ATIVA';
                const podeDispensar =
                  Boolean(presc.pedido_gerado) &&
                  (presc.pedido_gerado?.status === 'VALIDADO' ||
                    presc.pedido_gerado?.status === 'PARCIALMENTE_ATENDIDO');
                const podeDevolver =
                  Boolean(presc.pedido_gerado) &&
                  (presc.pedido_gerado?.status === 'ATENDIDO' ||
                    presc.pedido_gerado?.status === 'PARCIALMENTE_ATENDIDO');

                return (
                  <Table.Row
                    key={presc.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text display="block" fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {presc.paciente}
                      </Text>
                      <Text as="span" fontSize="11px" color={swissFgMuted}>
                        {presc.origem === 'AMBULATORIAL' || presc.atendimento_id
                          ? `Ambulatório • Atendimento #${presc.atendimento_id ?? presc.num_ficha ?? '—'}`
                          : [presc.setor, presc.leito ? `Leito ${presc.leito}` : null]
                              .filter(Boolean)
                              .join(' • ') || 'Sem leito informado'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text display="block" fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        {presc.profissional || '—'}
                      </Text>
                      <Text
                        as="span"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        color={
                          presc.tipo === 'AMBULATORIAL'
                            ? { base: 'teal.700', _dark: 'teal.400' }
                            : swissFgMuted
                        }
                      >
                        {presc.tipo}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                      <Text display="block">{formatarDataHora(presc.vigencia_inicio || presc.criado_em)}</Text>
                      {presc.vigencia_fim && (
                        <Text fontSize="11px" color={swissFgMuted}>
                          até {formatarDataHora(presc.vigencia_fim)}
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" fontWeight="700" color={swissAccent}>
                      {String(presc.total_itens_farmacia).padStart(2, '0')}{' '}
                      {presc.total_itens_farmacia === 1 ? 'item' : 'itens'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <StatusFluxoBadge presc={presc} />
                      {presc.dispensada_por && (
                        <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                          Triado por {presc.dispensada_por}
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      {presc.pedido_gerado ? (
                        <Box>
                          <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={swissFgPrimary}>
                            {presc.pedido_gerado.codigo_pedido}
                          </Text>
                          <Text fontSize="10px" fontFamily="mono" color={swissFgMuted}>
                            {presc.pedido_gerado.status.replaceAll('_', ' ')}
                          </Text>
                        </Box>
                      ) : (
                        <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                          —
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack display="inline-flex" justify="flex-end" gap={1}>
                        {podeTriar && (
                          <Can permission="dispensacao:validar">
                            <IconButton
                              type="button"
                              aria-label="Triar"
                              title="Triar"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              disabled={abrindoId !== null}
                              onClick={() => abrirModalTriagem(presc.id, false)}
                              color={swissFgMuted}
                              _hover={{
                                color: { base: 'indigo.600', _dark: 'indigo.400' },
                                bg: swissSubtle,
                              }}
                            >
                              <Icon
                                icon={abrindoId === presc.id ? 'lucide:loader-2' : 'lucide:clipboard-check'}
                                width={15}
                                height={15}
                              />
                            </IconButton>
                          </Can>
                        )}

                        {podeDispensar && presc.pedido_gerado && (
                          <Can permission="dispensacao:finalizar">
                            <IconButton
                              type="button"
                              aria-label="Dispensação"
                              title="Dispensação"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              disabled={abrindoBaixaId !== null}
                              onClick={() => abrirModalDispensacao(presc.pedido_gerado!.id)}
                              color={swissFgMuted}
                              _hover={{
                                color: { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: swissSubtle,
                              }}
                            >
                              <Icon
                                icon={
                                  abrindoBaixaId === presc.pedido_gerado.id
                                    ? 'lucide:loader-2'
                                    : 'lucide:package-check'
                                }
                                width={15}
                                height={15}
                              />
                            </IconButton>
                          </Can>
                        )}

                        {podeDevolver && presc.pedido_gerado && (
                          <Can permission="dispensacao:devolver">
                            <IconButton
                              type="button"
                              aria-label="Devolução ao estoque"
                              title="Devolução ao estoque"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              onClick={() =>
                                setDevolucaoModal({
                                  pedidoId: presc.pedido_gerado!.id,
                                  codigoPedido: presc.pedido_gerado!.codigo_pedido,
                                  pacienteNome: presc.paciente,
                                  prescricaoId: presc.id,
                                })
                              }
                              color={swissFgMuted}
                              _hover={{
                                color: { base: 'amber.600', _dark: 'amber.400' },
                                bg: swissSubtle,
                              }}
                            >
                              <Icon icon="lucide:undo-2" width={15} height={15} />
                            </IconButton>
                          </Can>
                        )}

                        {presc.pedido_gerado && (
                          <>
                            <IconButton
                              type="button"
                              aria-label="Visualizar pedido"
                              title="Visualizar pedido"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              disabled={abrindoBaixaId !== null}
                              onClick={() => abrirVisualizarPedido(presc.pedido_gerado!.id)}
                              color={swissFgMuted}
                              _hover={{
                                color: swissAccent,
                                bg: swissSubtle,
                              }}
                            >
                              <Icon icon="lucide:file-text" width={15} height={15} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label="2ª via do pedido"
                              title="2ª via do pedido"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              disabled={abrindoBaixaId !== null}
                              onClick={() => abrirSegundaVia(presc.pedido_gerado!.id)}
                              color={swissFgMuted}
                              _hover={{
                                color: swissFgPrimary,
                                bg: swissSubtle,
                              }}
                            >
                              <Icon icon="lucide:printer" width={15} height={15} />
                            </IconButton>
                          </>
                        )}

                        <IconButton
                          type="button"
                          aria-label="Visualizar itens da prescrição"
                          title="Visualizar itens da prescrição"
                          variant="ghost"
                          size="xs"
                          rounded="sm"
                          disabled={abrindoId !== null}
                          onClick={() => abrirModalTriagem(presc.id, true)}
                          color={swissFgMuted}
                          _hover={{
                            color: swissAccent,
                            bg: swissSubtle,
                          }}
                        >
                          <Icon icon="lucide:eye" width={15} height={15} />
                        </IconButton>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Root>
        )}
      </Box>

      {/* Paginação Fixa no Rodapé */}
      {!carregando && !erro && resultado && (
        <Box
          px={{ base: 5, md: 7 }}
          py={3}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          <Pagination
            paginaAtual={pagina}
            totalPaginas={Math.max(1, resultado.total_paginas)}
            totalRegistros={resultado.total}
            onPageChange={setPagina}
          />
        </Box>
      )}

      <DispensarPrescricaoModal
        isOpen={Boolean(modalTriagem)}
        onClose={() => setModalTriagem(null)}
        onSuccess={() => setRevisao((v) => v + 1)}
        detalhe={modalTriagem?.detalhe ?? null}
        somenteLeitura={modalTriagem?.somenteLeitura ?? false}
      />

      {pedidoParaBaixa && (
        <PedidoEstoqueBaixaModal
          isOpen
          dispensacao
          onClose={() => setPedidoParaBaixa(null)}
          onSuccess={() => setRevisao((v) => v + 1)}
          pedido={pedidoParaBaixa}
        />
      )}

      {pedidoParaImprimir && (
        <EspelhoPedidoEstoqueModal
          isOpen
          onClose={() => setPedidoParaImprimir(null)}
          pedido={pedidoParaImprimir}
        />
      )}

      {pedidoParaVisualizar && (
        <PedidoEstoqueViewModal
          isOpen
          onClose={() => setPedidoParaVisualizar(null)}
          pedido={pedidoParaVisualizar}
        />
      )}

      {devolucaoModal && (
        <DevolucaoDispensacaoModal
          isOpen
          onClose={() => setDevolucaoModal(null)}
          onSuccess={() => setRevisao((v) => v + 1)}
          pedidoId={devolucaoModal.pedidoId}
          codigoPedido={devolucaoModal.codigoPedido}
          pacienteNome={devolucaoModal.pacienteNome}
          prescricaoId={devolucaoModal.prescricaoId}
        />
      )}
    </Flex>
  );
}
