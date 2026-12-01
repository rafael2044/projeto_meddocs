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

  const content = (
    <Flex
      position="fixed"
      inset="0"
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      backdropFilter="blur(4px)"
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
        maxW={simpleMode ? 'md' : '5xl'}
        h={simpleMode ? 'auto' : '85vh'}
        maxH={simpleMode ? undefined : '860px'}
        overflow="hidden"
        direction="column"
      >
        {/* Cabeçalho */}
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
              <Icon icon="lucide:route" width={24} height={24} />
            </Flex>
            <Box>
              <HStack gap={2.5}>
                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                  {simpleMode
                    ? viaEditando
                      ? 'Editar Via de Administração'
                      : 'Nova Via de Administração'
                    : 'Vias de Administração'}
                </Heading>
                {!simpleMode && (
                  <Badge
                    display="inline-flex"
                    alignItems="center"
                    gap={1.5}
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    textTransform="none"
                  >
                    <Box w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                    {totalRegistros} {totalRegistros === 1 ? 'via' : 'vias'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {simpleMode
                  ? 'Preencha o nome da via de administração de medicamentos'
                  : 'Cadastro e listagem de vias de administração'}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            aria-label="Fechar"
            title="Fechar"
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="fg.muted"
            _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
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
            borderColor="border.subtle"
            bg="bg.surface"
            overflowY={simpleMode ? 'visible' : 'auto'}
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
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="fg.muted"
                  >
                    {viaEditando ? 'Editar Via' : 'Nova Via'}
                  </Heading>
                </HStack>
                {viaEditando && (
                  <Badge
                    fontSize="xs"
                    fontFamily="mono"
                    fontWeight="semibold"
                    px={2}
                    py={0.5}
                    rounded="md"
                    bg={{ base: 'blue.50', _dark: 'rgba(23, 37, 84, 0.4)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    textTransform="none"
                  >
                    #{viaEditando.id}
                  </Badge>
                )}
              </Flex>
            )}

            {erro && (
              <Flex
                mb={5}
                p={3.5}
                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(127, 29, 29, 0.5)' }}
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                align="center"
                gap={2.5}
              >
                <Box flexShrink={0}>
                  <Icon icon="lucide:alert-circle" width={16} height={16} />
                </Box>
                <Text>{erro}</Text>
              </Flex>
            )}

            <chakra.form id="via-administracao-form" onSubmit={handleSubmit}>
              <Stack gap={4}>
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Nome da Via de Administração <Text as="span" color="red.500">*</Text>
                  </Text>
                  <Box position="relative">
                    <Box
                      position="absolute"
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:route" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      autoFocus
                      required
                      maxLength={200}
                      placeholder="Ex: Oral, Intravenosa, Tópica..."
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      h="auto"
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                      }}
                    />
                  </Box>
                </Box>

                <chakra.label display="flex" alignItems="center" gap={3} fontSize="xs" fontWeight="semibold" color="fg.secondary" cursor="pointer">
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(habilitaDiluicao)} onCheckedChange={(details) => setHabilitaDiluicao(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Habilita diluição
                </chakra.label>

                <chakra.label display="flex" alignItems="center" gap={3} fontSize="xs" fontWeight="semibold" color="fg.secondary" cursor="pointer">
                  <Checkbox.Root colorPalette="brand" size="sm" as="span" checked={Boolean(aplicaBalanco)} onCheckedChange={(details) => setAplicaBalanco(Boolean(details.checked))}><Checkbox.HiddenInput /><Checkbox.Control cursor="pointer" /></Checkbox.Root>
                  Usar no balanço hídrico
                </chakra.label>

                {aplicaBalanco && (
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Classificação no balanço hídrico
                    </Text>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: "Selecione" }, { value: "GANHO", label: "Ganho (entrada)" }, { value: "PERDA", label: "Perda (saída)" }, { value: "AMBOS", label: "Ambos" }] });
                      return (
                        <Select.Root collection={_col1} value={[String((classificacaoBalanco) ?? '')]} onValueChange={(details) => setClassificacaoBalanco((details.value[0] ?? '') as ClassificacaoBalanco | '')} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger aria-required="true" rounded="xl" borderColor="border.subtle" bg="bg.surface" fontSize="sm" fontWeight="normal" color="fg.primary">
                              <Select.ValueText placeholder="Selecione" truncate />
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
                )}

                {!simpleMode && (
                  <Stack pt={3} gap={2.5}>
                    {viaEditando && (
                      <Button
                        type="button"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        w="full"
                        py={2.5}
                        px={4}
                        h="auto"
                        fontSize="xs"
                        fontWeight="semibold"
                        color="fg.secondary"
                        bg="bg.subtle"
                        _hover={{ bg: 'bg.muted' }}
                        rounded="xl"
                      >
                        Cancelar Edição
                      </Button>
                    )}
                    <Button
                      type="submit"
                      disabled={loadingForm || !nome.trim()}
                      w="full"
                      py={2.5}
                      px={4}
                      h="auto"
                      rounded="xl"
                      fontWeight="semibold"
                      fontSize="sm"
                      shadow="md"
                      bg="blue.600"
                      _hover={{ bg: 'blue.700' }}
                      color="white"
                    >
                      <HStack gap={2}>
                        {loadingForm ? (
                          <Spinner size="xs" color="white" />
                        ) : viaEditando ? (
                          <>
                            <Icon icon="lucide:check" width={16} height={16} />
                            <Text>Salvar Alterações</Text>
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={16} height={16} />
                            <Text>Cadastrar Via</Text>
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
              bg="bg.subtle"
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
                  <Heading
                    as="h3"
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    letterSpacing="wider"
                    color="fg.muted"
                  >
                    Vias Cadastradas
                  </Heading>
                </HStack>
              </Flex>

              <Flex direction={{ base: 'column', sm: 'row' }} gap={2.5} mb={4} flexShrink={0}>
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
                      left={3.5}
                      top="50%"
                      transform="translateY(-50%)"
                      pointerEvents="none"
                      color="fg.muted"
                      zIndex={1}
                    >
                      <Icon icon="lucide:search" width={16} height={16} />
                    </Box>
                    <Input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={buscaInput}
                      onChange={(e) => setBuscaInput(e.target.value)}
                      pl={9}
                      pr={8}
                      py={2}
                      h="auto"
                      fontSize="sm"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      rounded="xl"
                      color="fg.primary"
                      _placeholder={{ color: 'fg.muted' }}
                      _focus={{
                        borderColor: 'blue.500',
                        boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                      }}
                    />
                    {buscaInput && (
                      <IconButton
                        type="button"
                        aria-label="Limpar busca"
                        variant="ghost"
                        size="xs"
                        onClick={limparBusca}
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        _hover={{ color: 'fg.primary' }}
                      >
                        <Icon icon="lucide:x" width={14} height={14} />
                      </IconButton>
                    )}
                  </Box>
                  <IconButton
                    type="submit"
                    aria-label="Buscar"
                    size="sm"
                    bg={{ base: '#0f172a', _dark: '#1e293b' }}
                    _hover={{ bg: { base: '#1e293b', _dark: '#334155' } }}
                    color="white"
                    rounded="xl"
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
                    }} size="sm" w="auto" minW="140px" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger fontSize="xs" fontWeight="semibold" borderColor="border.subtle" bg="bg.surface" rounded="xl" color="fg.primary" cursor="pointer">
                          <Select.ValueText placeholder='Selecione...' truncate />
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
                  <Flex p={8} direction="column" align="center" justify="center" gap={3} h="full">
                    <Spinner size="md" color="blue.500" />
                    <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                      Carregando dados...
                    </Text>
                  </Flex>
                ) : viasAdministracao.length === 0 ? (
                  <Flex p={8} fontSize="xs" color="fg.muted" h="full" align="center" justify="center">
                    Nenhuma via de administração encontrada.
                  </Flex>
                ) : (
                  <Stack gap={0} divideY="1px" divideColor="border.subtle">
                    {viasAdministracao.map((via) => (
                      <Flex
                        key={via.id}
                        w="full"
                        px={4}
                        py={3.5}
                        align="center"
                        justify="space-between"
                        gap={3}
                        bg={
                          viaEditando?.id === via.id
                            ? { base: 'rgba(239, 246, 255, 0.6)', _dark: 'rgba(30, 58, 138, 0.2)' }
                            : undefined
                        }
                        _hover={{ bg: { base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                        transition="background-color 0.15s"
                        opacity={!via.ativo ? 0.6 : 1}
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
                            <Icon icon="lucide:route" width={16} height={16} />
                          </Flex>
                          <HStack gap={2} minW={0}>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary" truncate>
                              {via.nome}
                            </Text>
                            {!via.ativo && (
                              <Badge
                                fontSize="2xs"
                                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.4)' }}
                                color={{ base: 'red.600', _dark: 'red.400' }}
                                borderWidth="1px"
                                borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                                px={1.5}
                                py={0.5}
                                rounded="full"
                                fontWeight="semibold"
                                flexShrink={0}
                                textTransform="none"
                              >
                                Inativo
                              </Badge>
                            )}
                          </HStack>
                        </HStack>

                        <HStack
                          gap={1}
                          bg="bg.subtle"
                          p={1}
                          rounded="xl"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          flexShrink={0}
                        >
                          <Can permission="via_administracao:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar"
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              onClick={() => handleEditarClick(via)}
                              color="fg.muted"
                              _hover={{
                                color: { base: 'blue.600', _dark: 'blue.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={via.ativo ? 'Desativar' : 'Ativar'}
                              title={via.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              onClick={() => setViaParaAlternarStatus(via)}
                              color="fg.muted"
                              _hover={{
                                color: via.ativo
                                  ? { base: 'orange.600', _dark: 'orange.400' }
                                  : { base: 'green.600', _dark: 'green.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon
                                icon={via.ativo ? 'lucide:power-off' : 'lucide:refresh-cw'}
                                width={16}
                                height={16}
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
                              onClick={() => setViaParaExcluir(via)}
                              color="fg.muted"
                              _hover={{
                                color: { base: 'red.600', _dark: 'red.400' },
                                bg: 'bg.surface',
                              }}
                              rounded="lg"
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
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
            py={4}
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            justify="flex-end"
            align="center"
            gap={2.5}
          >
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              px={4}
              py={2}
              h="auto"
              fontSize="sm"
              fontWeight="medium"
              color="fg.secondary"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
              rounded="xl"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="via-administracao-form"
              disabled={loadingForm || !nome.trim()}
              px={5}
              py={2.5}
              h="auto"
              bg="blue.600"
              _hover={{ bg: 'blue.700' }}
              color="white"
              rounded="xl"
              fontWeight="semibold"
              fontSize="sm"
              shadow="md"
            >
              <HStack gap={2}>
                {loadingForm ? (
                  <Spinner size="xs" color="white" />
                ) : (
                  <Icon icon="lucide:check" width={16} height={16} />
                )}
                <Text>{viaEditando ? 'Salvar Alterações' : 'Cadastrar'}</Text>
              </HStack>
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
