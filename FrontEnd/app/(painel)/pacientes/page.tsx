'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  Stack,
  Table,
  Text,
  VStack,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { PacienteFormModal } from '@/components/paciente/PacienteFormModal';
import { Pagination } from '@/components/Pagination';
import { VendaPacoteModal } from '@/components/pacote/VendaPacoteModal';
import { PacotePacienteModal } from '@/components/pacote/PacotePacienteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { PacienteViewModal } from '@/components/paciente/PacienteViewModal';
import { PacienteHistoricoSaudeModal } from '@/components/paciente/PacienteHistoricoSaudeModal';
import { LaudoAihModal } from '@/components/atendimento/LaudoAihModal';
import { maskCPF, maskTelefone, maskCartaoSUS } from '@/utils/masks';
import { usePacientes } from './usePacientes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import type { Paciente } from '@/types/assistencial/paciente';

type FiltroRapido = 'TODOS' | 'INTERNADOS' | 'COM_SUS' | 'PENDENTES';
type ModoVisualizacao = 'tabela' | 'cards';

export default function PacientesPage() {
  const router = useRouter();
  const {
    pacientes,
    loading,
    erro,
    buscaInput,
    setBuscaInput,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    pacienteEditando,
    setPacienteEditando,
    pacienteParaExcluir,
    setPacienteParaExcluir,
    isExcluindo,
    isModalOpen,
    setIsModalOpen,
    isVendaPacoteModal,
    setIsVendaPacoteModal,
    isPacotePacienteModalOpen,
    setIsPacotePacienteModalOpen,
    pacienteVisualizando,
    isViewModalOpen,
    setIsViewModalOpen,
    handleBusca,
    confirmarExclusao,
    handleVisualizarPaciente,
    handleEditarPaciente,
    carregarPacientes,
  } = usePacientes();

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [pacienteHistorico, setPacienteHistorico] = useState<Paciente | null>(null);
  const [pacienteSolicitarInternacao, setPacienteSolicitarInternacao] = useState<Paciente | null>(null);
  const [pacienteSelecionado, setPacienteSelecionado] = useState<Paciente | null>(null);
  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');
  const [modoVisualizacao, setModoVisualizacao] = useState<ModoVisualizacao>('tabela');

  const formatarData = (dataStr?: string) => {
    if (!dataStr) return '-';
    const [ano, mes, dia] = dataStr.split('T')[0].split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const calcularIdade = (dataStr?: string) => {
    if (!dataStr) return null;
    const [ano, mes, dia] = dataStr.split('T')[0].split('-').map(Number);
    if (!ano || !mes || !dia) return null;
    const hoje = new Date();
    let idade = hoje.getFullYear() - ano;
    const m = hoje.getMonth() + 1 - mes;
    if (m < 0 || (m === 0 && hoje.getDate() < dia)) {
      idade--;
    }
    return idade >= 0 ? `${idade} anos` : null;
  };

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const copiarCPF = (id: number, cpf: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!cpf) return;
    navigator.clipboard.writeText(maskCPF(cpf));
    setCopiedId(id);
    toast.success('CPF copiado para a área de transferência');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setFiltroRapido('TODOS');
    setPaginaAtual(1);
    carregarPacientes('', 1);
  };

  const resumoPagina = useMemo(() => {
    const internados = pacientes.filter((p) => p.esta_internado).length;
    const comSus = pacientes.filter((p) => Boolean(p.cartao_sus)).length;
    const pendentes = pacientes.filter((p) => !p.telefone || !p.cartao_sus).length;
    return { internados, comSus, pendentes };
  }, [pacientes]);

  const pacientesVisiveis = useMemo(() => {
    if (filtroRapido === 'INTERNADOS') return pacientes.filter((p) => p.esta_internado);
    if (filtroRapido === 'COM_SUS') return pacientes.filter((p) => Boolean(p.cartao_sus));
    if (filtroRapido === 'PENDENTES') return pacientes.filter((p) => !p.telefone || !p.cartao_sus);
    return pacientes;
  }, [pacientes, filtroRapido]);

  const pacienteAtivo = useMemo(() => {
    if (!pacienteSelecionado) return null;
    return pacientes.find((p) => p.id === pacienteSelecionado.id) ?? pacienteSelecionado;
  }, [pacientes, pacienteSelecionado]);

  const kpiCards: {
    id: FiltroRapido;
    label: string;
    valor: number;
    subtitulo: string;
    icone: string;
    cor: string;
  }[] = [
    {
      id: 'TODOS',
      label: 'Total cadastrados',
      valor: totalRegistros,
      subtitulo: 'Base ativa da unidade',
      icone: 'lucide:users',
      cor: 'brand',
    },
    {
      id: 'INTERNADOS',
      label: 'Internados (página)',
      valor: resumoPagina.internados,
      subtitulo: 'Em acompanhamento hospitalar',
      icone: 'lucide:bed-double',
      cor: 'indigo',
    },
    {
      id: 'COM_SUS',
      label: 'Com Cartão SUS',
      valor: resumoPagina.comSus,
      subtitulo: 'CNS validado no cadastro',
      icone: 'lucide:credit-card',
      cor: 'emerald',
    },
    {
      id: 'PENDENTES',
      label: 'Dados pendentes',
      valor: resumoPagina.pendentes,
      subtitulo: 'Sem telefone ou Cartão SUS',
      icone: 'lucide:alert-circle',
      cor: 'amber',
    },
  ];

  return (
    <ProtectedRoute permission="paciente:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
        color="fg.primary"
      >
        {/* CABEÇALHO LIMPO + AÇÕES PRINCIPAIS */}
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
              <Icon icon="lucide:users-round" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                  Pacientes
                </Heading>
                {!loading && (
                  <Badge
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    variant="subtle"
                    colorPalette="brand"
                    textTransform="none"
                  >
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Diretório clínico, prontuários, histórico de saúde e pacotes assistenciais
              </Text>
            </Box>
          </HStack>

          <HStack gap={2} flexWrap="wrap" justify={{ base: 'flex-start', lg: 'flex-end' }}>
            <Can permission="pacote_paciente:ler">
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
                onClick={() => setIsPacotePacienteModalOpen(true)}
              >
                <Icon icon="lucide:layers" width={15} height={15} />
                Pacotes Ativos
              </Button>
            </Can>

            <Can permission="pacote_paciente:criar">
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
                onClick={() => setIsVendaPacoteModal(true)}
              >
                <Icon icon="lucide:badge-dollar-sign" width={15} height={15} />
                Vender Pacote
              </Button>
            </Can>

            <Can permission="paciente:criar">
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
                onClick={() => {
                  setPacienteEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:user-plus" width={15} height={15} />
                Novo Paciente
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* FAIXA DE TELEMETRIA / FILTROS RÁPIDOS INTERATIVOS */}
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3} flexShrink={0}>
          {kpiCards.map((card) => {
            const ativo = filtroRapido === card.id;
            return (
              <chakra.button
                key={card.id}
                type="button"
                onClick={() => setFiltroRapido(card.id)}
                aria-pressed={ativo}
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
                transition="border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease"
                _hover={{ borderColor: ativo ? 'brand.500' : 'border.strong', bg: 'bg.surface' }}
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
                <Text fontSize="2xl" fontWeight="bold" color="fg.primary" lineHeight={1.2} mt={1.5}>
                  {loading ? '—' : card.valor}
                </Text>
                <Text fontSize="2xs" color="fg.muted" mt={0.5} truncate>
                  {card.subtitulo}
                </Text>
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* WORKSPACE PRINCIPAL: LISTA/CARDS + PAINEL LATERAL DE FICHA RÁPIDA */}
        <Flex flex={1} minH={0} gap={4}>
          {/* ÁREA DE DADOS */}
          <Flex
            flex={1}
            direction="column"
            minH={0}
            minW={0}
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="xs"
            overflow="hidden"
          >
            {/* TOOLBAR DE BUSCA E VISUALIZAÇÃO */}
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
              <chakra.form
                onSubmit={handleBusca}
                display="flex"
                alignItems="center"
                gap={2}
                flex={1}
                maxW="lg"
              >
                <Box position="relative" flex={1}>
                  <Box
                    position="absolute"
                    left={3.5}
                    top="50%"
                    transform="translateY(-50%)"
                    pointerEvents="none"
                    color="fg.muted"
                    zIndex={1}
                    display="inline-flex"
                  >
                    <Icon icon="lucide:search" width={15} height={15} />
                  </Box>
                  <Input
                    type="text"
                    aria-label="Pesquisar paciente"
                    placeholder="Pesquisar por nome, CPF ou prontuário..."
                    value={buscaInput}
                    onChange={(e) => setBuscaInput(e.target.value)}
                    h="38px"
                    pl={10}
                    pr={9}
                    rounded="xl"
                    bg="bg.subtle"
                    borderColor="border.subtle"
                    fontSize="sm"
                    color="fg.primary"
                  />
                  {buscaInput && (
                    <IconButton
                      type="button"
                      aria-label="Limpar busca"
                      variant="ghost"
                      size="xs"
                      onClick={limparBusca}
                      position="absolute"
                      right={1.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      cursor="pointer"
                      _hover={{ color: 'fg.primary' }}
                    >
                      <Icon icon="lucide:x" width={14} height={14} />
                    </IconButton>
                  )}
                </Box>
                <Button
                  type="submit"
                  size="sm"
                  h="38px"
                  px={4}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                  cursor="pointer"
                  flexShrink={0}
                >
                  Buscar
                </Button>
              </chakra.form>

              <HStack gap={2} justify="flex-end">
                {filtroRapido !== 'TODOS' && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    color="fg.muted"
                    rounded="lg"
                    cursor="pointer"
                    onClick={() => setFiltroRapido('TODOS')}
                  >
                    <Icon icon="lucide:x" width={13} height={13} />
                    Limpar filtro
                  </Button>
                )}

                {/* Alternador Tabela / Cards */}
                <HStack
                  gap={0.5}
                  p={0.5}
                  bg="bg.subtle"
                  rounded="xl"
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <IconButton
                    type="button"
                    size="xs"
                    aria-label="Visualização em tabela"
                    title="Tabela"
                    variant="ghost"
                    rounded="lg"
                    cursor="pointer"
                    bg={modoVisualizacao === 'tabela' ? 'bg.surface' : 'transparent'}
                    color={modoVisualizacao === 'tabela' ? 'brand.600' : 'fg.muted'}
                    shadow={modoVisualizacao === 'tabela' ? 'xs' : 'none'}
                    onClick={() => setModoVisualizacao('tabela')}
                  >
                    <Icon icon="lucide:table-2" width={15} height={15} />
                  </IconButton>
                  <IconButton
                    type="button"
                    size="xs"
                    aria-label="Visualização em cards"
                    title="Cards"
                    variant="ghost"
                    rounded="lg"
                    cursor="pointer"
                    bg={modoVisualizacao === 'cards' ? 'bg.surface' : 'transparent'}
                    color={modoVisualizacao === 'cards' ? 'brand.600' : 'fg.muted'}
                    shadow={modoVisualizacao === 'cards' ? 'xs' : 'none'}
                    onClick={() => setModoVisualizacao('cards')}
                  >
                    <Icon icon="lucide:layout-grid" width={15} height={15} />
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
                  onClick={() => carregarPacientes(buscaInput, paginaAtual)}
                  _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                >
                  <Box
                    display="inline-flex"
                    animation={loading ? 'spin 1s linear infinite' : undefined}
                  >
                    <Icon icon="lucide:refresh-cw" width={15} height={15} />
                  </Box>
                </IconButton>
              </HStack>
            </Flex>

            {/* CONTEÚDO (TABELA OU CARDS) */}
            <Box flex={1} overflowX="auto" overflowY="auto" w="full" className="custom-scrollbar">
              {loading ? (
                <Box p={4}>
                  <TableSkeleton rows={8} cols={5} />
                </Box>
              ) : erro ? (
                <VStack h="full" align="center" justify="center" p={8} textAlign="center" gap={2}>
                  <Flex
                    w={12}
                    h={12}
                    rounded="2xl"
                    bg={{ base: 'rose.50', _dark: 'rose.950/50' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                    align="center"
                    justify="center"
                    color={{ base: 'rose.600', _dark: 'rose.400' }}
                  >
                    <Icon icon="lucide:alert-triangle" width={22} height={22} />
                  </Flex>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                    Erro ao carregar pacientes
                  </Text>
                  <Text fontSize="xs" color="fg.muted" maxW="md">
                    {erro}
                  </Text>
                  <Button
                    type="button"
                    size="sm"
                    mt={2}
                    rounded="xl"
                    colorPalette="brand"
                    cursor="pointer"
                    onClick={() => carregarPacientes(buscaInput, paginaAtual)}
                  >
                    Tentar novamente
                  </Button>
                </VStack>
              ) : pacientesVisiveis.length === 0 ? (
                <Flex h="full" align="center" justify="center" p={6}>
                  <EmptyState
                    title="Nenhum paciente encontrado"
                    description={
                      buscaInput
                        ? `Não encontramos resultados para "${buscaInput}".`
                        : filtroRapido !== 'TODOS'
                          ? 'Nenhum paciente desta página corresponde ao filtro rápido selecionado.'
                          : 'Ainda não existem pacientes cadastrados no sistema.'
                    }
                    icon={<Icon icon="lucide:users" width={28} height={28} />}
                  />
                </Flex>
              ) : modoVisualizacao === 'tabela' ? (
                <Table.Root size="sm" interactive whiteSpace="nowrap">
                  <Table.Header
                    position="sticky"
                    top={0}
                    bg="bg.subtle"
                    zIndex={10}
                  >
                    <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                      <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Paciente
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Prontuário
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        CPF
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Idade / Nasc.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                        Contato
                      </Table.ColumnHeader>
                      <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                        Ações
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body fontSize="sm">
                    {pacientesVisiveis.map((paciente) => {
                      const idade = calcularIdade(paciente.data_nascimento);
                      const selecionado = pacienteAtivo?.id === paciente.id;
                      return (
                        <Table.Row
                          key={paciente.id}
                          onClick={() => setPacienteSelecionado(selecionado ? null : paciente)}
                          cursor="pointer"
                          borderBottomWidth="1px"
                          borderColor="table.rowBorder"
                          bg={selecionado ? { base: 'brand.50/70', _dark: 'brand.950/35' } : 'transparent'}
                          _hover={{
                            bg: selecionado
                              ? { base: 'brand.50', _dark: 'brand.950/45' }
                              : 'bg.subtle',
                          }}
                          transition="background-color 0.15s ease"
                        >
                          {/* PACIENTE */}
                          <Table.Cell px={5} py={3.5}>
                            <HStack gap={3}>
                              <Flex
                                w={9}
                                h={9}
                                rounded="xl"
                                bg={
                                  paciente.esta_internado
                                    ? { base: 'indigo.50', _dark: 'indigo.950/60' }
                                    : { base: 'brand.50', _dark: 'brand.950/60' }
                                }
                                color={
                                  paciente.esta_internado
                                    ? { base: 'indigo.600', _dark: 'indigo.300' }
                                    : { base: 'brand.600', _dark: 'brand.300' }
                                }
                                align="center"
                                justify="center"
                                fontWeight="bold"
                                fontSize="xs"
                                flexShrink={0}
                              >
                                {obterIniciais(paciente.nome)}
                              </Flex>
                              <Box minW={0}>
                                <HStack gap={2} align="center">
                                  <Text fontWeight="semibold" color="fg.primary" truncate maxW="240px">
                                    {paciente.nome}
                                  </Text>
                                  {paciente.esta_internado && (
                                    <Badge
                                      display="inline-flex"
                                      alignItems="center"
                                      gap={1}
                                      px={2}
                                      py={0.5}
                                      rounded="full"
                                      fontSize="2xs"
                                      fontWeight="semibold"
                                      colorPalette="indigo"
                                      variant="subtle"
                                      textTransform="none"
                                    >
                                      <Icon icon="lucide:bed-double" width={11} height={11} />
                                      Internado
                                    </Badge>
                                  )}
                                </HStack>
                                <HStack gap={2} mt={0.5} fontSize="2xs" color="fg.muted">
                                  {paciente.esta_internado && (paciente.internacao_ativa?.setor || paciente.internacao_ativa?.leito) ? (
                                    <Text fontWeight="semibold" color={{ base: 'indigo.600', _dark: 'indigo.400' }}>
                                      {[
                                        paciente.internacao_ativa?.setor,
                                        paciente.internacao_ativa?.leito ? `Leito ${paciente.internacao_ativa.leito}` : null,
                                      ]
                                        .filter(Boolean)
                                        .join(' • ')}
                                    </Text>
                                  ) : paciente.cartao_sus ? (
                                    <Text>CNS: {maskCartaoSUS(paciente.cartao_sus)}</Text>
                                  ) : (
                                    <Text color={{ base: 'amber.600', _dark: 'amber.400' }}>Sem Cartão SUS</Text>
                                  )}
                                </HStack>
                              </Box>
                            </HStack>
                          </Table.Cell>

                          {/* PRONTUÁRIO */}
                          <Table.Cell px={4} py={3.5}>
                            {paciente.numero_prontuario ? (
                              <Text
                                as="span"
                                fontFamily="mono"
                                fontSize="xs"
                                fontWeight="semibold"
                                px={2}
                                py={1}
                                rounded="lg"
                                bg="bg.subtle"
                                color="fg.secondary"
                                borderWidth="1px"
                                borderColor="border.subtle"
                              >
                                {paciente.numero_prontuario}
                              </Text>
                            ) : (
                              <Text fontSize="xs" color="fg.muted">—</Text>
                            )}
                          </Table.Cell>

                          {/* CPF */}
                          <Table.Cell px={4} py={3.5}>
                            <HStack display="inline-flex" gap={1.5} fontFamily="mono" fontSize="xs" color="fg.secondary">
                              <Text as="span">{maskCPF(paciente.cpf)}</Text>
                              <chakra.button
                                type="button"
                                onClick={(e) => copiarCPF(paciente.id, paciente.cpf, e)}
                                title="Copiar CPF"
                                aria-label="Copiar CPF"
                                display="inline-flex"
                                p={1}
                                rounded="md"
                                color={copiedId === paciente.id ? 'emerald.500' : 'fg.muted'}
                                cursor="pointer"
                                _hover={{ color: 'brand.600', bg: 'bg.muted' }}
                              >
                                <Icon icon={copiedId === paciente.id ? 'lucide:check' : 'lucide:copy'} width={13} height={13} />
                              </chakra.button>
                            </HStack>
                          </Table.Cell>

                          {/* IDADE / NASCIMENTO */}
                          <Table.Cell px={4} py={3.5}>
                            <Stack gap={0}>
                              <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                                {idade || '—'}
                              </Text>
                              <Text fontSize="2xs" color="fg.muted">
                                {formatarData(paciente.data_nascimento)}
                              </Text>
                            </Stack>
                          </Table.Cell>

                          {/* CONTATO */}
                          <Table.Cell px={4} py={3.5}>
                            {paciente.telefone ? (
                              <HStack gap={1.5} fontSize="xs" color="fg.secondary">
                                <Box color="emerald.500" display="inline-flex">
                                  <Icon icon="lucide:phone" width={13} height={13} />
                                </Box>
                                <Text as="span">{maskTelefone(paciente.telefone)}</Text>
                              </HStack>
                            ) : (
                              <Text fontSize="xs" color="fg.muted">—</Text>
                            )}
                          </Table.Cell>

                          {/* AÇÕES LIMPAS */}
                          <Table.Cell px={5} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
                            <HStack justify="flex-end" gap={1.5}>
                              <Can permission="paciente:ler">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="subtle"
                                  colorPalette="brand"
                                  rounded="lg"
                                  px={2.5}
                                  fontWeight="semibold"
                                  cursor="pointer"
                                  onClick={() => router.push(`/pacientes/${paciente.id}/prontuario`)}
                                >
                                  <Icon icon="lucide:folder-heart" width={13} height={13} />
                                  Prontuário
                                </Button>
                              </Can>
                              <Can permission="paciente:atualizar">
                                <IconButton
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  rounded="lg"
                                  aria-label="Editar paciente"
                                  title="Editar cadastro"
                                  color="fg.muted"
                                  cursor="pointer"
                                  _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                                  onClick={() => handleEditarPaciente(paciente.id)}
                                >
                                  <Icon icon="lucide:pencil" width={14} height={14} />
                                </IconButton>
                              </Can>
                              <IconButton
                                type="button"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                aria-label="Abrir painel de ações"
                                title="Mais ações e resumo"
                                color={selecionado ? 'brand.600' : 'fg.muted'}
                                bg={selecionado ? { base: 'brand.50', _dark: 'brand.950/60' } : 'transparent'}
                                cursor="pointer"
                                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                                onClick={() => setPacienteSelecionado(selecionado ? null : paciente)}
                              >
                                <Icon icon="lucide:panel-right-open" width={14} height={14} />
                              </IconButton>
                            </HStack>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>
              ) : (
                /* MODO CARDS CLÍNICOS */
                <SimpleGrid columns={{ base: 1, md: 2, xl: pacienteAtivo ? 2 : 3 }} gap={3.5} p={4}>
                  {pacientesVisiveis.map((paciente) => {
                    const idade = calcularIdade(paciente.data_nascimento);
                    const selecionado = pacienteAtivo?.id === paciente.id;
                    return (
                      <Box
                        key={paciente.id}
                        onClick={() => setPacienteSelecionado(selecionado ? null : paciente)}
                        cursor="pointer"
                        p={4}
                        rounded="2xl"
                        borderWidth="1px"
                        borderColor={selecionado ? 'brand.500' : 'border.subtle'}
                        bg={selecionado ? { base: 'brand.50/40', _dark: 'brand.950/25' } : 'bg.surface'}
                        transition="border-color 0.15s ease, box-shadow 0.15s ease"
                        _hover={{ borderColor: selecionado ? 'brand.500' : 'border.strong', shadow: 'xs' }}
                      >
                        <Flex align="flex-start" justify="space-between" gap={3}>
                          <HStack gap={3} minW={0}>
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
                              {obterIniciais(paciente.nome)}
                            </Flex>
                            <Box minW={0}>
                              <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                                {paciente.nome}
                              </Text>
                              <Text fontSize="xs" color="fg.muted">
                                {idade ? `${idade} • ` : ''}{formatarData(paciente.data_nascimento)}
                              </Text>
                            </Box>
                          </HStack>
                          {paciente.esta_internado && (
                            <Badge colorPalette="indigo" variant="subtle" rounded="full" fontSize="2xs" px={2}>
                              Internado
                            </Badge>
                          )}
                        </Flex>

                        <SimpleGrid columns={2} gap={2} mt={3.5} pt={3} borderTopWidth="1px" borderColor="border.subtle">
                          <Box>
                            <Text fontSize="2xs" color="fg.muted">CPF</Text>
                            <Text fontSize="xs" fontFamily="mono" fontWeight="medium" color="fg.secondary">
                              {maskCPF(paciente.cpf)}
                            </Text>
                          </Box>
                          <Box>
                            <Text fontSize="2xs" color="fg.muted">Prontuário</Text>
                            <Text fontSize="xs" fontFamily="mono" fontWeight="medium" color="fg.secondary">
                              {paciente.numero_prontuario || '—'}
                            </Text>
                          </Box>
                        </SimpleGrid>

                        <Flex align="center" justify="space-between" mt={3.5} pt={3} borderTopWidth="1px" borderColor="border.subtle" onClick={(e) => e.stopPropagation()}>
                          <Text fontSize="xs" color="fg.muted" truncate>
                            {paciente.telefone ? maskTelefone(paciente.telefone) : 'Sem telefone'}
                          </Text>
                          <HStack gap={1}>
                            <Can permission="paciente:ler">
                              <Button
                                type="button"
                                size="xs"
                                variant="subtle"
                                colorPalette="brand"
                                rounded="lg"
                                cursor="pointer"
                                onClick={() => router.push(`/pacientes/${paciente.id}/prontuario`)}
                              >
                                Prontuário
                              </Button>
                            </Can>
                            <Can permission="paciente:atualizar">
                              <IconButton
                                type="button"
                                size="xs"
                                variant="ghost"
                                rounded="lg"
                                aria-label="Editar paciente"
                                color="fg.muted"
                                cursor="pointer"
                                onClick={() => handleEditarPaciente(paciente.id)}
                              >
                                <Icon icon="lucide:pencil" width={14} height={14} />
                              </IconButton>
                            </Can>
                          </HStack>
                        </Flex>
                      </Box>
                    );
                  })}
                </SimpleGrid>
              )}
            </Box>

            {/* PAGINAÇÃO */}
            {!loading && !erro && pacientes.length > 0 && (
              <Box
                px={5}
                py={3}
                bg="bg.subtle"
                borderTopWidth="1px"
                borderColor="border.subtle"
                flexShrink={0}
              >
                <Pagination
                  paginaAtual={paginaAtual}
                  totalPaginas={totalPaginas}
                  totalRegistros={totalRegistros}
                  onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
                />
              </Box>
            )}
          </Flex>

          {/* PAINEL LATERAL DE RESUMO E AÇÕES RÁPIDAS (MASTER-DETAIL / DRAWER EM TELAS MENORES) */}
          {pacienteAtivo && (
            <>
              <Box
                display={{ base: 'block', xl: 'none' }}
                position="fixed"
                inset={0}
                bg="blackAlpha.500"
                backdropFilter="blur(2px)"
                zIndex={55}
                onClick={() => setPacienteSelecionado(null)}
              />
              <Flex
                position={{ base: 'fixed', xl: 'static' }}
                right={{ base: 3, xl: 'auto' }}
                top={{ base: 3, xl: 'auto' }}
                bottom={{ base: 3, xl: 'auto' }}
                zIndex={{ base: 60, xl: 'auto' }}
                w={{ base: 'min(360px, calc(100vw - 24px))', xl: '340px' }}
                flexShrink={0}
                direction="column"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="2xl"
                shadow={{ base: '2xl', xl: 'xs' }}
                overflow="hidden"
              >
              <Flex
                px={5}
                py={4}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                align="flex-start"
                justify="space-between"
                gap={3}
              >
                <HStack gap={3} minW={0}>
                  <Flex
                    w={11}
                    h={11}
                    rounded="xl"
                    bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                    color={{ base: 'brand.600', _dark: 'brand.300' }}
                    align="center"
                    justify="center"
                    fontWeight="bold"
                    fontSize="sm"
                    flexShrink={0}
                  >
                    {obterIniciais(pacienteAtivo.nome)}
                  </Flex>
                  <Box minW={0}>
                    <Text fontSize="sm" fontWeight="bold" color="fg.primary" lineClamp={2}>
                      {pacienteAtivo.nome}
                    </Text>
                    <HStack gap={1.5} mt={1} flexWrap="wrap">
                      {pacienteAtivo.esta_internado ? (
                        <Badge colorPalette="indigo" variant="subtle" rounded="full" fontSize="2xs" px={2}>
                          Internado
                        </Badge>
                      ) : (
                        <Badge colorPalette="emerald" variant="subtle" rounded="full" fontSize="2xs" px={2}>
                          Ambulatorial
                        </Badge>
                      )}
                      {calcularIdade(pacienteAtivo.data_nascimento) && (
                        <Text fontSize="2xs" color="fg.muted">
                          {calcularIdade(pacienteAtivo.data_nascimento)}
                        </Text>
                      )}
                    </HStack>
                  </Box>
                </HStack>
                <IconButton
                  type="button"
                  size="xs"
                  variant="ghost"
                  rounded="lg"
                  aria-label="Fechar painel"
                  color="fg.muted"
                  cursor="pointer"
                  onClick={() => setPacienteSelecionado(null)}
                >
                  <Icon icon="lucide:x" width={15} height={15} />
                </IconButton>
              </Flex>

              <Box flex={1} overflowY="auto" p={5} className="custom-scrollbar">
                <Stack gap={5}>
                  {/* Alerta de internação ativa */}
                  {pacienteAtivo.esta_internado && (
                    <Box
                      p={3}
                      rounded="xl"
                      bg={{ base: 'indigo.50', _dark: 'indigo.950/40' }}
                      borderWidth="1px"
                      borderColor={{ base: 'indigo.200', _dark: 'indigo.800' }}
                    >
                      <HStack gap={2} color={{ base: 'indigo.700', _dark: 'indigo.300' }}>
                        <Icon icon="lucide:bed-double" width={15} height={15} />
                        <Text fontSize="xs" fontWeight="semibold">
                          Paciente em internação ativa
                        </Text>
                      </HStack>
                      {(pacienteAtivo.internacao_ativa?.setor || pacienteAtivo.internacao_ativa?.leito) && (
                        <Text fontSize="xs" color={{ base: 'indigo.600', _dark: 'indigo.400' }} mt={1}>
                          {[
                            pacienteAtivo.internacao_ativa?.setor,
                            pacienteAtivo.internacao_ativa?.leito ? `Leito ${pacienteAtivo.internacao_ativa.leito}` : null,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </Text>
                      )}
                    </Box>
                  )}

                  {/* Resumo de dados principais */}
                  <Stack gap={2.5}>
                    <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                      Dados principais
                    </Text>
                    <Stack gap={2} p={3.5} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <InfoRow label="Prontuário" value={pacienteAtivo.numero_prontuario || 'Não gerado'} mono />
                      <InfoRow label="CPF" value={maskCPF(pacienteAtivo.cpf)} mono />
                      <InfoRow
                        label="Cartão SUS"
                        value={pacienteAtivo.cartao_sus ? maskCartaoSUS(pacienteAtivo.cartao_sus) : 'Não informado'}
                        mono={Boolean(pacienteAtivo.cartao_sus)}
                      />
                      <InfoRow label="Nascimento" value={formatarData(pacienteAtivo.data_nascimento)} />
                      <InfoRow
                        label="Telefone"
                        value={pacienteAtivo.telefone ? maskTelefone(pacienteAtivo.telefone) : 'Não informado'}
                      />
                    </Stack>
                  </Stack>

                  {/* Ações clínicas e cadastrais com rótulos claros */}
                  <Stack gap={2}>
                    <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                      Ações clínicas
                    </Text>

                    <Can permission="paciente:ler">
                      <Button
                        type="button"
                        size="sm"
                        w="full"
                        h="38px"
                        rounded="xl"
                        colorPalette="brand"
                        bg="brand.600"
                        color="white"
                        justifyContent="flex-start"
                        px={3.5}
                        fontSize="xs"
                        fontWeight="semibold"
                        cursor="pointer"
                        _hover={{ bg: 'brand.700' }}
                        onClick={() => router.push(`/pacientes/${pacienteAtivo.id}/prontuario`)}
                      >
                        <Icon icon="lucide:folder-heart" width={15} height={15} />
                        Abrir Prontuário Completo
                      </Button>
                    </Can>

                    <Can permission="paciente:ler">
                      <Button
                        type="button"
                        size="sm"
                        w="full"
                        h="38px"
                        rounded="xl"
                        variant="outline"
                        borderColor="border.subtle"
                        justifyContent="flex-start"
                        px={3.5}
                        fontSize="xs"
                        fontWeight="medium"
                        color="fg.primary"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle' }}
                        onClick={() => setPacienteHistorico(pacienteAtivo)}
                      >
                        <Box color="rose.500" display="inline-flex">
                          <Icon icon="lucide:heart-pulse" width={15} height={15} />
                        </Box>
                        Histórico de Saúde e Alergias
                      </Button>
                    </Can>

                    <Can permissions={['atendimento:atualizar', 'atendimento:criar', 'internacao:criar', 'prescricao:criar', 'evolucao:criar']}>
                      <Button
                        type="button"
                        size="sm"
                        w="full"
                        h="38px"
                        rounded="xl"
                        variant="outline"
                        borderColor="border.subtle"
                        justifyContent="flex-start"
                        px={3.5}
                        fontSize="xs"
                        fontWeight="medium"
                        color="fg.primary"
                        disabled={Boolean(pacienteAtivo.esta_internado)}
                        cursor={pacienteAtivo.esta_internado ? 'not-allowed' : 'pointer'}
                        _hover={{ bg: 'bg.subtle' }}
                        onClick={() => setPacienteSolicitarInternacao(pacienteAtivo)}
                      >
                        <Box color="indigo.500" display="inline-flex">
                          <Icon icon="lucide:hospital" width={15} height={15} />
                        </Box>
                        {pacienteAtivo.esta_internado ? 'Paciente já internado' : 'Solicitar Internação (AIH)'}
                      </Button>
                    </Can>

                    <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted" mt={2}>
                      Cadastro
                    </Text>

                    <Can permission="paciente:ler">
                      <Button
                        type="button"
                        size="sm"
                        w="full"
                        h="36px"
                        rounded="xl"
                        variant="ghost"
                        justifyContent="flex-start"
                        px={3}
                        fontSize="xs"
                        color="fg.secondary"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                        onClick={() => handleVisualizarPaciente(pacienteAtivo.id)}
                      >
                        <Icon icon="lucide:eye" width={15} height={15} />
                        Visualizar Ficha Cadastral
                      </Button>
                    </Can>

                    <Can permission="paciente:atualizar">
                      <Button
                        type="button"
                        size="sm"
                        w="full"
                        h="36px"
                        rounded="xl"
                        variant="ghost"
                        justifyContent="flex-start"
                        px={3}
                        fontSize="xs"
                        color="fg.secondary"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                        onClick={() => handleEditarPaciente(pacienteAtivo.id)}
                      >
                        <Icon icon="lucide:pencil" width={15} height={15} />
                        Editar Dados Cadastrais
                      </Button>
                    </Can>

                    <Can permission="paciente:excluir">
                      <Button
                        type="button"
                        size="sm"
                        w="full"
                        h="36px"
                        rounded="xl"
                        variant="ghost"
                        justifyContent="flex-start"
                        px={3}
                        fontSize="xs"
                        color={{ base: 'rose.600', _dark: 'rose.400' }}
                        cursor="pointer"
                        _hover={{ bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                        onClick={() => setPacienteParaExcluir(pacienteAtivo)}
                      >
                        <Icon icon="lucide:trash-2" width={15} height={15} />
                        Excluir Paciente
                      </Button>
                    </Can>
                  </Stack>
                </Stack>
              </Box>
            </Flex>
            </>
          )}
        </Flex>
      </Flex>

      {/* --- MODAIS --- */}
      <PacienteFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPacienteEditando(null);
        }}
        onSuccess={() => carregarPacientes(buscaInput, paginaAtual)}
        pacienteParaEditar={pacienteEditando}
      />
      <VendaPacoteModal
        isOpen={isVendaPacoteModal}
        onClose={() => setIsVendaPacoteModal(false)}
        onSuccess={() => {}}
      />
      <PacotePacienteModal
        isOpen={isPacotePacienteModalOpen}
        onClose={() => setIsPacotePacienteModalOpen(false)}
      />
      <ConfirmDeleteModal
        isOpen={!!pacienteParaExcluir}
        title="Excluir Paciente?"
        itemName={pacienteParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setPacienteParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
      <PacienteViewModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        paciente={pacienteVisualizando}
      />
      <PacienteHistoricoSaudeModal
        isOpen={!!pacienteHistorico}
        onClose={() => setPacienteHistorico(null)}
        paciente={pacienteHistorico}
      />
      <LaudoAihModal
        isOpen={!!pacienteSolicitarInternacao}
        onClose={() => setPacienteSolicitarInternacao(null)}
        paciente={pacienteSolicitarInternacao}
      />
    </ProtectedRoute>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <Flex align="center" justify="space-between" gap={3}>
      <Text fontSize="xs" color="fg.muted" flexShrink={0}>
        {label}
      </Text>
      <Text
        fontSize="xs"
        fontWeight="medium"
        color="fg.primary"
        fontFamily={mono ? 'mono' : undefined}
        truncate
        textAlign="right"
      >
        {value}
      </Text>
    </Flex>
  );
}
