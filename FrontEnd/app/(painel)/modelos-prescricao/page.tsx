'use client';

import { useMemo } from 'react';
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import dynamic from 'next/dynamic';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { useModelosPrescricao } from './useModelosPrescricao';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

const ModeloPrescricaoFormModal = dynamic(() =>
  import('@/components/modelo-prescricao/ModeloPrescricaoFormModal').then((m) => m.ModeloPrescricaoFormModal)
);

export default function ModelosPrescricaoPage() {
  const {
    modelos,
    loading,
    erro,
    isFormOpen,
    setIsFormOpen,
    modeloEditando,
    setModeloEditando,
    modeloParaExcluir,
    setModeloParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    ordering,
    toggleSort,
    handleBusca,
    confirmarExclusao,
    carregarModelos,
  } = useModelosPrescricao();

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarModelos('', 1);
  };

  const metricas = useMemo(() => {
    const totalItens = modelos.reduce((acc, m) => acc + (m.total_itens ?? 0), 0);
    const comOrientacoes = modelos.filter((m) => Boolean(m.orientacoes_gerais?.trim())).length;
    return { totalItens, comOrientacoes };
  }, [modelos]);

  const kpis = [
    { label: '01 / TOTAL MODELOS', valor: totalRegistros, nota: 'Templates globais' },
    { label: '02 / ITENS PRESCRITOS', valor: metricas.totalItens, nota: 'Nesta página' },
    { label: '03 / COM ORIENTAÇÕES', valor: metricas.comOrientacoes, nota: 'Recomendações preenchidas' },
  ];

  const swissBorder = 'border.subtle';
  const swissBorderStrong = 'border.strong';
  const swissSurface = 'bg.surface';
  const swissSubtle = 'bg.subtle';
  const swissHover = { base: 'brand.50/40', _dark: 'whiteAlpha.50' };
  const swissFgPrimary = 'fg.primary';
  const swissFgSecondary = 'fg.secondary';
  const swissFgMuted = 'fg.muted';
  const swissInk = { base: 'brand.600', _dark: 'brand.500' };
  const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };
  const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="modelo_prescricao:pagina">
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
              PADRONIZAÇÃO CLÍNICA • MEDDOCS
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
              Modelos de Prescrição
            </Heading>
          </Box>

          <Can permission="modelo_prescricao:criar">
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
                setModeloEditando(null);
                setIsFormOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Modelo
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: '0px', sm: idx < 2 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', sm: '0px' }}
              borderColor={swissBorder}
            >
              <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" color={swissFgMuted}>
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
            </Box>
          ))}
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
          <chakra.form onSubmit={handleBusca} display="flex" alignItems="center" gap={2} flex={1} maxW="520px">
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
                type="text"
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                placeholder="Buscar modelo de prescrição..."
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
              {buscaInput && (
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
                  onClick={limparBusca}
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

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {modelos.length} exibidos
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
              onClick={() => carregarModelos(buscaInput, paginaAtual)}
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
              <TableSkeleton rows={8} cols={4} />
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
                onClick={() => carregarModelos(buscaInput, paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : modelos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum modelo encontrado"
                description="Não há modelos cadastrados para o termo de busca solicitado."
                icon={<Icon icon="lucide:file-text" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME DO MODELO" field="nome" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted}>
                    QTD. ITENS
                  </Table.ColumnHeader>
                  <SortableColumnHeader label="ORIENTAÇÕES" field="orientacoes_gerais" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {modelos.map((modelo) => (
                  <Table.Row
                    key={modelo.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                        {modelo.nome}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontFamily="mono"
                        fontWeight="600"
                        color={modelo.total_itens > 0 ? swissAccent : swissFgMuted}
                      >
                        {modelo.total_itens} {modelo.total_itens === 1 ? 'item' : 'itens'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary} maxW="md" truncate>
                      {modelo.orientacoes_gerais || (
                        <Text as="span" fontStyle="italic" color={swissFgMuted}>
                          Sem orientações
                        </Text>
                      )}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={2.5}>
                        <Can permission="modelo_prescricao:atualizar">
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
                              setModeloEditando(modelo);
                              setIsFormOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                        </Can>
                        <Can permission="modelo_prescricao:excluir">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissDanger}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            onClick={() => setModeloParaExcluir(modelo)}
                          >
                            Excluir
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

        {/* Paginação Fixa */}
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
      <ConfirmDeleteModal
        isOpen={!!modeloParaExcluir}
        title="Excluir Modelo de Prescrição?"
        itemName={modeloParaExcluir?.nome || ''}
        isLoading={isExcluindo}
        onClose={() => setModeloParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      {isFormOpen && (
        <ModeloPrescricaoFormModal
          isOpen
          onClose={() => setIsFormOpen(false)}
          onSuccess={() => carregarModelos(buscaInput, paginaAtual)}
          modeloParaEditar={modeloEditando}
        />
      )}
    </ProtectedRoute>
  );
}
