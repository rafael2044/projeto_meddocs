'use client';

import { useMemo } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { InfoModal } from '@/components/InfoModal';
import { OpcaoInternacaoFormModal } from '@/components/internacao/OpcaoInternacaoFormModal';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort, sortClientRows } from '@/components/SortableColumnHeader';
import { cadastrosInternacao, TipoCadastroInternacao } from '@/services/admissaoService';
import { useCadastrosInternacao } from './useCadastrosInternacao';

export default function CadastrosInternacaoPage() {
  const {
    tipo,
    setTipo,
    opcoes,
    loading,
    erro,
    isModalOpen,
    setIsModalOpen,
    opcaoEditando,
    setOpcaoEditando,
    opcaoParaAlternarStatus,
    setOpcaoParaAlternarStatus,
    isAlterandoStatus,
    buscaInput,
    setBuscaInput,
    filtroAtivo,
    setFiltroAtivo,
    handleBusca,
    alternarStatus,
    carregarOpcoes,
  } = useCadastrosInternacao();

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: 'true', label: 'Somente Ativas' },
          { value: 'false', label: 'Somente Inativas' },
          { value: 'all', label: 'Todas as Opções' },
        ],
      }),
    []
  );

  const { ordering, toggleSort } = useTableSort();

  const resumo = useMemo(() => {
    const ativas = opcoes.filter((o) => o.ativo).length;
    const inativas = opcoes.filter((o) => !o.ativo).length;
    return { total: opcoes.length, ativas, inativas };
  }, [opcoes]);

  const opcoesFiltradas = useMemo(() => {
    const filtradas = opcoes.filter((opcao) => {
      const bateBusca = opcao.nome.toLowerCase().includes(buscaInput.toLowerCase());
      const bateStatus = filtroAtivo === 'all' || String(opcao.ativo) === filtroAtivo;
      return bateBusca && bateStatus;
    });
    return sortClientRows(filtradas, ordering);
  }, [opcoes, buscaInput, filtroAtivo, ordering]);

  const metricas: { id: 'all' | 'true' | 'false'; label: string; valor: number; nota: string }[] = [
    { id: 'all', label: '01 / TOTAL', valor: resumo.total, nota: cadastrosInternacao[tipo] },
    { id: 'true', label: '02 / ATIVAS', valor: resumo.ativas, nota: 'Disponíveis no formulário' },
    { id: 'false', label: '03 / INATIVAS', valor: resumo.inativas, nota: 'Ocultas em novos registros' },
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
  const swissDanger = { base: 'rose.600', _dark: 'rose.400' };

  return (
    <ProtectedRoute permission="configuracao:atualizar">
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
              CONFIGURAÇÃO ASSISTENCIAL • MEDDOCS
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
              Cadastros da Internação
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="configuracao:atualizar">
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
                  setOpcaoEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Nova Opção
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 1, sm: 3 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {metricas.map((m, idx) => {
            const active = filtroAtivo === m.id;
            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => setFiltroAtivo(m.id)}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: '0px', sm: idx < 2 ? '1px' : '0px' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', sm: '0px' }}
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
        </SimpleGrid>

        {/* Seletor de Categoria de Cadastro */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={2.5}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSurface}
          wrap="wrap"
          align="center"
          gap={1.5}
          flexShrink={0}
        >
          {(Object.keys(cadastrosInternacao) as TipoCadastroInternacao[]).map((item) => {
            const ativo = tipo === item;
            return (
              <chakra.button
                key={item}
                type="button"
                aria-pressed={ativo}
                onClick={() => setTipo(item)}
                px={3}
                py={1.5}
                rounded="sm"
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                borderWidth="1px"
                borderColor={ativo ? swissInk : swissBorder}
                bg={ativo ? swissInk : 'transparent'}
                color={ativo ? 'white' : swissFgSecondary}
                transition="all 0.15s ease"
                _hover={{
                  bg: ativo ? swissInkHover : swissSubtle,
                  color: ativo ? 'white' : swissFgPrimary,
                  borderColor: ativo ? swissInkHover : swissBorderStrong,
                }}
              >
                {cadastrosInternacao[item]}
              </chakra.button>
            );
          })}
        </Flex>

        {/* Barra de Busca e Filtros Minimalista */}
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
                placeholder={`Buscar em ${cadastrosInternacao[tipo].toLowerCase()}...`}
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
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
                  title="Limpar busca"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={() => setBuscaInput('')}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>
          </chakra.form>

          <HStack gap={2.5} flexWrap="wrap">
            <Select.Root
              collection={statusCollection}
              value={String(filtroAtivo ?? '') !== '' ? [String(filtroAtivo)] : []}
              onValueChange={(details) => setFiltroAtivo(details.value[0] ?? '')}
              size="sm"
              w="auto"
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  rounded="sm"
                  h="34px"
                  px={3}
                  fontSize="xs"
                  fontWeight="600"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgSecondary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Status" truncate />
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
                    {statusCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="sm"
                        px={2.5}
                        py={2}
                        fontSize="xs"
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

            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {opcoesFiltradas.length} {opcoesFiltradas.length === 1 ? 'exibida' : 'exibidas'}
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
              onClick={carregarOpcoes}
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
              <TableSkeleton rows={8} cols={3} />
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
                _hover={{ bg: swissInkHover }}
                onClick={carregarOpcoes}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : opcoesFiltradas.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Nenhuma opção encontrada"
                description="Não há opções cadastradas para os filtros aplicados."
                icon={<Icon icon="lucide:list-checks" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="NOME DA OPÇÃO" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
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
                {opcoesFiltradas.map((opcao) => (
                  <Table.Row
                    key={opcao.id}
                    opacity={!opcao.ativo ? 0.65 : 1}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={opcao.ativo ? '#10B981' : swissDanger}
                          flexShrink={0}
                        />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {opcao.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="11px"
                        fontFamily="mono"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        color={opcao.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissDanger}
                      >
                        {opcao.ativo ? 'ATIVA' : 'INATIVA'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={3}>
                        <Can permission="configuracao:atualizar">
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
                              setOpcaoEditando(opcao);
                              setIsModalOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={opcao.ativo ? swissDanger : { base: 'emerald.700', _dark: 'emerald.400' }}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ opacity: 0.8 }}
                            onClick={() => setOpcaoParaAlternarStatus(opcao)}
                          >
                            {opcao.ativo ? 'Desativar' : 'Ativar'}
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
      </Flex>

      <OpcaoInternacaoFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        tipo={tipo}
        paraEditar={opcaoEditando}
        onSuccess={carregarOpcoes}
      />

      <InfoModal
        isOpen={!!opcaoParaAlternarStatus}
        onClose={() => setOpcaoParaAlternarStatus(null)}
        onConfirm={alternarStatus}
        title={opcaoParaAlternarStatus?.ativo ? 'Desativar Opção' : 'Ativar Opção'}
        confirmText={opcaoParaAlternarStatus?.ativo ? 'Desativar' : 'Ativar'}
        confirmButtonColor={opcaoParaAlternarStatus?.ativo ? 'red' : 'blue'}
        cancelText="Cancelar"
        isLoading={isAlterandoStatus}
      >
        <Text>
          Tem certeza que deseja {opcaoParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} a opção &ldquo;
          {opcaoParaAlternarStatus?.nome}&rdquo;?
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {opcaoParaAlternarStatus?.ativo
            ? 'Ela não aparecerá em novos cadastros.'
            : 'Ela voltará a aparecer nos cadastros.'}
        </Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
