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
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { Conselho } from '@/types/accounts/profissional';
import { conselhoService } from '@/services/conselhoService';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

interface ConselhoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  simpleMode?: boolean;
  zIndex?: number;
  onCreated?: (id: number) => void;
  paraEditar?: Conselho | null;
}

function extrairMensagemErro(error: unknown): string {
  const detail = (error as AxiosError<ErrorResponse>).response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((e) => e.msg).join(', ');
  if (typeof detail === 'string') return detail;
  return 'Erro inesperado.';
}

export function ConselhoFormModal({
  isOpen,
  onClose,
  onSuccess,
  simpleMode = false,
  zIndex = 60,
  onCreated,
  paraEditar,
}: ConselhoFormModalProps) {
  const [nome, setNome] = useState('');
  const [sigla, setSigla] = useState('');

  const [conselhos, setConselhos] = useState<Conselho[]>([]);
  const [buscaInput, setBuscaInput] = useState('');

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [erro, setErro] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const limit = 8;

  const [conselhoEditando, setConselhoEditando] = useState<Conselho | null>(null);
  const [conselhoParaExcluir, setConselhoParaExcluir] = useState<Conselho | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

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
      carregarConselhos(buscaInput, paginaAtual);
    }
  }, [isOpen, paginaAtual]);

  const resetarFormulario = () => {
    setConselhoEditando(null);
    setNome('');
    setSigla('');
    setErro('');
  };

  async function carregarConselhos(termo: string, pagina: number) {
    try {
      setLoadingList(true);
      const skip = (pagina - 1) * limit;
      const resposta = await conselhoService.listar(skip, limit, termo || undefined);
      setConselhos(resposta.dados);
      setTotalPaginas(resposta.total_paginas);
      setTotalRegistros(resposta.total);
    } catch {
      setErro('Não foi possível carregar a lista de conselhos.');
    } finally {
      setLoadingList(false);
    }
  }

  const handleEditarClick = (conselho: Conselho) => {
    setConselhoEditando(conselho);
    setNome(conselho.nome);
    setSigla(conselho.sigla);
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 3 || nome.trim().length > 100) {
      setErro('O nome deve ter entre 3 e 100 caracteres.');
      return;
    }
    if (sigla.trim().length < 2 || sigla.trim().length > 20) {
      setErro('A sigla deve ter entre 2 e 20 caracteres.');
      return;
    }

    setLoadingForm(true);

    try {
      const payload = { nome: nome.trim(), sigla: sigla.trim().toUpperCase() };

      if (conselhoEditando) {
        await conselhoService.update(conselhoEditando.id, payload);
        toast.success('Conselho atualizado com sucesso.');
      } else {
        const novo = await conselhoService.criar(payload);
        toast.success('Conselho cadastrado com sucesso.');
        if (simpleMode && onCreated) {
          onCreated(novo.id);
          resetarFormulario();
          onClose();
          return;
        }
      }

      resetarFormulario();
      await carregarConselhos(buscaInput, paginaAtual);
      onSuccess();
    } catch (error) {
      setErro(extrairMensagemErro(error));
    } finally {
      setLoadingForm(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!conselhoParaExcluir) return;

    setIsExcluindo(true);
    try {
      await conselhoService.deletar(conselhoParaExcluir.id);
      toast.success('Conselho excluído com sucesso!');
      setConselhoParaExcluir(null);
      await carregarConselhos(buscaInput, paginaAtual);
      onSuccess();
    } catch (error) {
      toast.error(extrairMensagemErro(error));
      setConselhoParaExcluir(null);
    } finally {
      setIsExcluindo(false);
    }
  };

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    carregarConselhos(buscaInput, 1);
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
                <Icon icon="clarity:employee-group-line" width={24} height={24} />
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
                      ? conselhoEditando
                        ? 'Editar Conselho'
                        : 'Conselhos Profissionais'
                      : 'Gerenciar Conselhos'}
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
                  Cadastre novos conselhos de classe ou edite os registros existentes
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

          {/* CORPO EM 2 COLUNAS */}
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
                    icon={conselhoEditando ? 'lucide:pencil' : 'lucide:plus'}
                    width={16}
                    height={16}
                  />
                </Flex>
                <Box>
                  <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                    {conselhoEditando ? '1. Editar Conselho' : '1. Novo Conselho'}
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    {conselhoEditando
                      ? `Editando ID #${conselhoEditando.id}`
                      : 'Informe nome e sigla oficial'}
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
                      Nome do Conselho{' '}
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
                        <Icon icon="lucide:building-2" width={16} height={16} />
                      </Flex>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                        placeholder="Ex.: Conselho Federal de Medicina"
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
                      Sigla Oficial{' '}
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
                        <Icon icon="lucide:badge-check" width={16} height={16} />
                      </Flex>
                      <Input
                        type="text"
                        value={sigla}
                        onChange={(e) => setSigla(e.target.value)}
                        required
                        placeholder="Ex.: CRM, COREN, CRF..."
                        w="full"
                        pl={10}
                        pr={3.5}
                        py={2.5}
                        h="auto"
                        fontSize="sm"
                        textTransform="uppercase"
                        fontFamily="mono"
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

                  <Stack gap={2.5} pt={2}>
                    <Can permission="permissao:pagina">
                      <Button
                        type="submit"
                        disabled={loadingForm || !nome.trim() || sigla.trim().length < 2}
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
                        ) : conselhoEditando ? (
                          <>
                            <Icon icon="lucide:check" width={16} height={16} /> Salvar Alterações
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={16} height={16} /> Cadastrar Conselho
                          </>
                        )}
                      </Button>
                    </Can>

                    {conselhoEditando && (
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
                    2. Conselhos Cadastrados
                  </Heading>
                  <Text fontSize="11px" color="fg.muted">
                    Pesquise ou selecione um conselho na lista abaixo
                  </Text>
                </Box>
              </Flex>

              <Box mb={4} flexShrink={0}>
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
                        placeholder="Buscar por nome ou sigla..."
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
                      Carregando conselhos...
                    </Text>
                  </Flex>
                ) : conselhos.length === 0 ? (
                  <Flex
                    p={8}
                    textAlign="center"
                    fontSize="xs"
                    color="fg.muted"
                    h="full"
                    align="center"
                    justify="center"
                  >
                    Nenhum conselho encontrado.
                  </Flex>
                ) : (
                  <Stack gap={0}>
                    {conselhos.map((conselho, index) => (
                      <Flex
                        key={conselho.id}
                        w="full"
                        px={4}
                        py={3}
                        justify="space-between"
                        align="center"
                        gap={3}
                        borderTopWidth={index === 0 ? '0' : '1px'}
                        borderColor="border.subtle"
                        bg={
                          conselhoEditando?.id === conselho.id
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
                            gap={2.5}
                            fontWeight="semibold"
                            fontSize="sm"
                            color="fg.primary"
                            minW={0}
                          >
                            <Badge
                              px={2}
                              py={0.5}
                              rounded="md"
                              fontSize="xs"
                              fontWeight="bold"
                              textTransform="uppercase"
                              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                              color={{ base: 'blue.600', _dark: 'blue.400' }}
                              flexShrink={0}
                            >
                              {conselho.sigla}
                            </Badge>
                            <Text truncate>{conselho.nome}</Text>
                          </Flex>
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
                              onClick={() => handleEditarClick(conselho)}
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
                              onClick={() => setConselhoParaExcluir(conselho)}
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
        isOpen={!!conselhoParaExcluir}
        title="Excluir Conselho?"
        itemName={conselhoParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setConselhoParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
    </ProtectedModal>
  );
}
