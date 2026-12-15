'use client';

import { useState, useEffect, FormEvent } from 'react';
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
  Spinner,
  Stack,
  Text,
  Select,
  Portal,
  createListCollection,
  Checkbox,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { ViaAdministracao } from '@/types/estoque/medicamento';
import { viaAdministracaoService } from '@/services/viaAdministracaoService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';
import type { ClassificacaoBalanco } from '@/types/internacao/balancoHidrico';

interface ViaAdministracaoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  onCreated?: (id: number) => void;
  zIndex?: number;
  paraEditar?: ViaAdministracao | null;
}

export function ViaAdministracaoFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  onCreated,
  zIndex = 60,
  paraEditar,
}: ViaAdministracaoFormModalProps) {
  const [nome, setNome] = useState('');
  const [habilitaDiluicao, setHabilitaDiluicao] = useState(false);
  const [aplicaBalanco, setAplicaBalanco] = useState(false);
  const [classificacaoBalanco, setClassificacaoBalanco] = useState<ClassificacaoBalanco | ''>('');
  const [viasAdministracao, setViasAdministracao] = useState<ViaAdministracao[]>([]);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  const [viaEditando, setViaEditando] = useState<ViaAdministracao | null>(null);
  const [viaParaExcluir, setViaParaExcluir] = useState<ViaAdministracao | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [viaParaAlternarStatus, setViaParaAlternarStatus] = useState<ViaAdministracao | null>(null);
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
      carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
    }
  }, [isOpen, paginaAtual, filtroAtivo]);

  const resetarFormulario = () => {
    setViaEditando(null);
    setNome('');
    setHabilitaDiluicao(false);
    setAplicaBalanco(false);
    setClassificacaoBalanco('');
    setErro('');
  };

  async function carregarViasAdministracao(termo: string, pagina: number, ativo?: string) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await viaAdministracaoService.listar(skip, limit, termo || undefined, ativoBool);
      setViasAdministracao(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      setErro('Não foi possível carregar a lista de vias de administração.');
    } finally {
      setLoadingList(false);
    }
  }

  const handleEditarClick = (via: ViaAdministracao) => {
    setViaEditando(via);
    setNome(via.nome);
    setHabilitaDiluicao(via.habilita_diluicao);
    setAplicaBalanco(via.aplica_balanco);
    setClassificacaoBalanco(via.classificacao_balanco ?? '');
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.length < 1 || nome.length > 200) {
      setErro('O nome deve ter entre 1 e 200 caracteres.');
      return;
    }
    if (aplicaBalanco && !classificacaoBalanco) {
      setErro('Selecione a classificação da via para o balanço hídrico.');
      return;
    }

    setLoadingForm(true);

    try {
      const payload = {
        nome,
        habilita_diluicao: habilitaDiluicao,
        aplica_balanco: aplicaBalanco,
        classificacao_balanco: aplicaBalanco ? classificacaoBalanco || null : null,
      };

      if (viaEditando) {
        await viaAdministracaoService.atualizar(viaEditando.id, payload);
        toast.success('A via de administração foi atualizada com sucesso.');
      } else {
        const novo = await viaAdministracaoService.criar(payload);
        toast.success('A via de administração foi cadastrada com sucesso.');
        if (simpleMode && onCreated) {
          onCreated(novo.id);
          resetarFormulario();
          onClose();
          return;
        }
      }

      resetarFormulario();
      if (!simpleMode) {
        await carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
      }
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const mensagemAPI = axiosError.response?.data?.detail || 'Erro ao salvar a via de administração.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!viaParaExcluir) return;

    setIsExcluindo(true);
    try {
      await viaAdministracaoService.excluir(viaParaExcluir.id);
      toast.success('Via de administração excluída com sucesso!');
      setViaParaExcluir(null);
      await carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não é possível excluir esta via de administração.');
      setViaParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const confirmarAlteracaoStatus = async () => {
    if (!viaParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !viaParaAlternarStatus.ativo;
      await viaAdministracaoService.atualizar(viaParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Via de administração ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      setViaParaAlternarStatus(null);
      await carregarViasAdministracao(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(axiosError.response?.data?.detail || 'Não foi possível alterar o status.');
      setViaParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarViasAdministracao(buscaInput, 1, filtroAtivo);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarViasAdministracao('', 1, filtroAtivo);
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
        bg={swissSurface}
        borderWidth="1px"
        borderColor={swissBorder}
        borderTopWidth="2.5px"
        borderTopColor={swissAccent}
        rounded="md"
        shadow="xl"
        w="full"
        maxW={simpleMode ? 'md' : '5xl'}
        h={simpleMode ? 'auto' : '85vh'}
        maxH={simpleMode ? '90vh' : '860px'}
        overflow="hidden"
        direction="column"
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
              FARMÁCIA & ESTOQUE • MEDDOCS
            </Text>
            <HStack gap={2.5} align="baseline">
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
                  ? viaEditando
                    ? 'Editar Via de Administração'
                    : 'Nova Via de Administração'
                  : 'Vias de Administração'}
              </Heading>
              {!simpleMode && (
                <Badge
                  px={2}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  fontVariantNumeric="tabular-nums"
                  bg={swissSubtle}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgSecondary}
                  textTransform="uppercase"
                  letterSpacing="0.06em"
                >
                  {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {simpleMode
                ? 'Preencha o nome da via de administração de medicamentos'
                : 'Cadastro e listagem de vias de administração'}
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
            onClick={onClose}
            color={swissFgMuted}
            cursor="pointer"
            _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            rounded="sm"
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
          {/* Formulário */}
          <Box
            w={simpleMode ? 'full' : { base: 'full', md: '41.666%' }}
            p={6}
            borderBottomWidth={simpleMode ? '0' : { base: '1px', md: '0' }}
            borderRightWidth={simpleMode ? '0' : { base: '0', md: '1px' }}
            borderColor={swissBorder}
            bg={swissSurface}
            overflowY="auto"
          >
            {!simpleMode && (
              <Flex align="center" justify="space-between" mb={5} pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                <Heading
                  as="h3"
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.1em"
                  color={swissAccent}
                >
                  {viaEditando ? '01 / EDITAR VIA' : '01 / NOVA VIA'}
                </Heading>
                {viaEditando && (
                  <Badge
                    fontSize="10px"
                    fontFamily="mono"
                    fontWeight="700"
                    fontVariantNumeric="tabular-nums"
                    px={2}
                    py={0.5}
                    rounded="sm"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    color={swissAccent}
                    textTransform="none"
                  >
                    #{viaEditando.id}
                  </Badge>
                )}
              </Flex>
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
              >
                <Box flexShrink={0} display="inline-flex">
                  <Icon icon="lucide:alert-circle" width={15} height={15} />
                </Box>
                <Text fontWeight="medium">{erro}</Text>
              </HStack>
            )}

            <chakra.form id="via-administracao-form" onSubmit={handleSubmit}>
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
                    Nome da Via de Administração <Box as="span" color={swissAccent}>*</Box>
                  </chakra.label>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoFocus
                    required
                    maxLength={200}
                    placeholder="Ex: Oral, Intravenosa, Tópica..."
                    h="38px"
                    fontSize="sm"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    color={swissFgPrimary}
                    _placeholder={{ color: swissFgMuted }}
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                  />
                </Box>

                <Stack gap={2.5}>
                  <Flex
                    p={3}
                    rounded="sm"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    align="center"
                    justify="space-between"
                    gap={3}
                  >
                    <chakra.label
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      w="full"
                      gap={3}
                      cursor="pointer"
                    >
                      <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        Habilita diluição
                      </Text>
                      <Checkbox.Root
                        colorPalette="brand"
                        size="sm"
                        as="span"
                        checked={Boolean(habilitaDiluicao)}
                        onCheckedChange={(details) => setHabilitaDiluicao(Boolean(details.checked))}
                      >
                        <Checkbox.HiddenInput />
                        <Checkbox.Control cursor="pointer" />
                      </Checkbox.Root>
                    </chakra.label>
                  </Flex>

                  <Flex
                    p={3}
                    rounded="sm"
                    bg={swissSubtle}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    align="center"
                    justify="space-between"
                    gap={3}
                  >
                    <chakra.label
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      w="full"
                      gap={3}
                      cursor="pointer"
                    >
                      <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        Usar no balanço hídrico
                      </Text>
                      <Checkbox.Root
                        colorPalette="brand"
                        size="sm"
                        as="span"
                        checked={Boolean(aplicaBalanco)}
                        onCheckedChange={(details) => setAplicaBalanco(Boolean(details.checked))}
                      >
                        <Checkbox.HiddenInput />
                        <Checkbox.Control cursor="pointer" />
                      </Checkbox.Root>
                    </chakra.label>
                  </Flex>
                </Stack>

                {aplicaBalanco && (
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
                      Classificação no balanço hídrico <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "Selecione" }, { value: "GANHO", label: "Ganho (entrada)" }, { value: "PERDA", label: "Perda (saída)" }, { value: "AMBOS", label: "Ambos" }] });
                      return (
                        <Select.Root collection={_col1} value={[String((classificacaoBalanco) ?? '')]} onValueChange={(details) => setClassificacaoBalanco((details.value[0] ?? '') as ClassificacaoBalanco | '')} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" h="38px" rounded="sm" borderColor={swissBorder} bg={swissSurface} fontSize="sm" fontWeight="normal" color={swissFgPrimary}>
                              <Select.ValueText placeholder="Selecione" truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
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
                  </Box>
                )}

                {!simpleMode && (
                  <Stack pt={2} gap={2}>
                    {viaEditando && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        w="full"
                        h="36px"
                        px={4}
                        fontSize="xs"
                        fontWeight="600"
                        color={swissFgSecondary}
                        bg={swissSurface}
                        borderColor={swissBorder}
                        _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                        rounded="sm"
                        cursor="pointer"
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
                      _hover={{ bg: swissInkHover }}
                      color="white"
                      cursor="pointer"
                      _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
                    >
                      <HStack gap={1.5}>
                        {loadingForm ? (
                          <Spinner size="xs" color="white" />
                        ) : viaEditando ? (
                          <>
                            <Icon icon="lucide:check" width={14} height={14} />
                            <Text>Salvar alterações</Text>
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={14} height={14} />
                            <Text>Cadastrar via</Text>
                          </>
                        )}
                      </HStack>
                    </Button>
                  </Stack>
                )}
              </Stack>
            </chakra.form>
          </Box>

          {/* Listagem — apenas no modo completo */}
          {!simpleMode && (
            <Flex
              w={{ base: 'full', md: '58.333%' }}
              p={6}
              bg={swissSubtle}
              direction="column"
              minH={0}
            >
              <Flex align="center" justify="space-between" mb={4} pb={2.5} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
                <Heading
                  as="h3"
                  fontSize="11px"
                  fontFamily="mono"
                  fontWeight="700"
                  textTransform="uppercase"
                  letterSpacing="0.1em"
                  color={swissFgMuted}
                >
                  02 / VIAS CADASTRADAS
                </Heading>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2} mb={4} flexShrink={0}>
                <chakra.form
                  onSubmit={handleBusca}
                  position="relative"
                  flex="1"
                  display="flex"
                  alignItems="center"
                  gap={2}
                >
                  <Box position="relative" flex="1">
                    <Box
                      position="absolute"
                      left={3}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color={swissFgMuted}
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={14} height={14} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      pl={9}
                      pr={8}
                      h="36px"
                      fontSize="xs"
                      bg={swissSurface}
                      borderColor={swissBorder}
                      rounded="sm"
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
                        onClick={limparBusca}
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        rounded="sm"
                        color={swissFgMuted}
                        cursor="pointer"
                        _hover={{ color: swissFgPrimary }}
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
                    _hover={{ bg: swissInkHover }}
                    color="white"
                    rounded="sm"
                    cursor="pointer"
                    flexShrink={0}
                  >
                    <Icon icon="lucide:search" width={14} height={14} />
                  </IconButton>
                </chakra.form>

                {(() => {
                  const _col2 = createListCollection({ items: [{ value: "true", label: "Status: Ativos" }, { value: "false", label: "Status: Inativos" }, { value: "all", label: "Status: Todos" }] });
                  return (
                    <Select.Root collection={_col2} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} size="sm" w={{ base: 'full', sm: '155px' }} positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="36px" px={3} fontSize="xs" fontWeight="600" borderColor={swissBorder} bg={swissSurface} rounded="sm" color={swissFgSecondary} cursor="pointer">
                          <Select.ValueText placeholder="Selecione..." truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} maxH="240px" overflowY="auto">
                            {_col2.items.map((item) => (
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
                  <Flex p={8} direction="column" align="center" justify="center" gap={3} h="full">
                    <Spinner size="sm" color={swissAccent} />
                    <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
                      Carregando dados...
                    </Text>
                  </Flex>
                ) : viasAdministracao.length === 0 ? (
                  <Flex p={8} fontSize="xs" color={swissFgMuted} h="full" align="center" justify="center">
                    Nenhuma via de administração encontrada.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor={swissBorder}>
                    {viasAdministracao.map((via) => (
                      <Flex
                        key={via.id}
                        w="full"
                        px={4}
                        py={3}
                        align="center"
                        justify="space-between"
                        gap={3}
                        borderLeftWidth="2px"
                        borderLeftColor={viaEditando?.id === via.id ? swissAccent : 'transparent'}
                        bg={
                          viaEditando?.id === via.id
                            ? { base: 'brand.50', _dark: 'brand.900/30' }
                            : undefined
                        }
                        _hover={{ bg: swissSubtle }}
                        transition="background-color 0.15s"
                        opacity={!via.ativo ? 0.65 : 1}
                      >
                        <HStack gap={2.5} minW={0} flex="1">
                          <Text fontWeight="600" fontSize="sm" color={swissFgPrimary} truncate>
                            {via.nome}
                          </Text>
                          {!via.ativo && (
                            <Badge
                              fontSize="10px"
                              fontFamily="mono"
                              bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.12)' }}
                              color={{ base: 'rose.700', _dark: 'rose.300' }}
                              borderWidth="1px"
                              borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                              px={1.5}
                              py={0.5}
                              rounded="sm"
                              fontWeight="700"
                              flexShrink={0}
                              textTransform="uppercase"
                              letterSpacing="0.06em"
                            >
                              Inativo
                            </Badge>
                          )}
                        </HStack>

                        <HStack
                          gap={0.5}
                          bg={swissSubtle}
                          p={0.5}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          flexShrink={0}
                        >
                          <Can permission="via_administracao:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              onClick={() => handleEditarClick(via)}
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: swissAccent,
                                bg: swissSurface,
                              }}
                              rounded="xs"
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={via.ativo ? 'Desativar' : 'Ativar'}
                              title={via.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              onClick={() => setViaParaAlternarStatus(via)}
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: via.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: swissSurface,
                              }}
                              rounded="xs"
                            >
                              <Icon
                                icon={via.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                width={14}
                                height={14}
                              />
                            </IconButton>
                          </Can>
                          <Can permission="via_administracao:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir"
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              onClick={() => setViaParaExcluir(via)}
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: { base: 'rose.600', _dark: 'rose.400' },
                                bg: swissSurface,
                              }}
                              rounded="xs"
                            >
                              <Icon icon="lucide:trash-2" width={14} height={14} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Flex>
                    ))}
                  </Stack>
                )}
              </Box>

              {!loadingList && viasAdministracao.length > 0 && (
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
              * Campo obrigatório
            </Text>
            <HStack gap={2}>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                px={4}
                h="36px"
                fontSize="xs"
                fontWeight="600"
                color={swissFgSecondary}
                bg={swissSurface}
                borderColor={swissBorder}
                _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                rounded="sm"
                cursor="pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="via-administracao-form"
                disabled={loadingForm || !nome.trim()}
                px={5}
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
                _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
              >
                {loadingForm ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:check" width={14} height={14} />
                )}
                <Text as="span">{viaEditando ? 'Salvar alterações' : 'Cadastrar'}</Text>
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
        <ProtectedModal onClose={onClose} zIndex={zIndex} permission="via_administracao:pagina">
          {content}
          <ConfirmDeleteModal
            isOpen={!!viaParaExcluir}
            title="Excluir Via de Administração?"
            itemName={viaParaExcluir?.nome || ''}
            isLoading={isExcluindo}
            onClose={() => setViaParaExcluir(null)}
            onConfirm={confirmarExclusao}
          />
          <InfoModal
            isOpen={!!viaParaAlternarStatus}
            onClose={() => setViaParaAlternarStatus(null)}
            title={viaParaAlternarStatus?.ativo ? 'Desativar Via?' : 'Reativar Via?'}
            icon={
              viaParaAlternarStatus?.ativo ? (
                <Box color="red.500">
                  <Icon icon="lucide:alert-circle" width={48} height={48} />
                </Box>
              ) : (
                <Box color="green.500">
                  <Icon icon="lucide:refresh-cw" width={48} height={48} />
                </Box>
              )
            }
            confirmText={viaParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
            cancelText="Voltar"
            confirmButtonColor={viaParaAlternarStatus?.ativo ? 'red' : 'emerald'}
            onConfirm={confirmarAlteracaoStatus}
            isLoading={isAlterandoStatus}
          >
            <Text color="fg.secondary">
              Tem certeza que deseja {viaParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a via de administração{' '}
              <Text as="strong" color="fg.primary" textTransform="uppercase">
                {viaParaAlternarStatus?.nome}
              </Text>
              ?
            </Text>
          </InfoModal>
        </ProtectedModal>
      )}
    </>
  );
}
