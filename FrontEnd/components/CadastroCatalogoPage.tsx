'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Table,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

type Registro = { id: number; nome: string; descricao?: string; ativo?: boolean };
type DadosCadastro = { nome: string; descricao?: string };

interface CadastroConfigBase<T extends Registro> {
  titulo: string;
  subtitulo: string;
  novo: string;
  icone: string;
  permissao: string;
  permissaoGerenciar?: string;
  permissaoPagina?: string;
  permissaoExcluir?: string;
  tituloExclusao?: string;
  temStatus?: boolean;
  temDescricao?: boolean;
  nomeMinimo?: number;
  nomeMaiusculo?: boolean;
  rotuloNome?: string;
  filtroAdicional?: {
    rotulo: string;
    opcoes: { valor: string; rotulo: string }[];
  };
  colunas?: { titulo: string; render: (registro: T) => ReactNode }[];
  listar: (skip: number, limit: number, nome?: string, ativo?: boolean, filtro?: string) => Promise<PaginatedResponse<T>>;
  alternarStatus?: (id: number, ativo: boolean) => Promise<unknown>;
  excluir?: (id: number) => Promise<void>;
  podeExcluir?: (registro: T) => boolean;
}

type CadastroConfig<T extends Registro> = CadastroConfigBase<T> & (
  | { criar: (dados: DadosCadastro) => Promise<unknown>; atualizar: (id: number, dados: DadosCadastro) => Promise<unknown>; renderFormulario?: never }
  | { renderFormulario: (registro: T | undefined, fechar: () => void, recarregar: () => void) => ReactNode; criar?: never; atualizar?: never }
);

const limite = 15;

export function CadastroCatalogoPage<T extends Registro>({ config }: { config: CadastroConfig<T> }) {
  const permissoes = config.permissaoGerenciar
    ? [config.permissaoGerenciar]
    : [config.permissaoPagina ?? `${config.permissao}:pagina`, `${config.permissao}:ler`];
  return (
    <ProtectedRoute permissions={permissoes} matchAll>
      <CadastroCatalogo config={config} />
    </ProtectedRoute>
  );
}

