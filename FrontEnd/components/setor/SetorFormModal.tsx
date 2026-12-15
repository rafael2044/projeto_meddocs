'use client';

import { useState, useEffect, FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Checkbox,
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
import { InfoModal } from '@/components/InfoModal';
import { ProtectedModal } from '@/components/ProtectedModal';
import { setorService } from '@/services/setorService';
import { Setor } from '@/types/estoque/estoque';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { Icon } from '@iconify/react';

const filtroAtivoCollection = createListCollection({
  items: [
    { value: 'true', label: 'Ativos' },
    { value: 'false', label: 'Inativos' },
    { value: '', label: 'Todos' },
  ],
});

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
  const [isCentroDeCusto, setIsCentroDeCusto] = useState(false);
  const [possuiLeitos, setPossuiLeitos] = useState(false);
  const [capacidadeLeitos, setCapacidadeLeitos] = useState<string>('0');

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
    setIsCentroDeCusto(false);
    setPossuiLeitos(false);
    setCapacidadeLeitos('0');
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
      setIsCentroDeCusto(Boolean(setorParaEditar?.is_centro_de_custo));
      setPossuiLeitos(Boolean(setorParaEditar?.possui_leitos));
      setCapacidadeLeitos(String(setorParaEditar?.capacidade_leitos ?? 0));
      setErro('');
    } else if (!isOpen) {
      resetarFormulario();
      setBuscaInput('');
      setErro('');
    }
  }, [isOpen, modoPagina, setorParaEditar]);

  useEffect(() => {
    if (isOpen && !somenteFormulario) {
      carregarSetores(buscaInput, paginaAtual);
    }
  }, [isOpen, paginaAtual, filtroAtivo, somenteFormulario]);

  const handleEditarClick = (setor: Setor) => {
    setSetorEditando(setor);
    setNome(setor.nome);
    setDescricao(setor.descricao || '');
    setIsCentroDeCusto(Boolean(setor.is_centro_de_custo));
    setPossuiLeitos(Boolean(setor.possui_leitos));
    setCapacidadeLeitos(String(setor.capacidade_leitos ?? 0));
    setErro('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.length < 2 || nome.length > 100) {
      setErro('O nome deve ter entre 2 e 100 caracteres.');
      return;
    }

    const capNum = possuiLeitos ? Math.max(0, parseInt(capacidadeLeitos || '0', 10) || 0) : 0;

    setLoadingForm(true);

    try {
      const payload = {
        nome: nome.toUpperCase(),
        descricao: descricao || undefined,
        is_centro_de_custo: isCentroDeCusto,
        possui_leitos: possuiLeitos,
        capacidade_leitos: capNum,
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
        overflow="hidden"
        maxW={somenteFormulario ? 'md' : '5xl'}
        h={somenteFormulario ? 'auto' : '85vh'}
        maxH={somenteFormulario ? '90vh' : '900px'}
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
              {somenteFormulario ? 'ESTRUTURA ORGANIZACIONAL • CADASTRO' : 'ESTRUTURA ORGANIZACIONAL • MEDDOCS'}
            </Text>
            <Heading
              as="h2"
              fontSize="xl"
              fontWeight="700"
              letterSpacing="-0.025em"
              lineHeight="1.15"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              {somenteFormulario
                ? setorEditando
                  ? 'Editar Setor'
                  : 'Novo Setor'
                : 'Gestão de Setores'}
            </Heading>
            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
              {somenteFormulario
                ? 'Identificação do setor, centro de custo e capacidade de leitos'
                : 'Cadastro, edição e consulta de setores da instituição'}
            </Text>
          </Box>
          <IconButton
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            title="Fechar"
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

        {/* Corpo do Modal */}
        <Flex
          flex={1}
          overflow="hidden"
          minH={0}
          direction={somenteFormulario ? 'column' : { base: 'column', md: 'row' }}
        >
          {/* Formulário */}
          <Box
            flex={somenteFormulario ? 1 : undefined}
            w={somenteFormulario ? 'full' : { base: 'full', md: '41.666%' }}
            p={6}
            borderBottomWidth={somenteFormulario ? '0' : { base: '1px', md: '0' }}
            borderRightWidth={somenteFormulario ? '0' : { md: '1px' }}
            borderColor={swissBorder}
            bg={swissSurface}
            overflowY="auto"
          >
            {!somenteFormulario && (
              <HStack
                gap={2}
                mb={5}
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                color={swissAccent}
                textTransform="uppercase"
                letterSpacing="0.14em"
              >
                <Text as="h3">{setorEditando ? '01 / EDITAR SETOR' : '01 / NOVO SETOR'}</Text>
              </HStack>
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

            <chakra.form id="setor-form" onSubmit={handleSubmit}>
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
                    Nome do setor <Box as="span" color={swissAccent}>*</Box>
                  </chakra.label>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoFocus
                    required
                    placeholder="Ex: UTI, ENFERMARIA, RECEPÇÃO..."
                    w="full"
                    h="38px"
                    px={3}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    rounded="sm"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    fontSize="sm"
                    color={swissFgPrimary}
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
                    Descrição
                  </chakra.label>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Opcional: detalhes ou localização do setor..."
                    rows={3}
                    w="full"
                    px={3}
                    py={2.5}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    rounded="sm"
                    _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                    fontSize="sm"
                    color={swissFgPrimary}
                    resize="none"
                  />
                </Box>

                <Stack gap={3} p={4} rounded="sm" bg={swissSubtle} borderWidth="1px" borderColor={swissBorder}>
                  <chakra.label display="flex" alignItems="flex-start" gap={2.5} cursor="pointer">
                    <Checkbox.Root
                      colorPalette="brand"
                      size="sm"
                      as="span"
                      mt={0.5}
                      checked={Boolean(isCentroDeCusto)}
                      onCheckedChange={(details) => setIsCentroDeCusto(Boolean(details.checked))}
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control cursor="pointer" />
                    </Checkbox.Root>
                    <Box>
                      <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        É Centro de Custo (Financeiro)
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                        Habilita este setor em Contas a Pagar, Recorrências e Relatórios Financeiros.
                      </Text>
                    </Box>
                  </chakra.label>

                  <chakra.label display="flex" alignItems="flex-start" gap={2.5} cursor="pointer">
                    <Checkbox.Root
                      colorPalette="brand"
                      size="sm"
                      as="span"
                      mt={0.5}
                      checked={Boolean(possuiLeitos)}
                      onCheckedChange={(details) => {
                        const checked = Boolean(details.checked);
                        setPossuiLeitos(checked);
                        if (!checked) setCapacidadeLeitos('0');
                      }}
                    >
                      <Checkbox.HiddenInput />
                      <Checkbox.Control cursor="pointer" />
                    </Checkbox.Root>
                    <Box>
                      <Text fontSize="xs" fontWeight="600" color={swissFgPrimary}>
                        Possui Leitos (Unidade de Internação)
                      </Text>
                      <Text fontSize="11px" color={swissFgMuted} mt={0.5}>
                        Permite vincular Quartos / Enfermarias, Leitos e Internações a este setor.
                      </Text>
                    </Box>
                  </chakra.label>

                  {possuiLeitos && (
                    <Box pt={2} borderTopWidth="1px" borderColor={swissBorder}>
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
                        Capacidade máxima de leitos
                      </chakra.label>
                      <Input
                        type="number"
                        min={0}
                        value={capacidadeLeitos}
                        onChange={(e) => setCapacidadeLeitos(e.target.value)}
                        placeholder="0 (sem limite)"
                        w="full"
                        h="38px"
                        px={3}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        rounded="sm"
                        fontFamily="mono"
                        fontVariantNumeric="tabular-nums"
                        fontSize="sm"
                        color={swissFgPrimary}
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                      />
                      <Text fontSize="11px" color={swissFgMuted} mt={1}>
                        Informe a quantidade máxima de leitos permitida no setor (0 = sem limite).
                      </Text>
                    </Box>
                  )}
                </Stack>

                {!somenteFormulario && (
                  <Stack gap={2} pt={2}>
                    {setorEditando && (
                      <Button
                        type="button"
                        onClick={resetarFormulario}
                        disabled={loadingForm}
                        variant="outline"
                        w="full"
                        h="36px"
                        rounded="sm"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        fontWeight="600"
                        fontSize="xs"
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
                      rounded="sm"
                      fontWeight="600"
                      letterSpacing="0.02em"
                      fontSize="xs"
                      bg={swissInk}
                      _hover={{ bg: swissInkHover }}
                      color="white"
                      gap={1.5}
                      cursor="pointer"
                    >
                      {loadingForm ? (
                        <Spinner size="xs" color="white" />
                      ) : setorEditando ? (
                        <>
                          <Icon icon="lucide:check" width={14} height={14} /> Atualizar setor
                        </>
                      ) : (
                        <>
                          <Icon icon="lucide:plus" width={14} height={14} /> Cadastrar setor
                        </>
                      )}
                    </Button>
                  </Stack>
                )}
              </Stack>
            </chakra.form>
          </Box>

          {/* Listagem — apenas no modo completo */}
          {!somenteFormulario && (
            <Flex
              direction="column"
              w={{ base: 'full', md: '58.333%' }}
              p={6}
              bg={swissSubtle}
              minH={0}
              flex={1}
            >
              <HStack
                gap={2}
                mb={4}
                flexShrink={0}
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                color={swissAccent}
                textTransform="uppercase"
                letterSpacing="0.14em"
              >
                <Text as="h3">02 / SETORES CADASTRADOS</Text>
              </HStack>

              <Flex gap={2} mb={4} flexShrink={0}>
                <Box flex={1}>
                  <chakra.form onSubmit={handleBusca}>
                    <HStack gap={2}>
                      <Input
                        type="text"
                        placeholder="Buscar por nome..."
                        value={buscaInput}
                        onChange={(e) => setBuscaInput(e.target.value)}
                        flex={1}
                        h="36px"
                        px={3}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        rounded="sm"
                        _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                        fontSize="sm"
                        color={swissFgPrimary}
                      />
                      <IconButton
                        type="submit"
                        aria-label="Buscar setores"
                        h="36px"
                        w="36px"
                        bg={swissInk}
                        color="white"
                        rounded="sm"
                        cursor="pointer"
                        _hover={{ bg: swissInkHover }}
                      >
                        <Icon icon="lucide:search" width={15} height={15} />
                      </IconButton>
                    </HStack>
                  </chakra.form>
                </Box>

                <Select.Root
                  collection={filtroAtivoCollection}
                  value={[String(filtroAtivo ?? '')]}
                  onValueChange={(details) => setFiltroAtivo(details.value[0] ?? '')}
                  w={32}
                  size="sm"
                  positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger
                      px={3}
                      h="36px"
                      borderWidth="1px"
                      borderColor={swissBorder}
                      bg={swissSurface}
                      rounded="sm"
                      fontSize="xs"
                      fontWeight="600"
                      color={swissFgSecondary}
                      cursor="pointer"
                    >
                      <Select.ValueText placeholder="Todos" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={2000}>
                      <Select.Content
                        bg={swissSurface}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        rounded="md"
                        shadow="lg"
                        p={1}
                        minW="var(--reference-width)"
                        maxW="min(440px, calc(100vw - 24px))"
                        maxH="260px"
                        overflowY="auto"
                      >
                        {filtroAtivoCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="sm"
                            px={2.5}
                            py={2}
                            fontSize="sm"
                            cursor="pointer"
                            _highlighted={{
                              bg: { base: 'brand.50', _dark: 'brand.900/45' },
                              color: { base: 'brand.700', _dark: 'brand.200' },
                            }}
                          >
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator color={swissAccent} />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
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
                    gap={3}
                    h="full"
                    textAlign="center"
                  >
                    <Spinner size="md" color={swissAccent} />
                    <Text
                      fontSize="10px"
                      fontFamily="mono"
                      fontWeight="700"
                      color={swissFgMuted}
                      textTransform="uppercase"
                      letterSpacing="0.14em"
                    >
                      Carregando dados...
                    </Text>
                  </Flex>
                ) : setores.length === 0 ? (
                  <Flex
                    p={8}
                    textAlign="center"
                    fontSize="11px"
                    fontFamily="mono"
                    fontWeight="700"
                    color={swissFgMuted}
                    textTransform="uppercase"
                    letterSpacing="0.12em"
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
                        px={4}
                        py={3}
                        justify="space-between"
                        align="center"
                        gap={4}
                        borderTopWidth={index === 0 ? '0' : '1px'}
                        borderColor={swissBorder}
                        opacity={!setor.ativo ? 0.6 : 1}
                        bg={
                          setorEditando?.id === setor.id
                            ? { base: 'brand.50', _dark: 'brand.900/30' }
                            : 'transparent'
                        }
                        _hover={{ bg: swissSubtle }}
                        transition="background 0.15s ease"
                      >
                        <Box flex={1} minW={0}>
                          <Flex align="center" gap={2}>
                            <Text
                              fontWeight="600"
                              fontSize="sm"
                              color={swissFgPrimary}
                              textTransform="uppercase"
                              truncate
                            >
                              {setor.nome}
                            </Text>
                            {!setor.ativo && (
                              <Badge
                                bg={{ base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.15)' }}
                                color={{ base: 'rose.700', _dark: 'rose.300' }}
                                borderWidth="1px"
                                borderColor={{ base: 'rose.200', _dark: 'rgba(244, 63, 94, 0.3)' }}
                                fontSize="9px"
                                fontFamily="mono"
                                fontWeight="700"
                                px={1.5}
                                py={0.5}
                                rounded="sm"
                                letterSpacing="0.06em"
                                textTransform="uppercase"
                                flexShrink={0}
                              >
                                Inativo
                              </Badge>
                            )}
                          </Flex>
                          <Text fontSize="xs" color={swissFgMuted} truncate mt={0.5}>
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
                              h="28px"
                              w="28px"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: swissAccent,
                                bg: swissSurface,
                              }}
                              rounded="sm"
                              title="Editar"
                              aria-label="Editar"
                            >
                              <Icon icon="lucide:pencil" width={14} height={14} />
                            </IconButton>
                          </Can>
                          <Can permission="setor:atualizar">
                            <IconButton
                              type="button"
                              onClick={() => setSetorParaAlternarStatus(setor)}
                              variant="ghost"
                              size="xs"
                              h="28px"
                              w="28px"
                              color={swissFgMuted}
                              cursor="pointer"
                              _hover={{
                                color: setor.ativo
                                  ? { base: 'rose.600', _dark: 'rose.400' }
                                  : { base: 'emerald.600', _dark: 'emerald.400' },
                                bg: swissSurface,
                              }}
                              rounded="sm"
                              title={setor.ativo ? 'Desativar' : 'Ativar'}
                              aria-label={setor.ativo ? 'Desativar' : 'Ativar'}
                            >
                              {setor.ativo ? (
                                <Icon icon="lucide:trash-2" width={14} height={14} />
                              ) : (
                                <Icon icon="lucide:refresh-cw" width={14} height={14} />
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

        {/* Rodapé Editorial — modo somente formulário */}
        {somenteFormulario && (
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
                form="setor-form"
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
                ) : setorEditando ? (
                  <Icon icon="lucide:check" width={14} height={14} />
                ) : (
                  <Icon icon="lucide:plus" width={14} height={14} />
                )}
                {setorEditando ? 'Atualizar' : 'Cadastrar'}
              </Button>
            </HStack>
          </Flex>
        )}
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
