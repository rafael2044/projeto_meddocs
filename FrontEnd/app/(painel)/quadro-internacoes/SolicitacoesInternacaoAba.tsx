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
  { label: string; colorPalette: 'amber' | 'emerald' | 'red'; icone: string }
> = {
  SOLICITADA: { label: 'Aguardando Internação', colorPalette: 'amber', icone: 'lucide:clock' },
  INTERNADA: { label: 'Internada', colorPalette: 'emerald', icone: 'lucide:check-circle-2' },
  CANCELADA: { label: 'Cancelada', colorPalette: 'red', icone: 'lucide:x-circle' },
};

const CHIPS_STATUS: {
  valor: StatusLaudoAih | '';
  label: string;
  icone: string;
  palette: 'amber' | 'emerald' | 'red' | 'blue';
}[] = [
  { valor: 'SOLICITADA', label: 'Aguardando', icone: 'lucide:clock', palette: 'amber' },
  { valor: 'INTERNADA', label: 'Internadas', icone: 'lucide:check-circle-2', palette: 'emerald' },
  { valor: 'CANCELADA', label: 'Canceladas', icone: 'lucide:x-circle', palette: 'red' },
  { valor: '', label: 'Todas', icone: 'lucide:layers', palette: 'blue' },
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
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="bg.surface"
      shadow="xs"
      overflow="hidden"
    >
      {/* Barra de Comando: Chips de Status + Busca Rápida */}
      <Flex
        px={{ base: 4, sm: 5 }}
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
                rounded="full"
                borderWidth="1px"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                transition="background-color 0.15s, border-color 0.15s"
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
                _hover={ativo ? undefined : { bg: 'bg.muted' }}
                _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '2px' }}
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
              rounded="xl"
              bg="bg.surface"
              borderColor="border.subtle"
              fontSize="xs"
              placeholder="Buscar paciente, CPF, prontuário ou médico..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              _focusVisible={{ outline: '2px solid', outlineColor: 'blue.500', outlineOffset: '1px' }}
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
            rounded="full"
            px={2.5}
            py={1}
            fontSize="xs"
            fontWeight="semibold"
            fontVariantNumeric="tabular-nums"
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
      <Box flex={1} overflowY="auto" minH={0} bg="bg.canvas" p={{ base: 4, sm: 5 }}>
        {carregando ? (
          <Flex align="center" justify="center" py={16} gap={3}>
            <Spinner size="sm" color="blue.500" />
            <Text fontSize="sm" color="fg.muted">
              Carregando solicitações...
            </Text>
          </Flex>
        ) : erro ? (
          <Box
            p={4}
            rounded="xl"
            borderWidth="1px"
            borderColor={{ base: 'red.200', _dark: 'red.800' }}
            bg={{ base: 'red.50', _dark: 'red.950/30' }}
          >
            <Text fontSize="sm" fontWeight="semibold" color={{ base: 'red.700', _dark: 'red.300' }}>
              {erro}
            </Text>
          </Box>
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
                icone: 'lucide:info',
              };
              const isAguardando = item.status === 'SOLICITADA';

              return (
                <Box
                  key={item.id}
                  rounded="2xl"
                  borderWidth="1px"
                  borderColor={
                    isAguardando
                      ? { base: 'amber.200', _dark: 'amber.900/70' }
                      : 'border.subtle'
                  }
                  bg="bg.surface"
                  p={{ base: 4, sm: 4.5 }}
                  shadow="xs"
                  transition="border-color 0.15s, box-shadow 0.15s"
                  _hover={{
                    borderColor: isAguardando
                      ? { base: 'amber.400', _dark: 'amber.700' }
                      : { base: 'blue.300', _dark: 'blue.700' },
                    shadow: 'sm',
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
                        rounded="xl"
                        bg={
                          isAguardando
                            ? { base: 'amber.100', _dark: 'amber.950/60' }
                            : { base: 'blue.100', _dark: 'blue.950/60' }
                        }
                        color={
                          isAguardando
                            ? { base: 'amber.700', _dark: 'amber.300' }
                            : { base: 'blue.700', _dark: 'blue.300' }
                        }
                        align="center"
                        justify="center"
                        fontWeight="bold"
                        fontSize="xs"
                        flexShrink={0}
                      >
                        {obterIniciais(item.paciente?.nome)}
                      </Flex>
                      <Box minW={0}>
                        <Flex flexWrap="wrap" align="center" gap={2}>
                          <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
                            {item.paciente?.nome || '—'}
                          </Heading>
                          <Badge
                            colorPalette={badge.colorPalette}
                            variant="subtle"
                            rounded="full"
                            px={2.5}
                            py={0.5}
                            fontSize="11px"
                            fontWeight="semibold"
                            display="inline-flex"
                            alignItems="center"
                            gap={1}
                          >
                            <Icon icon={badge.icone} width={11} height={11} />
                            {badge.label}
                          </Badge>
                        </Flex>
                        <Flex flexWrap="wrap" align="center" gap={2.5} mt={0.5} fontSize="11px" color="fg.muted" fontVariantNumeric="tabular-nums">
                          {item.paciente?.cpf && <Text>CPF: {maskCPF(item.paciente.cpf)}</Text>}
                          {item.paciente?.numero_prontuario && (
                            <Text>Pront. {item.paciente.numero_prontuario}</Text>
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
                        rounded="xl"
                        h="34px"
                        px={3}
                        bg="bg.surface"
                        borderColor="border.subtle"
                        color="fg.secondary"
                        fontSize="xs"
                        fontWeight="semibold"
                        gap={1.5}
                        _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                        onClick={() => setLaudoVisualizando(item)}
                      >
                        <Icon icon="lucide:file-text" width={14} height={14} />
                        Laudo AIH
                      </Button>

                      {isAguardando && (
                        <>
                          <Can permissions={['internacao:criar']}>
                            <Button
                              type="button"
                              size="xs"
                              colorPalette="blue"
                              rounded="xl"
                              h="34px"
                              px={3.5}
                              fontSize="xs"
                              fontWeight="semibold"
                              gap={1.5}
                              onClick={() => onConcluirInternacao(item)}
                            >
                              <Icon icon="lucide:bed-double" width={14} height={14} />
                              Concluir Internação
                            </Button>
                          </Can>
                          <Can permissions={['internacao:criar', 'internacao:atualizar']}>
                            <IconButton
                              type="button"
                              size="xs"
                              h="34px"
                              w="34px"
                              variant="subtle"
                              colorPalette="red"
                              rounded="xl"
                              aria-label="Cancelar solicitação"
                              title="Cancelar solicitação"
                              onClick={() => {
                                setLaudoCancelando(item);
                                setMotivoCancelamento('');
                              }}
                            >
                              <Icon icon="lucide:x-circle" width={15} height={15} />
                            </IconButton>
                          </Can>
                        </>
                      )}
                    </HStack>
                  </Flex>

                  {/* Metadados Clínicos em Grid */}
                  <Grid
                    templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', xl: 'repeat(4, 1fr)' }}
                    gap={2.5}
                    mt={3}
                    pt={3}
                    borderTopWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Box px={3} py={2} rounded="xl" bg="bg.subtle">
                      <Text fontSize="10px" fontWeight="bold" color="fg.muted" textTransform="uppercase">
                        Médico Solicitante
                      </Text>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate mt={0.5}>
                        {item.medico_solicitante?.nome || '—'}
                      </Text>
                      {item.especialidade?.nome && (
                        <Text fontSize="11px" color="fg.muted" truncate>
                          {item.especialidade.nome}
                        </Text>
                      )}
                    </Box>

                    <Box px={3} py={2} rounded="xl" bg="bg.subtle">
                      <Text fontSize="10px" fontWeight="bold" color="fg.muted" textTransform="uppercase">
                        CID / Procedimento
                      </Text>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate mt={0.5}>
                        {item.cid_principal
                          ? `${item.cid_principal.codigo} - ${item.cid_principal.descricao}`
                          : 'CID não informado'}
                      </Text>
                      {item.procedimento?.nome && (
                        <Text fontSize="11px" color="fg.muted" truncate>
                          {item.procedimento.nome}
                        </Text>
                      )}
                    </Box>

                    <Box px={3} py={2} rounded="xl" bg="bg.subtle">
                      <Text fontSize="10px" fontWeight="bold" color="fg.muted" textTransform="uppercase">
                        Clínica / Caráter
                      </Text>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate mt={0.5}>
                        {item.clinica?.nome || '—'}
                      </Text>
                      {item.carater?.nome && (
                        <Text fontSize="11px" color="fg.muted" truncate>
                          {item.carater.nome}
                        </Text>
                      )}
                    </Box>

                    <Box px={3} py={2} rounded="xl" bg="bg.subtle">
                      <Text fontSize="10px" fontWeight="bold" color="fg.muted" textTransform="uppercase">
                        Setor Sugerido
                      </Text>
                      <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate mt={0.5}>
                        {item.setor_sugerido?.nome || 'Não definido'}
                      </Text>
                      {item.status === 'CANCELADA' && item.motivo_cancelamento && (
                        <Text fontSize="11px" color={{ base: 'red.600', _dark: 'red.400' }} truncate title={item.motivo_cancelamento}>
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
          zIndex={90}
          align="center"
          justify="center"
          bg="rgba(15, 23, 42, 0.6)"
          backdropFilter="blur(4px)"
          p={4}
        >
          <Box
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            rounded="2xl"
            boxShadow="2xl"
            w="full"
            maxW="md"
            p={5}
          >
            <Stack gap={4}>
              <Box>
                <Text fontSize="md" fontWeight="bold" color="fg.primary">
                  Cancelar solicitação de internação
                </Text>
                <Text fontSize="xs" color="fg.muted" mt={1}>
                  Paciente: <chakra.span fontWeight="semibold">{laudoCancelando.paciente?.nome}</chakra.span>
                </Text>
              </Box>
              <Box>
                <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                  Motivo do cancelamento *
                </Text>
                <Textarea
                  rows={3}
                  rounded="xl"
                  bg="bg.surface"
                  borderColor="border.subtle"
                  fontSize="sm"
                  placeholder="Ex.: Paciente evadiu, recusou internação ou foi transferido..."
                  value={motivoCancelamento}
                  onChange={(e) => setMotivoCancelamento(e.target.value)}
                />
              </Box>
              <HStack justify="flex-end" gap={2}>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  rounded="xl"
                  disabled={salvandoCancelamento}
                  onClick={() => setLaudoCancelando(null)}
                >
                  Voltar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  colorPalette="red"
                  rounded="xl"
                  disabled={salvandoCancelamento}
                  onClick={confirmarCancelamento}
                >
                  {salvandoCancelamento ? 'Cancelando...' : 'Confirmar cancelamento'}
                </Button>
              </HStack>
            </Stack>
          </Box>
        </Flex>
      )}
    </Flex>
  );
}
