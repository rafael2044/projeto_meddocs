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
        maxW="xl"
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
              bg={{ base: 'emerald.50', _dark: 'emerald.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
              align="center"
              justify="center"
              color={{ base: 'emerald.600', _dark: 'emerald.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:badge-dollar-sign" width={19} height={19} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" letterSpacing="-0.02em">
                Vender Pacote
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                Vincule um pacote de sessões a um paciente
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
          <Stack gap={6}>
            {/* ETAPA 1: PACIENTE */}
            <Stack gap={3}>
              <Flex align="center" justify="space-between" gap={2}>
                <HStack gap={2}>
                  <Flex
                    w={5}
                    h={5}
                    rounded="full"
                    align="center"
                    justify="center"
                    fontSize="2xs"
                    fontWeight="bold"
                    bg={pacienteEncontrado ? 'emerald.500' : 'brand.600'}
                    color="white"
                  >
                    {pacienteEncontrado ? <Icon icon="lucide:check" width={12} height={12} /> : '1'}
                  </Flex>
                  <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                    Paciente
                  </Text>
                </HStack>

                {!pacienteEncontrado && (
                  <HStack gap={1} p={0.5} bg="bg.subtle" rounded="lg" borderWidth="1px" borderColor="border.subtle">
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

              {!pacienteEncontrado ? (
                <HStack gap={2}>
                  <Box position="relative" flex="1">
                    <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1}>
                      <Icon icon="lucide:search" width={15} height={15} />
                    </Flex>
                    <Input
                      type="text"
                      value={termoBusca}
                      onChange={(e) => handleTermoBuscaChange(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                      placeholder={tipoBusca === 'cpf' ? '000.000.000-00' : 'Digite o nome do paciente...'}
                      disabled={buscandoPaciente}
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
                    onClick={buscarPaciente}
                    disabled={buscandoPaciente || !termoBusca.trim()}
                    h="42px"
                    px={4}
                    rounded="xl"
                    colorPalette="brand"
                    variant="subtle"
                    fontSize="xs"
                    fontWeight="semibold"
                    cursor="pointer"
                    flexShrink={0}
                  >
                    {buscandoPaciente ? <Spinner size="xs" /> : 'Buscar'}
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
                      {pacienteEncontrado.nome.charAt(0).toUpperCase()}
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="semibold" color="fg.primary" truncate>
                        {pacienteEncontrado.nome}
                      </Text>
                      <Text fontSize="xs" color="fg.muted" fontFamily="mono">
                        CPF: {pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : '—'}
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
                  borderColor="border.subtle"
                  rounded="xl"
                  bg="bg.surface"
                  maxH={44}
                  overflowY="auto"
                  className="custom-scrollbar"
                >
                  <Stack gap={0} divideY="1px" divideColor="border.subtle">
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

              {erroBusca && (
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
                  <Text>{erroBusca}</Text>
                </HStack>
              )}
            </Stack>

            {/* ETAPA 2: PACOTE E VALORES */}
            <Stack
              gap={4}
              pt={4}
              borderTopWidth="1px"
              borderColor="border.subtle"
              opacity={pacienteEncontrado ? 1 : 0.45}
              pointerEvents={pacienteEncontrado ? 'auto' : 'none'}
              transition="opacity 0.2s ease"
            >
              <HStack gap={2}>
                <Flex
                  w={5}
                  h={5}
                  rounded="full"
                  align="center"
                  justify="center"
                  fontSize="2xs"
                  fontWeight="bold"
                  bg={pacoteSelecionado ? 'emerald.500' : 'brand.600'}
                  color="white"
                >
                  {pacoteSelecionado ? <Icon icon="lucide:check" width={12} height={12} /> : '2'}
                </Flex>
                <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                  Pacote e condições
                </Text>
              </HStack>

              {erroVenda && (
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
                  <Text>{erroVenda}</Text>
                </HStack>
              )}

              <chakra.form id="venda-pacote-form" onSubmit={handleCreateSubmit}>
                <Stack gap={4}>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                    <Box>
                      <Text fontSize="xs" fontWeight="medium" color="fg.secondary" mb={1.5}>
                        Pacote <Text as="span" color="rose.500">*</Text>
                      </Text>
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
                          <Select.Trigger h="42px" px={3.5} fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.subtle" color="fg.primary">
                            <Select.ValueText placeholder="Escolha no catálogo..." truncate />
                          </Select.Trigger>
                          <Select.IndicatorGroup>
                            <Select.Indicator />
                          </Select.IndicatorGroup>
                        </Select.Control>
                        <Portal>
                          <Select.Positioner zIndex={2000}>
                            <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(420px, calc(100vw - 24px))" maxH="240px" overflowY="auto" className="custom-scrollbar">
                              {pacotesCollection.items.map((item) => (
                                <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                  <Select.ItemText>{item.label}</Select.ItemText>
                                  <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                </Select.Item>
                              ))}
                            </Select.Content>
                          </Select.Positioner>
                        </Portal>
                      </Select.Root>
                    </Box>

                    <Box opacity={pacoteId ? 1 : 0.5} pointerEvents={pacoteId ? 'auto' : 'none'}>
                      <chakra.label htmlFor="venda-desconto" display="block" fontSize="xs" fontWeight="medium" color="fg.secondary" mb={1.5}>
                        Desconto (R$) <Text as="span" color="fg.muted" fontWeight="normal">(opcional)</Text>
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
                        h="42px"
                        px={3.5}
                        fontSize="sm"
                        rounded="xl"
                        borderColor="border.subtle"
                        bg="bg.subtle"
                        color="fg.primary"
                      />
                    </Box>
                  </SimpleGrid>

                  {pacoteSelecionado && (
                    <Box p={4} rounded="xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
                      <Flex align="center" justify="space-between" mb={3}>
                        <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                          Resumo financeiro
                        </Text>
                        <Badge colorPalette="brand" variant="subtle" rounded="full" fontSize="2xs">
                          {pacoteSelecionado.quant_sessoes} sessões
                        </Badge>
                      </Flex>
                      <Stack gap={1.5} fontSize="xs">
                        <Flex justify="space-between" color="fg.secondary">
                          <Text>Valor base</Text>
                          <Text fontFamily="mono">R$ {valorBase.toFixed(2).replace('.', ',')}</Text>
                        </Flex>
                        {valorDesconto > 0 && (
                          <Flex justify="space-between" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                            <Text>Desconto</Text>
                            <Text fontFamily="mono">- R$ {valorDesconto.toFixed(2).replace('.', ',')}</Text>
                          </Flex>
                        )}
                        <Flex justify="space-between" align="baseline" pt={2.5} mt={1} borderTopWidth="1px" borderColor="border.subtle">
                          <Text fontWeight="bold" color="fg.primary">Total a pagar</Text>
                          <Text fontSize="lg" fontWeight="bold" fontFamily="mono" color={{ base: 'brand.600', _dark: 'brand.400' }}>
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

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          bg="bg.subtle"
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={2.5}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            h="38px"
            px={4}
            rounded="xl"
            borderColor="border.subtle"
            bg="bg.surface"
            color="fg.secondary"
            fontSize="xs"
            fontWeight="semibold"
            cursor="pointer"
            onClick={onClose}
            disabled={loadingVenda}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="venda-pacote-form"
            disabled={loadingVenda || !pacoteId || !pacienteEncontrado}
            size="sm"
            h="38px"
            px={5}
            rounded="xl"
            colorPalette="brand"
            bg="brand.600"
            color="white"
            fontWeight="semibold"
            fontSize="xs"
            cursor="pointer"
            _hover={{ bg: 'brand.700' }}
          >
            <HStack gap={2}>
              {loadingVenda ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={15} height={15} />}
              <Text>Finalizar Venda</Text>
            </HStack>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
