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
  Textarea,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedModal } from '@/components/ProtectedModal';
import { Enfermaria, EnfermariaCreate, EnfermariaUpdate } from '@/types/internacao/enfermaria';
import { enfermariaService } from '@/services/enfermariaService';
import { Can } from '../Can';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';

interface EnfermariaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  enfermariaParaEditar?: Enfermaria | null;
  somenteFormulario?: boolean;
}

export function EnfermariaFormModal({
  isOpen,
  onClose,
  onSuccess,
  enfermariaParaEditar,
  somenteFormulario = false,
}: EnfermariaFormModalProps) {
  const modoPagina = somenteFormulario || enfermariaParaEditar !== undefined;

  // Estados do Formulário
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [enfermariaEditando, setEnfermariaEditando] = useState<Enfermaria | null>(null);

  // Estados de Listagem e Busca
  const [enfermarias, setEnfermarias] = useState<Enfermaria[]>([]);
  const [busca, setBusca] = useState('');
  const [buscaInput, setBuscaInput] = useState('');

  // Estados de Carregamento e Erro
  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');

  // Estados de Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 10;

  const [enfermariaParaExcluir, setEnfermariaParaExcluir] = useState<Enfermaria | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (modoPagina) {
        setEnfermariaEditando(enfermariaParaEditar ?? null);
        setNome(enfermariaParaEditar?.nome ?? '');
        setDescricao(enfermariaParaEditar?.descricao ?? '');
        setErro('');
      } else {
        carregarEnfermarias(buscaInput, paginaAtual);
      }
    } else {
      resetForm();
      setBusca('');
      setBuscaInput('');
      setPaginaAtual(1);
    }
  }, [isOpen, paginaAtual, modoPagina, enfermariaParaEditar]);

  async function carregarEnfermarias(nomeFiltro: string, pagina: number) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const resposta = await enfermariaService.listar(skip, limit, nomeFiltro || undefined);
      setEnfermarias(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch (error) {
      console.error(error);
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(
        'Não foi possível carregar a lista de enfermarias. ' +
          (axiosError.response?.data?.detail || axiosError.message)
      );
    } finally {
      setLoadingList(false);
    }
  }

  const resetForm = () => {
    setNome('');
    setDescricao('');
    setEnfermariaEditando(null);
    setErro('');
  };

  const iniciarEdicao = (enfermaria: Enfermaria) => {
    setEnfermariaEditando(enfermaria);
    setNome(enfermaria.nome);
    setDescricao(enfermaria.descricao || '');
    setErro('');
  };

  const handleExcluir = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir esta enfermaria?')) return;

    try {
      await enfermariaService.excluir(id);
      if (enfermarias.length === 1 && paginaAtual > 1) {
        setPaginaAtual(paginaAtual - 1);
      } else {
        carregarEnfermarias(buscaInput, paginaAtual);
      }
      toast.success('Enfermaria excluída com sucesso!');
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      toast.error('Erro ao excluir: ' + (axiosError.response?.data?.detail || axiosError.message));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (nome.length < 3 || nome.length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }

    setErro('');
    setLoadingForm(true);

    try {
      const payload: EnfermariaCreate = {
        nome,
        descricao: descricao || undefined,
      };

      if (enfermariaEditando) {
        const payloadUpdate: EnfermariaUpdate = {
          nome: nome || undefined,
          descricao: descricao || undefined,
        };
        await enfermariaService.atualizar(enfermariaEditando.id, payloadUpdate);
        toast.success('Enfermaria atualizada com sucesso.');
      } else {
        await enfermariaService.criar(payload);
        toast.success('Enfermaria cadastrada com sucesso.');
        setPaginaAtual(1);
      }

      resetForm();
      if (modoPagina) {
        onSuccess();
        onClose();
        return;
      }
      await carregarEnfermarias(buscaInput, paginaAtual === 1 ? 1 : paginaAtual);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      const mensagemAPI = axiosError.response?.data?.detail || 'Erro ao salvar a enfermaria.';
      setErro(mensagemAPI);
    } finally {
      setLoadingForm(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBusca(buscaInput);
    carregarEnfermarias(buscaInput, 1);
  };

  const limparBusca = () => {
    setBuscaInput('');
    setBusca('');
    setPaginaAtual(1);
    carregarEnfermarias('', 1);
  };

  const enfermariasFiltradas = enfermarias.filter(
    (enf) =>
      enf.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (enf.descricao && enf.descricao.toLowerCase().includes(busca.toLowerCase()))
  );

  if (!isOpen) return null;

  return (
    <ProtectedModal onClose={onClose} permission="enfermaria:ler">
      <Flex
        position="fixed"
        inset="0"
        zIndex={80}
        align="center"
        justify="center"
        bg="rgba(2, 6, 23, 0.6)"
        backdropFilter="blur(4px)"
        p={4}
      >
        <Flex
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="2xl"
          w="full"
          maxW={modoPagina ? 'md' : '4xl'}
          overflow="hidden"
          direction="column"
          maxH="90vh"
        >
          {/* Header */}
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
                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="material-symbols:meeting-room-outline-rounded" width={24} height={24} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary" lineHeight="tight">
                    {modoPagina
                      ? enfermariaEditando
                        ? 'Editar Enfermaria'
                        : 'Nova Enfermaria'
                      : 'Gestão de Enfermarias'}
                  </Heading>
                  {!modoPagina && !loadingList && (
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px={2}
                      py={0.5}
                      fontSize="xs"
                      fontWeight="semibold"
                    >
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Badge>
                  )}
                </Flex>
              </Box>
            </HStack>
            <IconButton
              type="button"
              aria-label="Fechar modal"
              onClick={onClose}
              variant="ghost"
              size="sm"
              rounded="xl"
              color="fg.muted"
              _hover={{ color: 'fg.primary', bg: 'bg.muted' }}
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          </Flex>

          <Flex direction={{ base: 'column', md: 'row' }} flex="1" overflow="hidden" minH={0}>
            {/* LADO ESQUERDO: Formulário */}
            <Box
              w={{ base: 'full', md: modoPagina ? 'full' : '41.6667%' }}
              p={6}
              overflowY="auto"
              borderBottomWidth={{ base: modoPagina ? '0' : '1px', md: '0' }}
              borderRightWidth={{ base: '0', md: modoPagina ? '0' : '1px' }}
              borderColor="border.subtle"
            >
              {!modoPagina && (
                <HStack gap={2} mb={5}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'blue.950' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                    {enfermariaEditando ? 'Editar Enfermaria' : 'Nova Enfermaria'}
                  </Heading>
                </HStack>
              )}

              {erro && (
                <HStack
                  mb={5}
                  p={3.5}
                  bg={{ base: 'red.50', _dark: 'red.950' }}
                  color={{ base: 'red.600', _dark: 'red.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'red.200', _dark: 'red.800' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  gap={2}
                >
                  <Box flexShrink={0} display="flex">
                    <Icon icon="lucide:alert-circle" width={16} height={16} />
                  </Box>
                  <Text>{erro}</Text>
                </HStack>
              )}

              <chakra.form onSubmit={handleSubmit}>
                <Stack gap={4}>
                  <Box>
                    <chakra.label
                      display="block"
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.secondary"
                      mb={1.5}
                    >
                      Nome da Enfermaria{' '}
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
                        display="flex"
                      >
                        <Icon icon="lucide:building-2" width={16} height={16} />
                      </Box>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                        placeholder="Ex: UTI Pediátrica"
                        pl={10}
                        pr={3.5}
                        h={10}
                        fontSize="sm"
                        rounded="xl"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        _focus={{ borderColor: 'blue.500' }}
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
                      rows={3}
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      placeholder="Detalhes sobre a enfermaria..."
                      px={3.5}
                      py={2.5}
                      fontSize="sm"
                      rounded="xl"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      resize="none"
                      _focus={{ borderColor: 'blue.500' }}
                    />
                  </Box>

                  <Stack gap={2.5} pt={2}>
                    <Can permission={enfermariaEditando ? 'enfermaria:atualizar' : 'enfermaria:criar'}>
                      <Button
                        type="submit"
                        disabled={loadingForm || !nome.trim()}
                        w="full"
                        h={10}
                        px={4}
                        rounded="xl"
                        fontWeight="semibold"
                        fontSize="xs"
                        bg="blue.600"
                        _hover={{ bg: 'blue.700' }}
                        color="white"
                      >
                        {loadingForm ? (
                          <Spinner size="xs" color="white" />
                        ) : enfermariaEditando ? (
                          <>
                            <Icon icon="lucide:check" width={16} height={16} />
                            Salvar Alterações
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={16} height={16} />
                            Cadastrar Enfermaria
                          </>
                        )}
                      </Button>
                    </Can>

                    {enfermariaEditando && !modoPagina && (
                      <Button
                        type="button"
                        onClick={resetForm}
                        w="full"
                        h={10}
                        px={4}
                        variant="subtle"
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
              </chakra.form>
            </Box>

            {/* LADO DIREITO: Listagem */}
            {!modoPagina && (
              <Flex
                w={{ base: 'full', md: '58.3333%' }}
                p={6}
                bg="bg.subtle"
                direction="column"
                h={{ base: '50vh', md: 'auto' }}
                minH={0}
              >
                <HStack gap={2} mb={4} flexShrink={0}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'blue.950' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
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
                    Enfermarias Cadastradas
                  </Heading>
                </HStack>

                <Box mb={4} flexShrink={0}>
                  <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2}>
                    <Box position="relative" flex="1">
                      <Box
                        position="absolute"
                        left={3.5}
                        top="50%"
                        transform="translateY(-50%)"
                        color="fg.muted"
                        pointerEvents="none"
                        zIndex={1}
                        display="flex"
                      >
                        <Icon icon="lucide:search" width={16} height={16} />
                      </Box>
                      <Input
                        type="text"
                        placeholder="Buscar enfermaria..."
                        value={buscaInput}
                        onChange={(e) => setBuscaInput(e.target.value)}
                        pl={10}
                        pr={8}
                        h={9}
                        fontSize="xs"
                        fontWeight="medium"
                        rounded="xl"
                        bg="bg.surface"
                        borderColor="border.subtle"
                        _focus={{ borderColor: 'blue.500' }}
                      />
                      {buscaInput && (
                        <IconButton
                          type="button"
                          aria-label="Limpar busca"
                          onClick={limparBusca}
                          variant="ghost"
                          size="xs"
                          position="absolute"
                          right={1.5}
                          top="50%"
                          transform="translateY(-50%)"
                          color="fg.muted"
                          _hover={{ color: 'fg.primary' }}
                        >
                          <Icon icon="lucide:x" width={14} height={14} />
                        </IconButton>
                      )}
                    </Box>
                    <Button
                      type="submit"
                      size="sm"
                      h={9}
                      px={3.5}
                      bg="blue.600"
                      _hover={{ bg: 'blue.700' }}
                      color="white"
                      fontSize="xs"
                      fontWeight="semibold"
                      rounded="xl"
                    >
                      Buscar
                    </Button>
                  </chakra.form>
                </Box>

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
                    <Flex p={8} textAlign="center" direction="column" align="center" justify="center" gap={2.5} h="full">
                      <Spinner size="md" color="blue.600" />
                      <Text fontSize="xs" fontWeight="medium" color="fg.muted">
                        Carregando enfermarias...
                      </Text>
                    </Flex>
                  ) : enfermarias.length === 0 ? (
                    <Box p={8} textAlign="center" fontSize="xs" fontWeight="medium" color="fg.muted">
                      Nenhuma enfermaria cadastrada.
                    </Box>
                  ) : enfermariasFiltradas.length === 0 ? (
                    <Box p={8} textAlign="center" fontSize="xs" fontWeight="medium" color="fg.muted">
                      Nenhum resultado encontrado para &ldquo;{busca}&rdquo;.
                    </Box>
                  ) : (
                    <chakra.ul listStyleType="none" m={0} p={0}>
                      {enfermariasFiltradas.map((enfermaria, index) => {
                        const selecionado = enfermariaEditando?.id === enfermaria.id;
                        return (
                          <chakra.li
                            key={enfermaria.id}
                            w="full"
                            px={4}
                            py={3}
                            textAlign="left"
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                            borderTopWidth={index === 0 ? '0' : '1px'}
                            borderColor="border.subtle"
                            bg={selecionado ? { base: 'blue.50', _dark: 'blue.950' } : 'transparent'}
                            _hover={{ bg: { base: 'blue.50/40', _dark: 'slate.800/50' } }}
                            transition="background 0.15s"
                          >
                            <HStack gap={3} flex="1" minW={0} pr={3}>
                              <Flex
                                w={8}
                                h={8}
                                rounded="lg"
                                bg={{ base: 'blue.100', _dark: 'blue.950' }}
                                color={{ base: 'blue.600', _dark: 'blue.400' }}
                                align="center"
                                justify="center"
                                flexShrink={0}
                              >
                                <Icon
                                  icon="material-symbols:meeting-room-outline-rounded"
                                  width={16}
                                  height={16}
                                />
                              </Flex>
                              <Box minW={0} flex="1">
                                <Text fontWeight="semibold" fontSize="sm" color="fg.primary" truncate>
                                  {enfermaria.nome}
                                </Text>
                                {enfermaria.descricao && (
                                  <Text fontSize="xs" color="fg.muted" mt={0.5} truncate>
                                    {enfermaria.descricao}
                                  </Text>
                                )}
                              </Box>
                            </HStack>
                            <HStack
                              display="inline-flex"
                              gap={1}
                              bg="bg.subtle"
                              p={1}
                              rounded="xl"
                              borderWidth="1px"
                              borderColor="border.subtle"
                              flexShrink={0}
                            >
                              <Can permission="enfermaria:atualizar">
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
                                    bg: 'bg.surface',
                                  }}
                                  onClick={() => iniciarEdicao(enfermaria)}
                                >
                                  <Icon icon="lucide:pencil" width={16} height={16} />
                                </IconButton>
                              </Can>
                              <Can permission="enfermaria:excluir">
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
                                    bg: 'bg.surface',
                                  }}
                                  onClick={() => handleExcluir(enfermaria.id)}
                                >
                                  <Icon icon="lucide:trash-2" width={16} height={16} />
                                </IconButton>
                              </Can>
                            </HStack>
                          </chakra.li>
                        );
                      })}
                    </chakra.ul>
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

        <ConfirmDeleteModal
          isOpen={!!enfermariaParaExcluir}
          title="Excluir Enfermaria?"
          itemName={enfermariaParaExcluir?.nome || ''}
          isLoading={isExcluindo}
          onClose={() => setEnfermariaParaExcluir(null)}
          onConfirm={() => handleExcluir(enfermariaParaExcluir?.id || 0)}
        />
      </Flex>
    </ProtectedModal>
  );
}
