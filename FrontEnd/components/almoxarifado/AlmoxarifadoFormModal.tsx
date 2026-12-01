'use client';

import { useState, useEffect, FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Stack,
  Text,
  Textarea,
  VStack,
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { estoqueService } from '@/services/estoqueService';
import { Estoque } from '@/types/estoque/estoque';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface AlmoxarifadoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  onCreated?: (id: number) => void;
  estoqueParaEditar?: Estoque | null;
  zIndex?: number;
}

export function AlmoxarifadoFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  onCreated,
  estoqueParaEditar = null,
  zIndex = 60,
}: AlmoxarifadoFormModalProps) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');
  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 5;

  const [estoqueEditando, setEstoqueEditando] = useState<Estoque | null>(null);
  const [estoqueParaAlternarStatus, setEstoqueParaAlternarStatus] = useState<Estoque | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  const resetarFormulario = () => {
    setEstoqueEditando(null);
    setNome('');
    setDescricao('');
    setErro('');
  };

  async function carregarEstoques(termo: string, pagina: number) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const ativoParam = filtroAtivo === '' ? undefined : filtroAtivo === 'true';
      const resposta = await estoqueService.lists(skip, limit, termo || undefined, ativoParam);
      setEstoques(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      setErro('Não foi possível carregar a lista de almoxarifados.');
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    if (!isOpen) {
      resetarFormulario();
      setBuscaInput('');
      setErro('');
    } else if (estoqueParaEditar) {
      setEstoqueEditando(estoqueParaEditar);
      setNome(estoqueParaEditar.nome);
      setDescricao(estoqueParaEditar.descricao || '');
      setErro('');
    }
  }, [isOpen, estoqueParaEditar]);

  useEffect(() => {
    if (isOpen && !simpleMode) {
      carregarEstoques(buscaInput, paginaAtual);
    }
  }, [isOpen, paginaAtual, filtroAtivo]);

  const handleEditarClick = (estoque: Estoque) => {
    setEstoqueEditando(estoque);
    setNome(estoque.nome);
    setDescricao(estoque.descricao || '');
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.length < 3 || nome.length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }

    setLoadingForm(true);

    try {
      const payload = {
        nome: nome.toUpperCase(),
        descricao: descricao || undefined,
      };

      if (estoqueEditando) {
        await estoqueService.update(estoqueEditando.id, payload);
        toast.success('O almoxarifado foi atualizado com sucesso.');
      } else {
        const novo = await estoqueService.create(payload);
        toast.success('O almoxarifado foi cadastrado com sucesso.');
        if (simpleMode && onCreated) {
          onCreated(novo.id);
          resetarFormulario();
          onClose();
          return;
        }
      }

      if (simpleMode) {
        resetarFormulario();
        onSuccess();
        onClose();
        return;
      }

      resetarFormulario();
      await carregarEstoques(buscaInput, paginaAtual);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const mensagemAPI = axiosError.response?.data?.detail || 'Erro ao salvar o almoxarifado.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarAlteracaoStatus = async () => {
    if (!estoqueParaAlternarStatus) return;

    setIsAlterandoStatus(true);
    try {
      const novoStatus = !estoqueParaAlternarStatus.ativo;
      await estoqueService.update(estoqueParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Almoxarifado ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setEstoqueParaAlternarStatus(null);
      await carregarEstoques(buscaInput, paginaAtual);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não foi possível alterar o status do almoxarifado.');
      setEstoqueParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarEstoques(buscaInput, 1);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarEstoques('', 1);
  };

  if (!isOpen) return null;

  const content = (
    <Flex
      position="fixed"
      inset="0"
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(2px)"
      p={4}
      zIndex={zIndex}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        maxW={simpleMode ? 'md' : '4xl'}
        maxH={simpleMode ? undefined : '90vh'}
        overflow="hidden"
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:warehouse" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} flexWrap="wrap">
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {simpleMode
                    ? estoqueEditando
                      ? 'Editar Almoxarifado'
                      : 'Novo Almoxarifado'
                    : 'Gerenciamento de Almoxarifados'}
                </Heading>
                {!simpleMode && !loadingList && (
                  <Badge
                    px={2}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    textTransform="none"
                  >
                    {totalRegistros} {totalRegistros === 1 ? 'local' : 'locais'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {simpleMode
                  ? estoqueEditando
                    ? 'Atualize os dados do local de estoque'
                    : 'Cadastro rápido de local de estoque'
                  : 'Cadastre e gerencie os locais de armazenamento da unidade'}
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
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo do Modal */}
        <Flex
          flex="1"
          overflow="hidden"
          minH={0}
          direction={simpleMode ? 'column' : { base: 'column', md: 'row' }}
        >
          {/* LADO ESQUERDO: Formulário */}
          <Box
            w={simpleMode ? 'full' : { base: 'full', md: '41.6667%' }}
            p={6}
            borderBottomWidth={simpleMode ? '0' : { base: '1px', md: '0' }}
            borderRightWidth={simpleMode ? '0' : { base: '0', md: '1px' }}
            borderColor="border.subtle"
            bg="bg.surface"
            overflowY={simpleMode ? undefined : 'auto'}
          >
            <Flex direction="column" minH={simpleMode ? undefined : 'full'}>
              {!simpleMode && (
                <HStack gap={2} mb={5} flexShrink={0}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    align="center"
                    justify="center"
                    fontSize="xs"
                    fontWeight="bold"
                  >
                    1
                  </Flex>
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    color="fg.secondary"
                    textTransform="uppercase"
                    letterSpacing="wider"
                  >
                    {estoqueEditando ? 'Editar Almoxarifado' : 'Novo Almoxarifado'}
                  </Heading>
                </HStack>
              )}

              {erro && (
                <Flex
                  mb={5}
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  align="center"
                  gap={2}
                  flexShrink={0}
                >
                  <Box flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text as="span">{erro}</Text>
                </Flex>
              )}

              <chakra.form
                onSubmit={handleSubmit}
                display="flex"
                flexDirection="column"
                gap={4}
                flex={simpleMode ? undefined : '1'}
              >
                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Nome do Almoxarifado{' '}
                    <Text as="span" color="red.500">
                      *
                    </Text>
                  </chakra.label>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:warehouse" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      autoFocus
                      required
                      placeholder="Ex: ALMOXARIFADO CENTRAL, FARMÁCIA..."
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      h="auto"
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                  </Box>
                </Box>

                <Box>
                  <chakra.label
                    display="block"
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.secondary"
                    mb={1.5}
                  >
                    Descrição{' '}
                    <Text as="span" color="fg.muted" fontWeight="normal">
                      (Opcional)
                    </Text>
                  </chakra.label>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Detalhes ou localização do setor..."
                    rows={3}
                    px={3.5}
                    py={2.5}
                    fontSize="sm"
                    rounded="xl"
                    borderColor="border.subtle"
                    bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                    color="fg.primary"
                    _placeholder={{ color: 'fg.muted' }}
                    _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    resize="none"
                  />
                </Box>

                <Flex
                  direction={simpleMode ? { base: 'column', sm: 'row' } : 'column'}
                  gap={2.5}
                  pt={simpleMode ? 3 : 4}
                  mt={simpleMode ? undefined : 'auto'}
                  flexShrink={0}
                >
                  {simpleMode ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={onClose}
                      flex="1"
                      px={4}
                      py={2.5}
                      h="auto"
                      rounded="xl"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      _hover={{ bg: 'bg.subtle' }}
                    >
                      Cancelar
                    </Button>
                  ) : (
                    estoqueEditando && (
                      <Button
                        type="button"
                        variant="subtle"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        w="full"
                        py={2.5}
                        px={4}
                        h="auto"
                        rounded="xl"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        bg="bg.subtle"
                        _hover={{ bg: 'bg.muted' }}
                      >
                        Cancelar Edição
                      </Button>
                    )
                  )}
                  <Button
                    type="submit"
                    disabled={loadingForm || !nome.trim()}
                    flex={simpleMode ? '1' : undefined}
                    w={simpleMode ? undefined : 'full'}
                    py={2.5}
                    px={4}
                    h="auto"
                    rounded="xl"
                    fontWeight="semibold"
                    fontSize="xs"
                    bg="brand.600"
                    color="white"
                    shadow="md"
                    _hover={{ bg: 'brand.700' }}
                    _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                  >
                    {loadingForm ? (
                      <Spinner size="xs" color="white" />
                    ) : estoqueEditando ? (
                      <HStack gap={2}>
                        <Icon icon="lucide:check" width={16} height={16} />
                        <Text as="span">Salvar Alterações</Text>
                      </HStack>
                    ) : (
                      <HStack gap={2}>
                        <Icon icon="lucide:plus" width={16} height={16} />
                        <Text as="span">Cadastrar Almoxarifado</Text>
                      </HStack>
                    )}
                  </Button>
                </Flex>
              </chakra.form>
            </Flex>
          </Box>

          {/* LADO DIREITO: Listagem — apenas no modo completo */}
          {!simpleMode && (
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.3333%' }}
              p={6}
              bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
              h={{ base: '50vh', md: 'auto' }}
              minH={0}
            >
              <HStack gap={2} mb={4} flexShrink={0}>
                <Flex
                  w={7}
                  h={7}
                  rounded="lg"
                  bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'brand.600', _dark: 'brand.400' }}
                  align="center"
                  justify="center"
                  fontSize="xs"
                  fontWeight="bold"
                >
                  2
                </Flex>
                <Heading
                  as="h3"
                  fontSize="xs"
                  fontWeight="bold"
                  color="fg.secondary"
                  textTransform="uppercase"
                  letterSpacing="wider"
                >
                  Almoxarifados Cadastrados
                </Heading>
              </HStack>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2} mb={4} flexShrink={0}>
                <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex="1">
                  <Box position="relative" flex="1">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      color="fg.muted"
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      pl={10}
                      pr={8}
                      py={2}
                      h="auto"
                      fontSize="xs"
                      fontWeight="medium"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        variant="ghost"
                        size="2xs"
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        _hover={{ color: 'fg.primary' }}
                        onClick={limparBusca}
                      >
                        <Icon icon="lucide:x" width={14} height={14} />
                      </IconButton>
                    )}
                  </Box>
                  <Button
                    type="submit"
                    px={3.5}
                    py={2}
                    h="auto"
                    bg="brand.600"
                    _hover={{ bg: 'brand.700' }}
                    color="white"
                    fontSize="xs"
                    fontWeight="semibold"
                    rounded="xl"
                    shadow="xs"
                  >
                    Buscar
                  </Button>
                </chakra.form>

                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: '', label: "Todos" }] });
                  return (
                    <Select.Root collection={_col1} value={[String((filtroAtivo) ?? '')]} onValueChange={(details) => setFiltroAtivo((details.value[0] ?? ''))} size="sm" w={{ base: 'full', sm: '120px' }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger px={3} py={2} h="auto" fontSize="xs" fontWeight="semibold" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.secondary">
                          <Select.ValueText placeholder="Todos" truncate />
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
              </Flex>

              <Box
                flex="1"
                overflowY="auto"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                shadow="xs"
              >
                {loadingList ? (
                  <VStack p={8} justify="center" align="center" gap={2.5} h="full">
                    <Spinner size="md" color="brand.600" />
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      Carregando almoxarifados...
                    </Text>
                  </VStack>
                ) : estoques.length === 0 ? (
                  <Flex p={8} textAlign="center" fontSize="xs" fontWeight="medium" color="fg.muted" h="full" align="center" justify="center">
                    Nenhum almoxarifado encontrado.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor="border.subtle">
                    {estoques.map((estoque) => {
                      const selecionado = estoqueEditando?.id === estoque.id;
                      return (
                        <Flex
                          key={estoque.id}
                          w="full"
                          px={4}
                          py={3}
                          align="center"
                          justify="space-between"
                          gap={3}
                          bg={
                            selecionado
                              ? { base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(30, 58, 138, 0.2)' }
                              : undefined
                          }
                          opacity={!estoque.ativo ? 0.65 : 1}
                          _hover={{
                            bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' },
                          }}
                          transition="background 0.15s"
                        >
                          <HStack gap={3} flex="1" minW={0}>
                            <Flex
                              w={8}
                              h={8}
                              rounded="lg"
                              bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              color={{ base: 'brand.600', _dark: 'brand.400' }}
                              align="center"
                              justify="center"
                              flexShrink={0}
                            >
                              <Icon icon="lucide:warehouse" width={16} height={16} />
                            </Flex>
                            <Box flex="1" minW={0}>
                              <HStack gap={2}>
                                <Text
                                  fontWeight="semibold"
                                  fontSize="sm"
                                  color="fg.primary"
                                  textTransform="uppercase"
                                  truncate
                                >
                                  {estoque.nome}
                                </Text>
                                {!estoque.ativo && (
                                  <Badge
                                    bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
                                    color={{ base: 'red.600', _dark: 'red.400' }}
                                    fontSize="10px"
                                    fontWeight="semibold"
                                    px={2}
                                    py={0.5}
                                    rounded="full"
                                    borderWidth="1px"
                                    borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                                    textTransform="uppercase"
                                    flexShrink={0}
                                  >
                                    Inativo
                                  </Badge>
                                )}
                              </HStack>
                              <Text fontSize="xs" color="fg.muted" truncate mt={0.5}>
                                {estoque.descricao || 'Sem descrição'}
                              </Text>
                            </Box>
                          </HStack>

                          <HStack
                            gap={1}
                            bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                            p={1}
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            flexShrink={0}
                          >
                            <Can permission="estoque:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar"
                                title="Editar"
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: { base: 'brand.600', _dark: 'brand.400' },
                                  bg: { base: 'white', _dark: '#334155' },
                                }}
                                onClick={() => handleEditarClick(estoque)}
                              >
                                <Icon icon="lucide:pencil" width={16} height={16} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={estoque.ativo ? 'Desativar' : 'Ativar'}
                                title={estoque.ativo ? 'Desativar' : 'Ativar'}
                                variant="ghost"
                                size="xs"
                                rounded="lg"
                                color="fg.muted"
                                _hover={{
                                  color: estoque.ativo
                                    ? { base: 'red.600', _dark: 'red.400' }
                                    : { base: 'green.600', _dark: 'green.400' },
                                  bg: { base: 'white', _dark: '#334155' },
                                }}
                                onClick={() => setEstoqueParaAlternarStatus(estoque)}
                              >
                                <Icon icon={estoque.ativo ? 'lucide:power' : 'lucide:refresh-cw'} width={16} height={16} />
                              </IconButton>
                            </Can>
                          </HStack>
                        </Flex>
                      );
                    })}
                  </Stack>
                )}
              </Box>

              {!loadingList && !erro && (
                <Box mt={3} pt={2} flexShrink={0}>
                  <Pagination
                    paginaAtual={paginaAtual}
                    totalPaginas={totalPaginas}
                    totalRegistros={totalRegistros}
                    onPageChange={setPaginaAtual}
                  />
                </Box>
              )}
            </Flex>
          )}
        </Flex>
      </Flex>
    </Flex>
  );

  return (
    <>
      {simpleMode ? (
        content
      ) : (
        <ProtectedModal onClose={onClose} zIndex={zIndex} permission="estoque:ler">
          {content}
          <InfoModal
            isOpen={!!estoqueParaAlternarStatus}
            onClose={() => setEstoqueParaAlternarStatus(null)}
            title={estoqueParaAlternarStatus?.ativo ? 'Desativar Almoxarifado?' : 'Reativar Almoxarifado?'}
            icon={
              estoqueParaAlternarStatus?.ativo ? (
                <Box color="red.500">
                  <Icon icon="lucide:alert-circle" width={48} height={48} />
                </Box>
              ) : (
                <Box color="green.500">
                  <Icon icon="lucide:refresh-cw" width={48} height={48} />
                </Box>
              )
            }
            confirmText={estoqueParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
            cancelText="Voltar"
            confirmButtonColor={estoqueParaAlternarStatus?.ativo ? 'red' : 'emerald'}
            onConfirm={confirmarAlteracaoStatus}
            isLoading={isAlterandoStatus}
          >
            <Stack gap={4} textAlign={{ base: 'center', sm: 'left' }}>
              <Text color="fg.secondary">
                Tem certeza que deseja {estoqueParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o almoxarifado{' '}
                <Text as="strong" color="fg.primary" textTransform="uppercase">
                  {estoqueParaAlternarStatus?.nome}
                </Text>
                ?
              </Text>
            </Stack>
          </InfoModal>
        </ProtectedModal>
      )}
    </>
  );
}
