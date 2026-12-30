import { situacaoPrescricao, rotuloSituacaoPrescricao, rotuloTipoPrescricao } from '@/utils/prescricaoVigencia';
import { useEffect, useRef, useState } from 'react';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { prescricaoService } from '@/services/prescricaoService';
import { Prescricao, StatusPrescricaoClinica, TipoPrescricao, ItemTipo } from '@/types/internacao/prescricao';
import { Pagination } from '../Pagination';
import { Internacao, StatusPrescricao, StatusInternacao } from '@/types/internacao/internacao';
import { Can } from '../Can';
import { PrescricaoViewModal } from './PrescricaoViewModal';
import { AcompanhamentoAntimicrobiano } from './AcompanhamentoAntimicrobiano';
import { NovaPrescricaoModal } from './NovaPrescricaoModal';
import { CartaAntimicrobianoViewModal } from './CartaAntimicrobianoViewModal';
import { CancelarItensPrescricaoModal } from './CancelarItensPrescricaoModal';
import { FichaHemoterapiaViewModal } from './FichaHemoterapiaViewModal';
import { ReceituarioPsicotropicoViewModal } from './ReceituarioPsicotropicoViewModal';
import toast from 'react-hot-toast';

const dataHojeLocal = () => {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
};

interface PrescricoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  internacao: Internacao;
  onSuccess?: () => void;
}

