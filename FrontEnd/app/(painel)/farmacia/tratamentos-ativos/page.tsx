'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort, sortClientRows } from '@/components/SortableColumnHeader';
import { CartaAntimicrobianoViewModal } from '@/components/prescricao/CartaAntimicrobianoViewModal';
import { TratamentoDispensacoesModal } from '@/components/prescricao/TratamentoDispensacoesModal';
import {
  tratamentoAntimicrobianoService as service,
  type LiberacaoTratamento,
  type StatusTratamentoFiltro,
  type TratamentoAtivo,
} from '@/services/tratamentoAntimicrobianoService';
import { CartaAntimicrobianoDados } from '@/types/internacao/prescricao';
import { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

const limite = 20;
const colunas = ['Paciente', 'Antimicrobiano', 'Dia do tratamento', 'Status', 'Início', 'Médico', 'Ações'];

function StatusBadge({ status, motivo }: { status?: string; motivo?: string | null }) {
  const s = (status || 'ATIVO').toUpperCase();

  if (s === 'SUSPENSO') {
    return (
      <Box title={motivo || undefined}>
        <HStack display="inline-flex" align="center" gap={1.5}>
          <Box as="span" h={1.5} w={1.5} rounded="full" bg="#f43f5e" flexShrink={0} />
          <Text
            as="span"
            fontSize="11px"
            fontFamily="mono"
            fontWeight="700"
            letterSpacing="0.06em"
            color={{ base: 'rose.600', _dark: 'rose.400' }}
          >
            SUSPENSO
          </Text>
        </HStack>
        {motivo && (
          <Text fontSize="11px" color="fg.muted" mt={0.5} maxW="48" truncate title={motivo}>
            {motivo}
          </Text>
        )}
      </Box>
    );
  }

  if (s === 'CONCLUIDO') {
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
          CONCLUÍDO
        </Text>
      </HStack>
    );
  }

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
        ATIVO
      </Text>
    </HStack>
  );
}

export default function TratamentosPage() {
  return (
    <ProtectedRoute permission="dispensacao:pagina">
      <Tratamentos />
    </ProtectedRoute>
  );
}

