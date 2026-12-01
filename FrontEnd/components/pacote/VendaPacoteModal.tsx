'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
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
  Text,
  Select,
  Portal,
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
  // Estados de Busca de Paciente
  const [tipoBusca, setTipoBusca] = useState<'cpf' | 'nome'>('cpf');
  const [termoBusca, setTermoBusca] = useState('');
  const [resultadosBusca, setResultadosBusca] = useState<Paciente[]>([]);
  const [buscandoPaciente, setBuscandoPaciente] = useState(false);
  const [pacienteEncontrado, setPacienteEncontrado] = useState<Paciente | null>(null);
  const [erroBusca, setErroBusca] = useState('');

  // Estados de Venda
  const [pacoteId, setPacoteId] = useState<number | ''>('');
  const [desconto, setDesconto] = useState<number | ''>('');
  const [pacotes, setPacotes] = useState<Pacote[]>([]);
  const [loadingVenda, setLoadingVenda] = useState(false);
  const [erroVenda, setErroVenda] = useState('');

  // Busca catálogo ao abrir
  useEffect(() => {
    if (isOpen && pacotes.length === 0) {
      pacoteService.listar(0, 1000, undefined, undefined, true).then((response) => {
        setPacotes(response.dados);
      });
    }

    // Reseta os estados ao reabrir o modal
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

  // Função para buscar o paciente no backend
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
      const params: any = {};
      if (tipoBusca === 'cpf') params.cpf = removerMascara(termoBusca);
      if (tipoBusca === 'nome') params.nome = termoBusca;

      const res = await pacienteService.listar(0, 50, params.nome, params.cpf);

      if (res.dados.length === 0) {
        setErroBusca('Paciente não encontrado. Verifique os dados.');
      } else if (res.dados.length === 1) {
        setPacienteEncontrado(res.dados[0]);
      } else {
        setResultadosBusca(res.dados);
      }
    } catch (error) {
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
    if (!pacoteSelecionado) return setErroVenda('Por favor, selecione um pacote.');
    if (valorDesconto > valorBase) return setErroVenda('O desconto não pode ser maior que o valor do pacote.');

    setLoadingVenda(true);

    try {
      const payload = {
        paciente_id: pacienteEncontrado.id,
        pacote_id: Number(pacoteId),
        desconto: Number(desconto),
      };

      await pacotePacienteService.create(payload);
      toast.success('Pacote vendido com sucesso!');
      onSuccess();
      onClose();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErroVenda(axiosError.response?.data?.detail || 'Erro ao registrar a venda do pacote.');
      toast.error(axiosError.response?.data?.detail || 'Erro ao registrar a venda do pacote.');
    } finally {
      setLoadingVenda(false);
    }
  };

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={70}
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
        maxW="2xl"
        maxH="92vh"
        overflow="hidden"
      >
        {/* Header */}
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
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:shopping-cart" width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="md" fontWeight="bold" color="fg.primary" lineHeight="tight">
                Venda de Pacote
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Nova assinatura de pacote de sessões para paciente
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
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

        {/* Body */}
        <Box p={6} overflowY="auto" flex="1">
          <Stack gap={5}>
            {/* Seção 1: Busca do Paciente */}
            <Box p={5} rounded="2xl" bg="bg.subtle" borderWidth="1px" borderColor="border.subtle">
              <Stack gap={4}>
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:user-check" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      1. Identificação do Paciente
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Localize o paciente por CPF ou nome completo
                    </Text>
                  </Box>
                </HStack>

                {!pacienteEncontrado ? (
                  <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5}>
                    <Box position="relative" w={{ base: 'full', sm: 40 }}>
                      <Flex
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        pointerEvents="none"
                        color="fg.muted"
                        zIndex={1}
                      >
                        <Icon icon="lucide:filter" width={16} height={16} />
                      </Flex>
                      {(() => {
                        const _col1 = createListCollection({ items: [{ value: "cpf", label: "CPF" }, { value: "nome", label: "Nome" }] });
                        return (
                          <Select.Root collection={_col1} value={String((tipoBusca) ?? '') !== '' ? [String(tipoBusca)] : []} onValueChange={(details) => {
                            setTipoBusca((details.value[0] ?? '') as any);
                            setTermoBusca('');
                            setResultadosBusca([]);
                          }} disabled={buscandoPaciente} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger w="full" pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer" _disabled={{ opacity: 0.6 }} _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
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
                    </Box>

                    <HStack flex="1" gap={2}>
                      <Box position="relative" flex="1">
                        <Flex
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          pointerEvents="none"
                          color="fg.muted"
                          zIndex={1}
                        >
                          <Icon icon="lucide:search" width={16} height={16} />
                        </Flex>
                        <Input
                          type="text"
                          value={termoBusca}
                          onChange={(e) => handleTermoBuscaChange(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarPaciente())}
                          placeholder={tipoBusca === 'cpf' ? '000.000.000-00' : 'Digite o nome...'}
                          disabled={buscandoPaciente}
                          w="full"
                          pl={10}
                          pr={3.5}
                          py={2.5}
                          h="auto"
                          fontSize="sm"
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          color="fg.primary"
                          _placeholder={{ color: 'fg.muted' }}
                          _disabled={{ opacity: 0.6 }}
                          _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                        />
                      </Box>
                      <Button
                        type="button"
                        onClick={buscarPaciente}
                        disabled={buscandoPaciente || !termoBusca}
                        px={4}
                        py={2.5}
                        h="auto"
                        bg="blue.600"
                        _hover={{ bg: 'blue.700' }}
                        _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                        color="white"
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        shadow="xs"
                        flexShrink={0}
                      >
                        {buscandoPaciente ? (
                          <Spinner size="xs" color="white" />
                        ) : (
                          <HStack gap={1.5}>
                            <Icon icon="lucide:search" width={16} height={16} />
                            <Text>Buscar</Text>
                          </HStack>
                        )}
                      </Button>
                    </HStack>
                  </Flex>
                ) : (
                  <Flex
                    align="center"
                    justify="space-between"
                    bg={{ base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(30, 58, 138, 0.2)' }}
                    borderWidth="1px"
                    borderColor={{ base: 'blue.200', _dark: 'rgba(30, 64, 175, 0.5)' }}
                    p={4}
                    rounded="2xl"
                  >
                    <HStack gap={3.5}>
                      <Flex
                        w={11}
                        h={11}
                        bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.5)' }}
                        rounded="xl"
                        align="center"
                        justify="center"
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        fontWeight="bold"
                        fontSize="md"
                        flexShrink={0}
                      >
                        {pacienteEncontrado.nome.charAt(0)}
                      </Flex>
                      <Box>
                        <Text fontWeight="semibold" color="fg.primary" fontSize="sm" lineHeight="tight">
                          {pacienteEncontrado.nome}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" mt={1} fontFamily="mono">
                          CPF: {pacienteEncontrado.cpf ? maskCPF(pacienteEncontrado.cpf) : 'N/A'}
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
                    maxH={48}
                    overflowY="auto"
                  >
                    <Box
                      px={3.5}
                      py={2}
                      bg="bg.subtle"
                      fontSize="11px"
                      fontWeight="semibold"
                      color="fg.muted"
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      Selecione o paciente:
                    </Box>
                    <Stack gap={0} divideY="1px" divideColor="border.subtle">
                      {resultadosBusca.map((p) => (
                        <chakra.button
                          type="button"
                          key={p.id}
                          onClick={() => {
                            setPacienteEncontrado(p);
                            setResultadosBusca([]);
                          }}
                          display="flex"
                          w="full"
                          p={3}
                          textAlign="left"
                          justifyContent="space-between"
                          alignItems="center"
                          bg="transparent"
                          cursor="pointer"
                          transition="background 0.15s"
                          _hover={{ bg: 'bg.subtle' }}
                        >
                          <Box>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {p.nome}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt={0.5} fontFamily="mono">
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

                {erroBusca && (
                  <HStack
                    p={3.5}
                    bg={{ base: 'rose.50', _dark: 'rgba(76, 5, 25, 0.3)' }}
                    color={{ base: 'rose.600', _dark: 'rose.400' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(136, 19, 55, 0.5)' }}
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    gap={2}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    <Text>{erroBusca}</Text>
                  </HStack>
                )}
              </Stack>
            </Box>

            {/* Seção 2: Formulário de Venda */}
            <Box
              p={5}
              rounded="2xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              transition="opacity 0.3s"
              opacity={pacienteEncontrado ? 1 : 0.5}
              pointerEvents={pacienteEncontrado ? 'auto' : 'none'}
            >
              <Stack gap={4}>
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:package" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      2. Detalhes do Pacote
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Escolha o pacote no catálogo e informe desconto opcional
                    </Text>
                  </Box>
                </HStack>

                {erroVenda && (
                  <HStack
                    p={3.5}
                    bg={{ base: 'rose.50', _dark: 'rgba(76, 5, 25, 0.3)' }}
                    color={{ base: 'rose.600', _dark: 'rose.400' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rose.200', _dark: 'rgba(136, 19, 55, 0.5)' }}
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    gap={2}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    <Text>{erroVenda}</Text>
                  </HStack>
                )}

                <form id="venda-pacote-form" onSubmit={handleCreateSubmit}>
                  <Stack gap={4}>
                    <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                      <Box>
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Selecione o Pacote{' '}
                          <Text as="span" color="rose.500">
                            *
                          </Text>
                        </Text>
                        <Box position="relative">
                          <Flex
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:package" width={16} height={16} />
                          </Flex>
                          {(() => {
                            const _col2 = createListCollection({ items: [...pacotes.map((pacote) => ({ value: String(pacote.id), label: `${pacote.nome}- ${pacote.quant_sessoes}Sessões` }))] });
                            return (
                              <Select.Root collection={_col2} value={String((pacoteId) ?? '') !== '' ? [String(pacoteId)] : []} onValueChange={(details) => {
                                setPacoteId((details.value[0] ?? '') === '' ? '' : Number((details.value[0] ?? '')));
                                setDesconto('');
                              }} w="full" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                                <Select.HiddenSelect />
                                <Select.Control>
                                  <Select.Trigger aria-required="true" w="full" pl={10} pr={8} py={2.5} h="auto" fontSize="sm" rounded="xl" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" color="fg.primary" cursor="pointer" _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}>
                                    <Select.ValueText placeholder="Escolha no catálogo..." truncate />
                                  </Select.Trigger>
                                  <Select.IndicatorGroup>
                                    <Select.Indicator color="fg.muted" />
                                  </Select.IndicatorGroup>
                                </Select.Control>
                                <Portal>
                                  <Select.Positioner zIndex={2000}>
                                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                      {_col2.items.map((item) => (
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
                        </Box>
                      </Box>

                      <Box
                        transition="opacity 0.3s"
                        opacity={pacoteId ? 1 : 0.5}
                        pointerEvents={pacoteId ? 'auto' : 'none'}
                      >
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                          Desconto Opcional (R$)
                        </Text>
                        <Box position="relative">
                          <Flex
                            position="absolute"
                            left={3.5}
                            top="50%"
                            transform="translateY(-50%)"
                            pointerEvents="none"
                            color="fg.muted"
                            zIndex={1}
                          >
                            <Icon icon="lucide:percent" width={16} height={16} />
                          </Flex>
                          <Input
                            type="number"
                            step="0.01"
                            min={0}
                            max={valorBase}
                            value={desconto}
                            onChange={(e) => setDesconto(e.target.value === '' ? '' : Number(e.target.value))}
                            placeholder="0.00"
                            w="full"
                            pl={10}
                            pr={3.5}
                            py={2.5}
                            h="auto"
                            fontSize="sm"
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            color="fg.primary"
                            _placeholder={{ color: 'fg.muted' }}
                            _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                          />
                        </Box>
                      </Box>
                    </SimpleGrid>

                    {pacoteSelecionado && (
                      <Box p={4} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl">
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
                            <Icon icon="lucide:receipt" width={16} height={16} />
                          </Box>
                          <Heading as="h4" fontSize="xs" fontWeight="bold">
                            Resumo da Compra
                          </Heading>
                        </HStack>
                        <Stack gap={2} fontSize="xs" fontWeight="medium">
                          <Flex justify="space-between" color="fg.secondary">
                            <Text>Valor Base:</Text>
                            <Text>R$ {valorBase.toFixed(2).toString().replace('.', ',')}</Text>
                          </Flex>
                          {valorDesconto > 0 && (
                            <Flex justify="space-between" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                              <Text>Desconto:</Text>
                              <Text>- R$ {valorDesconto.toFixed(2).toString().replace('.', ',')}</Text>
                            </Flex>
                          )}
                          <Flex
                            justify="space-between"
                            fontWeight="bold"
                            fontSize="md"
                            color="fg.primary"
                            pt={2.5}
                            borderTopWidth="1px"
                            borderColor="border.subtle"
                            mt={2}
                          >
                            <Text>Total a Pagar:</Text>
                            <Text color={{ base: 'blue.600', _dark: 'blue.400' }}>
                              R$ {valorFinal.toFixed(2).toString().replace('.', ',')}
                            </Text>
                          </Flex>
                        </Stack>
                      </Box>
                    )}
                  </Stack>
                </form>
              </Stack>
            </Box>
          </Stack>
        </Box>

        {/* Footer */}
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
            onClick={onClose}
            disabled={loadingVenda}
            px={4}
            py={2.5}
            h="auto"
            bg="bg.surface"
            borderColor="border.subtle"
            _hover={{ bg: 'bg.muted' }}
            color="fg.secondary"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            _disabled={{ opacity: 0.5 }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="venda-pacote-form"
            disabled={loadingVenda || !pacoteId || !pacienteEncontrado}
            px={5}
            py={2.5}
            h="auto"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            shadow="xs"
            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
          >
            <HStack gap={2}>
              {loadingVenda ? <Spinner size="xs" color="white" /> : <Icon icon="lucide:check" width={16} height={16} />}
              <Text>Finalizar Venda</Text>
            </HStack>
          </Button>
        </Flex>
      </Flex>
    </Flex>
  );
}
