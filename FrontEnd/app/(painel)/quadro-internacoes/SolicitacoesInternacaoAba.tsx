'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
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
  chakra,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import { Can } from '@/components/Can';
import { EmptyState } from '@/components/Skeleton';
import { laudoAihService } from '@/services/laudoAihService';
import type { LaudoAih, StatusLaudoAih } from '@/types/internacao/laudoAih';
import { getApiErrorMessage } from '@/utils/apiError';
import { maskCPF } from '@/utils/masks';

const LaudoAihViewModal = dynamic(() =>
  import('@/components/atendimento/LaudoAihViewModal').then((m) => m.LaudoAihViewModal),
);

interface SolicitacoesInternacaoAbaProps {
  revisao: number;
  onConcluirInternacao: (solicitacao: LaudoAih) => void;
  onAtualizado: () => void;
}

const STATUS_BADGE: Record<
  StatusLaudoAih,
  {
    label: string;
    colorPalette: 'amber' | 'emerald' | 'rose';
    accentColor: { base: string; _dark: string };
    icone: string;
  }
> = {
  SOLICITADA: {
    label: 'Aguardando Internação',
    colorPalette: 'amber',
    accentColor: { base: 'amber.500', _dark: 'amber.400' },
    icone: 'lucide:clock',
  },
  INTERNADA: {
    label: 'Internada',
    colorPalette: 'emerald',
    accentColor: { base: 'emerald.500', _dark: 'emerald.400' },
    icone: 'lucide:check-circle-2',
  },
  CANCELADA: {
    label: 'Cancelada',
    colorPalette: 'rose',
    accentColor: { base: 'rose.500', _dark: 'rose.400' },
    icone: 'lucide:x-circle',
  },
};

const CHIPS_STATUS: {
  valor: StatusLaudoAih | '';
  label: string;
  icone: string;
  palette: 'amber' | 'emerald' | 'rose' | 'brand';
}[] = [
  { valor: 'SOLICITADA', label: 'Aguardando', icone: 'lucide:clock', palette: 'amber' },
  { valor: 'INTERNADA', label: 'Internadas', icone: 'lucide:check-circle-2', palette: 'emerald' },
  { valor: 'CANCELADA', label: 'Canceladas', icone: 'lucide:x-circle', palette: 'rose' },
  { valor: '', label: 'Todas', icone: 'lucide:layers', palette: 'brand' },
];

