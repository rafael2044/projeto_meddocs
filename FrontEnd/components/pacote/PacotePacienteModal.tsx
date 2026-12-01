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
  Select,
  Portal,
  createListCollection,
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

// Interfaces baseadas no seu schema Pydantic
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

  // Controle de UI
  const [pacoteExpandido, setPacoteExpandido] = useState<number | null>(null);
  const [desativandoId, setDesativandoId] = useState<number | null>(null);

  // Limpa o estado ao abrir/fechar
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
      const params: any = {};
      if (tipoBusca === 'cpf') params.cpf = termoBusca.replace(/\D/g, '');
      if (tipoBusca === 'nome') params.nome = termoBusca;

      const res = await pacienteService.listar(0, 50, params.nome, params.cpf);

      if (res.dados.length === 0) {
        setErro('Paciente não encontrado.');
      } else if (res.dados.length === 1) {
        selecionarPaciente(res.dados[0]);
      } else {
        setResultadosPacientes(res.dados);
      }
    } catch (error) {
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
      // Exemplo de chamada à API:
      await pacotePacienteService.disabledPacoteVinculado(pacotePacienteId);

      // Atualiza o estado local para refletir a mudança sem precisar recarregar
      setPacotes(
        pacotes.map((p) =>
          p.id === pacotePacienteId ? { ...p, ativo: false, atualizado_em: new Date().toISOString() } : p
        )
      );
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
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
      inset="0"
      zIndex={80}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW="4xl"
        maxH="90vh"
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.6)' }}
              borderWidth="1px"
              borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:package" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Pacotes Vinculados
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Consulte, visualize e gerencie assinaturas
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            variant="ghost"
            size="sm"
            rounded="lg"
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo do Modal com Scroll */}
        <Box p={6} overflowY="auto" flex="1">
          <Stack gap={6}>
            {/* Seção de Busca */}
            <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Stack gap={4}>
                <HStack gap={2} fontSize="xs" fontWeight="bold" color="fg.primary">
                  <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                    <Icon icon="lucide:search" width={16} height={16} />
                  </Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold">
                    1. Filtrar por Paciente
                  </Heading>
                </HStack>

                {!pacienteSelecionado ? (
                  <Flex direction={{ base: 'column', sm: 'row' }} gap={3}>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: "cpf", label: "CPF" }, { value: "nome", label: "Nome" }] });
                      return (
                        <Select.Root collection={_col1} value={String((tipoBusca) ?? '') !== '' ? [String(tipoBusca)] : []} onValueChange={(details) => {
                          setTipoBusca((details.value[0] ?? '') as any);
                          setTermoBusca('');
                          setResultadosPacientes([]);
                        }} disabled={loading} w={{ base: 'full', sm: '33.333333%' }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger px={3.5} pr={8} py={2.5} h="auto" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" rounded="xl" fontWeight="medium" fontSize="sm" color="fg.primary" cursor="pointer" _disabled={{ opacity: 0.6 }} _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
                              <Select.ValueText placeholder='Selecione...' truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator color="fg.muted" />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}

                    <Box flex="1" position="relative">
                      <Input
                        type="text"
                        value={termoBusca}
                        onChange={(e) => handleTermoBuscaChange(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPacientes())}
                        placeholder={tipoBusca === 'cpf' ? '000.000.000-00' : 'Digite o nome...'}
                        disabled={loading}
                        w="full"
                        px={3.5}
                        py={2.5}
                        h="auto"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        rounded="xl"
                        fontWeight="medium"
                        fontSize="sm"
                        color="fg.primary"
                        _placeholder={{ color: 'fg.muted' }}
                        _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                      />
                    </Box>

                    <Button
                      type="button"
                      onClick={buscarPacientes}
                      disabled={loading || !termoBusca}
                      px={5}
                      py={2.5}
                      h="auto"
                      rounded="xl"
                      fontWeight="semibold"
                      fontSize="sm"
                      shadow="sm"
                      whiteSpace="nowrap"
                      bg="blue.600"
                      color="white"
                      _hover={{ bg: 'blue.700' }}
                      _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                    >
                      <HStack gap={2}>
                        {loading && !pacienteSelecionado ? (
                          <Spinner size="xs" color="white" />
                        ) : (
                          <Icon icon="lucide:search" width={16} height={16} />
                        )}
                        <Text>Buscar Paciente</Text>
                      </HStack>
                    </Button>
                  </Flex>
                ) : (
                  <Flex
                    align="center"
                    justify="space-between"
                    bg={{ base: 'rgba(239, 246, 255, 0.8)', _dark: 'rgba(23, 37, 84, 0.4)' }}
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.6)' }}
                    p={4}
                    rounded="xl"
                  >
                    <HStack gap={3.5}>
                      <Flex
                        w={11}
                        h={11}
                        bgGradient="to-br"
                        gradientFrom="blue.600"
                        gradientTo="blue.700"
                        rounded="xl"
                        align="center"
                        justify="center"
                        color="white"
                        fontWeight="bold"
                        fontSize="md"
                        shadow="xs"
                        flexShrink={0}
                      >
                        {pacienteSelecionado.nome.charAt(0)}
                      </Flex>
                      <Box>
                        <Text fontWeight="bold" color="fg.primary" lineHeight="tight">
                          {pacienteSelecionado.nome}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" fontWeight="medium" mt={0.5} fontVariantNumeric="tabular-nums">
                          CPF: {pacienteSelecionado.cpf ? maskCPF(pacienteSelecionado.cpf) : 'N/A'}
                        </Text>
                      </Box>
                    </HStack>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      fontWeight="semibold"
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      _hover={{ bg: { base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' } }}
                      px={3}
                      py={1.5}
                      h="auto"
                      rounded="lg"
                      onClick={() => {
                        setPacienteSelecionado(null);
                        setTermoBusca('');
                        setPacotes([]);
                      }}
                    >
                      Trocar
                    </Button>
                  </Flex>
                )}

                {resultadosPacientes.length > 0 && !pacienteSelecionado && (
                  <Box borderWidth="1px" borderColor="border.subtle" bg="bg.surface" rounded="xl" overflow="hidden">
                    <Box
                      px={4}
                      py={2}
                      bg="bg.subtle"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      Selecione o paciente
                    </Box>
                    <Stack gap={0} divideY="1px" divideColor="border.subtle">
                      {resultadosPacientes.map((p) => (
                        <chakra.button
                          key={p.id}
                          type="button"
                          onClick={() => selecionarPaciente(p)}
                          display="flex"
                          w="full"
                          px={4}
                          py={3}
                          textAlign="left"
                          justifyContent="space-between"
                          alignItems="center"
                          bg="transparent"
                          cursor="pointer"
                          transition="background 0.15s"
                          _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.6)' } }}
                        >
                          <Box>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {p.nome}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt={0.5} fontVariantNumeric="tabular-nums">
                              CPF: {p.cpf ? maskCPF(p.cpf) : 'N/A'}
                            </Text>
                          </Box>
                          <Box color="fg.muted">
                            <Icon icon="lucide:user-check" width={16} height={16} />
                          </Box>
                        </chakra.button>
                      ))}
                    </Stack>
                  </Box>
                )}

                {erro && (
                  <HStack
                    p={4}
                    bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
                    color={{ base: 'red.600', _dark: 'red.400' }}
                    borderWidth="1px"
                    borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                    rounded="xl"
                    fontSize="sm"
                    fontWeight="semibold"
                    gap={2}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:circle-alert" width={16} height={16} />
                    </Box>
                    <Text>{erro}</Text>
                  </HStack>
                )}
              </Stack>
            </Box>

            {/* Listagem de Pacotes */}
            <Stack gap={4}>
              <HStack gap={2} fontSize="xs" fontWeight="bold" color="fg.primary">
                <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  <Icon icon="lucide:list-ordered" width={16} height={16} />
                </Box>
                <Heading as="h3" fontSize="xs" fontWeight="bold">
                  2. Pacotes do Paciente
                </Heading>
              </HStack>

              {pacotes.length === 0 && !loading && !erro && (
                <VStack
                  p={8}
                  textAlign="center"
                  justify="center"
                  gap={2.5}
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderStyle="dashed"
                  borderColor="border.subtle"
                  rounded="2xl"
                >
                  <Flex w={12} h={12} rounded="xl" bg="bg.muted" align="center" justify="center" color="fg.muted">
                    <Icon icon="lucide:package" width={24} height={24} />
                  </Flex>
                  <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                    Faça uma busca para visualizar os pacotes
                  </Text>
                </VStack>
              )}

              <Stack gap={4}>
                {pacotes.map((venda) => {
                  const progresso = ((venda.sessoes_totais - venda.sessoes_restantes) / venda.sessoes_totais) * 100;
                  const isExpandido = pacoteExpandido === venda.id;

                  return (
                    <Box
                      key={venda.id}
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      shadow="xs"
                      overflow="hidden"
                      transition="border-color 0.15s"
                      _hover={{ borderColor: { base: 'blue.300', _dark: 'rgba(29, 78, 216, 0.6)' } }}
                    >
                      {/* Resumo do Card (Sempre visível) */}
                      <Flex
                        p={5}
                        direction={{ base: 'column', sm: 'row' }}
                        gap={4}
                        align={{ base: 'flex-start', sm: 'center' }}
                        justify="space-between"
                      >
                        <Box flex="1" w="full">
                          <Flex align="center" gap={2.5} mb={2} wrap="wrap">
                            <Heading as="h3" fontWeight="bold" color="fg.primary" fontSize="md">
                              {venda.pacote?.nome || `Pacote #${venda.pacote_id}`}
                            </Heading>
                            <Badge
                              px={2.5}
                              py={0.5}
                              rounded="full"
                              fontSize="xs"
                              fontWeight="semibold"
                              borderWidth="1px"
                              display="inline-flex"
                              alignItems="center"
                              gap={1}
                              textTransform="none"
                              bg={
                                venda.ativo
                                  ? { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.6)' }
                                  : 'bg.subtle'
                              }
                              color={
                                venda.ativo
                                  ? { base: 'emerald.700', _dark: 'emerald.400' }
                                  : 'fg.muted'
                              }
                              borderColor={
                                venda.ativo
                                  ? { base: 'emerald.200', _dark: 'rgba(6, 95, 70, 0.6)' }
                                  : 'border.subtle'
                              }
                            >
                              {venda.ativo ? (
                                <Icon icon="lucide:check-circle" width={14} height={14} />
                              ) : (
                                <Icon icon="lucide:ban" width={14} height={14} />
                              )}
                              {venda.ativo ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </Flex>

                          {/* Barra de Progresso de Sessões */}
                          <Box mt={3} maxW="md" w="full">
                            <Flex
                              justify="space-between"
                              fontSize="xs"
                              fontWeight="medium"
                              color="fg.muted"
                              mb={1.5}
                              fontVariantNumeric="tabular-nums"
                            >
                              <Text>{venda.sessoes_totais - venda.sessoes_restantes} Utilizadas</Text>
                              <Text>Restam {venda.sessoes_restantes}</Text>
                            </Flex>
                            <Box w="full" bg="bg.muted" rounded="full" h={2} overflow="hidden">
                              <Box
                                h={2}
                                rounded="full"
                                transition="width 0.5s"
                                bg={
                                  venda.ativo
                                    ? { base: 'blue.600', _dark: 'blue.500' }
                                    : { base: 'slate.400', _dark: 'slate.600' }
                                }
                                style={{ width: `${progresso}%` }}
                              />
                            </Box>
                          </Box>
                        </Box>

                        <Flex
                          direction={{ base: 'row', sm: 'column' }}
                          gap={2}
                          w={{ base: 'full', sm: 'auto' }}
                          flexShrink={0}
                          mt={{ base: 2, sm: 0 }}
                        >
                          <Button
                            type="button"
                            onClick={() => toggleExpandir(venda.id)}
                            flex={{ base: '1', sm: 'none' }}
                            px={4}
                            py={2}
                            h="auto"
                            bg="bg.subtle"
                            _hover={{ bg: 'bg.muted' }}
                            borderWidth="1px"
                            borderColor="border.subtle"
                            color="fg.primary"
                            rounded="xl"
                            fontSize="xs"
                            fontWeight="semibold"
                          >
                            <HStack gap={1.5}>
                              {isExpandido ? (
                                <Icon icon="lucide:chevron-up" width={16} height={16} />
                              ) : (
                                <Icon icon="lucide:chevron-down" width={16} height={16} />
                              )}
                              <Text>Detalhes</Text>
                            </HStack>
                          </Button>

                          {venda.ativo && (
                            <Button
                              type="button"
                              onClick={() => handleDesativar(venda.id)}
                              disabled={desativandoId === venda.id}
                              flex={{ base: '1', sm: 'none' }}
                              px={4}
                              py={2}
                              h="auto"
                              bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
                              _hover={{ bg: { base: 'red.100', _dark: 'rgba(127, 29, 29, 0.5)' } }}
                              borderWidth="1px"
                              borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.6)' }}
                              color={{ base: 'red.600', _dark: 'red.400' }}
                              rounded="xl"
                              fontSize="xs"
                              fontWeight="semibold"
                              _disabled={{ opacity: 0.5 }}
                            >
                              <HStack gap={1.5}>
                                <Icon icon="lucide:ban" width={16} height={16} />
                                <Text>{desativandoId === venda.id ? 'Aguarde...' : 'Desativar'}</Text>
                              </HStack>
                            </Button>
                          )}
                        </Flex>
                      </Flex>

                      {/* Detalhes Expandidos */}
                      {isExpandido && (
                        <Box borderTopWidth="1px" borderColor="border.subtle" bg="bg.subtle" p={5}>
                          <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4} mb={5}>
                            <Box bg="bg.surface" p={4} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                              <HStack fontSize="xs" fontWeight="medium" color="fg.muted" mb={1.5} gap={1.5}>
                                <Icon icon="lucide:dollar-sign" width={14} height={14} />
                                <Text>Financeiro</Text>
                              </HStack>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
                                Total: R$ {Number(venda.valor_final).toFixed(2).toString().replace('.', ',')}
                              </Text>
                              {Number(venda.desconto) > 0 && (
                                <Text
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                                  mt={1}
                                  fontVariantNumeric="tabular-nums"
                                >
                                  Desconto: R$ {Number(venda.desconto).toFixed(2).toString().replace('.', ',')}
                                </Text>
                              )}
                            </Box>

                            <Box bg="bg.surface" p={4} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                              <HStack fontSize="xs" fontWeight="medium" color="fg.muted" mb={1.5} gap={1.5}>
                                <Icon icon="lucide:calendar-days" width={14} height={14} />
                                <Text>Data da Venda</Text>
                              </HStack>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary" fontVariantNumeric="tabular-nums">
                                {new Date(venda.criado_em).toLocaleDateString('pt-BR')}
                              </Text>
                            </Box>

                            <Box bg="bg.surface" p={4} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                              <HStack fontSize="xs" fontWeight="medium" color="fg.muted" mb={1.5} gap={1.5}>
                                <Icon icon="lucide:activity" width={14} height={14} />
                                <Text>Status</Text>
                              </HStack>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                                {venda.ativo ? 'Pronto para uso' : 'Bloqueado/Encerrado'}
                              </Text>
                              {venda.atualizado_em && (
                                <Text fontSize="xs" color="fg.muted" mt={1} fontVariantNumeric="tabular-nums">
                                  Modificado em: {formatarData(venda.atualizado_em)}
                                </Text>
                              )}
                            </Box>
                          </SimpleGrid>

                          {/* Histórico de Atendimentos */}
                          <Box>
                            <HStack
                              fontSize="xs"
                              fontWeight="bold"
                              color="fg.secondary"
                              mb={3}
                              pb={2}
                              borderBottomWidth="1px"
                              borderColor="border.subtle"
                              gap={2}
                            >
                              <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                                <Icon icon="lucide:list-ordered" width={16} height={16} />
                              </Box>
                              <Heading as="h4" fontSize="xs" fontWeight="bold">
                                Histórico de Sessões Consumidas
                              </Heading>
                            </HStack>

                            {venda.atendimentos && venda.atendimentos?.length > 0 ? (
                              <Box
                                bg="bg.surface"
                                borderWidth="1px"
                                borderColor="border.subtle"
                                rounded="xl"
                                overflow="hidden"
                                shadow="xs"
                              >
                                <Table.Root size="sm" w="full" variant="line">
                                  <Table.Header bg="bg.subtle">
                                    <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                                        Num. Ficha
                                      </Table.ColumnHeader>
                                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                                        Data
                                      </Table.ColumnHeader>
                                      <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                                        Status
                                      </Table.ColumnHeader>
                                    </Table.Row>
                                  </Table.Header>
                                  <Table.Body fontSize="sm">
                                    {venda.atendimentos.map((atendimento) => (
                                      <Table.Row
                                        key={atendimento.id}
                                        borderBottomWidth="1px"
                                        borderColor="border.subtle"
                                        _hover={{ bg: { base: 'rgba(239, 246, 255, 0.3)', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                                      >
                                        <Table.Cell
                                          px={4}
                                          py={3}
                                          fontWeight="semibold"
                                          color="fg.primary"
                                          fontVariantNumeric="tabular-nums"
                                        >
                                          {atendimento.num_ficha || atendimento.id}
                                        </Table.Cell>
                                        <Table.Cell
                                          px={4}
                                          py={3}
                                          color="fg.secondary"
                                          fontWeight="medium"
                                          fontVariantNumeric="tabular-nums"
                                        >
                                          {atendimento.data_inicio
                                            ? new Date(atendimento.data_inicio).toLocaleDateString('pt-BR')
                                            : '--/--/----'}
                                        </Table.Cell>
                                        <Table.Cell px={4} py={3}>
                                          <Badge
                                            px={2.5}
                                            py={0.5}
                                            bg="bg.subtle"
                                            color="fg.secondary"
                                            borderWidth="1px"
                                            borderColor="border.subtle"
                                            rounded="lg"
                                            fontSize="xs"
                                            fontWeight="semibold"
                                            textTransform="none"
                                          >
                                            {atendimento.status}
                                          </Badge>
                                        </Table.Cell>
                                      </Table.Row>
                                    ))}
                                  </Table.Body>
                                </Table.Root>
                              </Box>
                            ) : (
                              <Box
                                p={4}
                                textAlign="center"
                                fontSize="xs"
                                fontWeight="medium"
                                color="fg.muted"
                                bg="bg.surface"
                                borderWidth="1px"
                                borderStyle="dashed"
                                borderColor="border.subtle"
                                rounded="xl"
                              >
                                Nenhuma sessão foi consumida deste pacote até o momento.
                              </Box>
                            )}
                          </Box>
                        </Box>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            </Stack>
          </Stack>
        </Box>
      </Flex>
    </Flex>
  );
}
