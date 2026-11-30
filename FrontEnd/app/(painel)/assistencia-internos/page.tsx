'use client';

import { Pagination } from '@/components/Pagination';
import dynamic from 'next/dynamic';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { maskCPF } from '@/utils/masks';
import { Can } from '@/components/Can';
import { Internacao, StatusInternacao, StatusPrescricao } from '@/types/internacao/internacao';
import { useInternacoes } from './useInternacoes';
import { CardSkeleton, EmptyState } from '@/components/Skeleton';
import { useState, useEffect, type ReactNode } from 'react';
import { TipoPrescricao } from '@/types/internacao/prescricao';
import { Icon } from '@iconify/react';
import { useAuth } from '@/contexts/AuthContext';
import { interConsultaService } from '@/services/interConsultaService';
import { usuarioService } from '@/services/usuarioService';
import { StatusInterConsulta } from '@/types/internacao/interConsulta';
import type { TipoEscala } from '@/services/escalaAssistencialService';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  Spinner,
  Stack,
  Text,
  chakra,
} from '@chakra-ui/react';

const InternacaoViewModal = dynamic(() => import('@/components/internacao/InternacaoViewModal').then(m => m.InternacaoViewModal));
const ResumoAltaModal = dynamic(() => import('@/components/internacao/ResumoAltaModal').then(m => m.ResumoAltaModal));
const FichaInternacaoModal = dynamic(() => import('@/components/internacao/FichaInternacaoModal').then(m => m.FichaInternacaoModal));
const TransferenciaModal = dynamic(() => import('@/components/internacao/TransferenciaModal').then(m => m.TransferenciaModal));
const EvolucoesModal = dynamic(() => import('@/components/evolucao/EvolucoesModal').then(m => m.EvolucoesModal));
const SinaisVitaisModal = dynamic(() => import('@/components/sinais-vitais/SinaisVitaisModal').then(m => m.SinaisVitaisModal));
const BalancoHidricoModal = dynamic(() => import('@/components/balanco-hidrico/BalancoHidricoModal').then(m => m.BalancoHidricoModal));
const EscalasAssistenciaisModal = dynamic(() => import('@/components/escalas-assistenciais/EscalasAssistenciaisModal').then(m => m.EscalasAssistenciaisModal));
const PrescricoesModal = dynamic(() => import('@/components/prescricao/PrescricoesModal').then(m => m.PrescricoesModal));
const NovaPrescricaoModal = dynamic(() => import('@/components/prescricao/NovaPrescricaoModal').then(m => m.NovaPrescricaoModal));
const InterConsultasPendentesModal = dynamic(() => import('@/components/prescricao/InterConsultasPendentesModal').then(m => m.InterConsultasPendentesModal));
const InterConsultasInternacaoModal = dynamic(() => import('@/components/prescricao/InterConsultasInternacaoModal').then(m => m.InterConsultasInternacaoModal));
const LaudoAihModal = dynamic(() => import('@/components/atendimento/LaudoAihModal').then(m => m.LaudoAihModal));
const LaudoAihViewModal = dynamic(() => import('@/components/atendimento/LaudoAihViewModal').then(m => m.LaudoAihViewModal));

