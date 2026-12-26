'use client';

import { internacaoService } from '@/services/internacaoService';
import toast from 'react-hot-toast';
import { acessosResumoEnfermagem, permissaoResumoEnfermagem, permissaoEscala, permissoesAcessoEscalas } from '@/config/permissoesEscalas';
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
const ResumoEnfermagemModal = dynamic(() => import('@/components/internacao/ResumoEnfermagemModal').then(m => m.ResumoEnfermagemModal));
const CancelarAltaMedicaModal = dynamic(() => import('@/components/internacao/CancelarAltaMedicaModal').then(m => m.CancelarAltaMedicaModal));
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
  const [resumoEnfermagemAberto, setResumoEnfermagemAberto] = useState(false);
  const [cancelarAltaMedica, setCancelarAltaMedica] = useState<Internacao | null>(null);
  const [tipoEvolucao, setTipoEvolucao] = useState<'ENFERMAGEM' | undefined>();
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

  const { user, hasPermissions } = useAuth();
  const podeConsultarResumoEnfermagem = hasPermissions([permissaoResumoEnfermagem], true) && acessosResumoEnfermagem.some((permissoes) => hasPermissions(permissoes, true));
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
          rounded="sm"
          px={2}
          py={0.5}
          fontFamily="mono"
          fontSize="10px"
          fontWeight="700"
          letterSpacing="0.04em"
          textTransform="uppercase"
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
          colorPalette="rose"
          variant="subtle"
          rounded="sm"
          px={2}
          py={0.5}
          fontFamily="mono"
          fontSize="10px"
          fontWeight="700"
          letterSpacing="0.04em"
          textTransform="uppercase"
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
        rounded="sm"
        px={2}
        py={0.5}
        fontFamily="mono"
        fontSize="10px"
        fontWeight="700"
        letterSpacing="0.04em"
        textTransform="uppercase"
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
        bg: 'bg.subtle',
        color: 'fg.muted',
        border: 'border.subtle',
        strip: 'border.strong',
      };
    }
    if (int.status_prescricao === StatusPrescricao.VENCIDA) {
      return {
        bg: { base: 'rose.50', _dark: 'rose.950/60' },
        color: { base: 'rose.700', _dark: 'rose.300' },
        border: { base: 'rose.200', _dark: 'rose.800' },
        strip: 'rose.500',
      };
    }
    if (int.status_prescricao === StatusPrescricao.NAO_EXISTE) {
      return {
        bg: { base: 'amber.50', _dark: 'amber.950/60' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        border: { base: 'amber.200', _dark: 'amber.800' },
        strip: 'amber.500',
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
      [StatusInternacao.ATIVA]: 'brand',
      [StatusInternacao.ALTA]: 'emerald',
      [StatusInternacao.OBITO]: 'gray',
    };

    return (
      <Badge
        colorPalette={palette[status] || 'gray'}
        variant="subtle"
        rounded="sm"
        px={2}
        py={0.5}
        fontFamily="mono"
        fontSize="10px"
        fontWeight="700"
        letterSpacing="0.06em"
        textTransform="uppercase"
      >
        {status}
      </Badge>
    );
  };

  return (
    <ProtectedRoute permission='internacao:pagina'>
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={3.5}
        color="fg.primary"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >

        {/* BARRA DE COMANDO CLÍNICO EDITORIAL */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          rounded="md"
          px={{ base: 4, sm: 5 }}
          py={3.5}
          shadow="2xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', xl: 'row' }}
            align={{ xl: 'center' }}
            justify="space-between"
            gap={3}
          >
            {/* Identidade + KPIs Clicáveis */}
            <Flex flexWrap="wrap" align="center" gap={4}>
              <Box>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb={0.5}
                >
                  INTERNAÇÃO HOSPITALAR • ESTAÇÃO CLÍNICA
                </Text>
                <Heading
                  as="h1"
                  fontSize={{ base: 'lg', sm: 'xl' }}
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  lineHeight={1.15}
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Central de Assistência — Internos
                </Heading>
                <Text fontSize="12px" color="fg.muted" mt={0.5} fontVariantNumeric="tabular-nums">
                  Estação clínica em tempo real · {totalRegistros} {totalRegistros === 1 ? 'paciente' : 'pacientes'}
                </Text>
              </Box>

              {/* Chips KPI Interativos */}
              {!loading && (
                <Flex flexWrap="wrap" align="center" gap={1.5} fontVariantNumeric="tabular-nums">
                  {[
                    {
                      chave: 'TODOS' as const,
                      label: 'Todos',
                      valor: internacoes.length,
                      icone: 'lucide:users',
                      palette: 'brand' as const,
                    },
                    {
                      chave: 'VENCIDA' as const,
                      label: 'Presc. Vencida',
                      valor: resumoLista.vencidas,
                      icone: 'lucide:alert-circle',
                      palette: 'rose' as const,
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
                      palette: 'rose' as const,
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
                        rounded="sm"
                        borderWidth="1px"
                        fontFamily="mono"
                        fontSize="11px"
                        fontWeight="700"
                        letterSpacing="0.04em"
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
                        _hover={ativo ? undefined : { bg: 'bg.surface', borderColor: 'border.strong', color: 'fg.primary' }}
                        _focusVisible={{ outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '2px' }}
                      >
                        <Icon icon={chip.icone} width={12} height={12} />
                        <Text as="span">{chip.label}</Text>
                        <Badge
                          rounded="sm"
                          px={1.5}
                          py={0}
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          fontSize="10px"
                          fontWeight="700"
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
                    rounded="sm"
                    px={3}
                    h="36px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="11px"
                    fontWeight="700"
                    borderWidth="1px"
                    borderColor={{ base: 'amber.300', _dark: 'amber.700' }}
                    cursor="pointer"
                  >
                    <Icon icon="lucide:bell-ring" width={14} height={14} />
                    {totalInterConsultasPendentes} parecer{totalInterConsultasPendentes > 1 ? 'es' : ''}
                  </Button>
                </Can>
              )}

              <Button
                type="button"
                variant={showAdvancedFilters || temFiltrosAvancados ? 'subtle' : 'outline'}
                colorPalette={showAdvancedFilters || temFiltrosAvancados ? 'brand' : 'gray'}
                size="sm"
                h="36px"
                px={3}
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                borderColor={showAdvancedFilters || temFiltrosAvancados ? { base: 'brand.300', _dark: 'brand.700' } : 'border.subtle'}
                cursor="pointer"
                gap={1.5}
                onClick={() => setShowAdvancedFilters((v) => !v)}
              >
                <Icon icon="lucide:sliders-horizontal" width={14} height={14} />
                Filtros
                {temFiltrosAvancados && (
                  <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} />
                )}
              </Button>
            </HStack>
          </Flex>

          {/* GAVETA DE FILTROS AVANÇADOS */}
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
                <chakra.label
                  htmlFor="filtro-cpf-internacao"
                  display="block"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  CPF do Paciente
                </chakra.label>
                <Box position="relative">
                  <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                    <Icon icon="lucide:search" width={14} height={14} />
                  </Box>
                  <Input
                    id="filtro-cpf-internacao"
                    type="text"
                    placeholder="000.000.000-00"
                    value={filtroCpf}
                    onChange={(e) => setFiltroCpf(maskCPF(e.target.value))}
                    w="full"
                    h="38px"
                    pl={9}
                    pr={3}
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="13px"
                    rounded="sm"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    _focus={{ borderColor: 'brand.600', outline: 'none' }}
                  />
                </Box>
              </GridItem>

              <GridItem colSpan={{ base: 1, lg: 3 }}>
                <chakra.label
                  htmlFor="filtro-enfermaria-internacao"
                  display="block"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Enfermaria
                </chakra.label>
                <Box position="relative">
                  <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                    <Icon icon="lucide:building-2" width={14} height={14} />
                  </Box>
                  {(() => {
                    const _col1 = createListCollection({ items: [{ value: '', label: "Todas Enfermarias" }, ...enfermarias.map((enf) => ({ value: String(enf.id), label: String(enf.nome) }))] });
                    return (
                      <Select.Root ids={{ trigger: 'filtro-enfermaria-internacao' }} collection={_col1} value={[String((filtroEnfermariaId) ?? '')]} onValueChange={(details) => setFiltroEnfermariaId((details.value[0] ?? ''))} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger w="full" h="38px" pl={9} pr={8} fontSize="13px" rounded="sm" borderColor="border.subtle" bg="bg.surface">
                            <Select.ValueText placeholder="Todas Enfermarias" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col1.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                <chakra.label
                  htmlFor="filtro-status-internacao"
                  display="block"
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                  mb={1.5}
                >
                  Status da Internação
                </chakra.label>
                <Box position="relative">
                  <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                    <Icon icon="lucide:activity" width={14} height={14} />
                  </Box>
                  {(() => {
                    const _col2 = createListCollection({ items: [{ value: '', label: "Todos Status" }, { value: String(StatusInternacao.ATIVA), label: "Ativa" }, { value: String(StatusInternacao.ALTA), label: "Alta" }, { value: String(StatusInternacao.OBITO), label: "Óbito" }] });
                    return (
                      <Select.Root ids={{ trigger: 'filtro-status-internacao' }} collection={_col2} value={[String((filtroStatus) ?? '')]} onValueChange={(details) => setFiltroStatus((details.value[0] ?? '') as StatusInternacao | '')} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger w="full" h="38px" pl={9} pr={8} fontSize="13px" rounded="sm" borderColor="border.subtle" bg="bg.surface">
                            <Select.ValueText placeholder="Todos Status" truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                              {_col2.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="13px" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                    h="38px"
                    colorPalette="brand"
                    bg="brand.600"
                    _hover={{ bg: 'brand.700' }}
                    color="white"
                    rounded="sm"
                    fontSize="12px"
                    fontWeight="600"
                    cursor="pointer"
                  >
                    <Icon icon="lucide:check" width={14} height={14} />
                    Aplicar
                  </Button>
                  <IconButton
                    type="button"
                    onClick={() => {
                      limparFiltros();
                      setBuscaRapida('');
                      setFiltroClinicoRapido('TODOS');
                    }}
                    variant="outline"
                    bg="bg.surface"
                    borderColor="border.subtle"
                    color="fg.secondary"
                    _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                    size="sm"
                    h="38px"
                    w="38px"
                    rounded="sm"
                    cursor="pointer"
                    title="Limpar Filtros"
                    aria-label="Limpar Filtros"
                  >
                    <Icon icon="lucide:rotate-ccw" width={14} height={14} />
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
            rounded="md"
            shadow="2xs"
            direction="column"
            overflow="hidden"
            display={{ base: internacaoSelecionada ? 'none' : 'flex', lg: 'flex' }}
          >
            {/* Busca Instantânea no Mapa de Leitos */}
            <Box px={3.5} py={3} bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
              <Box position="relative">
                <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                  <Icon icon="lucide:search" width={14} height={14} />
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
                  rounded="sm"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  fontSize="12px"
                  _focus={{ borderColor: 'brand.600', outline: 'none' }}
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
            <Box flex={1} minH={0} overflowY="auto" p={2.5} bg="bg.canvas">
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
                        rounded="sm"
                        textAlign="left"
                        cursor="pointer"
                        display="flex"
                        alignItems="flex-start"
                        gap={3}
                        borderWidth="1px"
                        borderLeftWidth={isSelected ? '3px' : '1px'}
                        borderColor={
                          isSelected
                            ? { base: 'brand.300', _dark: 'brand.700' }
                            : 'border.subtle'
                        }
                        borderLeftColor={
                          isSelected
                            ? { base: 'brand.600', _dark: 'brand.400' }
                            : 'border.subtle'
                        }
                        bg={
                          isSelected
                            ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                            : 'bg.surface'
                        }
                        transition="background-color 0.15s, border-color 0.15s"
                        _hover={
                          isSelected
                            ? undefined
                            : { bg: 'bg.subtle', borderColor: 'border.strong' }
                        }
                        _focusVisible={{ outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '1px' }}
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
                          rounded="sm"
                          flexShrink={0}
                          bg={corLeito.bg}
                          color={corLeito.color}
                          borderWidth="1px"
                          borderColor={corLeito.border}
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                        >
                          <Text fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" opacity={0.85}>
                            Leito
                          </Text>
                          <Text fontSize="13px" fontWeight="700" lineHeight={1.1} truncate maxW="full">
                            {int.leito?.numero || 'N/I'}
                          </Text>
                        </Flex>

                        {/* Dados Clínicos do Card */}
                        <Box flex={1} minW={0}>
                          <Flex align="center" justify="space-between" gap={1.5}>
                            <Heading as="h3" fontSize="13px" fontWeight="700" color="fg.primary" truncate>
                              {int.paciente?.nome}
                            </Heading>
                            {typeof int.quant_dias === 'number' && (
                              <Badge
                                rounded="sm"
                                px={1.5}
                                py={0}
                                fontFamily="mono"
                                fontSize="10px"
                                fontWeight="700"
                                fontVariantNumeric="tabular-nums"
                                bg="bg.subtle"
                                borderWidth="1px"
                                borderColor="border.subtle"
                                color="fg.secondary"
                                flexShrink={0}
                              >
                                {int.quant_dias}d
                              </Badge>
                            )}
                          </Flex>

                          <Text fontSize="11px" color="fg.muted" truncate mt={0.5} fontVariantNumeric="tabular-nums">
                            {int.setor?.nome || 'Sem setor'} · Pront. {int.paciente?.numero_prontuario || 'N/A'}
                          </Text>

                          <Flex flexWrap="wrap" align="center" gap={1} mt={2}>
                            {renderBadgePrescricao(int)}
                            {int.paciente?.possui_alergias && (
                              <Badge
                                colorPalette="rose"
                                variant="solid"
                                rounded="sm"
                                px={2}
                                py={0.5}
                                fontFamily="mono"
                                fontSize="10px"
                                fontWeight="700"
                                letterSpacing="0.04em"
                                textTransform="uppercase"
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
                                rounded="sm"
                                px={1.5}
                                py={0.5}
                                fontFamily="mono"
                                fontSize="10px"
                                fontWeight="700"
                              >
                                AIH
                              </Badge>
                            )}
                            {int.data_alta_medica && int.status === StatusInternacao.ATIVA && (
                              <Badge
                                colorPalette="emerald"
                                variant="outline"
                                rounded="sm"
                                px={1.5}
                                py={0.5}
                                fontFamily="mono"
                                fontSize="10px"
                                fontWeight="700"
                                textTransform="uppercase"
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
            borderTopWidth={internacaoSelecionada ? '2.5px' : '1px'}
            borderTopColor={internacaoSelecionada ? { base: 'brand.600', _dark: 'brand.400' } : 'border.subtle'}
            rounded="md"
            shadow="2xs"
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
                  bg="bg.surface"
                  flexShrink={0}
                >
                  <Flex align="flex-start" justify="space-between" gap={3}>
                    <Flex align="center" gap={3.5} minW={0}>
                      <Flex
                        w={11}
                        h={11}
                        rounded="sm"
                        bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                        align="center"
                        justify="center"
                        fontFamily="mono"
                        fontWeight="700"
                        fontSize="13px"
                        flexShrink={0}
                      >
                        {obterIniciais(internacaoSelecionada.paciente?.nome)}
                      </Flex>
                      <Box minW={0}>
                        <Flex flexWrap="wrap" align="center" gap={2}>
                          <Heading
                            as="h2"
                            fontSize="19px"
                            fontWeight="700"
                            letterSpacing="-0.02em"
                            color="fg.primary"
                            truncate
                            style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                          >
                            {internacaoSelecionada.paciente?.nome}
                          </Heading>
                          {renderBadgeStatus(internacaoSelecionada.status)}
                          {internacaoSelecionada.data_alta_medica && internacaoSelecionada.status === StatusInternacao.ATIVA && (
                            <Badge
                              colorPalette="emerald"
                              variant="subtle"
                              rounded="sm"
                              px={2}
                              py={0.5}
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              letterSpacing="0.04em"
                              textTransform="uppercase"
                            >
                              Alta Médica Registrada
                            </Badge>
                          )}
                        </Flex>
                        <Flex flexWrap="wrap" align="center" gap={3} mt={1} fontFamily="mono" fontSize="11px" color="fg.muted" fontVariantNumeric="tabular-nums">
                          <HStack gap={1}>
                            <Icon icon="lucide:hash" width={12} height={12} />
                            <Text>FICHA {internacaoSelecionada.num_ficha || internacaoSelecionada.id}</Text>
                          </HStack>
                          <HStack gap={1}>
                            <Icon icon="lucide:folder-heart" width={12} height={12} />
                            <Text>PRONT. {internacaoSelecionada.paciente?.numero_prontuario || 'N/I'}</Text>
                          </HStack>
                          <HStack gap={1} color={{ base: 'brand.700', _dark: 'brand.300' }} fontWeight="700">
                            <Icon icon="lucide:bed-double" width={13} height={13} />
                            <Text>
                              {internacaoSelecionada.setor?.nome || 'Sem setor'} · Leito {internacaoSelecionada.leito?.numero || 'N/I'}
                            </Text>
                          </HStack>
                        </Flex>
                      </Box>
                    </Flex>

                    <HStack gap={2} flexShrink={0}>
                      {loadingInternacao && <Spinner size="xs" color="brand.600" />}
                      <Button
                        type="button"
                        display={{ base: 'inline-flex', lg: 'none' }}
                        onClick={() => setInternacaoSelecionada(null)}
                        variant="outline"
                        size="sm"
                        h="36px"
                        px={3}
                        rounded="sm"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.secondary"
                        fontSize="12px"
                        fontWeight="600"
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
                        w="32px"
                        h="32px"
                        rounded="sm"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        color="fg.muted"
                        cursor="pointer"
                        _hover={{ color: 'fg.primary', bg: 'bg.subtle', borderColor: 'border.strong' }}
                      >
                        <Icon icon="lucide:x" width={15} height={15} />
                      </IconButton>
                    </HStack>
                  </Flex>

                  {/* Faixa de Telemetria Clínica (3 Cards) */}
                  <Grid templateColumns={{ base: '1fr', sm: 'repeat(3, 1fr)' }} gap={2.5} mt={4} fontVariantNumeric="tabular-nums">
                    <Box p={3} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                        Admissão
                      </Text>
                      <Text fontFamily="mono" fontSize="13px" fontWeight="700" color="fg.primary" mt={1}>
                        {new Date(internacaoSelecionada.data_internacao).toLocaleDateString('pt-BR')}
                      </Text>
                    </Box>

                    <Box p={3} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                        Tempo de Permanência
                      </Text>
                      <Text fontFamily="mono" fontSize="13px" fontWeight="700" color={{ base: 'brand.700', _dark: 'brand.300' }} mt={1}>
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
                      rounded="sm"
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      textAlign="left"
                      cursor="pointer"
                      transition="border-color 0.15s, background-color 0.15s"
                      _hover={{ borderColor: 'border.strong', bg: 'bg.surface' }}
                      _focusVisible={{ outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '2px' }}
                    >
                      <Flex align="center" justify="space-between" gap={1}>
                        <Text fontFamily="mono" fontSize="9px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                          Prescrição Atual
                        </Text>
                        <Icon icon="lucide:external-link" width={12} height={12} />
                      </Flex>
                      <Box mt={1}>
                        {internacaoSelecionada.status !== StatusInternacao.ATIVA ? (
                          <Text fontFamily="mono" fontSize="11px" fontWeight="700" textTransform="uppercase" color="fg.muted">Encerrada</Text>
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
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                      borderLeftWidth="3px"
                      borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                      bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                      align="flex-start"
                      gap={2.5}
                    >
                      <Box color={{ base: 'rose.600', _dark: 'rose.400' }} mt={0.5} flexShrink={0}>
                        <Icon icon="lucide:shield-alert" width={17} height={17} />
                      </Box>
                      <Box flex={1} minW={0}>
                        <Text
                          fontFamily="mono"
                          fontSize="10px"
                          fontWeight="700"
                          letterSpacing="0.08em"
                          textTransform="uppercase"
                          color={{ base: 'rose.800', _dark: 'rose.200' }}
                        >
                          Alerta de Alergia Ativa ({internacaoSelecionada.paciente.alergias_ativas?.length || 1})
                        </Text>
                        <Flex flexWrap="wrap" gap={1.5} mt={1}>
                          {(internacaoSelecionada.paciente.alergias_ativas || []).map((alergia) => (
                            <Badge
                              key={alergia.id}
                              colorPalette="rose"
                              variant="subtle"
                              rounded="sm"
                              px={2}
                              py={0.5}
                              fontSize="11px"
                              fontWeight="600"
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
                    gap={1}
                    mt={4}
                    p={1}
                    rounded="sm"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    {[
                      { chave: 'conduta' as const, num: '01', label: 'Conduta & Prescrição', icone: 'lucide:stethoscope' },
                      { chave: 'enfermagem' as const, num: '02', label: 'Enfermagem', icone: 'lucide:heart-pulse' },
                      { chave: 'gestao' as const, num: '03', label: 'Leito & Documentos', icone: 'lucide:folder-kanban' },
                    ].map((tab) => {
                      const ativa = abaClinica === tab.chave;
                      return (
                        <chakra.button
                          key={tab.chave}
                          type="button"
                          role="tab"
                          aria-selected={ativa}
                          onClick={() => setAbaClinica(tab.chave)}
                          minH="36px"
                          px={3}
                          py={1.5}
                          rounded="sm"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          gap={2}
                          fontFamily="mono"
                          fontSize="11px"
                          fontWeight="700"
                          letterSpacing="0.04em"
                          textTransform="uppercase"
                          cursor="pointer"
                          transition="background-color 0.15s, color 0.15s"
                          bg={ativa ? { base: 'brand.600', _dark: 'brand.500' } : 'transparent'}
                          color={ativa ? 'white' : 'fg.secondary'}
                          _hover={ativa ? undefined : { bg: 'bg.surface', color: 'fg.primary' }}
                          _focusVisible={{ outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '1px' }}
                        >
                          <Icon icon={tab.icone} width={14} height={14} />
                          <Text as="span" truncate>{tab.num} / {tab.label}</Text>
                        </chakra.button>
                      );
                    })}
                  </Grid>
                </Box>

                {/* CONTEÚDO DA ABA SELECIONADA */}
                <Box flex={1} minH={0} overflowY="auto" p={{ base: 4, sm: 6 }} bg="bg.canvas">
                  {abaClinica === 'conduta' && (
                    <Stack gap={4}>
                      <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                        {podeConsultarResumoEnfermagem && <ActionButton icon={<Icon icon="lucide:heart-pulse" width={19} height={19} />} label="Resumo da Enfermagem" description="Últimos sinais vitais, balanço de 24h, escalas e evolução" onClick={() => setResumoEnfermagemAberto(true)} color="brand" />}
                        <Can permission='prescricao:pagina'>
                          <ActionButton
                            icon={<Icon icon="lucide:file-pen-line" width={19} height={19} />}
                            label="Prescrições Médicas"
                            description="Visualizar vigência, criar ou renovar prescrição"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setIsPrescricoesModalOpen(true);
                              }
                            }}
                            color="brand"
                          />
                        </Can>

                        <Can permission='evolucao:ler'>
                          <ActionButton
                            icon={<Icon icon="lucide:clipboard-list" width={19} height={19} />}
                            label="Evoluções Clínicas"
                            description="Acompanhar e registrar evoluções multiprofissionais"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setTipoEvolucao(undefined);
                                setIsEvolucoesModalOpen(true);
                              }
                            }}
                            color="brand"
                          />
                        </Can>

                        {internacaoSelecionada.status === StatusInternacao.ATIVA && (
                          <Can permissions={['prescricao:pagina', 'prescricao:criar']} matchAll>
                            <ActionButton
                              icon={<Icon icon="lucide:plus-circle" width={19} height={19} />}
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
                            icon={<Icon icon="lucide:user-cog" width={19} height={19} />}
                            label="Inter-Consultas"
                            description="Solicitações e pareceres de outras especialidades"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setIsInterConsultasInternacaoOpen(true);
                              }
                            }}
                            color="brand"
                          />
                        </Can>

                        {totalInterConsultasPendentes > 0 && (
                          <Can permission='inter_consulta:listar'>
                            <Can permission='inter_consulta:parecer'>
                              <ActionButton
                                icon={<Icon icon="lucide:bell-ring" width={19} height={19} />}
                                label="Inter-Consultas Pendentes"
                                description={`${totalInterConsultasPendentes} solicitação(ões) aguardando seu parecer`}
                                onClick={() => setIsInterConsultasPendentesOpen(true)}
                                color="amber"
                              />
                            </Can>
                          </Can>
                        )}

                          <ActionButton
                            icon={
                              <Icon
                                icon={internacaoSelecionada.laudo_aih_id ? 'lucide:file-check-2' : 'lucide:file-text'}
                                width={19}
                                height={19}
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
                        {internacaoSelecionada.status === StatusInternacao.ATIVA && <>
                              {internacaoSelecionada.data_alta_medica && !internacaoSelecionada.data_alta && <Can permissions={['alta_medica:pagina', 'alta_medica:excluir']} matchAll>
                                <ActionButton icon={<Icon icon="lucide:undo-2" width={19} height={19} />} label="Cancelar Alta Médica" description="Revogar a alta com justificativa e preservar o histórico" color="rose" onClick={() => setCancelarAltaMedica(internacaoSelecionada)} />
                              </Can>}
                              <Can permissions={['alta_medica:pagina', internacaoSelecionada.data_alta_medica ? 'alta_medica:ler' : 'alta_medica:criar']} matchAll>
                                <ActionButton
                                  icon={<Icon icon={internacaoSelecionada.data_alta_medica ? 'lucide:file-check' : 'lucide:user-check'} width={19} height={19} />}
                                  label={internacaoSelecionada.data_alta_medica ? 'Resumo de Alta Médica (2ª Via)' : 'Alta Médica'}
                                  description={
                                    internacaoSelecionada.data_alta_medica
                                      ? 'Alta médica realizada — aguardando alta hospitalar'
                                      : 'Registrar alta médica e emitir resumo'
                                  }
                                  onClick={async () => {
                                    const completa = await (internacaoSelecionada.data_alta_medica || internacaoSelecionada.status !== StatusInternacao.ATIVA ? internacaoService.buscarAltaMedica(internacaoSelecionada.id).catch(() => { toast.error('Não foi possível consultar a alta médica.'); return null; }) : carregarInternacaoPorId(internacaoSelecionada.id));
                                    if (completa) setInternacaoParaAlta(completa);
                                  }}
                                  color="emerald"
                                />
                              </Can>
                        </>}
                          {(internacaoSelecionada.status === StatusInternacao.ALTA || internacaoSelecionada.status === StatusInternacao.OBITO) && (
                            <GridItem colSpan={{ base: 1, sm: 2 }}>
                              <Can permissions={['alta_medica:pagina', 'alta_medica:ler']} matchAll>
                              <ActionButton
                                icon={<Icon icon="lucide:file-check" width={19} height={19} />}
                                label="Resumo de Alta (2ª Via)"
                                description="Visualizar ou imprimir o documento de alta"
                                onClick={async () => {
                                  const completa = await (internacaoSelecionada.data_alta_medica || internacaoSelecionada.status !== StatusInternacao.ATIVA ? internacaoService.buscarAltaMedica(internacaoSelecionada.id).catch(() => { toast.error('Não foi possível consultar a alta médica.'); return null; }) : carregarInternacaoPorId(internacaoSelecionada.id));
                                  if (completa) setInternacaoParaAlta(completa);
                                }}
                                color="emerald"
                              />
                              </Can>
                            </GridItem>
                          )}
                      </Grid>
                    </Stack>
                  )}

                  {abaClinica === 'enfermagem' && (
                    <Stack gap={5}>
                      <Can permissions={['sinal_vital:pagina', 'balanco_hidrico:pagina', 'evolucao:ler']}>
                        <Stack gap={2.5}>
                          <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" textTransform="uppercase" letterSpacing="0.12em">
                            01 / Registros de Enfermagem
                          </Text>
                          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                            <Can permission="evolucao:ler">
                              <ActionButton icon={<Icon icon="lucide:clipboard-list" width={19} height={19} />} label="Evolução de Enfermagem" description="Consultar e registrar somente evoluções de enfermagem" onClick={async () => {
                                const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                                if (completa) {
                                  setInternacaoSelecionada(completa);
                                  setTipoEvolucao('ENFERMAGEM');
                                  setIsEvolucoesModalOpen(true);
                                }
                              }} color="brand" />
                            </Can>
                            <Can permission="sinal_vital:pagina">
                              <ActionButton
                                icon={<Icon icon="lucide:heart-pulse" width={19} height={19} />}
                                label="Sinais Vitais"
                                description="PA, FC, FR, SpO₂, temperatura e dor"
                                onClick={() => setIsSinaisVitaisOpen(true)}
                                color="brand"
                              />
                            </Can>
                            <Can permission="balanco_hidrico:pagina">
                              <ActionButton
                                icon={<Icon icon="lucide:droplets" width={19} height={19} />}
                                label="Balanço Hídrico"
                                description="Controle de ganhos e perdas hídricas"
                                onClick={() => setIsBalancoHidricoOpen(true)}
                                color="brand"
                              />
                            </Can>
                          </Grid>
                        </Stack>
                      </Can>

                      <Can permissions={permissoesAcessoEscalas}>
                        <Stack gap={2.5}>
                          <Flex align="center" justify="space-between">
                            <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" textTransform="uppercase" letterSpacing="0.12em">
                              02 / Escalas Assistenciais (Acesso Direto)
                            </Text>
                            <Badge rounded="sm" px={2} py={0.5} fontFamily="mono" fontSize="10px" fontWeight="700" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" color="fg.muted">
                              ACESSO POR CARGO
                            </Badge>
                          </Flex>
                          <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                            <Can permission={permissaoEscala('glasgow', 'pagina')}>
                            <ActionButton
                              icon={<Icon icon="lucide:brain" width={19} height={19} />}
                              label="Escala de Glasgow"
                              description="Avaliação neurológica (GCS-P)"
                              onClick={() => setEscalaAssistencialAberta('glasgow')}
                              color="brand"
                            />
                            </Can>
                            <Can permission={permissaoEscala('braden', 'pagina')}>
                            <ActionButton
                              icon={<Icon icon="lucide:shield-alert" width={19} height={19} />}
                              label="Escala de Braden"
                              description="Risco de lesão por pressão (LPP)"
                              onClick={() => setEscalaAssistencialAberta('braden')}
                              color="amber"
                            />
                            </Can>
                            <Can permission={permissaoEscala('news', 'pagina')}>
                            <ActionButton
                              icon={<Icon icon="lucide:activity" width={19} height={19} />}
                              label="Escala NEWS"
                              description="Escore de alerta precoce clínico"
                              onClick={() => setEscalaAssistencialAberta('news')}
                              color="purple"
                            />
                            </Can>
                            <Can permission={permissaoEscala('fugulin', 'pagina')}>
                            <ActionButton
                              icon={<Icon icon="lucide:layers" width={19} height={19} />}
                              label="Escala de Fugulin"
                              description="Classificação de complexidade (SCP)"
                              onClick={() => setEscalaAssistencialAberta('fugulin')}
                              color="emerald"
                            />
                            </Can>
                            <Can permission={permissaoEscala('maddox', 'pagina')}>
                            <ActionButton
                              icon={<Icon icon="lucide:syringe" width={19} height={19} />}
                              label="Escala de Maddox"
                              description="Avaliação de flebite (graus 0 a 5)"
                              onClick={() => setEscalaAssistencialAberta('maddox')}
                              color="brand"
                            />
                            </Can>
                          </Grid>
                        </Stack>
                      </Can>
                    </Stack>
                  )}

                  {abaClinica === 'gestao' && (
                    <Stack gap={5}>
                      <Stack gap={2.5}>
                        <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" textTransform="uppercase" letterSpacing="0.12em">
                          01 / Documentação Hospitalar
                        </Text>
                        <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                          <ActionButton
                            icon={<Icon icon="lucide:eye" width={19} height={19} />}
                            label="Informações da Internação"
                            description="Dados completos, histórico de saúde e alergias"
                            onClick={async () => {
                              const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                              if (completa) {
                                setInternacaoSelecionada(completa);
                                setIsInternacaoViewModalOpen(true);
                              }
                            }}
                            color="gray"
                          />

                          <ActionButton
                            icon={<Icon icon="lucide:printer" width={19} height={19} />}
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


                        </Grid>
                      </Stack>

                      <Stack gap={2.5}>
                        <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted" textTransform="uppercase" letterSpacing="0.12em">
                          02 / Movimentação de Leito
                        </Text>
                        <Grid templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }} gap={3}>
                          {internacaoSelecionada.status === StatusInternacao.ATIVA && (
                            <>
                              <Can permissions={['internacao:atualizar']}>
                                <ActionButton
                                  icon={<Icon icon="lucide:arrow-right-left" width={19} height={19} />}
                                  label="Transferência de Leito"
                                  description="Mudar paciente de enfermaria ou leito"
                                  onClick={async () => {
                                    const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                                    if (completa) setInternacaoParaTransferir(completa);
                                  }}
                                  color="amber"
                                />
                              </Can>
                            </>
                          )}

                        </Grid>
                      </Stack>
                    </Stack>
                  )}
                </Box>

                {/* BARRA DE ATALHOS RÁPIDOS FIXA NO RODAPÉ DA ESTAÇÃO */}
                {abaClinica !== 'gestao' && (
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
                  <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.08em" textTransform="uppercase" color="fg.muted">
                    Atalhos rápidos
                  </Text>
                  <HStack gap={2} flexWrap="wrap">
                    {abaClinica === 'conduta' && (
                    <Can permission='prescricao:pagina'>
                      <Button
                        type="button"
                        size="xs"
                        h="30px"
                        colorPalette="brand"
                        variant="subtle"
                        rounded="sm"
                        px={2.5}
                        fontSize="11px"
                        fontWeight="600"
                        cursor="pointer"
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
                    )}
                    <Can permission='evolucao:ler'>
                      <Button
                        type="button"
                        size="xs"
                        h="30px"
                        colorPalette="brand"
                        variant="subtle"
                        rounded="sm"
                        px={2.5}
                        fontSize="11px"
                        fontWeight="600"
                        cursor="pointer"
                        gap={1.5}
                        onClick={async () => {
                          const completa = await carregarInternacaoPorId(internacaoSelecionada.id);
                          if (completa) {
                            setInternacaoSelecionada(completa);
                            setTipoEvolucao(abaClinica === 'enfermagem' ? 'ENFERMAGEM' : undefined);
                            setIsEvolucoesModalOpen(true);
                          }
                        }}
                      >
                        <Icon icon="lucide:clipboard-list" width={13} height={13} />
                        {abaClinica === 'enfermagem' ? 'Evolução de Enfermagem' : 'Evoluções'}
                      </Button>
                    </Can>
                    {abaClinica === 'enfermagem' && (
                    <Can permission='sinal_vital:pagina'>
                      <Button
                        type="button"
                        size="xs"
                        h="30px"
                        variant="outline"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.secondary"
                        _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
                        rounded="sm"
                        px={2.5}
                        fontSize="11px"
                        fontWeight="600"
                        cursor="pointer"
                        gap={1.5}
                        onClick={() => setIsSinaisVitaisOpen(true)}
                      >
                        <Icon icon="lucide:heart-pulse" width={13} height={13} />
                        Sinais Vitais
                      </Button>
                    </Can>
                    )}
                  </HStack>
                </Flex>
                )}
              </>
            ) : (
              /* RESUMO DO PLANTÃO (EMPTY STATE INTELIGENTE) */
              <Flex h="full" direction="column" align="center" justify="center" p={{ base: 6, sm: 10 }}>
                <Stack maxW="lg" w="full" gap={6} align="center" textAlign="center">
                  <Flex
                    w={14}
                    h={14}
                    bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                    borderWidth="1px"
                    borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                    rounded="sm"
                    align="center"
                    justify="center"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                  >
                    <Icon icon="lucide:stethoscope" width={26} height={26} />
                  </Flex>

                  <Box>
                    <Text
                      fontFamily="mono"
                      fontSize="10px"
                      fontWeight="700"
                      letterSpacing="0.18em"
                      textTransform="uppercase"
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      mb={1}
                    >
                      VISÃO GERAL DO PLANTÃO
                    </Text>
                    <Heading
                      as="h2"
                      fontSize="20px"
                      fontWeight="700"
                      letterSpacing="-0.02em"
                      color="fg.primary"
                      style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                    >
                      Resumo do Plantão
                    </Heading>
                    <Text fontSize="12px" color="fg.muted" mt={1}>
                      Selecione um leito à esquerda para abrir a estação clínica completa ou clique em um indicador abaixo para filtrar a fila.
                    </Text>
                  </Box>

                  <Grid templateColumns="repeat(2, 1fr)" gap={3} w="full" fontVariantNumeric="tabular-nums">
                    {[
                      {
                        num: '01',
                        label: 'Prescrições Vencidas',
                        valor: resumoLista.vencidas,
                        icone: 'lucide:alert-circle',
                        color: 'rose',
                        filtro: 'VENCIDA' as const,
                      },
                      {
                        num: '02',
                        label: 'Sem Prescrição',
                        valor: resumoLista.semPrescricao,
                        icone: 'lucide:clock',
                        color: 'amber',
                        filtro: 'SEM_PRESCRICAO' as const,
                      },
                      {
                        num: '03',
                        label: 'Pacientes Alérgicos',
                        valor: resumoLista.alergicos,
                        icone: 'lucide:shield-alert',
                        color: 'rose',
                        filtro: 'ALERGICO' as const,
                      },
                      {
                        num: '04',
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
                        rounded="sm"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        textAlign="left"
                        cursor="pointer"
                        transition="border-color 0.15s, background-color 0.15s"
                        _hover={{ bg: 'bg.surface', borderColor: 'border.strong' }}
                        _focusVisible={{ outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '2px' }}
                      >
                        <Flex align="center" justify="space-between" mb={2}>
                          <HStack gap={1.5} color={{ base: `${card.color}.600`, _dark: `${card.color}.400` }}>
                            <Text fontFamily="mono" fontSize="10px" fontWeight="700" color="fg.muted">
                              {card.num}
                            </Text>
                            <Icon icon={card.icone} width={15} height={15} />
                          </HStack>
                          <Text fontFamily="mono" fontSize="22px" fontWeight="700" color="fg.primary" lineHeight={1}>
                            {card.valor}
                          </Text>
                        </Flex>
                        <Text fontFamily="mono" fontSize="10px" fontWeight="700" letterSpacing="0.06em" textTransform="uppercase" color="fg.secondary">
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
      {resumoEnfermagemAberto && internacaoSelecionada && <ResumoEnfermagemModal key={internacaoSelecionada.id} internacao={internacaoSelecionada} onClose={() => setResumoEnfermagemAberto(false)} onHistorico={(secao) => {
        if (secao === 'sinais_vitais') setIsSinaisVitaisOpen(true);
        else if (secao === 'balanco_hidrico') setIsBalancoHidricoOpen(true);
        else if (secao === 'evolucao_enfermagem') { setTipoEvolucao('ENFERMAGEM'); setIsEvolucoesModalOpen(true); }
        else setEscalaAssistencialAberta(secao);
      }} />}
      {cancelarAltaMedica && <CancelarAltaMedicaModal registro={cancelarAltaMedica} onClose={() => setCancelarAltaMedica(null)} onSuccess={async () => {
        await carregarInternacoes(paginaAtual);
        if (internacaoSelecionada) {
          const atualizada = await carregarInternacaoPorId(internacaoSelecionada.id);
          if (atualizada) setInternacaoSelecionada(atualizada);
        }
      }} />}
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
      {internacaoSelecionada && isEvolucoesModalOpen && <EvolucoesModal key={`${internacaoSelecionada.id}-${tipoEvolucao || "clinica"}`} isOpen onClose={() => setIsEvolucoesModalOpen(false)} internacao={internacaoSelecionada} tipo={tipoEvolucao} />}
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
          dataInternacao={internacaoSelecionada.data_internacao}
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
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          p={4}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Flex
            direction="column"
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="md"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              bg="bg.surface"
              borderBottomWidth="1px"
              borderColor="border.subtle"
              align="flex-start"
              justify="space-between"
              gap={3}
            >
              <Box>
                <Text
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.16em"
                  textTransform="uppercase"
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  mb={0.5}
                >
                  INTERNAÇÃO • LAUDO AIH
                </Text>
                <Heading
                  as="h3"
                  fontSize="18px"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Laudo AIH
                </Heading>
                <Text fontSize="12px" color="fg.muted" mt={0.5} fontVariantNumeric="tabular-nums">
                  {internacaoSelecionada.paciente?.nome} · Ficha #{internacaoSelecionada.num_ficha || internacaoSelecionada.id}
                </Text>
              </Box>
              <IconButton
                type="button"
                size="xs"
                w="30px"
                h="30px"
                rounded="sm"
                variant="ghost"
                aria-label="Fechar modal Laudo AIH"
                color="fg.muted"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={() => setIsLaudoAihStatusModalOpen(false)}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </Flex>

            <Box p={6}>
              {internacaoSelecionada.laudo_aih_id ? (
                <Box
                  p={4}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
                >
                  <HStack gap={2} mb={1.5}>
                    <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }} display="inline-flex">
                      <Icon icon="lucide:check-circle-2" width={16} height={16} />
                    </Box>
                    <Text fontFamily="mono" fontSize="11px" fontWeight="700" letterSpacing="0.06em" textTransform="uppercase" color={{ base: 'emerald.800', _dark: 'emerald.200' }}>
                      Laudo AIH registrado
                    </Text>
                  </HStack>
                  <Text fontSize="12px" color={{ base: 'emerald.800', _dark: 'emerald.300' }}>
                    Esta internação já possui o Laudo AIH #{internacaoSelecionada.laudo_aih_id} preenchido e vinculado. Você pode visualizá-lo ou imprimir o documento.
                  </Text>
                </Box>
              ) : (
                <Box
                  p={4}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={{ base: 'amber.200', _dark: 'amber.800' }}
                  borderLeftWidth="3px"
                  borderLeftColor={{ base: 'amber.600', _dark: 'amber.400' }}
                  bg={{ base: 'amber.50', _dark: 'amber.950/35' }}
                >
                  <HStack gap={2} mb={1.5}>
                    <Box color={{ base: 'amber.600', _dark: 'amber.400' }} display="inline-flex">
                      <Icon icon="lucide:alert-triangle" width={16} height={16} />
                    </Box>
                    <Text fontFamily="mono" fontSize="11px" fontWeight="700" letterSpacing="0.06em" textTransform="uppercase" color={{ base: 'amber.800', _dark: 'amber.200' }}>
                      Laudo AIH pendente
                    </Text>
                  </HStack>
                  <Text fontSize="12px" color={{ base: 'amber.800', _dark: 'amber.300' }}>
                    Ainda não há Laudo AIH registrado para esta internação. Clique abaixo para iniciar o registro e preenchimento do laudo.
                  </Text>
                </Box>
              )}
            </Box>

            <Flex
              px={6}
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
                h="36px"
                px={4}
                variant="outline"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                cursor="pointer"
                onClick={() => setIsLaudoAihStatusModalOpen(false)}
              >
                Fechar
              </Button>
              {internacaoSelecionada.laudo_aih_id ? (
                <Button
                  type="button"
                  size="sm"
                  h="36px"
                  px={4}
                  colorPalette="emerald"
                  bg="emerald.600"
                  _hover={{ bg: 'emerald.700' }}
                  color="white"
                  rounded="sm"
                  fontSize="12px"
                  fontWeight="600"
                  cursor="pointer"
                  gap={1.5}
                  onClick={() => {
                    const laudoId = internacaoSelecionada.laudo_aih_id;
                    setIsLaudoAihStatusModalOpen(false);
                    if (laudoId) {
                      setLaudoAihIdVisualizando(laudoId);
                    }
                  }}
                >
                  <Icon icon="lucide:printer" width={14} height={14} />
                  Imprimir Laudo AIH
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  h="36px"
                  px={4}
                  colorPalette="amber"
                  bg="amber.600"
                  _hover={{ bg: 'amber.700' }}
                  color="white"
                  rounded="sm"
                  fontSize="12px"
                  fontWeight="600"
                  cursor="pointer"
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
                  <Icon icon="lucide:file-plus-2" width={14} height={14} />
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
  color?: 'brand' | 'purple' | 'emerald' | 'amber' | 'gray';
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function ActionSubmenu({
  icon,
  title,
  subtitle,
  badge,
  color = 'gray',
  isOpen,
  onToggle,
  children,
}: ActionSubmenuProps) {
  const iconColors: Record<
    NonNullable<ActionSubmenuProps['color']>,
    { bg: { base: string; _dark: string }; color: { base: string; _dark: string }; border: { base: string; _dark: string } }
  > = {
    brand: { bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.300' }, border: { base: 'brand.200', _dark: 'brand.800' } },
    purple: { bg: { base: 'purple.50', _dark: 'purple.950/50' }, color: { base: 'purple.700', _dark: 'purple.300' }, border: { base: 'purple.200', _dark: 'purple.800' } },
    emerald: { bg: { base: 'emerald.50', _dark: 'emerald.950/50' }, color: { base: 'emerald.700', _dark: 'emerald.300' }, border: { base: 'emerald.200', _dark: 'emerald.800' } },
    amber: { bg: { base: 'amber.50', _dark: 'amber.950/50' }, color: { base: 'amber.700', _dark: 'amber.300' }, border: { base: 'amber.200', _dark: 'amber.800' } },
    gray: { bg: { base: 'gray.50', _dark: 'gray.900' }, color: { base: 'gray.700', _dark: 'gray.300' }, border: { base: 'gray.200', _dark: 'gray.800' } },
  };

  return (
    <Box
      rounded="sm"
      borderWidth="1px"
      borderColor={isOpen ? { base: 'brand.300', _dark: 'brand.700' } : 'border.subtle'}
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
        _focusVisible={{ outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '-2px' }}
        transition="background-color 0.15s"
      >
        <Flex align="center" gap={3} minW={0} flex={1}>
          <Flex
            w={9}
            h={9}
            rounded="sm"
            align="center"
            justify="center"
            flexShrink={0}
            bg={iconColors[color].bg}
            color={iconColors[color].color}
            borderWidth="1px"
            borderColor={iconColors[color].border}
          >
            {icon}
          </Flex>
          <Box minW={0} flex={1}>
            <HStack gap={2} align="center" flexWrap="wrap">
              <Text fontSize="13px" fontWeight="700" color="fg.primary" truncate>
                {title}
              </Text>
              {badge && (
                <Badge
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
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
  color?: 'brand' | 'purple' | 'emerald' | 'amber' | 'gray' | 'rose';
  disabled?: boolean;
}

function ActionButton({ icon, label, description, onClick, color = 'gray', disabled = false }: ActionButtonProps) {
  const iconColors: Record<
    NonNullable<ActionButtonProps['color']>,
    { bg: { base: string; _dark: string }; color: { base: string; _dark: string }; border: { base: string; _dark: string } }
  > = {
    rose: { bg: { base: 'rose.50', _dark: 'rose.950/50' }, color: { base: 'rose.700', _dark: 'rose.300' }, border: { base: 'rose.200', _dark: 'rose.800' } },
    brand: { bg: { base: 'brand.50', _dark: 'brand.950/50' }, color: { base: 'brand.700', _dark: 'brand.300' }, border: { base: 'brand.200', _dark: 'brand.800' } },
    purple: { bg: { base: 'purple.50', _dark: 'purple.950/50' }, color: { base: 'purple.700', _dark: 'purple.300' }, border: { base: 'purple.200', _dark: 'purple.800' } },
    emerald: { bg: { base: 'emerald.50', _dark: 'emerald.950/50' }, color: { base: 'emerald.700', _dark: 'emerald.300' }, border: { base: 'emerald.200', _dark: 'emerald.800' } },
    amber: { bg: { base: 'amber.50', _dark: 'amber.950/50' }, color: { base: 'amber.700', _dark: 'amber.300' }, border: { base: 'amber.200', _dark: 'amber.800' } },
    gray: { bg: { base: 'gray.50', _dark: 'gray.900' }, color: { base: 'gray.700', _dark: 'gray.300' }, border: { base: 'gray.200', _dark: 'gray.800' } },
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
      rounded="sm"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      transition="background-color 0.15s, border-color 0.15s"
      textAlign="left"
      opacity={disabled ? 0.5 : 1}
      cursor={disabled ? 'not-allowed' : 'pointer'}
      _hover={
        disabled
          ? undefined
          : {
              borderColor: 'border.strong',
              bg: 'bg.subtle',
            }
      }
      _focusVisible={{ outline: '2px solid', outlineColor: 'brand.600', outlineOffset: '2px' }}
    >
      <Flex
        w={9}
        h={9}
        rounded="sm"
        align="center"
        justify="center"
        flexShrink={0}
        bg={iconColors[color].bg}
        color={iconColors[color].color}
        borderWidth="1px"
        borderColor={iconColors[color].border}
      >
        {icon}
      </Flex>
      <Box minW={0} flex={1}>
        <Flex align="center" justify="space-between" gap={1}>
          <Text fontSize="13px" fontWeight="700" color="fg.primary" truncate>
            {label}
          </Text>
          <Box color="fg.muted" flexShrink={0}>
            <Icon icon="lucide:chevron-right" width={14} height={14} />
          </Box>
        </Flex>
        <Text mt={0.5} fontSize="11px" fontWeight="500" color="fg.muted" lineClamp={2} lineHeight="snug">
          {description}
        </Text>
      </Box>
    </chakra.button>
  );
}
