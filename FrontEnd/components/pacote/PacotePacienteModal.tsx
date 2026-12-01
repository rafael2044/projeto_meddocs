'use client';

import { useState, useEffect } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  Text,
  VStack,
} from '@chakra-ui/react';
import { pacotePacienteService } from '@/services/pacotePacienteService';
import { PacientePacote } from '@/types/assistencial/pacientePacote';
import { maskCPF } from '@/utils/masks';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { pacienteService } from '@/services/pacienteService';
import { Paciente } from '@/types/assistencial/paciente';
import { Icon } from '@iconify/react';

interface PacotePacienteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const formatarData = (dataIso: string) => {
  if (!dataIso) return '--/--/----';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dataIso));
};

export function PacotePacienteModal({ isOpen, onClose }: PacotePacienteModalProps) {
  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome'>('cpf');
  const [termoBusca, setTermoBusca] = useState('');
  const [resultadosPacientes, setResultadosPacientes] = useState<Paciente[]>([]);
  const [pacienteSelecionado, setPacienteSelecionado] = useState<Paciente | null>(null);

  const [pacotes, setPacotes] = useState<PacientePacote[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const [pacoteExpandido, setPacoteExpandido] = useState<number | null>(null);
  const [desativandoId, setDesativandoId] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTermoBusca('');
      setTipoBusca('cpf');
      setResultadosPacientes([]);
      setPacienteSelecionado(null);
      setPacotes([]);
      setErro('');
      setPacoteExpandido(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const buscarPacientes = async () => {
    if (!termoBusca.trim()) return;

    if (tipoBusca === 'cpf' && termoBusca.length < 14) {
      setErro('Digite um CPF válido completo.');
      return;
    }

    setErro('');
    setLoading(true);
    setResultadosPacientes([]);
    setPacienteSelecionado(null);
    setPacotes([]);

    try {
      const res = await pacienteService.listar(
        0,
        50,
        tipoBusca === 'nome' ? termoBusca : undefined,
        tipoBusca === 'cpf' ? termoBusca.replace(/\D/g, '') : undefined,
      );

      if (res.dados.length === 0) {
        setErro('Paciente não encontrado.');
      } else if (res.dados.length === 1) {
        selecionarPaciente(res.dados[0]);
      } else {
        setResultadosPacientes(res.dados);
      }
    } catch {
      setErro('Erro ao buscar paciente.');
    } finally {
      setLoading(false);
    }
  };

  const selecionarPaciente = async (paciente: Paciente) => {
    setPacienteSelecionado(paciente);
    setResultadosPacientes([]);
    setLoading(true);
    setErro('');

    try {
      const response = await pacotePacienteService.lists(0, 100, paciente.cpf);
      setPacotes(response.dados);

      if (response.dados.length === 0) {
        setErro('Nenhum pacote encontrado para este paciente.');
      }
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao buscar pacotes do paciente.');
    } finally {
      setLoading(false);
    }
  };

  const handleTermoBuscaChange = (val: string) => {
    if (tipoBusca === 'cpf') setTermoBusca(maskCPF(val));
    else setTermoBusca(val);
  };

  const handleDesativar = async (pacotePacienteId: number) => {
    if (!window.confirm('Tem certeza que deseja desativar este pacote? O paciente perderá o acesso às sessões restantes.')) {
      return;
    }

    setDesativandoId(pacotePacienteId);
    setErro('');

    try {
      await pacotePacienteService.disabledPacoteVinculado(pacotePacienteId);
      setPacotes(
        pacotes.map((p) =>
          p.id === pacotePacienteId ? { ...p, ativo: false, atualizado_em: new Date().toISOString() } : p,
        ),
      );
    } catch {
      setErro('Erro ao desativar o pacote.');
    } finally {
      setDesativandoId(null);
    }
  };

  const toggleExpandir = (id: number) => {
    setPacoteExpandido(pacoteExpandido === id ? null : id);
  };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="3xl"
        maxH="90vh"
        overflow="hidden"
      >
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:layers" width={18} height={18} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                Pacotes Ativos do Paciente
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Consulte saldo de sessões, histórico de consumo e status das assinaturas
              </Text>
            </Box>
          </HStack>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            cursor="pointer"
            _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={18} height={18} />
          </IconButton>
        </Flex>

        {/* CORPO */}
        <Box p={6} overflowY="auto" flex="1" className="custom-scrollbar">
          <Stack gap={5}>
            {/* BUSCA DE PACIENTE */}
            <Stack gap={3}>
              <Flex align="center" justify="space-between" gap={2}>
                <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                  Buscar paciente
                </Text>
                {!pacienteSelecionado && (
                  <HStack gap={1} p={0.5} bg="bg.subtle" rounded="lg" borderWidth="1px" borderColor="border.subtle">
                    {(['cpf', 'nome'] as const).map((tipo) => (
                      <chakra.button
                        key={tipo}
                        type="button"
                        onClick={() => {
                          setTipoBusca(tipo);
                          setTermoBusca('');
                          setResultadosPacientes([]);
                          setErro('');
                        }}
                        px={2.5}
                        py={1}
                        rounded="md"
                        fontSize="2xs"
                        fontWeight="semibold"
                        cursor="pointer"
                        bg={tipoBusca === tipo ? 'bg.surface' : 'transparent'}
                        color={tipoBusca === tipo ? 'brand.600' : 'fg.muted'}
                        shadow={tipoBusca === tipo ? 'xs' : 'none'}
                      >
                        {tipo === 'cpf' ? 'CPF' : 'Nome'}
                      </chakra.button>
                    ))}
                  </HStack>
                )}
              </Flex>

              {!pacienteSelecionado ? (
                <HStack gap={2}>
                  <Box position="relative" flex="1">
                    <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                      <Icon icon="lucide:search" width={15} height={15} />
                    </Flex>
                    <Input
                      type="text"
                      value={termoBusca}
                      onChange={(e) => handleTermoBuscaChange(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPacientes())}
                      placeholder={tipoBusca === 'cpf' ? '000.000.000-00' : 'Digite o nome do paciente...'}
                      disabled={loading}
                      h="42px"
                      pl={10}
                      pr={3.5}
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.subtle"
                      color="fg.primary"
                    />
                  </Box>
                  <Button
                    type="button"
                    onClick={buscarPacientes}
                    disabled={loading || !termoBusca.trim()}
                    h="42px"
                    px={4}
                    rounded="xl"
                    colorPalette="brand"
                    bg="brand.600"
                    color="white"
                    fontSize="xs"
                    fontWeight="semibold"
                    cursor="pointer"
                    _hover={{ bg: 'brand.700' }}
                    flexShrink={0}
                  >
                    {loading ? <Spinner size="xs" color="white" /> : 'Buscar'}
                  </Button>
                </HStack>
              ) : (
                <Flex
                  align="center"
                  justify="space-between"
                  p={3.5}
                  rounded="xl"
                  bg={{ base: 'brand.50', _dark: 'brand.950/40' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                >
                  <HStack gap={3} minW={0}>
                    <Flex
                      w={10}
                      h={10}
                      rounded="xl"
                      bg="brand.600"
                      color="white"
                      align="center"
                      justify="center"
                      fontWeight="bold"
                      fontSize="sm"
                      flexShrink={0}
                    >
                      {pacienteSelecionado.nome.charAt(0).toUpperCase()}
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                        {pacienteSelecionado.nome}
                      </Text>
                      <Text fontSize="xs" color="fg.muted" fontFamily="mono">
                        CPF: {pacienteSelecionado.cpf ? maskCPF(pacienteSelecionado.cpf) : '—'}
                      </Text>
                    </Box>
                  </HStack>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    rounded="lg"
                    color="brand.600"
                    cursor="pointer"
                    onClick={() => {
                      setPacienteSelecionado(null);
                      setTermoBusca('');
                      setPacotes([]);
                      setErro('');
                    }}
                  >
                    Trocar
                  </Button>
                </Flex>
              )}

              {resultadosPacientes.length > 0 && !pacienteSelecionado && (
                <Box borderWidth="1px" borderColor="border.subtle" bg="bg.surface" rounded="xl" overflow="hidden">
                  <Stack gap={0} divideY="1px" divideColor="border.subtle">
                    {resultadosPacientes.map((p) => (
                      <chakra.button
                        key={p.id}
                        type="button"
                        onClick={() => selecionarPaciente(p)}
                        display="flex"
                        w="full"
                        px={3.5}
                        py={2.5}
                        textAlign="left"
                        justifyContent="space-between"
                        alignItems="center"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle' }}
                      >
                        <Box minW={0}>
                          <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                            {p.nome}
                          </Text>
                          <Text fontSize="xs" color="fg.muted" fontFamily="mono">
                            {p.cpf ? maskCPF(p.cpf) : '—'}
                          </Text>
                        </Box>
                        <Box color="fg.muted">
                          <Icon icon="lucide:chevron-right" width={15} height={15} />
                        </Box>
                      </chakra.button>
                    ))}
                  </Stack>
                </Box>
              )}

              {erro && (
                <HStack
                  role="alert"
                  p={3}
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                  rounded="xl"
                  fontSize="xs"
                  gap={2}
                >
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                  <Text>{erro}</Text>
                </HStack>
              )}
            </Stack>

            {/* LISTA DE PACOTES */}
            {pacotes.length === 0 && !loading && !erro ? (
              <VStack
                p={8}
                textAlign="center"
                justify="center"
                gap={2}
                bg="bg.subtle"
                borderWidth="1px"
                borderStyle="dashed"
                borderColor="border.subtle"
                rounded="2xl"
              >
                <Flex w={11} h={11} rounded="xl" bg="bg.muted" align="center" justify="center" color="fg.muted">
                  <Icon icon="lucide:package" width={20} height={20} />
                </Flex>
                <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                  Localize um paciente acima para consultar os pacotes vinculados
                </Text>
              </VStack>
            ) : (
              <Stack gap={3.5}>
                {pacotes.map((venda) => {
                  const usadas = venda.sessoes_totais - venda.sessoes_restantes;
                  const progresso = venda.sessoes_totais > 0 ? (usadas / venda.sessoes_totais) * 100 : 0;
                  const isExpandido = pacoteExpandido === venda.id;

                  return (
                    <Box
                      key={venda.id}
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      overflow="hidden"
                    >
                      <Flex
                        p={4}
                        direction={{ base: 'column', sm: 'row' }}
                        gap={4}
                        align={{ base: 'stretch', sm: 'center' }}
                        justify="space-between"
                      >
                        <Box flex="1" minW={0}>
                          <HStack gap={2} flexWrap="wrap">
                            <Text fontWeight="bold" color="fg.primary" fontSize="sm">
                              {venda.pacote?.nome || `Pacote #${venda.pacote_id}`}
                            </Text>
                            <Badge
                              rounded="full"
                              px={2}
                              py={0.5}
                              fontSize="2xs"
                              fontWeight="semibold"
                              variant="subtle"
                              colorPalette={venda.ativo ? 'emerald' : 'slate'}
                            >
                              {venda.ativo ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </HStack>

                          <Box mt={3} maxW="sm">
                            <Flex justify="space-between" fontSize="xs" color="fg.muted" mb={1.5}>
                              <Text>{usadas} de {venda.sessoes_totais} utilizadas</Text>
                              <Text fontWeight="semibold" color="fg.primary">Restam {venda.sessoes_restantes}</Text>
                            </Flex>
                            <Box w="full" bg="bg.muted" rounded="full" h={2} overflow="hidden">
                              <Box
                                h={2}
                                rounded="full"
                                transition="width 0.4s ease"
                                bg={venda.ativo ? 'brand.600' : 'fg.muted'}
                                style={{ width: `${Math.min(100, progresso)}%` }}
                              />
                            </Box>
                          </Box>
                        </Box>

                        <HStack gap={2} flexShrink={0}>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            borderColor="border.subtle"
                            rounded="lg"
                            px={3}
                            h="32px"
                            cursor="pointer"
                            onClick={() => toggleExpandir(venda.id)}
                          >
                            <Icon icon={isExpandido ? 'lucide:chevron-up' : 'lucide:chevron-down'} width={14} height={14} />
                            Detalhes
                          </Button>

                          {venda.ativo && (
                            <Button
                              type="button"
                              size="xs"
                              variant="subtle"
                              colorPalette="rose"
                              rounded="lg"
                              px={3}
                              h="32px"
                              cursor="pointer"
                              disabled={desativandoId === venda.id}
                              onClick={() => handleDesativar(venda.id)}
                            >
                              <Icon icon="lucide:ban" width={13} height={13} />
                              {desativandoId === venda.id ? 'Desativando...' : 'Desativar'}
                            </Button>
                          )}
                        </HStack>
                      </Flex>

                      {isExpandido && (
                        <Box borderTopWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={4}>
                          <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} mb={4}>
                            <Box bg="bg.surface" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                              <Text fontSize="2xs" color="fg.muted">Valor pago</Text>
                              <Text fontSize="sm" fontWeight="bold" fontFamily="mono" color="fg.primary" mt={0.5}>
                                R$ {Number(venda.valor_final).toFixed(2).replace('.', ',')}
                              </Text>
                              {Number(venda.desconto) > 0 && (
                                <Text fontSize="2xs" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                                  Desc. R$ {Number(venda.desconto).toFixed(2).replace('.', ',')}
                                </Text>
                              )}
                            </Box>
                            <Box bg="bg.surface" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                              <Text fontSize="2xs" color="fg.muted">Data da venda</Text>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary" mt={0.5}>
                                {new Date(venda.criado_em).toLocaleDateString('pt-BR')}
                              </Text>
                            </Box>
                            <Box bg="bg.surface" p={3} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                              <Text fontSize="2xs" color="fg.muted">Situação</Text>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary" mt={0.5}>
                                {venda.ativo ? 'Disponível para uso' : 'Encerrado'}
                              </Text>
                              {venda.atualizado_em && (
                                <Text fontSize="2xs" color="fg.muted">
                                  {formatarData(venda.atualizado_em)}
                                </Text>
                              )}
                            </Box>
                          </SimpleGrid>

                          <Text fontSize="2xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted" mb={2}>
                            Sessões consumidas
                          </Text>

                          {venda.atendimentos && venda.atendimentos.length > 0 ? (
                            <Box bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" overflow="hidden">
                              <Table.Root size="sm">
                                <Table.Header bg="bg.subtle">
                                  <Table.Row>
                                    <Table.ColumnHeader px={3.5} py={2.5} fontSize="xs" color="fg.muted">Ficha</Table.ColumnHeader>
                                    <Table.ColumnHeader px={3.5} py={2.5} fontSize="xs" color="fg.muted">Data</Table.ColumnHeader>
                                    <Table.ColumnHeader px={3.5} py={2.5} fontSize="xs" color="fg.muted">Status</Table.ColumnHeader>
                                  </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                  {venda.atendimentos.map((atendimento) => (
                                    <Table.Row key={atendimento.id}>
                                      <Table.Cell px={3.5} py={2.5} fontFamily="mono" fontSize="xs" fontWeight="semibold">
                                        {atendimento.num_ficha || atendimento.id}
                                      </Table.Cell>
                                      <Table.Cell px={3.5} py={2.5} fontSize="xs" color="fg.secondary">
                                        {atendimento.data_inicio
                                          ? new Date(atendimento.data_inicio).toLocaleDateString('pt-BR')
                                          : '--/--/----'}
                                      </Table.Cell>
                                      <Table.Cell px={3.5} py={2.5}>
                                        <Badge variant="subtle" rounded="md" fontSize="2xs">
                                          {atendimento.status}
                                        </Badge>
                                      </Table.Cell>
                                    </Table.Row>
                                  ))}
                                </Table.Body>
                              </Table.Root>
                            </Box>
                          ) : (
                            <Text fontSize="xs" color="fg.muted">
                              Nenhuma sessão consumida até o momento.
                            </Text>
                          )}
                        </Box>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Stack>
        </Box>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={3.5}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          justify="flex-end"
          flexShrink={0}
        >
          <Button
            type="button"
            size="sm"
            h="36px"
            px={5}
            rounded="xl"
            variant="outline"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.primary"
            fontWeight="semibold"
            fontSize="xs"
            cursor="pointer"
            onClick={onClose}
            _hover={{ bg: 'bg.muted' }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
