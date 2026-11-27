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
  [StatusInterConsulta.EM_ANDAMENTO]: { label: 'Em Andamento', colorPalette: 'blue', icon: 'lucide:loader' },
  [StatusInterConsulta.CONCLUIDA]: { label: 'Concluída', colorPalette: 'green', icon: 'lucide:check-circle' },
  [StatusInterConsulta.RECUSADA]: { label: 'Recusada', colorPalette: 'red', icon: 'lucide:x-circle' },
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
        bg="rgba(15, 23, 42, 0.6)"
        backdropFilter="blur(4px)"
        p={{ base: 2, sm: 4 }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="3xl"
          maxH="90vh"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          {/* Header */}
          <Flex
            align="center"
            justify="space-between"
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
            flexShrink={0}
          >
            <HStack gap={3}>
              <Flex
                p={2}
                bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' }}
                rounded="xl"
                color="blue.600"
              >
                <Icon icon="lucide:user-cog" width={20} height={20} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
                  Inter-Consultas
                </Heading>
                {pacienteNome && (
                  <Text fontSize="xs" color="fg.muted">Paciente: {pacienteNome}</Text>
                )}
              </Box>
            </HStack>
            <IconButton
              type="button"
              variant="ghost"
              aria-label="Fechar interconsultas"
              onClick={onClose}
              rounded="lg"
              color="fg.muted"
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          <Can permission="inter_consulta:criar">
            <Flex justify="flex-end" px={6} pt={4}>
              <Button
                type="button"
                size="sm"
                onClick={() => setNovaSolicitacao(true)}
                aria-haspopup="dialog"
                rounded="xl"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                px={4}
                py={2.5}
                fontSize="xs"
                fontWeight="semibold"
                color="white"
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                Solicitar interconsulta
              </Button>
            </Flex>
          </Can>

          {/* Filtro de Status */}
          <Box
            px={6}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
            overflowX="auto"
            flexShrink={0}
          >
            <HStack gap={2}>
              <Button
                type="button"
                size="xs"
                onClick={() => setFiltroStatus('')}
                px={3}
                py={1.5}
                fontSize="0.625rem"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="widest"
                rounded="lg"
                bg={filtroStatus === '' ? { base: 'slate.800', _dark: 'slate.600' } : { base: 'white', _dark: 'slate.800' }}
                color={filtroStatus === '' ? 'white' : 'fg.secondary'}
                _hover={filtroStatus === '' ? undefined : { bg: { base: 'slate.100', _dark: 'slate.700' } }}
              >
                Todos
              </Button>
              {Object.entries(statusConfig).map(([key, config]) => (
                <Button
                  key={key}
                  type="button"
                  size="xs"
                  onClick={() => setFiltroStatus(key as StatusInterConsulta)}
                  px={3}
                  py={1.5}
                  fontSize="0.625rem"
                  fontWeight="bold"
                  textTransform="uppercase"
                  letterSpacing="widest"
                  rounded="lg"
                  bg={filtroStatus === key ? { base: 'slate.800', _dark: 'slate.600' } : { base: 'white', _dark: 'slate.800' }}
                  color={filtroStatus === key ? 'white' : 'fg.secondary'}
                  _hover={filtroStatus === key ? undefined : { bg: { base: 'slate.100', _dark: 'slate.700' } }}
                >
                  {config.label}
                </Button>
              ))}
            </HStack>
          </Box>

          {/* Content */}
          <Box flex="1" overflowY="auto" p={6}>
            {loading ? (
              <Flex align="center" justify="center" py={12}>
                <Spinner size="lg" color="blue.600" />
              </Flex>
            ) : atual?.erro ? (
              <HStack gap={3} fontSize="sm" color={{ base: 'rose.700', _dark: 'rose.300' }}>
                <Text role="alert">{atual.erro}</Text>
                <Button type="button" variant="plain" textDecoration="underline" size="sm" onClick={atualizar}>
                  Tentar novamente
                </Button>
              </HStack>
            ) : interConsultas.length === 0 ? (
              <VStack justify="center" py={12} textAlign="center" gap={1}>
                <Flex
                  w={16}
                  h={16}
                  bg={{ base: 'slate.50', _dark: 'slate.800' }}
                  rounded="2xl"
                  align="center"
                  justify="center"
                  mb={3}
                  color="fg.muted"
                >
                  <Icon icon="lucide:file-x" width={32} height={32} />
                </Flex>
                <Heading as="h3" fontSize="md" fontWeight="bold" color="fg.secondary">
                  Nenhuma inter-consulta encontrada
                </Heading>
                <Text fontSize="sm" color="fg.muted">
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
                      bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ borderColor: { base: 'blue.300', _dark: 'blue.700' }, shadow: 'md' }}
                      cursor="pointer"
                      transition="all 0.15s"
                    >
                      <Flex align="flex-start" justify="space-between" gap={3}>
                        <Box flex="1">
                          <HStack gap={2} mb={2} wrap="wrap">
                            <Badge
                              colorPalette={status.colorPalette}
                              variant="subtle"
                              px={2}
                              py={0.5}
                              fontSize="0.625rem"
                              fontWeight="bold"
                              rounded="sm"
                              textTransform="uppercase"
                              letterSpacing="widest"
                            >
                              <HStack gap={1}>
                                <Icon icon={status.icon} width={12} height={12} />
                                <Text as="span">{status.label}</Text>
                              </HStack>
                            </Badge>
                            <Badge
                              colorPalette="slate"
                              variant="subtle"
                              px={2}
                              py={0.5}
                              fontSize="0.625rem"
                              fontWeight="bold"
                              rounded="sm"
                              textTransform="uppercase"
                              letterSpacing="widest"
                            >
                              {ic.tipo_interconsulta}
                            </Badge>
                          </HStack>
                          <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                            {ic.especialidade?.nome || 'Especialidade'}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" mt={1} lineClamp={2}>
                            {ic.orientacao_original}
                          </Text>
                          {ic.parecer && (
                            <Box
                              mt={2}
                              p={2}
                              bg={{ base: 'green.50', _dark: 'rgba(20, 83, 45, 0.2)' }}
                              rounded="lg"
                              borderWidth="1px"
                              borderColor={{ base: 'green.200', _dark: 'green.800' }}
                            >
                              <Text fontSize="0.625rem" fontWeight="bold" color="green.600" textTransform="uppercase" letterSpacing="widest" mb={1}>
                                Parecer
                              </Text>
                              <Text fontSize="xs" color="fg.secondary" lineClamp={2}>{ic.parecer}</Text>
                            </Box>
                          )}
                          <HStack gap={4} mt={2} fontSize="0.625rem" color="fg.muted">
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
                        <Box color="slate.300">
                          <Icon icon="lucide:chevron-right" width={20} height={20} />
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
              px={5}
              py={3.5}
              bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.4)' }}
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
