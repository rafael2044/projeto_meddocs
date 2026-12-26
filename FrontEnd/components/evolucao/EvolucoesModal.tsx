import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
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
  Checkbox,
} from '@chakra-ui/react';
import { evolucaoService } from '@/services/evolucaoService';
import { conselhoService } from '@/services/conselhoService';
import { especialidadeService } from '@/services/especialidadeService';
import { Evolucao, TipoEvolucao } from '@/types/internacao/evolucao';
import { Conselho, Especialidade } from '@/types/accounts/profissional';
import { NovaEvolucaoModal } from './NovaEvolucaoModal';
import { Pagination } from '../Pagination';
import { EvolucaoViewModal } from './EvolucaoViewModal';
import { Internacao } from '@/types/internacao/internacao';
import { Can } from '../Can';
import { ErrorResponse } from '@/types/core/error';
import { AxiosError } from 'axios';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';

interface EvolucoesModalProps {
  isOpen: boolean;
  onClose: () => void;
  internacao: Internacao;
  tipo?: TipoEvolucao;
}

const filterFieldStyles = {
  w: 'full',
  pl: 9,
  pr: 3,
  h: '38px',
  bg: 'bg.surface',
  borderWidth: '1px',
  borderColor: 'border.subtle',
  rounded: 'sm',
  fontSize: 'sm',
  color: 'fg.primary',
  _focus: {
    borderColor: 'border.strong',
    outline: 'none',
  },
} as const;

