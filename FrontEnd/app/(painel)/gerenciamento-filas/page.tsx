'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Text,
  Button,
  IconButton,
  SimpleGrid,
  VStack,
  HStack,
  Skeleton,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { atendimentoService } from '@/services/atendimentoService';
import { filaSenhaService } from '@/services/filaSenhaService';
import { guicheService } from '@/services/guicheService';
import { StatusAtendimento, Atendimento } from '@/types/assistencial/atendimento';
import { FilaSenha, TipoSenha, TipoSenhaPrioridade } from '@/types/assistencial/filaSenha';
import { Guiche } from '@/types/assistencial/guiche';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { GuicheManagementModal } from '@/components/guiches/GuicheManagementModal';
import { SenhaPrintModal } from '@/components/fila-senhas/SenhaPrintModal';
import { EmptyState } from '@/components/Skeleton';
import toast from 'react-hot-toast';

export default function GerenciamentoFilasPage() {
  const [abaAtiva, setAbaAtiva] = useState<'RECEPCAO' | 'CLINICO'>('RECEPCAO');

  // --- RECEPÇÃO ---
  const [senhas, setSenhas] = useState<FilaSenha[]>([]);
  const [loadingSenhas, setLoadingSenhas] = useState(false);
  const [guiches, setGuiches] = useState<Guiche[]>([]);
  const [guicheSelecionado, setGuicheSelecionado] = useState<number | null>(null);
  const [showGuicheConfig, setShowGuicheConfig] = useState(false);
  const [isGuicheManagementOpen, setIsGuicheManagementOpen] = useState(false);
  const [senhaParaImprimir, setSenhaParaImprimir] = useState<FilaSenha | null>(null);
  const [tipoSenha, setTipoSenha] = useState<TipoSenha>(TipoSenha.ATENDIMENTO);

  // --- CLÍNICO ---
  const [pacientesFila, setPacientesFila] = useState<Atendimento[]>([]);
  const [loadingClinico, setLoadingClinico] = useState(false);
  const [consultorioAtual, setConsultorioAtual] = useState('CONSULTÓRIO 01');
  const [statusFiltro, setStatusFiltro] = useState<
    StatusAtendimento.AGUARDANDO_TRIAGEM | StatusAtendimento.AGUARDANDO_ATENDIMENTO
  >(StatusAtendimento.AGUARDANDO_TRIAGEM);

  useEffect(() => {
    carregarGuiches();
    carregarSenhas();
    const onGuicheAtualizado = (e: Event) => {
      const id = (e as CustomEvent<{ id?: number }>).detail?.id;
      if (id) setGuicheSelecionado(id);
      carregarGuiches();
    };
    window.addEventListener('guiche-estacao-atualizado', onGuicheAtualizado);
    return () => window.removeEventListener('guiche-estacao-atualizado', onGuicheAtualizado);
  }, []);

  useEffect(() => {
    if (abaAtiva === 'CLINICO') carregarFilaClinica();
  }, [abaAtiva, statusFiltro]);

  async function carregarGuiches() {
    try {
      const dados = await guicheService.listar(true);
      setGuiches(dados);
      const salvo = localStorage.getItem('guiche_selecionado_id');
      if (salvo && dados.find((g) => g.id === Number(salvo))) {
        setGuicheSelecionado(Number(salvo));
      } else if (dados.length > 0) {
        setGuicheSelecionado(dados[0].id);
      }
    } catch {
      /* Silencioso */
    }
  }

  async function carregarSenhas() {
    setLoadingSenhas(true);
    try {
      const dados = await filaSenhaService.listar();
      setSenhas(dados);
    } catch {
      toast.error('Erro ao carregar senhas.');
    } finally {
      setLoadingSenhas(false);
    }
  }

  async function carregarFilaClinica() {
    try {
      setLoadingClinico(true);
      const res = await atendimentoService.listar(
        0,
        50,
        undefined,
        undefined,
        undefined,
        undefined,
        statusFiltro
      );
      setPacientesFila(res.dados || []);
    } catch {
      toast.error('Erro ao carregar fila clínica');
    } finally {
      setLoadingClinico(false);
    }
  }

  const gerarSenha = async (prioridade: TipoSenhaPrioridade) => {
    try {
      const nova = await filaSenhaService.criar({ tipo: tipoSenha, tipo_senha: prioridade });
      setSenhas((prev) => [...prev, nova]);
      setSenhaParaImprimir(nova);
      const label = tipoSenha === TipoSenha.EXAME ? 'Exame' : 'Consulta';
      toast.success(`Senha ${nova.codigo} (${label}) gerada!`);
    } catch (error: unknown) {
      const msg =
        error instanceof Error && 'response' in error
          ? (error as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : 'Erro ao gerar senha.';
      toast.error(msg || 'Erro ao gerar senha.');
    }
  };

  const cancelarSenha = async (item: FilaSenha) => {
    try {
      await filaSenhaService.cancelar(item.id);
      setSenhas((prev) => prev.filter((s) => s.id !== item.id));
      toast.success(`Senha ${item.codigo} cancelada.`);
    } catch {
      toast.error('Erro ao cancelar senha.');
    }
  };

  const resetarSenhas = async () => {
    if (!confirm('Deseja realmente resetar todas as senhas?')) return;
    try {
      const res = await filaSenhaService.resetar();
      setSenhas([]);
      toast.success(res.mensagem);
    } catch {
      toast.error('Erro ao resetar fila.');
    }
  };

  const handleSelecionarGuiche = (id: number) => {
    setGuicheSelecionado(id);
    localStorage.setItem('guiche_selecionado_id', String(id));
    setShowGuicheConfig(false);
  };

  const chamarPaciente = (atendimento: Atendimento) => {
    const chamada = {
      id: Math.random().toString(36).substring(2, 9),
      nome: atendimento.paciente?.nome.toUpperCase() || 'PACIENTE DESCONHECIDO',
      consultorio: consultorioAtual,
      medico: atendimento.profissional?.nome || 'MÉDICO',
      especialidade: atendimento.especialidade?.nome || 'CLÍNICA',
      horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };
    localStorage.setItem('ultima_chamada_atendimento', JSON.stringify(chamada));
    window.dispatchEvent(new CustomEvent('atendimento-chamado', { detail: chamada }));
    toast.success(`Chamando ${atendimento.paciente?.nome} para ${consultorioAtual}`);
  };

  const guicheAtualNome = guiches.find((g) => g.id === guicheSelecionado)?.nome || 'Nenhum guichê';
  const senhasNormais = senhas.filter((s) => s.tipo_senha === 'NORMAL');
  const senhasPreferenciais = senhas.filter((s) => s.tipo_senha === 'PREFERENCIAL');

  return (
    <ProtectedRoute permission="atendimento:fila:pagina">
      <Flex direction="column" h="calc(100vh - 5rem)" minH={0} overflow="hidden" color="fg.primary">
        {/* CABEÇALHO */}
        <Flex
          p={6}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          direction={{ base: 'column', lg: 'row' }}
          align={{ lg: 'center' }}
          justify="space-between"
          gap={4}
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
            <Flex
              p={2}
              bg={{ base: 'blue.100', _dark: 'blue.950' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              rounded="lg"
              flexShrink={0}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:hash" width={32} height={32} />
            </Flex>
            <Box>
              <Heading size="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Gerenciamento de Filas
              </Heading>
              <Text fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest" mt={0.5}>
                Geração de senhas e controle de guichês
              </Text>
            </Box>
          </Flex>

          <Flex direction={{ base: 'column', sm: 'row' }} align={{ base: 'stretch', sm: 'center' }} gap={3}>
            {/* Links para TV */}
            <Flex align="center" gap={{ base: 2, sm: 3 }}>
              <chakra.a
                href="/paineis/ficha"
                target="_blank"
                px={5}
                py={2.5}
                bg="bg.surface"
                _hover={{ bg: 'bg.subtle' }}
                borderWidth="1px"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="xl"
                fontWeight="black"
                fontSize="10px"
                textTransform="uppercase"
                letterSpacing="widest"
                boxShadow="sm"
                display="inline-flex"
                alignItems="center"
                justifyContent="center"
                gap={2}
                flexShrink={0}
                textDecoration="none"
              >
                <Box color="blue.500" display="inline-flex">
                  <Icon icon="lucide:monitor" width={16} height={16} />
                </Box>
                TV Recepção
              </chakra.a>
              <chakra.a
                href="/paineis/atendimento"
                target="_blank"
                px={5}
                py={2.5}
                bg="bg.surface"
                _hover={{ bg: 'bg.subtle' }}
                borderWidth="1px"
                borderColor="border.subtle"
                color="fg.secondary"
                rounded="xl"
                fontWeight="black"
                fontSize="10px"
                textTransform="uppercase"
                letterSpacing="widest"
                boxShadow="sm"
                display="inline-flex"
                alignItems="center"
                justifyContent="center"
                gap={2}
                flexShrink={0}
                textDecoration="none"
              >
                <Box color="emerald.500" display="inline-flex">
                  <Icon icon="lucide:monitor" width={16} height={16} />
                </Box>
                TV Atendimento
              </chakra.a>
            </Flex>

            {/* Toggle Abas */}
            <Flex bg="bg.subtle" p={1} rounded="xl" borderWidth="1px" borderColor="border.subtle">
              <Button
                type="button"
                onClick={() => setAbaAtiva('RECEPCAO')}
                flex={{ base: 1, sm: 'none' }}
                px={5}
                py={2}
                h="auto"
                rounded="lg"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                bg={abaAtiva === 'RECEPCAO' ? 'bg.surface' : 'transparent'}
                color={abaAtiva === 'RECEPCAO' ? 'blue.600' : 'fg.muted'}
                boxShadow={abaAtiva === 'RECEPCAO' ? 'sm' : undefined}
                _hover={{ color: abaAtiva === 'RECEPCAO' ? 'blue.600' : 'fg.primary' }}
                gap={2}
              >
                <Icon icon="lucide:hash" width={14} height={14} /> Recepção
              </Button>
              <Button
                type="button"
                onClick={() => setAbaAtiva('CLINICO')}
                flex={{ base: 1, sm: 'none' }}
                px={5}
                py={2}
                h="auto"
                rounded="lg"
                fontSize="10px"
                fontWeight="black"
                textTransform="uppercase"
                letterSpacing="widest"
                bg={abaAtiva === 'CLINICO' ? 'bg.surface' : 'transparent'}
                color={abaAtiva === 'CLINICO' ? 'emerald.600' : 'fg.muted'}
                boxShadow={abaAtiva === 'CLINICO' ? 'sm' : undefined}
                _hover={{ color: abaAtiva === 'CLINICO' ? 'emerald.600' : 'fg.primary' }}
                gap={2}
              >
                <Icon icon="lucide:stethoscope" width={14} height={14} /> Atendimento
              </Button>
            </Flex>
          </Flex>
        </Flex>

        {/* CONTEÚDO */}
        <Box flex="1" overflow="hidden" p={6}>
          <Box maxW="1400px" mx="auto" h="full">
            {abaAtiva === 'RECEPCAO' ? (
              /* ==================== ABA RECEPÇÃO ==================== */
              <Grid
                templateColumns={{ base: '1fr', lg: '320px 1fr' }}
                gap={6}
                h="full"
                autoRows={{ base: 'auto', lg: '1fr' }}
              >
                {/* ESQUERDA - CONFIGURAÇÕES */}
                <Box overflowY={{ lg: 'auto' }} minH={0}>
                  <VStack gap={6} align="stretch">
                    {/* Guichê */}
                    <Box
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      overflow="hidden"
                    >
                      <Flex
                        px={5}
                        py={4}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        align="center"
                        justify="space-between"
                      >
                        <HStack gap={2}>
                          <Box color="fg.muted" display="flex">
                            <Icon icon="lucide:monitor" width={16} height={16} />
                          </Box>
                          <Text fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                            Guichê Atual
                          </Text>
                        </HStack>
                        <HStack gap={1}>
                          <IconButton
                            type="button"
                            aria-label="Gerenciar guichês"
                            title="Gerenciar guichês"
                            variant="ghost"
                            size="xs"
                            rounded="lg"
                            color="fg.muted"
                            _hover={{ color: 'emerald.600', bg: { base: 'emerald.50', _dark: 'emerald.950' } }}
                            onClick={() => setIsGuicheManagementOpen(true)}
                          >
                            <Icon icon="lucide:settings" width={14} height={14} />
                          </IconButton>
                          <IconButton
                            type="button"
                            aria-label="Trocar guichê"
                            title="Trocar guichê"
                            variant="ghost"
                            size="xs"
                            rounded="lg"
                            color="fg.muted"
                            _hover={{ color: 'blue.600', bg: { base: 'blue.50', _dark: 'blue.950' } }}
                            onClick={() => setShowGuicheConfig(!showGuicheConfig)}
                          >
                            <Icon icon="lucide:refresh-cw" width={14} height={14} />
                          </IconButton>
                        </HStack>
                      </Flex>
                      <Box p={5}>
                        {showGuicheConfig ? (
                          <VStack gap={2} align="stretch">
                            {guiches.length === 0 ? (
                              <Text fontSize="xs" color="fg.muted" fontStyle="italic">
                                Nenhum guichê cadastrado.
                              </Text>
                            ) : (
                              guiches.map((g) => (
                                <chakra.button
                                  key={g.id}
                                  type="button"
                                  onClick={() => handleSelecionarGuiche(g.id)}
                                  w="full"
                                  textAlign="left"
                                  px={4}
                                  py={3}
                                  rounded="xl"
                                  borderWidth="1px"
                                  display="flex"
                                  alignItems="center"
                                  justifyContent="space-between"
                                  cursor="pointer"
                                  bg={
                                    guicheSelecionado === g.id
                                      ? { base: 'blue.50', _dark: 'blue.950' }
                                      : 'bg.subtle'
                                  }
                                  borderColor={
                                    guicheSelecionado === g.id
                                      ? { base: 'blue.300', _dark: 'blue.700' }
                                      : 'border.subtle'
                                  }
                                  color={
                                    guicheSelecionado === g.id
                                      ? { base: 'blue.700', _dark: 'blue.300' }
                                      : 'fg.primary'
                                  }
                                  _hover={{ borderColor: 'blue.300' }}
                                >
                                  <Text as="span" fontSize="sm" fontWeight="bold">
                                    {g.nome}
                                  </Text>
                                  {guicheSelecionado === g.id && (
                                    <Box color="blue.600" display="flex">
                                      <Icon icon="lucide:check" width={16} height={16} />
                                    </Box>
                                  )}
                                </chakra.button>
                              ))
                            )}
                          </VStack>
                        ) : (
                          <Flex
                            align="center"
                            gap={3}
                            px={4}
                            py={3}
                            bg="bg.subtle"
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                          >
                            <Box color="emerald.500" display="flex">
                              <Icon icon="lucide:check-circle" width={20} height={20} />
                            </Box>
                            <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                              {guicheAtualNome}
                            </Text>
                          </Flex>
                        )}
                      </Box>
                    </Box>

                    {/* Gerar Senha */}
                    <Box
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      overflow="hidden"
                    >
                      <Box px={5} py={4} borderBottomWidth="1px" borderColor="border.subtle">
                        <HStack gap={2}>
                          <Box color="blue.500" display="flex">
                            <Icon icon="lucide:plus-circle" width={16} height={16} />
                          </Box>
                          <Text fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                            Gerar Nova Senha
                          </Text>
                        </HStack>
                      </Box>
                      <VStack p={5} gap={4} align="stretch">
                        {/* Tipo */}
                        <Box>
                          <Text
                            as="label"
                            fontSize="9px"
                            fontWeight="black"
                            color="fg.muted"
                            textTransform="uppercase"
                            letterSpacing="widest"
                            mb={2}
                            display="block"
                          >
                            Tipo de Atendimento
                          </Text>
                          <SimpleGrid columns={2} gap={2}>
                            <Button
                              type="button"
                              onClick={() => setTipoSenha(TipoSenha.ATENDIMENTO)}
                              py={2.5}
                              px={4}
                              h="auto"
                              rounded="xl"
                              fontSize="10px"
                              fontWeight="black"
                              textTransform="uppercase"
                              letterSpacing="widest"
                              bg={tipoSenha === TipoSenha.ATENDIMENTO ? 'blue.600' : 'bg.subtle'}
                              color={tipoSenha === TipoSenha.ATENDIMENTO ? 'white' : 'fg.muted'}
                              borderWidth={tipoSenha === TipoSenha.ATENDIMENTO ? '0px' : '1px'}
                              borderColor="border.subtle"
                              boxShadow={tipoSenha === TipoSenha.ATENDIMENTO ? 'md' : undefined}
                              gap={2}
                            >
                              <Icon icon="lucide:stethoscope" width={16} height={16} />
                              Consulta
                            </Button>
                            <Button
                              type="button"
                              onClick={() => setTipoSenha(TipoSenha.EXAME)}
                              py={2.5}
                              px={4}
                              h="auto"
                              rounded="xl"
                              fontSize="10px"
                              fontWeight="black"
                              textTransform="uppercase"
                              letterSpacing="widest"
                              bg={tipoSenha === TipoSenha.EXAME ? 'purple.600' : 'bg.subtle'}
                              color={tipoSenha === TipoSenha.EXAME ? 'white' : 'fg.muted'}
                              borderWidth={tipoSenha === TipoSenha.EXAME ? '0px' : '1px'}
                              borderColor="border.subtle"
                              boxShadow={tipoSenha === TipoSenha.EXAME ? 'md' : undefined}
                              gap={2}
                            >
                              <Icon icon="lucide:file-pen-line" width={16} height={16} />
                              Exame
                            </Button>
                          </SimpleGrid>
                        </Box>

                        {/* Prioridade */}
                        <Box>
                          <Text
                            as="label"
                            fontSize="9px"
                            fontWeight="black"
                            color="fg.muted"
                            textTransform="uppercase"
                            letterSpacing="widest"
                            mb={2}
                            display="block"
                          >
                            Prioridade
                          </Text>
                          <SimpleGrid columns={2} gap={2}>
                            <chakra.button
                              type="button"
                              onClick={() => gerarSenha(TipoSenhaPrioridade.NORMAL)}
                              bg="bg.subtle"
                              _hover={{
                                bg: { base: 'blue.50', _dark: 'blue.950' },
                                borderColor: { base: 'blue.300', _dark: 'blue.700' },
                              }}
                              p={4}
                              rounded="xl"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              display="flex"
                              flexDirection="column"
                              alignItems="center"
                              gap={1}
                              cursor="pointer"
                              transition="all 0.2s"
                            >
                              <Text as="span" fontSize="2xl" fontWeight="black" color="blue.600">
                                A
                              </Text>
                              <Text as="span" fontSize="9px" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="fg.muted">
                                Normal
                              </Text>
                            </chakra.button>
                            <chakra.button
                              type="button"
                              onClick={() => gerarSenha(TipoSenhaPrioridade.PREFERENCIAL)}
                              bg="bg.subtle"
                              _hover={{
                                bg: { base: 'amber.50', _dark: 'amber.950' },
                                borderColor: { base: 'amber.300', _dark: 'amber.700' },
                              }}
                              p={4}
                              rounded="xl"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              display="flex"
                              flexDirection="column"
                              alignItems="center"
                              gap={1}
                              cursor="pointer"
                              transition="all 0.2s"
                            >
                              <Text as="span" fontSize="2xl" fontWeight="black" color="amber.600">
                                P
                              </Text>
                              <Text as="span" fontSize="9px" fontWeight="black" textTransform="uppercase" letterSpacing="widest" color="fg.muted">
                                Preferencial
                              </Text>
                            </chakra.button>
                          </SimpleGrid>
                        </Box>

                        {/* Resetar */}
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={resetarSenhas}
                          w="full"
                          py={2.5}
                          h="auto"
                          fontSize="9px"
                          fontWeight="black"
                          color="fg.muted"
                          _hover={{ color: 'red.600', bg: 'transparent' }}
                          textTransform="uppercase"
                          letterSpacing="widest"
                        >
                          Resetar todas as senhas
                        </Button>
                      </VStack>
                    </Box>
                  </VStack>
                </Box>

                {/* DIREITA - LISTA DE SENHAS */}
                <Flex direction="column" minH={0}>
                  <Flex
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="2xl"
                    overflow="hidden"
                    direction="column"
                    flex="1"
                  >
                    <Flex
                      px={5}
                      py={4}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      align="center"
                      justify="space-between"
                    >
                      <HStack gap={2}>
                        <Box color="fg.muted" display="flex">
                          <Icon icon="lucide:list" width={16} height={16} />
                        </Box>
                        <Text fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                          Senhas Geradas
                        </Text>
                        <Box
                          as="span"
                          fontSize="9px"
                          fontWeight="black"
                          color="fg.muted"
                          bg="bg.subtle"
                          px={2}
                          py={0.5}
                          rounded="full"
                        >
                          {senhas.length}
                        </Box>
                      </HStack>
                      <IconButton
                        type="button"
                        aria-label="Atualizar senhas"
                        variant="ghost"
                        size="xs"
                        rounded="lg"
                        color="fg.muted"
                        _hover={{ color: 'blue.600', bg: { base: 'blue.50', _dark: 'blue.950' } }}
                        onClick={carregarSenhas}
                      >
                        <Box
                          display="inline-flex"
                          animation={loadingSenhas ? 'spin 1s linear infinite' : undefined}
                        >
                          <Icon icon="lucide:refresh-cw" width={16} height={16} />
                        </Box>
                      </IconButton>
                    </Flex>

                    <Box flex="1" overflowY="auto" p={5} minH={0}>
                      {loadingSenhas ? (
                        <VStack gap={3} align="stretch">
                          {[1, 2, 3].map((i) => (
                            <Skeleton key={i} h={16} rounded="xl" />
                          ))}
                        </VStack>
                      ) : senhas.length === 0 ? (
                        <EmptyState
                          title="Nenhuma senha gerada"
                          description="Gere senhas usando o painel ao lado."
                          icon={<Icon icon="lucide:hash" width={24} height={24} />}
                        />
                      ) : (
                        <VStack gap={6} align="stretch">
                          {senhasPreferenciais.length > 0 && (
                            <Box>
                              <HStack gap={2} mb={3}>
                                <Box w={2} h={2} rounded="full" bg="amber.500" />
                                <Text fontSize="9px" fontWeight="black" color={{ base: 'amber.600', _dark: 'amber.400' }} textTransform="uppercase" letterSpacing="widest">
                                  Preferencial ({senhasPreferenciais.length})
                                </Text>
                              </HStack>
                              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                                {senhasPreferenciais.map((s) => (
                                  <SenhaRow
                                    key={s.id}
                                    senha={s}
                                    onCancel={cancelarSenha}
                                    onPrint={setSenhaParaImprimir}
                                  />
                                ))}
                              </SimpleGrid>
                            </Box>
                          )}
                          {senhasNormais.length > 0 && (
                            <Box>
                              <HStack gap={2} mb={3}>
                                <Box w={2} h={2} rounded="full" bg="blue.500" />
                                <Text fontSize="9px" fontWeight="black" color={{ base: 'blue.600', _dark: 'blue.400' }} textTransform="uppercase" letterSpacing="widest">
                                  Normal ({senhasNormais.length})
                                </Text>
                              </HStack>
                              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                                {senhasNormais.map((s) => (
                                  <SenhaRow
                                    key={s.id}
                                    senha={s}
                                    onCancel={cancelarSenha}
                                    onPrint={setSenhaParaImprimir}
                                  />
                                ))}
                              </SimpleGrid>
                            </Box>
                          )}
                        </VStack>
                      )}
                    </Box>
                  </Flex>
                </Flex>
              </Grid>
            ) : (
              /* ==================== ABA CLÍNICO ==================== */
              <Grid
                templateColumns={{ base: '1fr', lg: '320px 1fr' }}
                gap={6}
                h="full"
                autoRows={{ base: 'auto', lg: '1fr' }}
              >
                {/* ESQUERDA - CONFIGURAÇÕES */}
                <Box overflowY={{ lg: 'auto' }} minH={0}>
                  <VStack gap={6} align="stretch">
                    {/* Consultório */}
                    <Box
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      overflow="hidden"
                    >
                      <Box px={5} py={4} borderBottomWidth="1px" borderColor="border.subtle">
                        <HStack gap={2}>
                          <Box color="fg.muted" display="flex">
                            <Icon icon="lucide:door-open" width={16} height={16} />
                          </Box>
                          <Text fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                            Consultório / Sala
                          </Text>
                        </HStack>
                      </Box>
                      <Box p={5}>
                        {(() => {
                          const _col1 = createListCollection({ items: [...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => ({ value: `CONSULTÓRIO ${String(i).padStart(2, '0')}`, label: `CONSULTÓRIO ${String(i).padStart(2, '0')}` })), { value: "SALA DE TRIAGEM 01", label: "SALA DE TRIAGEM 01" }, { value: "SALA DE TRIAGEM 02", label: "SALA DE TRIAGEM 02" }] });
                          return (
                            <Select.Root collection={_col1} value={String((consultorioAtual) ?? '') !== '' ? [String(consultorioAtual)] : []} onValueChange={(details) => setConsultorioAtual((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                              <Select.HiddenSelect />
                              <Select.Control>
                                <Select.Trigger w="full" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle" rounded="xl" px={4} py={3} h="auto" fontSize="sm" fontWeight="bold" color="fg.primary">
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
                      </Box>
                    </Box>

                    {/* Filtros */}
                    <Box
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      overflow="hidden"
                    >
                      <Box px={5} py={4} borderBottomWidth="1px" borderColor="border.subtle">
                        <HStack gap={2}>
                          <Box color="fg.muted" display="flex">
                            <Icon icon="lucide:filter" width={16} height={16} />
                          </Box>
                          <Text fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                            Filtrar por Status
                          </Text>
                        </HStack>
                      </Box>
                      <VStack p={5} gap={2} align="stretch">
                        <chakra.button
                          type="button"
                          onClick={() => setStatusFiltro(StatusAtendimento.AGUARDANDO_TRIAGEM)}
                          w="full"
                          display="flex"
                          alignItems="center"
                          justifyContent="space-between"
                          px={4}
                          py={3}
                          rounded="xl"
                          borderWidth="1px"
                          cursor="pointer"
                          transition="all 0.2s"
                          bg={
                            statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                              ? { base: 'amber.50', _dark: 'amber.950' }
                              : 'bg.subtle'
                          }
                          borderColor={
                            statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                              ? { base: 'amber.300', _dark: 'amber.700' }
                              : 'border.subtle'
                          }
                          color={
                            statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                              ? { base: 'amber.700', _dark: 'amber.300' }
                              : 'fg.secondary'
                          }
                          _hover={{ borderColor: 'amber.300' }}
                        >
                          <HStack gap={3}>
                            <Icon icon="lucide:heart-pulse" width={16} height={16} />
                            <Text as="span" fontSize="10px" fontWeight="black" textTransform="uppercase" letterSpacing="widest">
                              Triagem
                            </Text>
                          </HStack>
                          {statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM && (
                            <Icon icon="lucide:check" width={16} height={16} />
                          )}
                        </chakra.button>
                        <chakra.button
                          type="button"
                          onClick={() => setStatusFiltro(StatusAtendimento.AGUARDANDO_ATENDIMENTO)}
                          w="full"
                          display="flex"
                          alignItems="center"
                          justifyContent="space-between"
                          px={4}
                          py={3}
                          rounded="xl"
                          borderWidth="1px"
                          cursor="pointer"
                          transition="all 0.2s"
                          bg={
                            statusFiltro === StatusAtendimento.AGUARDANDO_ATENDIMENTO
                              ? { base: 'emerald.50', _dark: 'emerald.950' }
                              : 'bg.subtle'
                          }
                          borderColor={
                            statusFiltro === StatusAtendimento.AGUARDANDO_ATENDIMENTO
                              ? { base: 'emerald.300', _dark: 'emerald.700' }
                              : 'border.subtle'
                          }
                          color={
                            statusFiltro === StatusAtendimento.AGUARDANDO_ATENDIMENTO
                              ? { base: 'emerald.700', _dark: 'emerald.300' }
                              : 'fg.secondary'
                          }
                          _hover={{ borderColor: 'emerald.300' }}
                        >
                          <HStack gap={3}>
                            <Icon icon="lucide:stethoscope" width={16} height={16} />
                            <Text as="span" fontSize="10px" fontWeight="black" textTransform="uppercase" letterSpacing="widest">
                              Atendimento Médico
                            </Text>
                          </HStack>
                          {statusFiltro === StatusAtendimento.AGUARDANDO_ATENDIMENTO && (
                            <Icon icon="lucide:check" width={16} height={16} />
                          )}
                        </chakra.button>
                      </VStack>
                    </Box>
                  </VStack>
                </Box>

                {/* DIREITA - FILA CLÍNICA */}
                <Flex direction="column" minH={0}>
                  <Flex
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="2xl"
                    overflow="hidden"
                    direction="column"
                    flex="1"
                  >
                    <Flex
                      px={5}
                      py={4}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      align="center"
                      justify="space-between"
                    >
                      <HStack gap={2}>
                        <Box color="emerald.500" display="flex">
                          <Icon icon="lucide:users" width={16} height={16} />
                        </Box>
                        <Text fontSize="10px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                          {statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                            ? 'Fila para Triagem'
                            : 'Fila de Consultórios'}
                        </Text>
                        <Box
                          as="span"
                          fontSize="9px"
                          fontWeight="black"
                          color="fg.muted"
                          bg="bg.subtle"
                          px={2}
                          py={0.5}
                          rounded="full"
                        >
                          {pacientesFila.length}
                        </Box>
                      </HStack>
                      <IconButton
                        type="button"
                        aria-label="Atualizar fila clínica"
                        variant="ghost"
                        size="xs"
                        rounded="lg"
                        color="fg.muted"
                        _hover={{ color: 'emerald.600', bg: { base: 'emerald.50', _dark: 'emerald.950' } }}
                        onClick={carregarFilaClinica}
                      >
                        <Box
                          display="inline-flex"
                          animation={loadingClinico ? 'spin 1s linear infinite' : undefined}
                        >
                          <Icon icon="lucide:refresh-cw" width={16} height={16} />
                        </Box>
                      </IconButton>
                    </Flex>

                    <Box flex="1" overflowY="auto" p={5} minH={0}>
                      {loadingClinico ? (
                        <VStack gap={3} align="stretch">
                          {[1, 2, 3].map((i) => (
                            <Skeleton key={i} h={20} rounded="xl" />
                          ))}
                        </VStack>
                      ) : pacientesFila.length === 0 ? (
                        <EmptyState
                          title="Ninguém aguardando"
                          description="Nenhum paciente neste status no momento."
                          icon={<Icon icon="lucide:users" width={24} height={24} />}
                        />
                      ) : (
                        <VStack gap={3} align="stretch">
                          {pacientesFila.map((paciente) => (
                            <Box
                              key={paciente.id}
                              position="relative"
                              bg="bg.subtle"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              rounded="xl"
                              p={4}
                              _hover={{ borderColor: { base: 'emerald.300', _dark: 'emerald.700' } }}
                              transition="all 0.2s"
                              overflow="hidden"
                            >
                              <Box
                                position="absolute"
                                left={0}
                                top={0}
                                bottom={0}
                                w={1}
                                bg={
                                  statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                                    ? 'amber.500'
                                    : 'emerald.500'
                                }
                              />
                              <Flex align="center" justify="space-between" pl={3}>
                                <Flex align="center" gap={4} minW={0}>
                                  <Flex
                                    flexShrink={0}
                                    h={10}
                                    w={10}
                                    bg="bg.muted"
                                    rounded="xl"
                                    align="center"
                                    justify="center"
                                    color="fg.muted"
                                  >
                                    <Icon icon="lucide:user" width={20} height={20} />
                                  </Flex>
                                  <Box minW={0}>
                                    <Heading
                                      size="sm"
                                      fontWeight="black"
                                      color="fg.primary"
                                      textTransform="uppercase"
                                      letterSpacing="tight"
                                      truncate
                                    >
                                      {paciente.paciente?.nome}
                                    </Heading>
                                    <HStack gap={3} mt={0.5}>
                                      <Text
                                        as="span"
                                        fontSize="9px"
                                        fontWeight="black"
                                        textTransform="uppercase"
                                        letterSpacing="widest"
                                        color={
                                          statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                                            ? 'amber.600'
                                            : 'emerald.600'
                                        }
                                      >
                                        {paciente.especialidade?.nome || 'CLÍNICA GERAL'}
                                      </Text>
                                      <Flex as="span" fontSize="9px" fontWeight="bold" color="fg.muted" align="center" gap={0.5}>
                                        <Icon icon="lucide:clock" width={10} height={10} />
                                        {new Date(paciente.criado_em).toLocaleTimeString('pt-BR', {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })}
                                      </Flex>
                                    </HStack>
                                  </Box>
                                </Flex>
                                <Flex align="center" gap={3} flexShrink={0}>
                                  <Box textAlign="right" display={{ base: 'none', sm: 'block' }}>
                                    <Text fontSize="8px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                                      Profissional
                                    </Text>
                                    <Text fontSize="10px" fontWeight="black" color="fg.secondary" textTransform="uppercase" truncate maxW="120px">
                                      {paciente.profissional?.nome || 'AGUARDANDO'}
                                    </Text>
                                  </Box>
                                  <Button
                                    type="button"
                                    onClick={() => chamarPaciente(paciente)}
                                    px={4}
                                    py={2.5}
                                    h="auto"
                                    rounded="xl"
                                    fontWeight="black"
                                    fontSize="9px"
                                    textTransform="uppercase"
                                    letterSpacing="widest"
                                    boxShadow="md"
                                    color="white"
                                    bg={
                                      statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                                        ? 'amber.600'
                                        : 'emerald.600'
                                    }
                                    _hover={{
                                      bg:
                                        statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM
                                          ? 'amber.700'
                                          : 'emerald.700',
                                    }}
                                    gap={1.5}
                                  >
                                    <Icon icon="lucide:bell" width={14} height={14} /> Chamar
                                  </Button>
                                </Flex>
                              </Flex>
                            </Box>
                          ))}
                        </VStack>
                      )}
                    </Box>
                  </Flex>
                </Flex>
              </Grid>
            )}
          </Box>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={3}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={2}>
            <Box h={1.5} w={1.5} rounded="full" bg="emerald.500" />
            <Text fontSize="9px" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
              Sincronizado
            </Text>
          </HStack>
          <Text fontSize="8px" fontWeight="black" color="fg.muted" opacity={0.7} textTransform="uppercase" letterSpacing="widest">
            CBI MedDocs
          </Text>
        </Flex>
      </Flex>

      {/* Modal de Gerenciamento de Guichês */}
      <GuicheManagementModal
        isOpen={isGuicheManagementOpen}
        onClose={() => {
          setIsGuicheManagementOpen(false);
          carregarGuiches();
        }}
      />

      {/* Modal de Impressão de Senha */}
      <SenhaPrintModal
        isOpen={!!senhaParaImprimir}
        onClose={() => setSenhaParaImprimir(null)}
        senha={senhaParaImprimir}
      />
    </ProtectedRoute>
  );
}

// Componente da linha de senha
function SenhaRow({
  senha,
  onCancel,
  onPrint,
}: {
  senha: FilaSenha;
  onCancel: (s: FilaSenha) => void;
  onPrint: (s: FilaSenha) => void;
}) {
  const isChamada = senha.status === 'CHAMADA';

  return (
    <Flex
      position="relative"
      align="center"
      justify="space-between"
      p={3.5}
      rounded="xl"
      borderWidth="1px"
      transition="all 0.2s"
      bg={isChamada ? { base: 'amber.50', _dark: 'amber.950' } : 'bg.surface'}
      borderColor={isChamada ? { base: 'amber.200', _dark: 'amber.800' } : 'border.subtle'}
      _hover={{
        borderColor: isChamada
          ? { base: 'amber.300', _dark: 'amber.700' }
          : { base: 'blue.300', _dark: 'blue.700' },
      }}
    >
      <Box
        position="absolute"
        left={0}
        top={2}
        bottom={2}
        w="2px"
        rounded="full"
        bg={
          isChamada
            ? 'amber.400'
            : senha.tipo_senha === 'PREFERENCIAL'
            ? 'amber.500'
            : 'blue.500'
        }
      />
      <Flex align="center" gap={3} pl={2}>
        <Flex
          h={9}
          w={9}
          align="center"
          justify="center"
          rounded="lg"
          fontSize="sm"
          fontWeight="black"
          bg={
            senha.tipo_senha === 'PREFERENCIAL'
              ? { base: 'amber.100', _dark: 'amber.950' }
              : { base: 'blue.100', _dark: 'blue.950' }
          }
          color={
            senha.tipo_senha === 'PREFERENCIAL'
              ? { base: 'amber.600', _dark: 'amber.400' }
              : { base: 'blue.600', _dark: 'blue.400' }
          }
        >
          {senha.codigo.split('-')[0]}
        </Flex>
        <Box>
          <Text fontSize="lg" fontWeight="black" color="fg.primary" letterSpacing="tight" lineHeight="none">
            {senha.codigo}
          </Text>
          <HStack gap={1.5} mt={1}>
            <Box
              as="span"
              fontSize="7px"
              fontWeight="black"
              px={1}
              py={0.5}
              rounded="md"
              textTransform="uppercase"
              letterSpacing="widest"
              bg={senha.tipo_senha === 'PREFERENCIAL' ? 'amber.500' : 'blue.500'}
              color="white"
            >
              {senha.tipo_senha === 'PREFERENCIAL' ? 'PREF' : 'NORM'}
            </Box>
            <Box
              as="span"
              fontSize="7px"
              fontWeight="black"
              px={1}
              py={0.5}
              rounded="md"
              textTransform="uppercase"
              letterSpacing="widest"
              bg={
                senha.tipo === 'EXAME'
                  ? { base: 'purple.100', _dark: 'purple.950' }
                  : 'bg.subtle'
              }
              color={
                senha.tipo === 'EXAME'
                  ? { base: 'purple.600', _dark: 'purple.400' }
                  : 'fg.muted'
              }
            >
              {senha.tipo === 'EXAME' ? 'EXAME' : 'CONSULTA'}
            </Box>
            {isChamada && (
              <Box
                as="span"
                fontSize="7px"
                fontWeight="black"
                px={1}
                py={0.5}
                rounded="md"
                textTransform="uppercase"
                letterSpacing="widest"
                bg="amber.500"
                color="white"
                animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
              >
                CHAMADA
              </Box>
            )}
            <Flex as="span" fontSize="9px" fontWeight="bold" color="fg.muted" align="center" gap={0.5}>
              <Icon icon="lucide:clock" width={10} height={10} />
              {new Date(senha.criado_em).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Flex>
          </HStack>
        </Box>
      </Flex>
      <HStack gap={1}>
        <IconButton
          type="button"
          aria-label="Imprimir senha"
          title="Imprimir senha"
          variant="ghost"
          size="xs"
          rounded="lg"
          color="fg.muted"
          _hover={{ color: 'blue.500', bg: { base: 'blue.50', _dark: 'blue.950' } }}
          onClick={() => onPrint(senha)}
        >
          <Icon icon="lucide:printer" width={16} height={16} />
        </IconButton>
        <IconButton
          type="button"
          aria-label="Cancelar senha"
          title="Cancelar senha"
          variant="ghost"
          size="xs"
          rounded="lg"
          color="fg.muted"
          _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'red.950' } }}
          onClick={() => onCancel(senha)}
        >
          <Icon icon="lucide:trash-2" width={16} height={16} />
        </IconButton>
      </HStack>
    </Flex>
  );
}