function formatarDataHora(iso?: string) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function obterIniciais(nome?: string) {
  if (!nome) return 'PC';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function SolicitacoesInternacaoAba({
  revisao,
  onConcluirInternacao,
  onAtualizado,
}: SolicitacoesInternacaoAbaProps) {
  const [statusFiltro, setStatusFiltro] = useState<StatusLaudoAih | ''>('SOLICITADA');
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [itens, setItens] = useState<LaudoAih[]>([]);
  const [total, setTotal] = useState(0);

  const [laudoVisualizando, setLaudoVisualizando] = useState<LaudoAih | null>(null);
  const [laudoCancelando, setLaudoCancelando] = useState<LaudoAih | null>(null);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');
  const [salvandoCancelamento, setSalvandoCancelamento] = useState(false);

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      const res = await laudoAihService.listar({
        skip: 0,
        limit: 100,
        status: statusFiltro || undefined,
        busca: busca.trim() || undefined,
      });
      setItens(res.dados || []);
      setTotal(res.total || 0);
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Erro ao carregar solicitações de internação.'));
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(
      () => {
        carregar();
      },
      busca ? 250 : 0,
    );
    return () => clearTimeout(timer);
  }, [statusFiltro, busca, revisao]);

  const confirmarCancelamento = async () => {
    if (!laudoCancelando) return;
    if (!motivoCancelamento.trim()) {
      toast.error('Informe o motivo do cancelamento.');
      return;
    }
    setSalvandoCancelamento(true);
    try {
      await laudoAihService.cancelar(laudoCancelando.id, motivoCancelamento.trim());
      toast.success('Solicitação de internação cancelada.');
      setLaudoCancelando(null);
      setMotivoCancelamento('');
      onAtualizado();
      carregar();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao cancelar solicitação.'));
    } finally {
      setSalvandoCancelamento(false);
    }
  };

  return (
    <Flex
      direction="column"
      flex={1}
      minH={0}
      bg="bg.surface"
      overflow="hidden"
    >
      {/* Barra de Comando: Chips de Status + Busca Rápida */}
      <Flex
        px={{ base: 5, md: 7 }}
        py={3.5}
        gap={3}
        direction={{ base: 'column', lg: 'row' }}
        align={{ lg: 'center' }}
        justify="space-between"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        flexShrink={0}
      >
        <Flex flexWrap="wrap" align="center" gap={1.5}>
          {CHIPS_STATUS.map((chip) => {
            const ativo = statusFiltro === chip.valor;
            return (
              <chakra.button
                key={chip.label}
                type="button"
                onClick={() => setStatusFiltro(chip.valor)}
                aria-pressed={ativo}
                display="inline-flex"
                alignItems="center"
                gap={1.5}
                px={3}
                py={1.5}
                rounded="sm"
                borderWidth="1px"
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.06em"
                cursor="pointer"
                transition="background-color 0.15s, border-color 0.15s, color 0.15s"
                bg={
                  ativo
                    ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` }
                    : 'bg.surface'
                }
                borderColor={
                  ativo
                    ? { base: `${chip.palette}.600`, _dark: `${chip.palette}.500` }
                    : 'border.subtle'
                }
                color={ativo ? 'white' : 'fg.secondary'}
                _hover={
                  ativo
                    ? undefined
                    : { bg: 'bg.muted', borderColor: 'border.strong', color: 'fg.primary' }
                }
                _focusVisible={{ outline: '2px solid', outlineColor: 'brand.500', outlineOffset: '2px' }}
              >
                <Icon icon={chip.icone} width={13} height={13} />
                <Text as="span">{chip.label}</Text>
              </chakra.button>
            );
          })}
        </Flex>

        <Flex align="center" gap={2.5} flex={{ base: 1, lg: 'none' }} w={{ base: 'full', lg: 'auto' }}>
          <Box position="relative" flex={1} w={{ lg: '300px' }}>
            <Box
              position="absolute"
              left={3}
              top="50%"
              transform="translateY(-50%)"
              color="fg.muted"
              pointerEvents="none"
              zIndex={1}
            >
              <Icon icon="lucide:search" width={14} height={14} />
            </Box>
            <Input
              size="sm"
              h="36px"
              pl={9}
              pr={busca ? 8 : 3}
              rounded="sm"
              bg="bg.surface"
              borderColor="border.subtle"
              color="fg.primary"
              fontSize="xs"
              placeholder="Buscar paciente, CPF, prontuário ou médico..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
            />
            {busca && (
              <chakra.button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setBusca('')}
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

          <Badge
            rounded="sm"
            px={2.5}
            py={1}
            fontSize="11px"
            fontFamily="mono"
            fontWeight="700"
            fontVariantNumeric="tabular-nums"
            letterSpacing="0.04em"
            bg="bg.surface"
            color="fg.secondary"
            borderWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
          >
            {total} {total === 1 ? 'registro' : 'registros'}
          </Badge>
        </Flex>
      </Flex>

      {/* Lista de Cards Clínicos de Solicitação */}
      <Box flex={1} overflowY="auto" minH={0} bg="bg.canvas" px={{ base: 5, md: 7 }} py={5}>
        {carregando ? (
          <Flex align="center" justify="center" py={16} gap={3}>
            <Spinner size="sm" color={{ base: 'brand.600', _dark: 'brand.400' }} />
            <Text fontSize="xs" fontFamily="mono" color="fg.muted">
              Carregando solicitações...
            </Text>
          </Flex>
        ) : erro ? (
          <HStack
            px={3.5}
            py={2.5}
            bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
            color={{ base: 'rose.700', _dark: 'rose.300' }}
            borderWidth="1px"
            borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
            borderLeftWidth="3px"
            borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
            rounded="sm"
            fontSize="xs"
            gap={2.5}
          >
            <Icon icon="lucide:alert-circle" width={15} height={15} />
            <Text fontWeight="medium">{erro}</Text>
          </HStack>
        ) : itens.length === 0 ? (
          <Flex h="full" align="center" justify="center" py={10}>
            <EmptyState
              title="Nenhuma solicitação encontrada"
              description={
                statusFiltro === 'SOLICITADA'
                  ? 'Não há pacientes aguardando conclusão de internação no momento.'
                  : 'Nenhum registro corresponde aos filtros selecionados.'
              }
              icon={<Icon icon="lucide:clipboard-plus" width={28} height={28} />}
            />
          </Flex>
        ) : (
          <Stack gap={3}>
            {itens.map((item) => {
              const badge = STATUS_BADGE[item.status] || {
                label: item.status,
                colorPalette: 'amber' as const,
                accentColor: { base: 'amber.500', _dark: 'amber.400' },
                icone: 'lucide:info',
              };
              const isAguardando = item.status === 'SOLICITADA';

              return (
                <Box
                  key={item.id}
                  rounded="sm"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  borderLeftWidth="3px"
                  borderLeftColor={badge.accentColor}
                  bg="bg.surface"
                  p={{ base: 4, sm: 4.5 }}
                  transition="border-color 0.15s"
                  _hover={{
                    borderColor: 'border.strong',
                    borderLeftColor: badge.accentColor,
                  }}
                >
                  {/* Cabeçalho do Card */}
                  <Flex
                    direction={{ base: 'column', md: 'row' }}
                    align={{ md: 'center' }}
                    justify="space-between"
                    gap={3}
                  >
                    <Flex align="center" gap={3} minW={0}>
                      <Flex
                        w={10}
                        h={10}
                        rounded="sm"
                        bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                        color={{ base: 'brand.700', _dark: 'brand.300' }}
                        borderWidth="1px"
                        borderColor={{ base: 'brand.200', _dark: 'brand.800/60' }}
                        align="center"
                        justify="center"
                        fontFamily="mono"
                        fontWeight="700"
                        fontSize="xs"
                        flexShrink={0}
                      >
                        {obterIniciais(item.paciente?.nome)}
                      </Flex>
                      <Box minW={0}>
                        <Flex flexWrap="wrap" align="center" gap={2}>
                          <Heading as="h3" fontSize="sm" fontWeight="700" color="fg.primary" truncate>
                            {item.paciente?.nome || '—'}
                          </Heading>
                          <Badge
                            colorPalette={badge.colorPalette}
                            variant="subtle"
                            rounded="sm"
                            px={2}
                            py={0.5}
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.06em"
                            display="inline-flex"
                            alignItems="center"
                            gap={1}
                          >
                            <Icon icon={badge.icone} width={11} height={11} />
                            {badge.label}
                          </Badge>
                        </Flex>
                        <Flex
                          flexWrap="wrap"
                          align="center"
                          gap={2.5}
                          mt={1}
                          fontSize="11px"
                          fontFamily="mono"
                          color="fg.muted"
                          fontVariantNumeric="tabular-nums"
                        >
                          <Text>LAUDO #{item.id}</Text>
                          {item.paciente?.cpf && <Text>CPF: {maskCPF(item.paciente.cpf)}</Text>}
                          {item.paciente?.numero_prontuario && (
                            <Text>PRONT. {item.paciente.numero_prontuario}</Text>
                          )}
                          <HStack gap={1}>
                            <Icon icon="lucide:calendar-clock" width={12} height={12} />
                            <Text>{formatarDataHora(item.criado_em)}</Text>
                          </HStack>
                        </Flex>
                      </Box>
                    </Flex>

                    {/* Ações */}
                    <HStack gap={2} flexShrink={0} flexWrap="wrap">
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        rounded="sm"
                        h="32px"
                        px={3}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.secondary"
                        fontSize="xs"
                        fontWeight="600"
                        gap={1.5}
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                        onClick={() => setLaudoVisualizando(item)}
                      >
                        <Icon icon="lucide:file-text" width={14} height={14} />
                        Visualizar Laudo
                      </Button>

                      {isAguardando && (
                        <>
                          <Can permissions={['internacao:criar']}>
                            <Button
                              type="button"
                              size="xs"
                              rounded="sm"
                              h="32px"
                              px={3.5}
                              bg={{ base: 'brand.600', _dark: 'brand.500' }}
                              _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                              color="white"
                              fontSize="xs"
                              fontWeight="600"
                              letterSpacing="0.02em"
                              gap={1.5}
                              cursor="pointer"
                              onClick={() => onConcluirInternacao(item)}
                            >
                              <Icon icon="lucide:bed-double" width={14} height={14} />
                              Concluir Internação
                            </Button>
                          </Can>
                          <Can permissions={['internacao:criar', 'internacao:atualizar']}>
                            <Button
                              type="button"
                              size="xs"
                              h="32px"
                              px={3}
                              variant="outline"
                              rounded="sm"
                              bg="bg.surface"
                              borderColor={{ base: 'rose.200', _dark: 'rose.800/70' }}
                              color={{ base: 'rose.700', _dark: 'rose.300' }}
                              fontSize="xs"
                              fontWeight="600"
                              gap={1.5}
                              cursor="pointer"
                              aria-label="Cancelar solicitação"
                              title="Cancelar solicitação"
                              _hover={{
                                bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' },
                                borderColor: { base: 'rose.400', _dark: 'rose.600' },
                              }}
                              onClick={() => {
                                setLaudoCancelando(item);
                                setMotivoCancelamento('');
                              }}
                            >
                              <Icon icon="lucide:x-circle" width={14} height={14} />
                              Cancelar
                            </Button>
                          </Can>
                        </>
                      )}
                    </HStack>
                  </Flex>

                  {/* Metadados Clínicos em Grid */}
                  <Grid
                    templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', xl: 'repeat(4, 1fr)' }}
                    gap={2.5}
                    mt={3.5}
                    pt={3.5}
                    borderTopWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Box px={3} py={2.5} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        textTransform="uppercase"
                      >
                        Médico Solicitante
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color="fg.primary" truncate mt={1}>
                        {item.medico_solicitante?.nome || '—'}
                      </Text>
                      {item.especialidade?.nome && (
                        <Text fontSize="11px" color="fg.muted" truncate mt={0.5}>
                          {item.especialidade.nome}
                        </Text>
                      )}
                    </Box>

                    <Box px={3} py={2.5} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        textTransform="uppercase"
                      >
                        CID / Procedimento
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color="fg.primary" truncate mt={1}>
                        {item.cid_principal ? (
                          <>
                            <chakra.span fontFamily="mono" fontVariantNumeric="tabular-nums" fontWeight="700">
                              {item.cid_principal.codigo}
                            </chakra.span>
                            {' — '}
                            {item.cid_principal.descricao}
                          </>
                        ) : (
                          'CID não informado'
                        )}
                      </Text>
                      {item.procedimento?.nome && (
                        <Text fontSize="11px" color="fg.muted" truncate mt={0.5}>
                          {item.procedimento.nome}
                        </Text>
                      )}
                    </Box>

                    <Box px={3} py={2.5} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        textTransform="uppercase"
                      >
                        Clínica / Caráter
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color="fg.primary" truncate mt={1}>
                        {item.clinica?.nome || '—'}
                      </Text>
                      {item.carater?.nome && (
                        <Text fontSize="11px" color="fg.muted" truncate mt={0.5}>
                          {item.carater.nome}
                        </Text>
                      )}
                    </Box>

                    <Box px={3} py={2.5} rounded="sm" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Text
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.08em"
                        color="fg.muted"
                        textTransform="uppercase"
                      >
                        Setor Sugerido
                      </Text>
                      <Text fontSize="xs" fontWeight="600" color="fg.primary" truncate mt={1}>
                        {item.setor_sugerido?.nome || 'Não definido'}
                      </Text>
                      {item.status === 'CANCELADA' && item.motivo_cancelamento && (
                        <Text
                          fontSize="11px"
                          color={{ base: 'rose.700', _dark: 'rose.300' }}
                          truncate
                          mt={0.5}
                          title={item.motivo_cancelamento}
                        >
                          Motivo: {item.motivo_cancelamento}
                        </Text>
                      )}
                    </Box>
                  </Grid>
                </Box>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* Modal de Visualização / Reimpressão do Laudo AIH */}
      {laudoVisualizando && (
        <LaudoAihViewModal
          isOpen
          laudo={laudoVisualizando}
          onClose={() => setLaudoVisualizando(null)}
        />
      )}

      {/* Modal de Cancelamento da Solicitação */}
      {laudoCancelando && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={180}
          align="center"
          justify="center"
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          p={4}
        >
          <Flex
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            borderTopWidth="2.5px"
            borderTopColor={{ base: 'rose.600', _dark: 'rose.400' }}
            rounded="md"
            shadow="xl"
            w="full"
            maxW="md"
            direction="column"
            overflow="hidden"
            style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
          >
            {/* Cabeçalho Editorial */}
            <Flex
              px={6}
              py={4.5}
              borderBottomWidth="1px"
              borderColor="border.subtle"
              justify="space-between"
              align="flex-start"
              gap={4}
              flexShrink={0}
            >
              <Box minW={0}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={{ base: 'rose.600', _dark: 'rose.400' }}
                  mb={1}
                >
                  SOLICITAÇÃO DE INTERNAÇÃO • CANCELAMENTO
                </Text>
                <Heading
                  as="h2"
                  fontSize="xl"
                  fontWeight="700"
                  letterSpacing="-0.025em"
                  lineHeight="1.15"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Cancelar Solicitação
                </Heading>
                <Text fontSize="xs" color="fg.muted" mt={0.5} truncate>
                  Paciente:{' '}
                  <chakra.span fontWeight="600" color="fg.secondary">
                    {laudoCancelando.paciente?.nome || '—'}
                  </chakra.span>
                </Text>
              </Box>
              <IconButton
                type="button"
                onClick={() => setLaudoCancelando(null)}
                disabled={salvandoCancelamento}
                aria-label="Fechar"
                variant="ghost"
                size="xs"
                h="30px"
                w="30px"
                rounded="sm"
                color="fg.muted"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </Flex>

            {/* Corpo */}
            <Box p={6}>
              <chakra.label
                display="block"
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color="fg.muted"
                mb={1.5}
              >
                Motivo do cancelamento{' '}
                <Box as="span" color={{ base: 'rose.600', _dark: 'rose.400' }}>
                  *
                </Box>
              </chakra.label>
              <Textarea
                rows={3}
                rounded="sm"
                bg="bg.surface"
                borderColor="border.subtle"
                color="fg.primary"
                fontSize="sm"
                placeholder="Ex.: Paciente evadiu, recusou internação ou foi transferido..."
                value={motivoCancelamento}
                onChange={(e) => setMotivoCancelamento(e.target.value)}
                _focus={{ borderColor: 'border.strong', boxShadow: 'none' }}
              />
            </Box>

            {/* Rodapé Editorial */}
            <Flex
              px={6}
              py={3.5}
              bg="bg.subtle"
              borderTopWidth="1px"
              borderColor="border.subtle"
              align="center"
              justify="space-between"
              gap={3}
              flexShrink={0}
            >
              <Text fontSize="11px" fontFamily="mono" color="fg.muted">
                * Campo obrigatório
              </Text>
              <HStack gap={2}>
                <Button
                  type="button"
                  variant="outline"
                  h="36px"
                  px={4}
                  rounded="sm"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  fontSize="xs"
                  fontWeight="600"
                  color="fg.secondary"
                  cursor="pointer"
                  disabled={salvandoCancelamento}
                  _hover={{ borderColor: 'border.strong', color: 'fg.primary' }}
                  onClick={() => setLaudoCancelando(null)}
                >
                  Voltar
                </Button>
                <Button
                  type="button"
                  h="36px"
                  px={5}
                  rounded="sm"
                  bg={{ base: 'rose.600', _dark: 'rose.500' }}
                  _hover={{ bg: { base: 'rose.700', _dark: 'rose.400' } }}
                  color="white"
                  fontSize="xs"
                  fontWeight="600"
                  letterSpacing="0.02em"
                  gap={1.5}
                  cursor="pointer"
                  disabled={salvandoCancelamento}
                  onClick={confirmarCancelamento}
                >
                  {salvandoCancelamento ? (
                    <Spinner size="xs" color="white" />
                  ) : (
                    <Icon icon="lucide:x-circle" width={14} height={14} />
                  )}
                  {salvandoCancelamento ? 'Cancelando...' : 'Confirmar cancelamento'}
                </Button>
              </HStack>
            </Flex>
          </Flex>
        </Flex>
      )}
    </Flex>
  );
}