export default function InternacoesPage() {
  const [isSinaisVitaisOpen, setIsSinaisVitaisOpen] = useState(false);
  const [isBalancoHidricoOpen, setIsBalancoHidricoOpen] = useState(false);
  const [escalaAssistencialAberta, setEscalaAssistencialAberta] = useState<TipoEscala | null>(null);
  const [submenusAbertos, setSubmenusAbertos] = useState<Record<'monitorizacao' | 'escalas' | 'gestao', boolean>>({
    monitorizacao: false,
    escalas: false,
    gestao: true,
  });
  const alternarSubmenu = (chave: 'monitorizacao' | 'escalas' | 'gestao') => {
    setSubmenusAbertos((prev) => ({ ...prev, [chave]: !prev[chave] }));
  };
  const {
    internacoes,
    loading,
    loadingInternacao,
    erro,
    enfermarias,
    filtroCpf,
    setFiltroCpf,
    filtroEnfermariaId,
    setFiltroEnfermariaId,
    filtroStatus,
    setFiltroStatus,
    internacaoParaAlta,
    setInternacaoParaAlta,
    isInternacaoViewModalOpen,
    setIsInternacaoViewModalOpen,
    internacaoSelecionada,
    setInternacaoSelecionada,
    internacaoParaFicha,
    setInternacaoParaFicha,
    isFichaModalOpen,
    setIsFichaModalOpen,
    internacaoParaTransferir,
    setInternacaoParaTransferir,
    isEvolucoesModalOpen,
    setIsEvolucoesModalOpen,
    isPrescricoesModalOpen,
    setIsPrescricoesModalOpen,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    handleBusca,
    limparFiltros,
    carregarInternacoes,
    carregarInternacaoPorId
  } = useInternacoes();

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [isNovaPrescricaoExtraOpen, setIsNovaPrescricaoExtraOpen] = useState(false);
  const [isInterConsultasPendentesOpen, setIsInterConsultasPendentesOpen] = useState(false);
  const [isInterConsultasInternacaoOpen, setIsInterConsultasInternacaoOpen] = useState(false);
  const [internacaoParaPreencherAih, setInternacaoParaPreencherAih] = useState<Internacao | null>(null);
  const [laudoAihIdVisualizando, setLaudoAihIdVisualizando] = useState<number | null>(null);
  const [isLaudoAihStatusModalOpen, setIsLaudoAihStatusModalOpen] = useState(false);
  const [totalInterConsultasPendentes, setTotalInterConsultasPendentes] = useState(0);

  const { user } = useAuth();
  const [especialidadeId, setEspecialidadeId] = useState<number | null>(null);
  const [especialidadeNome, setEspecialidadeNome] = useState<string>('');

  // Buscar especialidade do profissional logado
  useEffect(() => {
    const buscarEspecialidade = async () => {
      try {
        const perfil = await usuarioService.meuPerfil();
        if (perfil.profissional?.especialidades && perfil.profissional.especialidades.length > 0) {
          setEspecialidadeId(perfil.profissional.especialidades[0].id);
          setEspecialidadeNome(perfil.profissional.especialidades[0].nome);
        }
      } catch (error) {
        // Silencioso
      }
    };
    buscarEspecialidade();
  }, []);

  // Verificar inter-consultas pendentes da especialidade do médico
  useEffect(() => {
    if (especialidadeId) {
      verificarInterConsultasPendentes();
    }
  }, [especialidadeId]);

  const verificarInterConsultasPendentes = async () => {
    if (!especialidadeId) return;
    try {
      const response = await interConsultaService.listarPorEspecialidade(
        especialidadeId,
        0,
        1,
        StatusInterConsulta.PENDENTE
      );
      setTotalInterConsultasPendentes(response.total);
      if (response.total > 0) {
        setIsInterConsultasPendentesOpen(true);
      }
    } catch (error) {
      // Silencioso - não é crítico
    }
  };

  const getPrescricaoStatusBg = (int: Internacao) => {
    if (int.status !== StatusInternacao.ATIVA) return { base: 'slate.300', _dark: 'slate.600' };
    if (int.status_prescricao === StatusPrescricao.NAO_EXISTE) return 'amber.400';
    if (int.status_prescricao === StatusPrescricao.VENCIDA) return 'rose.500';
    if (int.status_prescricao === StatusPrescricao.VALIDA) return 'emerald.500';
    return 'slate.300';
  };

  const renderBadgeStatus = (status: StatusInternacao) => {
    const palette: Record<string, string> = {
      [StatusInternacao.ATIVA]: 'blue',
      [StatusInternacao.ALTA]: 'emerald',
      [StatusInternacao.OBITO]: 'slate',
    };

    return (
      <Badge
        colorPalette={palette[status] || 'slate'}
        variant="subtle"
        rounded="full"
        px={2.5}
        py={0.5}
        fontSize="xs"
        fontWeight="semibold"
      >
        {status}
      </Badge>
    );
  };

  return (
    <ProtectedRoute permission='internacao:pagina'>
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">

        {/* CARD SUPERIOR: CABEÇALHO + FILTROS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            <Flex align={{ base: 'flex-start', sm: 'center' }} gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="medical-icon:i-inpatient" width={24} height={24} />
              </Flex>
              <Box>
                <Flex flexWrap="wrap" align="center" gap={2.5}>
                  <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                    Assistência Internos
                  </Heading>
                  {!loading && (
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px={2.5}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                    >
                      <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                      {totalRegistros} {totalRegistros === 1 ? 'internação' : 'internações'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Selecione um paciente para acessar sua área clínica
                </Text>
              </Box>
            </Flex>

            {totalInterConsultasPendentes > 0 && (
              <Can permission='inter_consulta:parecer'>
                <Button
                  type="button"
                  onClick={() => setIsInterConsultasPendentesOpen(true)}
                  variant="subtle"
                  colorPalette="amber"
                  size="sm"
                  rounded="xl"
                  px={3.5}
                  py={2.5}
                  h="auto"
                  fontSize="xs"
                  fontWeight="semibold"
                  borderWidth="1px"
                  borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                  alignSelf={{ base: 'flex-start', lg: 'auto' }}
                >
                  <Icon icon="lucide:bell-ring" width={16} height={16} />
                  {totalInterConsultasPendentes} {totalInterConsultasPendentes === 1 ? 'inter-consulta pendente' : 'inter-consultas pendentes'}
                </Button>
              </Can>
            )}
          </Flex>

          {/* BOTÃO TOGGLE FILTROS MOBILE */}
          <Box display={{ base: 'block', lg: 'none' }} mt={4} pt={4} borderTopWidth="1px" borderColor="border.subtle">
            <chakra.button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              px={4}
              py={2.5}
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.secondary"
              cursor="pointer"
            >
              <HStack gap={2} color={{ base: 'blue.600', _dark: 'blue.400' }}>
                <Icon icon="lucide:filter" width={16} height={16} />
                <Text as="span">{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
              </HStack>
              <Box
                transform={showMobileFilters ? 'rotate(180deg)' : undefined}
                transition="transform 0.2s"
              >
                <Icon icon="lucide:chevron-down" width={16} height={16} />
              </Box>
            </chakra.button>
          </Box>

          {/* BARRA DE FILTROS */}
          <chakra.form
            onSubmit={(e) => { handleBusca(e); setShowMobileFilters(false); }}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            mt={4}
            pt={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            gridTemplateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
            gap={3}
            alignItems="end"
          >
            <GridItem colSpan={{ base: 1, lg: 4 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                CPF do Paciente
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="000.000.000-00"
                  value={filtroCpf}
                  onChange={(e) => setFiltroCpf(maskCPF(e.target.value))}
                  w="full"
                  pl={10}
                  pr={3.5}
                  fontSize="sm"
                  rounded="xl"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                />
              </Box>
            </GridItem>

            <GridItem colSpan={{ base: 1, lg: 3 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Enfermaria
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:building-2" width={16} height={16} />
                </Box>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={filtroEnfermariaId}
                    onChange={(e) => setFiltroEnfermariaId(e.target.value)}
                    w="full"
                    pl={10}
                    pr={8}
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                  >
                    <option value="">Todas Enfermarias</option>
                    {enfermarias.map((enf) => (
                      <option key={enf.id} value={enf.id}>{enf.nome}</option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Box>
            </GridItem>

            <GridItem colSpan={{ base: 1, lg: 3 }}>
              <chakra.label display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Status
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:activity" width={16} height={16} />
                </Box>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={filtroStatus}
                    onChange={(e) => setFiltroStatus(e.target.value as StatusInternacao | '')}
                    w="full"
                    pl={10}
                    pr={8}
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                  >
                    <option value="">Todos Status</option>
                    <option value={StatusInternacao.ATIVA}>Ativa</option>
                    <option value={StatusInternacao.ALTA}>Alta</option>
                    <option value={StatusInternacao.OBITO}>Óbito</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Box>
            </GridItem>

            <GridItem colSpan={{ base: 1, lg: 2 }}>
              <Flex align="center" gap={2}>
                <Button
                  type="submit"
                  flex={1}
                  size="sm"
                  px={4}
                  py={2}
                  h="auto"
                  bg={{ base: 'slate.900', _dark: 'slate.100' }}
                  color={{ base: 'white', _dark: 'slate.900' }}
                  _hover={{ bg: { base: 'slate.800', _dark: 'white' } }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  shadow="xs"
                >
                  <Icon icon="lucide:filter" width={16} height={16} />
                  Filtrar
                </Button>
                <IconButton
                  type="button"
                  onClick={() => { limparFiltros(); setShowMobileFilters(false); }}
                  variant="subtle"
                  colorPalette="slate"
                  size="sm"
                  px={3}
                  py={2}
                  h="auto"
                  rounded="xl"
                  title="Limpar Filtros"
                  aria-label="Limpar Filtros"
                >
                  <Icon icon="lucide:rotate-ccw" width={16} height={16} />
                </IconButton>
              </Flex>
            </GridItem>
          </chakra.form>
        </Box>

        {/* ÁREA MASTER-DETAIL */}
        <Flex flex={1} minH={0} direction={{ base: 'column', lg: 'row' }} gap={4}>

          {/* LADO ESQUERDO: LISTA (MASTER) */}
          <Flex
            flex={1}
            minH={0}
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="xs"
            direction="column"
            overflow="hidden"
            display={{ base: internacaoSelecionada ? 'none' : 'flex', lg: 'flex' }}
          >
            {/* Legenda de Prescrição */}
            <Flex
              px={5}
              py={3}
              bg="bg.subtle"
              borderBottomWidth="1px"
              borderColor="border.subtle"
              flexWrap="wrap"
              align="center"
              justify="space-between"
              gap={2}
              flexShrink={0}
            >
              <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                Lista de internações
              </Text>
              <Flex flexWrap="wrap" align="center" columnGap={4} rowGap={1.5}>
                <Text fontSize="xs" fontWeight="medium" color="fg.muted">Prescrição:</Text>
                <HStack gap={1.5}>
                  <Box w={2.5} h={2.5} rounded="full" bg="amber.400" flexShrink={0} />
                  <Text fontSize="xs" fontWeight="medium" color="fg.secondary">Sem prescrição</Text>
                </HStack>
                <HStack gap={1.5}>
                  <Box w={2.5} h={2.5} rounded="full" bg="emerald.500" flexShrink={0} />
                  <Text fontSize="xs" fontWeight="medium" color="fg.secondary">Válida</Text>
                </HStack>
                <HStack gap={1.5}>
                  <Box w={2.5} h={2.5} rounded="full" bg="rose.500" flexShrink={0} />
                  <Text fontSize="xs" fontWeight="medium" color="fg.secondary">Vencida</Text>
                </HStack>
              </Flex>
            </Flex>

            {/* Conteúdo da Lista */}
            <Box flex={1} overflowY="auto">
              {loading ? (
                <Stack p={4} gap={3}>
                  <CardSkeleton /><CardSkeleton /><CardSkeleton />
                </Stack>
              ) : internacoes.length === 0 ? (
                <Flex h="full" align="center" justify="center" p={6}>
                  <EmptyState
                    title="Nenhuma internação encontrada"
                    description="Não há registros de internação para os filtros aplicados."
                    icon={<Icon icon="lucide:activity" width={28} height={28} />}
                  />
                </Flex>
              ) : (
                <Box>
                  {internacoes.map((int, idx) => {
                    const isSelected = internacaoSelecionada?.id === int.id;
                    return (
                      <chakra.button
                        type="button"
                        key={int.id}
                        onClick={() => setInternacaoSelecionada(int)}
                        aria-pressed={isSelected}
                        w="full"
                        px={5}
                        py={4}
                        textAlign="left"
                        cursor="pointer"
                        transition="colors 0.15s"
                        display="flex"
                        alignItems="center"
                        gap={4}
                        borderTopWidth={idx > 0 ? '1px' : '0'}
                        borderTopColor="border.subtle"
                        borderLeftWidth="4px"
                        borderLeftColor={isSelected ? 'blue.600' : 'transparent'}
                        bg={isSelected ? { base: 'blue.50', _dark: 'blue.950/30' } : 'transparent'}
                        _hover={isSelected ? undefined : { bg: 'bg.subtle' }}
                        _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '-2px' }}
                      >
                        <Box flex={1} minW={0}>
                          <Flex flexWrap="wrap" align="center" gap={2} mb={1.5}>
                            <Box
                              w={2.5}
                              h={2.5}
                              rounded="full"
                              flexShrink={0}
                              bg={getPrescricaoStatusBg(int)}
                              title="Status da Prescrição"
                            />
                            <Badge
                              variant="subtle"
                              colorPalette="slate"
                              rounded="md"
                              px={2}
                              py={0.5}
                              fontSize="xs"
                              fontWeight="medium"
                            >
                              Ficha #{int.num_ficha || int.id}
                            </Badge>
                            <Badge
                              variant="subtle"
                              colorPalette="slate"
                              rounded="md"
                              px={2}
                              py={0.5}
                              fontSize="xs"
                              fontWeight="medium"
                            >
                              Prontuário {int.paciente?.numero_prontuario || 'N/A'}
                            </Badge>
                            {renderBadgeStatus(int.status)}
                            {!int.laudo_aih_id && (
                              <Badge
                                colorPalette="amber"
                                variant="solid"
                                rounded="md"
                                px={2}
                                py={0.5}
                                fontSize="11px"
                                fontWeight="semibold"
                                display="inline-flex"
                                alignItems="center"
                                gap={1}
                              >
                                <Icon icon="lucide:alert-triangle" width={11} height={11} />
                                AIH Pendente
                              </Badge>
                            )}
                            {int.paciente?.possui_alergias && (
                              <Badge
                                colorPalette="red"
                                variant="solid"
                                rounded="md"
                                px={2}
                                py={0.5}
                                fontSize="11px"
                                fontWeight="semibold"
                                display="inline-flex"
                                alignItems="center"
                                gap={1}
                                title={
                                  (int.paciente.alergias_ativas || [])
                                    .map((a) => `${a.descricao} (${a.gravidade})`)
                                    .join(' • ') || 'Paciente com alergia registrada'
                                }
                              >
                                <Icon icon="lucide:shield-alert" width={11} height={11} />
                                Alérgico
                                {(int.paciente.alergias_ativas?.length || 0) > 1
                                  ? ` (${int.paciente.alergias_ativas?.length})`
                                  : ''}
                              </Badge>
                            )}
                          </Flex>

                          <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
                            {int.paciente?.nome}
                          </Heading>

                          <Flex flexWrap="wrap" align="center" columnGap={4} rowGap={1} mt={1.5} fontSize="xs" color="fg.muted">
                            <HStack gap={1.5}>
                              <Box color="blue.500" flexShrink={0} display="inline-flex">
                                <Icon icon="lucide:map-pin" width={14} height={14} />
                              </Box>
                              <Text as="span">{int.setor?.nome} · Leito {int.leito?.numero}</Text>
                            </HStack>
                            <HStack gap={1.5}>
                              <Box color="emerald.500" flexShrink={0} display="inline-flex">
                                <Icon icon="lucide:calendar" width={14} height={14} />
                              </Box>
                              <Text as="span">{new Date(int.data_internacao).toLocaleDateString('pt-BR')}</Text>
                            </HStack>
                          </Flex>
                        </Box>

                        <Box
                          flexShrink={0}
                          transition="transform 0.15s"
                          transform={isSelected ? 'translateX(2px)' : undefined}
                          color={isSelected ? { base: 'blue.600', _dark: 'blue.400' } : 'fg.muted'}
                        >
                          <Icon icon="lucide:chevron-right" width={20} height={20} />
                        </Box>
                      </chakra.button>
                    );
                  })}
                </Box>
              )}
            </Box>

            {/* RODAPÉ DE PAGINAÇÃO */}
            {!loading && !erro && (
              <Box
                px={5}
                py={3.5}
                bg="bg.subtle"
                borderTopWidth="1px"
                borderColor="border.subtle"
                flexShrink={0}
                mt="auto"
              >
                <Pagination
                  paginaAtual={paginaAtual}
                  totalPaginas={totalPaginas}
                  totalRegistros={totalRegistros}
                  onPageChange={setPaginaAtual}
                />
              </Box>
            )}
          </Flex>

          {/* LADO DIREITO: AÇÕES (DETAIL) */}
          <Flex
            w={{ base: 'full', lg: '480px', xl: '560px' }}
            minH={0}
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="xs"
            direction="column"
            overflow="hidden"
            display={{ base: internacaoSelecionada ? 'flex' : 'none', lg: 'flex' }}
          >
            {internacaoSelecionada ? (
              <>
                {/* Cabeçalho do Painel Clínico */}
                <Flex
                  px={5}
                  py={4}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  align="flex-start"
                  justify="space-between"
                  gap={3}
                  flexShrink={0}
                >
                  <Flex align="flex-start" gap={3} minW={0}>
                    <Flex
                      w={11}
                      h={11}
                      rounded="xl"
                      bg={{ base: 'blue.100', _dark: 'blue.900/30' }}
                      align="center"
                      justify="center"
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      flexShrink={0}
                      mt={0.5}
                    >
                      <Icon icon="lucide:user-round" width={20} height={20} />
                    </Flex>
                    <Box minW={0}>
                      <Flex flexWrap="wrap" align="center" gap={2}>
                        <Text fontSize="xs" fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                          Área clínica do paciente
                        </Text>
                        {renderBadgeStatus(internacaoSelecionada.status)}
                        {internacaoSelecionada.paciente?.possui_alergias && (
                          <Badge
                            colorPalette="red"
                            variant="solid"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="xs"
                            fontWeight="semibold"
                            display="inline-flex"
                            alignItems="center"
                            gap={1}
                          >
                            <Icon icon="lucide:shield-alert" width={12} height={12} />
                            Alérgico
                          </Badge>
                        )}
                      </Flex>
                      <Heading as="h2" fontSize="md" fontWeight="bold" letterSpacing="tight" color="fg.primary" truncate mt={0.5}>
                        {internacaoSelecionada.paciente?.nome}
                      </Heading>
                      <Flex mt={1.5} flexWrap="wrap" align="center" gap={1.5}>
                        <Badge
                          variant="outline"
                          rounded="md"
                          px={2}
                          py={0.5}
                          fontSize="11px"
                          fontWeight="semibold"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          color="fg.secondary"
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                        >
                          <Icon icon="lucide:hash" width={12} height={12} />
                          Ficha {internacaoSelecionada.num_ficha || internacaoSelecionada.id}
                        </Badge>
                        <Badge
                          variant="outline"
                          rounded="md"
                          px={2}
                          py={0.5}
                          fontSize="11px"
                          fontWeight="semibold"
                          bg="bg.surface"
                          borderColor="border.subtle"
                          color="fg.secondary"
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                        >
                          <Box color="blue.500" display="inline-flex">
                            <Icon icon="lucide:folder-heart" width={12} height={12} />
                          </Box>
                          Prontuário {internacaoSelecionada.paciente?.numero_prontuario || 'N/I'}
                        </Badge>
                        <Badge
                          colorPalette="blue"
                          variant="subtle"
                          rounded="md"
                          px={2}
                          py={0.5}
                          fontSize="11px"
                          fontWeight="semibold"
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                        >
                          <Icon icon="lucide:bed-double" width={12} height={12} />
                          {internacaoSelecionada.setor?.nome || 'Sem setor'} · Leito {internacaoSelecionada.leito?.numero || 'N/I'}
                        </Badge>
                      </Flex>
                    </Box>
                  </Flex>

                  <HStack gap={2} flexShrink={0}>
                    {loadingInternacao && <Spinner size="xs" color="blue.600" />}
                    <IconButton
                      type="button"
                      onClick={() => setInternacaoSelecionada(null)}
                      aria-label="Fechar painel do paciente"
                      variant="outline"
                      size="sm"
                      w={9}
                      h={9}
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.muted"
                      _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                    >
                      <Icon icon="lucide:x" width={16} height={16} />
                    </IconButton>
                  </HStack>
                </Flex>

                {/* Conteúdo Rolável do Painel Clínico */}
                <Box flex={1} overflowY="auto" p={5}>
                  <Stack gap={5}>
                    {/* Alerta de Alergias do Paciente */}
                    {internacaoSelecionada.paciente?.possui_alergias && (
                      <Box
                        p={3.5}
                        rounded="2xl"
                        borderWidth="1px"
                        borderColor={{ base: 'red.300', _dark: 'red.700' }}
                        bg={{ base: 'red.50', _dark: 'red.950/30' }}
                      >
                        <Flex align="flex-start" gap={2.5}>
                          <Box color={{ base: 'red.600', _dark: 'red.400' }} mt={0.5} flexShrink={0}>
                            <Icon icon="lucide:shield-alert" width={18} height={18} />
                          </Box>
                          <Box flex={1} minW={0}>
                            <Text fontSize="xs" fontWeight="bold" color={{ base: 'red.900', _dark: 'red.200' }}>
                              Alerta de Alergia ({internacaoSelecionada.paciente.alergias_ativas?.length || 1})
                            </Text>
                            <Flex flexWrap="wrap" gap={1.5} mt={1.5}>
                              {(internacaoSelecionada.paciente.alergias_ativas || []).map((alergia) => (
                                <Badge
                                  key={alergia.id}
                                  colorPalette="red"
                                  variant="subtle"
                                  rounded="md"
                                  px={2}
                                  py={0.5}
                                  fontSize="11px"
                                  fontWeight="semibold"
                                  title={alergia.reacao ? `Reação: ${alergia.reacao}` : undefined}
                                >
                                  {alergia.descricao} ({alergia.gravidade})
                                  {alergia.reacao ? ` — ${alergia.reacao}` : ''}
                                </Badge>
                              ))}
                            </Flex>
                          </Box>
                        </Flex>
                      </Box>
                    )}

                    {/* Resumo Clínico e Status da Prescrição */}
                    <Stack
                      p={4}
                      rounded="2xl"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      gap={3.5}
                    >
                      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                        <Box p={3} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
                          <Flex align="center" justify="space-between" gap={1.5}>
                            <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                              Admissão
                            </Text>
                            <Box color="fg.muted" display="inline-flex">
                              <Icon icon="lucide:calendar" width={14} height={14} />
                            </Box>
                          </Flex>
                          <Text fontSize="sm" fontWeight="bold" color="fg.primary" mt={1}>
                            {new Date(internacaoSelecionada.data_internacao).toLocaleDateString('pt-BR')}
                          </Text>
                        </Box>

                        <Box p={3} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
                          <Flex align="center" justify="space-between" gap={1.5}>
                            <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                              Permanência
                            </Text>
                            <Box color="blue.500" display="inline-flex">
                              <Icon icon="lucide:clock" width={14} height={14} />
                            </Box>
                          </Flex>
                          <Text fontSize="sm" fontWeight="bold" color={{ base: 'blue.600', _dark: 'blue.400' }} mt={1}>
                            {internacaoSelecionada.quant_dias ?? 0} {internacaoSelecionada.quant_dias === 1 ? 'dia' : 'dias'}
                          </Text>
                        </Box>
                      </Grid>

                      {/* Banner de Status da Prescrição */}
                      {(() => {
                        const statusPresc = internacaoSelecionada.status_prescricao;
                        const isAtiva = internacaoSelecionada.status === StatusInternacao.ATIVA;
                        const configPresc = !isAtiva
                          ? {
                              titulo: 'Internação Encerrada',
                              subtitulo: 'Prescrições ativas não aplicáveis',
                              icone: 'lucide:archive',
                              bg: { base: 'slate.100', _dark: 'slate.900/60' },
                              borderColor: { base: 'slate.200', _dark: 'slate.800' },
                              color: { base: 'slate.700', _dark: 'slate.300' },
                              dotBg: 'slate.400',
                            }
                          : statusPresc === StatusPrescricao.VALIDA
                            ? {
                                titulo: 'Prescrição Válida',
                                subtitulo: 'Conduta ativa dentro da vigência',
                                icone: 'lucide:check-circle-2',
                                bg: { base: 'emerald.50', _dark: 'emerald.950/30' },
                                borderColor: { base: 'emerald.200', _dark: 'emerald.800' },
                                color: { base: 'emerald.800', _dark: 'emerald.300' },
                                dotBg: 'emerald.500',
                              }
                            : statusPresc === StatusPrescricao.VENCIDA
                              ? {
                                  titulo: 'Prescrição Vencida',
                                  subtitulo: 'Necessário renovar a prescrição médica',
                                  icone: 'lucide:alert-circle',
                                  bg: { base: 'rose.50', _dark: 'rose.950/30' },
                                  borderColor: { base: 'rose.200', _dark: 'rose.800' },
                                  color: { base: 'rose.800', _dark: 'rose.300' },
                                  dotBg: 'rose.500',
                                }
                              : {
                                  titulo: 'Nenhuma Prescrição',
                                  subtitulo: 'Paciente aguarda primeira prescrição',
                                  icone: 'lucide:clock-alert',
                                  bg: { base: 'amber.50', _dark: 'amber.950/30' },
                                  borderColor: { base: 'amber.200', _dark: 'amber.800' },
                                  color: { base: 'amber.800', _dark: 'amber.300' },
                                  dotBg: 'amber.400',
                                };

                        return (
                          <Flex
                            align="center"
                            justify="space-between"
                            gap={3}
                            px={3.5}
                            py={2.5}
                            rounded="xl"
                            borderWidth="1px"
                            bg={configPresc.bg}
                            borderColor={configPresc.borderColor}
                            color={configPresc.color}
                          >
                            <Flex align="center" gap={2.5} minW={0}>
                              <Box w={2.5} h={2.5} rounded="full" flexShrink={0} bg={configPresc.dotBg} />
                              <Box minW={0}>
                                <Text fontSize="xs" fontWeight="bold" lineHeight="tight">
                                  {configPresc.titulo}
                                </Text>
                                <Text fontSize="11px" opacity={0.8} truncate mt={0.5}>
                                  {internacaoSelecionada.data_ultima_prescricao
                                    ? `Última: ${new Date(internacaoSelecionada.data_ultima_prescricao).toLocaleString('pt-BR')}`
                                    : configPresc.subtitulo}
                                </Text>
                              </Box>
                            </Flex>
                            <Box flexShrink={0} opacity={0.8}>
                              <Icon icon={configPresc.icone} width={16} height={16} />
                            </Box>
                          </Flex>
                        );
                      })()}
                    </Stack>

                    {/* SEÇÃO 1: Assistência e Conduta Clínica */}
                    <Stack gap={2.5}>
                      <HStack gap={2} px={1}>
                        <Box color={{ base: 'blue.600', _dark: 'blue.400' }} display="inline-flex">
                          <Icon icon="lucide:stethoscope" width={16} height={16} />
                        </Box>
                        <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.secondary">
                          Assistência e Conduta Clínica
                        </Heading>
                      </HStack>

                      <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5}>
                        <Can permission='prescricao:pagina'>
                          <ActionButton
                            icon={<Icon icon="material-symbols-light:prescriptions" width={20} height={20} />}
                            label="Prescrições"
                            description="Histórico de prescrições e condutas"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setIsPrescricoesModalOpen(true);
                              }
                            }}
                            color="blue"
                          />
                        </Can>

                        <Can permission='evolucao:ler'>
                          <ActionButton
                            icon={<Icon icon="lucide:clipboard-list" width={20} height={20} />}
                            label="Evoluções"
                            description="Histórico de registros diários"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setIsEvolucoesModalOpen(true);
                              }
                            }}
                            color="blue"
                          />
                        </Can>

                        {internacaoSelecionada.status === StatusInternacao.ATIVA && (
                          <Can permissions={['prescricao:pagina', 'prescricao:criar']} matchAll>
                            <ActionButton
                              icon={<Icon icon="lucide:plus" width={20} height={20} />}
                              label="Prescrição Extra"
                              description="Adicionar conduta complementar à atual"
                              disabled={!(internacaoSelecionada.status_prescricao === StatusPrescricao.VALIDA)}
                              onClick={() => setIsNovaPrescricaoExtraOpen(true)}
                              color="purple"
                            />
                          </Can>
                        )}

                        <Can permission='inter_consulta:listar'>
                          <ActionButton
                            icon={<Icon icon="lucide:user-cog" width={20} height={20} />}
                            label="Inter-Consultas"
                            description="Visualizar inter-consultas desta internação"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setIsInterConsultasInternacaoOpen(true);
                              }
                            }}
                            color="blue"
                          />
                        </Can>

                        {totalInterConsultasPendentes > 0 && (
                          <Can permission='inter_consulta:listar'>
                            <Can permission='inter_consulta:parecer'>
                              <ActionButton
                                icon={
                                  <Box position="relative">
                                    <Icon icon="lucide:bell" width={20} height={20} />
                                    <Flex
                                      position="absolute"
                                      top="-6px"
                                      right="-6px"
                                      w={4}
                                      h={4}
                                      bg="rose.500"
                                      color="white"
                                      fontSize="10px"
                                      fontWeight="bold"
                                      rounded="full"
                                      align="center"
                                      justify="center"
                                    >
                                      {totalInterConsultasPendentes > 9 ? '9+' : totalInterConsultasPendentes}
                                    </Flex>
                                  </Box>
                                }
                                label="Inter-Consultas Pendentes"
                                description={`${totalInterConsultasPendentes} solicitação(ões) aguardando parecer`}
                                onClick={() => setIsInterConsultasPendentesOpen(true)}
                                color="amber"
                              />
                            </Can>
                          </Can>
                        )}
                      </Grid>
                    </Stack>

                    {/* SUBMENU: Monitorização e Enfermagem */}
                    <Can permissions={['sinal_vital:pagina', 'balanco_hidrico:pagina']}>
                      <ActionSubmenu
                        icon={<Icon icon="lucide:activity" width={18} height={18} />}
                        title="Monitorização e Enfermagem"
                        subtitle="Sinais vitais e balanço hídrico do paciente"
                        badge="2 ações"
                        color="sky"
                        isOpen={submenusAbertos.monitorizacao}
                        onToggle={() => alternarSubmenu('monitorizacao')}
                      >
                        <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5}>
                          <Can permission="sinal_vital:pagina">
                            <ActionButton
                              icon={<Icon icon="lucide:heart-pulse" width={20} height={20} />}
                              label="Sinais Vitais"
                              description="Registrar e consultar aferições"
                              onClick={() => setIsSinaisVitaisOpen(true)}
                              color="sky"
                            />
                          </Can>
                          <Can permission="balanco_hidrico:pagina">
                            <ActionButton
                              icon={<Icon icon="lucide:droplets" width={20} height={20} />}
                              label="Balanço Hídrico"
                              description="Entradas e saídas de líquidos"
                              onClick={() => setIsBalancoHidricoOpen(true)}
                              color="sky"
                            />
                          </Can>
                        </Grid>
                      </ActionSubmenu>
                    </Can>

                    {/* SUBMENU: Escalas Assistenciais */}
                    <Can permission="escala_assistencial:pagina">
                      <ActionSubmenu
                        icon={<Icon icon="lucide:clipboard-check" width={18} height={18} />}
                        title="Escalas Assistenciais"
                        subtitle="Glasgow, Braden, NEWS e Fugulin (complexidade assistencial)"
                        badge="4 escalas"
                        color="blue"
                        isOpen={submenusAbertos.escalas}
                        onToggle={() => alternarSubmenu('escalas')}
                      >
                        <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5}>
                          <ActionButton
                            icon={<Icon icon="lucide:brain" width={20} height={20} />}
                            label="Escala de Glasgow"
                            description="Avaliação neurológica (GCS-P)"
                            onClick={() => setEscalaAssistencialAberta('glasgow')}
                            color="blue"
                          />
                          <ActionButton
                            icon={<Icon icon="lucide:shield-alert" width={20} height={20} />}
                            label="Escala de Braden"
                            description="Risco de lesão por pressão"
                            onClick={() => setEscalaAssistencialAberta('braden')}
                            color="amber"
                          />
                          <ActionButton
                            icon={<Icon icon="lucide:activity" width={20} height={20} />}
                            label="Escala NEWS"
                            description="Escore de alerta precoce"
                            onClick={() => setEscalaAssistencialAberta('news')}
                            color="purple"
                          />
                          <ActionButton
                            icon={<Icon icon="lucide:layers" width={20} height={20} />}
                            label="Escala de Fugulin"
                            description="Classificação de complexidade (SCP)"
                            onClick={() => setEscalaAssistencialAberta('fugulin')}
                            color="emerald"
                          />
                        </Grid>
                      </ActionSubmenu>
                    </Can>

                    {/* SUBMENU: Gestão do Leito e Documentos */}
                    <ActionSubmenu
                      icon={<Icon icon="lucide:folder-kanban" width={18} height={18} />}
                      title="Gestão do Leito e Documentos"
                      subtitle="Ficha, Laudo AIH, transferência e alta médica"
                      color="slate"
                      isOpen={submenusAbertos.gestao}
                      onToggle={() => alternarSubmenu('gestao')}
                    >
                      <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={2.5}>
                        <ActionButton
                          icon={<Icon icon="lucide:eye" width={20} height={20} />}
                          label="Informações da Internação"
                          description="Visualizar todos os detalhes da internação"
                          onClick={async () => {
                            const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                            if (completa) {
                              setInternacaoSelecionada(completa);
                              setIsInternacaoViewModalOpen(true);
                            }
                          }}
                          color="slate"
                        />

                        <ActionButton
                          icon={<Icon icon="lucide:printer" width={20} height={20} />}
                          label="Ficha de Internação"
                          description="Gerar documento impresso da ficha"
                          onClick={async () => {
                            const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                            if (completa) {
                              setInternacaoParaFicha(completa);
                              setIsFichaModalOpen(true);
                            }
                          }}
                          color="purple"
                        />

                        <ActionButton
                          icon={
                            <Icon
                              icon={internacaoSelecionada.laudo_aih_id ? 'lucide:file-check-2' : 'lucide:file-text'}
                              width={20}
                              height={20}
                            />
                          }
                          label="Laudo AIH"
                          description={
                            internacaoSelecionada.laudo_aih_id
                              ? 'Laudo registrado — visualizar ou imprimir'
                              : 'Laudo pendente — iniciar preenchimento'
                          }
                          onClick={() => setIsLaudoAihStatusModalOpen(true)}
                          color={internacaoSelecionada.laudo_aih_id ? 'emerald' : 'amber'}
                        />

                        {internacaoSelecionada.status === StatusInternacao.ATIVA && (
                          <>
                            <Can permissions={['internacao:atualizar']}>
                              <ActionButton
                                icon={<Icon icon="lucide:arrow-right-left" width={20} height={20} />}
                                label="Transferência de Leito"
                                description="Mudar paciente de enfermaria ou leito"
                                onClick={async () => {
                                  const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                                  if (completa) setInternacaoParaTransferir(completa);
                                }}
                                color="orange"
                              />
                            </Can>
                            <Can permissions={['internacao:realizar_alta']}>
                              <ActionButton
                                icon={<Icon icon={internacaoSelecionada.data_alta_medica ? 'lucide:file-check' : 'ix:user-success'} width={20} height={20} />}
                                label={internacaoSelecionada.data_alta_medica ? 'Resumo de Alta Médica (2ª Via)' : 'Alta Médica'}
                                description={
                                  internacaoSelecionada.data_alta_medica
                                    ? 'Alta médica realizada — aguardando alta hospitalar'
                                    : 'Registrar alta médica e emitir resumo'
                                }
                                onClick={async () => {
                                  const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                                  if (completa) setInternacaoParaAlta(completa);
                                }}
                                color="emerald"
                              />
                            </Can>
                          </>
                        )}

                        {(internacaoSelecionada.status === StatusInternacao.ALTA || internacaoSelecionada.status === StatusInternacao.OBITO) && (
                          <GridItem colSpan={{ base: 1, sm: 2 }}>
                            <ActionButton
                              icon={<Icon icon="lucide:file-check" width={20} height={20} />}
                              label="Resumo de Alta (2ª Via)"
                              description="Visualizar ou imprimir o documento de alta"
                              onClick={async () => {
                                const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                                if (completa) setInternacaoParaAlta(completa);
                              }}
                              color="emerald"
                            />
                          </GridItem>
                        )}
                      </Grid>
                    </ActionSubmenu>
                  </Stack>
                </Box>
              </>
            ) : (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={14}
                  h={14}
                  bg={{ base: 'blue.50', _dark: 'blue.900/20' }}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.100', _dark: 'blue.800' }}
                  rounded="2xl"
                  align="center"
                  justify="center"
                  mb={4}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                >
                  <Icon icon="lucide:mouse-pointer-click" width={28} height={28} />
                </Flex>
                <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                  Nenhum paciente selecionado
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt={1.5} maxW="xs" lineHeight="relaxed">
                  Selecione um paciente na lista ao lado para gerenciar sua internação e acessar as ferramentas clínicas.
                </Text>
              </Flex>
            )}
          </Flex>
        </Flex>
      </Flex>

      {/* MODAIS */}
      {internacaoParaAlta && (
        <ResumoAltaModal
          isOpen
          onClose={() => setInternacaoParaAlta(null)}
          onSuccess={async () => {
            await carregarInternacoes(paginaAtual);
            if (internacaoSelecionada) {
              const atualizada = await carregarInternacaoPorId(internacaoSelecionada.id);
              if (atualizada) setInternacaoSelecionada(atualizada);
            }
          }}
          internacao={internacaoParaAlta}
        />
      )}
      {isFichaModalOpen && <FichaInternacaoModal isOpen onClose={() => { setIsFichaModalOpen(false); setInternacaoParaFicha(null); }} dadosInternacao={internacaoParaFicha} />}
      {isInternacaoViewModalOpen && <InternacaoViewModal isOpen onClose={() => setIsInternacaoViewModalOpen(false)} internacao={internacaoSelecionada} />}
      {internacaoParaTransferir && <TransferenciaModal isOpen onClose={() => setInternacaoParaTransferir(null)} onSuccess={() => carregarInternacoes(paginaAtual)} internacao={internacaoParaTransferir} />}
      {internacaoSelecionada && isEvolucoesModalOpen && <EvolucoesModal isOpen onClose={() => setIsEvolucoesModalOpen(false)} internacao={internacaoSelecionada} />}
      {internacaoSelecionada && isSinaisVitaisOpen && (
        <SinaisVitaisModal key={internacaoSelecionada.id} internacaoId={internacaoSelecionada.id}
          pacienteNome={internacaoSelecionada.paciente?.nome ?? 'Paciente internado'}
          ativa={internacaoSelecionada.status === StatusInternacao.ATIVA}
          onClose={() => setIsSinaisVitaisOpen(false)} />
      )}
      {internacaoSelecionada && isBalancoHidricoOpen && (
        <BalancoHidricoModal key={internacaoSelecionada.id} internacaoId={internacaoSelecionada.id}
          pacienteNome={internacaoSelecionada.paciente?.nome ?? 'Paciente internado'}
          ativa={internacaoSelecionada.status === StatusInternacao.ATIVA}
          onClose={() => setIsBalancoHidricoOpen(false)} />
      )}
      {internacaoSelecionada && escalaAssistencialAberta && (
        <EscalasAssistenciaisModal
          key={`${internacaoSelecionada.id}-${escalaAssistencialAberta}`}
          internacaoId={internacaoSelecionada.id}
          pacienteNome={internacaoSelecionada.paciente?.nome ?? 'Paciente internado'}
          ativa={internacaoSelecionada.status === StatusInternacao.ATIVA}
          escalaUnica={escalaAssistencialAberta}
          onClose={() => setEscalaAssistencialAberta(null)}
        />
      )}
      {internacaoSelecionada && isPrescricoesModalOpen && <PrescricoesModal isOpen onClose={() => setIsPrescricoesModalOpen(false)} internacao={internacaoSelecionada} onSuccess={() => { setInternacaoSelecionada(prev => prev ? ({ ...prev, data_ultima_prescricao: new Date().toISOString(), tem_prescricao_valida: true, status_prescricao: StatusPrescricao.VALIDA }) : null); carregarInternacoes(paginaAtual); }} />}
      {internacaoSelecionada && isNovaPrescricaoExtraOpen && <NovaPrescricaoModal isOpen onClose={() => setIsNovaPrescricaoExtraOpen(false)} internacao={internacaoSelecionada} tipo={TipoPrescricao.EXTRA} onSuccess={() => { setInternacaoSelecionada(prev => prev ? ({ ...prev, data_ultima_prescricao: new Date().toISOString(), tem_prescricao_valida: true, status_prescricao: StatusPrescricao.VALIDA }) : null); carregarInternacoes(paginaAtual); }} />}

      {/* MODAIS DE INTER-CONSULTA */}
      {especialidadeId && especialidadeNome && isInterConsultasPendentesOpen && (
        <InterConsultasPendentesModal
          isOpen
          onClose={() => setIsInterConsultasPendentesOpen(false)}
          especialidadeId={especialidadeId}
          especialidadeNome={especialidadeNome}
        />
      )}
      {internacaoSelecionada && isInterConsultasInternacaoOpen && (
        <InterConsultasInternacaoModal
          isOpen
          onClose={() => setIsInterConsultasInternacaoOpen(false)}
          internacaoId={internacaoSelecionada.id}
          pacienteNome={internacaoSelecionada.paciente?.nome}
        />
      )}
      {internacaoSelecionada && isLaudoAihStatusModalOpen && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={90}
          align="center"
          justify="center"
          bg="rgba(15, 23, 42, 0.6)"
          backdropFilter="blur(4px)"
          p={4}
        >
          <Flex
            direction="column"
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            shadow="2xl"
            w="full"
            maxW="md"
            overflow="hidden"
          >
            <Flex
              px={5}
              py={4}
              bg="bg.subtle"
              borderBottomWidth="1px"
              borderColor="border.subtle"
              align="center"
              justify="space-between"
              gap={3}
            >
              <HStack gap={2.5}>
                <Flex
                  w={9}
                  h={9}
                  rounded="xl"
                  bg={
                    internacaoSelecionada.laudo_aih_id
                      ? { base: 'emerald.100', _dark: 'emerald.900/30' }
                      : { base: 'amber.100', _dark: 'amber.900/30' }
                  }
                  color={
                    internacaoSelecionada.laudo_aih_id
                      ? { base: 'emerald.600', _dark: 'emerald.400' }
                      : { base: 'amber.600', _dark: 'amber.400' }
                  }
                  align="center"
                  justify="center"
                  flexShrink={0}
                >
                  <Icon
                    icon={internacaoSelecionada.laudo_aih_id ? 'lucide:file-check-2' : 'lucide:file-text'}
                    width={18}
                    height={18}
                  />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                    Laudo AIH
                  </Heading>
                  <Text fontSize="xs" color="fg.muted">
                    {internacaoSelecionada.paciente?.nome} · Ficha #{internacaoSelecionada.num_ficha || internacaoSelecionada.id}
                  </Text>
                </Box>
              </HStack>
              <IconButton
                type="button"
                size="xs"
                variant="ghost"
                aria-label="Fechar modal Laudo AIH"
                color="fg.muted"
                onClick={() => setIsLaudoAihStatusModalOpen(false)}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </Flex>

            <Box p={5}>
              {internacaoSelecionada.laudo_aih_id ? (
                <Box
                  p={4}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/30' }}
                >
                  <HStack gap={2} mb={1.5}>
                    <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                      <Icon icon="lucide:check-circle-2" width={18} height={18} />
                    </Box>
                    <Text fontSize="sm" fontWeight="bold" color={{ base: 'emerald.900', _dark: 'emerald.200' }}>
                      Laudo AIH registrado
                    </Text>
                  </HStack>
                  <Text fontSize="xs" color={{ base: 'emerald.800', _dark: 'emerald.300' }}>
                    Esta internação já possui o Laudo AIH #{internacaoSelecionada.laudo_aih_id} preenchido e vinculado. Você pode visualizá-lo ou imprimir o documento.
                  </Text>
                </Box>
              ) : (
                <Box
                  p={4}
                  rounded="xl"
                  borderWidth="1px"
                  borderColor={{ base: 'amber.200', _dark: 'amber.800/60' }}
                  bg={{ base: 'amber.50', _dark: 'amber.950/30' }}
                >
                  <HStack gap={2} mb={1.5}>
                    <Box color={{ base: 'amber.600', _dark: 'amber.400' }} display="inline-flex">
                      <Icon icon="lucide:alert-triangle" width={18} height={18} />
                    </Box>
                    <Text fontSize="sm" fontWeight="bold" color={{ base: 'amber.900', _dark: 'amber.200' }}>
                      Laudo AIH pendente
                    </Text>
                  </HStack>
                  <Text fontSize="xs" color={{ base: 'amber.800', _dark: 'amber.300' }}>
                    Ainda não há Laudo AIH registrado para esta internação. Clique abaixo para iniciar o registro e preenchimento do laudo.
                  </Text>
                </Box>
              )}
            </Box>

            <Flex
              px={5}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              justify="flex-end"
              gap={2}
            >
              <Button
                type="button"
                size="sm"
                variant="outline"
                rounded="xl"
                onClick={() => setIsLaudoAihStatusModalOpen(false)}
              >
                Fechar
              </Button>
              {internacaoSelecionada.laudo_aih_id ? (
                <Button
                  type="button"
                  size="sm"
                  colorPalette="emerald"
                  rounded="xl"
                  gap={1.5}
                  onClick={() => {
                    const laudoId = internacaoSelecionada.laudo_aih_id;
                    setIsLaudoAihStatusModalOpen(false);
                    if (laudoId) {
                      setLaudoAihIdVisualizando(laudoId);
                    }
                  }}
                >
                  <Icon icon="lucide:printer" width={15} height={15} />
                  Imprimir Laudo AIH
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  colorPalette="amber"
                  rounded="xl"
                  gap={1.5}
                  onClick={async () => {
                    const idInt = internacaoSelecionada.id;
                    setIsLaudoAihStatusModalOpen(false);
                    const completa = await carregarInternacaoPorId(idInt);
                    if (completa) {
                      setInternacaoParaPreencherAih(completa);
                    }
                  }}
                >
                  <Icon icon="lucide:file-plus-2" width={15} height={15} />
                  Iniciar Preenchimento
                </Button>
              )}
            </Flex>
          </Flex>
        </Flex>
      )}
      {internacaoParaPreencherAih && (
        <LaudoAihModal
          isOpen
          internacao={internacaoParaPreencherAih}
          onClose={() => setInternacaoParaPreencherAih(null)}
          onSaved={async () => {
            await carregarInternacoes(paginaAtual);
            if (internacaoSelecionada) {
              const atualizada = await carregarInternacaoPorId(internacaoSelecionada.id);
              if (atualizada) setInternacaoSelecionada(atualizada);
            }
          }}
        />
      )}
      {laudoAihIdVisualizando && (
        <LaudoAihViewModal
          isOpen
          laudoId={laudoAihIdVisualizando}
          onClose={() => setLaudoAihIdVisualizando(null)}
        />
      )}

    </ProtectedRoute>
  );
}

