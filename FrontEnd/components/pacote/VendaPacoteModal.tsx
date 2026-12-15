'use client';

import { useState, useEffect, useMemo, FormEvent } from 'react';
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
  Portal,
  Select,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { pacienteService } from '@/services/pacienteService';
import { pacoteService } from '@/services/pacoteService';
import { pacotePacienteService } from '@/services/pacotePacienteService';
import { Pacote } from '@/types/assistencial/pacote';
import { Paciente } from '@/types/assistencial/paciente';
import { maskCPF, removerMascara } from '@/utils/masks';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface VendaPacoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function VendaPacoteModal({ isOpen, onClose, onSuccess }: VendaPacoteModalProps) {
  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome'>('cpf');
  const [termoBusca, setTermoBusca] = useState('');
  const [resultadosBusca, setResultadosBusca] = useState<Paciente[]>([]);
  const [buscandoPaciente, setBuscandoPaciente] = useState(false);
  const [pacienteEncontrado, setPacienteEncontrado] = useState<Paciente | null>(null);
  const [erroBusca, setErroBusca] = useState('');

  const [pacoteId, setPacoteId] = useState<number | ''>('');
  const [desconto, setDesconto] = useState<number | ''>('');
  const [pacotes, setPacotes] = useState<Pacote[]>([]);
  const [loadingVenda, setLoadingVenda] = useState(false);
  const [erroVenda, setErroVenda] = useState('');

  const pacotesCollection = useMemo(
    () =>
      createListCollection({
        items: pacotes.map((p) => ({
          value: String(p.id),
          label: `${p.nome} • ${p.quant_sessoes} sessões`,
        })),
      }),
    [pacotes],
  );

  useEffect(() => {
    if (isOpen && pacotes.length === 0) {
      pacoteService.listar(0, 1000, undefined, undefined, true).then((response) => {
        setPacotes(response.dados);
      });
    }

    if (isOpen) {
      setTermoBusca('');
      setTipoBusca('cpf');
      setResultadosBusca([]);
      setPacienteEncontrado(null);
      setPacoteId('');
      setDesconto('');
      setErroBusca('');
      setErroVenda('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const pacoteSelecionado = pacotes.find((p) => p.id === Number(pacoteId));
  const valorBase = Number(pacoteSelecionado?.valor_base || 0);
  const valorDesconto = Number(desconto) || 0;
  const valorFinal = Math.max(0, valorBase - valorDesconto);

  const buscarPaciente = async () => {
    if (!termoBusca.trim()) return;

    if (tipoBusca === 'cpf' && removerMascara(termoBusca).length !== 11) {
      setErroBusca('Digite um CPF válido com 11 números.');
      return;
    }

    setErroBusca('');
    setResultadosBusca([]);
    setBuscandoPaciente(true);

    try {
      const res = await pacienteService.listar(
        0,
        50,
        tipoBusca === 'nome' ? termoBusca : undefined,
        tipoBusca === 'cpf' ? removerMascara(termoBusca) : undefined,
      );

      if (res.dados.length === 0) {
        setErroBusca('Paciente não encontrado. Verifique os dados informados.');
      } else if (res.dados.length === 1) {
        setPacienteEncontrado(res.dados[0]);
      } else {
        setResultadosBusca(res.dados);
      }
    } catch {
      setPacienteEncontrado(null);
      setErroBusca('Erro ao buscar paciente. Tente novamente.');
    } finally {
      setBuscandoPaciente(false);
    }
  };

  const handleTermoBuscaChange = (val: string) => {
    if (tipoBusca === 'cpf') setTermoBusca(maskCPF(val));
    else setTermoBusca(val);
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErroVenda('');

    if (!pacienteEncontrado) return setErroVenda('Busque e selecione um paciente primeiro.');
    if (!pacoteSelecionado) return setErroVenda('Selecione um pacote do catálogo.');
    if (valorDesconto > valorBase) return setErroVenda('O desconto não pode ser maior que o valor do pacote.');

    setLoadingVenda(true);

    try {
      await pacotePacienteService.create({
        paciente_id: pacienteEncontrado.id,
        pacote_id: Number(pacoteId),
        desconto: Number(desconto) || 0,
      });
      toast.success('Pacote vendido com sucesso!');
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const msg = axiosError.response?.data?.detail || 'Erro ao registrar a venda do pacote.';
      setErroVenda(msg);
      toast.error(msg);
    } finally {
      setLoadingVenda(false);
    }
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
        maxW="xl"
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
              VENDA DE PACOTE • MEDDOCS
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
              Vender Pacote
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              Vincule um pacote de sessões a um paciente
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
            {/* Etapa 1: Paciente */}
            <Box p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
              <Stack gap={3}>
                <Flex align="center" justify="space-between" gap={2}>
                  <HStack gap={2}>
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.12em"
                      textTransform="uppercase"
                      color={pacienteEncontrado ? { base: 'emerald.600', _dark: 'emerald.400' } : swissAccent}
                    >
                      01 / PACIENTE
                    </Text>
                    {pacienteEncontrado && (
                      <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                        <Icon icon="lucide:check" width={13} height={13} />
                      </Box>
                    )}
                  </HStack>

                  {!pacienteEncontrado && (
                    <HStack gap={1} p={0.5} bg={swissSurface} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
                      {(['cpf', 'nome'] as const).map((tipo) => (
                        <chakra.button
                          key={tipo}
                          type="button"
                          onClick={() => {
                            setTipoBusca(tipo);
                            setTermoBusca('');
                            setResultadosBusca([]);
                            setErroBusca('');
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

                {!pacienteEncontrado ? (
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
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                        placeholder={tipoBusca === 'cpf' ? '000.000.000-00' : 'Digite o nome do paciente...'}
                        disabled={buscandoPaciente}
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
                      onClick={buscarPaciente}
                      disabled={buscandoPaciente || !termoBusca.trim()}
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
                      {buscandoPaciente ? <Spinner size="xs" color="white" /> : 'Buscar'}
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
                        {pacienteEncontrado.nome.charAt(0).toUpperCase()}
                      </Flex>
                      <Box minW={0}>
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                          {pacienteEncontrado.nome}
                        </Text>
                        <Text fontSize="11px" color={swissFgMuted} fontFamily="mono" fontVariantNumeric="tabular-nums">
                          CPF: {pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : '—'}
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
                        setPacienteEncontrado(null);
                        setTermoBusca('');
                        setResultadosBusca([]);
                      }}
                    >
                      Trocar
                    </Button>
                  </Flex>
                )}

                {resultadosBusca.length > 0 && !pacienteEncontrado && (
                  <Box
                    borderWidth="1px"
                    borderColor={swissBorder}
                    rounded="sm"
                    bg={swissSurface}
                    maxH={44}
                    overflowY="auto"
                    className="custom-scrollbar"
                  >
                    <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                      {resultadosBusca.map((p) => (
                        <chakra.button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPacienteEncontrado(p);
                            setResultadosBusca([]);
                          }}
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

                {erroBusca && (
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
                    <Text fontWeight="medium">{erroBusca}</Text>
                  </HStack>
                )}
              </Stack>
            </Box>

            {/* Etapa 2: Pacote e Valores */}
            <Stack
              gap={4}
              opacity={pacienteEncontrado ? 1 : 0.45}
              pointerEvents={pacienteEncontrado ? 'auto' : 'none'}
              transition="opacity 0.2s ease"
            >
              <HStack gap={2}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.12em"
                  textTransform="uppercase"
                  color={pacoteSelecionado ? { base: 'emerald.600', _dark: 'emerald.400' } : swissAccent}
                >
                  02 / PACOTE E CONDIÇÕES
                </Text>
                {pacoteSelecionado && (
                  <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                    <Icon icon="lucide:check" width={13} height={13} />
                  </Box>
                )}
              </HStack>

              {erroVenda && (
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
                  <Text fontWeight="medium">{erroVenda}</Text>
                </HStack>
              )}

              <chakra.form id="venda-pacote-form" onSubmit={handleCreateSubmit}>
                <Stack gap={4}>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <chakra.label
                        display="block"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                        mb={1.5}
                      >
                        Pacote <Box as="span" color={swissAccent}>*</Box>
                      </chakra.label>
                      <Select.Root
                        collection={pacotesCollection}
                        value={pacoteId ? [String(pacoteId)] : []}
                        onValueChange={(details) => {
                          const val = details.value[0] ?? '';
                          setPacoteId(val ? Number(val) : '');
                          setDesconto('');
                        }}
                        positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                      >
                        <Select.HiddenSelect />
                        <Select.Control>
                          <Select.Trigger
                            h="38px"
                            px={3.5}
                            fontSize="sm"
                            rounded="sm"
                            borderColor={swissBorder}
                            bg={swissSurface}
                            color={swissFgPrimary}
                            cursor="pointer"
                            _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                          >
                            <Select.ValueText placeholder="Escolha no catálogo..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content
                              bg={swissSurface}
                              borderWidth="1px"
                              borderColor={swissBorder}
                              rounded="md"
                              shadow="lg"
                              p={1}
                              minW="var(--reference-width)"
                              maxW="min(420px, calc(100vw - 24px))"
                              maxH="240px"
                              overflowY="auto"
                              className="custom-scrollbar"
                            >
                              {pacotesCollection.items.map((item) => (
                                <Select.Item
                                  key={item.value}
                                  item={item}
                                  rounded="sm"
                                  px={2.5}
                                  py={2}
                                  fontSize="sm"
                                  cursor="pointer"
                                  _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                                >
                                  <Select.ItemText>{item.label}</Select.ItemText>
                                  <Select.ItemIndicator color={swissAccent} />
                                </Select.Item>
                              ))}
                            </Select.Content>
                          </Select.Positioner>
                        </Portal>
                      </Select.Root>
                    </Box>

                    <Box opacity={pacoteId ? 1 : 0.5} pointerEvents={pacoteId ? 'auto' : 'none'}>
                      <chakra.label
                        htmlFor="venda-desconto"
                        display="block"
                        fontSize="10px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.1em"
                        textTransform="uppercase"
                        color={swissFgMuted}
                        mb={1.5}
                      >
                        Desconto (R$) <Text as="span" fontWeight="normal">(opcional)</Text>
                      </chakra.label>
                      <Input
                        id="venda-desconto"
                        type="number"
                        step="0.01"
                        min={0}
                        max={valorBase}
                        value={desconto}
                        onChange={(e) => setDesconto(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="0,00"
                        h="38px"
                        px={3.5}
                        fontSize="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        rounded="sm"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        color={swissFgPrimary}
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                      />
                    </Box>
                  </SimpleGrid>

                  {pacoteSelecionado && (
                    <Box
                      p={4}
                      rounded="sm"
                      bg={swissSubtle}
                      borderWidth="1px"
                      borderColor={swissBorder}
                      borderLeftWidth="3px"
                      borderLeftColor={swissAccent}
                    >
                      <Flex align="center" justify="space-between" mb={3}>
                        <Text
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.12em"
                          textTransform="uppercase"
                          color={swissFgMuted}
                        >
                          Resumo financeiro
                        </Text>
                        <Badge
                          colorPalette="brand"
                          variant="subtle"
                          rounded="xs"
                          px={2}
                          py={0.5}
                          fontSize="10px"
                          fontFamily="mono"
                          fontWeight="700"
                          textTransform="uppercase"
                          letterSpacing="0.06em"
                        >
                          {pacoteSelecionado.quant_sessoes} sessões
                        </Badge>
                      </Flex>
                      <Stack gap={1.5} fontSize="xs">
                        <Flex justify="space-between" color={swissFgSecondary}>
                          <Text>Valor base</Text>
                          <Text fontFamily="mono" fontVariantNumeric="tabular-nums">
                            R$ {valorBase.toFixed(2).replace('.', ',')}
                          </Text>
                        </Flex>
                        {valorDesconto > 0 && (
                          <Flex justify="space-between" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                            <Text>Desconto</Text>
                            <Text fontFamily="mono" fontVariantNumeric="tabular-nums">
                              - R$ {valorDesconto.toFixed(2).replace('.', ',')}
                            </Text>
                          </Flex>
                        )}
                        <Flex justify="space-between" align="baseline" pt={2.5} mt={1} borderTopWidth="1px" borderColor={swissBorder}>
                          <Text fontWeight="600" color={swissFgPrimary}>Total a pagar</Text>
                          <Text
                            fontSize="lg"
                            fontWeight="700"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            color={swissAccent}
                          >
                            R$ {valorFinal.toFixed(2).replace('.', ',')}
                          </Text>
                        </Flex>
                      </Stack>
                    </Box>
                  )}
                </Stack>
              </chakra.form>
            </Stack>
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
            * Campos obrigatórios
          </Text>
          <HStack gap={2}>
            <Button
              type="button"
              variant="outline"
              h="36px"
              px={4}
              rounded="sm"
              borderColor={swissBorder}
              bg={swissSurface}
              color={swissFgSecondary}
              fontSize="xs"
              fontWeight="600"
              cursor="pointer"
              onClick={onClose}
              disabled={loadingVenda}
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="venda-pacote-form"
              disabled={loadingVenda || !pacoteId || !pacienteEncontrado}
              h="36px"
              px={5}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontWeight="600"
              letterSpacing="0.02em"
              fontSize="xs"
              gap={1.5}
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
              _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
            >
              {loadingVenda ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={14} height={14} />}
              Finalizar Venda
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </Flex>
  );
}
