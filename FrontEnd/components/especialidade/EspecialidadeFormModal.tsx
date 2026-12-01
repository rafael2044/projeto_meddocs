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

  return (
    <ProtectedModal onClose={onClose} zIndex={zIndex} permission="permissao:pagina">
      <Flex
        position="fixed"
        inset={0}
        align="center"
        justify="center"
        bg="rgba(2, 6, 23, 0.6)"
        backdropFilter="blur(4px)"
        p={4}
        style={{ zIndex }}
      >
        <Flex
          direction="column"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW="5xl"
          overflow="hidden"
          h="85vh"
          maxH="860px"
        >
          {/* CABEÇALHO */}
          <Flex
            px={6}
            py={4}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
            justify="space-between"
            align="center"
            flexShrink={0}
          >
            <Flex align="center" gap={3.5}>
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
                <Icon
                  icon="material-symbols:medical-information-outline-rounded"
                  width={24}
                  height={24}
                />
              </Flex>
              <Box>
                <HStack gap={2}>
                  <Heading
                    as="h2"
                    fontSize="lg"
                    fontWeight="bold"
                    color="fg.primary"
                    lineHeight="tight"
                  >
                    {simpleMode
                      ? especialidadeEditando
                        ? 'Editar Especialidade'
                        : 'Especialidades'
                      : 'Gerenciar Especialidades'}
                  </Heading>
                  <Badge
                    px={2}
                    py={0.5}
                    rounded="md"
                    fontSize="11px"
                    fontWeight="semibold"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    textTransform="none"
                  >
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                </HStack>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Cadastre novas especialidades ou edite as existentes na lista ao lado
                </Text>
              </Box>
            </Flex>
            <IconButton
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              variant="ghost"
              p={2}
              minW="auto"
              h="auto"
              color="fg.muted"
              _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
              rounded="xl"
            >
              <Icon icon="lucide:x" width={20} height={20} />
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
              borderColor="border.subtle"
              bg="bg.surface"
              overflowY="auto"
            >
              <Flex
                align="center"
                gap={2.5}
                pb={3}
                mb={5}
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Flex
                  w={7}
                  h={7}
                  rounded="lg"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  align="center"
                  justify="center"
                >
                  <Icon
                    icon={especialidadeEditando ? 'lucide:pencil' : 'lucide:plus'}
                    width={16}
                    height={16}
                  />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    {especialidadeEditando ? '1. Editar Especialidade' : '1. Nova Especialidade'}
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    {especialidadeEditando
                      ? `Editando ID #${especialidadeEditando.id}`
                      : 'Preencha os campos para adicionar'}
                  </Text>
                </Box>
              </Flex>

              {erro && (
                <Flex
                  mb={5}
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'rgba(76, 5, 25, 0.4)' }}
                  color={{ base: 'red.700', _dark: 'red.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'rgba(159, 18, 57, 0.6)' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  align="center"
                  gap={2.5}
                >
                  <Box color={{ base: 'red.600', _dark: 'red.400' }} flexShrink={0}>
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text as="span">{erro}</Text>
                </Flex>
              )}

              <form onSubmit={handleSubmit}>
                <Stack gap={4}>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Nome da Especialidade{' '}
                      <Text as="span" color="red.500">
                        *
                      </Text>
                    </Text>
                    <Box position="relative">
                      <Flex
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                      >
                        <Icon icon="lucide:stethoscope" width={16} height={16} />
                      </Flex>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                        placeholder="Ex.: Cardiologia, Pneumologia..."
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
                        _focus={{
                          borderColor: 'blue.500',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                        }}
                        outline="none"
                      />
                    </Box>
                  </Box>

                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Descrição{' '}
                      <Text as="span" color="fg.muted" fontWeight="normal">
                        (opcional)
                      </Text>
                    </Text>
                    <Textarea
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      rows={4}
                      placeholder="Detalhes sobre a especialidade..."
                      w="full"
                      px={3.5}
                      py={2.5}
                      fontSize="sm"
                      rounded="xl"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                      }}
                      outline="none"
                      resize="none"
                    />
                  </Box>

                  <Stack gap={2.5} pt={2}>
                    <Can permission="permissao:pagina">
                      <Button
                        type="submit"
                        disabled={loadingForm || !nome.trim()}
                        colorPalette="blue"
                        bg="blue.600"
                        _hover={{ bg: 'blue.700' }}
                        color="white"
                        w="full"
                        py={2.5}
                        h="auto"
                        rounded="xl"
                        fontWeight="semibold"
                        fontSize="xs"
                        shadow="lg"
                        gap={2}
                      >
                        {loadingForm ? (
                          <Spinner size="xs" color="white" />
                        ) : especialidadeEditando ? (
                          <>
                            <Icon icon="lucide:check" width={16} height={16} /> Salvar Alterações
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={16} height={16} /> Cadastrar
                            Especialidade
                          </>
                        )}
                      </Button>
                    </Can>

                    {especialidadeEditando && (
                      <Button
                        type="button"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        variant="subtle"
                        w="full"
                        py={2.5}
                        h="auto"
                        color="fg.secondary"
                        bg="bg.subtle"
                        _hover={{ bg: 'bg.muted' }}
                        fontWeight="semibold"
                        fontSize="xs"
                        rounded="xl"
                      >
                        Cancelar Edição
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </form>
            </Box>

            {/* COLUNA DIREITA: LISTAGEM */}
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.333%' }}
              p={6}
              bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.4)' }}
              minH={0}
            >
              <Flex
                align="center"
                gap={2.5}
                pb={3}
                mb={4}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                flexShrink={0}
              >
                <Flex
                  w={7}
                  h={7}
                  rounded="lg"
                  bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  align="center"
                  justify="center"
                >
                  <Icon icon="lucide:layers" width={16} height={16} />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    2. Especialidades Cadastradas
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Pesquise ou selecione um item para editar ou alterar status
                  </Text>
                </Box>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5} mb={4} flexShrink={0}>
                <Box flex={1}>
                  <form onSubmit={handleBusca}>
                    <Flex gap={2}>
                      <Box position="relative" flex={1}>
                        <Flex
                          position="absolute"
                          left={3.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          pointerEvents="none"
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
                          pl={10}
                          pr={3.5}
                          py={2}
                          h="auto"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          bg="bg.surface"
                          rounded="xl"
                          outline="none"
                          _focus={{
                            borderColor: 'blue.500',
                            boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                          }}
                          fontSize="xs"
                          color="fg.primary"
                        />
                      </Box>
                      <Button
                        type="submit"
                        px={3.5}
                        py={2}
                        h="auto"
                        bg={{ base: '#0f172a', _dark: '#1e293b' }}
                        color="white"
                        rounded="xl"
                        _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
                        fontSize="xs"
                        fontWeight="semibold"
                      >
                        Buscar
                      </Button>
                    </Flex>
                  </form>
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
                        <Select.Trigger px={3.5} py={2} h="auto" borderWidth="1px" borderColor="border.subtle" bg="bg.surface" rounded="xl" fontSize="xs" fontWeight="medium" color="fg.primary" cursor="pointer">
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
                flex={1}
                overflowY="auto"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                shadow="xs"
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
                    <Spinner size="md" color="blue.600" />
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      Carregando especialidades...
                    </Text>
                  </Flex>
                ) : especialidades.length === 0 ? (
                  <Flex
                    p={8}
                    textAlign="center"
                    fontSize="xs"
                    color="fg.muted"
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
                        py={3}
                        justify="space-between"
                        align="center"
                        gap={3}
                        borderTopWidth={index === 0 ? '0' : '1px'}
                        borderColor="border.subtle"
                        opacity={!esp.ativo ? 0.6 : 1}
                        bg={
                          especialidadeEditando?.id === esp.id
                            ? { base: 'rgba(239, 246, 255, 0.7)', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : 'transparent'
                        }
                        _hover={{
                          bg: {
                            base: 'rgba(239, 246, 255, 0.4)',
                            _dark: 'rgba(30, 41, 59, 0.5)',
                          },
                        }}
                      >
                        <Box flex={1} minW={0}>
                          <Flex
                            align="center"
                            gap={2}
                            fontWeight="semibold"
                            fontSize="sm"
                            color="fg.primary"
                            minW={0}
                          >
                            <Text truncate>{esp.nome}</Text>
                            {!esp.ativo && (
                              <Badge
                                fontSize="10px"
                                bg={{ base: 'red.100', _dark: 'rgba(127, 29, 29, 0.3)' }}
                                color={{ base: 'red.600', _dark: 'red.400' }}
                                px={2}
                                py={0.5}
                                rounded="full"
                                fontWeight="semibold"
                                textTransform="none"
                                flexShrink={0}
                              >
                                Inativo
                              </Badge>
                            )}
                          </Flex>
                          {esp.descricao && (
                            <Text fontSize="xs" color="fg.muted" mt={0.5} lineClamp={1}>
                              {esp.descricao}
                            </Text>
                          )}
                        </Box>

                        <HStack
                          gap={1}
                          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          flexShrink={0}
                        >
                          <Can permission="permissao:pagina">
                            <IconButton
                              type="button"
                              onClick={() => handleEditarClick(esp)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              minW="auto"
                              h="auto"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              title="Editar"
                              aria-label="Editar"
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                            <IconButton
                              type="button"
                              onClick={() => setEspecialidadeParaAlternarStatus(esp)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              minW="auto"
                              h="auto"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: esp.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'green.600', _dark: 'green.400' },
                                bg: 'bg.surface',
                              }}
                              title={esp.ativo ? 'Desativar' : 'Ativar'}
                              aria-label={esp.ativo ? 'Desativar' : 'Ativar'}
                            >
                              <Icon
                                icon={esp.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                width={14}
                                height={14}
                              />
                            </IconButton>
                            <IconButton
                              type="button"
                              onClick={() => setEspecialidadeParaExcluir(esp)}
                              variant="ghost"
                              size="xs"
                              p={1.5}
                              minW="auto"
                              h="auto"
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: { base: 'red.600', _dark: 'red.400' },
                                bg: 'bg.surface',
                              }}
                              title="Excluir"
                              aria-label="Excluir"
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