function Tratamentos() {
  const [pacienteInput, setPacienteInput] = useState('');
  const [filtroPaciente, setFiltroPaciente] = useState('');
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroBusca, setFiltroBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<StatusTratamentoFiltro>('TODOS');

  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);
  const [resultado, setResultado] = useState<PaginatedResponse<TratamentoAtivo>>();
  const { ordering, toggleSort } = useTableSort();
  const dadosOrdenados = useMemo(
    () => sortClientRows(resultado?.dados ?? [], ordering),
    [resultado?.dados, ordering],
  );
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [carta, setCarta] = useState<CartaAntimicrobianoDados>();
  const [abrindo, setAbrindo] = useState<number>();
  const [abrindoDispensacoes, setAbrindoDispensacoes] = useState<number>();
  const [dispensacoesModal, setDispensacoesModal] = useState<{
    tratamento: TratamentoAtivo;
    liberacoes: LiberacaoTratamento[];
  } | null>(null);

  useEffect(() => {
    let ignorar = false;
    setCarregando(true);
    setErro('');
    service
      .listarAtivos((pagina - 1) * limite, limite, filtroBusca, statusFiltro, filtroPaciente)
      .then((dados) => {
        if (ignorar) return;
        setResultado(dados);
        const ultimaPagina = Math.max(1, dados.total_paginas);
        if (pagina > ultimaPagina) setPagina(ultimaPagina);
      })
      .catch((error) => {
        if (!ignorar) setErro(getApiErrorMessage(error, 'Não foi possível carregar os tratamentos.'));
      })
      .finally(() => {
        if (!ignorar) setCarregando(false);
      });
    return () => {
      ignorar = true;
    };
  }, [filtroBusca, filtroPaciente, statusFiltro, pagina, revisao]);

  async function abrirCarta(id: number) {
    if (abrindo !== undefined) return;
    setAbrindo(id);
    try {
      setCarta(await service.carta(id));
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível abrir a carta original.'));
    } finally {
      setAbrindo(undefined);
    }
  }

  async function abrirDispensacoes(tratamento: TratamentoAtivo) {
    if (abrindoDispensacoes !== undefined) return;
    setAbrindoDispensacoes(tratamento.id);
    try {
      const detalhe = await service.consultar(tratamento.id);
      setDispensacoesModal({
        tratamento,
        liberacoes: detalhe.liberacoes || [],
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível carregar as dispensações do tratamento.'));
    } finally {
      setAbrindoDispensacoes(undefined);
    }
  }

  const resumoPagina = useMemo(() => {
    const lista = resultado?.dados ?? [];
    const ativos = lista.filter((t) => (t.status || 'ATIVO').toUpperCase() === 'ATIVO').length;
    const suspensos = lista.filter((t) => (t.status || '').toUpperCase() === 'SUSPENSO').length;
    const concluidos = lista.filter((t) => (t.status || '').toUpperCase() === 'CONCLUIDO').length;
    return { ativos, suspensos, concluidos };
  }, [resultado?.dados]);

  const kpis: { id: StatusTratamentoFiltro; label: string; valor: number; nota: string }[] = [
    { id: 'TODOS', label: '01 / TOTAL', valor: resultado?.total ?? 0, nota: 'Tratamentos encontrados' },
    { id: 'ATIVO', label: '02 / ATIVOS', valor: resumoPagina.ativos, nota: 'Em andamento (página)' },
    { id: 'SUSPENSO', label: '03 / SUSPENSOS', valor: resumoPagina.suspensos, nota: 'Interrompidos (página)' },
    { id: 'CONCLUIDO', label: '04 / CONCLUÍDOS', valor: resumoPagina.concluidos, nota: 'Finalizados (página)' },
  ];

  const temFiltrosAtivos = Boolean(
    pacienteInput || filtroPaciente || buscaInput || filtroBusca || statusFiltro !== 'TODOS',
  );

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
            Tratamentos Ativos
          </Heading>
        </Box>

        <HStack gap={2}>
          <Text fontSize="xs" color={swissFgMuted} display={{ base: 'none', xl: 'block' }}>
            Acompanhamento de tratamentos antimicrobianos, cartas de justificativa e dispensações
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
          onSubmit={(evento) => {
            evento.preventDefault();
            setPagina(1);
            setFiltroPaciente(pacienteInput.trim());
            setFiltroBusca(buscaInput.trim());
          }}
          display="flex"
          flexWrap="wrap"
          alignItems="flex-end"
          gap={2.5}
          flex={1}
        >
          <Box minW={{ base: 'full', sm: '200px' }} flex={1}>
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
                onChange={(evento) => setPacienteInput(evento.target.value)}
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

          <Box minW={{ base: 'full', sm: '200px' }} flex={1}>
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
              Antimicrobiano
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
                <Icon icon="lucide:pill" width={14} height={14} />
              </Box>
              <Input
                value={buscaInput}
                onChange={(evento) => setBuscaInput(evento.target.value)}
                maxLength={150}
                placeholder="Filtrar por antimicrobiano..."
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

          <Box w={{ base: 'full', sm: '180px' }}>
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
                  { value: 'TODOS', label: 'Todos os status' },
                  { value: 'ATIVO', label: 'Ativo' },
                  { value: 'SUSPENSO', label: 'Suspenso' },
                  { value: 'CONCLUIDO', label: 'Concluído' },
                ],
              });
              return (
                <Select.Root
                  collection={_col1}
                  value={String(statusFiltro ?? '') !== '' ? [String(statusFiltro)] : []}
                  onValueChange={(details) => {
                    setStatusFiltro((details.value[0] ?? '') as StatusTratamentoFiltro);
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
            {temFiltrosAtivos && (
              <IconButton
                type="button"
                aria-label="Limpar filtros"
                title="Limpar filtros"
                onClick={() => {
                  setPacienteInput('');
                  setFiltroPaciente('');
                  setBuscaInput('');
                  setFiltroBusca('');
                  setStatusFiltro('TODOS');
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
            onClick={() => setRevisao((valor) => valor + 1)}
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
            <TableSkeleton cols={colunas.length} />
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
              onClick={() => setRevisao((valor) => valor + 1)}
            >
              Tentar novamente
            </Button>
          </Flex>
        ) : !resultado?.dados.length ? (
          <Flex h="full" align="center" justify="center">
            <EmptyState
              title="Nenhum tratamento encontrado"
              icon={<Icon icon="lucide:clipboard-list" width={26} height={26} />}
            />
          </Flex>
        ) : (
          <Table.Root size="sm" w="full" whiteSpace="nowrap">
            <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
              <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                <SortableColumnHeader label="PACIENTE" field="paciente" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="ANTIMICROBIANO" field="nome" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="DIA DO TRATAMENTO" field="dia" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="STATUS" field="status" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="INÍCIO" field="inicio" ordering={ordering} onSort={toggleSort} />
                <SortableColumnHeader label="MÉDICO" field="profissional" ordering={ordering} onSort={toggleSort} />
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
              {dadosOrdenados.map((tratamento) => (
                <Table.Row
                  key={tratamento.id}
                  borderBottomWidth="1px"
                  borderColor={swissBorder}
                  transition="background-color 0.12s ease"
                  _hover={{ bg: swissHover }}
                >
                  <Table.Cell px={4} py={3.5}>
                    <Text display="block" fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                      {tratamento.paciente}
                    </Text>
                    <Text as="span" fontSize="11px" color={swissFgMuted}>
                      {[
                        tratamento.setor,
                        tratamento.leito ? `Leito ${tratamento.leito}` : null,
                      ]
                        .filter(Boolean)
                        .join(' • ') || 'Sem leito informado'}
                    </Text>
                  </Table.Cell>

                  <Table.Cell px={4} py={3.5} fontSize="sm" fontWeight="500" color={swissFgSecondary}>
                    {tratamento.nome}
                  </Table.Cell>

                  <Table.Cell px={4} py={3.5}>
                    <Text
                      as="span"
                      fontSize="xs"
                      fontFamily="mono"
                      fontWeight="700"
                      color={swissAccent}
                      fontVariantNumeric="tabular-nums"
                    >
                      D{tratamento.dia} / {tratamento.duracao}
                    </Text>
                  </Table.Cell>

                  <Table.Cell px={4} py={3.5}>
                    <StatusBadge status={tratamento.status} motivo={tratamento.motivo_suspensao} />
                  </Table.Cell>

                  <Table.Cell
                    px={4}
                    py={3.5}
                    fontFamily="mono"
                    fontSize="xs"
                    color={swissFgSecondary}
                    fontVariantNumeric="tabular-nums"
                  >
                    {new Date(tratamento.inicio).toLocaleDateString('pt-BR', {
                      timeZone: 'America/Sao_Paulo',
                    })}
                  </Table.Cell>

                  <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                    {tratamento.profissional}
                  </Table.Cell>

                  <Table.Cell px={4} py={3.5} textAlign="right">
                    <HStack display="inline-flex" justify="flex-end" gap={1}>
                      <IconButton
                        type="button"
                        aria-label="Ver dispensações do tratamento"
                        title="Ver dispensações do tratamento"
                        variant="ghost"
                        size="xs"
                        rounded="sm"
                        disabled={abrindoDispensacoes !== undefined}
                        onClick={() => abrirDispensacoes(tratamento)}
                        color={swissFgMuted}
                        _hover={{
                          color: { base: 'emerald.600', _dark: 'emerald.400' },
                          bg: swissSubtle,
                        }}
                      >
                        <Icon
                          icon={abrindoDispensacoes === tratamento.id ? 'lucide:loader-2' : 'lucide:package-check'}
                          width={15}
                          height={15}
                        />
                      </IconButton>
                      <IconButton
                        type="button"
                        aria-label="Ver carta de antimicrobiano"
                        title="Ver carta de antimicrobiano"
                        variant="ghost"
                        size="xs"
                        rounded="sm"
                        disabled={abrindo !== undefined}
                        onClick={() => abrirCarta(tratamento.id)}
                        color={swissFgMuted}
                        _hover={{
                          color: swissAccent,
                          bg: swissSubtle,
                        }}
                      >
                        <Icon
                          icon={abrindo === tratamento.id ? 'lucide:loader-2' : 'lucide:file-text'}
                          width={15}
                          height={15}
                        />
                      </IconButton>
                    </HStack>
                  </Table.Cell>
                </Table.Row>
              ))}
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

      {carta && <CartaAntimicrobianoViewModal isOpen {...carta} onClose={() => setCarta(undefined)} />}
      <TratamentoDispensacoesModal
        isOpen={Boolean(dispensacoesModal)}
        onClose={() => setDispensacoesModal(null)}
        tratamento={dispensacoesModal?.tratamento ?? null}
        liberacoes={dispensacoesModal?.liberacoes ?? []}
      />
    </Flex>
  );
}
