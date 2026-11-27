'use client';

import { useState, useEffect } from 'react';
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
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { InterConsulta, StatusInterConsulta } from '@/types/internacao/interConsulta';
import { interConsultaService } from '@/services/interConsultaService';
import { useCan } from '@/components/Can';
import { usuarioService } from '@/services/usuarioService';
import { TipoProfissional, type Profissional } from '@/types/accounts/profissional';
import { getApiErrorMessage } from '@/utils/apiError';

interface InterConsultaViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  interConsultaId: number;
  onParecerRegistrado?: () => void;
  onStatusAtualizado?: () => void;
}

const statusConfig: Record<StatusInterConsulta, { label: string; colorPalette: string; icon: string }> = {
  [StatusInterConsulta.PENDENTE]: { label: 'Pendente', colorPalette: 'amber', icon: 'lucide:clock' },
  [StatusInterConsulta.EM_ANDAMENTO]: { label: 'Em Andamento', colorPalette: 'blue', icon: 'lucide:loader' },
  [StatusInterConsulta.CONCLUIDA]: { label: 'Concluída', colorPalette: 'green', icon: 'lucide:check-circle' },
  [StatusInterConsulta.RECUSADA]: { label: 'Recusada', colorPalette: 'red', icon: 'lucide:x-circle' },
};

function calcularIdade(dataNascimento: string): number {
  const hoje = new Date();
  const nascimento = new Date(dataNascimento);
  let idade = hoje.getFullYear() - nascimento.getFullYear();
  const mes = hoje.getMonth() - nascimento.getMonth();
  if (mes < 0 || (mes === 0 && hoje.getDate() < nascimento.getDate())) {
    idade--;
  }
  return idade;
}

export function InterConsultaViewModal(props: InterConsultaViewModalProps) {
  if (!props.isOpen) return null;
  return <InterConsultaViewContent key={props.interConsultaId} {...props} />;
}

