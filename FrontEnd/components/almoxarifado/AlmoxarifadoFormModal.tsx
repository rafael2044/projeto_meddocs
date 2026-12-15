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
      inset="0"
      align="center"
      justify="center"
      bg="blackAlpha.600"
      backdropFilter="blur(2px)"
      p={4}
      zIndex={zIndex}
    >
      <Flex
        direction="column"
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW={simpleMode ? 'md' : '4xl'}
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
              ESTOQUE E SUPRIMENTOS • MEDDOCS
            </Text>
            <Flex align="center" gap={2.5} flexWrap="wrap">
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
                  ? estoqueEditando
                    ? 'Editar Almoxarifado'
                    : 'Novo Almoxarifado'
                  : 'Gerenciamento de Almoxarifados'}
              </Heading>
              {!simpleMode && !loadingList && (
                <Badge
                  px={2}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  fontVariantNumeric="tabular-nums"
                  bg={{ base: 'brand.50', _dark: 'brand.900/40' }}
                  color={swissAccent}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  textTransform="uppercase"
                >
                  {totalRegistros} {totalRegistros === 1 ? 'local' : 'locais'}
                </Badge>
              )}
            </Flex>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {simpleMode
                ? estoqueEditando
                  ? 'Atualize os dados do local de estoque'
                  : 'Cadastro rápido de local de estoque'
                : 'Cadastre e gerencie os locais de armazenamento da unidade'}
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
            borderColor={swissBorder}
            bg={swissSurface}
            overflowY="auto"
          >
            <Flex direction="column" minH={simpleMode ? undefined : 'full'}>
              {!simpleMode && (
                <Text
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  textTransform="uppercase"
                  color={swissAccent}
                  pb={2.5}
                  mb={4}
                  borderBottomWidth="1px"
                  borderColor={swissBorder}
                  flexShrink={0}
                >
                  {estoqueEditando ? '01 / EDITAR ALMOXARIFADO' : '01 / NOVO ALMOXARIFADO'}
                </Text>
              )}

              {erro && (
                <HStack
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
                  flexShrink={0}
                >
                  <Box flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              <chakra.form
                id="almoxarifado-form"
                onSubmit={handleSubmit}
                display="flex"
                flexDirection="column"
                gap={4}
                flex={simpleMode ? undefined : '1'}
              >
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
                    Nome do Almoxarifado{' '}
                    <Box as="span" color={swissAccent}>
                      *
                    </Box>
                  </chakra.label>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoFocus
                    required
                    placeholder="Ex: ALMOXARIFADO CENTRAL, FARMÁCIA..."
                    h="38px"
                    px={3}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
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
                    Descrição (Opcional)
                  </chakra.label>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Detalhes ou localização do setor..."
                    rows={3}
                    px={3}
                    py={2}
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    resize="none"
                  />
                </Box>

                {!simpleMode && (
                  <Stack gap={2} pt={4} mt="auto" flexShrink={0}>
                    {estoqueEditando && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        w="full"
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
                      >
                        Cancelar edição
                      </Button>
                    )}
                    <Button
                      type="submit"
                      disabled={loadingForm || !nome.trim()}
                      w="full"
                      h="36px"
                      px={4}
                      rounded="sm"
                      fontWeight="600"
                      letterSpacing="0.02em"
                      fontSize="xs"
                      bg={swissInk}
                      color="white"
                      gap={1.5}
                      cursor="pointer"
                      _hover={{ bg: swissInkHover }}
                      _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                    >
                      {loadingForm ? (
                        <Spinner size="xs" color="white" />
                      ) : estoqueEditando ? (
                        <>
                          <Icon icon="lucide:check" width={14} height={14} />
                          Salvar alterações
                        </>
                      ) : (
                        <>
                          <Icon icon="lucide:plus" width={14} height={14} />
                          Cadastrar almoxarifado
                        </>
                      )}
                    </Button>
                  </Stack>
                )}
              </chakra.form>
            </Flex>
          </Box>

          {/* LADO DIREITO: Listagem — apenas no modo completo */}
          {!simpleMode && (
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.3333%' }}
              p={6}
              bg={swissSubtle}
              h={{ base: '50vh', md: 'auto' }}
              minH={0}
            >
              <Text
                fontSize="11px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color={swissFgMuted}
                pb={2.5}
                mb={4}
                borderBottomWidth="1px"
                borderColor={swissBorder}
                flexShrink={0}
              >
                02 / ALMOXARIFADOS CADASTRADOS
              </Text>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2} mb={4} flexShrink={0}>
                <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex="1">
                  <Box position="relative" flex="1">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      color={swissFgMuted}
                      pointerEvents="none"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={14} height={14} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      pl={8}
                      pr={8}
                      h="36px"
                      fontSize="xs"
                      rounded="sm"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        variant="ghost"
                        size="2xs"
                        position="absolute"
                        right={1.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color={swissFgMuted}
                        cursor="pointer"
                        _hover={{ color: swissFgPrimary }}
                        onClick={limparBusca}
                      >
                        <Icon icon="lucide:x" width={13} height={13} />
                      </IconButton>
                    )}
                  </Box>
                  <Button
                    type="submit"
                    px={3.5}
                    h="36px"
                    bg={swissInk}
                    _hover={{ bg: swissInkHover }}
                    color="white"
                    fontSize="xs"
                    fontWeight="600"
                    rounded="sm"
                    cursor="pointer"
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
                        <Select.Trigger h="36px" px={3} fontSize="xs" fontWeight="600" rounded="sm" borderColor={swissBorder} bg={swissSurface} color={swissFgSecondary}>
                          <Select.ValueText placeholder="Todos" truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="240px" overflowY="auto">
                            {_col1.items.map((item) => (
                              <Select.Item key={item.value} item={item} rounded="sm" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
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
                overflowY="auto"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                rounded="sm"
              >
                {loadingList ? (
                  <VStack p={8} justify="center" align="center" gap={2.5} h="full">
                    <Spinner size="md" color={swissAccent} />
                    <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                      Carregando almoxarifados...
                    </Text>
                  </VStack>
                ) : estoques.length === 0 ? (
                  <Flex p={8} textAlign="center" fontSize="xs" color={swissFgMuted} h="full" align="center" justify="center">
                    Nenhum almoxarifado encontrado.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor={swissBorder}>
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
                              ? { base: 'brand.50', _dark: 'brand.900/30' }
                              : undefined
                          }
                          borderLeftWidth={selecionado ? '2.5px' : '0px'}
                          borderLeftColor={selecionado ? swissAccent : 'transparent'}
                          opacity={!estoque.ativo ? 0.65 : 1}
                          _hover={{
                            bg: selecionado ? { base: 'brand.50', _dark: 'brand.900/30' } : swissSubtle,
                          }}
                          transition="background 0.15s"
                        >
                          <Box flex="1" minW={0}>
                            <HStack gap={2}>
                              <Text
                                fontWeight="600"
                                fontSize="sm"
                                color={swissFgPrimary}
                                textTransform="uppercase"
                                truncate
                              >
                                {estoque.nome}
                              </Text>
                              {!estoque.ativo && (
                                <Badge
                                  bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                                  color={{ base: 'rose.700', _dark: 'rose.300' }}
                                  fontSize="9px"
                                  fontFamily="mono"
                                  fontWeight="700"
                                  letterSpacing="0.06em"
                                  px={1.5}
                                  py={0.5}
                                  rounded="sm"
                                  borderWidth="1px"
                                  borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                                  textTransform="uppercase"
                                  flexShrink={0}
                                >
                                  Inativo
                                </Badge>
                              )}
                            </HStack>
                            <Text fontSize="xs" color={swissFgMuted} truncate mt={0.5}>
                              {estoque.descricao || 'Sem descrição'}
                            </Text>
                          </Box>

                          <HStack gap={1} flexShrink={0}>
                            <Can permission="estoque:atualizar">
                              <IconButton
                                type="button"
                                aria-label="Editar"
                                title="Editar"
                                variant="ghost"
                                size="xs"
                                h="28px"
                                w="28px"
                                rounded="sm"
                                color={swissFgMuted}
                                cursor="pointer"
                                _hover={{
                                  color: swissAccent,
                                  bg: swissSubtle,
                                }}
                                onClick={() => handleEditarClick(estoque)}
                              >
                                <Icon icon="lucide:pencil" width={14} height={14} />
                              </IconButton>
                              <IconButton
                                type="button"
                                aria-label={estoque.ativo ? 'Desativar' : 'Ativar'}
                                title={estoque.ativo ? 'Desativar' : 'Ativar'}
                                variant="ghost"
                                size="xs"
                                h="28px"
                                w="28px"
                                rounded="sm"
                                color={swissFgMuted}
                                cursor="pointer"
                                _hover={{
                                  color: estoque.ativo
                                    ? { base: 'rose.600', _dark: 'rose.400' }
                                    : { base: 'emerald.600', _dark: 'emerald.400' },
                                  bg: swissSubtle,
                                }}
                                onClick={() => setEstoqueParaAlternarStatus(estoque)}
                              >
                                <Icon icon={estoque.ativo ? 'lucide:power' : 'lucide:refresh-cw'} width={14} height={14} />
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

        {/* Rodapé Editorial — modo simples */}
        {simpleMode && (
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
                onClick={onClose}
                disabled={loadingForm}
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
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="almoxarifado-form"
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
                _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
              >
                {loadingForm ? (
                  <Spinner size="xs" color="white" />
                ) : estoqueEditando ? (
                  <>
                    <Icon icon="lucide:check" width={14} height={14} />
                    Salvar alterações
                  </>
                ) : (
                  <>
                    <Icon icon="lucide:plus" width={14} height={14} />
                    Cadastrar
                  </>
                )}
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
