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

  const content = (
    <Flex
      position="fixed"
      inset={0}
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      zIndex={zIndex}
    >
      <Flex
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        overflow="hidden"
        direction="column"
        maxW={simpleMode ? 'md' : '5xl'}
        h={simpleMode ? undefined : '85vh'}
        maxH={simpleMode ? '90vh' : '860px'}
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
          <Box minW={0}>
            <Text
              fontSize="10px"
              fontFamily="mono"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              INTERNAÇÃO • MONITORAMENTO CLÍNICO
            </Text>
            <HStack gap={2.5} flexWrap="wrap">
              <Heading
                as="h2"
                fontSize="xl"
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={swissFgPrimary}
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                {simpleMode
                  ? monitorizacaoEditando
                    ? 'Editar Monitorização'
                    : 'Nova Monitorização'
                  : 'Monitorizações'}
              </Heading>
              {!simpleMode && (
                <Badge
                  rounded="sm"
                  px={2}
                  py={0.5}
                  fontSize="10px"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                  color={swissAccent}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                >
                  {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {simpleMode
                ? 'Parâmetros de monitoramento clínico'
                : 'Cadastro e listagem de monitorizações clínicas'}
            </Text>
          </Box>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
            variant="ghost"
            size="xs"
            h="30px"
            w="30px"
            rounded="sm"
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
            onClick={onClose}
          >
            <Icon icon="lucide:x" width={16} height={16} />
          </IconButton>
        </Flex>

        {/* Corpo do Modal */}
        <Flex
          flex="1"
          overflow="hidden"
          direction={simpleMode ? 'column' : { base: 'column', md: 'row' }}
          minH={0}
        >
          {/* LADO ESQUERDO: Formulário */}
          <Box
            w={simpleMode ? 'full' : { base: 'full', md: '41.6667%' }}
            p={6}
            borderBottomWidth={simpleMode ? undefined : { base: '1px', md: '0px' }}
            borderRightWidth={simpleMode ? undefined : { base: '0px', md: '1px' }}
            borderColor={swissBorder}
            bg={swissSurface}
            overflowY="auto"
          >
            {!simpleMode && (
              <Flex align="center" justify="space-between" mb={5} pb={3} borderBottomWidth="1px" borderColor={swissBorder}>
                <Heading
                  as="h3"
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.12em"
                  color={swissAccent}
                >
                  01 / {monitorizacaoEditando ? 'Editar Monitorização' : 'Nova Monitorização'}
                </Heading>
                {monitorizacaoEditando && (
                  <Badge
                    fontSize="10px"
                    fontFamily="mono"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="700"
                    px={2}
                    py={0.5}
                    rounded="sm"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    color={swissFgSecondary}
                  >
                    #{monitorizacaoEditando.id}
                  </Badge>
                )}
              </Flex>
            )}

            {erro && (
              <HStack
                role="alert"
                mb={4}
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

            <chakra.form id="monitorizacao-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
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
                    Nome da Monitorização <Box as="span" color={swissAccent}>*</Box>
                  </chakra.label>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoFocus={simpleMode}
                    required
                    placeholder="Ex: Monitorização de Pressão Arterial"
                    h="38px"
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>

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
                    Descrição <Text as="span" fontWeight="400" textTransform="none">(opcional)</Text>
                  </chakra.label>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    rows={simpleMode ? 3 : 4}
                    placeholder="Ex: Monitorização periódica para pacientes hipertensos..."
                    py={2.5}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    resize="none"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>

                {!simpleMode && (
                  <Stack pt={2} gap={2}>
                    {monitorizacaoEditando && (
                      <Button
                        type="button"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        w="full"
                        h="36px"
                        variant="outline"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        fontSize="xs"
                        fontWeight="600"
                        rounded="sm"
                        cursor="pointer"
                        _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                      >
                        Cancelar edição
                      </Button>
                    )}
                    <Button
                      type="submit"
                      disabled={loadingForm || !nome.trim()}
                      w="full"
                      h="36px"
                      bg={swissInk}
                      _hover={{ bg: swissInkHover }}
                      color="white"
                      rounded="sm"
                      fontWeight="600"
                      letterSpacing="0.02em"
                      fontSize="xs"
                      gap={1.5}
                      cursor="pointer"
                    >
                      {loadingForm ? (
                        <Spinner size="xs" color="white" />
                      ) : monitorizacaoEditando ? (
                        <>
                          <Icon icon="lucide:check" width={14} height={14} />
                          <span>Salvar alterações</span>
                        </>
                      ) : (
                        <>
                          <Icon icon="lucide:plus" width={14} height={14} />
                          <span>Cadastrar monitorização</span>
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
              bg={swissSubtle}
              direction="column"
              minH={0}
            >
              <Flex align="center" justify="space-between" mb={4} pb={3} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
                <Heading
                  as="h3"
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.12em"
                  color={swissFgMuted}
                >
                  02 / Monitorizações Cadastradas
                </Heading>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2} mb={4} flexShrink={0}>
                <chakra.form onSubmit={handleBusca} position="relative" flex="1" display="flex" alignItems="center" gap={2}>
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
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      w="full"
                      h="36px"
                      pl={8.5}
                      pr={8}
                      fontSize="xs"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      rounded="sm"
                      color={swissFgPrimary}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        variant="ghost"
                        size="xs"
                        position="absolute"
                        right={1.5}
                        top="50%"
                        transform="translateY(-50%)"
                        rounded="sm"
                        color={swissFgMuted}
                        cursor="pointer"
                        onClick={limparBusca}
                      >
                        <Icon icon="lucide:x" width={13} height={13} />
                      </IconButton>
                    )}
                  </Box>
                  <IconButton
                    type="submit"
                    aria-label="Buscar"
                    h="36px"
                    w="36px"
                    bg={swissInk}
                    color="white"
                    _hover={{ bg: swissInkHover }}
                    cursor="pointer"
                    rounded="sm"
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
                        <Select.Trigger h="36px" fontSize="xs" fontWeight="600" borderColor={swissBorder} bg={swissSurface} rounded="sm" color={swissFgSecondary} cursor="pointer">
                          <Select.ValueText placeholder='Selecione...' truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto" className="custom-scrollbar">
                            {_col1.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="xs" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                <Select.ItemText>{item.label}</Select.ItemText>
                                <Select.ItemIndicator color={swissAccent} />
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
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                rounded="sm"
              >
                {loadingList ? (
                  <Flex p={8} direction="column" align="center" justify="center" gap={3} h="full">
                    <Spinner size="md" color="brand.600" />
                    <Text fontSize="xs" fontWeight="medium" color={swissFgMuted}>
                      Carregando dados...
                    </Text>
                  </Flex>
                ) : monitorizacoes.length === 0 ? (
                  <Flex p={8} align="center" justify="center" h="full">
                    <Text fontSize="xs" color={swissFgMuted}>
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
                        py={3}
                        align="center"
                        justify="space-between"
                        gap={3}
                        borderTopWidth={index === 0 ? '0px' : '1px'}
                        borderColor={swissBorder}
                        borderLeftWidth={monitorizacaoEditando?.id === monitorizacao.id ? '3px' : '0px'}
                        borderLeftColor={swissAccent}
                        bg={
                          monitorizacaoEditando?.id === monitorizacao.id
                            ? { base: 'brand.50', _dark: 'brand.950/30' }
                            : undefined
                        }
                        opacity={!monitorizacao.ativo ? 0.65 : 1}
                        _hover={{ bg: swissSubtle }}
                        transition="background 0.15s"
                      >
                        <Box minW={0} flex="1">
                          <HStack gap={2} minW={0}>
                            <Text fontWeight="600" fontSize="sm" color={swissFgPrimary} truncate>
                              {monitorizacao.nome}
                            </Text>
                            {!monitorizacao.ativo && (
                              <Badge
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
                                letterSpacing="0.06em"
                                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.15)' }}
                                color={{ base: 'rose.700', _dark: 'rose.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                flexShrink={0}
                              >
                                Inativo
                              </Badge>
                            )}
                          </HStack>
                          {monitorizacao.descricao && (
                            <Text fontSize="xs" color={swissFgMuted} mt={0.5} lineClamp={1}>
                              {monitorizacao.descricao}
                            </Text>
                          )}
                        </Box>

                        <HStack
                          gap={1}
                          bg={swissSubtle}
                          p={0.5}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          flexShrink={0}
                        >
                          <Can permission="monitorizacao:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: swissAccent,
                                bg: swissSurface,
                              }}
                              onClick={() => handleEditarClick(monitorizacao)}
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={monitorizacao.ativo ? 'Desativar' : 'Ativar'}
                              title={monitorizacao.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: monitorizacao.ativo
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: swissSurface,
                              }}
                              onClick={() => setMonitorizacaoParaAlternarStatus(monitorizacao)}
                            >
                              <Icon
                                icon={monitorizacao.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                width={14}
                                height={14}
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
                              rounded="sm"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: { base: 'rose.600', _dark: 'rose.400' },
                                bg: swissSurface,
                              }}
                              onClick={() => setMonitorizacaoParaExcluir(monitorizacao)}
                            >
                              <Icon icon="lucide:trash-2" width={14} height={14} />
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

        {/* Rodapé Editorial para simpleMode */}
        {simpleMode && (
          <Flex
            px={6}
            py={3.5}
            bg={swissSubtle}
            borderTopWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="center"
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
                bg={swissSurface}
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                onClick={onClose}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="monitorizacao-form"
                disabled={loadingForm || !nome.trim()}
                h="36px"
                px={5}
                bg={swissInk}
                _hover={{ bg: swissInkHover }}
                color="white"
                rounded="sm"
                fontWeight="600"
                letterSpacing="0.02em"
                fontSize="xs"
                gap={1.5}
                cursor="pointer"
              >
                {loadingForm ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:check" width={14} height={14} />
                )}
                <span>{monitorizacaoEditando ? 'Salvar alterações' : 'Cadastrar'}</span>
              </Button>
            </HStack>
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
