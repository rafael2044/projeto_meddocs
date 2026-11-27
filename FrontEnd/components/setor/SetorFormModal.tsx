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
  NativeSelect,
  Spinner,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { setorService } from '@/services/setorService';
import { contaPagarService } from '@/services/contaPagarService';
import { Setor } from '@/types/estoque/estoque';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface SetorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  somenteFormulario?: boolean;
  setorParaEditar?: Setor | null;
  onCreated?: (id: number) => void;
  zIndex?: number;
}

export function SetorFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  somenteFormulario: somenteFormularioProp = false,
  setorParaEditar,
  onCreated,
  zIndex = 60,
}: SetorFormModalProps) {
  const modoPagina = somenteFormularioProp || setorParaEditar !== undefined;
  const somenteFormulario = simpleMode || modoPagina;

  // Estados do Formulário
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [centrosCusto, setCentrosCusto] = useState<
    Awaited<ReturnType<typeof setorService.listarCentrosCusto>>
  >([]);
  const [centroCustoId, setCentroCustoId] = useState<number | null>(null);
  const [nomeNovoCentro, setNomeNovoCentro] = useState<string | null>(null);
  const [criandoCentro, setCriandoCentro] = useState(false);
  const [centrosCarregados, setCentrosCarregados] = useState(false);

  // Estados da Listagem e Busca
  const [setores, setSetores] = useState<Setor[]>([]);
  const [buscaInput, setBuscaInput] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<string>('true');

  // Estados de Controle
  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 5;

  // Controle de Edição e Status
  const [setorEditando, setSetorEditando] = useState<Setor | null>(null);
  const [setorParaAlternarStatus, setSetorParaAlternarStatus] = useState<Setor | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  const resetarFormulario = () => {
    setSetorEditando(null);
    setNome('');
    setDescricao('');
    setCentroCustoId(null);
    setNomeNovoCentro(null);
    setErro('');
  };

  async function carregarSetores(termo: string, pagina: number) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const ativoParam = filtroAtivo === '' ? undefined : filtroAtivo === 'true';
      const resposta = await setorService.lists(skip, limit, termo || undefined, ativoParam);
      setSetores(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      setErro('Não foi possível carregar a lista de setores.');
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    if (isOpen && modoPagina) {
      setSetorEditando(setorParaEditar ?? null);
      setNome(setorParaEditar?.nome ?? '');
      setDescricao(setorParaEditar?.descricao ?? '');
      setCentroCustoId(setorParaEditar?.centro_custo_id ?? null);
      setNomeNovoCentro(null);
      setErro('');
    } else if (!isOpen) {
      resetarFormulario();
      setBuscaInput('');
      setErro('');
    }
  }, [isOpen, modoPagina, setorParaEditar]);

  useEffect(() => {
    if (!isOpen) return;
    let aberto = true;
    setCentrosCarregados(false);
    setorService
      .listarCentrosCusto()
      .then((centros) => {
        if (aberto) {
          setCentrosCusto(centros);
          setCentrosCarregados(true);
        }
      })
      .catch(() => {
        if (aberto) toast.error('Não foi possível carregar os centros de custo.');
      });
    return () => {
      aberto = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && !somenteFormulario) {
      carregarSetores(buscaInput, paginaAtual);
    }
  }, [isOpen, paginaAtual, filtroAtivo, somenteFormulario]);

  const handleEditarClick = (setor: Setor) => {
    setSetorEditando(setor);
    setNome(setor.nome);
    setDescricao(setor.descricao || '');
    setCentroCustoId(setor.centro_custo_id ?? null);
    setNomeNovoCentro(null);
    setErro('');
  };

  const centroSugerido = centrosCusto.find(
    (centro) =>
      centro.ativo &&
      centro.nome.trim().toLocaleLowerCase('pt-BR') ===
        (nomeNovoCentro ?? nome).trim().toLocaleLowerCase('pt-BR')
  );

  const criarCentro = async () => {
    if (!nomeNovoCentro?.trim() || criandoCentro) return;
    setCriandoCentro(true);
    try {
      const centro = await contaPagarService.createCostCenter(nomeNovoCentro.trim());
      setCentrosCusto((centros) => [...centros, centro]);
      setCentroCustoId(centro.id);
      setNomeNovoCentro(null);
      toast.success('Centro de custo criado. Salve o setor para confirmar o vínculo.');
    } catch (error) {
      toast.error(
        (error as AxiosError<ErrorResponse>).response?.data?.detail ||
          'Erro ao criar o centro de custo.'
      );
    } finally {
      setCriandoCentro(false);
    }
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
        centro_custo_id: centroCustoId,
      };

      if (setorEditando) {
        await setorService.update(setorEditando.id, payload);
        toast.success('O setor foi atualizado com sucesso.');
      } else {
        const novo = await setorService.create(payload);
        toast.success('O setor foi cadastrado com sucesso.');
        if (simpleMode && onCreated) {
          onCreated(novo.id);
          resetarFormulario();
          onClose();
          return;
        }
      }

      resetarFormulario();
      if (modoPagina) {
        onSuccess();
        onClose();
        return;
      }
      await carregarSetores(buscaInput, paginaAtual);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const mensagemAPI = axiosError.response?.data?.detail || 'Erro ao salvar o setor.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarAlteracaoStatus = async () => {
    if (!setorParaAlternarStatus) return;

    setIsAlterandoStatus(true);
    try {
      const novoStatus = !setorParaAlternarStatus.ativo;
      await setorService.update(setorParaAlternarStatus.id, { ativo: novoStatus });
      toast.success(`Setor ${novoStatus ? 'ativado' : 'desativado'} com sucesso!`);
      setSetorParaAlternarStatus(null);
      await carregarSetores(buscaInput, paginaAtual);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error(
        axiosError.response?.data?.detail || 'Não foi possível alterar o status do setor.'
      );
      setSetorParaAlternarStatus(null);
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarSetores(buscaInput, 1);
  };

  if (!isOpen) return null;

  const content = (
    <Flex
      position="fixed"
      inset={0}
      align="center"
      justify="center"
      bg="rgba(15, 23, 42, 0.6)"
      backdropFilter="blur(4px)"
      p={4}
      style={{ zIndex }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow="2xl"
        w="full"
        overflow="hidden"
        maxW={somenteFormulario ? 'md' : '5xl'}
        h={somenteFormulario ? 'auto' : '85vh'}
        maxH={somenteFormulario ? undefined : '900px'}
      >
        {/* Cabeçalho */}
        <Flex
          px={6}
          py={5}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
            <Flex
              p={2}
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              rounded="lg"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
            >
              <Icon icon="lucide:building-2" width={24} height={24} />
            </Flex>
            <Box>
              <Heading as="h2" fontSize="xl" fontWeight="bold" color="fg.primary">
                {somenteFormulario
                  ? setorEditando
                    ? 'Editar Setor'
                    : 'Novo Setor'
                  : 'Gestão de Setores'}
              </Heading>
              <Text
                fontSize="xs"
                color="fg.muted"
                textTransform="uppercase"
                fontWeight="black"
                letterSpacing="widest"
                mt={0.5}
              >
                {somenteFormulario ? 'Cadastro Rápido' : 'Cadastro e Listagem'}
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
            _hover={{ color: 'red.500' }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={24} height={24} />
          </IconButton>
        </Flex>

        {/* Corpo do Modal */}
        <Flex
          flex={1}
          overflow="hidden"
          direction={somenteFormulario ? 'column' : { base: 'column', md: 'row' }}
        >
          {/* Formulário */}
          <Flex
            direction="column"
            w={somenteFormulario ? 'full' : { base: 'full', md: '41.666%' }}
            p={6}
            maxH={somenteFormulario ? '75vh' : undefined}
            borderBottomWidth={somenteFormulario ? '0' : { base: '1px', md: '0' }}
            borderRightWidth={somenteFormulario ? '0' : { md: '1px' }}
            borderColor="border.subtle"
            bg="bg.surface"
            overflowY="auto"
          >
            {!somenteFormulario && (
              <HStack
                gap={2}
                mb={6}
                flexShrink={0}
                fontSize="10px"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="0.2em"
              >
                <Icon icon="lucide:pencil" width={12} height={12} />
                <Text as="h3">{setorEditando ? '1. Editar Setor' : '1. Novo Setor'}</Text>
              </HStack>
            )}

            {erro && (
              <Flex
                mb={6}
                p={4}
                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' }}
                color={{ base: 'red.600', _dark: 'red.400' }}
                borderWidth="1px"
                borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
                rounded="xl"
                fontSize="sm"
                fontWeight="bold"
                align="center"
                gap={2}
                flexShrink={0}
              >
                <Icon icon="lucide:x" width={16} height={16} />
                <Text as="span">{erro}</Text>
              </Flex>
            )}

            <form
              onSubmit={handleSubmit}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: somenteFormulario ? undefined : 1,
              }}
            >
              <Stack gap={6} flex={somenteFormulario ? undefined : 1}>
                <Box>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontWeight="black"
                    color="fg.muted"
                    textTransform="uppercase"
                    mb={1.5}
                    ml={1}
                  >
                    Nome do Setor *
                  </Text>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoFocus
                    required
                    placeholder="Ex: UTI, ENFERMARIA, RECEPÇÃO..."
                    w="full"
                    px={4}
                    py={2.5}
                    h="auto"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    rounded="xl"
                    outline="none"
                    _focus={{
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 25%, transparent)',
                    }}
                    fontWeight="medium"
                    fontSize="sm"
                    color="fg.primary"
                  />
                </Box>

                <Box>
                  <Text
                    as="label"
                    display="block"
                    fontSize="10px"
                    fontWeight="black"
                    color="fg.muted"
                    textTransform="uppercase"
                    mb={1.5}
                    ml={1}
                  >
                    Descrição
                  </Text>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Opcional: Detalhes ou localização do setor..."
                    rows={3}
                    w="full"
                    px={4}
                    py={2.5}
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    rounded="xl"
                    outline="none"
                    _focus={{
                      borderColor: 'blue.500',
                      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 25%, transparent)',
                    }}
                    fontWeight="medium"
                    fontSize="sm"
                    color="fg.primary"
                    resize="none"
                  />
                </Box>

                <Stack gap={2}>
                  <Box>
                    <Text
                      as="label"
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Centro de custo (opcional)
                    </Text>
                    <NativeSelect.Root size="sm" disabled={!centrosCarregados || criandoCentro}>
                      <NativeSelect.Field
                        value={centroCustoId ?? ''}
                        onChange={(e) =>
                          setCentroCustoId(e.target.value ? Number(e.target.value) : null)
                        }
                        w="full"
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        px={3}
                        py={2}
                        h="auto"
                        fontSize="sm"
                        color="fg.primary"
                      >
                        <option value="">Sem vínculo</option>
                        {centrosCusto
                          .filter((centro) => centro.ativo || centro.id === centroCustoId)
                          .map((centro) => (
                            <option key={centro.id} value={centro.id}>
                              {centro.nome}
                              {centro.ativo ? '' : ' (inativo)'}
                            </option>
                          ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>

                  {centrosCarregados && centroSugerido && centroSugerido.id !== centroCustoId && (
                    <Button
                      type="button"
                      variant="plain"
                      size="xs"
                      justifyContent="flex-start"
                      h="auto"
                      p={0}
                      disabled={criandoCentro}
                      fontSize="xs"
                      fontWeight="semibold"
                      color={{ base: 'blue.600', _dark: 'blue.400' }}
                      onClick={() => {
                        setCentroCustoId(centroSugerido.id);
                        setNomeNovoCentro(null);
                      }}
                    >
                      Usar {centroSugerido.nome}
                    </Button>
                  )}

                  <Can permission="conta_pagar:criar">
                    {centrosCarregados &&
                      (nomeNovoCentro === null ? (
                        <Button
                          type="button"
                          variant="plain"
                          size="xs"
                          justifyContent="flex-start"
                          h="auto"
                          p={0}
                          fontSize="xs"
                          fontWeight="semibold"
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          onClick={() => setNomeNovoCentro(nome.trim())}
                        >
                          Criar centro de custo
                        </Button>
                      ) : (
                        <Flex wrap="wrap" align="center" gap={2}>
                          <Input
                            aria-label="Nome do novo centro de custo"
                            value={nomeNovoCentro}
                            maxLength={100}
                            disabled={criandoCentro}
                            onChange={(e) => setNomeNovoCentro(e.target.value)}
                            placeholder="Nome do centro de custo"
                            w="full"
                            rounded="xl"
                            borderWidth="1px"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            px={3}
                            py={2}
                            h="auto"
                            fontSize="sm"
                            color="fg.primary"
                          />
                          <Button
                            type="button"
                            variant="plain"
                            size="xs"
                            h="auto"
                            p={0}
                            disabled={criandoCentro || !nomeNovoCentro.trim() || !!centroSugerido}
                            onClick={criarCentro}
                            fontSize="xs"
                            fontWeight="semibold"
                            color={{ base: 'blue.600', _dark: 'blue.400' }}
                          >
                            {criandoCentro ? 'Criando...' : 'Confirmar criação'}
                          </Button>
                          <Button
                            type="button"
                            variant="plain"
                            size="xs"
                            h="auto"
                            p={0}
                            disabled={criandoCentro}
                            onClick={() => setNomeNovoCentro(null)}
                            fontSize="xs"
                            fontWeight="semibold"
                            color="fg.secondary"
                          >
                            Cancelar criação
                          </Button>
                        </Flex>
                      ))}
                  </Can>
                </Stack>

                <Flex
                  direction={somenteFormulario ? 'row' : 'column'}
                  gap={3}
                  pt={somenteFormulario ? 2 : 6}
                  mt={somenteFormulario ? undefined : 'auto'}
                  flexShrink={somenteFormulario ? undefined : 0}
                >
                  {somenteFormulario ? (
                    <Button
                      type="button"
                      onClick={onClose}
                      variant="ghost"
                      flex={1}
                      px={4}
                      py={2.5}
                      h="auto"
                      color="fg.secondary"
                      fontWeight="black"
                      fontSize="10px"
                      textTransform="uppercase"
                      letterSpacing="widest"
                      _hover={{ bg: 'bg.subtle' }}
                      rounded="xl"
                    >
                      Cancelar
                    </Button>
                  ) : (
                    setorEditando && (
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
                        fontWeight="black"
                        fontSize="10px"
                        textTransform="uppercase"
                        letterSpacing="widest"
                        rounded="xl"
                      >
                        Cancelar Edição
                      </Button>
                    )
                  )}

                  <Button
                    type="submit"
                    disabled={loadingForm || criandoCentro || nomeNovoCentro !== null || !nome.trim()}
                    flex={somenteFormulario ? 1 : undefined}
                    w={somenteFormulario ? undefined : 'full'}
                    py={2.5}
                    h="auto"
                    rounded="xl"
                    fontWeight="black"
                    fontSize="10px"
                    textTransform="uppercase"
                    letterSpacing="0.2em"
                    shadow="lg"
                    colorPalette="blue"
                    bg="blue.600"
                    _hover={{ bg: 'blue.700' }}
                    color="white"
                    gap={2}
                  >
                    {loadingForm ? (
                      <Spinner size="xs" color="white" />
                    ) : setorEditando ? (
                      <>
                        <Icon icon="lucide:check" width={16} height={16} /> Atualizar
                      </>
                    ) : (
                      <>
                        <Icon icon="lucide:plus" width={16} height={16} /> Cadastrar
                      </>
                    )}
                  </Button>
                </Flex>
              </Stack>
            </form>
          </Flex>

          {/* Listagem — apenas no modo completo */}
          {!somenteFormulario && (
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.333%' }}
              p={6}
              bg={{ base: 'bg.canvas', _dark: 'rgba(15, 23, 42, 0.3)' }}
              minH={0}
            >
              <HStack
                gap={2}
                mb={4}
                flexShrink={0}
                fontSize="10px"
                fontWeight="black"
                color="fg.muted"
                textTransform="uppercase"
                letterSpacing="0.2em"
              >
                <Icon icon="lucide:building-2" width={12} height={12} />
                <Text as="h3">2. Setores Cadastrados</Text>
              </HStack>

              <Flex gap={2} mb={6} flexShrink={0}>
                <Box flex={1}>
                  <form onSubmit={handleBusca}>
                    <Box position="relative">
                      <Input
                        type="text"
                        placeholder="Buscar por nome..."
                        value={buscaInput}
                        onChange={(e) => setBuscaInput(e.target.value)}
                        w="full"
                        pl={4}
                        pr={12}
                        py={2.5}
                        h="auto"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        bg="bg.surface"
                        rounded="xl"
                        outline="none"
                        _focus={{
                          borderColor: 'blue.500',
                          boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 25%, transparent)',
                        }}
                        fontSize="sm"
                        color="fg.primary"
                      />
                      <IconButton
                        type="submit"
                        aria-label="Buscar setores"
                        position="absolute"
                        right={2}
                        top="50%"
                        transform="translateY(-50%)"
                        p={1.5}
                        minW="auto"
                        h="auto"
                        bg={{ base: '#1e293b', _dark: '#334155' }}
                        color="white"
                        rounded="lg"
                        _hover={{ bg: '#0f172a' }}
                      >
                        <Icon icon="lucide:search" width={16} height={16} />
                      </IconButton>
                    </Box>
                  </form>
                </Box>

                <NativeSelect.Root w={32} size="sm">
                  <NativeSelect.Field
                    value={filtroAtivo}
                    onChange={(e) => setFiltroAtivo(e.target.value)}
                    px={4}
                    py={2.5}
                    h="auto"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.surface"
                    rounded="xl"
                    fontSize="10px"
                    fontWeight="black"
                    textTransform="uppercase"
                    letterSpacing="widest"
                    color="fg.secondary"
                    cursor="pointer"
                  >
                    <option value="true">Ativos</option>
                    <option value="false">Inativos</option>
                    <option value="">Todos</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Flex>

              <Box
                flex={1}
                overflowY="auto"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                shadow="sm"
              >
                {loadingList ? (
                  <Flex
                    p={8}
                    direction="column"
                    align="center"
                    justify="center"
                    gap={3}
                    h="full"
                    textAlign="center"
                  >
                    <Spinner size="md" color="blue.600" />
                    <Text
                      fontSize="10px"
                      fontWeight="black"
                      color="fg.muted"
                      textTransform="uppercase"
                      letterSpacing="widest"
                    >
                      Carregando dados...
                    </Text>
                  </Flex>
                ) : setores.length === 0 ? (
                  <Flex
                    p={8}
                    textAlign="center"
                    fontSize="10px"
                    fontWeight="black"
                    color="fg.muted"
                    textTransform="uppercase"
                    letterSpacing="widest"
                    h="full"
                    align="center"
                    justify="center"
                  >
                    Nenhum setor encontrado.
                  </Flex>
                ) : (
                  <Stack gap={0}>
                    {setores.map((setor, index) => (
                      <Flex
                        key={setor.id}
                        w="full"
                        p={4}
                        justify="space-between"
                        align="center"
                        gap={4}
                        borderTopWidth={index === 0 ? '0' : '1px'}
                        borderColor="border.subtle"
                        opacity={!setor.ativo ? 0.6 : 1}
                        bg={
                          setorEditando?.id === setor.id
                            ? { base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 58, 138, 0.1)' }
                            : 'transparent'
                        }
                        _hover={{ bg: 'bg.subtle' }}
                      >
                        <Box flex={1} minW={0}>
                          <Flex align="center" gap={2}>
                            <Text
                              fontWeight="bold"
                              fontSize="sm"
                              color="fg.primary"
                              textTransform="uppercase"
                              truncate
                            >
                              {setor.nome}
                            </Text>
                            {!setor.ativo && (
                              <Badge
                                bg="red.100"
                                color="red.700"
                                fontSize="8px"
                                fontWeight="black"
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                letterSpacing="tighter"
                                textTransform="uppercase"
                                flexShrink={0}
                              >
                                Inativo
                              </Badge>
                            )}
                          </Flex>
                          <Text fontSize="10px" color="fg.muted" fontWeight="medium" truncate mt={0.5}>
                            {setor.descricao || 'Sem descrição'}
                          </Text>
                        </Box>

                        <HStack gap={1} flexShrink={0}>
                          <Can permission="setor:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => handleEditarClick(setor)}
                              variant="ghost"
                              size="xs"
                              p={2}
                              minW="auto"
                              h="auto"
                              color="fg.muted"
                              _hover={{
                                color: 'blue.600',
                                bg: { base: 'blue.50', _dark: 'bg.subtle' },
                              }}
                              rounded="lg"
                              title="Editar"
                              aria-label="Editar"
                            >
                              <Icon icon="lucide:pencil" width={16} height={16} />
                            </IconButton>
                          </Can>
                          <Can permission="setor:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => setSetorParaAlternarStatus(setor)}
                              variant="ghost"
                              size="xs"
                              p={2}
                              minW="auto"
                              h="auto"
                              color="fg.muted"
                              _hover={{
                                color: setor.ativo ? 'red.600' : 'green.600',
                                bg: setor.ativo
                                  ? { base: 'red.50', _dark: 'bg.subtle' }
                                  : { base: 'green.50', _dark: 'bg.subtle' },
                              }}
                              rounded="lg"
                              title={setor.ativo ? 'Desativar' : 'Ativar'}
                              aria-label={setor.ativo ? 'Desativar' : 'Ativar'}
                            >
                              {setor.ativo ? (
                                <Icon icon="lucide:trash-2" width={16} height={16} />
                              ) : (
                                <Icon icon="lucide:refresh-cw" width={16} height={16} />
                              )}
                            </IconButton>
                          </Can>
                        </HStack>
                      </Flex>
                    ))}
                  </Stack>
                )}
              </Box>

              <Flex mt={4} justify="flex-end" flexShrink={0}>
                {!loadingList && !erro && (
                  <Pagination
                    paginaAtual={paginaAtual}
                    totalPaginas={totalPaginas}
                    totalRegistros={totalRegistros}
                    onPageChange={setPaginaAtual}
                  />
                )}
              </Flex>
            </Flex>
          )}
        </Flex>
      </Flex>
    </Flex>
  );

  return (
    <>
      {somenteFormulario ? (
        content
      ) : (
        <ProtectedModal onClose={onClose} zIndex={zIndex} permission="setor:ler">
          {content}
          <InfoModal
            isOpen={!!setorParaAlternarStatus}
            onClose={() => setSetorParaAlternarStatus(null)}
            title={setorParaAlternarStatus?.ativo ? 'Desativar Setor?' : 'Reativar Setor?'}
            icon={
              setorParaAlternarStatus?.ativo ? (
                <Box color="red.500">
                  <Icon icon="lucide:alert-circle" width={48} height={48} />
                </Box>
              ) : (
                <Box color="green.500">
                  <Icon icon="lucide:refresh-cw" width={48} height={48} />
                </Box>
              )
            }
            confirmText={setorParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
            cancelText="Voltar"
            confirmButtonColor={setorParaAlternarStatus?.ativo ? 'red' : 'emerald'}
            onConfirm={confirmarAlteracaoStatus}
            isLoading={isAlterandoStatus}
          >
            <Stack gap={4} textAlign={{ base: 'center', sm: 'left' }}>
              <Text color="fg.secondary">
                Tem certeza que deseja {setorParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o
                setor{' '}
                <Text as="strong" color="fg.primary" textTransform="uppercase" fontWeight="bold">
                  {setorParaAlternarStatus?.nome}
                </Text>
                ?
              </Text>
              {setorParaAlternarStatus?.ativo && (
                <Text
                  fontSize="sm"
                  fontWeight="medium"
                  color={{ base: 'orange.600', _dark: 'orange.400' }}
                  bg={{ base: 'orange.50', _dark: 'rgba(120, 53, 15, 0.2)' }}
                  p={3}
                  rounded="lg"
                  borderWidth="1px"
                  borderColor={{ base: 'orange.200', _dark: 'rgba(146, 64, 14, 0.5)' }}
                >
                  Setores desativados não poderão ser selecionados para novas saídas de estoque.
                </Text>
              )}
            </Stack>
          </InfoModal>
        </ProtectedModal>
      )}
    </>
  );
}
