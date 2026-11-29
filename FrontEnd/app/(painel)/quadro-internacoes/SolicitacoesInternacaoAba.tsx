'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  Spinner,
  Stack,
  Table,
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

const STATUS_BADGE: Record<StatusLaudoAih, { label: string; colorPalette: string }> = {
  SOLICITADA: { label: 'Aguardando Internação', colorPalette: 'amber' },
  INTERNADA: { label: 'Internada', colorPalette: 'green' },
  CANCELADA: { label: 'Cancelada', colorPalette: 'red' },
};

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
    const timer = setTimeout(() => {
      carregar();
    }, busca ? 250 : 0);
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
      overflow="hidden"
    >
      {/* Filtros */}
      <Flex
        p={4}
        gap={3}
        direction={{ base: 'column', sm: 'row' }}
        align={{ sm: 'center' }}
        justify="space-between"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        bg="bg.subtle"
        flexShrink={0}
      >
        <Flex gap={3} flex={1} direction={{ base: 'column', sm: 'row' }}>
          <Box position="relative" flex={1} maxW={{ sm: 'sm' }}>
            <Box
              position="absolute"
              left={3}
              top="50%"
              transform="translateY(-50%)"
              color="fg.muted"
              pointerEvents="none"
              zIndex={1}
            >
              <Icon icon="lucide:search" width={15} height={15} />
            </Box>
            <Input
              size="sm"
              pl={9}
              rounded="xl"
              bg="bg.surface"
              borderColor="border.subtle"
              placeholder="Buscar paciente, CPF, prontuário ou médico..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </Box>

          <Box w={{ base: 'full', sm: '220px' }}>
            <NativeSelect.Root size="sm">
              <NativeSelect.Field
                rounded="xl"
                bg="bg.surface"
                borderColor="border.subtle"
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value as StatusLaudoAih | '')}
              >
                <option value="SOLICITADA">Aguardando Internação</option>
                <option value="INTERNADA">Internadas</option>
                <option value="CANCELADA">Canceladas</option>
                <option value="">Todas as solicitações</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Box>
        </Flex>

        <Text fontSize="xs" color="fg.muted" fontWeight="medium" flexShrink={0}>
          {total} {total === 1 ? 'registro' : 'registros'}
        </Text>
      </Flex>

      {/* Conteúdo */}
      <Box flex={1} overflowY="auto" minH={0}>
        {carregando ? (
          <Flex align="center" justify="center" py={16} gap={3}>
            <Spinner size="sm" color="blue.500" />
            <Text fontSize="sm" color="fg.muted">
              Carregando solicitações...
            </Text>
          </Flex>
        ) : erro ? (
          <Box p={6}>
            <Text fontSize="sm" color="red.500">
              {erro}
            </Text>
          </Box>
        ) : itens.length === 0 ? (
          <Box p={8}>
            <EmptyState
              title="Nenhuma solicitação encontrada"
              description={
                statusFiltro === 'SOLICITADA'
                  ? 'Não há pacientes aguardando conclusão de internação no momento.'
                  : 'Nenhum registro corresponde aos filtros selecionados.'
              }
            />
          </Box>
        ) : (
          <Table.Root size="sm" interactive>
            <Table.Header bg="bg.subtle">
              <Table.Row>
                <Table.ColumnHeader>Data / Hora</Table.ColumnHeader>
                <Table.ColumnHeader>Paciente</Table.ColumnHeader>
                <Table.ColumnHeader>Médico Solicitante</Table.ColumnHeader>
                <Table.ColumnHeader>CID / Procedimento</Table.ColumnHeader>
                <Table.ColumnHeader>Clínica / Caráter</Table.ColumnHeader>
                <Table.ColumnHeader>Setor Sugerido</Table.ColumnHeader>
                <Table.ColumnHeader>Status</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="right">Ações</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {itens.map((item) => {
                const badge = STATUS_BADGE[item.status] || { label: item.status, colorPalette: 'gray' };
                return (
                  <Table.Row key={item.id}>
                    <Table.Cell whiteSpace="nowrap" fontSize="xs" color="fg.secondary">
                      {formatarDataHora(item.criado_em)}
                    </Table.Cell>
                    <Table.Cell>
                      <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                        {item.paciente?.nome || '—'}
                      </Text>
                      <Text fontSize="11px" color="fg.muted">
                        {item.paciente?.cpf ? `CPF: ${maskCPF(item.paciente.cpf)}` : ''}
                        {item.paciente?.numero_prontuario ? ` • Pront. ${item.paciente.numero_prontuario}` : ''}
                      </Text>
                    </Table.Cell>
                    <Table.Cell>
                      <Text fontSize="xs" fontWeight="medium" color="fg.primary">
                        {item.medico_solicitante?.nome || '—'}
                      </Text>
                      {item.especialidade?.nome && (
                        <Text fontSize="11px" color="fg.muted">
                          {item.especialidade.nome}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell maxW="240px">
                      <Text fontSize="xs" fontWeight="medium" color="fg.primary" truncate>
                        {item.cid_principal
                          ? `${item.cid_principal.codigo} - ${item.cid_principal.descricao}`
                          : 'CID não informado'}
                      </Text>
                      {item.procedimento?.nome && (
                        <Text fontSize="11px" color="fg.muted" truncate>
                          {item.procedimento.nome}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <Text fontSize="xs" color="fg.primary">
                        {item.clinica?.nome || '—'}
                      </Text>
                      {item.carater?.nome && (
                        <Text fontSize="11px" color="fg.muted">
                          {item.carater.nome}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell fontSize="xs" color="fg.secondary">
                      {item.setor_sugerido?.nome || '—'}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={badge.colorPalette} variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="11px">
                        {badge.label}
                      </Badge>
                      {item.status === 'CANCELADA' && item.motivo_cancelamento && (
                        <Text fontSize="11px" color="fg.muted" mt={1} maxW="180px" truncate title={item.motivo_cancelamento}>
                          {item.motivo_cancelamento}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      <HStack justify="flex-end" gap={1.5}>
                        <IconButton
                          type="button"
                          size="xs"
                          variant="ghost"
                          rounded="lg"
                          aria-label="Visualizar Laudo AIH"
                          title="Visualizar / Imprimir Laudo AIH"
                          onClick={() => setLaudoVisualizando(item)}
                        >
                          <Icon icon="lucide:file-text" width={15} height={15} />
                        </IconButton>

                        {item.status === 'SOLICITADA' && (
                          <>
                            <Can permissions={['internacao:criar']}>
                              <Button
                                type="button"
                                size="xs"
                                colorPalette="blue"
                                rounded="lg"
                                px={2.5}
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
                                variant="ghost"
                                colorPalette="red"
                                rounded="lg"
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
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Root>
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