export function EvolucoesModal({ isOpen, onClose, internacao, tipo }: EvolucoesModalProps) {
  const [evolucoes, setEvolucoes] = useState<Evolucao[]>([]);
  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [filtroConselhoId, setFiltroConselhoId] = useState('');
  const [filtroEspecialidadeId, setFiltroEspecialidadeId] = useState('');
  const [filtroDataInicio, setFiltroDataInicio] = useState(new Date().toISOString().split('T')[0]);
  const [filtroDataFim, setFiltroDataFim] = useState(new Date().toISOString().split('T')[0]);

  // Mobile Filters toggle
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Paginação
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const limit = 5;

  const [isNovaEvolucaoOpen, setIsNovaEvolucaoOpen] = useState(false);

  // Novo estado para as seleções múltiplas
  const [evolucoesSelecionadas, setEvolucoesSelecionadas] = useState<Evolucao[]>([]);
  const [isEvolucaoViewOpen, setIsEvolucaoViewOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      carregarConselhos();
      carregarEspecialidades();
      carregarEvolucoes();
    }
  }, [isOpen, internacao.id, tipo, pagina, filtroConselhoId, filtroEspecialidadeId, filtroDataInicio, filtroDataFim]);

  // Limpa as seleções sempre que a página ou os filtros mudarem
  useEffect(() => {
    setEvolucoesSelecionadas([]);
  }, [internacao.id, tipo, pagina, filtroConselhoId, filtroEspecialidadeId, filtroDataInicio, filtroDataFim]);

  async function carregarConselhos() {
    try {
      const res = await conselhoService.listar(0, 100);
      setConselhos(res.dados);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar conselhos: ' + (axiosError.response?.data.detail || axiosError.message));
      console.error('Erro ao carregar conselhos:', error);
    }
  }

  async function carregarEspecialidades() {
    try {
      const res = await especialidadeService.listar(0, 100);
      setEspecialidades(res.dados);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar especialidades: ' + (axiosError.response?.data.detail || axiosError.message));
      console.error('Erro ao carregar especialidades:', error);
    }
  }

  async function carregarEvolucoes() {
    try {
      setLoading(true);
      const skip = (pagina - 1) * limit;
      const res = await evolucaoService.listar(
        internacao.id,
        skip,
        limit,
        filtroConselhoId ? Number(filtroConselhoId) : undefined,
        filtroDataInicio || undefined,
        filtroDataFim || undefined,
        filtroEspecialidadeId ? Number(filtroEspecialidadeId) : undefined,
        tipo
      );
      setEvolucoes(res.dados);
      setTotal(res.total);
      setTotalPaginas(res.total_paginas);
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao carregar evoluções: ' + (axiosError.response?.data.detail || axiosError.message));
      console.error('Erro ao carregar evoluções:', error);
    } finally {
      setLoading(false);
    }
  }

  const toggleSelecaoEvolucao = (evolucao: Evolucao) => {
    setEvolucoesSelecionadas((prev) => {
      const jaSelecionada = prev.some((e) => e.id === evolucao.id);
      if (jaSelecionada) {
        return prev.filter((e) => e.id !== evolucao.id);
      } else {
        return [...prev, evolucao];
      }
    });
  };

  const handleVerDetalhesSelecionadas = () => {
    setIsEvolucaoViewOpen(true);
  };

  if (!isOpen) return null;

  return (
    <>
      <Flex
        position="fixed"
        inset={0}
        zIndex={50}
        align="center"
        justify="center"
        p={{ base: 2, sm: 4 }}
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
      >
        <Flex
          direction="column"
          bg="bg.surface"
          color="fg.primary"
          rounded="md"
          w="full"
          maxW="6xl"
          h={{ base: '95vh', sm: '90vh' }}
          maxH="90vh"
          shadow="xl"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
          borderTopWidth="2.5px"
          borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
          style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
        >
          {/* Cabeçalho */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'flex-start', sm: 'center' }}
            justify="space-between"
            gap={4}
            bg="bg.surface"
            flexShrink={0}
          >
            <Box minW={0}>
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.18em"
                textTransform="uppercase"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
              >
                PRONTUÁRIO ASSISTENCIAL • EVOLUÇÕES
              </Text>
              <Heading
                as="h2"
                fontSize={{ base: 'xl', sm: '2xl' }}
                fontWeight="700"
                letterSpacing="-0.02em"
                color="fg.primary"
                mt={0.5}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {tipo === 'ENFERMAGEM' ? 'Evolução de Enfermagem' : 'Evoluções Clínicas'}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Paciente:{' '}
                <Text as="span" fontWeight="600" color="fg.secondary">
                  {internacao.paciente?.nome}
                </Text>
              </Text>
            </Box>

            <HStack gap={2.5} w={{ base: 'full', sm: 'auto' }}>
              <Can permission="evolucao:criar">
                <Button
                  type="button"
                  flex={{ base: 1, sm: 'none' }}
                  onClick={() => setIsNovaEvolucaoOpen(true)}
                  h="36px"
                  bg={{ base: 'brand.600', _dark: 'brand.500' }}
                  color="white"
                  px={4}
                  rounded="sm"
                  fontSize="xs"
                  fontWeight="600"
                  _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                >
                  <Icon icon="lucide:plus" width={15} height={15} />
                  Nova Evolução
                </Button>
              </Can>
              <IconButton
                type="button"
                variant="ghost"
                size="sm"
                h="30px"
                w="30px"
                minW="30px"
                onClick={onClose}
                aria-label="Fechar evoluções"
                color="fg.muted"
                rounded="sm"
                _hover={{
                  color: { base: 'rose.600', _dark: 'rose.400' },
                  bg: { base: 'rose.50', _dark: 'rose.950/30' },
                }}
              >
                <Icon icon="lucide:x" width={18} height={18} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Barra de Filtros (Responsiva) */}
          <Box
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            flexShrink={0}
          >
            {/* Toggle Mobile */}
            <Box display={{ base: 'block', lg: 'none' }} mb={showMobileFilters ? 4 : 0}>
              <chakra.button
                type="button"
                onClick={() => setShowMobileFilters(!showMobileFilters)}
                w="full"
                h="38px"
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                px={3.5}
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="sm"
                fontSize="xs"
                fontWeight="700"
                color={{ base: 'brand.600', _dark: 'brand.400' }}
                cursor="pointer"
              >
                <HStack as="span" gap={2} fontFamily="mono" textTransform="uppercase" letterSpacing="0.12em" fontSize="10px">
                  <Icon icon="lucide:filter" width={15} height={15} />
                  <Text as="span">Filtros de Busca</Text>
                </HStack>
                <Box
                  as="span"
                  transition="transform 0.2s"
                  transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
                >
                  ▼
                </Box>
              </chakra.button>
            </Box>

            <Flex
              display={{ base: showMobileFilters ? 'flex' : 'none', lg: 'flex' }}
              direction={{ base: 'column', lg: 'row' }}
              gap={4}
              align={{ base: 'stretch', lg: 'flex-end' }}
              justify="space-between"
            >
              <Flex direction={{ base: 'column', lg: 'row' }} flex={1} gap={3.5}>
                <Box flex={1} minW={0}>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    color="fg.muted"
                    textTransform="uppercase"
                    mb={1.5}
                  >
                    Conselho
                  </Text>
                  <Box position="relative">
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
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "Todos os Conselhos" }, ...conselhos.map((conselho) => ({ value: String(conselho.id), label: String(conselho.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={[String((filtroConselhoId) ?? '')]} onValueChange={(details) => {
                          setFiltroConselhoId((details.value[0] ?? ''));
                          setPagina(1);
                        }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger {...filterFieldStyles}>
                              <Select.ValueText placeholder="Todos os Conselhos" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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

                <Box flex={1} minW={0}>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    color="fg.muted"
                    textTransform="uppercase"
                    mb={1.5}
                  >
                    Especialidade
                  </Text>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:stethoscope" width={15} height={15} />
                    </Box>
                    {(() => {
                      const _col2 = createListCollection({ items: [{ value: '', label: "Todas as Especialidades" }, ...especialidades.map((esp) => ({ value: String(esp.id), label: String(esp.nome) }))] });
                      return (
                        <Select.Root collection={_col2} value={[String((filtroEspecialidadeId) ?? '')]} onValueChange={(details) => {
                          setFiltroEspecialidadeId((details.value[0] ?? ''));
                          setPagina(1);
                        }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger {...filterFieldStyles}>
                              <Select.ValueText placeholder="Todas as Especialidades" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="sm" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col2.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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

                <SimpleGrid columns={2} gap={3.5} w={{ lg: '350px' }}>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      textTransform="uppercase"
                      mb={1.5}
                    >
                      Início
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:calendar" width={15} height={15} />
                      </Box>
                      <Input
                        type="date"
                        value={filtroDataInicio}
                        onChange={(e) => {
                          setFiltroDataInicio(e.target.value);
                          setPagina(1);
                        }}
                        {...filterFieldStyles}
                        pr={2}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize={{ base: 'xs', sm: 'xs' }}
                      />
                    </Box>
                  </Box>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      color="fg.muted"
                      textTransform="uppercase"
                      mb={1.5}
                    >
                      Fim
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:calendar" width={15} height={15} />
                      </Box>
                      <Input
                        type="date"
                        value={filtroDataFim}
                        onChange={(e) => {
                          setFiltroDataFim(e.target.value);
                          setPagina(1);
                        }}
                        {...filterFieldStyles}
                        pr={2}
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize={{ base: 'xs', sm: 'xs' }}
                      />
                    </Box>
                  </Box>
                </SimpleGrid>

                <IconButton
                  type="button"
                  display={{ base: 'none', lg: 'flex' }}
                  alignSelf="flex-end"
                  h="38px"
                  w="38px"
                  minW="38px"
                  variant="outline"
                  onClick={() => {
                    setFiltroConselhoId('');
                    setFiltroEspecialidadeId('');
                    setFiltroDataInicio(new Date().toISOString().split('T')[0]);
                    setFiltroDataFim(new Date().toISOString().split('T')[0]);
                    setPagina(1);
                    setShowMobileFilters(false);
                  }}
                  bg="bg.surface"
                  borderColor="border.subtle"
                  color="fg.muted"
                  _hover={{
                    color: { base: 'rose.600', _dark: 'rose.400' },
                    borderColor: { base: 'rose.300', _dark: 'rose.700' },
                  }}
                  rounded="sm"
                  title="Limpar Filtros"
                  aria-label="Limpar Filtros"
                >
                  <Icon icon="lucide:rotate-ccw" width={16} height={16} />
                </IconButton>
              </Flex>

              {/* Ações em Lote */}
              {evolucoesSelecionadas.length > 0 && (
                <Can permission="evolucao:ler">
                  <Button
                    type="button"
                    w={{ base: 'full', lg: 'auto' }}
                    h="38px"
                    onClick={handleVerDetalhesSelecionadas}
                    bg={{ base: 'brand.600', _dark: 'brand.500' }}
                    _hover={{ bg: { base: 'brand.700', _dark: 'brand.400' } }}
                    color="white"
                    px={4}
                    rounded="sm"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontSize="xs"
                    fontWeight="700"
                  >
                    <Icon icon="lucide:check-square" width={15} height={15} />
                    Ver {evolucoesSelecionadas.length} Selecionadas
                  </Button>
                </Can>
              )}
            </Flex>
          </Box>

          {/* Listagem / Tabela */}
          <Box
            flex={1}
            minH={0}
            overflowY="auto"
            px={{ base: 4, sm: 6 }}
            py={5}
            bg="bg.surface"
          >
            {loading ? (
              <Flex direction="column" align="center" justify="center" h={48} gap={3}>
                <Spinner size="md" color={{ base: 'brand.600', _dark: 'brand.400' }} />
                <Text fontSize="xs" fontFamily="mono" color="fg.muted">
                  Carregando evoluções...
                </Text>
              </Flex>
            ) : evolucoes.length === 0 ? (
              <Flex direction="column" align="center" justify="center" h={64} textAlign="center">
                <Flex
                  w={14}
                  h={14}
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="sm"
                  align="center"
                  justify="center"
                  mb={4}
                  color="fg.muted"
                >
                  <Icon icon="lucide:clipboard-list" width={28} height={28} />
                </Flex>
                <Heading
                  as="h3"
                  fontSize="lg"
                  color="fg.primary"
                  fontWeight="700"
                  letterSpacing="-0.02em"
                  style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                >
                  Nenhuma evolução encontrada
                </Heading>
                <Text color="fg.muted" fontSize="xs" mt={1}>
                  Não há registros para o período selecionado.
                </Text>
              </Flex>
            ) : (
              <Stack gap={3}>
                {/* Cabeçalho apenas para desktop */}
                <Grid
                  display={{ base: 'none', sm: 'grid' }}
                  templateColumns="repeat(12, 1fr)"
                  gap={4}
                  px={4}
                  py={2}
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  color="fg.muted"
                  textTransform="uppercase"
                  letterSpacing="0.1em"
                  alignItems="center"
                >
                  <GridItem colSpan={1} textAlign="center">Sel.</GridItem>
                  <GridItem colSpan={7}>Profissional / Registro</GridItem>
                  <GridItem colSpan={4} textAlign="right">Data do Registro</GridItem>
                </Grid>

                <Stack gap={2}>
                  {evolucoes.map((evo) => {
                    const selecionada = evolucoesSelecionadas.some((e) => e.id === evo.id);
                    return (
                      <Box
                        key={evo.id}
                        onClick={() => toggleSelecaoEvolucao(evo)}
                        bg={
                          selecionada
                            ? { base: 'brand.50/70', _dark: 'brand.950/35' }
                            : 'bg.surface'
                        }
                        borderWidth="1px"
                        borderColor={
                          selecionada
                            ? { base: 'brand.600', _dark: 'brand.400' }
                            : 'border.subtle'
                        }
                        borderLeftWidth={selecionada ? '3px' : '1px'}
                        borderLeftColor={
                          selecionada
                            ? { base: 'brand.600', _dark: 'brand.400' }
                            : 'border.subtle'
                        }
                        cursor="pointer"
                        rounded="sm"
                        px={4}
                        py={3}
                        transition="all 0.15s"
                        _hover={{
                          bg: selecionada
                            ? { base: 'brand.50/80', _dark: 'brand.950/45' }
                            : { base: 'brand.50/40', _dark: 'whiteAlpha.50' },
                        }}
                      >
                        <Grid
                          templateColumns={{ base: '1fr', sm: 'repeat(12, 1fr)' }}
                          gap={4}
                          alignItems={{ base: 'flex-start', sm: 'center' }}
                        >
                          {/* Checkbox e Icon (Mobile Friendly) */}
                          <GridItem
                            colSpan={{ base: 1, sm: 1 }}
                            display="flex"
                            alignItems="center"
                            gap={3}
                            justifyContent={{ base: 'flex-start', sm: 'center' }}
                            w={{ base: 'full', sm: 'auto' }}
                          >
                            <Checkbox.Root colorPalette="brand" size="sm" checked={Boolean(selecionada)} onClick={(e) => e.stopPropagation()} onCheckedChange={() => toggleSelecaoEvolucao(evo)}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                            <Flex
                              display={{ base: 'flex', sm: 'none' }}
                              w={8}
                              h={8}
                              rounded="sm"
                              bg="bg.subtle"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              align="center"
                              justify="center"
                              color="fg.muted"
                            >
                              <Icon icon="lucide:user" width={15} height={15} />
                            </Flex>
                            <Text
                              as="span"
                              display={{ base: 'inline', sm: 'none' }}
                              fontSize="10px"
                              fontFamily="mono"
                              fontVariantNumeric="tabular-nums"
                              fontWeight="700"
                              color="fg.muted"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                            >
                              Evolução #{evo.id}
                            </Text>
                          </GridItem>

                          {/* Profissional */}
                          <GridItem colSpan={{ base: 1, sm: 7 }} display="flex" alignItems="center" gap={3}>
                            <Flex
                              display={{ base: 'none', sm: 'flex' }}
                              w={9}
                              h={9}
                              rounded="sm"
                              bg="bg.subtle"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              align="center"
                              justify="center"
                              color="fg.muted"
                              flexShrink={0}
                            >
                              <Icon icon="lucide:user" width={17} height={17} />
                            </Flex>
                            <Box minW={0}>
                              <Text fontSize="sm" fontWeight="600" color="fg.primary">
                                {evo.profissional?.nome}
                              </Text>
                              <Text
                                fontSize="11px"
                                fontFamily="mono"
                                fontVariantNumeric="tabular-nums"
                                color="fg.muted"
                                fontWeight="500"
                              >
                                {evo.profissional?.conselho?.nome || 'REG'}: {evo.profissional?.registro_conselho || 'N/I'}
                              </Text>
                            </Box>
                          </GridItem>

                          {/* Data e Hora */}
                          <GridItem
                            colSpan={{ base: 1, sm: 4 }}
                            w={{ base: 'full', sm: 'auto' }}
                            fontSize="xs"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            color="fg.secondary"
                            fontWeight="600"
                            display="flex"
                            alignItems="center"
                            justifyContent={{ base: 'flex-start', sm: 'flex-end' }}
                            gap={2}
                            pt={{ base: 3, sm: 0 }}
                            borderTopWidth={{ base: '1px', sm: 0 }}
                            borderColor="border.subtle"
                          >
                            <Box color={{ base: 'brand.600', _dark: 'brand.400' }}>
                              <Icon icon="lucide:calendar" width={15} height={15} />
                            </Box>
                            {new Date(evo.data_registro).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                          </GridItem>
                        </Grid>
                      </Box>
                    );
                  })}
                </Stack>
              </Stack>
            )}
          </Box>

          {/* Rodapé / Paginação */}
          <Box
            px={6}
            py={3.5}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.subtle"
            flexShrink={0}
          >
            <Pagination paginaAtual={pagina} totalPaginas={totalPaginas} totalRegistros={total} onPageChange={setPagina} />
          </Box>
        </Flex>
      </Flex>

      <NovaEvolucaoModal
        isOpen={isNovaEvolucaoOpen}
        onClose={() => setIsNovaEvolucaoOpen(false)}
        onSuccess={(novaEvolucao) => {
          carregarEvolucoes();

          if (novaEvolucao) {
            setEvolucoesSelecionadas([novaEvolucao]);
            setIsEvolucaoViewOpen(true);
          }
        }}
        internacaoId={internacao.id}
        tipo={tipo}
      />

      {isEvolucaoViewOpen && evolucoesSelecionadas.length > 0 && (
        <EvolucaoViewModal
          isOpen={isEvolucaoViewOpen}
          onClose={() => setIsEvolucaoViewOpen(false)}
          evolucao={evolucoesSelecionadas[0]}
          evolucoes={evolucoesSelecionadas}
          internacao={internacao}
        />
      )}
    </>
  );
}