function InterConsultaViewContent({ onClose, interConsultaId, onParecerRegistrado, onStatusAtualizado }: InterConsultaViewModalProps) {
  const temPermissaoParecer = useCan({ permission: 'inter_consulta:parecer' });
  const temPermissaoEditar = useCan({ permission: 'inter_consulta:editar' });
  const [profissional, setProfissional] = useState<Profissional | null>(null);
  const [interConsulta, setInterConsulta] = useState<InterConsulta | null>(null);
  const [loading, setLoading] = useState(true);
  const [parecer, setParecer] = useState('');
  const [salvandoParecer, setSalvandoParecer] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);

  useEffect(() => {
    let ativo = true;
    void interConsultaService.buscarPorId(interConsultaId)
      .then((dados) => { if (ativo) setInterConsulta(dados); })
      .catch((error) => {
        if (ativo) toast.error(getApiErrorMessage(error, 'Erro ao carregar interconsulta.'));
      })
      .finally(() => { if (ativo) setLoading(false); });
    void usuarioService.meuPerfil()
      .then((perfil) => { if (ativo) setProfissional(perfil.profissional ?? null); })
      .catch((error) => {
        if (ativo) toast.error(getApiErrorMessage(error, 'Não foi possível verificar sua especialidade.'));
      });
    return () => { ativo = false; };
  }, [interConsultaId]);

  const carregarInterConsulta = async () => {
    setLoading(true);
    try {
      const data = await interConsultaService.buscarPorId(interConsultaId);
      setInterConsulta(data);
      setModoEdicao(false);
      setParecer('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao carregar interconsulta.'));
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleRegistrarParecer = async () => {
    if (!podeRegistrarParecer || salvandoParecer) return;
    if (!parecer.trim()) {
      toast.error('Digite o parecer antes de salvar');
      return;
    }

    setSalvandoParecer(true);
    try {
      await interConsultaService.registrarParecer(interConsultaId, { parecer: parecer.trim() });
      toast.success('Parecer registrado com sucesso');
      await carregarInterConsulta();
      onParecerRegistrado?.();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao registrar parecer.'));
    } finally {
      setSalvandoParecer(false);
    }
  };

  const handleAtualizarStatus = async (novoStatus: StatusInterConsulta) => {
    if (!podeAceitar) return;
    try {
      await interConsultaService.atualizarStatus(interConsultaId, { status: novoStatus });
      toast.success('Status atualizado com sucesso');
      onStatusAtualizado?.();
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao atualizar status.'));
    }
  };

  const status = interConsulta ? statusConfig[interConsulta.status] : null;
  const medicoDaEspecialidade = Boolean(
    profissional?.tipo_de_profissional === TipoProfissional.MEDICO
    && profissional.especialidades.some((especialidade) => especialidade.ativo && especialidade.id === interConsulta?.especialidade_id)
  );
  const podeAceitar = medicoDaEspecialidade && temPermissaoEditar && interConsulta?.status === StatusInterConsulta.PENDENTE;
  const podeRegistrarParecer = Boolean(
    medicoDaEspecialidade && temPermissaoParecer
    && (interConsulta?.status === StatusInterConsulta.PENDENTE || interConsulta?.status === StatusInterConsulta.EM_ANDAMENTO)
  );
  const paciente = interConsulta?.internacao?.paciente;

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={80}
      align="center"
      justify="center"
      bg="rgba(0, 0, 0, 0.5)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="2xl"
        maxH="90vh"
        overflow="hidden"
      >
        {/* Header */}
        <Flex align="center" justify="space-between" p={6} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
          <HStack gap={3}>
            <Flex p={2} bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.3)' }} rounded="xl" color="blue.600">
              <Icon icon="lucide:user-cog" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">Inter-Consulta</Heading>
              {interConsulta && (
                <Text fontSize="xs" color="fg.muted">
                  {interConsulta.especialidade?.nome} • Criada em {new Date(interConsulta.criado_em).toLocaleDateString('pt-BR')}
                </Text>
              )}
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            onClick={onClose}
            aria-label="Fechar modal"
            rounded="lg"
            color="fg.muted"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Content */}
        <Box flex="1" overflowY="auto" p={6}>
          {loading ? (
            <Flex align="center" justify="center" py={12}>
              <Spinner size="lg" color="blue.600" />
            </Flex>
          ) : interConsulta ? (
            <Stack gap={6}>
              {/* Status */}
              <Flex align="center" justify="space-between">
                <Badge
                  colorPalette={status?.colorPalette || 'slate'}
                  variant="subtle"
                  px={3}
                  py={1.5}
                  rounded="full"
                  fontSize="sm"
                  fontWeight="bold"
                >
                  <HStack gap={2}>
                    <Icon icon={status?.icon || 'lucide:circle'} width={16} height={16} />
                    <Text as="span">{status?.label}</Text>
                  </HStack>
                </Badge>
                {podeAceitar && (
                  <Button
                    type="button"
                    variant="plain"
                    size="xs"
                    onClick={() => handleAtualizarStatus(StatusInterConsulta.EM_ANDAMENTO)}
                    fontSize="xs"
                    fontWeight="bold"
                    color="blue.600"
                    _hover={{ color: 'blue.700' }}
                  >
                    Aceitar →
                  </Button>
                )}
              </Flex>

              {/* Dados do Paciente */}
              {paciente && (
                <Stack
                  bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                  rounded="xl"
                  p={4}
                  gap={3}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                >
                  <HStack gap={2} fontSize="xs" fontWeight="black" color="blue.600" textTransform="uppercase" letterSpacing="widest">
                    <Icon icon="lucide:user" width={16} height={16} />
                    <Heading as="h3" fontSize="xs" fontWeight="black">Paciente</Heading>
                  </HStack>
                  <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                    <GridItem colSpan={2}>
                      <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Nome</Text>
                      <Text fontSize="sm" fontWeight="bold" color="fg.primary">{paciente.nome}</Text>
                    </GridItem>
                    {paciente.data_nascimento && (
                      <Box>
                        <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Idade</Text>
                        <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                          {calcularIdade(paciente.data_nascimento)} anos
                        </Text>
                      </Box>
                    )}
                    {paciente.numero_prontuario && (
                      <Box>
                        <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Prontuário</Text>
                        <Text fontSize="sm" fontWeight="bold" color="fg.secondary">{paciente.numero_prontuario}</Text>
                      </Box>
                    )}
                    {interConsulta.internacao && (
                      <>
                        <Box>
                          <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Ficha</Text>
                          <Text fontSize="sm" fontWeight="bold" color="fg.secondary">#{interConsulta.internacao.num_ficha}</Text>
                        </Box>
                        <Box>
                          <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Internado há</Text>
                          <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                            {interConsulta.internacao.quant_dias ?? 0} dia(s)
                          </Text>
                        </Box>
                        {interConsulta.internacao.enfermaria && (
                          <Box>
                            <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Enfermaria</Text>
                            <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                              {interConsulta.internacao.enfermaria.nome}
                            </Text>
                          </Box>
                        )}
                        {interConsulta.internacao.leito && (
                          <Box>
                            <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Leito</Text>
                            <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                              {interConsulta.internacao.leito.numero}
                            </Text>
                          </Box>
                        )}
                      </>
                    )}
                  </Grid>
                </Stack>
              )}

              {/* Dados da Solicitação */}
              <Stack bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.5)' }} rounded="xl" p={4} gap={3}>
                <Heading as="h3" fontSize="xs" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                  Solicitação
                </Heading>
                <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                  <Box>
                    <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Tipo</Text>
                    <Text fontSize="sm" fontWeight="bold" color="fg.secondary">{interConsulta.tipo_interconsulta}</Text>
                  </Box>
                  <Box>
                    <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Acompanhamento</Text>
                    <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                      {interConsulta.acompanhamento_especializado ? 'Sim' : 'Não'}
                    </Text>
                  </Box>
                </Grid>
                <Box>
                  <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Justificativa</Text>
                  <Text fontSize="sm" color="fg.secondary" mt={1}>{interConsulta.orientacao_original}</Text>
                </Box>
                <Box>
                  <Text fontSize="0.625rem" fontWeight="bold" color="fg.muted" textTransform="uppercase">Solicitante</Text>
                  <Text fontSize="sm" fontWeight="bold" color="fg.secondary">
                    {interConsulta.profissional_solicitante?.nome || 'N/A'}
                  </Text>
                </Box>
              </Stack>

              {/* Parecer */}
              {interConsulta.status === StatusInterConsulta.CONCLUIDA && interConsulta.parecer ? (
                <Stack
                  bg={{ base: 'green.50', _dark: 'rgba(20, 83, 45, 0.2)' }}
                  rounded="xl"
                  p={4}
                  gap={3}
                  borderWidth="1px"
                  borderColor={{ base: 'green.200', _dark: 'green.800' }}
                >
                  <Heading as="h3" fontSize="xs" fontWeight="black" color="green.600" textTransform="uppercase" letterSpacing="widest">
                    Parecer
                  </Heading>
                  <Text fontSize="sm" color="fg.secondary">{interConsulta.parecer}</Text>
                  <HStack gap={4} fontSize="xs" color="fg.muted">
                    <Text fontWeight="bold">{interConsulta.profissional_parecer?.nome}</Text>
                    {interConsulta.parecer_em && (
                      <Text>{new Date(interConsulta.parecer_em).toLocaleString('pt-BR')}</Text>
                    )}
                  </HStack>
                </Stack>
              ) : podeRegistrarParecer && modoEdicao ? (
                <Stack gap={3}>
                  <Heading as="h3" fontSize="xs" fontWeight="black" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
                    Registrar Parecer
                  </Heading>
                  <Textarea
                    rows={4}
                    value={parecer}
                    onChange={(e) => setParecer(e.target.value)}
                    placeholder="Digite seu parecer clínico..."
                    px={4}
                    py={3}
                    bg={{ base: 'white', _dark: 'slate.800' }}
                    borderColor="border.subtle"
                    rounded="xl"
                    fontSize="sm"
                    fontWeight="bold"
                    color="fg.primary"
                    resize="none"
                  />
                  <HStack gap={2} justify="flex-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => { setModoEdicao(false); setParecer(''); }}
                      px={4}
                      py={2}
                      fontSize="sm"
                      fontWeight="bold"
                      color="fg.secondary"
                      rounded="lg"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleRegistrarParecer}
                      disabled={salvandoParecer}
                      px={4}
                      py={2}
                      fontSize="sm"
                      fontWeight="bold"
                      color="white"
                      bg="blue.600"
                      _hover={{ bg: 'blue.700' }}
                      rounded="lg"
                    >
                      {salvandoParecer && <Spinner size="xs" color="white" />}
                      Salvar Parecer
                    </Button>
                  </HStack>
                </Stack>
              ) : null}
            </Stack>
          ) : null}
        </Box>

        {/* Footer */}
        {interConsulta && podeRegistrarParecer && !modoEdicao && (
          <Box p={6} borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
            <Button
              type="button"
              onClick={() => setModoEdicao(true)}
              w="full"
              px={4}
              py={3}
              fontSize="sm"
              fontWeight="bold"
              color="white"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              rounded="xl"
            >
              <Icon icon="lucide:pen-line" width={16} height={16} />
              Registrar Parecer
            </Button>
          </Box>
        )}
      </Flex>
    </Flex>
  );
}
