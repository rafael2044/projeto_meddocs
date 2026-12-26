'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { Agendamento } from '@/types/assistencial/agendamento';
import { FilaSenha, TipoSenha } from '@/types/assistencial/filaSenha';
import { AberturaFichaModal } from '@/components/abertura-ficha/AberturaFichaModal';
import { AgendamentoSenhaModal } from '@/components/abertura-ficha/AgendamentoSenhaModal';
import { CancelarFichaModal } from '@/components/abertura-ficha/CancelarFichaModal';
import { FichaExameAberturaModal } from '@/components/ficha-exame/FichaExameAberturaModal';
import { AtendimentoViewModal } from '@/components/atendimento/AtendimentoViewModal';
import { FichaExameViewModal } from '@/components/ficha-exame/FichaExameViewModal';
import { Atendimento } from '@/types/assistencial/atendimento';
import { SenhaSelectionModal } from '@/components/fila-senhas/SenhaSelectionModal';
import { GerarSenhaModal } from '@/components/fila-senhas/GerarSenhaModal';
import { Can } from '@/components/Can';
import { CardSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader, sortClientRows, useTableSort } from '@/components/SortableColumnHeader';
import toast from 'react-hot-toast';

type FiltroTipo = 'TODOS' | 'CONSULTA' | 'EXAME';

function obterDataLocal() {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
}

