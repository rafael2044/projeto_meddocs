'use client';

import { FormEvent, ReactNode, useEffect, useState } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

interface Local {
  id: number;
  nome: string;
  descricao?: string;
  ativo?: boolean;
}

interface CadastroLocalPageProps<T extends Local> {
  entidade: 'setor' | 'enfermaria';
  titulo: string;
  novo: string;
  icone: string;
  listar: (skip: number, limite: number, nome?: string, ativo?: boolean) => Promise<PaginatedResponse<T>>;
  excluir?: (id: number) => Promise<void>;
  alterarStatus?: (id: number, ativo: boolean) => Promise<unknown>;
  renderFormulario: (registro: T | null, onClose: () => void, onSuccess: () => void) => ReactNode;
}

const limite = 10;

export function CadastroLocalPage<T extends Local>(props: CadastroLocalPageProps<T>) {
  return (
    <ProtectedRoute permission={`${props.entidade}:pagina`}>
      <CadastroLocalConteudo {...props} />
    </ProtectedRoute>
  );
}

function CadastroLocalConteudo<T extends Local>({
  entidade,
  titulo,
  novo,
  icone,
  listar,
  excluir,
  alterarStatus,
  renderFormulario,
}: CadastroLocalPageProps<T>) {
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [filtros, setFiltros] = useState({ nome: '', ativo: '' });
  const [aplicados, setAplicados] = useState(filtros);
  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);
  const [resultado, setResultado] = useState<PaginatedResponse<T>>();
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState<T | null>();
  const [confirmacao, setConfirmacao] = useState<{ registro: T; tipo: 'excluir' | 'status' }>();
  const [salvando, setSalvando] = useState(false);

  const atualizar = () => setRevisao((atual) => atual + 1);

  useEffect(() => {
    let ignorar = false;
    setLoading(true);
    setErro('');
    const ativo = aplicados.ativo === '' ? undefined : aplicados.ativo === 'true';
    listar((pagina - 1) * limite, limite, aplicados.nome.trim() || undefined, ativo)
      .then((resposta) => {
        if (ignorar) return;
        setResultado(resposta);
        const ultimaPagina = Math.max(1, resposta.total_paginas);
        if (pagina > ultimaPagina) setPagina(ultimaPagina);
      })
      .catch((error) => {
        if (!ignorar) setErro(getApiErrorMessage(error, 'Não foi possível carregar a lista.'));
      })
      .finally(() => {
        if (!ignorar) setLoading(false);
      });
    return () => {
      ignorar = true;
    };
  }, [aplicados, listar, pagina, revisao]);

  const filtrar = (evento: FormEvent) => {
    evento.preventDefault();
    setPagina(1);
    setAplicados({ ...filtros });
    setShowMobileFilters(false);
  };

  const limpar = () => {
    const vazios = { nome: '', ativo: '' };
    setFiltros(vazios);
    setAplicados(vazios);
    setShowMobileFilters(false);
    setPagina(1);
  };

  const confirmar = async () => {
    if (!confirmacao || salvando) return;
    const { registro, tipo } = confirmacao;
    setSalvando(true);
    try {
      if (tipo === 'excluir' && excluir) await excluir(registro.id);
      if (tipo === 'status' && alterarStatus) await alterarStatus(registro.id, !registro.ativo);
      setConfirmacao(undefined);
      atualizar();
      toast.success(tipo === 'excluir' ? 'Registro excluído.' : 'Situação atualizada.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setSalvando(false);
    }
  };

  const fecharConfirmacao = () => {
    if (!salvando) setConfirmacao(undefined);
  };
  const registros = resultado?.dados ?? [];
  const total = resultado?.total ?? 0;

  const fieldStyle = {
    fontSize: 'xs',
    fontWeight: 'medium',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: { base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' },
    bg: { base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.5)' },
    color: 'fg.primary',
    _focusVisible: {
      bg: { base: 'white', _dark: 'slate.900' },
      borderColor: 'blue.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
      outline: 'none',
    },
  };

  return (
    <Flex h="calc(100vh - 5.5rem)" minH={0} direction="column" gap={4} color="fg.primary">
      {/* --- CARD DE CABEÇALHO E FILTROS --- */}
      <Box
        bg={{ base: 'white', _dark: 'slate.900' }}
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        p={{ base: 4, sm: 5 }}
        shadow="xs"
        flexShrink={0}
      >
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ lg: 'center' }}
          justify="space-between"
          gap={4}
        >
          {/* Título & Contador */}
          <HStack gap={3.5}>
            <Flex
              w={12}
              h={12}
              rounded="2xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon={icone} width={24} height={24} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  {titulo}
                </Heading>
                {!loading && !erro && (
                  <Flex
                    as="span"
                    display="inline-flex"
                    align="center"
                    gap={1.5}
                    px={2.5}
                    py={0.5}
                    rounded="full"
                    fontSize="xs"
                    fontWeight="semibold"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    borderWidth="1px"
                    borderColor={{ base: 'rgba(191, 219, 254, 0.6)', _dark: 'rgba(30, 64, 175, 0.5)' }}
                  >
                    <Box
                      as="span"
                      w={1.5}
                      h={1.5}
                      rounded="full"
                      bg="blue.500"
                      animation="pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
                    />
                    {total} {total === 1 ? entidade : `${entidade}s`}
                  </Flex>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {entidade === 'setor'
                  ? 'Cadastro e situação dos setores da unidade'
                  : 'Cadastro e organização das enfermarias da unidade'}
              </Text>
            </Box>
          </HStack>

          {/* Botões de Ação */}
          <Flex
            direction={{ base: 'column', sm: 'row' }}
            wrap="wrap"
            align={{ base: 'stretch', sm: 'center' }}
            gap={2.5}
            w={{ base: 'full', lg: 'auto' }}
          >
            <Button
              type="button"
              variant="outline"
              onClick={atualizar}
              disabled={loading}
              title="Atualizar lista"
              px={3.5}
              py={2.5}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color={{ base: 'slate.600', _dark: 'slate.300' }}
              bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
              _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' } }}
              borderColor={{ base: 'rgba(226, 232, 240, 0.7)', _dark: 'rgba(51, 65, 85, 0.7)' }}
              gap={1.5}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
              <Text as="span" display={{ base: 'inline', sm: 'none', lg: 'inline' }}>
                Atualizar
              </Text>
            </Button>

            <Can permission={`${entidade}:criar`}>
              <Button
                type="button"
                onClick={() => setEditando(null)}
                px={4}
                py={2.5}
                h="auto"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                rounded="xl"
                fontWeight="semibold"
                fontSize="sm"
                shadow="lg"
                _active={{ transform: 'scale(0.98)' }}
                gap={2}
                w={{ base: 'full', sm: 'auto' }}
                flexShrink={0}
              >
                <Icon icon="lucide:plus" width={16} height={16} />
                {novo}
              </Button>
            </Can>
          </Flex>
        </Flex>

        {/* Toggle de Filtros Mobile */}
        <Box
          display={{ base: 'block', lg: 'none' }}
          mt={4}
          pt={3}
          borderTopWidth="1px"
          borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.8)' }}
        >
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            aria-expanded={showMobileFilters}
            w="full"
            justifyContent="space-between"
            px={3.5}
            py={2}
            h="auto"
            bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
            borderColor="border.subtle"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color={{ base: 'slate.700', _dark: 'slate.200' }}
          >
            <HStack gap={2} color={{ base: 'blue.600', _dark: 'blue.400' }}>
              <Icon icon="lucide:filter" width={16} height={16} />
              <Text as="span">{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
            </HStack>
            <Box
              display="inline-flex"
              transition="transform 0.2s"
              transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}
            >
              <Icon icon="lucide:chevron-down" width={16} height={16} />
            </Box>
          </Button>
        </Box>

        <chakra.form
          onSubmit={filtrar}
          display={{ base: showMobileFilters ? 'block' : 'none', lg: 'block' }}
          mt={{ base: 3, lg: 4 }}
          pt={{ lg: 4 }}
          borderTopWidth={{ lg: '1px' }}
          borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.8)' }}
        >
          <Grid
            templateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
            gap={3}
            alignItems="end"
          >
            {/* Nome */}
            <GridItem colSpan={{ lg: 6 }}>
              <chakra.label
                htmlFor="filtro-local-nome"
                display="block"
                fontSize="0.6875rem"
                fontWeight="semibold"
                color="fg.muted"
                mb={1}
              >
                Nome
              </chakra.label>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color="slate.400"
                  pointerEvents="none"
                  zIndex={1}
                  display="inline-flex"
                >
                  <Icon icon="lucide:search" width={16} height={16} />
                </Box>
                <Input
                  id="filtro-local-nome"
                  type="text"
                  placeholder="Buscar por nome..."
                  value={filtros.nome}
                  onChange={(e) => setFiltros({ ...filtros, nome: e.target.value })}
                  w="full"
                  pl={10}
                  pr={3.5}
                  py={2}
                  h="auto"
                  _placeholder={{ color: 'slate.400' }}
                  {...fieldStyle}
                />
              </Box>
            </GridItem>

            {alterarStatus && (
              <GridItem colSpan={{ lg: 3 }}>
                <chakra.label
                  htmlFor="filtro-local-situacao"
                  display="block"
                  fontSize="0.6875rem"
                  fontWeight="semibold"
                  color="fg.muted"
                  mb={1}
                >
                  Situação
                </chakra.label>
                {(() => {
                  const _col1 = createListCollection({ items: [{ value: '', label: "Todas" }, { value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }] });
                  return (
                    <Select.Root ids={{ trigger: 'filtro-local-situacao' }} collection={_col1} value={[String((filtros.ativo) ?? '')]} onValueChange={(details) => setFiltros({ ...filtros, ativo: (details.value[0] ?? '') })} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                      <Select.HiddenSelect />
                      <Select.Control>
                        <Select.Trigger px={3} py={2} h="auto" {...fieldStyle}>
                          <Select.ValueText placeholder="Todas" truncate />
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
              </GridItem>
            )}

            {/* Botões Filtrar / Limpar */}
            <GridItem colSpan={{ sm: 2, lg: 3 }}>
              <Flex align="center" gap={2}>
                <Button
                  type="submit"
                  flex="1"
                  px={4}
                  py={2}
                  h="auto"
                  bg="blue.600"
                  _hover={{ bg: 'blue.700' }}
                  color="white"
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  shadow="lg"
                  _active={{ transform: 'scale(0.98)' }}
                  gap={1.5}
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
                  Filtrar
                </Button>
                {(filtros.nome || filtros.ativo || aplicados.nome || aplicados.ativo) && (
                  <IconButton
                    type="button"
                    onClick={limpar}
                    px={3}
                    py={2}
                    h="auto"
                    bg={{ base: 'slate.100', _dark: 'slate.800' }}
                    _hover={{ bg: { base: 'rgba(226, 232, 240, 0.8)', _dark: 'slate.700' } }}
                    color={{ base: 'slate.600', _dark: 'slate.300' }}
                    rounded="xl"
                    title="Limpar Filtros"
                    aria-label="Limpar filtros"
                  >
                    <Icon icon="lucide:filter-x" width={16} height={16} />
                  </IconButton>
                )}
              </Flex>
            </GridItem>
          </Grid>
        </chakra.form>
      </Box>

      {/* --- CARD DA TABELA --- */}
      <Flex
        minH={0}
        flex="1"
        direction="column"
        overflow="hidden"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.subtle"
        bg={{ base: 'white', _dark: 'slate.900' }}
        shadow="xs"
      >
        <Box flex="1" overflow="auto" w="full" className="custom-scrollbar">
          {loading ? (
            <TableSkeleton rows={8} cols={alterarStatus ? 5 : 4} />
          ) : erro ? (
            <Flex role="alert" h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
                color="red.500"
                align="center"
                justify="center"
                mb={3}
              >
                <Icon icon="lucide:alert-triangle" width={24} height={24} />
              </Flex>
              <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                {erro}
              </Text>
              <Button
                type="button"
                onClick={atualizar}
                mt={3}
                px={4}
                py={2}
                h="auto"
                fontSize="xs"
                fontWeight="semibold"
                rounded="xl"
                bg={{ base: 'slate.100', _dark: 'slate.800' }}
                _hover={{ bg: { base: 'slate.200', _dark: 'slate.700' } }}
                color={{ base: 'slate.700', _dark: 'slate.200' }}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : registros.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum registro encontrado"
                description="Não foram encontrados registros com os critérios selecionados."
                icon={<Icon icon={icone} width={24} height={24} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header
                position="sticky"
                top={0}
                bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                backdropFilter="blur(8px)"
                zIndex={10}
              >
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  <Table.ColumnHeader w={20} px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    ID
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Nome
                  </Table.ColumnHeader>
                  <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    Descrição
                  </Table.ColumnHeader>
                  {alterarStatus && (
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Situação
                    </Table.ColumnHeader>
                  )}
                  <Table.ColumnHeader
                    px={5}
                    py={3.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.muted"
                    textAlign="right"
                  >
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {registros.map((registro) => (
                  <Table.Row
                    key={registro.id}
                    _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                    borderBottomWidth="1px"
                    borderColor={{ base: 'slate.100', _dark: 'slate.800' }}
                    transition="background-color 0.15s"
                  >
                    <Table.Cell px={5} py={3.5}>
                      <Box
                        as="span"
                        display="inline-flex"
                        alignItems="center"
                        px={2}
                        py={0.5}
                        rounded="md"
                        fontSize="xs"
                        fontWeight="medium"
                        bg={{ base: 'slate.100', _dark: 'slate.800' }}
                        color="fg.muted"
                        fontFamily="mono"
                      >
                        #{registro.id}
                      </Box>
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5}>
                      <HStack gap={3}>
                        <Flex
                          w={9}
                          h={9}
                          rounded="xl"
                          bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon={icone} width={16} height={16} />
                        </Flex>
                        <Text as="span" fontWeight="semibold" fontSize="sm" color="fg.primary">
                          {registro.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell px={5} py={3.5} color="fg.muted">
                      {registro.descricao || '—'}
                    </Table.Cell>
                    {alterarStatus && (
                      <Table.Cell px={5} py={3.5}>
                        <Flex
                          as="span"
                          display="inline-flex"
                          align="center"
                          gap={1.5}
                          rounded="full"
                          borderWidth="1px"
                          px={2.5}
                          py={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          bg={
                            registro.ativo
                              ? { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.25)' }
                              : { base: 'slate.100', _dark: 'slate.800' }
                          }
                          color={
                            registro.ativo
                              ? { base: 'emerald.700', _dark: 'emerald.400' }
                              : { base: 'slate.600', _dark: 'slate.300' }
                          }
                          borderColor={
                            registro.ativo
                              ? { base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.5)' }
                              : { base: 'slate.200', _dark: 'slate.700' }
                          }
                        >
                          <Box
                            as="span"
                            w={1.5}
                            h={1.5}
                            rounded="full"
                            bg={registro.ativo ? 'emerald.500' : 'slate.400'}
                          />
                          {registro.ativo ? 'Ativo' : 'Inativo'}
                        </Flex>
                      </Table.Cell>
                    )}
                    <Table.Cell whiteSpace="nowrap" px={5} py={3.5} textAlign="right">
                      <Flex
                        display="inline-flex"
                        align="center"
                        justify="flex-end"
                        gap={1}
                        bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                        p={1}
                        rounded="xl"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Can permission={`${entidade}:atualizar`}>
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            aria-label={`Editar ${registro.nome}`}
                            title="Editar"
                            onClick={() => setEditando(registro)}
                            color={{ base: 'slate.500', _dark: 'slate.400' }}
                            _hover={{
                              color: { base: 'blue.600', _dark: 'blue.400' },
                              bg: { base: 'white', _dark: 'slate.700' },
                            }}
                            rounded="lg"
                          >
                            <Icon icon="lucide:pencil" width={16} height={16} />
                          </IconButton>
                          {alterarStatus && (
                            <IconButton
                              type="button"
                              variant="ghost"
                              size="xs"
                              aria-label={`${registro.ativo ? 'Desativar' : 'Ativar'} ${registro.nome}`}
                              title={registro.ativo ? 'Desativar' : 'Ativar'}
                              onClick={() => setConfirmacao({ registro, tipo: 'status' })}
                              color={{ base: 'slate.500', _dark: 'slate.400' }}
                              _hover={{
                                bg: { base: 'white', _dark: 'slate.700' },
                              }}
                              rounded="lg"
                            >
                              <Icon
                                icon={registro.ativo ? 'lucide:ban' : 'lucide:circle-check'}
                                width={16}
                                height={16}
                              />
                            </IconButton>
                          )}
                        </Can>
                        {excluir && (
                          <Can permission={`${entidade}:excluir`}>
                            <IconButton
                              type="button"
                              variant="ghost"
                              size="xs"
                              aria-label={`Excluir ${registro.nome}`}
                              title="Excluir"
                              onClick={() => setConfirmacao({ registro, tipo: 'excluir' })}
                              color={{ base: 'slate.500', _dark: 'slate.400' }}
                              _hover={{
                                color: { base: 'red.600', _dark: 'red.400' },
                                bg: { base: 'white', _dark: 'slate.700' },
                              }}
                              rounded="lg"
                            >
                              <Icon icon="lucide:trash-2" width={16} height={16} />
                            </IconButton>
                          </Can>
                        )}
                      </Flex>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>
        {!loading && !erro && (
          <Box
            px={5}
            py={3.5}
            bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            mt="auto"
          >
            <Pagination
              paginaAtual={pagina}
              totalPaginas={Math.max(1, resultado?.total_paginas ?? 1)}
              totalRegistros={total}
              onPageChange={setPagina}
            />
          </Box>
        )}
      </Flex>
      {editando !== undefined && renderFormulario(editando, () => setEditando(undefined), atualizar)}
      <ConfirmDeleteModal
        isOpen={confirmacao?.tipo === 'excluir'}
        title="Excluir registro?"
        itemName={confirmacao?.registro.nome ?? ''}
        isLoading={salvando}
        onClose={fecharConfirmacao}
        onConfirm={confirmar}
      />
      {confirmacao?.tipo === 'status' && (
        <InfoModal
          isOpen
          title={confirmacao.registro.ativo ? 'Desativar setor?' : 'Ativar setor?'}
          onClose={fecharConfirmacao}
          onConfirm={confirmar}
          isLoading={salvando}
          confirmText="Confirmar"
        >
          <Text>{confirmacao.registro.nome}</Text>
        </InfoModal>
      )}
    </Flex>
  );
}
