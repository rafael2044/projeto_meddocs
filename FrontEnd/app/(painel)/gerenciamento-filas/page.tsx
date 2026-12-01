'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Portal,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  VStack,
  chakra,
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

  const [senhas, setSenhas] = useState<FilaSenha[]>([]);
  const [loadingSenhas, setLoadingSenhas] = useState(false);
  const [guiches, setGuiches] = useState<Guiche[]>([]);
  const [guicheSelecionado, setGuicheSelecionado] = useState<number | null>(null);
  const [showGuicheConfig, setShowGuicheConfig] = useState(false);
  const [isGuicheManagementOpen, setIsGuicheManagementOpen] = useState(false);
  const [senhaParaImprimir, setSenhaParaImprimir] = useState<FilaSenha | null>(null);
  const [tipoSenha, setTipoSenha] = useState<TipoSenha>(TipoSenha.ATENDIMENTO);

  const [pacientesFila, setPacientesFila] = useState<Atendimento[]>([]);
  const [loadingClinico, setLoadingClinico] = useState(false);
  const [consultorioAtual, setConsultorioAtual] = useState('CONSULTÓRIO 01');
  const [statusFiltro, setStatusFiltro] = useState<
    StatusAtendimento.AGUARDANDO_TRIAGEM | StatusAtendimento.AGUARDANDO_ATENDIMENTO
  >(StatusAtendimento.AGUARDANDO_TRIAGEM);

  const consultoriosCollection = useMemo(
    () =>
      createListCollection({
        items: [
          ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((i) => ({
            value: `CONSULTÓRIO ${String(i).padStart(2, '0')}`,
            label: `CONSULTÓRIO ${String(i).padStart(2, '0')}`,
          })),
          { value: 'SALA DE TRIAGEM 01', label: 'SALA DE TRIAGEM 01' },
          { value: 'SALA DE TRIAGEM 02', label: 'SALA DE TRIAGEM 02' },
        ],
      }),
    [],
  );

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
        statusFiltro,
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
              <Icon icon="lucide:hash" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                Gerenciamento de Filas
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Emissão de senhas, guichês da recepção e chamada nos painéis de TV
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} flexWrap="wrap" justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <Button
              asChild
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
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <a href="/paineis/ficha" target="_blank" rel="noreferrer">
                <Icon icon="lucide:monitor" width={15} height={15} />
                TV Recepção
              </a>
            </Button>

            <Button
              asChild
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
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <a href="/paineis/atendimento" target="_blank" rel="noreferrer">
                <Icon icon="lucide:tv" width={15} height={15} />
                TV Atendimento
              </a>
            </Button>

            <HStack p={0.5} bg="bg.subtle" rounded="xl" borderWidth="1px" borderColor="border.subtle">
              <Button
                type="button"
                size="xs"
                h="32px"
                px={3}
                rounded="lg"
                variant="ghost"
                fontWeight="semibold"
                cursor="pointer"
                bg={abaAtiva === 'RECEPCAO' ? 'bg.surface' : 'transparent'}
                color={abaAtiva === 'RECEPCAO' ? 'brand.600' : 'fg.muted'}
                shadow={abaAtiva === 'RECEPCAO' ? 'xs' : 'none'}
                onClick={() => setAbaAtiva('RECEPCAO')}
              >
                <Icon icon="lucide:ticket" width={14} height={14} />
                Recepção
              </Button>
              <Button
                type="button"
                size="xs"
                h="32px"
                px={3}
                rounded="lg"
                variant="ghost"
                fontWeight="semibold"
                cursor="pointer"
                bg={abaAtiva === 'CLINICO' ? 'bg.surface' : 'transparent'}
                color={abaAtiva === 'CLINICO' ? 'brand.600' : 'fg.muted'}
                shadow={abaAtiva === 'CLINICO' ? 'xs' : 'none'}
                onClick={() => setAbaAtiva('CLINICO')}
              >
                <Icon icon="lucide:stethoscope" width={14} height={14} />
                Clínico
              </Button>
            </HStack>
          </HStack>
        </Flex>

        {/* Conteúdo */}
        <Box flex={1} minH={0}>
          {abaAtiva === 'RECEPCAO' ? (
            <Grid templateColumns={{ base: '1fr', lg: '320px 1fr' }} gap={4} h="full" autoRows={{ base: 'auto', lg: '1fr' }}>
              {/* Coluna Esquerda */}
              <Box overflowY={{ lg: 'auto' }} minH={0}>
                <Stack gap={4}>
                  {/* Guichê */}
                  <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" overflow="hidden">
                    <Flex px={4} py={3} borderBottomWidth="1px" borderColor="border.subtle" align="center" justify="space-between">
                      <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Guichê atual
                      </Text>
                      <HStack gap={1}>
                        <IconButton type="button" aria-label="Gerenciar guichês" title="Gerenciar guichês" variant="ghost" size="xs" rounded="lg" color="fg.muted" onClick={() => setIsGuicheManagementOpen(true)}>
                          <Icon icon="lucide:settings" width={14} height={14} />
                        </IconButton>
                        <IconButton type="button" aria-label="Trocar guichê" title="Trocar guichê" variant="ghost" size="xs" rounded="lg" color="fg.muted" onClick={() => setShowGuicheConfig(!showGuicheConfig)}>
                          <Icon icon="lucide:arrow-left-right" width={14} height={14} />
                        </IconButton>
                      </HStack>
                    </Flex>
                    <Box p={4}>
                      {showGuicheConfig ? (
                        <Stack gap={2}>
                          {guiches.length === 0 ? (
                            <Text fontSize="xs" color="fg.muted">
                              Nenhum guichê cadastrado.
                            </Text>
                          ) : (
                            guiches.map((g) => (
                              <chakra.button
                                key={g.id}
                                type="button"
                                onClick={() => handleSelecionarGuiche(g.id)}
                                w="full"
                                px={3.5}
                                py={2.5}
                                rounded="xl"
                                borderWidth="1px"
                                display="flex"
                                alignItems="center"
                                justifyContent="space-between"
                                cursor="pointer"
                                bg={guicheSelecionado === g.id ? { base: 'brand.50', _dark: 'brand.950/60' } : 'bg.subtle'}
                                borderColor={guicheSelecionado === g.id ? 'brand.500' : 'border.subtle'}
                                color={guicheSelecionado === g.id ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.primary'}
                              >
                                <Text fontSize="xs" fontWeight="semibold">
                                  {g.nome}
                                </Text>
                                {guicheSelecionado === g.id && <Icon icon="lucide:check" width={14} height={14} />}
                              </chakra.button>
                            ))
                          )}
                        </Stack>
                      ) : (
                        <HStack gap={2.5} px={3.5} py={2.5} bg="bg.subtle" rounded="xl" borderWidth="1px" borderColor="border.subtle">
                          <Box color="emerald.500" display="inline-flex">
                            <Icon icon="lucide:check-circle-2" width={16} height={16} />
                          </Box>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                            {guicheAtualNome}
                          </Text>
                        </HStack>
                      )}
                    </Box>
                  </Box>

                  {/* Gerar Senha */}
                  <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" overflow="hidden">
                    <Box px={4} py={3} borderBottomWidth="1px" borderColor="border.subtle">
                      <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Gerar nova senha
                      </Text>
                    </Box>
                    <Stack p={4} gap={4}>
                      <Box>
                        <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted" mb={2}>
                          Tipo de atendimento
                        </Text>
                        <SimpleGrid columns={2} gap={2}>
                          <Button
                            type="button"
                            size="sm"
                            h="36px"
                            rounded="xl"
                            variant={tipoSenha === TipoSenha.ATENDIMENTO ? 'solid' : 'outline'}
                            colorPalette="brand"
                            bg={tipoSenha === TipoSenha.ATENDIMENTO ? 'brand.600' : undefined}
                            color={tipoSenha === TipoSenha.ATENDIMENTO ? 'white' : 'fg.secondary'}
                            borderColor="border.subtle"
                            fontSize="xs"
                            cursor="pointer"
                            onClick={() => setTipoSenha(TipoSenha.ATENDIMENTO)}
                          >
                            <Icon icon="lucide:stethoscope" width={14} height={14} />
                            Consulta
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            h="36px"
                            rounded="xl"
                            variant={tipoSenha === TipoSenha.EXAME ? 'solid' : 'outline'}
                            colorPalette="purple"
                            bg={tipoSenha === TipoSenha.EXAME ? 'purple.600' : undefined}
                            color={tipoSenha === TipoSenha.EXAME ? 'white' : 'fg.secondary'}
                            borderColor="border.subtle"
                            fontSize="xs"
                            cursor="pointer"
                            onClick={() => setTipoSenha(TipoSenha.EXAME)}
                          >
                            <Icon icon="lucide:microscope" width={14} height={14} />
                            Exame
                          </Button>
                        </SimpleGrid>
                      </Box>

                      <Box>
                        <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted" mb={2}>
                          Emitir senha
                        </Text>
                        <SimpleGrid columns={2} gap={2}>
                          <chakra.button
                            type="button"
                            onClick={() => gerarSenha(TipoSenhaPrioridade.NORMAL)}
                            bg="bg.subtle"
                            _hover={{ bg: { base: 'brand.50', _dark: 'brand.950/50' }, borderColor: 'brand.400' }}
                            p={3.5}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            display="flex"
                            flexDirection="column"
                            alignItems="center"
                            gap={1}
                            cursor="pointer"
                          >
                            <Text fontSize="xl" fontWeight="bold" color={{ base: 'brand.600', _dark: 'brand.400' }}>
                              A
                            </Text>
                            <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                              Normal
                            </Text>
                          </chakra.button>
                          <chakra.button
                            type="button"
                            onClick={() => gerarSenha(TipoSenhaPrioridade.PREFERENCIAL)}
                            bg="bg.subtle"
                            _hover={{ bg: { base: 'amber.50', _dark: 'amber.950/50' }, borderColor: 'amber.400' }}
                            p={3.5}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            display="flex"
                            flexDirection="column"
                            alignItems="center"
                            gap={1}
                            cursor="pointer"
                          >
                            <Text fontSize="xl" fontWeight="bold" color="amber.600">
                              P
                            </Text>
                            <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                              Preferencial
                            </Text>
                          </chakra.button>
                        </SimpleGrid>
                      </Box>

                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        w="full"
                        rounded="xl"
                        color={{ base: 'rose.600', _dark: 'rose.400' }}
                        _hover={{ bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                        cursor="pointer"
                        onClick={resetarSenhas}
                      >
                        Resetar todas as senhas
                      </Button>
                    </Stack>
                  </Box>
                </Stack>
              </Box>

              {/* Coluna Direita: Lista de Senhas */}
              <Flex bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" overflow="hidden" direction="column" minH={0}>
                <Flex px={5} py={3.5} borderBottomWidth="1px" borderColor="border.subtle" align="center" justify="space-between">
                  <HStack gap={2}>
                    <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                      Senhas na fila
                    </Text>
                    <Badge rounded="full" px={2} py={0.5} fontSize="xs" variant="subtle" colorPalette="brand">
                      {senhas.length}
                    </Badge>
                  </HStack>
                  <IconButton
                    type="button"
                    aria-label="Atualizar senhas"
                    variant="outline"
                    size="sm"
                    h="34px"
                    w="34px"
                    rounded="xl"
                    borderColor="border.subtle"
                    color="fg.secondary"
                    cursor="pointer"
                    onClick={carregarSenhas}
                  >
                    <Box display="inline-flex" animation={loadingSenhas ? 'spin 1s linear infinite' : undefined}>
                      <Icon icon="lucide:refresh-cw" width={14} height={14} />
                    </Box>
                  </IconButton>
                </Flex>

                <Box flex={1} overflowY="auto" p={5} minH={0}>
                  {loadingSenhas ? (
                    <Stack gap={3}>
                      {[1, 2, 3].map((i) => (
                        <Skeleton key={i} h={16} rounded="xl" />
                      ))}
                    </Stack>
                  ) : senhas.length === 0 ? (
                    <Flex h="full" align="center" justify="center">
                      <EmptyState
                        title="Nenhuma senha gerada"
                        description="Emita uma senha normal ou preferencial no painel ao lado."
                        icon={<Icon icon="lucide:ticket" width={26} height={26} />}
                      />
                    </Flex>
                  ) : (
                    <Stack gap={5}>
                      {senhasPreferenciais.length > 0 && (
                        <Box>
                          <Text fontSize="xs" fontWeight="semibold" color="amber.600" mb={2.5}>
                            Preferencial ({senhasPreferenciais.length})
                          </Text>
                          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                            {senhasPreferenciais.map((s) => (
                              <SenhaRow key={s.id} senha={s} onCancel={cancelarSenha} onPrint={setSenhaParaImprimir} />
                            ))}
                          </SimpleGrid>
                        </Box>
                      )}
                      {senhasNormais.length > 0 && (
                        <Box>
                          <Text fontSize="xs" fontWeight="semibold" color={{ base: 'brand.600', _dark: 'brand.400' }} mb={2.5}>
                            Normal ({senhasNormais.length})
                          </Text>
                          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                            {senhasNormais.map((s) => (
                              <SenhaRow key={s.id} senha={s} onCancel={cancelarSenha} onPrint={setSenhaParaImprimir} />
                            ))}
                          </SimpleGrid>
                        </Box>
                      )}
                    </Stack>
                  )}
                </Box>
              </Flex>
            </Grid>
          ) : (
            <Grid templateColumns={{ base: '1fr', lg: '320px 1fr' }} gap={4} h="full" autoRows={{ base: 'auto', lg: '1fr' }}>
              <Box overflowY={{ lg: 'auto' }} minH={0}>
                <Stack gap={4}>
                  <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" p={4}>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
                      Consultório / Sala
                    </Text>
                    <Select.Root
                      collection={consultoriosCollection}
                      value={[consultorioAtual]}
                      onValueChange={(d) => setConsultorioAtual(d.value[0] ?? 'CONSULTÓRIO 01')}
                      positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                    >
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="38px" rounded="xl" borderColor="border.subtle" bg="bg.subtle" fontSize="xs" fontWeight="semibold">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                            {consultoriosCollection.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select.Positioner>
                      </Portal>
                    </Select.Root>
                  </Box>

                  <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" p={4}>
                    <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2.5}>
                      Filtrar fila
                    </Text>
                    <Stack gap={2}>
                      <Button
                        type="button"
                        size="sm"
                        h="38px"
                        rounded="xl"
                        justifyContent="space-between"
                        variant={statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM ? 'subtle' : 'outline'}
                        colorPalette={statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM ? 'amber' : undefined}
                        borderColor="border.subtle"
                        cursor="pointer"
                        onClick={() => setStatusFiltro(StatusAtendimento.AGUARDANDO_TRIAGEM)}
                      >
                        <HStack gap={2}>
                          <Icon icon="lucide:heart-pulse" width={15} height={15} />
                          <Text fontSize="xs">Triagem</Text>
                        </HStack>
                        {statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM && <Icon icon="lucide:check" width={14} height={14} />}
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        h="38px"
                        rounded="xl"
                        justifyContent="space-between"
                        variant={statusFiltro === StatusAtendimento.AGUARDANDO_ATENDIMENTO ? 'subtle' : 'outline'}
                        colorPalette={statusFiltro === StatusAtendimento.AGUARDANDO_ATENDIMENTO ? 'emerald' : undefined}
                        borderColor="border.subtle"
                        cursor="pointer"
                        onClick={() => setStatusFiltro(StatusAtendimento.AGUARDANDO_ATENDIMENTO)}
                      >
                        <HStack gap={2}>
                          <Icon icon="lucide:stethoscope" width={15} height={15} />
                          <Text fontSize="xs">Atendimento Médico</Text>
                        </HStack>
                        {statusFiltro === StatusAtendimento.AGUARDANDO_ATENDIMENTO && <Icon icon="lucide:check" width={14} height={14} />}
                      </Button>
                    </Stack>
                  </Box>
                </Stack>
              </Box>

              <Flex bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" overflow="hidden" direction="column" minH={0}>
                <Flex px={5} py={3.5} borderBottomWidth="1px" borderColor="border.subtle" align="center" justify="space-between">
                  <HStack gap={2}>
                    <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                      {statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM ? 'Fila para Triagem' : 'Fila de Consultórios'}
                    </Text>
                    <Badge rounded="full" px={2} py={0.5} fontSize="xs" variant="subtle" colorPalette="brand">
                      {pacientesFila.length}
                    </Badge>
                  </HStack>
                  <IconButton type="button" aria-label="Atualizar fila" variant="outline" size="sm" h="34px" w="34px" rounded="xl" borderColor="border.subtle" color="fg.secondary" cursor="pointer" onClick={carregarFilaClinica}>
                    <Box display="inline-flex" animation={loadingClinico ? 'spin 1s linear infinite' : undefined}>
                      <Icon icon="lucide:refresh-cw" width={14} height={14} />
                    </Box>
                  </IconButton>
                </Flex>

                <Box flex={1} overflowY="auto" p={5} minH={0}>
                  {loadingClinico ? (
                    <Stack gap={3}>
                      {[1, 2, 3].map((i) => (
                        <Skeleton key={i} h={16} rounded="xl" />
                      ))}
                    </Stack>
                  ) : pacientesFila.length === 0 ? (
                    <Flex h="full" align="center" justify="center">
                      <EmptyState
                        title="Ninguém aguardando"
                        description="Nenhum paciente neste status no momento."
                        icon={<Icon icon="lucide:users" width={26} height={26} />}
                      />
                    </Flex>
                  ) : (
                    <VStack gap={2.5} align="stretch">
                      {pacientesFila.map((paciente) => (
                        <Flex
                          key={paciente.id}
                          align="center"
                          justify="space-between"
                          gap={3}
                          p={3.5}
                          bg="bg.subtle"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          rounded="xl"
                        >
                          <HStack gap={3} minW={0}>
                            <Flex w={9} h={9} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" align="center" justify="center" color="fg.muted" flexShrink={0}>
                              <Icon icon="lucide:user" width={16} height={16} />
                            </Flex>
                            <Box minW={0}>
                              <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                                {paciente.paciente?.nome}
                              </Text>
                              <Text fontSize="xs" color="fg.muted" truncate>
                                {paciente.especialidade?.nome || 'Clínica Geral'} •{' '}
                                {new Date(paciente.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </Text>
                            </Box>
                          </HStack>

                          <Button
                            type="button"
                            size="xs"
                            variant="subtle"
                            colorPalette={statusFiltro === StatusAtendimento.AGUARDANDO_TRIAGEM ? 'amber' : 'emerald'}
                            rounded="lg"
                            px={3}
                            fontWeight="semibold"
                            cursor="pointer"
                            flexShrink={0}
                            onClick={() => chamarPaciente(paciente)}
                          >
                            <Icon icon="lucide:volume-2" width={13} height={13} />
                            Chamar
                          </Button>
                        </Flex>
                      ))}
                    </VStack>
                  )}
                </Box>
              </Flex>
            </Grid>
          )}
        </Box>
      </Flex>

      <GuicheManagementModal
        isOpen={isGuicheManagementOpen}
        onClose={() => {
          setIsGuicheManagementOpen(false);
          carregarGuiches();
        }}
      />
      <SenhaPrintModal
        isOpen={!!senhaParaImprimir}
        onClose={() => setSenhaParaImprimir(null)}
        senha={senhaParaImprimir}
      />
    </ProtectedRoute>
  );
}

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
  const isPref = senha.tipo_senha === 'PREFERENCIAL';

  return (
    <Flex
      align="center"
      justify="space-between"
      p={3.5}
      rounded="xl"
      borderWidth="1px"
      bg={isChamada ? { base: 'amber.50', _dark: 'amber.950/40' } : 'bg.subtle'}
      borderColor={isChamada ? 'amber.300' : 'border.subtle'}
    >
      <HStack gap={3}>
        <Flex
          h={9}
          w={9}
          align="center"
          justify="center"
          rounded="lg"
          fontSize="xs"
          fontWeight="bold"
          bg={isPref ? { base: 'amber.100', _dark: 'amber.950/60' } : { base: 'brand.50', _dark: 'brand.950/60' }}
          color={isPref ? 'amber.700' : { base: 'brand.600', _dark: 'brand.400' }}
        >
          {senha.codigo.split('-')[0]}
        </Flex>
        <Box>
          <Text fontSize="md" fontWeight="bold" color="fg.primary" lineHeight={1.15}>
            {senha.codigo}
          </Text>
          <HStack gap={1.5} mt={0.5}>
            <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" variant="subtle" colorPalette={isPref ? 'amber' : 'brand'}>
              {isPref ? 'Preferencial' : 'Normal'}
            </Badge>
            <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" variant="subtle" colorPalette={senha.tipo === 'EXAME' ? 'purple' : 'gray'}>
              {senha.tipo === 'EXAME' ? 'Exame' : 'Consulta'}
            </Badge>
            {isChamada && (
              <Badge px={1.5} py={0.5} rounded="md" fontSize="2xs" colorPalette="amber">
                Chamada
              </Badge>
            )}
          </HStack>
        </Box>
      </HStack>
      <HStack gap={1}>
        <IconButton type="button" aria-label="Imprimir senha" title="Imprimir" variant="ghost" size="xs" rounded="lg" color="fg.muted" cursor="pointer" _hover={{ color: 'brand.600', bg: 'bg.surface' }} onClick={() => onPrint(senha)}>
          <Icon icon="lucide:printer" width={14} height={14} />
        </IconButton>
        <IconButton type="button" aria-label="Cancelar senha" title="Cancelar" variant="ghost" size="xs" rounded="lg" color="fg.muted" cursor="pointer" _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }} onClick={() => onCancel(senha)}>
          <Icon icon="lucide:trash-2" width={14} height={14} />
        </IconButton>
      </HStack>
    </Flex>
  );
}
