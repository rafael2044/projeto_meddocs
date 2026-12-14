'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Table,
  Text,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SetorFormModal } from '@/components/setor/SetorFormModal';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort } from '@/components/SortableColumnHeader';
import { setorService } from '@/services/setorService';
import type { Setor } from '@/types/estoque/estoque';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 10;

export default function SetoresPage() {
  const [setores, setSetores] = useState<Setor[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState('');
  const [aplicados, setAplicados] = useState({ nome: '', ativo: '' });

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [setorEditando, setSetorEditando] = useState<Setor | null>(null);
  const [setorParaStatus, setSetorParaStatus] = useState<Setor | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  const temFiltrosAtivos = Boolean(filtroNome || filtroAtivo || aplicados.nome || aplicados.ativo);

  const situacaoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Situação: Todas' },
          { value: 'true', label: 'Ativos' },
          { value: 'false', label: 'Inativos' },
        ],
      }),
    [],
  );

  const metricas = useMemo(() => {
    const ativos = setores.filter((s) => s.ativo).length;
    const inativos = setores.filter((s) => !s.ativo).length;
    const comLeitos = setores.filter((s) => s.possui_leitos).length;
    return { ativos, inativos, comLeitos };
  }, [setores]);

  const resetarPagina = useCallback(() => setPaginaAtual(1), []);
  const { ordering, toggleSort } = useTableSort(undefined, resetarPagina);

  const carregarSetores = useCallback(
    async (
      pagina: number,
      filtros: { nome: string; ativo: string },
      ordenacao: string | undefined = ordering,
    ) => {
      setLoading(true);
      setErro('');
      try {
        const ativoParam = filtros.ativo === '' ? undefined : filtros.ativo === 'true';
        const resposta = await setorService.lists(
          (pagina - 1) * LIMITE,
          LIMITE,
          filtros.nome.trim() || undefined,
          ativoParam,
          undefined,
          ordenacao,
        );
        setSetores(resposta.dados);
        const ultimaPagina = Math.max(1, resposta.total_paginas);
        setTotalPaginas(ultimaPagina);
        setTotalRegistros(resposta.total);
        if (pagina > ultimaPagina) {
          setPaginaAtual(ultimaPagina);
        }
      } catch (error) {
        setErro(getApiErrorMessage(error, 'Não foi possível carregar a lista de setores.'));
      } finally {
        setLoading(false);
      }
    },
    [ordering],
  );

  useEffect(() => {
    void carregarSetores(paginaAtual, aplicados, ordering);
  }, [paginaAtual, aplicados, ordering, carregarSetores]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setAplicados({ nome: filtroNome, ativo: filtroAtivo });
  };

  const limparFiltros = () => {
    setFiltroNome('');
    setFiltroAtivo('');
    setAplicados({ nome: '', ativo: '' });
    setPaginaAtual(1);
  };

  const aplicarFiltroSituacao = (val: string) => {
    setFiltroAtivo(val);
    setPaginaAtual(1);
    setAplicados({ nome: filtroNome, ativo: val });
  };

  const confirmarAlteracaoStatus = async () => {
    if (!setorParaStatus || isAlterandoStatus) return;
    setIsAlterandoStatus(true);
    try {
      await setorService.update(setorParaStatus.id, { ativo: !setorParaStatus.ativo });
      toast.success('Situação atualizada.');
      setSetorParaStatus(null);
      await carregarSetores(paginaAtual, aplicados);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  const kpisFiltros = [
    { id: '', label: '01 / TOTAL SETORES', valor: totalRegistros, nota: 'Filtro atual' },
    { id: 'true', label: '02 / ATIVOS', valor: metricas.ativos, nota: 'Nesta página' },
    { id: 'false', label: '03 / INATIVOS', valor: metricas.inativos, nota: 'Nesta página' },
  ];

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissActiveBg = { base: 'brand.50/70', _dark: 'brand.950/35' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

  return (
    <ProtectedRoute permission="setor:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        bg={swissSurface}
        color={swissFgPrimary}
        borderWidth="1px"
        borderColor={swissBorder}
        rounded="md"
        overflow="hidden"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* Cabeçalho Editorial */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={{ base: 4, md: 5 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          direction={{ base: 'column', lg: 'row' }}
          justify="space-between"
          align={{ base: 'flex-start', lg: 'flex-end' }}
          gap={4}
          flexShrink={0}
        >
          <Box>
            <Text
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={swissAccent}
              mb={1}
            >
              ESTRUTURA HOSPITALAR • MEDDOCS
            </Text>
            <Heading
              as="h1"
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="700"
              letterSpacing="-0.03em"
              lineHeight="1.1"
              color={swissFgPrimary}
              style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
            >
              Setores
            </Heading>
          </Box>

          <Can permission="setor:criar">
            <Button
              type="button"
              size="sm"
              h="36px"
              px={4}
              rounded="sm"
              bg={swissInk}
              color="white"
              fontSize="xs"
              fontWeight="600"
              letterSpacing="0.02em"
              cursor="pointer"
              _hover={{ bg: swissInkHover }}
              onClick={() => {
                setSetorEditando(null);
                setIsModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Setor
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {kpisFiltros.map((m, idx) => {
            const active = aplicados.ativo === m.id;
            return (
              <chakra.button
                key={m.label}
                type="button"
                onClick={() => aplicarFiltroSituacao(m.id)}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: '1px' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
                borderColor={swissBorder}
                position="relative"
                cursor="pointer"
                transition="background-color 0.15s ease"
                _hover={{ bg: active ? swissActiveBg : swissHover }}
              >
                {active && (
                  <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />
                )}
                <Text
                  fontSize="10px"
                  fontFamily="mono"
                  fontWeight="700"
                  letterSpacing="0.1em"
                  color={active ? swissAccent : swissFgMuted}
                >
                  {m.label}
                </Text>
                <Text
                  fontSize="2xl"
                  fontWeight="700"
                  color={swissFgPrimary}
                  mt={0.5}
                  fontVariantNumeric="tabular-nums"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                >
                  {String(m.valor).padStart(2, '0')}
                </Text>
                <Text fontSize="11px" color={swissFgMuted}>
                  {m.nota}
                </Text>
              </chakra.button>
            );
          })}

          <Box px={{ base: 4, md: 6 }} py={3.5} borderColor={swissBorder}>
            <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" color={swissFgMuted}>
              04 / INTERNAÇÃO
            </Text>
            <Text
              fontSize="2xl"
              fontWeight="700"
              color={swissFgPrimary}
              mt={0.5}
              fontVariantNumeric="tabular-nums"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
            >
              {String(metricas.comLeitos).padStart(2, '0')}
            </Text>
            <Text fontSize="11px" color={swissFgMuted}>
              Setores com leitos
            </Text>
          </Box>
        </SimpleGrid>

        {/* Barra de Busca Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          align="center"
          justify="space-between"
          gap={3}
          flexWrap="wrap"
          flexShrink={0}
        >
          <Flex align="center" gap={2} flex={1} flexWrap="wrap">
            <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} minW="240px" maxW="460px">
              <Box position="relative" flex={1}>
                <Box
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  pointerEvents="none"
                  display="inline-flex"
                >
                  <Icon icon="lucide:search" width={14} height={14} />
                </Box>
                <Input
                  value={filtroNome}
                  onChange={(e) => setFiltroNome(e.target.value)}
                  placeholder="Filtrar setor por nome..."
                  h="36px"
                  pl={9}
                  pr={8}
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  fontSize="xs"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
                {filtroNome && (
                  <IconButton
                    type="button"
                    aria-label="Limpar busca"
                    variant="ghost"
                    size="2xs"
                    position="absolute"
                    right={1.5}
                    top="50%"
                    transform="translateY(-50%)"
                    color={swissFgMuted}
                    onClick={() => {
                      setFiltroNome('');
                      setPaginaAtual(1);
                      setAplicados({ nome: '', ativo: filtroAtivo });
                    }}
                  >
                    <Icon icon="lucide:x" width={13} height={13} />
                  </IconButton>
                )}
              </Box>
              <Button
                type="submit"
                size="xs"
                h="36px"
                px={4}
                rounded="sm"
                bg={swissInk}
                color="white"
                fontWeight="600"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
              >
                Pesquisar
              </Button>
            </chakra.form>

            <Box w={{ base: 'full', sm: '160px' }}>
              <Select.Root
                collection={situacaoCollection}
                value={[String(filtroAtivo ?? '')]}
                onValueChange={(details) => aplicarFiltroSituacao(details.value[0] ?? '')}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger
                    h="36px"
                    rounded="sm"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    fontSize="xs"
                    color={swissFgSecondary}
                    cursor="pointer"
                  >
                    <Select.ValueText placeholder="Situação: Todas" truncate />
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
                      rounded="sm"
                      shadow="md"
                      p={1}
                      minW="var(--reference-width)"
                    >
                      {situacaoCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={1.5}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: swissActiveBg, color: swissFgPrimary }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={swissAccent} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
            </Box>

            {temFiltrosAtivos && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                h="34px"
                rounded="sm"
                fontSize="xs"
                color={swissFgMuted}
                cursor="pointer"
                _hover={{ color: swissFgPrimary }}
                onClick={limparFiltros}
              >
                Limpar filtros
              </Button>
            )}
          </Flex>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {setores.length} exibidos
            </Text>
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              size="xs"
              h="34px"
              w="34px"
              rounded="sm"
              bg={swissSurface}
              borderWidth="1px"
              borderColor={swissBorder}
              color={swissFgSecondary}
              disabled={loading}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={() => void carregarSetores(paginaAtual, aplicados)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={5} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                onClick={() => void carregarSetores(paginaAtual, aplicados)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : setores.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum setor encontrado"
                description="Ajuste a busca ou selecione outra situação na faixa superior."
                icon={<Icon icon="lucide:building-2" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="NOME"
                    field="nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="DESCRIÇÃO"
                    field="descricao"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    ATRIBUTOS
                  </Table.ColumnHeader>
                  <SortableColumnHeader
                    label="SITUAÇÃO"
                    field="ativo"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader
                    px={4}
                    py={3}
                    fontSize="xs"
                    fontWeight="700"
                    color={swissFgMuted}
                    textAlign="right"
                  >
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {setores.map((setor) => (
                  <Table.Row
                    key={setor.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!setor.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {setor.nome}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} maxW="md" truncate>
                      {setor.descricao || (
                        <Text as="span" fontStyle="italic" color={swissFgMuted}>
                          —
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={1.5} flexWrap="wrap">
                        {setor.is_centro_de_custo && (
                          <Text
                            as="span"
                            px={2}
                            py={0.5}
                            rounded="sm"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            bg={swissSubtle}
                            borderWidth="1px"
                            borderColor={swissBorder}
                            color={swissFgSecondary}
                          >
                            CENTRO DE CUSTO
                          </Text>
                        )}
                        {setor.possui_leitos && (
                          <Text
                            as="span"
                            px={2}
                            py={0.5}
                            rounded="sm"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.06em"
                            bg={swissActiveBg}
                            borderWidth="1px"
                            borderColor={swissBorder}
                            color={swissAccent}
                          >
                            LEITOS {setor.total_leitos ?? 0}/{setor.capacidade_leitos || '∞'}
                          </Text>
                        )}
                        {!setor.is_centro_de_custo && !setor.possui_leitos && (
                          <Text as="span" fontSize="xs" color={swissFgMuted}>
                            Geral
                          </Text>
                        )}
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={setor.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={setor.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissFgMuted}
                        >
                          {setor.ativo ? 'ATIVO' : 'INATIVO'}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <Can permission="setor:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissFgPrimary}
                            textDecoration="underline"
                            textUnderlineOffset="3px"
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            onClick={() => {
                              setSetorEditando(setor);
                              setIsModalOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissFgMuted}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ color: swissFgPrimary }}
                            onClick={() => setSetorParaStatus(setor)}
                          >
                            {setor.ativo ? 'Desativar' : 'Ativar'}
                          </chakra.button>
                        </Can>
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* Paginação Fixa no Rodapé */}
        {!loading && !erro && (
          <Box
            px={{ base: 5, md: 7 }}
            py={3}
            borderTopWidth="1px"
            borderColor={swissBorder}
            bg={swissSubtle}
            flexShrink={0}
          >
            <Pagination
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              totalRegistros={totalRegistros}
              onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
            />
          </Box>
        )}
      </Flex>

      {/* Modais */}
      <SetorFormModal
        isOpen={isModalOpen}
        somenteFormulario={true}
        setorParaEditar={setorEditando}
        onClose={() => {
          setIsModalOpen(false);
          setSetorEditando(null);
        }}
        onSuccess={() => void carregarSetores(paginaAtual, aplicados)}
      />

      <InfoModal
        isOpen={!!setorParaStatus}
        title={setorParaStatus?.ativo ? 'Desativar setor?' : 'Ativar setor?'}
        onClose={() => {
          if (!isAlterandoStatus) setSetorParaStatus(null);
        }}
        onConfirm={confirmarAlteracaoStatus}
        isLoading={isAlterandoStatus}
        confirmText="Confirmar"
      >
        <Text>{setorParaStatus?.nome}</Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
