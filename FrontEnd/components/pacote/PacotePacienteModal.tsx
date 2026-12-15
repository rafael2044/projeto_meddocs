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

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

  return (
    <Flex
      position="fixed"
      inset={0}
      zIndex={80}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
    >
      <Flex
        role="dialog"
        aria-modal="true"
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW="3xl"
        maxH="90vh"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={6}
          py={4.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          justify="space-between"
          align="flex-start"
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              PACOTES DO PACIENTE • MEDDOCS
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Pacotes Ativos do Paciente
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Consulte saldo de sessões, histórico de consumo e status das assinaturas
            </Text>
          </Box>

          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo rolável */}
        <Box flex={1} overflowY="auto" p={6} className="custom-scrollbar">
          <Stack gap={5}>
            {/* Busca de Paciente */}
            <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
              <Stack gap={3}>
                <Flex align="center" justify="space-between" gap={2}>
                  <Text
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.1em"
                    textTransform="uppercase"
                    color={swissFgMuted}
                  >
                    Buscar paciente
                  </Text>
                  {!pacienteSelecionado && (
                    <HStack gap={1} p={0.5} bg={swissSurface} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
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
                          px={3}
                          py={1}
                          rounded="xs"
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.06em"
                          cursor="pointer"
                          bg={tipoBusca === tipo ? swissInk : 'transparent'}
                          color={tipoBusca === tipo ? 'white' : swissFgMuted}
                        >
                          {tipo === 'cpf' ? 'Por CPF' : 'Por Nome'}
                        </chakra.button>
                      ))}
                    </HStack>
                  )}
                </Flex>

                {!pacienteSelecionado ? (
                  <HStack gap={2}>
                    <Box position="relative" flex="1">
                      <Flex
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color={swissFgMuted}
                        zIndex={1}
                      >
                        <Icon icon="lucide:search" width={14} height={14} />
                      </Flex>
                      <Input
                        type="text"
                        value={termoBusca}
                        onChange={(e) => handleTermoBuscaChange(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPacientes())}
                        placeholder={tipoBusca === 'cpf' ? '000.000.000-00' : 'Digite o nome do paciente...'}
                        disabled={loading}
                        h="38px"
                        pl={9}
                        pr={3.5}
                        fontSize="sm"
                        fontFamily={tipoBusca === 'cpf' ? 'mono' : undefined}
                        rounded="sm"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        color={swissFgPrimary}
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                      />
                    </Box>
                    <Button
                      type="button"
                      onClick={buscarPacientes}
                      disabled={loading || !termoBusca.trim()}
                      h="38px"
                      px={4}
                      rounded="sm"
                      bg={swissInk}
                      color="white"
                      fontSize="xs"
                      fontWeight="600"
                      cursor="pointer"
                      _hover={{ bg: swissInkHover }}
                      _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                      flexShrink={0}
                    >
                      {loading ? <Spinner size="xs" color="white" /> : 'Buscar'}
                    </Button>
                  </HStack>
                ) : (
                  <Flex
                    align="center"
                    justify="space-between"
                    gap={3}
                    px={3.5}
                    py={3}
                    rounded="sm"
                    bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                    borderWidth="1px"
                    borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                    borderLeftWidth="3px"
                    borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                  >
                    <HStack gap={3} minW={0}>
                      <Flex
                        w={9}
                        h={9}
                        rounded="sm"
                        bg={{ base: 'emerald.600', _dark: 'emerald.500' }}
                        color="white"
                        align="center"
                        justify="center"
                        fontFamily="mono"
                        fontWeight="700"
                        fontSize="xs"
                        flexShrink={0}
                      >
                        {pacienteSelecionado.nome.charAt(0).toUpperCase()}
                      </Flex>
                      <Box minW={0}>
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                          {pacienteSelecionado.nome}
                        </Text>
                        <Text fontSize="11px" color={swissFgMuted} fontFamily="mono" fontVariantNumeric="tabular-nums">
                          CPF: {pacienteSelecionado.cpf ? maskCPF(pacienteSelecionado.cpf) : '—'}
                        </Text>
                      </Box>
                    </HStack>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      h="28px"
                      px={3}
                      rounded="sm"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      color={swissFgPrimary}
                      fontWeight="600"
                      cursor="pointer"
                      _hover={{ borderColor: swissBorderStrong }}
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
                  <Box borderWidth="1px" borderColor={swissBorder} bg={swissSurface} rounded="sm" overflow="hidden">
                    <Stack gap={0} divideY="1px" divideColor={swissBorder}>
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
                          _hover={{ bg: swissSubtle }}
                        >
                          <Box minW={0}>
                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                              {p.nome}
                            </Text>
                            <Text fontSize="11px" color={swissFgMuted} fontFamily="mono" fontVariantNumeric="tabular-nums">
                              {p.cpf ? maskCPF(p.cpf) : '—'}
                            </Text>
                          </Box>
                          <Box color={swissFgMuted}>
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
                )}
              </Stack>
            </Box>

            {/* Lista de Pacotes */}
            {pacotes.length === 0 && !loading && !erro ? (
              <VStack
                p={8}
                textAlign="center"
                justify="center"
                gap={2}
                bg={swissSubtle}
                borderWidth="1px"
                borderStyle="dashed"
                borderColor={swissBorder}
                rounded="sm"
              >
                <Flex
                  w={10}
                  h={10}
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  align="center"
                  justify="center"
                  color={swissFgMuted}
                >
                  <Icon icon="lucide:package" width={18} height={18} />
                </Flex>
                <Text fontSize="xs" fontWeight="medium" color={swissFgMuted}>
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
                      bg={swissSurface}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      rounded="sm"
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
                            <Text fontWeight="600" color={swissFgPrimary} fontSize="sm">
                              {venda.pacote?.nome || `Pacote #${venda.pacote_id}`}
                            </Text>
                            <Badge
                              rounded="xs"
                              px={2}
                              py={0.5}
                              fontSize="10px"
                              fontFamily="mono"
                              fontWeight="700"
                              letterSpacing="0.06em"
                              textTransform="uppercase"
                              variant="subtle"
                              colorPalette={venda.ativo ? 'emerald' : 'slate'}
                            >
                              {venda.ativo ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </HStack>

                          <Box mt={3} maxW="sm">
                            <Flex justify="space-between" fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgMuted} mb={1.5}>
                              <Text>{usadas} de {venda.sessoes_totais} utilizadas</Text>
                              <Text fontWeight="700" color={swissFgPrimary}>Restam {venda.sessoes_restantes}</Text>
                            </Flex>
                            <Box w="full" bg="bg.muted" rounded="xs" h={1.5} overflow="hidden">
                              <Box
                                h={1.5}
                                rounded="xs"
                                transition="width 0.4s ease"
                                bg={venda.ativo ? swissInk : swissFgMuted}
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
                            borderColor={swissBorder}
                            bg={swissSurface}
                            color={swissFgPrimary}
                            rounded="sm"
                            px={3}
                            h="32px"
                            fontWeight="600"
                            cursor="pointer"
                            _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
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
                              rounded="sm"
                              px={3}
                              h="32px"
                              fontWeight="600"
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
                        <Box borderTopWidth="1px" borderColor={swissBorder} bg={swissSubtle} p={4}>
                          <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} mb={4}>
                            <Box bg={swissSurface} p={3} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
                              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted}>
                                Valor pago
                              </Text>
                              <Text fontSize="sm" fontWeight="700" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgPrimary} mt={1}>
                                R$ {Number(venda.valor_final).toFixed(2).replace('.', ',')}
                              </Text>
                              {Number(venda.desconto) > 0 && (
                                <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                                  Desc. R$ {Number(venda.desconto).toFixed(2).replace('.', ',')}
                                </Text>
                              )}
                            </Box>
                            <Box bg={swissSurface} p={3} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
                              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted}>
                                Data da venda
                              </Text>
                              <Text fontSize="sm" fontWeight="700" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgPrimary} mt={1}>
                                {new Date(venda.criado_em).toLocaleDateString('pt-BR')}
                              </Text>
                            </Box>
                            <Box bg={swissSurface} p={3} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
                              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted}>
                                Situação
                              </Text>
                              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} mt={1}>
                                {venda.ativo ? 'Disponível para uso' : 'Encerrado'}
                              </Text>
                              {venda.atualizado_em && (
                                <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgMuted}>
                                  {formatarData(venda.atualizado_em)}
                                </Text>
                              )}
                            </Box>
                          </SimpleGrid>

                          <Text
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            textTransform="uppercase"
                            letterSpacing="0.12em"
                            color={swissFgMuted}
                            mb={2}
                          >
                            Sessões consumidas
                          </Text>

                          {venda.atendimentos && venda.atendimentos.length > 0 ? (
                            <Box bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" overflow="hidden">
                              <Table.Root size="sm">
                                <Table.Header bg={swissSubtle}>
                                  <Table.Row>
                                    <Table.ColumnHeader px={3.5} py={2} fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color={swissFgMuted}>
                                      Ficha
                                    </Table.ColumnHeader>
                                    <Table.ColumnHeader px={3.5} py={2} fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color={swissFgMuted}>
                                      Data
                                    </Table.ColumnHeader>
                                    <Table.ColumnHeader px={3.5} py={2} fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.08em" color={swissFgMuted}>
                                      Status
                                    </Table.ColumnHeader>
                                  </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                  {venda.atendimentos.map((atendimento) => (
                                    <Table.Row key={atendimento.id}>
                                      <Table.Cell px={3.5} py={2.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                                        {atendimento.num_ficha || atendimento.id}
                                      </Table.Cell>
                                      <Table.Cell px={3.5} py={2.5} fontFamily="mono" fontVariantNumeric="tabular-nums" fontSize="xs" color={swissFgSecondary}>
                                        {atendimento.data_inicio
                                          ? new Date(atendimento.data_inicio).toLocaleDateString('pt-BR')
                                          : '--/--/----'}
                                      </Table.Cell>
                                      <Table.Cell px={3.5} py={2.5}>
                                        <Badge variant="subtle" rounded="xs" fontSize="10px" fontFamily="mono" fontWeight="700" textTransform="uppercase" letterSpacing="0.05em">
                                          {atendimento.status}
                                        </Badge>
                                      </Table.Cell>
                                    </Table.Row>
                                  ))}
                                </Table.Body>
                              </Table.Root>
                            </Box>
                          ) : (
                            <Text fontSize="xs" color={swissFgMuted}>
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

        {/* Rodapé Editorial */}
        <Flex
          px={6}
          py={3.5}
          bg={swissSubtle}
          borderTopWidth="1px"
          borderColor={swissBorder}
          align="center"
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
            {pacotes.length > 0 ? `${pacotes.length} pacote(s) localizado(s)` : 'Consulta de saldo e consumo'}
          </Text>
          <Button
            type="button"
            variant="outline"
            h="36px"
            px={4}
            rounded="sm"
            borderColor={swissBorder}
            bg={swissSurface}
            color={swissFgSecondary}
            fontWeight="600"
            fontSize="xs"
            cursor="pointer"
            onClick={onClose}
            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
          >
            Fechar
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
