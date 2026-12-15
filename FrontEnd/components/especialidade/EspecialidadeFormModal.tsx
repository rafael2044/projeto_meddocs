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
  Select,
  Portal,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { Especialidade } from '@/types/accounts/profissional';
import { especialidadeService } from '@/services/especialidadeService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface EspecialidadeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  zIndex?: number;
  onCreated?: (id: number) => void;
  paraEditar?: Especialidade | null;
}

function extrairMensagemErro(error: unknown): string {
  const detail = (error as AxiosError<ErrorResponse>).response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((e) => e.msg).join(', ');
  if (typeof detail === 'string') return detail;
  return 'Erro inesperado.';
}

export function EspecialidadeFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  zIndex = 60,
  onCreated,
  paraEditar,
}: EspecialidadeFormModalProps) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');

  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  const [especialidadeEditando, setEspecialidadeEditando] = useState<Especialidade | null>(null);
  const [especialidadeParaExcluir, setEspecialidadeParaExcluir] = useState<Especialidade | null>(
    null
  );
  const [isExcluindo, setIsExcluindo] = useState(false);
  const [especialidadeParaAlternarStatus, setEspecialidadeParaAlternarStatus] =
    useState<Especialidade | null>(null);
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
    if (isOpen) {
      carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo);
    }
  }, [isOpen, paginaAtual, filtroAtivo]);

  const resetarFormulario = () => {
    setEspecialidadeEditando(null);
    setNome('');
    setDescricao('');
    setErro('');
  };

  async function carregarEspecialidades(termo: string, pagina: number, ativo?: string) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const valorFiltro = ativo || filtroAtivo;
      const ativoBool = valorFiltro === 'all' ? undefined : valorFiltro === 'true';
      const resposta = await especialidadeService.listar(
        skip,
        limit,
        termo || undefined,
        ativoBool
      );
      setEspecialidades(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch {
      setErro('Não foi possível carregar a lista de especialidades.');
    } finally {
      setLoadingList(false);
    }
  }

  const handleEditarClick = (esp: Especialidade) => {
    setEspecialidadeEditando(esp);
    setNome(esp.nome);
    setDescricao(esp.descricao || '');
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 3 || nome.trim().length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }
    if (
      descricao &&
      descricao.trim().length > 0 &&
      (descricao.trim().length < 10 || descricao.trim().length > 500)
    ) {
      setErro('A descrição deve ter entre 10 e 500 caracteres.');
      return;
    }

    setLoadingForm(true);

    try {
      const payload = {
        nome: nome.trim(),
        descricao: descricao.trim() || undefined,
      };

      if (especialidadeEditando) {
        await especialidadeService.update(especialidadeEditando.id, payload);
        toast.success('Especialidade atualizada com sucesso.');
      } else {
        const nova = await especialidadeService.criar(payload);
        toast.success('Especialidade cadastrada com sucesso.');
        if (simpleMode && onCreated) {
          onCreated(nova.id);
          resetarFormulario();
          onClose();
          return;
        }
      }

      resetarFormulario();
      await carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      setErro(extrairMensagemErro(error));
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!especialidadeParaExcluir) return;

    setIsExcluindo(true);
    try {
      await especialidadeService.excluir(especialidadeParaExcluir.id);
      toast.success('Especialidade excluída com sucesso!');
      setEspecialidadeParaExcluir(null);
      await carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      toast.error(extrairMensagemErro(error));
      setEspecialidadeParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const confirmarAlteracaoStatus = async () => {
    if (!especialidadeParaAlternarStatus) return;
    setIsAlterandoStatus(true);
    try {
      const novoStatus = !especialidadeParaAlternarStatus.ativo;
      await especialidadeService.update(especialidadeParaAlternarStatus.id, {
        ativo: novoStatus,
      });
      toast.success(`Especialidade ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      setEspecialidadeParaAlternarStatus(null);
      await carregarEspecialidades(buscaInput, paginaAtual, filtroAtivo);
      onSuccess();
    } catch (error) {
      toast.error(extrairMensagemErro(error));
      setEspecialidadeParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarEspecialidades(buscaInput, 1, filtroAtivo);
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

  return (
    <ProtectedModal onClose={onClose} zIndex={zIndex} permission="permissao:pagina">
      <Flex
        position="fixed"
        inset={0}
        align="center"
        justify="center"
        bg="blackAlpha.600"
        backdropFilter="blur(2px)"
        p={4}
        style={{ zIndex }}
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
          maxW="5xl"
          overflow="hidden"
          h="85vh"
          maxH="860px"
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
              <HStack gap={2} mb={1}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.18em"
                  textTransform="uppercase"
                  color={swissAccent}
                >
                  ESPECIALIDADES CLÍNICAS • MEDDOCS
                </Text>
                <Badge
                  px={1.5}
                  py={0.5}
                  rounded="sm"
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  fontVariantNumeric="tabular-nums"
                  variant="subtle"
                  colorPalette="brand"
                >
                  {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                </Badge>
              </HStack>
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
                  ? especialidadeEditando
                    ? 'Editar Especialidade'
                    : 'Especialidades'
                  : 'Gerenciar Especialidades'}
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Cadastre novas especialidades ou edite as existentes na lista ao lado
              </Text>
            </Box>
            <IconButton
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              variant="ghost"
              size="xs"
              h="30px"
              w="30px"
              rounded="sm"
              color={swissFgMuted}
              cursor="pointer"
              _hover={{ color: swissFgPrimary, bg: swissSubtle }}
            >
              <Icon icon="lucide:x" width={16} height={16} />
            </IconButton>
          </Flex>

          {/* CORPO DIVIDIDO EM 2 COLUNAS */}
          <Flex direction={{ base: 'column', md: 'row' }} flex={1} overflow="hidden">
            {/* COLUNA ESQUERDA: FORMULÁRIO */}
            <Box
              w={{ base: 'full', md: '41.666%' }}
              p={6}
              borderBottomWidth={{ base: '1px', md: '0' }}
              borderRightWidth={{ md: '1px' }}
              borderColor={swissBorder}
              bg={swissSurface}
              overflowY="auto"
            >
              <Box pb={3} mb={5} borderBottomWidth="1px" borderColor={swissBorder}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={swissAccent}
                >
                  {especialidadeEditando ? '01 / EDITAR ESPECIALIDADE' : '01 / NOVA ESPECIALIDADE'}
                </Text>
                <Text fontSize="xs" color={swissFgMuted} mt={0.5} fontFamily={especialidadeEditando ? 'mono' : undefined} fontVariantNumeric="tabular-nums">
                  {especialidadeEditando
                    ? `Editando ID #${especialidadeEditando.id}`
                    : 'Preencha os campos para adicionar'}
                </Text>
              </Box>

              {erro && (
                <HStack
                  role="alert"
                  mb={5}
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
                  <Box color={{ base: 'rose.600', _dark: 'rose.400' }} flexShrink={0} display="inline-flex">
                    <Icon icon="lucide:alert-circle" width={15} height={15} />
                  </Box>
                  <Text as="span" fontWeight="medium">{erro}</Text>
                </HStack>
              )}

              <chakra.form onSubmit={handleSubmit}>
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
                      Nome da Especialidade <Box as="span" color={swissAccent}>*</Box>
                    </chakra.label>
                    <Box position="relative">
                      <Flex
                        position="absolute"
                        left={3}
                        top="50%"
                        transform="translateY(-50%)"
                        color={swissFgMuted}
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:stethoscope" width={14} height={14} />
                      </Flex>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                        placeholder="Ex.: Cardiologia, Pneumologia..."
                        w="full"
                        pl={9}
                        pr={3}
                        h="38px"
                        fontSize="sm"
                        rounded="sm"
                        borderWidth="1px"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        color={swissFgPrimary}
                        _placeholder={{ color: swissFgMuted }}
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                      />
                    </Box>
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
                      Descrição{' '}
                      <Box as="span" fontWeight="400" opacity={0.8}>
                        (opcional)
                      </Box>
                    </chakra.label>
                    <Textarea
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      rows={4}
                      placeholder="Detalhes sobre a especialidade..."
                      w="full"
                      px={3}
                      py={2.5}
                      fontSize="sm"
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      color={swissFgPrimary}
                      _placeholder={{ color: swissFgMuted }}
                      _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                      resize="none"
                    />
                  </Box>

                  <Stack gap={2} pt={2}>
                    <Can permission="permissao:pagina">
                      <Button
                        type="submit"
                        disabled={loadingForm || !nome.trim()}
                        bg={swissInk}
                        _hover={{ bg: swissInkHover }}
                        color="white"
                        w="full"
                        h="36px"
                        rounded="sm"
                        fontWeight="600"
                        letterSpacing="0.02em"
                        fontSize="xs"
                        gap={1.5}
                        cursor="pointer"
                      >
                        {loadingForm ? (
                          <Spinner size="xs" color="white" />
                        ) : especialidadeEditando ? (
                          <>
                            <Icon icon="lucide:check" width={14} height={14} /> Salvar alterações
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={14} height={14} /> Cadastrar especialidade
                          </>
                        )}
                      </Button>
                    </Can>

                    {especialidadeEditando && (
                      <Button
                        type="button"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        variant="outline"
                        w="full"
                        h="36px"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                        fontWeight="600"
                        fontSize="xs"
                        rounded="sm"
                        cursor="pointer"
                      >
                        Cancelar edição
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </chakra.form>
            </Box>

            {/* COLUNA DIREITA: LISTAGEM */}
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.333%' }}
              p={6}
              bg={swissSubtle}
              minH={0}
            >
              <Box pb={3} mb={4} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  textTransform="uppercase"
                  color={swissAccent}
                >
                  02 / ESPECIALIDADES CADASTRADAS
                </Text>
                <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                  Pesquise ou selecione um item para editar ou alterar status
                </Text>
              </Box>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2} mb={4} flexShrink={0}>
                <Box flex={1}>
                  <chakra.form onSubmit={handleBusca}>
                    <Flex gap={2}>
                      <Box position="relative" flex={1}>
                        <Flex
                          position="absolute"
                          left={3}
                          top="50%"
                          transform="translateY(-50%)"
                          color={swissFgMuted}
                          pointerEvents="none"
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
                          pl={9}
                          pr={3}
                          h="36px"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          bg={swissSurface}
                          rounded="sm"
                          _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                          fontSize="xs"
                          color={swissFgPrimary}
                        />
                      </Box>
                      <Button
                        type="submit"
                        px={4}
                        h="36px"
                        bg={swissInk}
                        _hover={{ bg: swissInkHover }}
                        color="white"
                        rounded="sm"
                        fontSize="xs"
                        fontWeight="600"
                        cursor="pointer"
                      >
                        Buscar
                      </Button>
                    </Flex>
                  </chakra.form>
                </Box>

                {(() => {
                  const _col1 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "all", label: "Todos" }] });
                  return (
                    <Select.Root collection={_col1} value={String((filtroAtivo) ?? '') !== '' ? [String(filtroAtivo)] : []} onValueChange={(details) => {
                      setFiltroAtivo((details.value[0] ?? ''));
                      setPaginaAtual(1);
                    }} w={{ base: 'full', sm: 32 }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger h="36px" px={3} borderWidth="1px" borderColor={swissBorder} bg={swissSurface} rounded="sm" fontSize="xs" fontWeight="500" color={swissFgPrimary} cursor="pointer">
                          <Select.ValueText placeholder='Selecione...' truncate />
                        </Select.Trigger>
                        <Select.IndicatorGroup>
                          <Select.Indicator />
                        </Select.IndicatorGroup>
                      </Select.Control>
                      <Portal>
                        <Select.Positioner zIndex={2000}>
                          <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="md" shadow="lg" p={1} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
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
                flex={1}
                overflowY="auto"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                rounded="sm"
              >
                {loadingList ? (
                  <Flex
                    p={8}
                    direction="column"
                    align="center"
                    justify="center"
                    gap={2.5}
                    h="full"
                    textAlign="center"
                  >
                    <Spinner size="md" color={swissAccent} />
                    <Text fontSize="xs" fontWeight="medium" color={swissFgMuted}>
                      Carregando especialidades...
                    </Text>
                  </Flex>
                ) : especialidades.length === 0 ? (
                  <Flex
                    p={8}
                    textAlign="center"
                    fontSize="xs"
                    color={swissFgMuted}
                    h="full"
                    align="center"
                    justify="center"
                  >
                    Nenhuma especialidade encontrada.
                  </Flex>
                ) : (
                  <Stack gap={0}>
                    {especialidades.map((esp, index) => (
                      <Flex
                        key={esp.id}
                        w="full"
                        px={4}
                        py={2.5}
                        justify="space-between"
                        align="center"
                        gap={3}
                        borderTopWidth={index === 0 ? '0' : '1px'}
                        borderColor={swissBorder}
                        opacity={!esp.ativo ? 0.65 : 1}
                        bg={
                          especialidadeEditando?.id === esp.id
                            ? { base: 'brand.50', _dark: 'brand.950/40' }
                            : 'transparent'
                        }
                        _hover={{ bg: swissSubtle }}
                      >
                        <Box flex={1} minW={0}>
                          <Flex
                            align="center"
                            gap={2}
                            fontWeight="600"
                            fontSize="sm"
                            color={swissFgPrimary}
                            minW={0}
                          >
                            <Text truncate>{esp.nome}</Text>
                            {!esp.ativo && (
                              <Badge
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                textTransform="uppercase"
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
                          </Flex>
                          {esp.descricao && (
                            <Text fontSize="xs" color={swissFgMuted} mt={0.5} lineClamp={1}>
                              {esp.descricao}
                            </Text>
                          )}
                        </Box>

                        <HStack
                          gap={0.5}
                          bg={swissSubtle}
                          p={0.5}
                          rounded="sm"
                          borderWidth="1px"
                          borderColor={swissBorder}
                          flexShrink={0}
                        >
                          <Can permission="permissao:pagina">
                            <IconButton
                              type="button"
                              onClick={() => handleEditarClick(esp)}
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              rounded="xs"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{ color: swissAccent, bg: swissSurface }}
                              title="Editar"
                              aria-label="Editar"
                            >
                              <Icon icon="lucide:pencil" width={13} height={13} />
                            </IconButton>
                            <IconButton
                              type="button"
                              onClick={() => setEspecialidadeParaAlternarStatus(esp)}
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              rounded="xs"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: esp.ativo
                                  ? { base: 'amber.600', _dark: 'amber.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: swissSurface,
                              }}
                              title={esp.ativo ? 'Desativar' : 'Ativar'}
                              aria-label={esp.ativo ? 'Desativar' : 'Ativar'}
                            >
                              <Icon
                                icon={esp.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                width={13}
                                height={13}
                              />
                            </IconButton>
                            <IconButton
                              type="button"
                              onClick={() => setEspecialidadeParaExcluir(esp)}
                              variant="ghost"
                              size="xs"
                              h="26px"
                              w="26px"
                              rounded="xs"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: { base: 'rose.600', _dark: 'rose.400' },
                                bg: swissSurface,
                              }}
                              title="Excluir"
                              aria-label="Excluir"
                            >
                              <Icon icon="lucide:trash-2" width={13} height={13} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Flex>
                    ))}
                  </Stack>
                )}
              </Box>

              {!loadingList && totalRegistros > 0 && (
                <Box mt={4} flexShrink={0}>
                  <Pagination
                    paginaAtual={paginaAtual}
                    totalPaginas={totalPaginas}
                    totalRegistros={totalRegistros}
                    onPageChange={setPaginaAtual}
                  />
                </Box>
              )}
            </Flex>
          </Flex>
        </Flex>
      </Flex>

      <ConfirmDeleteModal
        isOpen={!!especialidadeParaExcluir}
        title="Excluir Especialidade?"
        itemName={especialidadeParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setEspecialidadeParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      <InfoModal
        isOpen={!!especialidadeParaAlternarStatus}
        onClose={() => setEspecialidadeParaAlternarStatus(null)}
        title={
          especialidadeParaAlternarStatus?.ativo
            ? 'Desativar Especialidade?'
            : 'Reativar Especialidade?'
        }
        icon={
          especialidadeParaAlternarStatus?.ativo ? (
            <Box color="red.500">
              <Icon icon="lucide:alert-circle" width={48} height={48} />
            </Box>
          ) : (
            <Box color="green.500">
              <Icon icon="lucide:refresh-cw" width={48} height={48} />
            </Box>
          )
        }
        confirmText={
          especialidadeParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'
        }
        cancelText="Voltar"
        confirmButtonColor={especialidadeParaAlternarStatus?.ativo ? 'red' : 'emerald'}
        onConfirm={confirmarAlteracaoStatus}
        isLoading={isAlterandoStatus}
      >
        <Text color="fg.secondary">
          Tem certeza que deseja{' '}
          {especialidadeParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a especialidade{' '}
          <Text as="strong" color="fg.primary" textTransform="uppercase" fontWeight="bold">
            {especialidadeParaAlternarStatus?.nome}
          </Text>
          ?
        </Text>
      </InfoModal>
    </ProtectedModal>
  );
}
