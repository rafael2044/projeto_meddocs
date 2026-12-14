'use client';

import { useMemo, useState } from 'react';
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
  SimpleGrid,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useFilaAtendimento } from './useFilaAtendimento';
import { Atendimento, StatusAtendimento } from '@/types/assistencial/atendimento';
import { CardSkeleton, EmptyState } from '@/components/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { notificarPainelAtendimento } from '@/utils/painelChamada';
import { SeletorSalaEstacao } from '@/components/salas/SeletorSalaEstacao';
import { CLASSIFICACAO_RISCO_MAP } from '@/components/atendimento/historico-saude/HistoricoSaudeConstantes';
import { SortableColumnHeader, sortClientRows, useTableSort } from '@/components/SortableColumnHeader';

export default function FilaAtendimentoPage() {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [consultorio, setConsultorio] = useState('');
  const [buscaNome, setBuscaNome] = useState('');
  const { ordering, toggleSort } = useTableSort();
  const { user } = useAuth();

  const {
    fila,
    loading,
    erro,
    triagemObrigatoria,
    dataFila,
    setDataFila,
    filtroTipo,
    setFiltroTipo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    iniciarAtendimento,
  } = useFilaAtendimento();

  const chamarPacienteNoPainel = (atendimento: Atendimento) => {
    const local = consultorio.trim();
    if (!local) {
      toast.error('Cadastre ou selecione um consultório antes de chamar.');
      return;
    }
    const nomePaciente = atendimento?.paciente?.nome || 'Paciente';
    const nomeMedico = atendimento?.profissional?.nome
      ? `DR(A). ${atendimento.profissional.nome}`
      : user?.nome || 'MÉDICO';
    notificarPainelAtendimento({
      nome: nomePaciente,
      consultorio: local,
      medico: nomeMedico,
      especialidade: atendimento?.especialidade?.nome || 'CONSULTA GERAL',
    });
    toast.success(`Paciente ${nomePaciente} chamado para ${local.toUpperCase()}`);
  };

  const resumo = useMemo(() => {
    const reavaliacoes = fila.filter((a) => a.status === StatusAtendimento.AGUARDANDO_REAVALIACAO).length;
    const consultas = fila.length - reavaliacoes;
    return { consultas, reavaliacoes };
  }, [fila]);

  const filaVisivel = useMemo(() => {
    const filtrados = !buscaNome.trim()
      ? fila
      : fila.filter((a) => (a.paciente?.nome || '').toLowerCase().includes(buscaNome.toLowerCase()));
    return sortClientRows(filtrados, ordering);
  }, [fila, buscaNome, ordering]);

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  return (
    <ProtectedRoute permission="atendimento:fila:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <HStack gap={3} align="center">
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="healthicons:stethoscope" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                  Fila de Atendimento
                </Heading>
                {!loading && !erro && (
                  <Badge rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" textTransform="none">
                    {totalRegistros} aguardando
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Pacientes aguardando atendimento clínico ou reavaliação médica
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} flexWrap="wrap" justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <SeletorSalaEstacao
              chaveEstacao="estacao_meddocs_sala_atendimento"
              tipoPadrao="CONSULTORIO"
              placeholder="Consultório..."
              onSalaChange={setConsultorio}
            />
          </HStack>
        </Flex>

        {/* KPIs Clicáveis */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} flexShrink={0}>
          {[
            {
              id: 'TODOS' as const,
              label: 'Todos na fila',
              valor: totalRegistros,
              icone: 'lucide:users',
              cor: 'brand',
            },
            {
              id: 'CONSULTAS' as const,
              label: 'Consultas (página)',
              valor: resumo.consultas,
              icone: 'lucide:stethoscope',
              cor: 'emerald',
            },
            {
              id: 'REAVALIACOES' as const,
              label: 'Retornos / Reavaliações',
              valor: resumo.reavaliacoes,
              icone: 'lucide:rotate-ccw',
              cor: 'amber',
            },
          ].map((card) => {
            const ativo = filtroTipo === card.id;
            return (
              <chakra.button
                key={card.id}
                type="button"
                onClick={() => {
                  setFiltroTipo(card.id);
                  setPaginaAtual(1);
                }}
                textAlign="left"
                bg="bg.surface"
                borderWidth="1px"
                borderColor={ativo ? { base: 'brand.500', _dark: 'brand.400' } : 'border.subtle'}
                boxShadow={
                  ativo
                    ? '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)'
                    : 'xs'
                }
                rounded="2xl"
                px={4}
                py={3}
                cursor="pointer"
                transition="all 0.15s ease"
                _hover={{ borderColor: ativo ? 'brand.500' : 'border.strong' }}
              >
                <Flex align="center" justify="space-between" gap={2}>
                  <Text fontSize="xs" fontWeight="medium" color="fg.muted" truncate>
                    {card.label}
                  </Text>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    align="center"
                    justify="center"
                    bg={{ base: `${card.cor}.50`, _dark: `${card.cor}.950/60` }}
                    color={{ base: `${card.cor}.600`, _dark: `${card.cor}.400` }}
                    flexShrink={0}
                  >
                    <Icon icon={card.icone} width={14} height={14} />
                  </Flex>
                </Flex>
                <Text fontSize="2xl" fontWeight="bold" color="fg.primary" lineHeight={1.2} mt={1.5} fontVariantNumeric="tabular-nums">
                  {loading ? '—' : card.valor}
                </Text>
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* Container Principal */}
        <Flex flex={1} minH={0} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" shadow="xs" direction="column" overflow="hidden">
          {/* Toolbar */}
          <Flex
            px={{ base: 4, sm: 5 }}
            py={3.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', md: 'row' }}
            align={{ base: 'stretch', md: 'center' }}
            justify="space-between"
            gap={3}
            flexShrink={0}
          >
            <Box position="relative" flex={1} maxW="md">
              <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none" zIndex={1} display="inline-flex">
                <Icon icon="lucide:search" width={15} height={15} />
              </Box>
              <Input
                type="text"
                placeholder="Filtrar paciente na fila..."
                value={buscaNome}
                onChange={(e) => setBuscaNome(e.target.value)}
                h="38px"
                pl={10}
                pr={8}
                rounded="xl"
                bg="bg.subtle"
                borderColor="border.subtle"
                fontSize="sm"
              />
            </Box>

            <HStack gap={2} justify="flex-end" flexWrap="wrap">
              <Input
                type="date"
                value={dataFila}
                onChange={(e) => {
                  setDataFila(e.target.value);
                  setPaginaAtual(1);
                }}
                w="auto"
                h="36px"
                rounded="xl"
                bg="bg.subtle"
                borderColor="border.subtle"
                fontSize="xs"
              />

              <HStack gap={0.5} p={0.5} bg="bg.subtle" rounded="xl" borderWidth="1px" borderColor="border.subtle">
                <IconButton
                  type="button"
                  size="xs"
                  aria-label="Cards"
                  title="Cards"
                  variant="ghost"
                  rounded="lg"
                  cursor="pointer"
                  bg={viewMode === 'grid' ? 'bg.surface' : 'transparent'}
                  color={viewMode === 'grid' ? 'brand.600' : 'fg.muted'}
                  shadow={viewMode === 'grid' ? 'xs' : 'none'}
                  onClick={() => setViewMode('grid')}
                >
                  <Icon icon="lucide:layout-grid" width={15} height={15} />
                </IconButton>
                <IconButton
                  type="button"
                  size="xs"
                  aria-label="Tabela"
                  title="Tabela"
                  variant="ghost"
                  rounded="lg"
                  cursor="pointer"
                  bg={viewMode === 'list' ? 'bg.surface' : 'transparent'}
                  color={viewMode === 'list' ? 'brand.600' : 'fg.muted'}
                  shadow={viewMode === 'list' ? 'xs' : 'none'}
                  onClick={() => setViewMode('list')}
                >
                  <Icon icon="lucide:table-2" width={15} height={15} />
                </IconButton>
              </HStack>
            </HStack>
          </Flex>

          {/* Conteúdo */}
          <Box flex={1} overflowY="auto" overflowX="auto">
            {loading ? (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} p={5}>
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
              </SimpleGrid>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Não foi possível carregar a fila de atendimento
                </Text>
                <Text fontSize="xs" color="fg.muted" mt={1}>
                  {erro}
                </Text>
              </Flex>
            ) : filaVisivel.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Fila vazia"
                  description="Não há pacientes aguardando atendimento clínico para esta data."
                  icon={<Icon icon="lucide:user-check" width={28} height={28} />}
                />
              </Flex>
            ) : viewMode === 'grid' ? (
              <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} p={5}>
                {filaVisivel.map((atendimento) => {
                  const dataObj = new Date(atendimento?.agendamento?.data_hora || atendimento.criado_em);
                  const horaFormatada = dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                  const isReavaliacao = atendimento.status === StatusAtendimento.AGUARDANDO_REAVALIACAO;
                  const isAvulso = !atendimento.agendamento_id;
                  const isSemTriagem = !triagemObrigatoria && atendimento.status === StatusAtendimento.AGUARDANDO_TRIAGEM;
                  const nomePaciente = atendimento?.paciente?.nome || 'Paciente Desconhecido';
                  const risco = atendimento?.classificacao_risco ? CLASSIFICACAO_RISCO_MAP[atendimento.classificacao_risco] : null;

                  return (
                    <Flex
                      key={atendimento.id}
                      direction="column"
                      justify="space-between"
                      gap={4}
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      p={4}
                      _hover={{ borderColor: 'brand.400', shadow: 'xs' }}
                      transition="all 0.15s"
                    >
                      <Box>
                        <Flex align="center" justify="space-between" gap={2} mb={2.5} flexWrap="wrap">
                          <HStack gap={1.5} flexWrap="wrap">
                            <Badge px={2} py={0.5} rounded="md" fontSize="xs" variant="subtle" colorPalette={isReavaliacao ? 'amber' : 'brand'} fontVariantNumeric="tabular-nums">
                              {horaFormatada} {isReavaliacao ? '• Retorno' : ''}
                            </Badge>
                            {isSemTriagem && (
                              <Badge px={2} py={0.5} rounded="full" fontSize="2xs" variant="subtle" colorPalette="orange">
                                Sem Triagem
                              </Badge>
                            )}
                            <Badge px={2} py={0.5} rounded="full" fontSize="2xs" variant="subtle" colorPalette={isAvulso ? 'gray' : 'emerald'}>
                              {isAvulso ? 'Avulso' : 'Agendado'}
                            </Badge>
                          </HStack>
                          {atendimento?.num_ficha && (
                            <Text fontSize="2xs" fontFamily="mono" color="fg.muted">
                              Ficha {atendimento.num_ficha}
                            </Text>
                          )}
                        </Flex>

                        {risco && (
                          <HStack gap={1.5} mb={2.5}>
                            <Badge colorPalette={risco.colorPalette} variant="solid" rounded="full" px={2} py={0.5} fontSize="2xs">
                              {risco.label}
                            </Badge>
                            {atendimento.fluxograma_triagem && (
                              <Text fontSize="2xs" color="fg.muted" truncate>
                                {atendimento.fluxograma_triagem}
                              </Text>
                            )}
                          </HStack>
                        )}

                        <HStack gap={3} align="flex-start">
                          <Flex
                            w={10}
                            h={10}
                            rounded="xl"
                            bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                            color={{ base: 'brand.600', _dark: 'brand.300' }}
                            align="center"
                            justify="center"
                            fontWeight="bold"
                            fontSize="xs"
                            flexShrink={0}
                          >
                            {obterIniciais(nomePaciente)}
                          </Flex>
                          <Box minW={0}>
                            <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                              {nomePaciente}
                            </Text>
                            <Text fontSize="xs" color="fg.secondary" mt={0.5} truncate>
                              Dr(a). {atendimento?.profissional?.nome || 'Não atribuído'}
                            </Text>
                            <Text fontSize="2xs" color="fg.muted" truncate>
                              {atendimento?.especialidade?.nome || 'Consulta Geral'}
                            </Text>
                          </Box>
                        </HStack>
                      </Box>

                      <HStack gap={2} pt={3} borderTopWidth="1px" borderColor="border.subtle">
                        <Button
                          type="button"
                          size="sm"
                          h="36px"
                          px={3}
                          variant="subtle"
                          colorPalette="emerald"
                          rounded="xl"
                          fontSize="xs"
                          fontWeight="semibold"
                          cursor="pointer"
                          onClick={() => chamarPacienteNoPainel(atendimento)}
                        >
                          <Icon icon="lucide:volume-2" width={14} height={14} />
                          Chamar
                        </Button>
                        <Can permission="atendimento:atualizar">
                          <Button
                            type="button"
                            size="sm"
                            flex={1}
                            h="36px"
                            colorPalette={isReavaliacao ? 'amber' : 'brand'}
                            bg={isReavaliacao ? 'amber.500' : 'brand.600'}
                            _hover={{ bg: isReavaliacao ? 'amber.600' : 'brand.700' }}
                            color="white"
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                            cursor="pointer"
                            onClick={() => iniciarAtendimento(atendimento)}
                          >
                            <Icon icon="lucide:play" width={14} height={14} />
                            {isReavaliacao ? 'Reavaliar' : 'Iniciar Consulta'}
                          </Button>
                        </Can>
                      </HStack>
                    </Flex>
                  );
                })}
              </SimpleGrid>
            ) : (
              <Table.Root size="sm" interactive whiteSpace="nowrap">
                <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle">
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <SortableColumnHeader
                      label="Paciente"
                      field="paciente__nome"
                      ordering={ordering}
                      onSort={toggleSort}
                    />
                    <SortableColumnHeader
                      label="Horário / Status"
                      field="criado_em"
                      ordering={ordering}
                      onSort={toggleSort}
                    />
                    <SortableColumnHeader
                      label="Profissional / Especialidade"
                      field="profissional__nome"
                      ordering={ordering}
                      onSort={toggleSort}
                    />
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {filaVisivel.map((atendimento) => {
                    const dataObj = new Date(atendimento?.agendamento?.data_hora || atendimento.criado_em);
                    const isReavaliacao = atendimento.status === StatusAtendimento.AGUARDANDO_REAVALIACAO;
                    const isSemTriagem = !triagemObrigatoria && atendimento.status === StatusAtendimento.AGUARDANDO_TRIAGEM;
                    const nomePaciente = atendimento?.paciente?.nome || 'Paciente Desconhecido';
                    const risco = atendimento?.classificacao_risco ? CLASSIFICACAO_RISCO_MAP[atendimento.classificacao_risco] : null;

                    return (
                      <Table.Row key={atendimento.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
                        <Table.Cell px={5} py={3.5}>
                          <HStack gap={3}>
                            <Flex
                              w={9}
                              h={9}
                              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                              color={{ base: 'brand.600', _dark: 'brand.300' }}
                              rounded="xl"
                              align="center"
                              justify="center"
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {obterIniciais(nomePaciente)}
                            </Flex>
                            <Box minW={0}>
                              <HStack gap={2}>
                                <Text fontWeight="semibold" color="fg.primary" fontSize="sm" truncate>
                                  {nomePaciente}
                                </Text>
                                {risco && (
                                  <Badge colorPalette={risco.colorPalette} variant="solid" rounded="full" px={2} py={0.5} fontSize="2xs">
                                    {risco.label}
                                  </Badge>
                                )}
                              </HStack>
                              {atendimento?.num_ficha && (
                                <Text fontSize="2xs" color="fg.muted" fontFamily="mono">
                                  Ficha {atendimento.num_ficha}
                                </Text>
                              )}
                            </Box>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px={4} py={3.5}>
                          <HStack gap={1.5}>
                            <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" fontVariantNumeric="tabular-nums">
                              {dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </Text>
                            {isReavaliacao && (
                              <Badge px={2} py={0.5} rounded="full" fontSize="2xs" variant="subtle" colorPalette="amber">
                                Retorno
                              </Badge>
                            )}
                            {isSemTriagem && (
                              <Badge px={2} py={0.5} rounded="full" fontSize="2xs" variant="subtle" colorPalette="orange">
                                Sem Triagem
                              </Badge>
                            )}
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px={4} py={3.5}>
                          <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                            Dr(a). {atendimento?.profissional?.nome || 'Não atribuído'}
                          </Text>
                          <Text fontSize="2xs" color="fg.muted">
                            {atendimento?.especialidade?.nome || 'Consulta Geral'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right">
                          <HStack justify="flex-end" gap={1.5}>
                            <Button
                              type="button"
                              size="xs"
                              variant="subtle"
                              colorPalette="emerald"
                              rounded="lg"
                              px={2.5}
                              fontWeight="semibold"
                              cursor="pointer"
                              onClick={() => chamarPacienteNoPainel(atendimento)}
                            >
                              <Icon icon="lucide:volume-2" width={13} height={13} />
                              Chamar
                            </Button>
                            <Can permission="atendimento:atualizar">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette={isReavaliacao ? 'amber' : 'brand'}
                                rounded="lg"
                                px={2.5}
                                fontWeight="semibold"
                                cursor="pointer"
                                onClick={() => iniciarAtendimento(atendimento)}
                              >
                                <Icon icon="lucide:play" width={13} height={13} />
                                {isReavaliacao ? 'Reavaliar' : 'Atender'}
                              </Button>
                            </Can>
                          </HStack>
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && (
            <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
              <Pagination
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                totalRegistros={totalRegistros}
                onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
              />
            </Box>
          )}
        </Flex>
      </Flex>
    </ProtectedRoute>
  );
}
