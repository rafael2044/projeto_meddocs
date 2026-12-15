'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { InterConsulta, StatusInterConsulta } from '@/types/internacao/interConsulta';
import { interConsultaService } from '@/services/interConsultaService';
import { InterConsultaViewModal } from './InterConsultaViewModal';
import { Pagination } from '@/components/Pagination';
import { Can } from '@/components/Can';
import { InterConsultaFormModal } from './item-forms/InterConsultaFormModal';
import type { InterConsultaCreate, InterConsultaListResponse } from '@/types/internacao/interConsulta';
import { getApiErrorMessage } from '@/utils/apiError';

interface InterConsultasInternacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  internacaoId: number;
  pacienteNome?: string;
}

const statusConfig: Record<StatusInterConsulta, { label: string; colorPalette: string; icon: string }> = {
  [StatusInterConsulta.PENDENTE]: { label: 'Pendente', colorPalette: 'amber', icon: 'lucide:clock' },
  [StatusInterConsulta.EM_ANDAMENTO]: { label: 'Em Andamento', colorPalette: 'brand', icon: 'lucide:loader' },
  [StatusInterConsulta.CONCLUIDA]: { label: 'Concluída', colorPalette: 'emerald', icon: 'lucide:check-circle' },
  [StatusInterConsulta.RECUSADA]: { label: 'Recusada', colorPalette: 'rose', icon: 'lucide:x-circle' },
};

export function InterConsultasInternacaoModal(props: InterConsultasInternacaoModalProps) {
  if (!props.isOpen) return null;
  return <InterConsultasInternacaoContent key={props.internacaoId} {...props} />;
}