export default function RecepcaoPage() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [checkinObrigatorio, setCheckinObrigatorio] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCancelarFichaOpen, setIsCancelarFichaOpen] = useState(false);
  const [agendamentoSelecionado, setAgendamentoSelecionado] = useState<Agendamento | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtroNome, setFiltroNome] = useState('');
  const [filtroData, setFiltroData] = useState(obterDataLocal);
  const sequenciaBusca = useRef(0);
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('TODOS');
  const { ordering, toggleSort } = useTableSort();
  const [isExameModalOpen, setIsExameModalOpen] = useState(false);
  const [atendimentoParaImpressao, setAtendimentoParaImpressao] = useState<Atendimento | null>(null);
  const [fichaExameParaImpressaoId, setFichaExameParaImpressaoId] = useState<number | null>(null);

  const [isSenhaModalOpen, setIsSenhaModalOpen] = useState(false);
  const [isGerarSenhaModalOpen, setIsGerarSenhaModalOpen] = useState(false);
  const [senhaSelecionada, setSenhaSelecionada] = useState<FilaSenha | null>(null);
  const [senhaParaAgendamento, setSenhaParaAgendamento] = useState<FilaSenha | null>(null);
  const [senhasAguardando, setSenhasAguardando] = useState<FilaSenha[]>([]);

  const carregarAgendamentos = useCallback(async () => {
    const sequencia = ++sequenciaBusca.current;
    setLoading(true);
    try {
      const res = await agendamentoService.listarParaAberturaFicha(filtroData);
      if (sequencia !== sequenciaBusca.current) return;
      setAgendamentos(res.dados);
      setCheckinObrigatorio(res.checkin_obrigatorio);
    } catch {
      if (sequencia !== sequenciaBusca.current) return;
      setAgendamentos([]);
      toast.error('Erro ao carregar fila da recepção.');
    } finally {
      if (sequencia === sequenciaBusca.current) setLoading(false);
    }
  }, [filtroData]);

  useEffect(() => {
    void carregarAgendamentos();
    return () => { sequenciaBusca.current += 1; };
  }, [carregarAgendamentos]);

  async function carregarSenhasAguardando(abrirSeHouver = true) {
    try {
      const senhas = await filaSenhaService.listar();
      setSenhasAguardando(senhas);
      if (abrirSeHouver && senhas.length > 0) {
        setIsSenhaModalOpen(true);
      }
    } catch {
      // Silencioso - senhas são opcionais
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => {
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
    setIsModalOpen(false);
    setIsExameModalOpen(false);
    setAgendamentoSelecionado(null);
    setSenhaSelecionada(senha);
    setSenhaParaAgendamento(senha);
  };

  const continuarAberturaComSenha = (agendamento: Agendamento | null) => {
    const senha = senhaParaAgendamento;
    if (!senha) return;
    setSenhaParaAgendamento(null);
    setAgendamentoSelecionado(agendamento);
    setSenhaSelecionada(senha);
    if (agendamento) void carregarAgendamentos();
    if (senha.tipo === TipoSenha.EXAME) {
      setIsExameModalOpen(true);
    } else {
      setIsModalOpen(true);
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
      const matchNome = (a.paciente?.nome || a.nome_paciente || '').toLowerCase().includes(filtroNome.toLowerCase());
      const matchTipo =
        filtroTipo === 'TODOS' ||
        (filtroTipo === 'EXAME' ? a.tipo === 'EXAME' : a.tipo !== 'EXAME');
      return matchNome && matchTipo;
    });
    return sortClientRows(filtrados, ordering);
  }, [agendamentos, filtroNome, filtroTipo, ordering]);

  return (
    <Flex
      as="main"
      direction="column"
      h="calc(100vh - 5.5rem)"
      minH={0}
      bg="bg.surface"
      color="fg.primary"
      borderWidth="1px"
      borderColor="border.subtle"
      rounded="md"
      overflow="hidden"
      style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
    >
      {/* Cabeçalho Editorial */}
      <Flex
        px={{ base: 5, md: 7 }}
        py={{ base: 4, md: 5 }}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        direction={{ base: 'column', lg: 'row' }}
        align={{ base: 'stretch', lg: 'flex-end' }}
        justify="space-between"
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
            color={{ base: 'brand.600', _dark: 'brand.400' }}
            mb={1}
          >
            RECEPÇÃO ASSISTENCIAL • MEDDOCS
          </Text>
          <HStack gap={3} align="baseline" flexWrap="wrap">
            <Heading
              as="h1"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="700"
              letterSpacing="-0.02em"
              lineHeight={1.15}
              color="fg.primary"
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Abertura de Ficha
            </Heading>
            {!loading && (
              <Badge
                rounded="sm"
                px={2}
                py={0.5}
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                fontVariantNumeric="tabular-nums"
                letterSpacing="0.06em"
                textTransform="uppercase"
                bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                color={{ base: 'brand.700', _dark: 'brand.300' }}
                borderWidth="1px"
                borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              >
                {agendamentosFiltrados.length} aguardando
              </Badge>
            )}
          </HStack>
          <Text fontSize="xs" color="fg.muted" mt={1}>
            Recepção para abertura de fichas de atendimento clínico e exames
          </Text>
        </Box>

        <HStack gap={2} flexWrap="wrap" justify={{ base: 'flex-start', lg: 'flex-end' }}>
          <Can permissions={['atendimento:criar', 'ficha_exame:criar']}>
            <Button type="button" h="36px" rounded="sm" variant="outline" color={{ base: 'rose.600', _dark: 'rose.400' }} onClick={() => setIsCancelarFichaOpen(true)}>
              <Icon icon="lucide:circle-x" width={16} height={16} />Cancelar Ficha
            </Button>
          </Can>
          <Can permission="fila:criar">
            <Button
              type="button"
              size="sm"
              variant="outline"
              h="36px"
              px={3}
              rounded="sm"
              fontSize="xs"
              fontWeight="semibold"
              borderColor={{ base: 'emerald.300', _dark: 'emerald.800' }}
              bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
              color={{ base: 'emerald.700', _dark: 'emerald.300' }}
              cursor="pointer"
              title="Gerar senha de atendimento ou fixar guichê deste PC"
              _hover={{ bg: { base: 'emerald.100', _dark: 'emerald.900/50' } }}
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
              variant="outline"
              h="36px"
              px={3}
              rounded="sm"
              fontSize="xs"
              fontWeight="semibold"
              borderColor={{ base: 'amber.300', _dark: 'amber.800' }}
              bg={{ base: 'amber.50', _dark: 'amber.950/35' }}
              color={{ base: 'amber.700', _dark: 'amber.300' }}
              cursor="pointer"
              _hover={{ bg: { base: 'amber.100', _dark: 'amber.900/50' } }}
              onClick={() => setIsSenhaModalOpen(true)}
            >
              <Icon icon="lucide:ticket" width={15} height={15} />
              <Text as="span" fontVariantNumeric="tabular-nums">
                Senhas ({senhasAguardando.length})
              </Text>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            h="36px"
            px={3.5}
            rounded="sm"
            fontSize="xs"
            fontWeight="semibold"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            cursor="pointer"
            _hover={{ bg: 'bg.subtle', color: 'fg.primary', borderColor: 'border.strong' }}
            onClick={() => handleAbrirFichaExame()}
          >
            <Icon icon="lucide:file-pen-line" width={15} height={15} />
            Ficha de Exame
          </Button>

          <Button
            type="button"
            size="sm"
            bg={{ base: 'brand.600', _dark: 'brand.500' }}
            color="white"
            h="36px"
            px={4}
            rounded="sm"
            fontSize="xs"
            fontWeight="semibold"
            cursor="pointer"
            _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
            onClick={() => handleAbrirFicha()}
          >
            <Icon icon="lucide:file-plus-2" width={15} height={15} />
            Nova Ficha
          </Button>
        </HStack>
      </Flex>

      {/* Faixa de KPIs — 4 colunas com divisórias de 1px */}
      <SimpleGrid
        columns={{ base: 2, lg: 4 }}
        borderBottomWidth="1px"
        borderColor="border.subtle"
        flexShrink={0}
      >
        {[
          {
            id: 'TODOS' as const,
            codigo: '01 / AGUARDANDO FICHA',
            nota: 'Total na data selecionada',
            valor: agendamentos.length,
            ativo: filtroTipo === 'TODOS',
            onClick: () => setFiltroTipo('TODOS'),
          },
          {
            id: 'CONSULTA' as const,
            codigo: '02 / CONSULTAS',
            nota: 'Atendimentos clínicos',
            valor: resumo.consultas,
            ativo: filtroTipo === 'CONSULTA',
            onClick: () => setFiltroTipo('CONSULTA'),
          },
          {
            id: 'EXAME' as const,
            codigo: '03 / EXAMES',
            nota: 'Procedimentos diagnósticos',
            valor: resumo.exames,
            ativo: filtroTipo === 'EXAME',
            onClick: () => setFiltroTipo('EXAME'),
          },
          {
            id: 'SENHAS' as const,
            codigo: '04 / SENHAS NA FILA',
            nota: 'Clique para chamar guichê',
            valor: senhasAguardando.length,
            ativo: false,
            onClick: () => setIsSenhaModalOpen(true),
          },
        ].map((card, index) => (
          <chakra.button
            key={card.id}
            type="button"
            onClick={card.onClick}
            textAlign="left"
            position="relative"
            px={{ base: 4, md: 6 }}
            py={3.5}
            bg={card.ativo ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'bg.surface'}
            borderRightWidth={{ base: index % 2 === 0 ? '1px' : '0', lg: index < 3 ? '1px' : '0' }}
            borderBottomWidth={{ base: index < 2 ? '1px' : '0', lg: '0' }}
            borderColor="border.subtle"
            cursor="pointer"
            transition="background 0.15s ease"
            _hover={{
              bg: card.ativo
                ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                : { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
            }}
          >
            {card.ativo && (
              <Box
                position="absolute"
                left={0}
                right={0}
                bottom={0}
                h="2px"
                bg={{ base: 'brand.600', _dark: 'brand.400' }}
              />
            )}
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.1em"
              textTransform="uppercase"
              color={card.ativo ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
              truncate
            >
              {card.codigo}
            </Text>
            <Text
              fontSize="2xl"
              fontFamily="mono"
              fontWeight="700"
              color="fg.primary"
              lineHeight={1.2}
              mt={1}
              fontVariantNumeric="tabular-nums"
            >
              {loading ? '—' : card.valor}
            </Text>
            <Text fontSize="11px" color="fg.muted" mt={0.5} truncate>
              {card.nota}
            </Text>
          </chakra.button>
        ))}
      </SimpleGrid>

      {/* Barra de Filtros & Busca */}
      <Flex
        px={{ base: 5, md: 7 }}
        py={3}
        bg="bg.subtle"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        direction={{ base: 'column', sm: 'row' }}
        align={{ base: 'stretch', sm: 'center' }}
        justify="space-between"
        gap={3}
        flexShrink={0}
        flexWrap="wrap"
      >
        <HStack gap={2} flexShrink={0}>
          <chakra.label htmlFor="abertura-ficha-data" fontSize="10px" fontFamily="mono" fontWeight="700" color="fg.muted" letterSpacing="0.08em">DATA</chakra.label>
          <Input
            id="abertura-ficha-data"
            type="date"
            value={filtroData}
            onChange={(event) => { if (event.target.value) setFiltroData(event.target.value); }}
            h="36px"
            w="165px"
            px={3}
            rounded="sm"
            bg="bg.surface"
            borderColor="border.subtle"
            color="fg.primary"
            fontSize="xs"
            fontFamily="mono"
            fontVariantNumeric="tabular-nums"
            _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
          />
          <Button type="button" variant="outline" h="36px" rounded="sm" fontSize="xs" onClick={() => setFiltroData(obterDataLocal())}>Hoje</Button>
        </HStack>
        <Box position="relative" flex={1} maxW="md">
          <Box
            position="absolute"
            left={3}
            top="50%"
            transform="translateY(-50%)"
            color="fg.muted"
            pointerEvents="none"
            zIndex={1}
            display="inline-flex"
          >
            <Icon icon="lucide:search" width={15} height={15} />
          </Box>
          <Input
            type="text"
            placeholder="Pesquisar paciente na fila de espera..."
            value={filtroNome}
            onChange={(e) => setFiltroNome(e.target.value)}
            h="36px"
            pl={9}
            pr={8}
            rounded="sm"
            bg="bg.surface"
            borderColor="border.subtle"
            fontSize="sm"
            _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
          />
          {filtroNome && (
            <IconButton
              type="button"
              aria-label="Limpar busca"
              variant="ghost"
              size="xs"
              rounded="sm"
              onClick={() => setFiltroNome('')}
              position="absolute"
              right={1}
              top="50%"
              transform="translateY(-50%)"
              color="fg.muted"
            >
              <Icon icon="lucide:x" width={14} height={14} />
            </IconButton>
          )}
        </Box>

        <HStack gap={2} justify="flex-end">
          <HStack gap={0.5} p={0.5} bg="bg.surface" rounded="sm" borderWidth="1px" borderColor="border.subtle">
            <IconButton
              type="button"
              size="xs"
              h="28px"
              w="28px"
              minW="28px"
              aria-label="Visualização em grade"
              title="Cards"
              variant="ghost"
              rounded="sm"
              cursor="pointer"
              bg={viewMode === 'grid' ? { base: 'brand.50', _dark: 'brand.950/50' } : 'transparent'}
              color={viewMode === 'grid' ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
              onClick={() => setViewMode('grid')}
            >
              <Icon icon="lucide:layout-grid" width={14} height={14} />
            </IconButton>
            <IconButton
              type="button"
              size="xs"
              h="28px"
              w="28px"
              minW="28px"
              aria-label="Visualização em tabela"
              title="Tabela"
              variant="ghost"
              rounded="sm"
              cursor="pointer"
              bg={viewMode === 'list' ? { base: 'brand.50', _dark: 'brand.950/50' } : 'transparent'}
              color={viewMode === 'list' ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
              onClick={() => setViewMode('list')}
            >
              <Icon icon="lucide:table-2" width={14} height={14} />
            </IconButton>
          </HStack>

          <IconButton
            type="button"
            variant="outline"
            size="sm"
            h="36px"
            w="36px"
            minW="36px"
            rounded="sm"
            bg="bg.surface"
            borderColor="border.subtle"
            color="fg.secondary"
            aria-label="Atualizar lista"
            title="Atualizar lista"
            disabled={loading}
            cursor="pointer"
            onClick={() => carregarAgendamentos()}
            _hover={{ bg: 'bg.subtle', color: 'fg.primary', borderColor: 'border.strong' }}
          >
            <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
              <Icon icon="lucide:refresh-cw" width={15} height={15} />
            </Box>
          </IconButton>
        </HStack>
      </Flex>

      {/* Lista / Cards */}
      <Box flex={1} minH={0} overflow="auto" w="full">
        {loading ? (
          <SimpleGrid p={{ base: 5, md: 6 }} columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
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
                  : checkinObrigatorio ? 'Nenhum agendamento com check-in na data selecionada.' : 'Nenhum agendamento disponível para abertura de ficha na data selecionada.'
              }
              icon={<Icon icon="lucide:clock" width={28} height={28} />}
            />
          </Flex>
        ) : viewMode === 'grid' ? (
          <SimpleGrid p={{ base: 5, md: 6 }} columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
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
                  rounded="sm"
                  p={4}
                  _hover={{ borderColor: 'border.strong' }}
                  transition="border-color 0.15s"
                  direction="column"
                  justify="space-between"
                  gap={4}
                >
                  <Box>
                    <Flex align="center" justify="space-between" gap={2} mb={3}>
                      <HStack gap={1.5}>
                        <Badge
                          px={2}
                          py={0.5}
                          rounded="sm"
                          fontFamily="mono"
                          fontSize="10px"
                          fontWeight="700"
                          fontVariantNumeric="tabular-nums"
                          bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                        >
                          {horaFormatada}
                        </Badge>
                        <Badge
                          px={2}
                          py={0.5}
                          rounded="sm"
                          fontFamily="mono"
                          fontSize="10px"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          textTransform="uppercase"
                          bg={
                            isExame
                              ? { base: 'amber.50', _dark: 'amber.950/40' }
                              : { base: 'emerald.50', _dark: 'emerald.950/40' }
                          }
                          color={
                            isExame
                              ? { base: 'amber.700', _dark: 'amber.300' }
                              : { base: 'emerald.700', _dark: 'emerald.300' }
                          }
                          borderWidth="1px"
                          borderColor={
                            isExame
                              ? { base: 'amber.200', _dark: 'amber.800' }
                              : { base: 'emerald.200', _dark: 'emerald.800' }
                          }
                        >
                          {isExame ? 'EXAME' : 'CONSULTA'}
                        </Badge>
                      </HStack>
                    </Flex>

                    <HStack gap={3} align="flex-start">
                      <Flex
                        w="36px"
                        h="36px"
                        rounded="sm"
                        bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                        align="center"
                        justify="center"
                        fontFamily="mono"
                        fontWeight="700"
                        fontSize="xs"
                        flexShrink={0}
                      >
                        {obterIniciais(agendamento.paciente?.nome || agendamento.nome_paciente)}
                      </Flex>
                      <Box minW={0}>
                        <Text fontSize="sm" fontWeight="semibold" color="fg.primary" lineClamp={1}>
                          {agendamento.paciente?.nome || agendamento.nome_paciente}
                          {!agendamento.paciente_id && <Text as="span" display="block" fontSize="10px" fontFamily="mono" color={{ base: 'amber.700', _dark: 'amber.400' }}>SEM CADASTRO VINCULADO</Text>}
                        </Text>
                        <Text fontSize="xs" color="fg.secondary" mt={0.5} lineClamp={1}>
                          Dr(a). {agendamento.profissional?.nome || 'Não atribuído'}
                        </Text>
                        <Text fontSize="11px" color="fg.muted">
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
                      h="34px"
                      rounded="sm"
                      bg={{ base: 'brand.600', _dark: 'brand.500' }}
                      color="white"
                      fontSize="xs"
                      fontWeight="semibold"
                      cursor="pointer"
                      _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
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
                <Table.ColumnHeader
                  px={5}
                  py={3}
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color="fg.muted"
                  textAlign="right"
                >
                  Ações
                </Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body fontSize="sm">
              {agendamentosFiltrados.map((agendamento) => {
                const dataObj = new Date(agendamento.data_hora);
                const isExame = agendamento.tipo === 'EXAME';
                return (
                  <Table.Row
                    key={agendamento.id}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    _hover={{ bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                  >
                    <Table.Cell px={5} py={3}>
                      <HStack gap={3}>
                        <Flex
                          w="32px"
                          h="32px"
                          rounded="sm"
                          bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                          align="center"
                          justify="center"
                          fontFamily="mono"
                          fontWeight="700"
                          fontSize="xs"
                          flexShrink={0}
                        >
                          {obterIniciais(agendamento.paciente?.nome || agendamento.nome_paciente)}
                        </Flex>
                        <Box>
                          <Text fontWeight="semibold" color="fg.primary" fontSize="sm">
                            {agendamento.paciente?.nome || agendamento.nome_paciente}
                          </Text>
                          <Badge
                            mt={0.5}
                            px={1.5}
                            py={0}
                            rounded="sm"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            textTransform="uppercase"
                            bg={
                              isExame
                                ? { base: 'amber.50', _dark: 'amber.950/40' }
                                : { base: 'emerald.50', _dark: 'emerald.950/40' }
                            }
                            color={
                              isExame
                                ? { base: 'amber.700', _dark: 'amber.300' }
                                : { base: 'emerald.700', _dark: 'emerald.300' }
                            }
                          >
                            {isExame ? 'EXAME' : 'CONSULTA'}
                          </Badge>
                        </Box>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell px={4} py={3}>
                      <Badge
                        px={2}
                        py={0.5}
                        rounded="sm"
                        fontFamily="mono"
                        fontSize="11px"
                        fontWeight="700"
                        fontVariantNumeric="tabular-nums"
                        bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                      >
                        {dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell px={4} py={3}>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                        Dr(a). {agendamento.profissional?.nome}
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        {agendamento.especialidade?.nome}
                      </Text>
                    </Table.Cell>
                    <Table.Cell px={5} py={3} textAlign="right">
                      <Button
                        type="button"
                        size="xs"
                        h="30px"
                        rounded="sm"
                        px={3}
                        bg={{ base: 'brand.600', _dark: 'brand.500' }}
                        color="white"
                        fontWeight="semibold"
                        cursor="pointer"
                        _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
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

      {/* Rodapé Editorial */}
      {!loading && (
        <Flex
          px={{ base: 5, md: 7 }}
          py={2.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="space-between"
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.muted">
            {agendamentosFiltrados.length} DE {agendamentos.length} REGISTROS NA FILA
          </Text>
          <Text fontSize="10px" fontFamily="mono" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
            FILTRO: {filtroTipo}
          </Text>
        </Flex>
      )}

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
      {isCancelarFichaOpen && <CancelarFichaModal onClose={() => setIsCancelarFichaOpen(false)} onSuccess={() => { carregarAgendamentos(); }} />}
      {senhaParaAgendamento && <AgendamentoSenhaModal key={senhaParaAgendamento.id} senha={senhaParaAgendamento} onSelecionar={continuarAberturaComSenha} />}
      {isModalOpen && <AberturaFichaModal
        onAgendamentoVinculado={(atualizado) => setAgendamentos((atuais) => atuais.map((item) => item.id === atualizado.id ? atualizado : item))}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSenhaSelecionada(null);
          carregarSenhasAguardando(false);
        }}
        onSuccess={(atendimento) => {
          setAtendimentoParaImpressao(atendimento);
          carregarAgendamentos();
        }}
        agendamentoBase={agendamentoSelecionado}
        senhaId={senhaSelecionada?.id}
      />}
      {isExameModalOpen && <FichaExameAberturaModal
        onAgendamentoVinculado={(atualizado) => setAgendamentos((atuais) => atuais.map((item) => item.id === atualizado.id ? atualizado : item))}
        isOpen={isExameModalOpen}
        onClose={() => {
          setIsExameModalOpen(false);
          setSenhaSelecionada(null);
          carregarSenhasAguardando(false);
        }}
        onSuccess={(ficha) => {
          setFichaExameParaImpressaoId(ficha.id);
          carregarAgendamentos();
        }}
        agendamentoBase={agendamentoSelecionado}
        senhaId={senhaSelecionada?.id}
      />}
      {atendimentoParaImpressao && (
        <AtendimentoViewModal
          isOpen
          atendimento={atendimentoParaImpressao}
          onClose={() => setAtendimentoParaImpressao(null)}
        />
      )}
      {fichaExameParaImpressaoId !== null && (
        <FichaExameViewModal
          isOpen
          fichaId={fichaExameParaImpressaoId}
          onClose={() => setFichaExameParaImpressaoId(null)}
        />
      )}
    </Flex>
  );
}
