'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { agendamentoService } from '@/services/agendamentoService';
import { filaSenhaService } from '@/services/filaSenhaService';
import { Agendamento, StatusAgendamento } from '@/types/assistencial/agendamento';
import { FilaSenha, TipoSenha } from '@/types/assistencial/filaSenha';
import { AberturaFichaModal } from '@/components/abertura-ficha/AberturaFichaModal';
import { FichaExameAberturaModal } from '@/components/ficha-exame/FichaExameAberturaModal';
import { SenhaSelectionModal } from '@/components/fila-senhas/SenhaSelectionModal';
import { GerarSenhaModal } from '@/components/fila-senhas/GerarSenhaModal';
import { Can } from '@/components/Can';
import { CardSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader, sortClientRows, useTableSort } from '@/components/SortableColumnHeader';
import toast from 'react-hot-toast';

type FiltroTipo = 'TODOS' | 'CONSULTA' | 'EXAME';

export default function RecepcaoPage() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [agendamentoSelecionado, setAgendamentoSelecionado] = useState<Agendamento | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtroNome, setFiltroNome] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('TODOS');
  const { ordering, toggleSort } = useTableSort();
  const [isExameModalOpen, setIsExameModalOpen] = useState(false);

  const [isSenhaModalOpen, setIsSenhaModalOpen] = useState(false);
  const [isGerarSenhaModalOpen, setIsGerarSenhaModalOpen] = useState(false);
  const [senhaSelecionada, setSenhaSelecionada] = useState<FilaSenha | null>(null);
  const [senhasAguardando, setSenhasAguardando] = useState<FilaSenha[]>([]);

  async function carregarAgendamentos() {
    setLoading(true);
    try {
      const hoje = new Date().toISOString().split('T')[0];
      const res = await agendamentoService.listar(0, 100, hoje, StatusAgendamento.EM_ANDAMENTO);
      setAgendamentos(res.dados);
    } catch {
      toast.error('Erro ao carregar fila da recepção.');
    } finally {
      setLoading(false);
    }
  }

  async function carregarSenhasAguardando() {
    try {
      const senhas = await filaSenhaService.listar();
      setSenhasAguardando(senhas);
      if (senhas.length > 0) {
        setIsSenhaModalOpen(true);
      }
    } catch {
      // Silencioso - senhas são opcionais
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => {
      carregarAgendamentos();
      carregarSenhasAguardando();
    });
  }, []);

  const handleAbrirFicha = (agendamento?: Agendamento, senhaId?: number) => {
    setAgendamentoSelecionado(agendamento || null);
    setSenhaSelecionada(senhaId ? senhasAguardando.find((s) => s.id === senhaId) || null : null);
    setIsModalOpen(true);
  };

  const handleAbrirFichaExame = (agendamento?: Agendamento, senhaId?: number) => {
    setAgendamentoSelecionado(agendamento || null);
    setSenhaSelecionada(senhaId ? senhasAguardando.find((s) => s.id === senhaId) || null : null);
    setIsExameModalOpen(true);
  };

  const handleSenhaCalled = (senha: FilaSenha) => {
    setIsSenhaModalOpen(false);
    setSenhaSelecionada(senha);
    if (senha.tipo === TipoSenha.EXAME) {
      handleAbrirFichaExame(undefined, senha.id);
    } else {
      handleAbrirFicha(undefined, senha.id);
    }
  };

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const resumo = useMemo(() => {
    const exames = agendamentos.filter((a) => a.tipo === 'EXAME').length;
    const consultas = agendamentos.length - exames;
    return { consultas, exames };
  }, [agendamentos]);

  const agendamentosFiltrados = useMemo(() => {
    const filtrados = agendamentos.filter((a) => {
      const matchNome = (a.paciente?.nome || '').toLowerCase().includes(filtroNome.toLowerCase());
      const matchTipo =
        filtroTipo === 'TODOS' ||
        (filtroTipo === 'EXAME' ? a.tipo === 'EXAME' : a.tipo !== 'EXAME');
      return matchNome && matchTipo;
    });
    return sortClientRows(filtrados, ordering);
  }, [agendamentos, filtroNome, filtroTipo, ordering]);

  return (
    <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
      {/* Cabeçalho + Ações Principais */}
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
            <Icon icon="material-symbols:clinical-notes-sharp" width={20} height={20} />
          </Flex>
          <Box>
            <HStack gap={2.5} align="center">
              <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                Abertura de Ficha
              </Heading>
              {!loading && (
                <Badge rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" textTransform="none">
                  {agendamentosFiltrados.length} aguardando
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color="fg.muted">
              Recepção para abertura de fichas de atendimento clínico e exames
            </Text>
          </Box>
        </HStack>

        <HStack gap={2} flexWrap="wrap" justify={{ base: 'flex-start', lg: 'flex-end' }}>
          <Can permission="fila:criar">
            <Button
              type="button"
              size="sm"
              variant="subtle"
              colorPalette="emerald"
              h="38px"
              px={3.5}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              cursor="pointer"
              title="Gerar senha de atendimento ou fixar guichê deste PC"
              onClick={() => setIsGerarSenhaModalOpen(true)}
            >
              <Icon icon="lucide:ticket-plus" width={15} height={15} />
              Gerar Senha
            </Button>
          </Can>

          {senhasAguardando.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="subtle"
              colorPalette="amber"
              h="38px"
              px={3.5}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              cursor="pointer"
              onClick={() => setIsSenhaModalOpen(true)}
            >
              <Icon icon="lucide:ticket" width={15} height={15} />
              Senhas ({senhasAguardando.length})
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            h="38px"
            px={3.5}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            cursor="pointer"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            onClick={() => handleAbrirFichaExame()}
          >
            <Icon icon="lucide:file-pen-line" width={15} height={15} />
            Ficha de Exame
          </Button>

          <Button
            type="button"
            size="sm"
            colorPalette="brand"
            bg="brand.600"
            color="white"
            h="38px"
            px={4}
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            shadow="xs"
            cursor="pointer"
            _hover={{ bg: 'brand.700' }}
            onClick={() => handleAbrirFicha()}
          >
            <Icon icon="lucide:file-plus-2" width={15} height={15} />
            Nova Ficha
          </Button>
        </HStack>
      </Flex>

      {/* KPIs Clicáveis */}
      <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3} flexShrink={0}>
        {[
          {
            id: 'TODOS' as const,
            label: 'Aguardando ficha',
            valor: agendamentos.length,
            icone: 'lucide:users',
            cor: 'brand',
            ativo: filtroTipo === 'TODOS',
            onClick: () => setFiltroTipo('TODOS'),
          },
          {
            id: 'CONSULTA' as const,
            label: 'Consultas',
            valor: resumo.consultas,
            icone: 'lucide:stethoscope',
            cor: 'emerald',
            ativo: filtroTipo === 'CONSULTA',
            onClick: () => setFiltroTipo('CONSULTA'),
          },
          {
            id: 'EXAME' as const,
            label: 'Exames',
            valor: resumo.exames,
            icone: 'lucide:microscope',
            cor: 'indigo',
            ativo: filtroTipo === 'EXAME',
            onClick: () => setFiltroTipo('EXAME'),
          },
          {
            id: 'SENHAS' as const,
            label: 'Senhas na fila',
            valor: senhasAguardando.length,
            icone: 'lucide:ticket',
            cor: 'amber',
            ativo: false,
            onClick: () => setIsSenhaModalOpen(true),
          },
        ].map((card) => (
          <chakra.button
            key={card.id}
            type="button"
            onClick={card.onClick}
            textAlign="left"
            bg="bg.surface"
            borderWidth="1px"
            borderColor={card.ativo ? { base: 'brand.500', _dark: 'brand.400' } : 'border.subtle'}
            boxShadow={
              card.ativo
                ? '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)'
                : 'xs'
            }
            rounded="2xl"
            px={4}
            py={3}
            cursor="pointer"
            transition="all 0.15s ease"
            _hover={{ borderColor: card.ativo ? 'brand.500' : 'border.strong' }}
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
        ))}
      </SimpleGrid>

      {/* Container Principal */}
      <Flex
        flex={1}
        direction="column"
        minH={0}
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="xs"
        overflow="hidden"
      >
        {/* Toolbar */}
        <Flex
          px={{ base: 4, sm: 5 }}
          py={3.5}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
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
              placeholder="Pesquisar paciente na fila de espera..."
              value={filtroNome}
              onChange={(e) => setFiltroNome(e.target.value)}
              h="38px"
              pl={10}
              pr={9}
              rounded="xl"
              bg="bg.subtle"
              borderColor="border.subtle"
              fontSize="sm"
            />
            {filtroNome && (
              <IconButton
                type="button"
                aria-label="Limpar busca"
                variant="ghost"
                size="xs"
                onClick={() => setFiltroNome('')}
                position="absolute"
                right={1.5}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
              >
                <Icon icon="lucide:x" width={14} height={14} />
              </IconButton>
            )}
          </Box>

          <HStack gap={2} justify="flex-end">
            <HStack gap={0.5} p={0.5} bg="bg.subtle" rounded="xl" borderWidth="1px" borderColor="border.subtle">
              <IconButton
                type="button"
                size="xs"
                aria-label="Visualização em grade"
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
                aria-label="Visualização em tabela"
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

            <IconButton
              type="button"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="xl"
              borderColor="border.subtle"
              color="fg.secondary"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              disabled={loading}
              cursor="pointer"
              onClick={() => carregarAgendamentos()}
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={15} height={15} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Lista / Cards */}
        <Box flex={1} overflow="auto" w="full">
          {loading ? (
            <SimpleGrid p={5} columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </SimpleGrid>
          ) : agendamentosFiltrados.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={6}>
              <EmptyState
                title={filtroNome ? 'Nenhum paciente encontrado' : 'Fila vazia'}
                description={
                  filtroNome
                    ? 'Verifique os termos da pesquisa e tente novamente.'
                    : 'Aguardando check-in de pacientes para abertura de ficha.'
                }
                icon={<Icon icon="lucide:clock" width={28} height={28} />}
              />
            </Flex>
          ) : viewMode === 'grid' ? (
            <SimpleGrid p={5} columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
              {agendamentosFiltrados.map((agendamento) => {
                const dataObj = new Date(agendamento.data_hora);
                const horaFormatada = dataObj.toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const isExame = agendamento.tipo === 'EXAME';

                return (
                  <Flex
                    key={agendamento.id}
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="2xl"
                    p={4}
                    _hover={{ borderColor: 'brand.400', shadow: 'xs' }}
                    transition="all 0.15s"
                    direction="column"
                    justify="space-between"
                    gap={4}
                  >
                    <Box>
                      <Flex align="center" justify="space-between" gap={2} mb={3}>
                        <HStack gap={1.5}>
                          <Badge px={2} py={0.5} rounded="md" fontSize="xs" variant="subtle" colorPalette="brand" fontVariantNumeric="tabular-nums">
                            {horaFormatada}
                          </Badge>
                          <Badge px={2} py={0.5} rounded="full" fontSize="2xs" variant="subtle" colorPalette={isExame ? 'indigo' : 'amber'}>
                            {isExame ? 'Exame' : 'Consulta'}
                          </Badge>
                        </HStack>
                      </Flex>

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
                          {obterIniciais(agendamento.paciente?.nome)}
                        </Flex>
                        <Box minW={0}>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary" lineClamp={1}>
                            {agendamento.paciente?.nome || 'Paciente Desconhecido'}
                          </Text>
                          <Text fontSize="xs" color="fg.secondary" mt={0.5} lineClamp={1}>
                            Dr(a). {agendamento.profissional?.nome || 'Não atribuído'}
                          </Text>
                          <Text fontSize="2xs" color="fg.muted">
                            {agendamento.especialidade?.nome}
                          </Text>
                        </Box>
                      </HStack>
                    </Box>

                    <Box pt={3} borderTopWidth="1px" borderColor="border.subtle">
                      <Button
                        type="button"
                        size="sm"
                        w="full"
                        h="36px"
                        rounded="xl"
                        colorPalette="brand"
                        bg="brand.600"
                        color="white"
                        fontSize="xs"
                        fontWeight="semibold"
                        cursor="pointer"
                        _hover={{ bg: 'brand.700' }}
                        onClick={() =>
                          isExame
                            ? handleAbrirFichaExame(agendamento)
                            : handleAbrirFicha(agendamento)
                        }
                      >
                        <Icon icon={isExame ? 'lucide:file-pen-line' : 'lucide:play'} width={14} height={14} />
                        {isExame ? 'Abrir Ficha de Exame' : 'Abrir Ficha de Atendimento'}
                      </Button>
                    </Box>
                  </Flex>
                );
              })}
            </SimpleGrid>
          ) : (
            <Table.Root size="sm" interactive whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg="bg.subtle" zIndex={10}>
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  <SortableColumnHeader
                    label="Paciente"
                    field="paciente__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="Horário"
                    field="data_hora"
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
              <Table.Body fontSize="sm">
                {agendamentosFiltrados.map((agendamento) => {
                  const dataObj = new Date(agendamento.data_hora);
                  const isExame = agendamento.tipo === 'EXAME';
                  return (
                    <Table.Row key={agendamento.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
                      <Table.Cell px={5} py={3.5}>
                        <HStack gap={3}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="xl"
                            bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                            color={{ base: 'brand.600', _dark: 'brand.300' }}
                            align="center"
                            justify="center"
                            fontWeight="bold"
                            fontSize="xs"
                            flexShrink={0}
                          >
                            {obterIniciais(agendamento.paciente?.nome)}
                          </Flex>
                          <Box>
                            <Text fontWeight="semibold" color="fg.primary">
                              {agendamento.paciente?.nome}
                            </Text>
                            <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" variant="subtle" colorPalette={isExame ? 'indigo' : 'brand'}>
                              {isExame ? 'Exame' : 'Consulta'}
                            </Badge>
                          </Box>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5}>
                        <Badge px={2} py={0.5} rounded="md" fontSize="xs" variant="subtle" colorPalette="brand" fontVariantNumeric="tabular-nums">
                          {dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                          Dr(a). {agendamento.profissional?.nome}
                        </Text>
                        <Text fontSize="2xs" color="fg.muted">
                          {agendamento.especialidade?.nome}
                        </Text>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} textAlign="right">
                        <Button
                          type="button"
                          size="xs"
                          variant="subtle"
                          colorPalette="brand"
                          rounded="lg"
                          px={2.5}
                          fontWeight="semibold"
                          cursor="pointer"
                          onClick={() =>
                            isExame
                              ? handleAbrirFichaExame(agendamento)
                              : handleAbrirFicha(agendamento)
                          }
                        >
                          <Icon icon={isExame ? 'lucide:file-pen-line' : 'lucide:play'} width={13} height={13} />
                          {isExame ? 'Ficha de Exame' : 'Abrir Ficha'}
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>
      </Flex>

      {/* Modais */}
      <GerarSenhaModal
        isOpen={isGerarSenhaModalOpen}
        onClose={() => setIsGerarSenhaModalOpen(false)}
        onSenhaGerada={(nova) => setSenhasAguardando((prev) => [...prev, nova])}
      />
      <SenhaSelectionModal
        isOpen={isSenhaModalOpen}
        onClose={() => setIsSenhaModalOpen(false)}
        onSenhaCalled={handleSenhaCalled}
      />
      <AberturaFichaModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSenhaSelecionada(null);
          carregarSenhasAguardando();
        }}
        onSuccess={() => {
          carregarAgendamentos();
          setIsModalOpen(false);
          setSenhaSelecionada(null);
          carregarSenhasAguardando();
        }}
        agendamentoBase={agendamentoSelecionado}
        senhaId={senhaSelecionada?.id}
      />
      <FichaExameAberturaModal
        isOpen={isExameModalOpen}
        onClose={() => {
          setIsExameModalOpen(false);
          setSenhaSelecionada(null);
          carregarSenhasAguardando();
        }}
        onSuccess={() => {
          carregarAgendamentos();
          setIsExameModalOpen(false);
          setSenhaSelecionada(null);
          carregarSenhasAguardando();
        }}
        agendamentoBase={agendamentoSelecionado}
        senhaId={senhaSelecionada?.id}
      />
    </Flex>
  );
}
