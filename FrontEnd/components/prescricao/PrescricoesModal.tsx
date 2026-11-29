import { useEffect, useState } from 'react';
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

interface PrescricoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  internacao: Internacao;
  onSuccess?: () => void;
}

export function PrescricoesModal({ isOpen, onClose, internacao, onSuccess }: PrescricoesModalProps) {
  const [prescricoes, setPrescricoes] = useState<Prescricao[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [filtroDataInicio, setFiltroDataInicio] = useState(new Date().toISOString().split('T')[0]);
  const [filtroDataFim, setFiltroDataFim] = useState(new Date().toISOString().split('T')[0]);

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
  }, [isOpen, pagina, filtroDataInicio, filtroDataFim]);

  async function carregarPrescricoes() {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const res = await prescricaoService.listar(
        internacao.id,
        skip,
        limit,
        filtroDataInicio || undefined,
        filtroDataFim || undefined
      );
      setPrescricoes(res.dados);
      setTotal(res.total);
      setTotalPaginas(res.total_paginas);
    } catch (error) {
      console.error('Erro ao carregar prescrições:', error);
      toast.error('Erro ao carregar histórico de prescrições.');
    } finally {
      setLoading(false);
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
      tipo: internacao.status_prescricao === StatusPrescricao.VALIDA ? TipoPrescricao.EXTRA : TipoPrescricao.ATUAL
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

  const statusColorPalette = (statusPrescricao: StatusPrescricaoClinica): string => {
    const estilos: Record<StatusPrescricaoClinica, string> = {
      [StatusPrescricaoClinica.RASCUNHO]: 'slate',
      [StatusPrescricaoClinica.ATIVA]: 'emerald',
      [StatusPrescricaoClinica.SUBSTITUIDA]: 'blue',
      [StatusPrescricaoClinica.SUSPENSA]: 'amber',
      [StatusPrescricaoClinica.CANCELADA]: 'rose',
      [StatusPrescricaoClinica.EXPIRADA]: 'orange',
    };
    return estilos[statusPrescricao] || 'slate';
  };

  const getStatusPrescricao = () => {
    if (internacao.status !== StatusInternacao.ATIVA) {
      return {
        label: `Internação - ${internacao.status}`,
        description: 'Não é possível prescrever para uma internação finalizada.',
        bg: { base: 'slate.100', _dark: 'slate.800' },
        color: { base: 'slate.600', _dark: 'slate.300' },
        borderColor: { base: 'slate.200', _dark: 'slate.700' },
        icon: <Icon icon="lucide:ban" width={16} height={16} />,
        desabilitarNova: true
      };
    }

    if (internacao.status_prescricao === StatusPrescricao.NAO_EXISTE) {
      return {
        label: 'Sem Prescrição Ativa',
        description: 'Não há registros de prescrição para esta internação.',
        bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.2)' },
        color: { base: 'amber.600', _dark: 'amber.300' },
        borderColor: { base: 'amber.100', _dark: 'rgba(146, 64, 14, 0.5)' },
        icon: <Icon icon="lucide:alert-circle" width={16} height={16} />
      };
    }

    if (internacao.status_prescricao === StatusPrescricao.VALIDA) {
      return {
        label: 'Prescrição Válida',
        description: `Prescrição atual válida desde ${new Date(internacao.data_ultima_prescricao || '').toLocaleString('pt-BR')}.`,
        bg: { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.2)' },
        color: { base: 'emerald.600', _dark: 'emerald.300' },
        borderColor: { base: 'emerald.100', _dark: 'rgba(6, 95, 70, 0.5)' },
        icon: <Icon icon="lucide:check-circle-2" width={16} height={16} />,
        desabilitarNova: true
      };
    }

    return {
      label: 'Prescrição Vencida',
      description: `A última prescrição foi realizada em ${new Date(internacao.data_ultima_prescricao || '').toLocaleString('pt-BR')}`,
      bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
      color: { base: 'rose.600', _dark: 'rose.300' },
      borderColor: { base: 'rose.100', _dark: 'rgba(159, 18, 57, 0.5)' },
      icon: <Icon icon="lucide:clock" width={16} height={16} />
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
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
      >
        <Flex
          direction="column"
          bg="bg.surface"
          rounded="2xl"
          w="full"
          maxW="4xl"
          h={{ base: '92vh', sm: '85vh' }}
          shadow="2xl"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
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
            bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
            flexShrink={0}
          >
            <HStack gap={3} minW={0}>
              <Flex
                w={11}
                h={11}
                rounded="xl"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                align="center"
                justify="center"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                flexShrink={0}
              >
                <Icon icon="material-symbols-light:prescriptions" width={24} height={24} />
              </Flex>
              <Box minW={0}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  Prescrições Médicas
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt={0.5} truncate>
                  Paciente:{' '}
                  <Box as="span" fontWeight="semibold" color="fg.secondary">
                    {internacao.paciente?.nome}
                  </Box>
                </Text>
              </Box>
            </HStack>

            <HStack gap={2.5} w={{ base: 'full', sm: 'auto' }}>
              <Can permission='prescricao:criar'>
                <Button
                  type="button"
                  size="sm"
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
                  py={2.5}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  colorPalette={status.desabilitarNova ? 'slate' : 'blue'}
                  bg={status.desabilitarNova ? { base: 'slate.200', _dark: 'slate.800' } : 'blue.600'}
                  color={status.desabilitarNova ? 'slate.400' : 'white'}
                  _hover={status.desabilitarNova ? undefined : { bg: 'blue.700' }}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Nova Prescrição
                </Button>
              </Can>
              <IconButton
                type="button"
                variant="ghost"
                onClick={onClose}
                aria-label="Fechar modal"
                ml="auto"
                rounded="xl"
                color="fg.muted"
                _hover={{ color: 'fg.primary', bg: { base: 'slate.200', _dark: 'slate.800' } }}
              >
                <Icon icon="lucide:x" width={20} height={20} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Banner de Status da Prescrição */}
          <Flex
            px={6}
            py={2.5}
            borderBottomWidth="1px"
            borderColor={status.borderColor}
            bg={status.bg}
            color={status.color}
            align="center"
            gap={2.5}
            flexShrink={0}
          >
            <Box flexShrink={0}>{status.icon}</Box>
            <Flex direction={{ base: 'column', sm: 'row' }} align={{ sm: 'center' }} gap={{ base: 0.5, sm: 2.5 }} fontSize="xs">
              <Text fontWeight="bold">{status.label}</Text>
              <Box display={{ base: 'none', sm: 'block' }} w={1} h={1} rounded="full" bg="currentColor" opacity={0.4} />
              <Text fontWeight="medium" opacity={0.9}>{status.description}</Text>
            </Flex>
          </Flex>

          {/* Barra de Filtros */}
          <Box
            px={6}
            py={3.5}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            flexShrink={0}
          >
            <Flex direction={{ base: 'column', sm: 'row' }} gap={3} align="flex-end">
              <Grid flex="1" templateColumns="repeat(2, 1fr)" gap={3} w="full">
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Início
                  </Text>
                  <Box position="relative">
                    <Flex
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:calendar" width={16} height={16} />
                    </Flex>
                    <Input
                      type="date"
                      value={filtroDataInicio}
                      onChange={(e) => {
                        setFiltroDataInicio(e.target.value);
                        setPagina(1);
                      }}
                      pl={10}
                      pr={3.5}
                      py={2}
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
                      color="fg.primary"
                    />
                  </Box>
                </Box>
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Fim
                  </Text>
                  <Box position="relative">
                    <Flex
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:calendar" width={16} height={16} />
                    </Flex>
                    <Input
                      type="date"
                      value={filtroDataFim}
                      onChange={(e) => {
                        setFiltroDataFim(e.target.value);
                        setPagina(1);
                      }}
                      pl={10}
                      pr={3.5}
                      py={2}
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
                      color="fg.primary"
                    />
                  </Box>
                </Box>
              </Grid>

              <IconButton
                type="button"
                variant="subtle"
                onClick={() => {
                  setFiltroDataInicio(new Date().toISOString().split('T')[0]);
                  setFiltroDataFim(new Date().toISOString().split('T')[0]);
                  setPagina(1);
                }}
                px={3}
                py={2}
                bg={{ base: 'slate.100', _dark: 'slate.800' }}
                color="fg.secondary"
                _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
                rounded="xl"
                title="Limpar Filtros"
                aria-label="Limpar Filtros"
              >
                <Icon icon="lucide:rotate-ccw" width={16} height={16} />
              </IconButton>
            </Flex>
          </Box>

          {/* Corpo Rolável: Tratamentos Antimicrobianos + Listagem de Prescrições */}
          <Box flex="1" overflowY="auto" p={{ base: 4, sm: 6 }}>
            <Stack gap={4}>
              <AcompanhamentoAntimicrobiano internacaoId={internacao.id} />

              {loading ? (
                <VStack justify="center" h={48} gap={3}>
                  <Spinner size="lg" color="blue.600" borderWidth="3px" />
                  <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                    Carregando prescrições...
                  </Text>
                </VStack>
              ) : prescricoes.length === 0 ? (
                <VStack
                  justify="center"
                  h={56}
                  textAlign="center"
                  bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.2)' }}
                  rounded="2xl"
                  borderWidth="1px"
                  borderStyle="dashed"
                  borderColor="border.subtle"
                  p={6}
                  gap={1}
                >
                  <Flex
                    w={12}
                    h={12}
                    bg={{ base: 'slate.100', _dark: 'slate.800' }}
                    rounded="2xl"
                    align="center"
                    justify="center"
                    mb={2}
                    color="fg.muted"
                  >
                    <Icon icon="lucide:file-text" width={24} height={24} />
                  </Flex>
                  <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.secondary">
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
                      rounded="2xl"
                      p={4}
                      shadow="xs"
                      _hover={{ borderColor: 'border.strong' }}
                      transition="all 0.15s"
                    >
                      <Flex wrap="wrap" align="center" justify="space-between" gap={3}>
                        <HStack gap={3.5} cursor="pointer" minW={0} onClick={() => handleVerDetalhes(presc)}>
                          <Flex
                            w={10}
                            h={10}
                            rounded="xl"
                            bg={{ base: 'slate.100', _dark: 'slate.800' }}
                            align="center"
                            justify="center"
                            color="fg.muted"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:user" width={20} height={20} />
                          </Flex>
                          <Box minW={0}>
                            <Flex wrap="wrap" align="center" gap={2}>
                              <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                                {presc.profissional?.nome}
                              </Text>
                              {presc.tipo === TipoPrescricao.EXTRA ? (
                                <Badge colorPalette="purple" variant="subtle" rounded="md" px={2} py={0.5} fontSize="xs" fontWeight="semibold">
                                  Extra
                                </Badge>
                              ) : (
                                <Badge colorPalette="blue" variant="subtle" rounded="md" px={2} py={0.5} fontSize="xs" fontWeight="semibold">
                                  Atual
                                </Badge>
                              )}
                              <Badge
                                colorPalette={statusColorPalette(presc.status)}
                                variant="subtle"
                                rounded="md"
                                px={2}
                                py={0.5}
                                fontSize="xs"
                                fontWeight="semibold"
                              >
                                {presc.status}
                              </Badge>
                            </Flex>
                            <Text fontSize="xs" color="fg.muted" fontWeight="medium" mt={0.5}>
                              {presc.profissional?.conselho?.sigla || 'REG'}: {presc.profissional?.registro_conselho || 'N/I'}
                            </Text>
                          </Box>
                        </HStack>

                        <HStack gap={3} ml="auto">
                          <VStack align="flex-end" gap={1}>
                            <HStack gap={1.5} fontSize="xs" fontWeight="semibold" color="fg.secondary" fontVariantNumeric="tabular-nums">
                              <Box color="blue.500">
                                <Icon icon="lucide:calendar" width={14} height={14} />
                              </Box>
                              <Text>
                                {new Date(presc.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                              </Text>
                            </HStack>
                            <Badge
                              variant="subtle"
                              colorPalette="slate"
                              fontSize="11px"
                              fontFamily="mono"
                              fontWeight="semibold"
                              px={2}
                              py={0.5}
                              rounded="md"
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
                                size="sm"
                                onClick={() => handleVerDetalhes(presc)}
                                color="fg.muted"
                                _hover={{ color: 'blue.600', bg: { base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' } }}
                                rounded="xl"
                                title="Ver Detalhes"
                                aria-label="Ver Detalhes"
                              >
                                <Icon icon="lucide:eye" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission='prescricao:criar'>
                              <IconButton
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  if (internacao.status !== StatusInternacao.ATIVA) {
                                    toast.error('A internação não está ativa.');
                                    return;
                                  }
                                  handleRepetirPrescricao(presc);
                                }}
                                color="fg.muted"
                                _hover={{ color: 'amber.600', bg: { base: 'amber.50', _dark: 'rgba(120, 53, 15, 0.2)' } }}
                                rounded="xl"
                                title={internacao.status_prescricao === StatusPrescricao.VALIDA ? 'Copiar como Prescrição Extra' : 'Repetir esta Prescrição'}
                                aria-label={internacao.status_prescricao === StatusPrescricao.VALIDA ? 'Copiar como Prescrição Extra' : 'Repetir esta Prescrição'}
                              >
                                <Icon icon="lucide:rotate-ccw" width={16} height={16} />
                              </IconButton>
                            </Can>
                            <Can permission='prescricao:atualizar'>
                              {presc.status === StatusPrescricaoClinica.ATIVA && (
                                <>
                                  <IconButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setPrescricaoParaCancelarItens(presc)}
                                    color="fg.muted"
                                    _hover={{ color: 'orange.600', bg: { base: 'orange.50', _dark: 'rgba(154, 52, 18, 0.2)' } }}
                                    rounded="xl"
                                    title="Cancelar itens da prescrição"
                                    aria-label="Cancelar itens da prescrição"
                                  >
                                    <Icon icon="lucide:list-x" width={16} height={16} />
                                  </IconButton>
                                  <IconButton
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setPrescricaoParaCancelar(presc);
                                      setMotivoCancelamento('');
                                    }}
                                    color="fg.muted"
                                    _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' } }}
                                    rounded="xl"
                                    title="Cancelar prescrição inteira"
                                    aria-label="Cancelar prescrição inteira"
                                  >
                                    <Icon icon="lucide:ban" width={16} height={16} />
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
            px={5}
            py={3.5}
            bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.4)' }}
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
          internacao={internacao}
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
          bg="rgba(15, 23, 42, 0.6)"
          p={4}
          backdropFilter="blur(4px)"
        >
          <Box
            w="full"
            maxW="md"
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            p={6}
            shadow="2xl"
          >
            <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.primary">
              Cancelar prescrição #{prescricaoParaCancelar.id}
            </Heading>
            <Text mt={1.5} fontSize="xs" color="fg.muted">
              O registro clínico será preservado e marcado como cancelado. Informe a justificativa.
            </Text>
            <Textarea
              value={motivoCancelamento}
              onChange={(event) => setMotivoCancelamento(event.target.value)}
              rows={4}
              maxLength={2000}
              mt={4}
              resize="none"
              rounded="xl"
              borderColor="border.subtle"
              bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
              p={3}
              fontSize="sm"
              color="fg.primary"
              placeholder="Motivo do cancelamento"
            />
            <HStack mt={5} justify="flex-end" gap={2.5}>
              <Button
                type="button"
                variant="subtle"
                size="sm"
                disabled={cancelando}
                onClick={() => setPrescricaoParaCancelar(null)}
                rounded="xl"
                px={4}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'slate.100', _dark: 'slate.800' }}
                color="fg.secondary"
                _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
              >
                Voltar
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={cancelando || motivoCancelamento.trim().length < 3}
                onClick={handleCancelarPrescricao}
                rounded="xl"
                px={4}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                bg="rose.600"
                color="white"
                _hover={{ bg: 'rose.700' }}
              >
                {cancelando ? 'Cancelando...' : 'Confirmar cancelamento'}
              </Button>
            </HStack>
          </Box>
        </Flex>
      )}
    </>
  );
}