// Submenu expansível interno do painel de ações
interface ActionSubmenuProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  color?: 'blue' | 'sky' | 'purple' | 'orange' | 'emerald' | 'amber' | 'slate';
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function ActionSubmenu({
  icon,
  title,
  subtitle,
  badge,
  color = 'slate',
  isOpen,
  onToggle,
  children,
}: ActionSubmenuProps) {
  const iconColors: Record<
    NonNullable<ActionSubmenuProps['color']>,
    { bg: { base: string; _dark: string }; color: { base: string; _dark: string } }
  > = {
    blue: { bg: { base: 'blue.100', _dark: 'blue.900/30' }, color: { base: 'blue.600', _dark: 'blue.400' } },
    sky: { bg: { base: 'sky.100', _dark: 'sky.900/30' }, color: { base: 'sky.600', _dark: 'sky.400' } },
    purple: { bg: { base: 'violet.100', _dark: 'violet.900/30' }, color: { base: 'violet.600', _dark: 'violet.400' } },
    orange: { bg: { base: 'amber.100', _dark: 'amber.900/30' }, color: { base: 'amber.600', _dark: 'amber.400' } },
    emerald: { bg: { base: 'emerald.100', _dark: 'emerald.900/30' }, color: { base: 'emerald.600', _dark: 'emerald.400' } },
    amber: { bg: { base: 'amber.100', _dark: 'amber.900/30' }, color: { base: 'amber.600', _dark: 'amber.400' } },
    slate: { bg: { base: 'slate.100', _dark: 'slate.800' }, color: { base: 'slate.600', _dark: 'slate.300' } },
  };

  return (
    <Box
      rounded="2xl"
      borderWidth="1px"
      borderColor={isOpen ? { base: 'blue.200', _dark: 'blue.900/60' } : 'border.subtle'}
      bg="bg.subtle"
      overflow="hidden"
      transition="border-color 0.15s"
    >
      <chakra.button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        w="full"
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={3}
        px={3.5}
        py={3}
        bg="bg.surface"
        textAlign="left"
        cursor="pointer"
        _hover={{ bg: 'bg.subtle' }}
        transition="background-color 0.15s"
      >
        <Flex align="center" gap={3} minW={0} flex={1}>
          <Flex
            w={9}
            h={9}
            rounded="xl"
            align="center"
            justify="center"
            flexShrink={0}
            bg={iconColors[color].bg}
            color={iconColors[color].color}
          >
            {icon}
          </Flex>
          <Box minW={0} flex={1}>
            <HStack gap={2} align="center" flexWrap="wrap">
              <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                {title}
              </Text>
              {badge && (
                <Badge
                  rounded="full"
                  px={2}
                  py={0.5}
                  fontSize="2xs"
                  fontWeight="semibold"
                  bg="bg.subtle"
                  color="fg.muted"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  textTransform="none"
                >
                  {badge}
                </Badge>
              )}
            </HStack>
            <Text fontSize="11px" color="fg.muted" truncate mt={0.5}>
              {subtitle}
            </Text>
          </Box>
        </Flex>
        <Box
          color="fg.muted"
          flexShrink={0}
          display="inline-flex"
          transform={isOpen ? 'rotate(180deg)' : 'rotate(0deg)'}
          transition="transform 0.2s"
        >
          <Icon icon="lucide:chevron-down" width={16} height={16} />
        </Box>
      </chakra.button>

      {isOpen && (
        <Box p={3} borderTopWidth="1px" borderColor="border.subtle">
          {children}
        </Box>
      )}
    </Box>
  );
}

