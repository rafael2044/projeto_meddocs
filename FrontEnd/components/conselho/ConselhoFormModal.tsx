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
  chakra,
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
                  CONSELHOS DE CLASSE • MEDDOCS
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
                  ? conselhoEditando
                    ? 'Editar Conselho'
                    : 'Conselhos Profissionais'
                  : 'Gerenciar Conselhos'}
              </Heading>
              <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                Cadastre novos conselhos de classe ou edite os registros existentes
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

          {/* CORPO EM 2 COLUNAS */}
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
                  {conselhoEditando ? '01 / EDITAR CONSELHO' : '01 / NOVO CONSELHO'}
                </Text>
                <Text fontSize="xs" color={swissFgMuted} mt={0.5} fontFamily={conselhoEditando ? 'mono' : undefined} fontVariantNumeric="tabular-nums">
                  {conselhoEditando
                    ? `Editando ID #${conselhoEditando.id}`
                    : 'Informe nome e sigla oficial'}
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
                      Nome do Conselho <Box as="span" color={swissAccent}>*</Box>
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
                        <Icon icon="lucide:building-2" width={14} height={14} />
                      </Flex>
                      <Input
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                        placeholder="Ex.: Conselho Federal de Medicina"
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
                      Sigla Oficial <Box as="span" color={swissAccent}>*</Box>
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
                        <Icon icon="lucide:badge-check" width={14} height={14} />
                      </Flex>
                      <Input
                        type="text"
                        value={sigla}
                        onChange={(e) => setSigla(e.target.value)}
                        required
                        placeholder="Ex.: CRM, COREN, CRF..."
                        w="full"
                        pl={9}
                        pr={3}
                        h="38px"
                        fontSize="sm"
                        textTransform="uppercase"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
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

                  <Stack gap={2} pt={2}>
                    <Can permission="permissao:pagina">
                      <Button
                        type="submit"
                        disabled={loadingForm || !nome.trim() || sigla.trim().length < 2}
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
                        ) : conselhoEditando ? (
                          <>
                            <Icon icon="lucide:check" width={14} height={14} /> Salvar alterações
                          </>
                        ) : (
                          <>
                            <Icon icon="lucide:plus" width={14} height={14} /> Cadastrar conselho
                          </>
                        )}
                      </Button>
                    </Can>

                    {conselhoEditando && (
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
                  02 / CONSELHOS CADASTRADOS
                </Text>
                <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                  Pesquise ou selecione um conselho na lista abaixo
                </Text>
              </Box>

              <Box mb={4} flexShrink={0}>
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
                        placeholder="Buscar por nome ou sigla..."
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
                      Carregando conselhos...
                    </Text>
                  </Flex>
                ) : conselhos.length === 0 ? (
                  <Flex
                    p={8}
                    textAlign="center"
                    fontSize="xs"
                    color={swissFgMuted}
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
                        py={2.5}
                        justify="space-between"
                        align="center"
                        gap={3}
                        borderTopWidth={index === 0 ? '0' : '1px'}
                        borderColor={swissBorder}
                        bg={
                          conselhoEditando?.id === conselho.id
                            ? { base: 'brand.50', _dark: 'brand.950/40' }
                            : 'transparent'
                        }
                        _hover={{ bg: swissSubtle }}
                      >
                        <Box flex={1} minW={0}>
                          <Flex
                            align="center"
                            gap={2.5}
                            fontWeight="600"
                            fontSize="sm"
                            color={swissFgPrimary}
                            minW={0}
                          >
                            <Badge
                              px={2}
                              py={0.5}
                              rounded="sm"
                              fontSize="11px"
                              fontFamily="mono"
                              fontWeight="700"
                              textTransform="uppercase"
                              variant="subtle"
                              colorPalette="brand"
                              flexShrink={0}
                            >
                              {conselho.sigla}
                            </Badge>
                            <Text truncate>{conselho.nome}</Text>
                          </Flex>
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
                              onClick={() => handleEditarClick(conselho)}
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
                              onClick={() => setConselhoParaExcluir(conselho)}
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