export function PrescricoesModal({ isOpen, onClose, internacao, onSuccess }: PrescricoesModalProps) {
  const [prescricoes, setPrescricoes] = useState<Prescricao[]>([]);
  const [loading, setLoading] = useState(true);
  const consultaAtual = useRef(0);

  const [principalVigente, setPrincipalVigente] = useState<Prescricao | null>(null);
  const [erroCarregamento, setErroCarregamento] = useState(false);

  // Filtros
  const [filtroDataInicio, setFiltroDataInicio] = useState(dataHojeLocal());
  const [filtroDataFim, setFiltroDataFim] = useState(dataHojeLocal());

  // Paginação
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const limit = 5;

  const [prescricaoSelecionada, setPrescricaoSelecionada] = useState<Prescricao | null>(null);
  const [isPrescricaoViewOpen, setIsPrescricaoViewOpen] = useState(false);
  const [antiModalPresc, setAntiModalPresc] = useState<Prescricao | null>(null);
  const [hemoModalPresc, setHemoModalPresc] = useState<Prescricao | null>(null);
  const [psicotropicoModalPresc, setPsicotropicoModalPresc] = useState<Prescricao | null>(null);
  const [isNovaPrescricaoOpen, setIsNovaPrescricaoOpen] = useState(false);
  const [dadosParaRepetir, setDadosParaRepetir] = useState<any>(null);
  const [prescricaoParaCancelar, setPrescricaoParaCancelar] = useState<Prescricao | null>(null);
  const [prescricaoParaCancelarItens, setPrescricaoParaCancelarItens] = useState<Prescricao | null>(null);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');
  const [cancelando, setCancelando] = useState(false);

  useEffect(() => {
    if (isOpen) {
      carregarPrescricoes();
    }
    return () => { consultaAtual.current += 1; };
  }, [isOpen, internacao.id, pagina, filtroDataInicio, filtroDataFim]);

  async function carregarPrescricoes() {
    const consulta = ++consultaAtual.current;
    try {
      setLoading(true);
      setErroCarregamento(false);
      setPrescricoes([]);
      if (filtroDataInicio && filtroDataFim && filtroDataInicio > filtroDataFim) {
        setErroCarregamento(true);
        setTotal(0);
        setTotalPaginas(1);
        toast.error('A data final deve ser igual ou posterior à data inicial.');
        return;
      }
      const skip = (pagina - 1) * limit;
      const [res, principal] = await Promise.all([prescricaoService.listar(
        internacao.id,
        skip,
        limit,
        filtroDataInicio || undefined,
        filtroDataFim || undefined
      ), prescricaoService.buscarAtiva(internacao.id)]);
      if (consulta !== consultaAtual.current) return;
      setPrincipalVigente(principal);
      setPrescricoes(res.dados);
      setTotal(res.total);
      setTotalPaginas(res.total_paginas);
    } catch (error) {
      if (consulta !== consultaAtual.current) return;
      setTotal(0);
      setTotalPaginas(1);
      setErroCarregamento(true);
      setPrincipalVigente(null);
      console.error('Erro ao carregar prescrições:', error);
      toast.error(getApiErrorMessage(error, 'Erro ao carregar histórico de prescrições.'));
    } finally {
      if (consulta === consultaAtual.current) setLoading(false);
    }
  }

  const handleVerDetalhes = (prescricao: Prescricao) => {
    setPrescricaoSelecionada(prescricao);
    setIsPrescricaoViewOpen(true);
  };

  const handleRepetirPrescricao = (prescricao: Prescricao) => {
    // Prepara os itens para o NovaPrescricaoModal
    const itensFormatados = prescricao.itens.filter(it => !it.cancelado && !it.tratamento_id).map(it => {
      // Garante que detalhes_json seja um objeto
      const detalhes = typeof it.detalhes_json === 'string'
        ? JSON.parse(it.detalhes_json)
        : it.detalhes_json;

      return {
        ...detalhes, // Spreads detalhes at root for compatibility with form editing
        detalhes_json: it.item_tipo === 'MEDICACAO' && detalhes
          ? { ...detalhes, receituario_psicotropico_confirmado: false }
          : detalhes,
        item_nome: it.item_nome,
        item_tipo: it.item_tipo,
        produto_id: it.produto_id,
        exame_id: it.exame_id,
        procedimento_id: it.procedimento_id,
        monitorizacao_id: it.monitorizacao_id,
        especialidade_id: it.especialidade_id,
        inalador_id: it.inalador_id,
        hemocomponente_id: it.hemocomponente_id,
        fonte_id: it.produto_id || it.exame_id || it.procedimento_id || it.monitorizacao_id || it.inalador_id || it.especialidade_id || it.hemocomponente_id
      };
    });

    setDadosParaRepetir({
      itens: itensFormatados,
      orientacoes_gerais: prescricao.orientacoes_gerais,
      tipo: principalVigente ? TipoPrescricao.EXTRA : TipoPrescricao.ATUAL
    });
    setIsNovaPrescricaoOpen(true);
  };

  const handleCancelarPrescricao = async () => {
    if (!prescricaoParaCancelar || motivoCancelamento.trim().length < 3) {
      toast.error('Informe um motivo com pelo menos 3 caracteres.');
      return;
    }
    try {
      setCancelando(true);
      await prescricaoService.cancelar(prescricaoParaCancelar.id, motivoCancelamento.trim());
      toast.success('Prescrição cancelada com sucesso.');
      setPrescricaoParaCancelar(null);
      setMotivoCancelamento('');
      await carregarPrescricoes();
      onSuccess?.();
    } catch (error) {
      console.error('Erro ao cancelar prescrição:', error);
      toast.error('Não foi possível cancelar a prescrição.');
    } finally {
      setCancelando(false);
    }
  };

  const statusColorPalette = (statusPrescricao: string): string => {
    const estilos: Record<string, string> = {
      [StatusPrescricaoClinica.RASCUNHO]: 'gray',
      [StatusPrescricaoClinica.ATIVA]: 'emerald',
      [StatusPrescricaoClinica.SUBSTITUIDA]: 'brand',
      [StatusPrescricaoClinica.SUSPENSA]: 'amber',
      [StatusPrescricaoClinica.CANCELADA]: 'rose',
      [StatusPrescricaoClinica.EXPIRADA]: 'amber',
      PROGRAMADA: 'brand',
      ENCERRADA: 'gray',
    };
    return estilos[statusPrescricao] || 'gray';
  };

  const getStatusPrescricao = () => {
    if (internacao.status !== StatusInternacao.ATIVA) {
      return {
        label: `Internação - ${internacao.status}`,
        description: 'Não é possível prescrever para uma internação finalizada.',
        bg: 'bg.subtle',
        color: 'fg.secondary',
        borderColor: 'border.subtle',
        accentColor: 'border.strong',
        icon: <Icon icon="lucide:ban" width={16} height={16} />,
        desabilitarNova: true
      };
    }

    if (loading || erroCarregamento) {
      return {
        label: loading ? 'Carregando prescrições' : 'Falha ao consultar prescrições',
        description: loading ? 'Aguarde o carregamento das prescrições.' : 'Verifique o período informado e tente novamente.',
        bg: 'bg.subtle', color: 'fg.secondary', borderColor: 'border.subtle', accentColor: 'border.strong',
        icon: <Icon icon="lucide:refresh-cw" width={16} height={16} />, desabilitarNova: true,
      };
    }

    if (!principalVigente) {
      return {
        label: 'Sem principal vigente',
        description: 'Não há prescrição principal vigente. É possível iniciar um novo período.',
        bg: { base: 'amber.50', _dark: 'amber.950/30' },
        color: { base: 'amber.700', _dark: 'amber.300' },
        borderColor: { base: 'amber.200', _dark: 'amber.800/60' },
        accentColor: { base: 'amber.600', _dark: 'amber.400' },
        icon: <Icon icon="lucide:alert-circle" width={16} height={16} />
      };
    }

    return {
      label: 'Prescrição Válida',
      description: `Prescrição principal vigente desde ${new Date(principalVigente.vigencia_inicio || '').toLocaleString('pt-BR')}.`,
      bg: { base: 'emerald.50', _dark: 'emerald.950/30' },
      color: { base: 'emerald.700', _dark: 'emerald.300' },
      borderColor: { base: 'emerald.200', _dark: 'emerald.800/60' },
      accentColor: { base: 'emerald.600', _dark: 'emerald.400' },
      icon: <Icon icon="lucide:check-circle-2" width={16} height={16} />,
      desabilitarNova: true,
    };
  };

  const status = getStatusPrescricao();

  if (!isOpen) return null;

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={60}
        align="center"
        justify="center"
        p={{ base: 2, sm: 4 }}
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          color="fg.primary"
          rounded="md"
          w="full"
          maxW="4xl"
          h={{ base: '92vh', sm: '85vh' }}
          maxH="90vh"
          shadow="xl"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        >
          {/* Cabeçalho */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'flex-start', sm: 'center' }}
            justify="space-between"
            gap={4}
            bg="bg.surface"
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
                mb={0.5}
              >
                ASSISTÊNCIA CLÍNICA • PRESCRIÇÕES
              </Text>
              <Heading
                as="h2"
                fontSize={{ base: 'xl', sm: '2xl' }}
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                lineHeight={1.15}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Prescrições Médicas
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5} truncate>
                Paciente:{' '}
                <Box as="span" fontWeight="semibold" color="fg.secondary">
                  {internacao.paciente?.nome}
                </Box>
              </Text>
            </Box>

            <HStack gap={2} w={{ base: 'full', sm: 'auto' }} justify="flex-end">
              <Can permission='prescricao:criar'>
                <Button
                  type="button"
                  h="36px"
                  onClick={() => {
                    if (status.desabilitarNova) {
                      toast.error(internacao.status !== StatusInternacao.ATIVA ? 'A internação não está ativa.' : 'Já existe uma prescrição válida para este paciente.');
                      return;
                    }
                    setDadosParaRepetir(null);
                    setIsNovaPrescricaoOpen(true);
                  }}
                  disabled={status.desabilitarNova}
                  px={4}
                  rounded="sm"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={status.desabilitarNova ? 'bg.subtle' : { base: 'brand.600', _dark: 'brand.500' }}
                  color={status.desabilitarNova ? 'fg.muted' : 'white'}
                  borderWidth={status.desabilitarNova ? '1px' : '0'}
                  borderColor="border.subtle"
                  _hover={status.desabilitarNova ? undefined : { bg: { base: 'brand.700', _dark: 'brand.400' } }}
                >
                  <Icon icon="lucide:plus" width={15} height={15} />
                  Nova Prescrição
                </Button>
              </Can>
              <IconButton
                type="button"
                variant="ghost"
                onClick={onClose}
                aria-label="Fechar modal"
                h="30px"
                w="30px"
                minW="30px"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Banner de Status da Prescrição */}
          <Flex
            px={6}
            py={2.5}
            borderBottomWidth="1px"
            borderColor={status.borderColor}
            borderLeftWidth="3px"
            borderLeftColor={status.accentColor}
            bg={status.bg}
            color={status.color}
            align="center"
            gap={2.5}
            flexShrink={0}
          >
            <Box flexShrink={0}>{status.icon}</Box>
            <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'center' }} gap={{ base: 0.5, sm: 2.5 }} fontSize="xs">
              <Text fontFamily="mono" fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.06em">
                {status.label}
              </Text>
              <Box display={{ base: 'none', sm: 'block' }} w={1} h={1} rounded="full" bg="currentColor" opacity={0.4} />
              <Text fontWeight="medium" opacity={0.95} fontVariantNumeric="tabular-nums">
                {status.description}
              </Text>
            </Flex>
          </Flex>

          {/* Barra de Filtros */}
          <Box
            px={6}
            py={3.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            flexShrink={0}
          >
            <Flex direction={{ base: 'column', sm: 'row' }} gap={3} align="flex-end">
              <Grid flex="1" templateColumns="repeat(2, 1fr)" gap={3} w="full">
                <Box>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Início
                  </Text>
                  <Box position="relative">
                    <Flex
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:calendar" width={15} height={15} />
                    </Flex>
                    <Input
                      type="date"
                      value={filtroDataInicio}
                      onChange={(e) => {
                        setFiltroDataInicio(e.target.value);
                        setPagina(1);
                      }}
                      h="38px"
                      pl={9}
                      pr={3}
                      fontSize="xs"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      rounded="sm"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _focus={{ borderColor: 'border.strong' }}
                    />
                  </Box>
                </Box>
                <Box>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="fg.muted"
                    mb={1.5}
                  >
                    Fim
                  </Text>
                  <Box position="relative">
                    <Flex
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:calendar" width={15} height={15} />
                    </Flex>
                    <Input
                      type="date"
                      value={filtroDataFim}
                      onChange={(e) => {
                        setFiltroDataFim(e.target.value);
                        setPagina(1);
                      }}
                      h="38px"
                      pl={9}
                      pr={3}
                      fontSize="xs"
                      fontFamily="mono"
                      fontVariantNumeric="tabular-nums"
                      rounded="sm"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _focus={{ borderColor: 'border.strong' }}
                    />
                  </Box>
                </Box>
              </Grid>

              <IconButton
                type="button"
                variant="outline"
                onClick={() => {
                  setFiltroDataInicio(dataHojeLocal());
                  setFiltroDataFim(dataHojeLocal());
                  setPagina(1);
                }}
                h="38px"
                w="38px"
                minW="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.secondary"
                _hover={{ borderColor: 'border.strong', color: 'fg.primary', bg: 'bg.surface' }}
                rounded="sm"
                title="Limpar Filtros"
                aria-label="Limpar Filtros"
              >
                <Icon icon="lucide:rotate-ccw" width={15} height={15} />
              </IconButton>
            </Flex>
          </Box>

          {/* Corpo Rolável: Tratamentos Antimicrobianos + Listagem de Prescrições */}
          <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
            <Stack gap={4}>
              <AcompanhamentoAntimicrobiano internacaoId={internacao.id} />

              {loading ? (
                <VStack justify="center" h={48} gap={3}>
                  <Spinner size="lg" color={{ base: 'brand.600', _dark: 'brand.400' }} borderWidth="3px" />
                  <Text fontSize="xs" fontFamily="mono" color="fg.muted">
                    Carregando prescrições...
                  </Text>
                </VStack>
              ) : prescricoes.length === 0 ? (
                <VStack
                  justify="center"
                  h={56}
                  textAlign="center"
                  bg="bg.subtle"
                  rounded="sm"
                  borderWidth="1px"
                  borderStyle="dashed"
                  borderColor="border.subtle"
                  p={6}
                  gap={1.5}
                >
                  <Flex
                    w={10}
                    h={10}
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="sm"
                    align="center"
                    justify="center"
                    mb={1.5}
                    color="fg.muted"
                  >
                    <Icon icon="lucide:file-text" width={20} height={20} />
                  </Flex>
                  <Heading
                    as="h3"
                    fontSize="md"
                    fontWeight="700"
                    letterSpacing="-0.02em"
                    color="fg.primary"
                    style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                  >
                    Nenhuma prescrição encontrada
                  </Heading>
                  <Text fontSize="xs" color="fg.muted">
                    Não há registros para o período selecionado.
                  </Text>
                </VStack>
              ) : (
                <Stack gap={2.5}>
                  {prescricoes.map((presc) => (
                    <Box
                      key={presc.id}
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="sm"
                      p={4}
                      _hover={{ borderColor: 'border.strong', bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' } }}
                      transition="all 0.15s"
                    >
                      <Flex wrap="wrap" align="center" justify="space-between" gap={3}>
                        <HStack gap={3} cursor="pointer" minW={0} onClick={() => handleVerDetalhes(presc)}>
                          <Flex
                            w={9}
                            h={9}
                            rounded="sm"
                            bg="bg.subtle"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            align="center"
                            justify="center"
                            color="fg.muted"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:user" width={18} height={18} />
                          </Flex>
                          <Box minW={0}>
                            <Flex wrap="wrap" align="center" gap={2}>
                              <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                                {presc.profissional?.nome}
                              </Text>
                              {presc.tipo === TipoPrescricao.EXTRA ? (
                                <Badge
                                  colorPalette="amber"
                                  variant="subtle"
                                  rounded="sm"
                                  px={2}
                                  py={0.5}
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  textTransform="uppercase"
                                >
                                  Extra (complementar)
                                </Badge>
                              ) : (
                                <Badge
                                  colorPalette="brand"
                                  variant="subtle"
                                  rounded="sm"
                                  px={2}
                                  py={0.5}
                                  fontSize="10px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  textTransform="uppercase"
                                >
                                  {rotuloTipoPrescricao(presc.tipo)}
                                </Badge>
                              )}
                              <Badge
                                colorPalette={statusColorPalette(situacaoPrescricao(presc))}
                                variant="subtle"
                                rounded="sm"
                                px={2}
                                py={0.5}
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                              >
                                {rotuloSituacaoPrescricao(presc)}
                              </Badge>
                            </Flex>
                            <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color="fg.muted" mt={0.5}>
                              {presc.profissional?.conselho?.sigla || 'REG'}: {presc.profissional?.registro_conselho || 'N/I'}
                            </Text>
                          </Box>
                        </HStack>

                        <HStack gap={3} ml="auto">
                          <VStack align="flex-end" gap={1}>
                            <HStack
                              gap={1.5}
                              fontSize="11px"
                              fontFamily="mono"
                              fontWeight="600"
                              color="fg.secondary"
                              fontVariantNumeric="tabular-nums"
                            >
                              <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                                <Icon icon="lucide:calendar" width={13} height={13} />
                              </Box>
                              <Text>
                                {new Date(presc.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                              </Text>
                            </HStack>
                            {presc.vigencia_inicio && presc.vigencia_fim && (
                              <Text fontSize="10px" color="fg.muted" fontVariantNumeric="tabular-nums">
                                Vigência: {new Date(presc.vigencia_inicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} até {new Date(presc.vigencia_fim).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                              </Text>
                            )}
                            <Badge
                              variant="subtle"
                              colorPalette="gray"
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              px={2}
                              py={0.5}
                              rounded="sm"
                              fontVariantNumeric="tabular-nums"
                            >
                              ID: {presc.id}
                            </Badge>
                          </VStack>

                          <HStack gap={1}>
                            <Can permission='prescricao:ler'>
                              <IconButton
                                type="button"
                                variant="ghost"
                                h="30px"
                                w="30px"
                                minW="30px"
                                onClick={() => handleVerDetalhes(presc)}
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'brand.600', _dark: 'brand.400' },
                                  bg: { base: 'brand.50', _dark: 'brand.950/35' },
                                }}
                                rounded="sm"
                                title="Ver Detalhes"
                                aria-label="Ver Detalhes"
                              >
                                <Icon icon="lucide:eye" width={15} height={15} />
                              </IconButton>
                            </Can>
                            <Can permission='prescricao:criar'>
                              <IconButton
                                type="button"
                                variant="ghost"
                                h="30px"
                                w="30px"
                                minW="30px"
                                onClick={() => {
                                  if (internacao.status !== StatusInternacao.ATIVA) {
                                    toast.error('A internação não está ativa.');
                                    return;
                                  }
                                  handleRepetirPrescricao(presc);
                                }}
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'amber.600', _dark: 'amber.400' },
                                  bg: { base: 'amber.50', _dark: 'amber.950/35' },
                                }}
                                rounded="sm"
                                disabled={loading || erroCarregamento}
                                title={principalVigente ? 'Copiar como Prescrição Extra' : 'Repetir esta Prescrição'}
                                aria-label={principalVigente ? 'Copiar como Prescrição Extra' : 'Repetir esta Prescrição'}
                              >
                                <Icon icon="lucide:rotate-ccw" width={15} height={15} />
                              </IconButton>
                            </Can>
                            <Can permission='prescricao:cancelar'>
                              {['ATIVA', 'PROGRAMADA'].includes(situacaoPrescricao(presc)) && (
                                <>
                                  <IconButton
                                    type="button"
                                    variant="ghost"
                                    h="30px"
                                    w="30px"
                                    minW="30px"
                                    onClick={() => setPrescricaoParaCancelarItens(presc)}
                                    color="fg.muted"
                                    _hover={{
                                      color: { base: 'amber.600', _dark: 'amber.400' },
                                      bg: { base: 'amber.50', _dark: 'amber.950/35' },
                                    }}
                                    rounded="sm"
                                    title="Cancelar itens da prescrição"
                                    aria-label="Cancelar itens da prescrição"
                                  >
                                    <Icon icon="lucide:list-x" width={15} height={15} />
                                  </IconButton>
                                  <IconButton
                                    type="button"
                                    variant="ghost"
                                    h="30px"
                                    w="30px"
                                    minW="30px"
                                    onClick={() => {
                                      setPrescricaoParaCancelar(presc);
                                      setMotivoCancelamento('');
                                    }}
                                    color="fg.muted"
                                    _hover={{
                                      color: { base: 'rose.600', _dark: 'rose.400' },
                                      bg: { base: 'rose.50', _dark: 'rose.950/35' },
                                    }}
                                    rounded="sm"
                                    title="Cancelar prescrição inteira"
                                    aria-label="Cancelar prescrição inteira"
                                  >
                                    <Icon icon="lucide:ban" width={15} height={15} />
                                  </IconButton>
                                </>
                              )}
                            </Can>
                          </HStack>
                        </HStack>
                      </Flex>
                    </Box>
                  ))}
                </Stack>
              )}
            </Stack>
          </Box>

          {/* Rodapé / Paginação */}
          <Box
            px={6}
            py={3.5}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            mt="auto"
          >
            <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} totalRegistros={total} onPageChange={setPagina} />
          </Box>
        </Flex>
      </Flex>

      {isPrescricaoViewOpen && prescricaoSelecionada && (
        <PrescricaoViewModal
          isOpen={isPrescricaoViewOpen}
          onClose={() => {
            const currentPresc = prescricaoSelecionada;
            setIsPrescricaoViewOpen(false);

            // Cadeia sequencial: Antimicrobiano -> Hemoterapia -> Psicotrópico
            const itensAtivosPresc = (currentPresc?.itens || []).filter(it => !it.cancelado);
            const temAntimicrobiano = itensAtivosPresc.some(it => {
              const d = typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;
              return d?.is_antimicrobiano;
            });

            const temHemoterapia = itensAtivosPresc.some(it => it.item_tipo === ItemTipo.HEMOTERAPIA);

            const temPsicotropico = itensAtivosPresc.some(it => {
              const d = typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;
              return d?.is_psicotropico;
            });

            if (temAntimicrobiano) {
              setAntiModalPresc(currentPresc);
            } else if (temHemoterapia) {
              setHemoModalPresc(currentPresc);
            } else if (temPsicotropico) {
              setPsicotropicoModalPresc(currentPresc);
            }
          }}
          prescricao={prescricaoSelecionada}
          internacao={internacao}
        />
      )}

      {antiModalPresc && (
        <CartaAntimicrobianoViewModal
          isOpen={true}
          onClose={() => {
            const currentPresc = antiModalPresc;
            setAntiModalPresc(null);

            const temHemoterapia = currentPresc?.itens?.some(it => it.item_tipo === ItemTipo.HEMOTERAPIA);
            const temPsicotropico = currentPresc?.itens?.some(it => {
              const d = typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;
              return d?.is_psicotropico;
            });

            if (temHemoterapia) {
              setHemoModalPresc(currentPresc);
            } else if (temPsicotropico) {
              setPsicotropicoModalPresc(currentPresc);
            }
          }}
          prescricao={antiModalPresc}
          internacao={internacao}
        />
      )}

      {hemoModalPresc && (
        <FichaHemoterapiaViewModal
          isOpen={true}
          onClose={() => {
            const currentPresc = hemoModalPresc;
            setHemoModalPresc(null);

            const temPsicotropico = currentPresc?.itens?.some(it => {
              const d = typeof it.detalhes_json === 'string' ? JSON.parse(it.detalhes_json) : it.detalhes_json;
              return d?.is_psicotropico;
            });

            if (temPsicotropico) {
              setPsicotropicoModalPresc(currentPresc);
            }
          }}
          prescricao={hemoModalPresc}
          internacao={internacao}
        />
      )}

      {psicotropicoModalPresc && (
        <ReceituarioPsicotropicoViewModal
          isOpen={true}
          onClose={() => setPsicotropicoModalPresc(null)}
          prescricao={psicotropicoModalPresc}
          internacao={internacao}
        />
      )}

      {isNovaPrescricaoOpen && (
        <NovaPrescricaoModal
          isOpen={isNovaPrescricaoOpen}
          onClose={() => {
            setIsNovaPrescricaoOpen(false);
            setDadosParaRepetir(null);
          }}
          internacao={{ ...internacao, status_prescricao: principalVigente ? StatusPrescricao.VALIDA : (internacao.status_prescricao === StatusPrescricao.NAO_EXISTE ? StatusPrescricao.NAO_EXISTE : StatusPrescricao.VENCIDA) }}
          onSuccess={() => {
            carregarPrescricoes();
            if (onSuccess) onSuccess();
          }}
          initialData={dadosParaRepetir}
          tipo={dadosParaRepetir?.tipo}
        />
      )}

      {prescricaoParaCancelarItens && (
        <CancelarItensPrescricaoModal
          isOpen
          prescricao={prescricaoParaCancelarItens}
          onClose={() => setPrescricaoParaCancelarItens(null)}
          onSuccess={async () => {
            await carregarPrescricoes();
            onSuccess?.();
          }}
        />
      )}

      {prescricaoParaCancelar && (
        <Flex
          position="fixed"
          inset="0"
          zIndex={120}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          p={4}
          backdropFilter="blur(2px)"
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          <Flex
            direction="column"
            w="full"
            maxW="md"
            maxH="90vh"
            rounded="md"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'rose.600', _dark: 'rose.400' }}
            bg="bg.surface"
            color="fg.primary"
            shadow="xl"
            overflow="hidden"
          >
            <Flex
              px={6}
              py={4}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              align="flex-start"
              justify="space-between"
              gap={3}
            >
              <Box>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={{ base: 'rose.600', _dark: 'rose.400' }}
                  mb={0.5}
                >
                  AÇÃO DESTRUTIVA • CANCELAMENTO
                </Text>
                <Heading
                  as="h3"
                  fontSize="lg"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Cancelar prescrição{' '}
                  <Box as="span" fontFamily="mono" fontVariantNumeric="tabular-nums">
                    #{prescricaoParaCancelar.id}
                  </Box>
                </Heading>
                <Text mt={1} fontSize="xs" color="fg.muted">
                  O registro clínico será preservado e marcado como cancelado. Informe a justificativa.
                </Text>
              </Box>
              <IconButton
                type="button"
                variant="ghost"
                disabled={cancelando}
                onClick={() => setPrescricaoParaCancelar(null)}
                aria-label="Fechar modal de cancelamento"
                h="30px"
                w="30px"
                minW="30px"
                rounded="sm"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </Flex>

            <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
              <Text
                as="label"
                display="block"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.08em"
                color="fg.muted"
                mb={1.5}
              >
                Justificativa do cancelamento{' '}
                <Box as="span" color={{ base: 'rose.600', _dark: 'rose.400' }}>*</Box>
              </Text>
              <Textarea
                value={motivoCancelamento}
                onChange={(event) => setMotivoCancelamento(event.target.value)}
                rows={4}
                maxLength={2000}
                resize="none"
                rounded="sm"
                borderColor="border.subtle"
                bg="bg.surface"
                p={3}
                fontSize="sm"
                color="fg.primary"
                _focus={{ borderColor: 'border.strong' }}
                placeholder="Motivo do cancelamento"
              />
            </Box>

            <Flex
              px={6}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              justify="flex-end"
              gap={2.5}
            >
              <Button
                type="button"
                variant="outline"
                h="36px"
                disabled={cancelando}
                onClick={() => setPrescricaoParaCancelar(null)}
                rounded="sm"
                px={4}
                fontSize="xs"
                fontWeight="semibold"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
              >
                Voltar
              </Button>
              <Button
                type="button"
                h="36px"
                disabled={cancelando || motivoCancelamento.trim().length < 3}
                onClick={handleCancelarPrescricao}
                rounded="sm"
                px={4}
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'rose.600', _dark: 'rose.500' }}
                color="white"
                _hover={{ bg: { base: 'rose.700', _dark: 'rose.400' } }}
              >
                {cancelando ? 'Cancelando...' : 'Confirmar cancelamento'}
              </Button>
            </Flex>
          </Flex>
        </Flex>
      )}
    </>
  );
}
