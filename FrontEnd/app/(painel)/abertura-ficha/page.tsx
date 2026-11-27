'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import {
  Box,
  Flex,
  Heading,
  Text,
  Button,
  IconButton,
  Input,
  Table,
  SimpleGrid,
  HStack,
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
import toast from 'react-hot-toast';

export default function RecepcaoPage() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [agendamentoSelecionado, setAgendamentoSelecionado] = useState<Agendamento | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtroNome, setFiltroNome] = useState('');
  const [isExameModalOpen, setIsExameModalOpen] = useState(false);

  // Estados para senhas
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

  const handleFecharSenhaModal = () => {
    setIsSenhaModalOpen(false);
  };

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const agendamentosFiltrados = agendamentos.filter((a) =>
    a.paciente?.nome.toLowerCase().includes(filtroNome.toLowerCase())
  );

  return (
    <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
      {/* TOP HEADER & ACTION BAR CARD */}
      <Box
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        p={{ base: 4, sm: 5 }}
        boxShadow="xs"
        flexShrink={0}
      >
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ lg: 'center' }}
          justify="space-between"
          gap={4}
        >
          {/* TÍTULO E INDICADOR */}
          <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5}>
            <Flex
              w={12}
              h={12}
              rounded="2xl"
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:clipboard-plus" width={24} height={24} />
            </Flex>
            <Box>
              <Flex wrap="wrap" align="center" gap={2.5}>
                <Heading size="lg" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Abertura de Ficha
                </Heading>
                {!loading && (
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
                    bg={{ base: 'blue.100', _dark: 'blue.950' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                  >
                    <Box
                      as="span"
                      w="6px"
                      h="6px"
                      rounded="full"
                      bg={{ base: 'blue.600', _dark: 'blue.400' }}
                    />
                    {agendamentosFiltrados.length}{' '}
                    {agendamentosFiltrados.length === 1 ? 'aguardando' : 'aguardando'}
                  </Flex>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Fila de recepção para abertura de fichas de atendimento clínico e exames
              </Text>
            </Box>
          </Flex>

          {/* BOTÕES DE AÇÃO */}
          <Flex wrap="wrap" align="center" gap={2.5}>
            <Can permission="fila:criar">
              <Button
                type="button"
                onClick={() => setIsGerarSenhaModalOpen(true)}
                title="Gerar senha de atendimento ou fixar guichê deste PC"
                px={3.5}
                py={2.5}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' }}
                color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                borderWidth="1px"
                borderColor={{ base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' }}
                _hover={{ bg: { base: 'emerald.100', _dark: 'rgba(6, 78, 59, 0.55)' } }}
                gap={2}
              >
                <Icon icon="lucide:ticket-plus" width={16} height={16} />
                <Text as="span">Gerar Senha</Text>
              </Button>
            </Can>

            {senhasAguardando.length > 0 && (
              <Button
                type="button"
                onClick={() => setIsSenhaModalOpen(true)}
                title="Senhas aguardando"
                px={3.5}
                py={2.5}
                h="auto"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'amber.50', _dark: 'amber.950' }}
                color={{ base: 'amber.700', _dark: 'amber.300' }}
                borderWidth="1px"
                borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                _hover={{ bg: { base: 'amber.100', _dark: 'amber.900' } }}
                gap={2}
              >
                <Box color={{ base: 'amber.600', _dark: 'amber.400' }} display="inline-flex">
                  <Icon icon="lucide:ticket" width={16} height={16} />
                </Box>
                <Text as="span">Senhas</Text>
                <Box
                  as="span"
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  px={1.5}
                  py={0.5}
                  fontSize="10px"
                  fontWeight="bold"
                  bg="amber.500"
                  color="white"
                  rounded="full"
                >
                  {senhasAguardando.length}
                </Box>
              </Button>
            )}

            <Button
              type="button"
              onClick={() => handleAbrirFichaExame()}
              px={3.5}
              py={2.5}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              bg="bg.subtle"
              color="fg.secondary"
              borderWidth="1px"
              borderColor="border.subtle"
              _hover={{ bg: 'bg.muted' }}
              gap={2}
            >
              <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                <Icon icon="lucide:file-pen-line" width={16} height={16} />
              </Box>
              Nova Ficha de Exame
            </Button>

            <Button
              type="button"
              onClick={() => handleAbrirFicha()}
              px={4}
              py={2.5}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              bg="blue.600"
              color="white"
              _hover={{ bg: 'blue.700' }}
              boxShadow="md"
              gap={2}
            >
              <Icon icon="lucide:file-plus-2" width={16} height={16} />
              Nova Ficha de Atendimento
            </Button>
          </Flex>
        </Flex>

        {/* BARRA DE BUSCA, VISUALIZAÇÃO E ATUALIZAÇÃO */}
        <Flex
          mt={4}
          pt={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
          justify="space-between"
          gap={3}
        >
          <Box position="relative" flex="1" maxW="xl">
            <Box
              position="absolute"
              left={3.5}
              top="50%"
              transform="translateY(-50%)"
              color="fg.muted"
              pointerEvents="none"
              zIndex={1}
              display="flex"
            >
              <Icon icon="lucide:search" width={16} height={16} />
            </Box>
            <Input
              type="text"
              placeholder="Pesquisar paciente na fila de espera..."
              value={filtroNome}
              onChange={(e) => setFiltroNome(e.target.value)}
              w="full"
              pl={10}
              pr={9}
              py={2}
              h="auto"
              rounded="xl"
              borderWidth="1px"
              borderColor="border.subtle"
              bg="bg.subtle"
              fontSize="sm"
              color="fg.primary"
              _placeholder={{ color: 'fg.muted' }}
              _focus={{
                bg: 'bg.surface',
                borderColor: 'blue.500',
                boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                outline: 'none',
              }}
            />
            {filtroNome && (
              <IconButton
                type="button"
                aria-label="Limpar busca"
                title="Limpar busca"
                variant="ghost"
                size="2xs"
                onClick={() => setFiltroNome('')}
                position="absolute"
                right={2.5}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                _hover={{ color: 'fg.primary' }}
              >
                <Icon icon="lucide:x" width={14} height={14} />
              </IconButton>
            )}
          </Box>

          <Flex align="center" justify={{ base: 'space-between', sm: 'flex-end' }} gap={2}>
            {/* TOGGLE GRID/LISTA */}
            <Flex
              align="center"
              bg="bg.subtle"
              p={1}
              rounded="xl"
              borderWidth="1px"
              borderColor="border.subtle"
              gap={0.5}
            >
              <IconButton
                type="button"
                aria-label="Visualização em Grade"
                title="Visualização em Grade"
                size="xs"
                variant="ghost"
                rounded="lg"
                onClick={() => setViewMode('grid')}
                bg={viewMode === 'grid' ? 'bg.surface' : 'transparent'}
                color={viewMode === 'grid' ? { base: 'blue.600', _dark: 'blue.400' } : 'fg.muted'}
                boxShadow={viewMode === 'grid' ? 'xs' : undefined}
              >
                <Icon icon="lucide:layout-grid" width={16} height={16} />
              </IconButton>
              <IconButton
                type="button"
                aria-label="Visualização em Lista"
                title="Visualização em Lista"
                size="xs"
                variant="ghost"
                rounded="lg"
                onClick={() => setViewMode('list')}
                bg={viewMode === 'list' ? 'bg.surface' : 'transparent'}
                color={viewMode === 'list' ? { base: 'blue.600', _dark: 'blue.400' } : 'fg.muted'}
                boxShadow={viewMode === 'list' ? 'xs' : undefined}
              >
                <Icon icon="lucide:list" width={16} height={16} />
              </IconButton>
            </Flex>

            {/* ATUALIZAR */}
            <Button
              type="button"
              variant="outline"
              onClick={() => carregarAgendamentos()}
              disabled={loading}
              title="Atualizar lista"
              px={3}
              py={1.5}
              h="auto"
              rounded="xl"
              borderColor="border.subtle"
              fontSize="xs"
              color="fg.secondary"
              fontWeight="medium"
              _hover={{ bg: 'bg.subtle' }}
              gap={1.5}
            >
              <Box
                display="inline-flex"
                color={loading ? 'blue.600' : undefined}
                animation={loading ? 'spin 1s linear infinite' : undefined}
              >
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
              <Text as="span">Atualizar</Text>
            </Button>
          </Flex>
        </Flex>
      </Box>

      {/* ÁREA PRINCIPAL DA FILA */}
      <Flex
        flex="1"
        direction="column"
        minH={0}
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        boxShadow="xs"
        overflow="hidden"
      >
        <Box flex="1" overflow="auto" w="full">
          {loading ? (
            <SimpleGrid p={6} columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </SimpleGrid>
          ) : agendamentosFiltrados.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title={filtroNome ? 'Nenhum paciente encontrado' : 'Fila vazia!'}
                description={
                  filtroNome
                    ? 'Verifique os termos da pesquisa e tente novamente.'
                    : 'Aguardando o check-in de pacientes na agenda principal para iniciar o fluxo de recepção.'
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

                return (
                  <Flex
                    key={agendamento.id}
                    role="group"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="2xl"
                    p={5}
                    _hover={{
                      borderColor: { base: 'blue.300', _dark: 'blue.800' },
                      bg: 'bg.surface',
                    }}
                    transition="all 0.2s"
                    direction="column"
                    justify="space-between"
                    gap={4}
                    boxShadow="xs"
                  >
                    <Box>
                      <Flex align="center" justify="space-between" gap={2} mb={3.5}>
                        <HStack gap={2}>
                          <Flex
                            as="span"
                            display="inline-flex"
                            align="center"
                            gap={1.5}
                            px={2.5}
                            py={1}
                            rounded="lg"
                            fontSize="xs"
                            fontWeight="semibold"
                            bg={{ base: 'blue.100', _dark: 'blue.950' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                          >
                            <Icon icon="lucide:clock" width={14} height={14} />
                            {horaFormatada}
                          </Flex>
                          <Flex
                            as="span"
                            display="inline-flex"
                            align="center"
                            gap={1}
                            px={2.5}
                            py={0.5}
                            rounded="full"
                            fontSize="11px"
                            fontWeight="semibold"
                            bg={{ base: 'amber.50', _dark: 'amber.950' }}
                            color={{ base: 'amber.700', _dark: 'amber.400' }}
                            borderWidth="1px"
                            borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                          >
                            <Box as="span" w="6px" h="6px" rounded="full" bg="amber.500" />
                            Pendente
                          </Flex>
                        </HStack>
                        <Text fontSize="11px" fontFamily="mono" fontWeight="semibold" color="fg.muted">
                          #{agendamento.id}
                        </Text>
                      </Flex>

                      <Flex align="flex-start" gap={3}>
                        <Flex
                          w={10}
                          h={10}
                          rounded="xl"
                          bg={{ base: 'blue.100', _dark: 'blue.950' }}
                          align="center"
                          justify="center"
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          fontWeight="bold"
                          fontSize="xs"
                          flexShrink={0}
                          _groupHover={{ bg: 'blue.600', color: 'white' }}
                          transition="all 0.2s"
                        >
                          {obterIniciais(agendamento.paciente?.nome)}
                        </Flex>
                        <Box minW={0}>
                          <Heading
                            size="sm"
                            fontWeight="bold"
                            color="fg.primary"
                            _groupHover={{ color: { base: 'blue.600', _dark: 'blue.400' } }}
                            transition="color 0.2s"
                            lineClamp={1}
                            title={agendamento.paciente?.nome}
                          >
                            {agendamento.paciente?.nome || 'Paciente Desconhecido'}
                          </Heading>
                          <Text fontSize="xs" fontWeight="medium" color="fg.secondary" mt={1} lineClamp={1}>
                            Dr(a). {agendamento.profissional?.nome || 'Médico não atribuído'}
                          </Text>
                          <Text fontSize="11px" fontWeight="medium" color="fg.muted" mt={0.5}>
                            {agendamento.especialidade?.nome}
                          </Text>
                        </Box>
                      </Flex>
                    </Box>

                    <Box pt={3} borderTopWidth="1px" borderColor="border.subtle">
                      {agendamento.tipo === 'EXAME' ? (
                        <Button
                          type="button"
                          onClick={() => handleAbrirFichaExame(agendamento)}
                          w="full"
                          px={4}
                          py={2.5}
                          h="auto"
                          bg="blue.600"
                          _hover={{ bg: 'blue.700' }}
                          color="white"
                          rounded="xl"
                          fontSize="xs"
                          fontWeight="semibold"
                          boxShadow="sm"
                          gap={2}
                        >
                          <Icon icon="lucide:file-pen-line" width={16} height={16} />
                          Abrir Ficha de Exame
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => handleAbrirFicha(agendamento)}
                          w="full"
                          px={4}
                          py={2.5}
                          h="auto"
                          bg="blue.600"
                          _hover={{ bg: 'blue.700' }}
                          color="white"
                          rounded="xl"
                          fontSize="xs"
                          fontWeight="semibold"
                          boxShadow="sm"
                          gap={2}
                        >
                          <Icon icon="lucide:play" width={14} height={14} />
                          Abrir Ficha de Atendimento
                        </Button>
                      )}
                    </Box>
                  </Flex>
                );
              })}
            </SimpleGrid>
          ) : (
            <Table.Root size="sm" variant="line" whiteSpace="nowrap">
              <Table.Header
                position="sticky"
                top={0}
                bg="bg.subtle"
                zIndex={10}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Table.Row bg="transparent">
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Paciente
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={40} textTransform="none">
                    Horário
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                    Profissional / Especialidade
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={48} textAlign="right" textTransform="none">
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body fontSize="sm">
                {agendamentosFiltrados.map((agendamento) => {
                  const dataObj = new Date(agendamento.data_hora);
                  return (
                    <Table.Row
                      key={agendamento.id}
                      role="group"
                      bg="transparent"
                      _hover={{ bg: { base: 'blue.50', _dark: 'slate.800' } }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Flex align="center" gap={3.5}>
                          <Flex
                            w={10}
                            h={10}
                            rounded="xl"
                            bg={{ base: 'blue.100', _dark: 'blue.950' }}
                            align="center"
                            justify="center"
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            fontWeight="bold"
                            fontSize="xs"
                            flexShrink={0}
                            _groupHover={{ bg: 'blue.600', color: 'white' }}
                            transition="all 0.2s"
                          >
                            {obterIniciais(agendamento.paciente?.nome)}
                          </Flex>
                          <Box>
                            <Text
                              fontWeight="semibold"
                              color="fg.primary"
                              _groupHover={{ color: { base: 'blue.600', _dark: 'blue.400' } }}
                              transition="color 0.2s"
                            >
                              {agendamento.paciente?.nome}
                            </Text>
                            <Text fontSize="11px" fontWeight="medium" color="fg.muted" mt={0.5}>
                              Agendamento #{agendamento.id}
                            </Text>
                          </Box>
                        </Flex>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Flex
                          as="span"
                          display="inline-flex"
                          align="center"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          rounded="lg"
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={{ base: 'blue.100', _dark: 'blue.950' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                        >
                          <Icon icon="lucide:clock" width={14} height={14} />
                          {dataObj.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Flex>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} borderColor="border.subtle">
                        <Flex direction="column">
                          <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                            Dr(a). {agendamento.profissional?.nome}
                          </Text>
                          <Text fontSize="11px" fontWeight="medium" color="fg.muted" mt={0.5}>
                            {agendamento.especialidade?.nome}
                          </Text>
                        </Flex>
                      </Table.Cell>
                      <Table.Cell px={5} py={3.5} textAlign="right" borderColor="border.subtle">
                        {agendamento.tipo === 'EXAME' ? (
                          <Button
                            type="button"
                            onClick={() => handleAbrirFichaExame(agendamento)}
                            px={3.5}
                            py={2}
                            h="auto"
                            bg="blue.600"
                            _hover={{ bg: 'blue.700' }}
                            color="white"
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                            boxShadow="sm"
                            gap={2}
                          >
                            <Text as="span">Abrir Ficha de Exame</Text>
                            <Icon icon="lucide:chevron-right" width={16} height={16} />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            onClick={() => handleAbrirFicha(agendamento)}
                            px={3.5}
                            py={2}
                            h="auto"
                            bg="blue.600"
                            _hover={{ bg: 'blue.700' }}
                            color="white"
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                            boxShadow="sm"
                            gap={2}
                          >
                            <Text as="span">Abrir Ficha</Text>
                            <Icon icon="lucide:chevron-right" width={16} height={16} />
                          </Button>
                        )}
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>
      </Flex>

      {/* Modal de Geração de Senha e Fixação de Guichê */}
      <GerarSenhaModal
        isOpen={isGerarSenhaModalOpen}
        onClose={() => setIsGerarSenhaModalOpen(false)}
        onSenhaGerada={(nova) => setSenhasAguardando((prev) => [...prev, nova])}
      />

      {/* Modal de Seleção de Senha */}
      <SenhaSelectionModal
        isOpen={isSenhaModalOpen}
        onClose={handleFecharSenhaModal}
        onSenhaCalled={handleSenhaCalled}
      />

      {/* Modal de Abertura de Ficha */}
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