function CadastroCatalogo<T extends Registro>({ config }: { config: CadastroConfig<T> }) {
  const [entrada, setEntrada] = useState('');
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('true');
  const [filtro, setFiltro] = useState('');
  const [pagina, setPagina] = useState(1);
  const [revisao, setRevisao] = useState(0);
  const [resultado, setResultado] = useState<PaginatedResponse<T>>();
  const [erro, setErro] = useState('');
  const [editor, setEditor] = useState<{ registro?: T }>();
  const [confirmacao, setConfirmacao] = useState<T>();
  const [ocupado, setOcupado] = useState(false);

  const carregando = !resultado && !erro;
  const temDescricao = config.temDescricao ?? config.temStatus;
  const rotuloNome = config.rotuloNome ?? 'Nome';

  useEffect(() => {
    let vigente = true;
    const ativo = config.temStatus && status !== 'todos' ? status === 'true' : undefined;
    config
      .listar((pagina - 1) * limite, limite, busca || undefined, ativo, filtro || undefined)
      .then((dados) => {
        if (!vigente) return;
        if (pagina > Math.max(1, dados.total_paginas)) {
          setPagina(Math.max(1, dados.total_paginas));
        } else {
          setResultado(dados);
        }
      })
      .catch((error) => {
        if (vigente) setErro(getApiErrorMessage(error, 'Não foi possível carregar os registros.'));
      });
    return () => {
      vigente = false;
    };
  }, [busca, config, filtro, pagina, revisao, status]);

  function recarregar() {
    setResultado(undefined);
    setErro('');
    setRevisao((atual) => atual + 1);
  }

  function limparBusca() {
    setEntrada('');
    setBusca('');
    setPagina(1);
    recarregar();
  }

  async function salvar(dados: DadosCadastro) {
    if (config.renderFormulario) return;
    const registro = editor?.registro;
    if (registro) await config.atualizar(registro.id, dados);
    else await config.criar(dados);
    toast.success(registro ? 'Registro atualizado.' : 'Registro cadastrado.');
    setEditor(undefined);
    recarregar();
  }

  async function confirmar() {
    if (!confirmacao || ocupado) return;
    setOcupado(true);
    try {
      if (config.alternarStatus) {
        await config.alternarStatus(confirmacao.id, !confirmacao.ativo);
        toast.success(confirmacao.ativo ? 'Registro desativado.' : 'Registro ativado.');
      } else {
        await config.excluir?.(confirmacao.id);
        toast.success('Registro excluído.');
      }
      setConfirmacao(undefined);
      recarregar();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setOcupado(false);
    }
  }

  const selectFieldStyle = {
    px: 3.5,
    py: 2,
    h: 'auto',
    fontSize: 'xs',
    fontWeight: 'semibold',
    rounded: 'xl',
    borderWidth: '1px',
    borderColor: { base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' },
    bg: { base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.5)' },
    color: { base: 'slate.700', _dark: 'slate.200' },
    _focusVisible: {
      borderColor: 'blue.500',
      boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
      outline: 'none',
    },
  };

  return (
    <Flex as="main" direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
      {/* --- CARD DE CABEÇALHO E BUSCA --- */}
      <Box
        as="header"
        bg={{ base: 'white', _dark: 'slate.900' }}
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        p={{ base: 4, sm: 5 }}
        shadow="xs"
        flexShrink={0}
      >
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ sm: 'center' }}
          justify="space-between"
          gap={4}
        >
          {/* Título & Contador */}
          <HStack gap={3.5}>
            <Flex
              as="span"
              w={12}
              h={12}
              rounded="2xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon={config.icone} width={24} height={24} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  {config.titulo}
                </Heading>
                {resultado && (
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
                    {resultado.total} {resultado.total === 1 ? 'registro' : 'registros'}
                  </Flex>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {config.subtitulo}
              </Text>
            </Box>
          </HStack>

          {/* Botão Principal */}
          <Can permission={config.permissaoGerenciar ?? `${config.permissao}:criar`}>
            <Button
              type="button"
              onClick={() => setEditor({})}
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
              {config.novo}
            </Button>
          </Can>
        </Flex>

        {/* Barra de Busca e Filtro */}
        <Flex
          mt={4}
          pt={4}
          borderTopWidth="1px"
          borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.8)' }}
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
          justify="space-between"
          gap={3}
        >
          <chakra.form
            position="relative"
            flex="1"
            maxW="xl"
            display="flex"
            alignItems="center"
            gap={2}
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              setBusca(entrada.trim());
              setPagina(1);
              recarregar();
            }}
          >
            <Box position="relative" flex="1">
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
                type="search"
                aria-label={`Buscar por ${rotuloNome.toLowerCase()}`}
                placeholder={`Buscar por ${rotuloNome.toLowerCase()}…`}
                value={entrada}
                onChange={(event) => setEntrada(event.target.value)}
                w="full"
                pl={10}
                pr={9}
                py={2}
                h="auto"
                fontSize="sm"
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' }}
                bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(30, 41, 59, 0.5)' }}
                color="fg.primary"
                _placeholder={{ color: 'slate.400' }}
                _focusVisible={{
                  bg: { base: 'white', _dark: 'slate.900' },
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  outline: 'none',
                }}
              />
              {entrada && (
                <IconButton
                  type="button"
                  variant="ghost"
                  size="2xs"
                  onClick={limparBusca}
                  title="Limpar busca"
                  aria-label="Limpar busca"
                  position="absolute"
                  right={2.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color="slate.400"
                  _hover={{ color: { base: 'slate.600', _dark: 'slate.200' }, bg: 'transparent' }}
                >
                  <Icon icon="lucide:x" width={14} height={14} />
                </IconButton>
              )}
            </Box>
            <Button
              type="submit"
              aria-label="Buscar"
              px={3.5}
              py={2}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              bg={{ base: 'slate.100', _dark: 'slate.800' }}
              _hover={{ bg: { base: 'rgba(226, 232, 240, 0.8)', _dark: 'slate.700' } }}
              color={{ base: 'slate.700', _dark: 'slate.200' }}
              flexShrink={0}
            >
              Buscar
            </Button>
          </chakra.form>

          <Flex wrap="wrap" align="center" justify="flex-end" gap={2}>
            {config.filtroAdicional && (
              (() => {
                const _col1 = createListCollection({ items: [...config.filtroAdicional.opcoes.map(({ valor, rotulo }) => ({ value: String(valor), label: String(rotulo) }))] });
                return (
                  <Select.Root collection={_col1} value={String((filtro) ?? '') !== '' ? [String(filtro)] : []} onValueChange={(details) => {
                    setFiltro((details.value[0] ?? ''));
                    setPagina(1);
                    recarregar();
                  }} size="sm" w="auto" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger aria-label={config.filtroAdicional.rotulo} {...selectFieldStyle}>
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
              })()
            )}
            {config.temStatus && (
              (() => {
                const _col2 = createListCollection({ items: [{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "todos", label: "Todos" }] });
                return (
                  <Select.Root collection={_col2} value={String((status) ?? '') !== '' ? [String(status)] : []} onValueChange={(details) => {
                    setStatus((details.value[0] ?? ''));
                    setPagina(1);
                    recarregar();
                  }} size="sm" w="auto" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                    <Select.HiddenSelect />
                    <Select.Control>
                      <Select.Trigger aria-label="Filtrar por status" {...selectFieldStyle}>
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
              })()
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={recarregar}
              disabled={carregando}
              title="Atualizar lista"
              px={3}
              py={2}
              h="auto"
              rounded="xl"
              fontSize="xs"
              fontWeight="medium"
              color={{ base: 'slate.600', _dark: 'slate.300' }}
              bg={{ base: 'slate.50', _dark: 'rgba(30, 41, 59, 0.6)' }}
              _hover={{ bg: { base: 'slate.100', _dark: 'slate.800' } }}
              borderColor={{ base: 'rgba(226, 232, 240, 0.7)', _dark: 'rgba(51, 65, 85, 0.7)' }}
              gap={1.5}
            >
              <Box display="inline-flex" animation={carregando ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
              <Text as="span" display={{ base: 'none', sm: 'inline' }}>
                Atualizar
              </Text>
            </Button>
          </Flex>
        </Flex>
      </Box>

      {/* --- CARD DA TABELA --- */}
      <Flex
        flex="1"
        direction="column"
        minH={0}
        bg={{ base: 'white', _dark: 'slate.900' }}
        borderWidth="1px"
        borderColor="border.subtle"
        rounded="2xl"
        shadow="xs"
        overflow="hidden"
      >
        <Box minH={0} flex="1" overflow="auto" className="custom-scrollbar">
          {erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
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
              <Text role="alert" fontSize="sm" fontWeight="semibold" color="fg.primary">
                {erro}
              </Text>
              <Button
                type="button"
                onClick={recarregar}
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
          ) : !resultado ? (
            <TableSkeleton
              rows={8}
              cols={3 + Number(!!config.temStatus) + Number(!!temDescricao) + (config.colunas?.length ?? 0)}
            />
          ) : !resultado.dados.length ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum registro encontrado"
                description="Não há registros para os filtros selecionados."
                icon={<Icon icon={config.icone} width={24} height={24} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header
                position="sticky"
                top={0}
                zIndex={10}
                bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                backdropFilter="blur(8px)"
              >
                <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                  <Table.ColumnHeader scope="col" px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={20}>
                    ID
                  </Table.ColumnHeader>
                  <Table.ColumnHeader scope="col" px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                    {rotuloNome}
                  </Table.ColumnHeader>
                  {temDescricao && (
                    <Table.ColumnHeader scope="col" px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Descrição
                    </Table.ColumnHeader>
                  )}
                  {config.colunas?.map((coluna) => (
                    <Table.ColumnHeader
                      key={coluna.titulo}
                      scope="col"
                      px={5}
                      py={3.5}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg.muted"
                    >
                      {coluna.titulo}
                    </Table.ColumnHeader>
                  ))}
                  {config.temStatus && (
                    <Table.ColumnHeader scope="col" px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Status
                    </Table.ColumnHeader>
                  )}
                  <Table.ColumnHeader
                    scope="col"
                    px={5}
                    py={3.5}
                    fontSize="xs"
                    fontWeight="semibold"
                    color="fg.muted"
                    textAlign="right"
                    w={28}
                  >
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {resultado.dados.map((registro) => (
                  <Table.Row
                    key={registro.id}
                    _hover={{ bg: { base: 'rgba(239, 246, 255, 0.4)', _dark: 'rgba(30, 41, 59, 0.5)' } }}
                    borderBottomWidth="1px"
                    borderColor={{ base: 'slate.100', _dark: 'rgba(30, 41, 59, 0.6)' }}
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
                          w={8}
                          h={8}
                          rounded="lg"
                          bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon={config.icone} width={16} height={16} />
                        </Flex>
                        <Text as="span" fontSize="sm" fontWeight="semibold" color="fg.primary">
                          {registro.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    {temDescricao && (
                      <Table.Cell px={5} py={3.5} fontSize="sm" color="fg.secondary" maxW="md" truncate>
                        {registro.descricao || (
                          <Text as="span" fontSize="xs" fontStyle="italic" color="fg.muted">
                            —
                          </Text>
                        )}
                      </Table.Cell>
                    )}

                    {config.colunas?.map((coluna) => (
                      <Table.Cell key={coluna.titulo} px={5} py={3.5} fontSize="sm" color="fg.secondary">
                        {coluna.render(registro)}
                      </Table.Cell>
                    ))}

                    {config.temStatus && (
                      <Table.Cell px={5} py={3.5}>
                        <Flex
                          as="span"
                          display="inline-flex"
                          align="center"
                          gap={1.5}
                          rounded="full"
                          px={2.5}
                          py={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          borderWidth="1px"
                          bg={
                            registro.ativo
                              ? { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.25)' }
                              : { base: 'slate.100', _dark: 'slate.800' }
                          }
                          color={
                            registro.ativo
                              ? { base: 'emerald.700', _dark: 'emerald.400' }
                              : { base: 'slate.600', _dark: 'slate.400' }
                          }
                          borderColor={
                            registro.ativo
                              ? { base: 'rgba(167, 243, 208, 0.7)', _dark: 'rgba(6, 95, 70, 0.5)' }
                              : { base: 'rgba(226, 232, 240, 0.7)', _dark: 'rgba(51, 65, 85, 0.6)' }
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

                    <Table.Cell px={5} py={3.5} textAlign="right">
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
                        <Can permission={config.permissaoGerenciar ?? `${config.permissao}:atualizar`}>
                          <IconButton
                            type="button"
                            variant="ghost"
                            size="xs"
                            title="Editar"
                            aria-label={`Editar ${registro.nome}`}
                            onClick={() => setEditor({ registro })}
                            color={{ base: 'slate.500', _dark: 'slate.400' }}
                            _hover={{
                              color: { base: 'blue.600', _dark: 'blue.400' },
                              bg: { base: 'white', _dark: 'slate.700' },
                            }}
                            rounded="lg"
                          >
                            <Icon icon="lucide:pencil" width={16} height={16} />
                          </IconButton>
                        </Can>
                        <Can
                          permission={
                            config.permissaoGerenciar ??
                            config.permissaoExcluir ??
                            `${config.permissao}:${config.alternarStatus ? 'atualizar' : 'excluir'}`
                          }
                        >
                          {(config.alternarStatus ||
                            (config.excluir && (config.podeExcluir?.(registro) ?? true))) && (
                            <IconButton
                              type="button"
                              variant="ghost"
                              size="xs"
                              title={
                                config.alternarStatus
                                  ? registro.ativo
                                    ? 'Desativar'
                                    : 'Ativar'
                                  : 'Excluir'
                              }
                              aria-label={
                                config.alternarStatus
                                  ? registro.ativo
                                    ? `Desativar ${registro.nome}`
                                    : `Ativar ${registro.nome}`
                                  : `Excluir ${registro.nome}`
                              }
                              onClick={() => setConfirmacao(registro)}
                              color={{ base: 'slate.500', _dark: 'slate.400' }}
                              _hover={{
                                color:
                                  config.alternarStatus && !registro.ativo
                                    ? { base: 'emerald.600', _dark: 'emerald.400' }
                                    : { base: 'red.600', _dark: 'red.400' },
                                bg: { base: 'white', _dark: 'slate.700' },
                              }}
                              rounded="lg"
                            >
                              <Icon
                                icon={
                                  config.alternarStatus
                                    ? registro.ativo
                                      ? 'lucide:ban'
                                      : 'lucide:refresh-cw'
                                    : 'lucide:trash-2'
                                }
                                width={16}
                                height={16}
                              />
                            </IconButton>
                          )}
                        </Can>
                      </Flex>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {resultado && !erro && (
          <Box
            as="footer"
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
              totalPaginas={resultado.total_paginas}
              totalRegistros={resultado.total}
              onPageChange={(nova) => {
                setPagina(nova);
                recarregar();
              }}
            />
          </Box>
        )}
      </Flex>

      {editor &&
        (config.renderFormulario ? (
          config.renderFormulario(editor.registro, () => setEditor(undefined), recarregar)
        ) : (
          <Editor
            config={config}
            registro={editor.registro}
            fechar={() => setEditor(undefined)}
            salvar={salvar}
          />
        ))}

      {config.alternarStatus ? (
        <InfoModal
          isOpen={!!confirmacao}
          onClose={() => setConfirmacao(undefined)}
          onConfirm={confirmar}
          title={confirmacao?.ativo ? 'Desativar cadastro?' : 'Ativar cadastro?'}
          isLoading={ocupado}
          confirmText={confirmacao?.ativo ? 'Desativar' : 'Ativar'}
          cancelText="Voltar"
        >
          <Text>
            Confirme a alteração de status de <strong>{confirmacao?.nome}</strong>.
          </Text>
        </InfoModal>
      ) : (
        <ConfirmDeleteModal
          isOpen={!!confirmacao}
          onClose={() => setConfirmacao(undefined)}
          onConfirm={confirmar}
          title={config.tituloExclusao ?? 'Excluir cadastro?'}
          itemName={confirmacao?.nome ?? ''}
          isLoading={ocupado}
        />
      )}
    </Flex>
  );
}

function Editor({
  config,
  registro,
  fechar,
  salvar,
}: {
  config: Pick<
    CadastroConfigBase<Registro>,
    'temStatus' | 'temDescricao' | 'nomeMinimo' | 'nomeMaiusculo' | 'icone' | 'novo' | 'titulo'
  >;
  registro?: Registro;
  fechar: () => void;
  salvar: (dados: DadosCadastro) => Promise<void>;
}) {
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const nomeMinimo = config.nomeMinimo ?? 3;
  const temDescricao = config.temDescricao ?? config.temStatus;

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;
    const campos = new FormData(event.currentTarget);
    const nomeDigitado = String(campos.get('nome') ?? '').trim();
    const nome = config.nomeMaiusculo === false ? nomeDigitado : nomeDigitado.toUpperCase();
    if (nome.length < nomeMinimo || nome.length > 100) {
      setErro(`O nome deve ter entre ${nomeMinimo} e 100 caracteres.`);
      return;
    }
    setErro('');
    setOcupado(true);
    try {
      await salvar({
        nome,
        descricao: temDescricao ? String(campos.get('descricao') ?? '').trim() : undefined,
      });
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível salvar o registro.'));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={60}
      align="center"
      justify="center"
      bg="rgba(2, 6, 23, 0.6)"
      p={4}
      backdropFilter="blur(2px)"
    >
      <chakra.form
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-catalogo-titulo"
        onSubmit={enviar}
        w="full"
        maxW="md"
        rounded="2xl"
        bg={{ base: 'white', _dark: 'slate.900' }}
        borderWidth="1px"
        borderColor="border.subtle"
        shadow="2xl"
        overflow="hidden"
        display="flex"
        flexDirection="column"
      >
        {/* Header */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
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
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon={config.icone} width={20} height={20} />
            </Flex>
            <Box>
              <Heading
                as="h2"
                id="editor-catalogo-titulo"
                fontSize="lg"
                fontWeight="bold"
                color="fg.primary"
                lineHeight="tight"
              >
                {registro ? 'Editar cadastro' : config.novo}
              </Heading>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                {config.titulo}
              </Text>
            </Box>
          </HStack>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Fechar"
            disabled={ocupado}
            onClick={fechar}
            color="slate.400"
            _hover={{
              color: { base: 'slate.600', _dark: 'slate.200' },
              bg: { base: 'rgba(226, 232, 240, 0.6)', _dark: 'slate.800' },
            }}
            rounded="xl"
          >
            <Icon icon="lucide:x" width={20} height={20} />
          </IconButton>
        </Flex>

        {/* Body */}
        <Stack p={6} gap={4}>
          {erro && (
            <Flex
              role="alert"
              p={3.5}
              bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' }}
              color={{ base: 'red.600', _dark: 'red.400' }}
              borderWidth="1px"
              borderColor={{ base: 'red.200', _dark: 'rgba(153, 27, 27, 0.5)' }}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              align="center"
              gap={2}
            >
              <Box flexShrink={0} display="inline-flex">
                <Icon icon="lucide:alert-circle" width={16} height={16} />
              </Box>
              <Text>{erro}</Text>
            </Flex>
          )}

          <Box as="label" display="block">
            <Text as="span" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
              Nome
            </Text>
            <Input
              autoFocus
              name="nome"
              required
              minLength={nomeMinimo}
              maxLength={100}
              defaultValue={registro?.nome}
              placeholder="Digite o nome..."
              w="full"
              px={3.5}
              py={2.5}
              h="auto"
              fontSize="sm"
              rounded="xl"
              borderWidth="1px"
              borderColor={{ base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' }}
              bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
              color="fg.primary"
              _placeholder={{ color: 'slate.400' }}
              _focusVisible={{
                borderColor: 'blue.500',
                boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                outline: 'none',
              }}
            />
          </Box>

          {temDescricao && (
            <Box as="label" display="block">
              <Text as="span" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Descrição
              </Text>
              <Textarea
                name="descricao"
                defaultValue={registro?.descricao}
                rows={3}
                placeholder="Detalhes ou observações..."
                w="full"
                px={3.5}
                py={2.5}
                fontSize="sm"
                rounded="xl"
                borderWidth="1px"
                borderColor={{ base: 'slate.200', _dark: 'rgba(51, 65, 85, 0.8)' }}
                bg={{ base: 'white', _dark: 'rgba(30, 41, 59, 0.6)' }}
                color="fg.primary"
                _placeholder={{ color: 'slate.400' }}
                _focusVisible={{
                  borderColor: 'blue.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  outline: 'none',
                }}
                resize="none"
              />
            </Box>
          )}
        </Stack>

        {/* Footer */}
        <Flex
          px={6}
          py={4}
          bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.6)' }}
          borderTopWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            disabled={ocupado}
            onClick={fechar}
            px={4}
            py={2.5}
            h="auto"
            rounded="xl"
            fontSize="xs"
            fontWeight="semibold"
            color={{ base: 'slate.600', _dark: 'slate.300' }}
            _hover={{ bg: { base: 'rgba(226, 232, 240, 0.7)', _dark: 'slate.800' } }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={ocupado}
            px={5}
            py={2.5}
            h="auto"
            bg="blue.600"
            _hover={{ bg: 'blue.700' }}
            color="white"
            rounded="xl"
            fontWeight="semibold"
            fontSize="xs"
            shadow="lg"
            _active={{ transform: 'scale(0.98)' }}
            gap={2}
          >
            <Icon icon="lucide:check" width={16} height={16} />
            {ocupado ? 'Salvando…' : 'Salvar'}
          </Button>
        </Flex>
      </chakra.form>
    </Flex>
  );
}
