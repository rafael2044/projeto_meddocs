'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Table,
  Text,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { PacienteFormModal } from '@/components/paciente/PacienteFormModal';
import { PacienteCadastroPrintModal } from '@/components/paciente/PacienteCadastroPrintModal';
import { Pagination } from '@/components/Pagination';
import { VendaPacoteModal } from '@/components/pacote/VendaPacoteModal';
import { PacotePacienteModal } from '@/components/pacote/PacotePacienteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { PacienteViewModal } from '@/components/paciente/PacienteViewModal';
import { PacienteHistoricoSaudeModal } from '@/components/paciente/PacienteHistoricoSaudeModal';
import { LaudoAihModal } from '@/components/atendimento/LaudoAihModal';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { maskCPF, maskTelefone, maskCartaoSUS } from '@/utils/masks';
import { usePacientes, TipoBuscaPaciente } from './usePacientes';
import type { Paciente } from '@/types/assistencial/paciente';

type FiltroRapido = 'TODOS' | 'INTERNADOS' | 'COM_SUS' | 'PENDENTES';

export default function PacientesPage() {
  const router = useRouter();
  const {
    pacientes,
    loading,
    erro,
    buscaInput,
    setBuscaInput,
    tipoBusca,
    alterarTipoBusca,
    limparFiltroBusca,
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
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    handleVisualizarPaciente,
    handleEditarPaciente,
    carregarPacientes,
  } = usePacientes();

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [pacienteImpressaoId, setPacienteImpressaoId] = useState<number | null>(null);
  const [pacienteHistorico, setPacienteHistorico] = useState<Paciente | null>(null);
  const [pacienteSolicitarInternacao, setPacienteSolicitarInternacao] = useState<Paciente | null>(null);
  const [pacienteSelecionado, setPacienteSelecionado] = useState<Paciente | null>(null);
  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');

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

  const copiarCPF = (id: number, cpf: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!cpf) return;
    navigator.clipboard.writeText(maskCPF(cpf));
    setCopiedId(id);
    toast.success('CPF copiado para a área de transferência');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const limparBusca = () => {
    limparFiltroBusca();
    setFiltroRapido('TODOS');
  };

  const tiposBuscaCollection = useMemo(() => createListCollection({ items: [
    { value: 'nome', label: 'Nome' },
    { value: 'cpf', label: 'CPF' },
    { value: 'prontuario', label: 'Prontuário' },
  ] }), []);
  const placeholderBusca = tipoBusca === 'cpf' ? 'Digite o CPF...' : tipoBusca === 'prontuario' ? 'Digite o prontuário...' : 'Digite o nome do paciente...';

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

  const metricas: { id: FiltroRapido; label: string; valor: number; nota: string }[] = [
    { id: 'TODOS', label: '01 / TOTAL', valor: totalRegistros, nota: 'Cadastro geral' },
    { id: 'INTERNADOS', label: '02 / INTERNADOS', valor: resumoPagina.internados, nota: 'Nesta página' },
    { id: 'COM_SUS', label: '03 / CARTÃO SUS', valor: resumoPagina.comSus, nota: 'CNS preenchido' },
    { id: 'PENDENTES', label: '04 / PENDÊNCIAS', valor: resumoPagina.pendentes, nota: 'Falta contato/CNS' },
  ];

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
  const swissInkInverse = '#FFFFFF';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="paciente:pagina">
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
              REGISTRO ASSISTENCIAL • MEDDOCS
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
              Pacientes
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="pacote_paciente:ler">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsPacotePacienteModalOpen(true)}
              >
                Pacotes Ativos
              </Button>
            </Can>

            <Can permission="pacote_paciente:criar">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsVendaPacoteModal(true)}
              >
                Vender Pacote
              </Button>
            </Can>

            <Can permission="paciente:criar">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissInk}
                color={swissInkInverse}
                fontSize="xs"
                fontWeight="600"
                letterSpacing="0.02em"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => {
                  setPacienteEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Novo Paciente
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {metricas.map((m, idx) => {
            const active = filtroRapido === m.id;
            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => setFiltroRapido(m.id)}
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
                {active && (
                  <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />
                )}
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

        {/* Barra de Busca Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="760px" flexWrap="wrap">
            <Select.Root ids={{ trigger: 'pacientes-tipo-busca' }} collection={tiposBuscaCollection} value={[tipoBusca]} onValueChange={(details) => alterarTipoBusca((details.value[0] || 'nome') as TipoBuscaPaciente)} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }} w="150px" flexShrink={0}>
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger aria-label="Tipo de busca de pacientes" h="36px" px={3} rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary} fontSize="xs">
                  <Select.ValueText />
                </Select.Trigger>
                <Select.IndicatorGroup><Select.Indicator /></Select.IndicatorGroup>
              </Select.Control>
              <Portal>
                <Select.Positioner zIndex={2000}>
                  <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="lg" p={1}>
                    {tiposBuscaCollection.items.map((item) => (
                      <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' } }}>
                        <Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator />
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Positioner>
              </Portal>
            </Select.Root>
            <Box position="relative" flex={1} minW="180px">
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                pointerEvents="none"
                display="inline-flex"
              >
                <Icon icon="lucide:search" width={14} height={14} />
              </Box>
              <Input
                value={buscaInput}
                onChange={(e) => setBuscaInput(tipoBusca === 'cpf' ? maskCPF(e.target.value) : tipoBusca === 'prontuario' ? e.target.value.replace(/\D/g, '') : e.target.value)}
                placeholder={placeholderBusca}
                aria-label={placeholderBusca}
                inputMode={tipoBusca === 'nome' ? 'text' : 'numeric'}
                maxLength={tipoBusca === 'cpf' ? 14 : tipoBusca === 'prontuario' ? 20 : undefined}
                h="36px"
                pl={9}
                pr={8}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              {buscaInput && (
                <IconButton
                  type="button"
                  aria-label="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={limparBusca}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>
            <Button
              type="submit"
              size="xs"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color={swissInkInverse}
              fontWeight="600"
              cursor="pointer"
              _hover={{ opacity: 0.88 }}
            >
              Pesquisar
            </Button>
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {pacientesVisiveis.length} exibidos
            </Text>
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              size="xs"
              h="34px"
              w="34px"
              rounded="sm"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              color={swissFgSecondary}
              disabled={loading}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={() => carregarPacientes()}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Faixa Contextual do Paciente Selecionado */}
        {pacienteAtivo && (
          <Flex
            px={{ base: 5, md: 7 }}
            py={2.5}
            bg={swissHover}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="center"
            flexWrap="wrap"
            gap={3}
            flexShrink={0}
          >
            <HStack gap={3} minW={0}>
              <Box w="3px" h="28px" bg={swissAccent} flexShrink={0} />
              <Box minW={0}>
                <Text fontSize="xs" fontWeight="700" color={swissFgPrimary} truncate>
                  {pacienteAtivo.nome}
                </Text>
                <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} truncate>
                  CPF {pacienteAtivo.cpf ? maskCPF(pacienteAtivo.cpf) : '—'} • CNS{' '}
                  {pacienteAtivo.cartao_sus ? maskCartaoSUS(pacienteAtivo.cartao_sus) : '—'}
                </Text>
              </Box>
            </HStack>
            <HStack gap={1.5} flexWrap="wrap">
              <Button
                type="button"
                size="xs"
                h="30px"
                rounded="sm"
                bg={swissInk}
                color={swissInkInverse}
                cursor="pointer"
                onClick={() => router.push(`/pacientes/${pacienteAtivo.id}/prontuario`)}
              >
                Prontuário
              </Button>
              <Button
                type="button"
                size="xs"
                h="30px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgPrimary}
                cursor="pointer"
                onClick={() => setPacienteHistorico(pacienteAtivo)}
              >
                Histórico
              </Button>
              <Button
                type="button"
                size="xs"
                h="30px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgPrimary}
                cursor="pointer"
                onClick={() => setPacienteSolicitarInternacao(pacienteAtivo)}
              >
                Internar (AIH)
              </Button>
              <Button
                type="button"
                size="xs"
                h="30px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgPrimary}
                cursor="pointer"
                onClick={() => void handleVisualizarPaciente(pacienteAtivo.id)}
              >
                Ficha
              </Button>
              <Can permission="paciente:atualizar">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                  onClick={() => void handleEditarPaciente(pacienteAtivo.id)}
                >
                  Editar
                </Button>
              </Can>
              <Can permission="paciente:excluir">
                <Button
                  type="button"
                  size="xs"
                  h="30px"
                  rounded="sm"
                  bg="transparent"
                  color={swissDanger}
                  cursor="pointer"
                  onClick={() => setPacienteParaExcluir(pacienteAtivo)}
                >
                  Excluir
                </Button>
              </Can>
              <IconButton
                type="button"
                aria-label="Fechar barra"
                size="2xs"
                variant="ghost"
                color={swissFgMuted}
                onClick={() => setPacienteSelecionado(null)}
              >
                <Icon icon="lucide:x" width={13} height={13} />
              </IconButton>
            </HStack>
          </Flex>
        )}

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={6} />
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
                color={swissInkInverse}
                onClick={() => carregarPacientes()}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : pacientesVisiveis.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum paciente encontrado"
                description="Ajuste a busca ou selecione outro filtro na faixa superior."
                icon={<Icon icon="lucide:file-search" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="PACIENTE" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="PRONTUÁRIO" field="numero_prontuario" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CPF" field="cpf" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="NASCIMENTO" field="data_nascimento" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="CONTATO" field="telefone" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {pacientesVisiveis.map((p) => {
                  const selected = pacienteAtivo?.id === p.id;
                  const idade = calcularIdade(p.data_nascimento);
                  return (
                    <Table.Row
                      key={p.id}
                      onClick={() => setPacienteSelecionado(selected ? null : p)}
                      cursor="pointer"
                      bg={selected ? swissActiveBg : 'transparent'}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      boxShadow={
                        selected
                          ? {
                              base: 'inset 3px 0 0 0 var(--chakra-colors-brand-600)',
                              _dark: 'inset 3px 0 0 0 var(--chakra-colors-brand-400)',
                            }
                          : 'none'
                      }
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box
                            w={2}
                            h={2}
                            rounded="full"
                            bg={p.esta_internado ? swissAccent : '#10B981'}
                            flexShrink={0}
                          />
                          <Box>
                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                              {p.nome}
                            </Text>
                            {p.esta_internado && (
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                color={swissAccent}
                                letterSpacing="0.08em"
                              >
                                INTERNADO
                              </Text>
                            )}
                          </Box>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        {p.numero_prontuario || '—'}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        <HStack gap={1.5}>
                          <span>{p.cpf ? maskCPF(p.cpf) : '—'}</span>
                          {p.cpf && (
                            <IconButton
                              type="button"
                              aria-label="Copiar CPF"
                              title="Copiar CPF"
                              variant="ghost"
                              size="2xs"
                              color={copiedId === p.id ? '#10B981' : swissFgMuted}
                              onClick={(e) => copiarCPF(p.id, p.cpf, e)}
                            >
                              <Icon icon={copiedId === p.id ? 'lucide:check' : 'lucide:copy'} width={12} height={12} />
                            </IconButton>
                          )}
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                        <Box as="span" fontFamily="mono">
                          {formatarData(p.data_nascimento)}
                        </Box>
                        {idade && (
                          <Box as="span" color={swissFgMuted} ml={2}>
                            ({idade})
                          </Box>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                        {p.telefone ? maskTelefone(p.telefone) : '—'}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
                        <HStack justify="flex-end" gap={2.5}>
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissFgPrimary}
                            textDecoration="underline"
                            textUnderlineOffset="3px"
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            onClick={() => router.push(`/pacientes/${p.id}/prontuario`)}
                          >
                            Prontuário
                          </chakra.button>
                          <Can permission="paciente:ler">
                            <Button type="button" variant="ghost" size="xs" h="30px" rounded="sm" color={swissAccent}
                              title="Imprimir ficha de cadastro" aria-label={`Imprimir ficha de cadastro de ${p.nome}`}
                              onClick={() => setPacienteImpressaoId(p.id)}>
                              <Icon icon="lucide:printer" width={14} height={14} /> Imprimir
                            </Button>
                          </Can>
                          <Can permission="paciente:atualizar">
                            <chakra.button
                              type="button"
                              fontSize="xs"
                              fontWeight="500"
                              color={swissFgMuted}
                              bg="transparent"
                              border="none"
                              cursor="pointer"
                              _hover={{ color: swissFgPrimary }}
                              onClick={() => void handleEditarPaciente(p.id)}
                            >
                              Editar
                            </chakra.button>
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

        {/* Paginação Fixa no Rodapé */}
        {!loading && !erro && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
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

      {/* Modais */}
      {pacienteImpressaoId !== null && (
        <PacienteCadastroPrintModal key={pacienteImpressaoId} pacienteId={pacienteImpressaoId} onClose={() => setPacienteImpressaoId(null)} />
      )}

      <PacienteFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPacienteEditando(null);
        }}
        onSuccess={() => carregarPacientes()}
        pacienteParaEditar={pacienteEditando}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(pacienteParaExcluir)}
        onClose={() => setPacienteParaExcluir(null)}
        onConfirm={confirmarExclusao}
        title="Excluir Paciente"
        itemName={pacienteParaExcluir?.nome || ''}
        isLoading={isExcluindo}
      />

      <VendaPacoteModal
        isOpen={isVendaPacoteModal}
        onClose={() => setIsVendaPacoteModal(false)}
        onSuccess={() => carregarPacientes()}
      />

      <PacotePacienteModal
        isOpen={isPacotePacienteModalOpen}
        onClose={() => setIsPacotePacienteModalOpen(false)}
      />

      <PacienteViewModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        paciente={pacienteVisualizando}
      />

      <PacienteHistoricoSaudeModal
        isOpen={Boolean(pacienteHistorico)}
        onClose={() => setPacienteHistorico(null)}
        paciente={pacienteHistorico}
      />

      <LaudoAihModal
        isOpen={Boolean(pacienteSolicitarInternacao)}
        onClose={() => setPacienteSolicitarInternacao(null)}
        paciente={pacienteSolicitarInternacao}
      />
    </ProtectedRoute>
  );
}