// Componente auxiliar interno refinado
interface ActionButtonProps {
  icon: ReactNode;
  label: string;
  description: string;
  onClick: () => void | Promise<void>;
  color?: 'blue' | 'sky' | 'purple' | 'orange' | 'emerald' | 'amber' | 'slate';
  disabled?: boolean;
}

function ActionButton({ icon, label, description, onClick, color = 'slate', disabled = false }: ActionButtonProps) {
  const iconColors: Record<
    NonNullable<ActionButtonProps['color']>,
    { bg: { base: string; _dark: string }; color: { base: string; _dark: string } }
  > = {
    blue: { bg: { base: 'blue.100', _dark: 'blue.900/30' }, color: { base: 'blue.600', _dark: 'blue.400' } },
    sky: { bg: { base: 'sky.100', _dark: 'sky.900/30' }, color: { base: 'sky.600', _dark: 'sky.400' } },
    purple: { bg: { base: 'violet.100', _dark: 'violet.900/30' }, color: { base: 'violet.600', _dark: 'violet.400' } },
    orange: { bg: { base: 'amber.100', _dark: 'amber.900/30' }, color: { base: 'amber.600', _dark: 'amber.400' } },
    emerald: { bg: { base: 'emerald.100', _dark: 'emerald.900/30' }, color: { base: 'emerald.600', _dark: 'emerald.400' } },
    amber: { bg: { base: 'amber.100', _dark: 'amber.900/30' }, color: { base: 'amber.600', _dark: 'amber.400' } },
    slate: { bg: { base: 'slate.100', _dark: 'slate.800' }, color: { base: 'slate.600', _dark: 'slate.300' } },
  };

  return (
    <chakra.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      w="full"
      display="flex"
      alignItems="flex-start"
      gap={3}
      p={3.5}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      transition="all 0.15s"
      textAlign="left"
      opacity={disabled ? 0.5 : 1}
      cursor={disabled ? 'not-allowed' : 'pointer'}
      _hover={
        disabled
          ? undefined
          : {
              borderColor: { base: 'blue.300', _dark: 'blue.800' },
              bg: 'bg.subtle',
              shadow: 'xs',
            }
      }
      _active={disabled ? undefined : { transform: 'scale(0.98)' }}
    >
      <Flex
        w={10}
        h={10}
        rounded="xl"
        align="center"
        justify="center"
        flexShrink={0}
        bg={iconColors[color].bg}
        color={iconColors[color].color}
      >
        {icon}
      </Flex>
      <Box minW={0} flex={1}>
        <Flex align="center" justify="space-between" gap={1}>
          <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
            {label}
          </Text>
          <Box color="fg.muted" flexShrink={0}>
            <Icon icon="lucide:chevron-right" width={14} height={14} />
          </Box>
        </Flex>
        <Text mt={0.5} fontSize="11px" fontWeight="medium" color="fg.muted" lineClamp={2} lineHeight="snug">
          {description}
        </Text>
      </Box>
    </chakra.button>
  );
}