function InterConsultasInternacaoContent({ onClose, internacaoId, pacienteNome }: InterConsultasInternacaoModalProps) {
  const [consulta, setConsulta] = useState<{ pagina: number; status: StatusInterConsulta | ''; revisao: number }>({ pagina: 1, status: '', revisao: 0 });
  const [resultado, setResultado] = useState<{ consulta: typeof consulta; dados?: InterConsultaListResponse; erro?: string }>();
  const [interConsultaSelecionada, setInterConsultaSelecionada] = useState<number | null>(null);
  const [novaSolicitacao, setNovaSolicitacao] = useState(false);
  const atual = resultado?.consulta === consulta ? resultado : undefined;
  const loading = !atual;
  const interConsultas: InterConsulta[] = atual?.dados?.items ?? [];
  const totalRegistros = atual?.dados?.total ?? 0;
  const totalPaginas = atual?.dados?.pages ?? 0;
  const paginaAtual = consulta.pagina;
  const filtroStatus = consulta.status;

  useEffect(() => {
    const controller = new AbortController();
    void interConsultaService.listarPorInternacao(internacaoId, (consulta.pagina - 1) * 10, 10, consulta.status || undefined, undefined, controller.signal)
      .then((dados) => { if (!controller.signal.aborted) setResultado({ consulta, dados }); })
      .catch((error) => {
        if (!controller.signal.aborted) setResultado({ consulta, erro: getApiErrorMessage(error, 'Não foi possível carregar as interconsultas.') });
      });
    return () => controller.abort();
  }, [internacaoId, consulta]);

  const atualizar = () => setConsulta((valor) => ({ ...valor, revisao: valor.revisao + 1 }));
  const handlePaginaChange = (pagina: number) => setConsulta((valor) => ({ ...valor, pagina }));
  const setFiltroStatus = (status: StatusInterConsulta | '') => setConsulta((valor) => ({ ...valor, status, pagina: 1 }));

  async function solicitar(dados: InterConsultaCreate) {
    await interConsultaService.solicitar(internacaoId, dados);
    toast.success('Interconsulta solicitada.');
    setNovaSolicitacao(false);
    setConsulta((valor) => ({ pagina: 1, status: '', revisao: valor.revisao + 1 }));
  }

  return (
    <>
      <Flex
        position="fixed"
        inset="0"
        zIndex={60}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={{ base: 2, sm: 4 }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          color="fg.primary"
          rounded="md"
          shadow="xl"
          w="full"
          maxW="3xl"
          maxH="90vh"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Header */}
          <Flex
            align="center"
            justify="space-between"
            gap={4}
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            flexShrink={0}
          >
            <Box minW={0}>
              <Text
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                mb={0.5}
              >
                SOLICITAÇÕES ESPECIALIZADAS • MEDDOCS
              </Text>
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Inter-Consultas
              </Heading>
              {pacienteNome && (
                <Text mt={0.5} truncate fontSize="xs" color="fg.muted">
                  Paciente:{' '}
                  <Text as="span" fontWeight="600" color="fg.secondary">
                    {pacienteNome}
                  </Text>
                </Text>
              )}
            </Box>
            <HStack gap={2} flexShrink={0}>
              <Can permission="inter_consulta:criar">
                <Button
                  type="button"
                  h="36px"
                  onClick={() => setNovaSolicitacao(true)}
                  aria-haspopup="dialog"
                  rounded="sm"
                  bg={{ base: 'brand.600', _dark: 'brand.500' }}
                  _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                  px={4}
                  fontSize="xs"
                  fontWeight="600"
                  color="white"
                >
                  <Icon icon="lucide:plus" width={15} height={15} />
                  Solicitar interconsulta
                </Button>
              </Can>
              <IconButton
                type="button"
                variant="outline"
                size="sm"
                h="30px"
                w="30px"
                minW="30px"
                aria-label="Fechar interconsultas"
                onClick={onClose}
                rounded="sm"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.muted"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              >
                <Icon icon="lucide:x" width={16} height={16} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Filtro de Status */}
          <Box
            px={6}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            overflowX="auto"
            flexShrink={0}
          >
            <HStack gap={2}>
              <Button
                type="button"
                h="36px"
                onClick={() => setFiltroStatus('')}
                px={3}
                fontFamily="mono"
                fontSize="10px"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.08em"
                rounded="sm"
                borderWidth="1px"
                borderColor={filtroStatus === '' ? { base: 'brand.600', _dark: 'brand.500' } : 'border.subtle'}
                bg={filtroStatus === '' ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                color={filtroStatus === '' ? 'white' : 'fg.secondary'}
                _hover={filtroStatus === '' ? undefined : { borderColor: 'border.strong', color: 'fg.primary' }}
              >
                Todos
              </Button>
              {Object.entries(statusConfig).map(([key, config]) => (
                <Button
                  key={key}
                  type="button"
                  h="36px"
                  onClick={() => setFiltroStatus(key as StatusInterConsulta)}
                  px={3}
                  fontFamily="mono"
                  fontSize="10px"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.08em"
                  rounded="sm"
                  borderWidth="1px"
                  borderColor={filtroStatus === key ? { base: 'brand.600', _dark: 'brand.500' } : 'border.subtle'}
                  bg={filtroStatus === key ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                  color={filtroStatus === key ? 'white' : 'fg.secondary'}
                  _hover={filtroStatus === key ? undefined : { borderColor: 'border.strong', color: 'fg.primary' }}
                >
                  {config.label}
                </Button>
              ))}
            </HStack>
          </Box>

          {/* Content */}
          <Box flex={1} minH={0} overflowY="auto" px={6} py={5}>
            {loading ? (
              <Flex align="center" justify="center" py={12}>
                <Spinner size="lg" color={{ base: 'brand.600', _dark: 'brand.400' }} />
              </Flex>
            ) : atual?.erro ? (
              <Stack gap={3}>
                <HStack
                  role="alert"
                  gap={2.5}
                  rounded="sm"
                  borderWidth="1px"
                  borderLeftWidth="3px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800/60' }}
                  borderLeftColor={{ base: 'rose.600', _dark: 'rose.400' }}
                  bg={{ base: 'rose.50', _dark: 'rose.950/35' }}
                  px={4}
                  py={3}
                  fontSize="sm"
                  fontWeight="500"
                  color={{ base: 'rose.700', _dark: 'rose.400' }}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={18} height={18} />
                  </Box>
                  <Text as="span">{atual.erro}</Text>
                </HStack>
                <Box>
                  <Button
                    type="button"
                    h="36px"
                    rounded="sm"
                    variant="outline"
                    borderColor="border.subtle"
                    fontSize="xs"
                    fontWeight="600"
                    onClick={atualizar}
                  >
                    Tentar novamente
                  </Button>
                </Box>
              </Stack>
            ) : interConsultas.length === 0 ? (
              <VStack justify="center" py={12} textAlign="center" gap={1.5}>
                <Flex
                  w={12}
                  h={12}
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="sm"
                  align="center"
                  justify="center"
                  mb={2}
                  color="fg.muted"
                >
                  <Icon icon="lucide:file-x" width={24} height={24} />
                </Flex>
                <Heading
                  as="h3"
                  fontSize="md"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  color="fg.primary"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Nenhuma inter-consulta encontrada
                </Heading>
                <Text fontSize="xs" color="fg.muted">
                  {filtroStatus ? 'Não há inter-consultas com este status.' : 'Esta internação não possui inter-consultas.'}
                </Text>
              </VStack>
            ) : (
              <Stack gap={3}>
                {interConsultas.map((ic) => {
                  const status = statusConfig[ic.status];
                  return (
                    <Box
                      key={ic.id}
                      onClick={() => setInterConsultaSelecionada(ic.id)}
                      p={4}
                      bg="bg.subtle"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      _hover={{
                        borderColor: { base: 'brand.600', _dark: 'brand.400' },
                        bg: { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
                      }}
                      cursor="pointer"
                      transition="all 0.15s"
                    >
                      <Flex align="flex-start" justify="space-between" gap={3}>
                        <Box flex="1" minW={0}>
                          <HStack gap={2} mb={2} wrap="wrap">
                            <Badge
                              colorPalette={status.colorPalette}
                              variant="subtle"
                              px={2}
                              py={0.5}
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              rounded="sm"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                            >
                              <HStack gap={1}>
                                <Icon icon={status.icon} width={12} height={12} />
                                <Text as="span">{status.label}</Text>
                              </HStack>
                            </Badge>
                            <Badge
                              variant="subtle"
                              px={2}
                              py={0.5}
                              bg="bg.surface"
                              color="fg.secondary"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              fontFamily="mono"
                              fontSize="10px"
                              fontWeight="700"
                              rounded="sm"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                            >
                              {ic.tipo_interconsulta}
                            </Badge>
                          </HStack>
                          <Text fontSize="sm" fontWeight="700" color="fg.primary">
                            {ic.especialidade?.nome || 'Especialidade'}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" mt={1} lineClamp={2}>
                            {ic.orientacao_original}
                          </Text>
                          {ic.parecer && (
                            <Box
                              mt={2.5}
                              p={2.5}
                              bg={{ base: 'emerald.50', _dark: 'emerald.950/35' }}
                              rounded="sm"
                              borderWidth="1px"
                              borderLeftWidth="3px"
                              borderColor={{ base: 'emerald.200', _dark: 'emerald.800/60' }}
                              borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                            >
                              <Text
                                fontFamily="mono"
                                fontSize="10px"
                                fontWeight="700"
                                color={{ base: 'emerald.700', _dark: 'emerald.400' }}
                                textTransform="uppercase"
                                letterSpacing="0.08em"
                                mb={1}
                              >
                                Parecer
                              </Text>
                              <Text fontSize="xs" color="fg.secondary" lineClamp={2}>{ic.parecer}</Text>
                            </Box>
                          )}
                          <HStack
                            gap={4}
                            mt={2.5}
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="10px"
                            color="fg.muted"
                          >
                            <HStack gap={1}>
                              <Icon icon="lucide:user" width={12} height={12} />
                              <Text>{ic.profissional_solicitante?.nome || 'N/A'}</Text>
                            </HStack>
                            <HStack gap={1}>
                              <Icon icon="lucide:calendar" width={12} height={12} />
                              <Text>{new Date(ic.criado_em).toLocaleDateString('pt-BR')}</Text>
                            </HStack>
                          </HStack>
                        </Box>
                        <Box color="fg.muted" flexShrink={0}>
                          <Icon icon="lucide:chevron-right" width={18} height={18} />
                        </Box>
                      </Flex>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>

          {/* Paginação */}
          {!loading && totalRegistros > 0 && (
            <Box
              px={6}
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
                onPageChange={handlePaginaChange}
              />
            </Box>
          )}
        </Flex>
      </Flex>

      {/* Modal de detalhe */}
      {novaSolicitacao && (
        <InterConsultaFormModal
          isOpen
          onClose={() => setNovaSolicitacao(false)}
          onConfirm={solicitar}
          pacienteNome={pacienteNome}
        />
      )}
      {interConsultaSelecionada && (
        <InterConsultaViewModal
          isOpen={true}
          onClose={() => setInterConsultaSelecionada(null)}
          interConsultaId={interConsultaSelecionada}
          onParecerRegistrado={atualizar}
          onStatusAtualizado={atualizar}
        />
      )}
    </>
  );
}
