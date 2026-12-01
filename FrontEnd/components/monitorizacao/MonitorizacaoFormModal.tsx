'use client';

import { useState, useEffect, FormEvent } from 'react';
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
  chakra,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { Monitorizacao } from '@/types/internacao/monitorizacao';
import { monitorizacaoService } from '@/services/monitorizacaoService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface MonitorizacaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  zIndex?: number;
  paraEditar?: Monitorizacao | null;
}

export function MonitorizacaoFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  zIndex = 60,
  paraEditar,
}: MonitorizacaoFormModalProps) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');

  const [monitorizacoes, setMonitorizacoes] = useState<Monitorizacao[]>([]);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  const [monitorizacaoEditando, setMonitorizacaoEditando] = useState<Monitorizacao | null>(null);
  const [monitorizacaoParaExcluir, setMonitorizacaoParaExcluir] = useState<Monitorizacao | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [monitorizacaoParaAlternarStatus, setMonitorizacaoParaAlternarStatus] = useState<Monitorizacao | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      resetarFormulario();
      setBuscaInput('');
      setErro('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && paraEditar) {
      handleEditarClick(paraEditar);
    }
  }, [isOpen, paraEditar]);

  useEffect(() => {
    if (isOpen && !simpleMode) {
      carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
    }
  }, [isOpen, paginaAtual, filtroAtivo]);

  const resetarFormulario = () => {
    setMonitorizacaoEditando(null);
    setNome('');
    setDescricao('');
    setErro('');
  };

  async function carregarMonitorizacoes(termo: string, pagina: number, ativo?: string) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await monitorizacaoService.listar(skip, limit, termo || undefined, ativoBool);
      setMonitorizacoes(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      setErro('Não foi possível carregar a lista de monitorizações.');
    } finally {
      setLoadingList(false);
    }
  }

  const handleEditarClick = (monitorizacao: Monitorizacao) => {
    setMonitorizacaoEditando(monitorizacao);
    setNome(monitorizacao.nome);
    setDescricao(monitorizacao.descricao || '');
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.length < 1 || nome.length > 100) {
      setErro('O nome deve ter entre 1 e 100 caracteres.');
      return;
    }

    if (descricao && (descricao.length < 1 || descricao.length > 200)) {
      setErro('A descrição deve ter entre 1 e 200 caracteres.');
      return;
    }

    setLoadingForm(true);

    try {
      const payload = { nome, descricao: descricao || undefined };

      if (monitorizacaoEditando) {
        await monitorizacaoService.atualizar(monitorizacaoEditando.id, payload);
        toast.success('A monitorização foi atualizada com sucesso.');
      } else {
        await monitorizacaoService.criar(payload);
        toast.success('A monitorização foi cadastrada com sucesso.');
      }

      resetarFormulario();
      if (!simpleMode) {
        await carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
      }
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const mensagemAPI = axiosError.response?.data?.detail || 'Erro ao salvar a monitorização.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!monitorizacaoParaExcluir) return;

    setIsExcluindo(true);
    try {
      await monitorizacaoService.excluir(monitorizacaoParaExcluir.id);
      toast.success('Monitorização excluída com sucesso!');
      setMonitorizacaoParaExcluir(null);
      await carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir esta monitorização.');
      setMonitorizacaoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const confirmarAlteracaoStatus = async () => {
    if (!monitorizacaoParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !monitorizacaoParaAlternarStatus.ativo;
      await monitorizacaoService.atualizar(monitorizacaoParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Monitorização ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      setMonitorizacaoParaAlternarStatus(null);
      await carregarMonitorizacoes(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não foi possível alterar o status.');
      setMonitorizacaoParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarMonitorizacoes(buscaInput, 1, filtroAtivo);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarMonitorizacoes('', 1, filtroAtivo);
  };

  if (!isOpen) return null;

  const content = (
    <Flex
      position="fixed"
      inset={0}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(2px)"
      p={4}
      zIndex={zIndex}
    >
      <Flex
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="2xl"
        w="full"
        overflow="hidden"
        direction="column"
        maxW={simpleMode ? 'md' : '5xl'}
        h={simpleMode ? undefined : '85vh'}
        maxH={simpleMode ? undefined : '860px'}
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.5)' }}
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
              <Icon icon="lucide:activity" width={24} height={24} />
            </Flex>
            <Box>
              <HStack gap={2.5}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {simpleMode
                    ? monitorizacaoEditando
                      ? 'Editar Monitorização'
                      : 'Nova Monitorização'
                    : 'Monitorizações'}
                </Heading>
                {!simpleMode && (
                  <Badge
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {simpleMode
                  ? 'Parâmetros de monitoramento clínico'
                  : 'Cadastro e listagem de monitorizações clínicas'}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
            variant="ghost"
            size="sm"
            rounded="xl"
            color="fg.muted"
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Corpo do Modal */}
        <Flex
          flex="1"
          overflow="hidden"
          direction={simpleMode ? 'column' : { base: 'column', md: 'row' }}
          minH={simpleMode ? undefined : 0}
        >
          {/* LADO ESQUERDO: Formulário */}
          <Box
            w={simpleMode ? 'full' : { base: 'full', md: '41.6667%' }}
            p={6}
            borderBottomWidth={simpleMode ? undefined : { base: '1px', md: '0px' }}
            borderRightWidth={simpleMode ? undefined : { base: '0px', md: '1px' }}
            borderColor="border.subtle"
            bg="bg.surface"
            overflowY={simpleMode ? undefined : 'auto'}
          >
            {!simpleMode && (
              <Flex align="center" justify="space-between" mb={5}>
                <HStack gap={2}>
                  <Flex
                    w={6}
                    h={6}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    fontSize="xs"
                    fontWeight="bold"
                    align="center"
                    justify="center"
                  >
                    1
                  </Flex>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                    {monitorizacaoEditando ? 'Editar Monitorização' : 'Nova Monitorização'}
                  </Heading>
                </HStack>
                {monitorizacaoEditando && (
                  <Badge
                    fontSize="xs"
                    fontFamily="mono"
                    fontWeight="semibold"
                    px={2}
                    py={0.5}
                    rounded="md"
                    bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.4)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                  >
                    #{monitorizacaoEditando.id}
                  </Badge>
                )}
              </Flex>
            )}

            {erro && (
              <HStack
                mb={5}
                p={3.5}
                bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.3)' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                gap={2.5}
              >
                <Icon icon="lucide:alert-circle" width={16} height={16} />
                <Text>{erro}</Text>
              </HStack>
            )}

            <chakra.form id="monitorizacao-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Nome da Monitorização <Text as="span" color="red.500">*</Text>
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
                      <Icon icon="lucide:activity" width={16} height={16} />
                    </Flex>
                    <Input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      autoFocus={simpleMode}
                      required
                      placeholder="Ex: Monitorização de Pressão Arterial"
                      pl={10}
                      pr={3.5}
                      size="md"
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                      color="fg.primary"
                      _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                  </Box>
                </Box>

                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Descrição <Text as="span" color="fg.muted" fontWeight="normal">(Opcional)</Text>
                  </Text>
                  <Box position="relative">
                    <Flex
                      position="absolute"
                      left={3.5}
                      top={3}
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:file-text" width={16} height={16} />
                    </Flex>
                    <Textarea
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      rows={simpleMode ? 3 : 4}
                      placeholder="Ex: Monitorização periódica para pacientes hipertensos..."
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                      color="fg.primary"
                      resize="none"
                      _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                  </Box>
                </Box>

                {!simpleMode && (
                  <Stack pt={3} gap={2.5}>
                    {monitorizacaoEditando && (
                      <Button
                        type="button"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        w="full"
                        size="sm"
                        fontSize="xs"
                        fontWeight="semibold"
                        variant="subtle"
                        rounded="xl"
                      >
                        Cancelar Edição
                      </Button>
                    )}
                    <Button
                      type="submit"
                      disabled={loadingForm || !nome.trim()}
                      w="full"
                      colorPalette="blue"
                      size="md"
                      rounded="xl"
                      fontWeight="semibold"
                      fontSize="sm"
                      shadow="md"
                    >
                      {loadingForm ? (
                        <Spinner size="xs" color="white" />
                      ) : monitorizacaoEditando ? (
                        <>
                          <Icon icon="lucide:check" width={16} height={16} />
                          <span>Salvar Alterações</span>
                        </>
                      ) : (
                        <>
                          <Icon icon="lucide:plus" width={16} height={16} />
                          <span>Cadastrar Monitorização</span>
                        </>
                      )}
                    </Button>
                  </Stack>
                )}
              </Stack>
            </chakra.form>
          </Box>

          {/* LADO DIREITO: Listagem — apenas no modo completo */}
          {!simpleMode && (
            <Flex
              w={{ base: 'full', md: '58.3333%' }}
              p={6}
              bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.3)' }}
              direction="column"
              minH={0}
            >
              <Flex align="center" justify="space-between" mb={4} flexShrink={0}>
                <HStack gap={2}>
                  <Flex
                    w={6}
                    h={6}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    fontSize="xs"
                    fontWeight="bold"
                    align="center"
                    justify="center"
                  >
                    2
                  </Flex>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="fg.muted">
                    Monitorizações Cadastradas
                  </Heading>
                </HStack>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5} mb={4} flexShrink={0}>
                <chakra.form onSubmit={handleBusca} position="relative" flex="1" display="flex" alignItems="center" gap={2}>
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
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      w="full"
                      pl={9}
                      pr={8}
                      size="sm"
                      fontSize="sm"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      color="fg.primary"
                      _focus={{ borderColor: 'blue.500', boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)' }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        variant="ghost"
                        size="xs"
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        rounded="lg"
                        color="fg.muted"
                        onClick={limparBusca}
                      >
                        <Icon icon="lucide:x" width={14} height={14} />
                      </IconButton>
                    )}
                  </Box>
                  <IconButton
                    type="submit"
                    aria-label="Buscar"
                    size="sm"
                    bg={{ base: 'slate.900', _dark: 'slate.800' }}
                    _hover={{ bg: { base: 'slate.800', _dark: 'slate.700' } }}
                    color="white"
                    rounded="xl"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:search" width={14} height={14} />
                  </IconButton>
                </chakra.form>

                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Status: Ativos" }, { value: "false", label: "Status: Inativos" }, { value: "all", label: "Status: Todos" }] });
                  return (
                    <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} size="sm" w={{ base: 'full', sm: 'auto' }} positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger fontSize="xs" fontWeight="semibold" borderColor="border.subtle" bg="bg.surface" rounded="xl" color="fg.secondary" cursor="pointer">
                          <Select.ValueText placeholder='Selecione...' truncate />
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
                minH={0}
                overflowY="auto"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                shadow="xs"
              >
                {loadingList ? (
                  <Flex p={8} direction="column" align="center" justify="center" gap={3} h="full">
                    <Spinner size="md" color="blue.600" />
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      Carregando dados...
                    </Text>
                  </Flex>
                ) : monitorizacoes.length === 0 ? (
                  <Flex p={8} align="center" justify="center" h="full">
                    <Text fontSize="xs" color="fg.muted">
                      Nenhuma monitorização encontrada.
                    </Text>
                  </Flex>
                ) : (
                  <Box as="ul" listStyleType="none" m={0} p={0}>
                    {monitorizacoes.map((monitorizacao, index) => (
                      <Flex
                        as="li"
                        key={monitorizacao.id}
                        w="full"
                        px={4}
                        py={3.5}
                        align="center"
                        justify="space-between"
                        gap={3}
                        borderTopWidth={index === 0 ? '0px' : '1px'}
                        borderColor="border.subtle"
                        bg={
                          monitorizacaoEditando?.id === monitorizacao.id
                            ? { base: 'rgba(239, 246, 255, 0.6)', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : undefined
                        }
                        opacity={!monitorizacao.ativo ? 0.6 : 1}
                        _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                        transition="background 0.15s"
                      >
                        <HStack gap={3} minW={0} flex="1">
                          <Flex
                            w={8}
                            h={8}
                            rounded="lg"
                            bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon icon="lucide:activity" width={16} height={16} />
                          </Flex>
                          <Box minW={0} flex="1">
                            <HStack gap={2} minW={0}>
                              <Text fontWeight="semibold" fontSize="sm" color="fg.primary" truncate>
                                {monitorizacao.nome}
                              </Text>
                              {!monitorizacao.ativo && (
                                <Badge
                                  fontSize="10px"
                                  bg={{ base: 'red.50', _dark: 'rgba(69, 10, 10, 0.4)' }}
                                  color={{ base: 'red.600', _dark: 'red.400' }}
                                  borderWidth="1px"
                                  borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                                  px={1.5}
                                  py={0.5}
                                  rounded="full"
                                  fontWeight="semibold"
                                  flexShrink={0}
                                >
                                  Inativo
                                </Badge>
                              )}
                            </HStack>
                            {monitorizacao.descricao && (
                              <Text fontSize="xs" color="fg.muted" mt={0.5} lineClamp={1}>
                                {monitorizacao.descricao}
                              </Text>
                            )}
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
                          <Can permission="monitorizacao:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: { base: 'white', _dark: 'slate.700' },
                              }}
                              onClick={() => handleEditarClick(monitorizacao)}
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={monitorizacao.ativo ? 'Desativar' : 'Ativar'}
                              title={monitorizacao.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: monitorizacao.ativo
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: { base: 'white', _dark: 'slate.700' },
                              }}
                              onClick={() => setMonitorizacaoParaAlternarStatus(monitorizacao)}
                            >
                              <Icon
                                icon={monitorizacao.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                width={16}
                                height={16}
                              />
                            </IconButton>
                          </Can>
                          <Can permission="monitorizacao:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'red.600', _dark: 'red.400' },
                                bg: { base: 'white', _dark: 'slate.700' },
                              }}
                              onClick={() => setMonitorizacaoParaExcluir(monitorizacao)}
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Flex>
                    ))}
                  </Box>
                )}
              </Box>

              {!loadingList && monitorizacoes.length > 0 && (
                <Box mt={3} flexShrink={0}>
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

        {/* Footer para simpleMode */}
        {simpleMode && (
          <Flex
            px={6}
            py={4}
            bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="flex-end"
            align="center"
            gap={2.5}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              rounded="xl"
              fontSize="sm"
              fontWeight="medium"
              color="fg.secondary"
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="monitorizacao-form"
              disabled={loadingForm || !nome.trim()}
              colorPalette="blue"
              size="md"
              px={5}
              rounded="xl"
              fontWeight="semibold"
              fontSize="sm"
              shadow="md"
            >
              {loadingForm ? (
                <Spinner size="xs" color="white" />
              ) : (
                <Icon icon="lucide:check" width={16} height={16} />
              )}
              <span>{monitorizacaoEditando ? 'Salvar Alterações' : 'Cadastrar'}</span>
            </Button>
          </Flex>
        )}
      </Flex>
    </Flex>
  );

  return (
    <>
      {simpleMode ? (
        content
      ) : (
        <ProtectedModal onClose={onClose} zIndex={zIndex} permission="monitorizacao:pagina">
          {content}
          <ConfirmDeleteModal
            isOpen={!!monitorizacaoParaExcluir}
            title="Excluir Monitorização?"
            itemName={monitorizacaoParaExcluir?.nome || ''}
            isLoading={isExcluindo}
            onClose={() => setMonitorizacaoParaExcluir(null)}
            onConfirm={confirmarExclusao}
          />

          <InfoModal
            isOpen={!!monitorizacaoParaAlternarStatus}
            onClose={() => setMonitorizacaoParaAlternarStatus(null)}
            title={monitorizacaoParaAlternarStatus?.ativo ? 'Desativar Monitorização?' : 'Reativar Monitorização?'}
            icon={
              monitorizacaoParaAlternarStatus?.ativo ? (
                <Box color="red.500">
                  <Icon icon="lucide:alert-circle" width={48} height={48} />
                </Box>
              ) : (
                <Box color="emerald.500">
                  <Icon icon="lucide:refresh-cw" width={48} height={48} />
                </Box>
              )
            }
            confirmText={monitorizacaoParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
            cancelText="Voltar"
            confirmButtonColor={monitorizacaoParaAlternarStatus?.ativo ? 'red' : 'emerald'}
            onConfirm={confirmarAlteracaoStatus}
            isLoading={isAlterandoStatus}
          >
            <Text color="fg.secondary">
              Tem certeza que deseja {monitorizacaoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a monitorização{' '}
              <Text as="strong" color="fg.primary" textTransform="uppercase">
                {monitorizacaoParaAlternarStatus?.nome}
              </Text>?
            </Text>
          </InfoModal>
        </ProtectedModal>
      )}
    </>
  );
}
