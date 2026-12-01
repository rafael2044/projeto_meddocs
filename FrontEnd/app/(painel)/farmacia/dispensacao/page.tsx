'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Icon } from '@iconify/react';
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
      <Badge
        display="inline-flex"
        alignItems="center"
        gap="1.5"
        rounded="full"
        borderWidth="1px"
        borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
        bg={{ base: 'amber.50', _dark: 'amber.950/50' }}
        px="2.5"
        py="0.5"
        fontSize="xs"
        fontWeight="semibold"
        color={{ base: 'amber.700', _dark: 'amber.300' }}
      >
        <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'amber.500', _dark: 'amber.400' }} />
        Aguardando Triagem
      </Badge>
    );
  }

  if (pedidoStatus === 'VALIDADO') {
    return (
      <Badge
        display="inline-flex"
        alignItems="center"
        gap="1.5"
        rounded="full"
        borderWidth="1px"
        borderColor={{ base: 'indigo.200', _dark: 'indigo.800/60' }}
        bg={{ base: 'indigo.50', _dark: 'indigo.950/50' }}
        px="2.5"
        py="0.5"
        fontSize="xs"
        fontWeight="semibold"
        color={{ base: 'indigo.700', _dark: 'indigo.300' }}
      >
        <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'indigo.500', _dark: 'indigo.400' }} />
        Validado
      </Badge>
    );
  }

  if (pedidoStatus === 'PARCIALMENTE_ATENDIDO') {
    return (
      <Badge
        display="inline-flex"
        alignItems="center"
        gap="1.5"
        rounded="full"
        borderWidth="1px"
        borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
        bg={{ base: 'blue.50', _dark: 'blue.950/50' }}
        px="2.5"
        py="0.5"
        fontSize="xs"
        fontWeight="semibold"
        color={{ base: 'blue.700', _dark: 'blue.300' }}
      >
        <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'blue.500', _dark: 'blue.400' }} />
        Parcialmente Dispensado
      </Badge>
    );
  }

  if (pedidoStatus === 'ATENDIDO') {
    return (
      <Badge
        display="inline-flex"
        alignItems="center"
        gap="1.5"
        rounded="full"
        borderWidth="1px"
        borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
        bg={{ base: 'emerald.50', _dark: 'emerald.950/50' }}
        px="2.5"
        py="0.5"
        fontSize="xs"
        fontWeight="semibold"
        color={{ base: 'emerald.700', _dark: 'emerald.300' }}
      >
        <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'emerald.500', _dark: 'emerald.400' }} />
        Dispensado
      </Badge>
    );
  }

  return (
    <Badge
      display="inline-flex"
      alignItems="center"
      gap="1.5"
      rounded="full"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.subtle"
      px="2.5"
      py="0.5"
      fontSize="xs"
      fontWeight="semibold"
      color="fg.secondary"
    >
      <Box as="span" h="1.5" w="1.5" rounded="full" bg="fg.muted" />
      Triada (sem pedido)
    </Badge>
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

  const temFiltros = Boolean(pacienteInput || filtroPaciente || statusFiltro !== 'EM_ABERTO');

  return (
    <Flex h="calc(100vh - 5.5rem)" minH="0" direction="column" gap="4" color="fg.primary">
      {/* Cabeçalho */}
      <chakra.header
        flexShrink={0}
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        p={{ base: '4', sm: '5' }}
        shadow="xs"
      >
        <Flex wrap="wrap" align="center" justify="space-between" gap="3">
          <HStack gap="3.5">
            <Flex
              h="11"
              w="11"
              flexShrink={0}
              align="center"
              justify="center"
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
              bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:package-check" width={20} height={20} />
            </Flex>
            <Box>
              <Flex wrap="wrap" align="center" gap="2.5">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Dispensação de Prescrições
                </Heading>
                {!carregando && !erro && (
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap="1.5"
                    rounded="full"
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'blue.800/60' }}
                    bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
                    px="2.5"
                    py="0.5"
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'blue.700', _dark: 'blue.400' }}
                    fontVariantNumeric="tabular-nums"
                  >
                    <Box as="span" h="1.5" w="1.5" rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                    {resultado?.total ?? 0}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                Realize a triagem farmacêutica das prescrições e a dispensação (baixa com seleção de lotes) dos pedidos validados
              </Text>
            </Box>
          </HStack>

          <Button
            type="button"
            onClick={() => setRevisao((v) => v + 1)}
            disabled={carregando}
            variant="outline"
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            px="3.5"
            py="2"
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            gap="2"
            _hover={{ bg: 'bg.subtle' }}
          >
            <Box as="span" display="inline-flex" animation={carregando ? 'spin 1s linear infinite' : undefined}>
              <Icon icon="lucide:refresh-cw" width={16} height={16} />
            </Box>
            Atualizar
          </Button>
        </Flex>

        <chakra.form
          onSubmit={(e) => {
            e.preventDefault();
            setPagina(1);
            setFiltroPaciente(pacienteInput.trim());
          }}
          mt="4"
          display="flex"
          flexWrap="wrap"
          alignItems="flex-end"
          gap="3"
          borderTopWidth="1px"
          borderColor="border.subtle"
          pt="4"
        >
          <chakra.label minW="56" flex="1" fontSize="xs" fontWeight="semibold" color="fg.secondary">
            Paciente
            <Box position="relative" mt="1.5">
              <Box
                pointerEvents="none"
                position="absolute"
                left="3.5"
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                zIndex={1}
                display="flex"
                alignItems="center"
              >
                <Icon icon="lucide:user" width={16} height={16} />
              </Box>
              <Input
                value={pacienteInput}
                onChange={(e) => setPacienteInput(e.target.value)}
                maxLength={150}
                placeholder="Filtrar por nome do paciente..."
                w="full"
                rounded="xl"
                borderColor="border.subtle"
                bg="bg.subtle"
                py="2.5"
                pl="10"
                pr="4"
                h="auto"
                fontSize="sm"
                fontWeight="medium"
                color="fg.primary"
                _placeholder={{ color: 'fg.muted' }}
                _focus={{
                  bg: 'bg.surface',
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px var(--chakra-colors-blue-500)',
                }}
              />
            </Box>
          </chakra.label>

          <chakra.label w={{ base: 'full', sm: '56' }} fontSize="xs" fontWeight="semibold" color="fg.secondary">
            Status
            {(() => {
              const _col1 = createListCollection({ items: [{ value: "EM_ABERTO", label: "Em aberto (Triagem e Dispensação)" }, { value: "PENDENTE", label: "Aguardando Triagem" }, { value: "VALIDADO", label: "Validados (Aguardando Dispensação)" }, { value: "ATENDIDO", label: "Dispensados / Concluídos" }, { value: "TODOS", label: "Todos" }] });
              return (
                <Select.Root collection={_col1} value={String((statusFiltro) ?? '') !== '' ? [String(statusFiltro)] : []} onValueChange={(details) => {
                  setStatusFiltro((details.value[0] ?? '') as StatusDispensacaoFiltro);
                  setPagina(1);
                }} mt="1.5" size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger rounded="xl" borderColor="border.subtle" bg="bg.subtle" py="2.5" h="auto" fontSize="sm" fontWeight="medium" color="fg.primary">
                      <Select.ValueText placeholder='Selecione...' truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                        {_col1.items.map((item) => (
                          <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              );
            })()}
          </chakra.label>

          <Button
            type="submit"
            rounded="xl"
            bg="blue.600"
            color="white"
            px="4"
            py="2.5"
            h="auto"
            fontSize="xs"
            fontWeight="semibold"
            shadow="sm"
            gap="2"
            _hover={{ bg: 'blue.700' }}
          >
            <Icon icon="lucide:search" width={16} height={16} /> Buscar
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
              variant="outline"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.subtle"
              px="3"
              py="2.5"
              h="auto"
              color="fg.secondary"
              _hover={{ bg: 'bg.muted' }}
            >
              <Icon icon="lucide:rotate-ccw" width={16} height={16} />
            </IconButton>
          )}
        </chakra.form>
      </chakra.header>

      {/* Tabela */}
      <Flex
        as="section"
        minH="0"
        flex="1"
        direction="column"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg="bg.surface"
        shadow="xs"
      >
        <Box w="full" flex="1" overflow="auto">
          {carregando ? (
            <TableSkeleton cols={COLUNAS.length} />
          ) : erro ? (
            <Flex
              role="alert"
              m="5"
              align="center"
              gap="2"
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'red.800/50' }}
              bg={{ base: 'red.50', _dark: 'red.900/30' }}
              p="4"
              fontSize="sm"
              fontWeight="semibold"
              color={{ base: 'red.600', _dark: 'red.400' }}
            >
              <Icon icon="lucide:circle-alert" width={16} height={16} />
              <span>{erro}</span>
            </Flex>
          ) : !resultado?.dados.length ? (
            <EmptyState
              title="Nenhuma prescrição encontrada"
              description={
                statusFiltro === 'EM_ABERTO'
                  ? 'Não há prescrições aguardando triagem ou dispensação no momento.'
                  : 'Nenhum registro encontrado para os filtros aplicados.'
              }
              icon={<Icon icon="lucide:package-check" width={28} height={28} />}
            />
          ) : (
            <Table.Root size="sm" variant="line" whiteSpace="nowrap" fontSize="sm">
              <Table.Header
                position="sticky"
                top="0"
                zIndex={10}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                bg="bg.subtle"
              >
                <Table.Row bg="transparent">
                  {COLUNAS.map((coluna) => (
                    <Table.ColumnHeader
                      key={coluna}
                      scope="col"
                      px="5"
                      py="3.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      textAlign={coluna === 'Ações' ? 'right' : 'left'}
                    >
                      {coluna}
                    </Table.ColumnHeader>
                  ))}
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {resultado.dados.map((presc) => {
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
                      bg="transparent"
                      transition="background-color 0.15s"
                      _hover={{ bg: { base: 'blue.50/30', _dark: 'gray.800/40' } }}
                    >
                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <Text display="block" fontWeight="semibold" color="fg.primary">
                          {presc.paciente}
                        </Text>
                        <Text as="span" fontSize="xs" color="fg.muted">
                          {presc.origem === 'AMBULATORIAL' || presc.atendimento_id
                            ? `Ambulatório • Atendimento #${presc.atendimento_id ?? presc.num_ficha ?? '—'}`
                            : [presc.setor, presc.leito ? `Leito ${presc.leito}` : null]
                                .filter(Boolean)
                                .join(' • ') || 'Sem leito informado'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <Text display="block" fontSize="xs" fontWeight="medium" color="fg.primary">
                          {presc.profissional || '—'}
                        </Text>
                        <Badge
                          px={1.5}
                          py={0}
                          mt={0.5}
                          rounded="md"
                          fontSize="2xs"
                          bg={
                            presc.tipo === 'AMBULATORIAL'
                              ? { base: 'teal.50', _dark: 'teal.950/60' }
                              : 'bg.subtle'
                          }
                          color={
                            presc.tipo === 'AMBULATORIAL'
                              ? { base: 'teal.700', _dark: 'teal.300' }
                              : 'fg.muted'
                          }
                        >
                          {presc.tipo}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px="5" py="3.5" fontSize="xs" color="fg.secondary" borderColor="border.subtle">
                        <Text display="block">{formatarDataHora(presc.vigencia_inicio || presc.criado_em)}</Text>
                        {presc.vigencia_fim && (
                          <Text fontSize="2xs" color="fg.muted">
                            até {formatarDataHora(presc.vigencia_fim)}
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <Badge
                          px={2.5}
                          py={0.5}
                          rounded="full"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={{ base: 'blue.50', _dark: 'blue.950/60' }}
                          color={{ base: 'blue.700', _dark: 'blue.300' }}
                        >
                          {presc.total_itens_farmacia} {presc.total_itens_farmacia === 1 ? 'item' : 'itens'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        <StatusFluxoBadge presc={presc} />
                        {presc.dispensada_por && (
                          <Text fontSize="2xs" color="fg.muted" mt={0.5}>
                            Triado por {presc.dispensada_por}
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px="5" py="3.5" borderColor="border.subtle">
                        {presc.pedido_gerado ? (
                          <Box>
                            <Text fontSize="xs" fontFamily="mono" fontWeight="semibold" color="fg.primary">
                              {presc.pedido_gerado.codigo_pedido}
                            </Text>
                            <Text fontSize="2xs" color="fg.muted">
                              {presc.pedido_gerado.status.replaceAll('_', ' ')}
                            </Text>
                          </Box>
                        ) : (
                          <Text fontSize="xs" color="fg.muted">
                            —
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px="5" py="3.5" textAlign="right" borderColor="border.subtle">
                        <HStack
                          display="inline-flex"
                          justify="flex-end"
                          gap={1}
                          bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                        >
                          {podeTriar && (
                            <Can permission="dispensacao:validar">
                              <IconButton
                                type="button"
                                aria-label="Triar"
                                title="Triar"
                                variant="ghost"
                                size="xs"
                                disabled={abrindoId !== null}
                                onClick={() => abrirModalTriagem(presc.id, false)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'indigo.600', _dark: 'indigo.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon
                                  icon={abrindoId === presc.id ? 'lucide:loader-2' : 'lucide:clipboard-check'}
                                  width={16}
                                  height={16}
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
                                disabled={abrindoBaixaId !== null}
                                onClick={() => abrirModalDispensacao(presc.pedido_gerado!.id)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'emerald.600', _dark: 'emerald.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon
                                  icon={
                                    abrindoBaixaId === presc.pedido_gerado.id
                                      ? 'lucide:loader-2'
                                      : 'lucide:package-check'
                                  }
                                  width={16}
                                  height={16}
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
                                onClick={() =>
                                  setDevolucaoModal({
                                    pedidoId: presc.pedido_gerado!.id,
                                    codigoPedido: presc.pedido_gerado!.codigo_pedido,
                                    pacienteNome: presc.paciente,
                                    prescricaoId: presc.id,
                                  })
                                }
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'amber.600', _dark: 'amber.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:undo-2" width={16} height={16} />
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
                                disabled={abrindoBaixaId !== null}
                                onClick={() => abrirVisualizarPedido(presc.pedido_gerado!.id)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: { base: 'blue.600', _dark: 'blue.400' },
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:file-text" width={16} height={16} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label="2ª via do pedido"
                                title="2ª via do pedido"
                                variant="ghost"
                                size="xs"
                                disabled={abrindoBaixaId !== null}
                                onClick={() => abrirSegundaVia(presc.pedido_gerado!.id)}
                                color="fg.muted"
                                rounded="lg"
                                _hover={{
                                  color: 'fg.primary',
                                  bg: 'bg.surface',
                                }}
                              >
                                <Icon icon="lucide:printer" width={16} height={16} />
                              </IconButton>
                            </>
                          )}

                          <IconButton
                            type="button"
                            aria-label="Visualizar itens da prescrição"
                            title="Visualizar itens da prescrição"
                            variant="ghost"
                            size="xs"
                            disabled={abrindoId !== null}
                            onClick={() => abrirModalTriagem(presc.id, true)}
                            color="fg.muted"
                            rounded="lg"
                            _hover={{
                              color: { base: 'blue.600', _dark: 'blue.400' },
                              bg: 'bg.surface',
                            }}
                          >
                            <Icon icon="lucide:eye" width={16} height={16} />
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

        {!carregando && !erro && resultado && (
          <Box
            px="5"
            py="3.5"
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            mt="auto"
          >
            <Pagination
              paginaAtual={pagina}
              totalPaginas={Math.max(1, resultado.total_paginas)}
              totalRegistros={resultado.total}
              onPageChange={setPagina}
            />
          </Box>
        )}
      </Flex>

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
