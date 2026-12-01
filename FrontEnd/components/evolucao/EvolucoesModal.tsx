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
import { Evolucao } from '@/types/internacao/evolucao';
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
}

const filterFieldStyles = {
  w: 'full',
  pl: 9,
  pr: 3,
  py: 2,
  h: 'auto',
  bg: { base: 'slate.50', _dark: 'slate.800' },
  borderWidth: '1px',
  borderColor: { base: 'slate.200', _dark: 'slate.700' },
  rounded: 'xl',
  fontSize: 'sm',
  color: 'fg.primary',
  _focus: {
    borderColor: 'blue.500',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
    outline: 'none',
  },
} as const;

export function EvolucoesModal({ isOpen, onClose, internacao }: EvolucoesModalProps) {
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
  }, [isOpen, pagina, filtroConselhoId, filtroEspecialidadeId, filtroDataInicio, filtroDataFim]);

  // Limpa as seleções sempre que a página ou os filtros mudarem
  useEffect(() => {
    setEvolucoesSelecionadas([]);
  }, [pagina, filtroConselhoId, filtroEspecialidadeId, filtroDataInicio, filtroDataFim]);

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
        filtroEspecialidadeId ? Number(filtroEspecialidadeId) : undefined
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
        bg="rgba(0, 0, 0, 0.6)"
        backdropFilter="blur(4px)"
      >
        <Flex
          direction="column"
          bg="bg.surface"
          rounded="2xl"
          w="full"
          maxW="6xl"
          h={{ base: '95vh', sm: '90vh' }}
          shadow="2xl"
          overflow="hidden"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          {/* Cabeçalho */}
          <Flex
            p={{ base: 4, sm: 6 }}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'flex-start', sm: 'center' }}
            justify="space-between"
            gap={4}
            bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.5)' }}
            flexShrink={0}
          >
            <HStack gap={3}>
              <Flex
                p={2}
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                rounded="lg"
                color="blue.600"
              >
                <Icon icon="lucide:clipboard-list" width={22} height={22} />
              </Flex>
              <Box>
                <Heading as="h2" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" color="fg.primary">
                  Evoluções Clínicas
                </Heading>
                <Text fontSize={{ base: 'xs', sm: 'sm' }} color="fg.muted">
                  Paciente:{' '}
                  <Text as="span" fontWeight="semibold" color="fg.secondary">
                    {internacao.paciente?.nome}
                  </Text>
                </Text>
              </Box>
            </HStack>

            <HStack gap={{ base: 2, sm: 3 }} w={{ base: 'full', sm: 'auto' }}>
              <Can permission="evolucao:criar">
                <Button
                  type="button"
                  flex={{ base: 1, sm: 'none' }}
                  onClick={() => setIsNovaEvolucaoOpen(true)}
                  bg="blue.600"
                  color="white"
                  px={4}
                  py={2}
                  rounded="lg"
                  fontSize="sm"
                  fontWeight="bold"
                  shadow="md"
                  _hover={{ bg: 'blue.700' }}
                >
                  <Icon icon="lucide:plus" width={16} height={16} />
                  Nova Evolução
                </Button>
              </Can>
              <IconButton
                type="button"
                variant="ghost"
                onClick={onClose}
                aria-label="Fechar evoluções"
                color="slate.400"
                rounded="lg"
                _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' } }}
              >
                <Icon icon="lucide:x" width={22} height={22} />
              </IconButton>
            </HStack>
          </Flex>

          {/* Barra de Filtros (Responsiva) */}
          <Box
            p={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
            flexShrink={0}
          >
            {/* Toggle Mobile */}
            <Box display={{ base: 'block', lg: 'none' }} mb={4}>
              <chakra.button
                type="button"
                onClick={() => setShowMobileFilters(!showMobileFilters)}
                w="full"
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                px={4}
                py={2}
                bg={{ base: 'slate.50', _dark: 'slate.800' }}
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="sm"
                fontWeight="bold"
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                shadow="sm"
                cursor="pointer"
              >
                <HStack as="span" gap={2} textTransform="uppercase" letterSpacing="widest" fontSize="10px">
                  <Icon icon="lucide:filter" width={16} height={16} />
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
              <Flex direction={{ base: 'column', lg: 'row' }} flex={1} gap={4}>
                <Box flex={1} minW={0}>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontWeight="bold"
                    color="slate.400"
                    textTransform="uppercase"
                    mb={1}
                    ml={1}
                  >
                    Conselho
                  </Text>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color="slate.400"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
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
                </Box>

                <Box flex={1} minW={0}>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontWeight="bold"
                    color="slate.400"
                    textTransform="uppercase"
                    mb={1}
                    ml={1}
                  >
                    Especialidade
                  </Text>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color="slate.400"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:stethoscope" width={16} height={16} />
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

                <SimpleGrid columns={2} gap={4} w={{ lg: '350px' }}>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="10px"
                      fontWeight="bold"
                      color="slate.400"
                      textTransform="uppercase"
                      mb={1}
                      ml={1}
                    >
                      Início
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="slate.400"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:calendar" width={16} height={16} />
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
                        fontSize={{ base: 'xs', sm: 'sm' }}
                      />
                    </Box>
                  </Box>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="10px"
                      fontWeight="bold"
                      color="slate.400"
                      textTransform="uppercase"
                      mb={1}
                      ml={1}
                    >
                      Fim
                    </Text>
                    <Box position="relative">
                      <Box
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color="slate.400"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:calendar" width={16} height={16} />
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
                        fontSize={{ base: 'xs', sm: 'sm' }}
                      />
                    </Box>
                  </Box>
                </SimpleGrid>

                <IconButton
                  type="button"
                  display={{ base: 'none', lg: 'flex' }}
                  alignSelf="flex-end"
                  onClick={() => {
                    setFiltroConselhoId('');
                    setFiltroEspecialidadeId('');
                    setFiltroDataInicio(new Date().toISOString().split('T')[0]);
                    setFiltroDataFim(new Date().toISOString().split('T')[0]);
                    setPagina(1);
                    setShowMobileFilters(false);
                  }}
                  p={2.5}
                  bg={{ base: 'slate.100', _dark: 'slate.800' }}
                  color="slate.400"
                  _hover={{ color: 'red.500' }}
                  rounded="xl"
                  title="Limpar Filtros"
                  aria-label="Limpar Filtros"
                >
                  <Icon icon="lucide:filter" width={20} height={20} />
                </IconButton>
              </Flex>

              {/* Ações em Lote */}
              {evolucoesSelecionadas.length > 0 && (
                <Can permission="evolucao:ler">
                  <Button
                    type="button"
                    w={{ base: 'full', lg: 'auto' }}
                    onClick={handleVerDetalhesSelecionadas}
                    bg={{ base: 'slate.800', _dark: 'slate.700' }}
                    _hover={{ bg: { base: 'slate.900', _dark: 'slate.600' } }}
                    color="white"
                    px={5}
                    py={2.5}
                    rounded="xl"
                    fontSize="sm"
                    fontWeight="bold"
                    shadow="md"
                  >
                    <Icon icon="lucide:check-square" width={16} height={16} />
                    Ver {evolucoesSelecionadas.length} Selecionadas
                  </Button>
                </Can>
              )}
            </Flex>
          </Box>

          {/* Listagem / Tabela */}
          <Box
            flex={1}
            overflowY="auto"
            p={{ base: 4, sm: 6 }}
            bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.2)' }}
          >
            {loading ? (
              <Flex direction="column" align="center" justify="center" h={48} gap={3}>
                <Spinner size="md" color="blue.600" />
                <Text fontSize="sm" color="fg.muted">Carregando evoluções...</Text>
              </Flex>
            ) : evolucoes.length === 0 ? (
              <Flex direction="column" align="center" justify="center" h={64} textAlign="center">
                <Flex
                  w={16}
                  h={16}
                  bg={{ base: 'slate.100', _dark: 'slate.800' }}
                  rounded="full"
                  align="center"
                  justify="center"
                  mb={4}
                  color="slate.300"
                >
                  <Icon icon="lucide:clipboard-list" width={32} height={32} />
                </Flex>
                <Heading as="h3" fontSize="md" color="fg.secondary" fontWeight="bold">
                  Nenhuma evolução encontrada
                </Heading>
                <Text color="fg.muted" fontSize="sm" mt={1}>
                  Não há registros para o período selecionado.
                </Text>
              </Flex>
            ) : (
              <Stack gap={4}>
                {/* Cabeçalho apenas para desktop */}
                <Grid
                  display={{ base: 'none', sm: 'grid' }}
                  templateColumns="repeat(12, 1fr)"
                  gap={4}
                  px={4}
                  py={2}
                  fontSize="10px"
                  fontWeight="bold"
                  color="slate.400"
                  textTransform="uppercase"
                  letterSpacing="widest"
                  alignItems="center"
                >
                  <GridItem colSpan={1} textAlign="center">Sel.</GridItem>
                  <GridItem colSpan={7}>Profissional / Registro</GridItem>
                  <GridItem colSpan={4} textAlign="right">Data do Registro</GridItem>
                </Grid>

                <Stack gap={3}>
                  {evolucoes.map((evo) => {
                    const selecionada = evolucoesSelecionadas.some((e) => e.id === evo.id);
                    return (
                      <Box
                        key={evo.id}
                        onClick={() => toggleSelecaoEvolucao(evo)}
                        bg={{ base: 'white', _dark: 'slate.800' }}
                        borderWidth="1px"
                        borderColor={selecionada ? 'blue.500' : 'border.subtle'}
                        boxShadow={selecionada ? '0 0 0 1px var(--chakra-colors-brand-500), 0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'sm'}
                        cursor="pointer"
                        rounded="2xl"
                        p={4}
                        transition="all 0.15s"
                        _hover={{ shadow: 'md' }}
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
                              rounded="full"
                              bg={{ base: 'slate.50', _dark: 'slate.900' }}
                              align="center"
                              justify="center"
                              color="slate.400"
                            >
                              <Icon icon="lucide:user" width={16} height={16} />
                            </Flex>
                            <Text
                              as="span"
                              display={{ base: 'inline', sm: 'none' }}
                              fontSize="xs"
                              fontWeight="bold"
                              color="slate.400"
                              textTransform="uppercase"
                              letterSpacing="widest"
                            >
                              Evolução {evo.id}
                            </Text>
                          </GridItem>

                          {/* Profissional */}
                          <GridItem colSpan={{ base: 1, sm: 7 }} display="flex" alignItems="center" gap={3}>
                            <Flex
                              display={{ base: 'none', sm: 'flex' }}
                              w={10}
                              h={10}
                              rounded="full"
                              bg={{ base: 'slate.100', _dark: 'slate.900' }}
                              align="center"
                              justify="center"
                              color="slate.400"
                              flexShrink={0}
                            >
                              <Icon icon="lucide:user" width={20} height={20} />
                            </Flex>
                            <Box>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                                {evo.profissional?.nome}
                              </Text>
                              <Text fontSize="10px" color="fg.muted" fontWeight="medium" letterSpacing="wider">
                                {evo.profissional?.conselho?.nome || 'REG'}: {evo.profissional?.registro_conselho || 'N/I'}
                              </Text>
                            </Box>
                          </GridItem>

                          {/* Data e Hora */}
                          <GridItem
                            colSpan={{ base: 1, sm: 4 }}
                            w={{ base: 'full', sm: 'auto' }}
                            fontSize={{ base: 'xs', sm: 'sm' }}
                            color="fg.muted"
                            fontWeight="bold"
                            display="flex"
                            alignItems="center"
                            justifyContent={{ base: 'flex-start', sm: 'flex-end' }}
                            gap={2}
                            pt={{ base: 3, sm: 0 }}
                            borderTopWidth={{ base: '1px', sm: 0 }}
                            borderColor="border.subtle"
                          >
                            <Box color="blue.500">
                              <Icon icon="lucide:calendar" width={16} height={16} />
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
            p={4}
            borderTopWidth="1px"
            borderColor="border.subtle"
            bg="bg.surface"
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
