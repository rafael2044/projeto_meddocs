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
  Spinner,
  Stack,
  Text,
  chakra,
  Select,
  Portal,
  createListCollection,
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
  const [abaClinica, setAbaClinica] = useState<'conduta' | 'enfermagem' | 'gestao'>('conduta');
  const [buscaRapida, setBuscaRapida] = useState('');
  const [filtroClinicoRapido, setFiltroClinicoRapido] = useState<
    'TODOS' | 'VENCIDA' | 'SEM_PRESCRICAO' | 'ALERGICO' | 'AIH_PENDENTE'
  >('TODOS');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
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

  const renderBadgePrescricao = (int: Internacao) => {
    if (int.status !== StatusInternacao.ATIVA) return null;
    if (int.status_prescricao === StatusPrescricao.VALIDA) {
      return (
        <Badge
          colorPalette="emerald"
          variant="subtle"
          rounded="full"
          px={2}
          py={0.5}
          fontSize="11px"
          fontWeight="semibold"
          display="inline-flex"
          alignItems="center"
          gap={1}
        >
          <Icon icon="lucide:check-circle-2" width={11} height={11} />
          Presc. Válida
        </Badge>
      );
    }
    if (int.status_prescricao === StatusPrescricao.VENCIDA) {
      return (
        <Badge
          colorPalette="red"
          variant="subtle"
          rounded="full"
          px={2}
          py={0.5}
          fontSize="11px"
          fontWeight="semibold"
          display="inline-flex"
          alignItems="center"
          gap={1}
        >
          <Icon icon="lucide:alert-circle" width={11} height={11} />
          Presc. Vencida
        </Badge>
      );
    }
    return (
      <Badge
        colorPalette="amber"
        variant="subtle"
        rounded="full"
        px={2}
        py={0.5}
        fontSize="11px"
        fontWeight="semibold"
        display="inline-flex"
        alignItems="center"
        gap={1}
      >
        <Icon icon="lucide:clock" width={11} height={11} />
        Sem prescrição
      </Badge>
    );
  };

  const resumoLista = {
    ativas: internacoes.filter((i) => i.status === StatusInternacao.ATIVA).length,
    vencidas: internacoes.filter(
      (i) => i.status === StatusInternacao.ATIVA && i.status_prescricao === StatusPrescricao.VENCIDA,
    ).length,
    semPrescricao: internacoes.filter(
      (i) => i.status === StatusInternacao.ATIVA && i.status_prescricao === StatusPrescricao.NAO_EXISTE,
    ).length,
    alergicos: internacoes.filter((i) => i.paciente?.possui_alergias).length,
    aihPendente: internacoes.filter((i) => !i.laudo_aih_id).length,
  };

  const internacoesVisiveis = internacoes.filter((int) => {
    if (filtroClinicoRapido === 'VENCIDA') {
      if (!(int.status === StatusInternacao.ATIVA && int.status_prescricao === StatusPrescricao.VENCIDA)) return false;
    } else if (filtroClinicoRapido === 'SEM_PRESCRICAO') {
      if (!(int.status === StatusInternacao.ATIVA && int.status_prescricao === StatusPrescricao.NAO_EXISTE)) return false;
    } else if (filtroClinicoRapido === 'ALERGICO') {
      if (!int.paciente?.possui_alergias) return false;
    } else if (filtroClinicoRapido === 'AIH_PENDENTE') {
      if (int.laudo_aih_id) return false;
    }

    const termo = buscaRapida.trim().toLowerCase();
    if (!termo) return true;
    return (
      (int.paciente?.nome || '').toLowerCase().includes(termo) ||
      (int.leito?.numero || '').toLowerCase().includes(termo) ||
      (int.setor?.nome || '').toLowerCase().includes(termo) ||
      String(int.num_ficha || int.id).includes(termo) ||
      (int.paciente?.numero_prontuario || '').toLowerCase().includes(termo)
    );
  });

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'PC';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  const getCorUrgenciaLeito = (int: Internacao) => {
    if (int.status !== StatusInternacao.ATIVA) {
      return {
        bg: { base: 'slate.100', _dark: 'slate.800' },
        color: { base: 'slate.600', _dark: 'slate.300' },
        border: { base: 'slate.200', _dark: 'slate.700' },
        strip: 'slate.400',
      };
    }
    if (int.status_prescricao === StatusPrescricao.VENCIDA) {
      return {
        bg: { base: 'red.50', _dark: 'red.950/60' },
        color: { base: 'red.700', _dark: 'red.300' },
        border: { base: 'red.200', _dark: 'red.800' },
        strip: 'red.500',
      };
    }
    if (int.status_prescricao === StatusPrescricao.NAO_EXISTE) {
      return {
        bg: { base: 'amber.50', _dark: 'amber.950/60' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        border: { base: 'amber.200', _dark: 'amber.800' },
        strip: 'amber.400',
      };
    }
    return {
      bg: { base: 'emerald.50', _dark: 'emerald.950/50' },
      color: { base: 'emerald.700', _dark: 'emerald.300' },
      border: { base: 'emerald.200', _dark: 'emerald.800' },
      strip: 'emerald.500',
    };
  };

  const temFiltrosAvancados = Boolean(filtroCpf || filtroEnfermariaId || filtroStatus);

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
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={3.5} color="fg.primary">

        {/* BARRA DE COMANDO CLÍNICO (COMPACTA + KPIS INTERATIVOS) */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          px={{ base: 4, sm: 5 }}
          py={3.5}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', xl: 'row' }}
            align={{ xl: 'center' }}
            justify="space-between"
            gap={3}
          >
            {/* Identidade + KPIs Clicáveis */}
            <Flex flexWrap="wrap" align="center" gap={3}>
              <Flex align="center" gap={3}>
                <Flex
                  w={10}
                  h={10}
                  rounded="xl"
                  bg={{ base: 'blue.600', _dark: 'blue.500' }}
                  color="white"
                  align="center"
                  justify="center"
                  flexShrink={0}
                  shadow="xs"
                >
                  <Icon icon="medical-icon:i-inpatient" width={20} height={20} />
                </Flex>
                <Box>
                  <Heading as="h1" fontSize="lg" fontWeight="bold" letterSpacing="tight" color="fg.primary" lineHeight={1.2}>
                    Central de Assistência — Internos
                  </Heading>
                  <Text fontSize="xs" color="fg.muted">
                    Estação clínica em tempo real · {totalRegistros} {totalRegistros === 1 ? 'paciente' : 'pacientes'}
                  </Text>
                </Box>
              </Flex>

              {/* Chips KPI Interativos */}
              {!loading && (
                <Flex flexWrap="wrap" align="center" gap={1.5} fontVariantNumeric="tabular-nums">
                  {[
                    {
                      chave: 'TODOS' as const,
                      label: 'Todos',
                      valor: internacoes.length,
                      icone: 'lucide:users',
                      palette: 'blue' as const,
                    },
                    {
                      chave: 'VENCIDA' as const,
                      label: 'Presc. Vencida',
                      valor: resumoLista.vencidas,
                      icone: 'lucide:alert-circle',
                      palette: 'red' as const,
                    },
                    {
                      chave: 'SEM_PRESCRICAO' as const,
                      label: 'Sem Presc.',
                      valor: resumoLista.semPrescricao,
                      icone: 'lucide:clock',
                      palette: 'amber' as const,
                    },
                    {
                      chave: 'ALERGICO' as const,
                      label: 'Alérgicos',
                      valor: resumoLista.alergicos,
                      icone: 'lucide:shield-alert',
                      palette: 'red' as const,
                    },
                  ].map((chip) => {
                    const ativo = filtroClinicoRapido === chip.chave;
                    return (
                      <chakra.button
                        key={chip.chave}
                        type="button"
                        onClick={() =>
                          setFiltroClinicoRapido((prev) => (prev === chip.chave ? 'TODOS' : chip.chave))
                        }
                        aria-pressed={ativo}
                        display="inline-flex"
                        alignItems="center"
                        gap={1.5}
                        px={2.5}
                        py={1.5}
                        rounded="full"
                        borderWidth="1px"
                        fontSize="xs"
                        fontWeight="semibold"
                        cursor="pointer"
                        transition="background-color 0.15s, border-color 0.15s"
                        bg={
                          ativo
                            ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` }
                            : 'bg.subtle'
                        }
                        borderColor={
                          ativo
                            ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` }
                            : 'border.subtle'
                        }
                        color={ativo ? 'white' : 'fg.secondary'}
                        _hover={ativo ? undefined : { bg: 'bg.muted' }}
                        _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '2px' }}
                      >
                        <Icon icon={chip.icone} width={13} height={13} />
                        <Text as="span">{chip.label}</Text>
                        <Badge
                          rounded="full"
                          px={1.5}
                          py={0}
                          fontSize="2xs"
                          fontWeight="bold"
                          bg={ativo ? 'whiteAlpha.300' : 'bg.surface'}
                          color={ativo ? 'white' : 'fg.primary'}
                        >
                          {chip.valor}
                        </Badge>
                      </chakra.button>
                    );
                  })}
                </Flex>
              )}
            </Flex>

            {/* Ações da Barra Superior */}
            <HStack gap={2} flexShrink={0} flexWrap="wrap">
              {totalInterConsultasPendentes > 0 && (
                <Can permission='inter_consulta:parecer'>
                  <Button
                    type="button"
                    onClick={() => setIsInterConsultasPendentesOpen(true)}
                    variant="subtle"
                    colorPalette="amber"
                    size="sm"
                    rounded="xl"
                    px={3}
                    h="36px"
                    fontSize="xs"
                    fontWeight="semibold"
                    borderWidth="1px"
                    borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                  >
                    <Icon icon="lucide:bell-ring" width={15} height={15} />
                    {totalInterConsultasPendentes} parecer{totalInterConsultasPendentes > 1 ? 'es' : ''}
                  </Button>
                </Can>
              )}

              <Button
                type="button"
                variant={showAdvancedFilters || temFiltrosAvancados ? 'subtle' : 'outline'}
                colorPalette={showAdvancedFilters || temFiltrosAvancados ? 'blue' : 'slate'}
                size="sm"
                h="36px"
                px={3}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                gap={1.5}
                onClick={() => setShowAdvancedFilters((v) => !v)}
              >
                <Icon icon="lucide:sliders-horizontal" width={14} height={14} />
                Filtros
                {temFiltrosAvancados && (
                  <Box w={2} h={2} rounded="full" bg="blue.500" />
                )}
              </Button>
            </HStack>
          </Flex>

          {/* GAVETA DE FILTROS AVANÇADOS (OCULTA POR PADRÃO PARA MAXIMIZAR ÁREA CLÍNICA) */}
          {showAdvancedFilters && (
            <chakra.form
              onSubmit={(e) => {
                handleBusca(e);
                setShowMobileFilters(false);
              }}
              display="grid"
              mt={3.5}
              pt={3.5}
              borderTopWidth="1px"
              borderColor="border.subtle"
              gridTemplateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
              gap={3}
              alignItems="end"
            >
              <GridItem colSpan={{ base: 1, lg: 4 }}>
                <chakra.label htmlFor="filtro-cpf-internacao" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  CPF do Paciente
                </chakra.label>
                <Box position="relative">
                  <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                    <Icon icon="lucide:search" width={15} height={15} />
                  </Box>
                  <Input
                    id="filtro-cpf-internacao"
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
                    _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '1px' }}
                  />
                </Box>
              </GridItem>

              <GridItem colSpan={{ base: 1, lg: 3 }}>
                <chakra.label htmlFor="filtro-enfermaria-internacao" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Enfermaria
                </chakra.label>
                <Box position="relative">
                  <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                    <Icon icon="lucide:building-2" width={15} height={15} />
                  </Box>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: '', label: "Todas Enfermarias" }, ...enfermarias.map((enf) => ({ value: String(enf.id), label: String(enf.nome) }))] });
                    return (
                      <Select.Root ids={{ trigger: 'filtro-enfermaria-internacao' }} collection={_col1} value={[String((filtroEnfermariaId) ?? '')]} onValueChange={(details) => setFiltroEnfermariaId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger w="full" pl={10} pr={8} fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle">
                            <Select.ValueText placeholder="Todas Enfermarias" truncate />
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
              </GridItem>

              <GridItem colSpan={{ base: 1, lg: 3 }}>
                <chakra.label htmlFor="filtro-status-internacao" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Status da Internação
                </chakra.label>
                <Box position="relative">
                  <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                    <Icon icon="lucide:activity" width={15} height={15} />
                  </Box>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Todos Status" }, { value: String(StatusInternacao.ATIVA), label: "Ativa" }, { value: String(StatusInternacao.ALTA), label: "Alta" }, { value: String(StatusInternacao.OBITO), label: "Óbito" }] });
                    return (
                      <Select.Root ids={{ trigger: 'filtro-status-internacao' }} collection={_col2} value={[String((filtroStatus) ?? '')]} onValueChange={(details) => setFiltroStatus((details.value[0] ?? '') as StatusInternacao | '')} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger w="full" pl={10} pr={8} fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle">
                            <Select.ValueText placeholder="Todos Status" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col2.items.map((item) => (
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
              </GridItem>

              <GridItem colSpan={{ base: 1, lg: 2 }}>
                <Flex align="center" gap={2}>
                  <Button
                    type="submit"
                    flex={1}
                    size="sm"
                    h="40px"
                    colorPalette="blue"
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    <Icon icon="lucide:check" width={15} height={15} />
                    Aplicar
                  </Button>
                  <IconButton
                    type="button"
                    onClick={() => {
                      limparFiltros();
                      setBuscaRapida('');
                      setFiltroClinicoRapido('TODOS');
                    }}
                    variant="subtle"
                    colorPalette="slate"
                    size="sm"
                    h="40px"
                    w="40px"
                    rounded="xl"
                    title="Limpar Filtros"
                    aria-label="Limpar Filtros"
                  >
                    <Icon icon="lucide:rotate-ccw" width={15} height={15} />
                  </IconButton>
                </Flex>
              </GridItem>
            </chakra.form>
          )}
        </Box>

        {/* ÁREA MASTER-DETAIL: MAPA DE LEITOS + ESTAÇÃO CLÍNICA */}
        <Flex flex={1} minH={0} direction={{ base: 'column', lg: 'row' }} gap={3.5}>

          {/* LADO ESQUERDO: MAPA DE LEITOS / PACIENTES */}
          <Flex
            w={{ base: 'full', lg: '400px', xl: '440px' }}
            flexShrink={0}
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
            {/* Busca Instantânea no Mapa de Leitos */}
            <Box px={3.5} py={3} bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
              <Box position="relative">
                <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                  <Icon icon="lucide:search" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  value={buscaRapida}
                  onChange={(e) => setBuscaRapida(e.target.value)}
                  placeholder="Busca rápida por nome, leito ou setor..."
                  size="sm"
                  h="36px"
                  pl={9}
                  pr={buscaRapida ? 8 : 3}
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  fontSize="xs"
                  _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '1px' }}
                />
                {buscaRapida && (
                  <chakra.button
                    type="button"
                    aria-label="Limpar busca rápida"
                    onClick={() => setBuscaRapida('')}
                    position="absolute"
                    right={2.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color="fg.muted"
                    cursor="pointer"
                    _hover={{ color: 'fg.primary' }}
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                  </chakra.button>
                )}
              </Box>
            </Box>

            {/* Cards de Leito / Paciente */}
            <Box flex={1} overflowY="auto" p={2.5}>
              {loading ? (
                <Stack gap={2.5}>
                  <CardSkeleton /><CardSkeleton /><CardSkeleton />
                </Stack>
              ) : internacoesVisiveis.length === 0 ? (
                <Flex h="full" align="center" justify="center" p={6}>
                  <EmptyState
                    title="Nenhum paciente encontrado"
                    description="Ajuste a busca rápida ou os filtros clínicos para visualizar os leitos."
                    icon={<Icon icon="lucide:bed-double" width={28} height={28} />}
                  />
                </Flex>
              ) : (
                <Stack gap={2}>
                  {internacoesVisiveis.map((int) => {
                    const isSelected = internacaoSelecionada?.id === int.id;
                    const corLeito = getCorUrgenciaLeito(int);
                    return (
                      <chakra.button
                        type="button"
                        key={int.id}
                        onClick={() => setInternacaoSelecionada(int)}
                        aria-pressed={isSelected}
                        w="full"
                        p={3}
                        rounded="xl"
                        textAlign="left"
                        cursor="pointer"
                        display="flex"
                        alignItems="flex-start"
                        gap={3}
                        borderWidth="1px"
                        borderColor={
                          isSelected
                            ? { base: 'blue.500', _dark: 'blue.400' }
                            : 'border.subtle'
                        }
                        bg={
                          isSelected
                            ? { base: 'blue.50/80', _dark: 'blue.950/40' }
                            : 'bg.surface'
                        }
                        shadow={isSelected ? 'sm' : 'none'}
                        transition="background-color 0.15s, border-color 0.15s, box-shadow 0.15s"
                        _hover={
                          isSelected
                            ? undefined
                            : { bg: 'bg.subtle', borderColor: { base: 'blue.200', _dark: 'blue.800' } }
                        }
                        _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '1px' }}
                      >
                        {/* Bloco Visual do Leito (Leito-First) */}
                        <Flex
                          direction="column"
                          align="center"
                          justify="center"
                          w={14}
                          minH={14}
                          px={1.5}
                          py={1}
                          rounded="xl"
                          flexShrink={0}
                          bg={corLeito.bg}
                          color={corLeito.color}
                          borderWidth="1px"
                          borderColor={corLeito.border}
                          fontVariantNumeric="tabular-nums"
                        >
                          <Text fontSize="9px" fontWeight="bold" letterSpacing="wider" textTransform="uppercase" opacity={0.8}>
                            Leito
                          </Text>
                          <Text fontSize="sm" fontWeight="extrabold" lineHeight={1.1} truncate maxW="full">
                            {int.leito?.numero || 'N/I'}
                          </Text>
                        </Flex>

                        {/* Dados Clínicos do Card */}
                        <Box flex={1} minW={0}>
                          <Flex align="center" justify="space-between" gap={1.5}>
                            <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                              {int.paciente?.nome}
                            </Heading>
                            {typeof int.quant_dias === 'number' && (
                              <Badge
                                rounded="md"
                                px={1.5}
                                py={0}
                                fontSize="2xs"
                                fontWeight="semibold"
                                fontVariantNumeric="tabular-nums"
                                bg="bg.subtle"
                                color="fg.muted"
                                flexShrink={0}
                              >
                                {int.quant_dias}d
                              </Badge>
                            )}
                          </Flex>

                          <Text fontSize="11px" color="fg.muted" truncate mt={0.5}>
                            {int.setor?.nome || 'Sem setor'} · Pront. {int.paciente?.numero_prontuario || 'N/A'}
                          </Text>

                          <Flex flexWrap="wrap" align="center" gap={1} mt={2}>
                            {renderBadgePrescricao(int)}
                            {int.paciente?.possui_alergias && (
                              <Badge
                                colorPalette="red"
                                variant="solid"
                                rounded="full"
                                px={2}
                                py={0.5}
                                fontSize="10px"
                                fontWeight="semibold"
                                display="inline-flex"
                                alignItems="center"
                                gap={1}
                              >
                                <Icon icon="lucide:shield-alert" width={10} height={10} />
                                Alérgico
                              </Badge>
                            )}
                            {!int.laudo_aih_id && (
                              <Badge
                                colorPalette="amber"
                                variant="outline"
                                rounded="full"
                                px={1.5}
                                py={0.5}
                                fontSize="10px"
                                fontWeight="semibold"
                              >
                                AIH
                              </Badge>
                            )}
                            {int.data_alta_medica && int.status === StatusInternacao.ATIVA && (
                              <Badge
                                colorPalette="emerald"
                                variant="outline"
                                rounded="full"
                                px={1.5}
                                py={0.5}
                                fontSize="10px"
                                fontWeight="semibold"
                              >
                                Alta Médica
                              </Badge>
                            )}
                          </Flex>
                        </Box>
                      </chakra.button>
                    );
                  })}
                </Stack>
              )}
            </Box>

            {/* RODAPÉ DE PAGINAÇÃO */}
            {!loading && !erro && (
              <Box
                px={4}
                py={2.5}
                bg="bg.subtle"
                borderTopWidth="1px"
                borderColor="border.subtle"
                flexShrink={0}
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

          {/* LADO DIREITO: ESTAÇÃO CLÍNICA DO PACIENTE (WORKSPACE EM ABAS) */}
          <Flex
            flex={1}
            minW={0}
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
                {/* CABEÇALHO DO PACIENTE + TELEMETRIA RÁPIDA */}
                <Box
                  px={{ base: 4, sm: 6 }}
                  py={4}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  bg="bg.subtle"
                  flexShrink={0}
                >
                  <Flex align="flex-start" justify="space-between" gap={3}>
                    <Flex align="center" gap={3.5} minW={0}>
                      <Flex
                        w={12}
                        h={12}
                        rounded="2xl"
                        bg={{ base: 'blue.600', _dark: 'blue.500' }}
                        color="white"
                        align="center"
                        justify="center"
                        fontWeight="bold"
                        fontSize="sm"
                        flexShrink={0}
                        shadow="xs"
                      >
                        {obterIniciais(internacaoSelecionada.paciente?.nome)}
                      </Flex>
                      <Box minW={0}>
                        <Flex flexWrap="wrap" align="center" gap={2}>
                          <Heading as="h2" fontSize="lg" fontWeight="bold" letterSpacing="tight" color="fg.primary" truncate>
                            {internacaoSelecionada.paciente?.nome}
                          </Heading>
                          {renderBadgeStatus(internacaoSelecionada.status)}
                          {internacaoSelecionada.data_alta_medica && internacaoSelecionada.status === StatusInternacao.ATIVA && (
                            <Badge colorPalette="emerald" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                              Alta Médica Registrada
                            </Badge>
                          )}
                        </Flex>
                        <Flex flexWrap="wrap" align="center" gap={3} mt={1} fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">
                          <HStack gap={1}>
                            <Icon icon="lucide:hash" width={12} height={12} />
                            <Text>Ficha {internacaoSelecionada.num_ficha || internacaoSelecionada.id}</Text>
                          </HStack>
                          <HStack gap={1}>
                            <Icon icon="lucide:folder-heart" width={12} height={12} />
                            <Text>Prontuário {internacaoSelecionada.paciente?.numero_prontuario || 'N/I'}</Text>
                          </HStack>
                          <HStack gap={1} color={{ base: 'blue.700', _dark: 'blue.300' }} fontWeight="semibold">
                            <Icon icon="lucide:bed-double" width={13} height={13} />
                            <Text>
                              {internacaoSelecionada.setor?.nome || 'Sem setor'} · Leito {internacaoSelecionada.leito?.numero || 'N/I'}
                            </Text>
                          </HStack>
                        </Flex>
                      </Box>
                    </Flex>

                    <HStack gap={2} flexShrink={0}>
                      {loadingInternacao && <Spinner size="xs" color="blue.600" />}
                      <Button
                        type="button"
                        display={{ base: 'inline-flex', lg: 'none' }}
                        onClick={() => setInternacaoSelecionada(null)}
                        variant="outline"
                        size="sm"
                        minH="40px"
                        px={3}
                        rounded="xl"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.secondary"
                        fontSize="xs"
                        fontWeight="semibold"
                        gap={1.5}
                      >
                        <Icon icon="lucide:arrow-left" width={15} height={15} />
                        Leitos
                      </Button>
                      <IconButton
                        type="button"
                        display={{ base: 'none', lg: 'inline-flex' }}
                        onClick={() => setInternacaoSelecionada(null)}
                        aria-label="Fechar estação clínica"
                        variant="outline"
                        size="sm"
                        w={9}
                        h={9}
                        rounded="xl"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.muted"
                        _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
                      >
                        <Icon icon="lucide:x" width={16} height={16} />
                      </IconButton>
                    </HStack>
                  </Flex>

                  {/* Faixa de Telemetria Clínica (3 Cards) */}
                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={2.5} mt={4} fontVariantNumeric="tabular-nums">
                    <Box p={3} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
                      <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Admissão</Text>
                      <Text fontSize="sm" fontWeight="bold" color="fg.primary" mt={0.5}>
                        {new Date(internacaoSelecionada.data_internacao).toLocaleDateString('pt-BR')}
                      </Text>
                    </Box>

                    <Box p={3} rounded="xl" bg="bg.surface" borderWidth="1px" borderColor="border.subtle">
                      <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Tempo de Permanência</Text>
                      <Text fontSize="sm" fontWeight="bold" color={{ base: 'blue.600', _dark: 'blue.400' }} mt={0.5}>
                        {internacaoSelecionada.quant_dias ?? 0} {internacaoSelecionada.quant_dias === 1 ? 'dia internado' : 'dias internado'}
                      </Text>
                    </Box>

                    <chakra.button
                      type="button"
                      onClick={async () => {
                        const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                        if (completa) {
                          setInternacaoSelecionada(completa);
                          setIsPrescricoesModalOpen(true);
                        }
                      }}
                      p={3}
                      rounded="xl"
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      textAlign="left"
                      cursor="pointer"
                      transition="border-color 0.15s, background-color 0.15s"
                      _hover={{ borderColor: { base: 'blue.400', _dark: 'blue.600' }, bg: 'bg.subtle' }}
                      _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '2px' }}
                    >
                      <Flex align="center" justify="space-between" gap={1}>
                        <Text fontSize="11px" fontWeight="semibold" color="fg.muted">Prescrição Atual</Text>
                        <Icon icon="lucide:external-link" width={12} height={12} />
                      </Flex>
                      <Box mt={1}>
                        {internacaoSelecionada.status !== StatusInternacao.ATIVA ? (
                          <Text fontSize="xs" fontWeight="semibold" color="fg.muted">Encerrada</Text>
                        ) : (
                          renderBadgePrescricao(internacaoSelecionada)
                        )}
                      </Box>
                    </chakra.button>
                  </Grid>

                  {/* Alerta de Alergias (Fixo no Topo quando presente) */}
                  {internacaoSelecionada.paciente?.possui_alergias && (
                    <Flex
                      mt={3}
                      p={3}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={{ base: 'red.300', _dark: 'red.700' }}
                      bg={{ base: 'red.50', _dark: 'red.950/40' }}
                      align="flex-start"
                      gap={2.5}
                    >
                      <Box color={{ base: 'red.600', _dark: 'red.400' }} mt={0.5} flexShrink={0}>
                        <Icon icon="lucide:shield-alert" width={18} height={18} />
                      </Box>
                      <Box flex={1} minW={0}>
                        <Text fontSize="xs" fontWeight="bold" color={{ base: 'red.900', _dark: 'red.200' }}>
                          Alerta de Alergia Ativa ({internacaoSelecionada.paciente.alergias_ativas?.length || 1})
                        </Text>
                        <Flex flexWrap="wrap" gap={1.5} mt={1}>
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
                            >
                              {alergia.descricao} ({alergia.gravidade})
                              {alergia.reacao ? ` — ${alergia.reacao}` : ''}
                            </Badge>
                          ))}
                        </Flex>
                      </Box>
                    </Flex>
                  )}

                  {/* NAVEGAÇÃO SEGMENTADA DA ESTAÇÃO CLÍNICA */}
                  <Grid
                    role="tablist"
                    aria-label="Áreas clínicas da internação"
                    templateColumns="repeat(3, 1fr)"
                    gap={1.5}
                    mt={4}
                    p={1}
                    rounded="xl"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    {[
                      { chave: 'conduta' as const, label: 'Conduta & Prescrição', icone: 'lucide:stethoscope' },
                      { chave: 'enfermagem' as const, label: 'Enfermagem & Escalas', icone: 'lucide:heart-pulse' },
                      { chave: 'gestao' as const, label: 'Leito & Documentos', icone: 'lucide:folder-kanban' },
                    ].map((tab) => {
                      const ativa = abaClinica === tab.chave;
                      return (
                        <chakra.button
                          key={tab.chave}
                          type="button"
                          role="tab"
                          aria-selected={ativa}
                          onClick={() => setAbaClinica(tab.chave)}
                          minH="40px"
                          px={3}
                          py={2}
                          rounded="lg"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          gap={2}
                          fontSize="xs"
                          fontWeight="bold"
                          cursor="pointer"
                          transition="background-color 0.15s, color 0.15s"
                          bg={ativa ? { base: 'blue.600', _dark: 'blue.500' } : 'transparent'}
                          color={ativa ? 'white' : 'fg.secondary'}
                          _hover={ativa ? undefined : { bg: 'bg.subtle', color: 'fg.primary' }}
                          _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '1px' }}
                        >
                          <Icon icon={tab.icone} width={15} height={15} />
                          <Text as="span" truncate>{tab.label}</Text>
                        </chakra.button>
                      );
                    })}
                  </Grid>
                </Box>

                {/* CONTEÚDO DA ABA SELECIONADA */}
                <Box flex={1} overflowY="auto" p={{ base: 4, sm: 6 }}>
                  {abaClinica === 'conduta' && (
                    <Stack gap={4}>
                      <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                        <Can permission='prescricao:pagina'>
                          <ActionButton
                            icon={<Icon icon="lucide:file-pen-line" width={20} height={20} />}
                            label="Prescrições Médicas"
                            description="Visualizar vigência, criar ou renovar prescrição"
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
                            label="Evoluções Clínicas"
                            description="Acompanhar e registrar evoluções multiprofissionais"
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
                              icon={<Icon icon="lucide:plus-circle" width={20} height={20} />}
                              label="Prescrição Extra"
                              description="Adicionar conduta complementar à prescrição vigente"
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
                            description="Solicitações e pareceres de outras especialidades"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setIsInterConsultasInternacaoOpen(true);
                              }
                            }}
                            color="sky"
                          />
                        </Can>

                        {totalInterConsultasPendentes > 0 && (
                          <Can permission='inter_consulta:listar'>
                            <Can permission='inter_consulta:parecer'>
                              <ActionButton
                                icon={<Icon icon="lucide:bell-ring" width={20} height={20} />}
                                label="Inter-Consultas Pendentes"
                                description={`${totalInterConsultasPendentes} solicitação(ões) aguardando seu parecer`}
                                onClick={() => setIsInterConsultasPendentesOpen(true)}
                                color="amber"
                              />
                            </Can>
                          </Can>
                        )}
                      </Grid>
                    </Stack>
                  )}

                  {abaClinica === 'enfermagem' && (
                    <Stack gap={5}>
                      <Can permissions={['sinal_vital:pagina', 'balanco_hidrico:pagina']}>
                        <Stack gap={2.5}>
                          <Text fontSize="xs" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="wider">
                            Monitorização Contínua
                          </Text>
                          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                            <Can permission="sinal_vital:pagina">
                              <ActionButton
                                icon={<Icon icon="lucide:heart-pulse" width={20} height={20} />}
                                label="Sinais Vitais"
                                description="PA, FC, FR, SpO₂, temperatura e dor"
                                onClick={() => setIsSinaisVitaisOpen(true)}
                                color="sky"
                              />
                            </Can>
                            <Can permission="balanco_hidrico:pagina">
                              <ActionButton
                                icon={<Icon icon="lucide:droplets" width={20} height={20} />}
                                label="Balanço Hídrico"
                                description="Controle de ganhos e perdas hídricas"
                                onClick={() => setIsBalancoHidricoOpen(true)}
                                color="sky"
                              />
                            </Can>
                          </Grid>
                        </Stack>
                      </Can>

                      <Can permission="escala_assistencial:pagina">
                        <Stack gap={2.5}>
                          <Flex align="center" justify="space-between">
                            <Text fontSize="xs" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="wider">
                              Escalas Assistenciais (Acesso Direto)
                            </Text>
                            <Badge rounded="full" px={2} py={0.5} fontSize="2xs" bg="bg.subtle" color="fg.muted">
                              4 protocolos
                            </Badge>
                          </Flex>
                          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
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
                              description="Risco de lesão por pressão (LPP)"
                              onClick={() => setEscalaAssistencialAberta('braden')}
                              color="amber"
                            />
                            <ActionButton
                              icon={<Icon icon="lucide:activity" width={20} height={20} />}
                              label="Escala NEWS"
                              description="Escore de alerta precoce clínico"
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
                        </Stack>
                      </Can>
                    </Stack>
                  )}

                  {abaClinica === 'gestao' && (
                    <Stack gap={5}>
                      <Stack gap={2.5}>
                        <Text fontSize="xs" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="wider">
                          Documentação Hospitalar
                        </Text>
                        <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                          <ActionButton
                            icon={<Icon icon="lucide:eye" width={20} height={20} />}
                            label="Informações da Internação"
                            description="Dados completos, histórico de saúde e alergias"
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
                            label="Ficha + Termo de Internação"
                            description="Imprimir ficha hospitalar e termo de responsabilidade"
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
                        </Grid>
                      </Stack>

                      <Stack gap={2.5}>
                        <Text fontSize="xs" fontWeight="bold" color="fg.muted" textTransform="uppercase" letterSpacing="wider">
                          Movimentação & Desfecho
                        </Text>
                        <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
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
                                  icon={<Icon icon={internacaoSelecionada.data_alta_medica ? 'lucide:file-check' : 'lucide:user-check'} width={20} height={20} />}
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
                      </Stack>
                    </Stack>
                  )}
                </Box>

                {/* BARRA DE ATALHOS RÁPIDOS FIXA NO RODAPÉ DA ESTAÇÃO */}
                <Flex
                  px={{ base: 4, sm: 6 }}
                  py={3}
                  bg="bg.subtle"
                  borderTopWidth="1px"
                  borderColor="border.subtle"
                  align="center"
                  justify="space-between"
                  gap={2}
                  flexWrap="wrap"
                  flexShrink={0}
                >
                  <Text fontSize="11px" fontWeight="semibold" color="fg.muted">
                    Atalhos rápidos:
                  </Text>
                  <HStack gap={2} flexWrap="wrap">
                    <Can permission='prescricao:pagina'>
                      <Button
                        type="button"
                        size="xs"
                        colorPalette="blue"
                        variant="subtle"
                        rounded="lg"
                        gap={1.5}
                        onClick={async () => {
                          const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                          if (completa) {
                            setInternacaoSelecionada(completa);
                            setIsPrescricoesModalOpen(true);
                          }
                        }}
                      >
                        <Icon icon="lucide:file-pen-line" width={13} height={13} />
                        Prescrições
                      </Button>
                    </Can>
                    <Can permission='evolucao:ler'>
                      <Button
                        type="button"
                        size="xs"
                        colorPalette="blue"
                        variant="subtle"
                        rounded="lg"
                        gap={1.5}
                        onClick={async () => {
                          const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                          if (completa) {
                            setInternacaoSelecionada(completa);
                            setIsEvolucoesModalOpen(true);
                          }
                        }}
                      >
                        <Icon icon="lucide:clipboard-list" width={13} height={13} />
                        Evoluções
                      </Button>
                    </Can>
                    <Can permission='sinal_vital:pagina'>
                      <Button
                        type="button"
                        size="xs"
                        colorPalette="sky"
                        variant="subtle"
                        rounded="lg"
                        gap={1.5}
                        onClick={() => setIsSinaisVitaisOpen(true)}
                      >
                        <Icon icon="lucide:heart-pulse" width={13} height={13} />
                        Sinais Vitais
                      </Button>
                    </Can>
                  </HStack>
                </Flex>
              </>
            ) : (
              /* RESUMO DO PLANTÃO (EMPTY STATE INTELIGENTE) */
              <Flex h="full" direction="column" align="center" justify="center" p={{ base: 6, sm: 10 }}>
                <Stack maxW="lg" w="full" gap={6} align="center" textAlign="center">
                  <Flex
                    w={16}
                    h={16}
                    bg={{ base: 'blue.50', _dark: 'blue.950/50' }}
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                    rounded="2xl"
                    align="center"
                    justify="center"
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                  >
                    <Icon icon="lucide:stethoscope" width={30} height={30} />
                  </Flex>

                  <Box>
                    <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary">
                      Resumo do Plantão
                    </Heading>
                    <Text fontSize="xs" color="fg.muted" mt={1}>
                      Selecione um leito à esquerda para abrir a estação clínica completa ou clique em um indicador abaixo para filtrar a fila.
                    </Text>
                  </Box>

                  <Grid templateColumns="repeat(2, 1fr)" gap={3} w="full" fontVariantNumeric="tabular-nums">
                    {[
                      {
                        label: 'Prescrições Vencidas',
                        valor: resumoLista.vencidas,
                        icone: 'lucide:alert-circle',
                        color: 'red',
                        filtro: 'VENCIDA' as const,
                      },
                      {
                        label: 'Sem Prescrição',
                        valor: resumoLista.semPrescricao,
                        icone: 'lucide:clock',
                        color: 'amber',
                        filtro: 'SEM_PRESCRICAO' as const,
                      },
                      {
                        label: 'Pacientes Alérgicos',
                        valor: resumoLista.alergicos,
                        icone: 'lucide:shield-alert',
                        color: 'red',
                        filtro: 'ALERGICO' as const,
                      },
                      {
                        label: 'AIH Pendentes',
                        valor: resumoLista.aihPendente,
                        icone: 'lucide:file-warning',
                        color: 'amber',
                        filtro: 'AIH_PENDENTE' as const,
                      },
                    ].map((card) => (
                      <chakra.button
                        key={card.label}
                        type="button"
                        onClick={() => setFiltroClinicoRapido(card.filtro)}
                        p={4}
                        rounded="2xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        textAlign="left"
                        cursor="pointer"
                        transition="border-color 0.15s, background-color 0.15s"
                        _hover={{ bg: 'bg.surface', borderColor: { base: 'blue.300', _dark: 'blue.700' } }}
                        _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '2px' }}
                      >
                        <Flex align="center" justify="space-between" mb={2}>
                          <Box color={`${card.color}.500`}>
                            <Icon icon={card.icone} width={18} height={18} />
                          </Box>
                          <Text fontSize="xl" fontWeight="extrabold" color="fg.primary">
                            {card.valor}
                          </Text>
                        </Flex>
                        <Text fontSize="xs" fontWeight="semibold" color="fg.secondary">
                          {card.label}
                        </Text>
                      </chakra.button>
                    ))}
                  </Grid>
                </Stack>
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
        minH="44px"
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
        _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '-2px' }}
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
      minH="44px"
      display="flex"
      alignItems="flex-start"
      gap={3}
      p={3.5}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      transition="background-color 0.15s, border-color 0.15s, box-shadow 0.15s"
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
      _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '2px' }}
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
