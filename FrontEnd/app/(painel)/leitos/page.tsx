'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  chakra,
  Flex,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  SimpleGrid,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { SetorFormModal } from '@/components/setor/SetorFormModal';
import { LeitoFormModal } from '@/components/leito/LeitoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { useQuadroLeitos } from './useQuadroLeitos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

export default function QuadroLeitosPage() {
  const {
    leitos,
    loading,
    erro,
    enfermarias,
    catalogos,
    filtroNumero,
    setFiltroNumero,
    filtroEnfermariaId,
    setFiltroEnfermariaId,
    filtroTipo,
    setFiltroTipo,
    filtroStatus,
    setFiltroStatus,
    isLeitoModalOpen,
    setIsLeitoModalOpen,
    isEnfermariaModalOpen,
    setIsEnfermariaModalOpen,
    leitoEditando,
    setLeitoEditando,
    leitoParaExcluir,
    setLeitoParaExcluir,
    isExcluindo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    handleBusca,
    limparFiltros,
    confirmarExclusao,
    carregarLeitos,
    carregarEnfermariasParaFiltro,
  } = useQuadroLeitos();

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const temFiltrosAtivos = Boolean(filtroNumero || filtroEnfermariaId || filtroTipo || filtroStatus);

  const enfermariasCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas as enfermarias' },
          ...enfermarias.map((enf) => ({ value: String(enf.id), label: String(enf.nome) })),
        ],
      }),
    [enfermarias]
  );

  const tiposCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todos os tipos' },
          ...(catalogos?.tipos.map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? []),
        ],
      }),
    [catalogos?.tipos]
  );

  const statusCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Todas as situações' },
          ...(catalogos?.status.map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? []),
        ],
      }),
    [catalogos?.status]
  );

  const resumoPagina = useMemo(() => {
    const livres = leitos.filter((l) => (l.status || '').toUpperCase() === 'LIVRE').length;
    const ocupados = leitos.filter((l) => (l.status || '').toUpperCase() === 'OCUPADO').length;
    const outros = leitos.length - livres - ocupados;
    return { livres, ocupados, outros };
  }, [leitos]);

  const kpis = [
    { label: '01 / TOTAL LEITOS', valor: totalRegistros, nota: 'Cadastro geral' },
    { label: '02 / LIVRES', valor: resumoPagina.livres, nota: 'Nesta página' },
    { label: '03 / OCUPADOS', valor: resumoPagina.ocupados, nota: 'Nesta página' },
    { label: '04 / OUTROS STATUS', valor: resumoPagina.outros, nota: 'Manutenção / bloqueio' },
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

  const renderSituacao = (situacao: string, descricao?: string) => {
    const key = (situacao || '').toUpperCase();
    const dotColor =
      key === 'LIVRE'
        ? '#10B981'
        : key === 'OCUPADO'
          ? { base: 'rose.600', _dark: 'rose.400' }
          : key === 'EM_MANUTENÇÃO' || key === 'EM_MANUTENCAO'
            ? { base: 'amber.500', _dark: 'amber.400' }
            : swissFgMuted;

    const textColor =
      key === 'LIVRE'
        ? { base: 'emerald.700', _dark: 'emerald.400' }
        : key === 'OCUPADO'
          ? swissDanger
          : key === 'EM_MANUTENÇÃO' || key === 'EM_MANUTENCAO'
            ? { base: 'amber.700', _dark: 'amber.400' }
            : swissFgSecondary;

    const labels: Record<string, string> = {
      LIVRE: 'Livre',
      OCUPADO: 'Ocupado',
      'EM_MANUTENÇÃO': 'Em Manutenção',
      EM_MANUTENCAO: 'Em Manutenção',
    };

    return (
      <HStack gap={2}>
        <Box w={2} h={2} rounded="full" bg={dotColor} flexShrink={0} />
        <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={textColor}>
          {descricao || labels[key] || situacao.replace('_', ' ')}
        </Text>
      </HStack>
    );
  };

  return (
    <ProtectedRoute permission="leito:pagina">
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
              Gestão de Leitos
            </Heading>
          </Box>

          <HStack gap={2} flexWrap="wrap">
            <Can permission="enfermaria:pagina">
              <Button
                type="button"
                size="sm"
                h="36px"
                px={3.5}
                rounded="sm"
                bg="transparent"
                color={swissFgPrimary}
                borderWidth="1px"
                borderColor={swissBorder}
                fontSize="xs"
                fontWeight="600"
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                onClick={() => setIsEnfermariaModalOpen(true)}
              >
                <Icon icon="material-symbols:meeting-room-outline-rounded" width={14} height={14} />
                Enfermarias
              </Button>
            </Can>

            <Can permission="leito:criar">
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
                  setLeitoEditando(null);
                  setIsLeitoModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={14} height={14} />
                Novo Leito
              </Button>
            </Can>
          </HStack>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {kpis.map((m, idx) => (
            <Box
              key={m.label}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', md: '0px' }}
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

        {/* Toggle de Filtros Mobile */}
        <Box
          display={{ base: 'block', lg: 'none' }}
          px={{ base: 5, md: 7 }}
          py={2.5}
          bg={swissSubtle}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          <Button
            type="button"
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            w="full"
            justifyContent="space-between"
            px={3.5}
            h="36px"
            bg={swissSurface}
            borderWidth="1px"
            borderColor={swissBorder}
            rounded="sm"
            fontSize="xs"
            fontWeight="600"
            color={swissFgPrimary}
            variant="outline"
          >
            <HStack gap={2} color={swissAccent}>
              <Icon icon="lucide:filter" width={14} height={14} />
              <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
            </HStack>
            <Box display="inline-flex" transition="transform 0.2s" transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}>
              <Icon icon="lucide:chevron-down" width={14} height={14} />
            </Box>
          </Button>
        </Box>

        {/* Barra de Busca e Filtros Minimalista */}
        <Flex
          px={{ base: 5, md: 7 }}
          py={3}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          bg={swissSubtle}
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap={3}
          display={{ base: showMobileFilters ? 'flex' : 'none', lg: 'flex' }}
          flexShrink={0}
        >
          <chakra.form
            onSubmit={(e) => {
              handleBusca(e);
              setShowMobileFilters(false);
            }}
            display="grid"
            flex={1}
            gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
            gap={2}
            alignItems="center"
          >
            <GridItem colSpan={{ lg: 3 }}>
              <Box position="relative">
                <Box
                  position="absolute"
                  left={3}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  pointerEvents="none"
                  display="inline-flex"
                  zIndex={1}
                >
                  <Icon icon="lucide:search" width={14} height={14} />
                </Box>
                <Input
                  type="text"
                  placeholder="Nº do leito (ex: 101-A)"
                  value={filtroNumero}
                  onChange={(e) => setFiltroNumero(e.target.value)}
                  h="36px"
                  pl={9}
                  pr={3}
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  fontSize="xs"
                  _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                />
              </Box>
            </GridItem>

            <GridItem colSpan={{ lg: 3 }}>
              <Select.Root
                collection={enfermariasCollection}
                value={[String(filtroEnfermariaId ?? '')]}
                onValueChange={(details) => setFiltroEnfermariaId(details.value[0] ?? '')}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="36px" fontSize="xs" fontWeight="500" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary} cursor="pointer">
                    <Select.ValueText placeholder="Todas as enfermarias" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxH="260px" overflowY="auto">
                      {enfermariasCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={swissAccent} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
            </GridItem>

            <GridItem colSpan={{ lg: 2 }}>
              <Select.Root
                collection={tiposCollection}
                value={[String(filtroTipo ?? '')]}
                onValueChange={(details) => setFiltroTipo(details.value[0] ?? '')}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="36px" fontSize="xs" fontWeight="500" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary} cursor="pointer">
                    <Select.ValueText placeholder="Todos os tipos" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxH="260px" overflowY="auto">
                      {tiposCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={swissAccent} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
            </GridItem>

            <GridItem colSpan={{ lg: 2 }}>
              <Select.Root
                collection={statusCollection}
                value={[String(filtroStatus ?? '')]}
                onValueChange={(details) => setFiltroStatus(details.value[0] ?? '')}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="36px" fontSize="xs" fontWeight="500" rounded="sm" bg={swissSurface} borderColor={swissBorder} color={swissFgPrimary} cursor="pointer">
                    <Select.ValueText placeholder="Situação" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg={swissSurface} borderWidth="1px" borderColor={swissBorder} rounded="sm" shadow="md" p={1} minW="var(--reference-width)" maxH="260px" overflowY="auto">
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="sm"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={swissAccent} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
            </GridItem>

            <GridItem colSpan={{ sm: 2, lg: 2 }}>
              <HStack gap={2}>
                <Button
                  type="submit"
                  flex={1}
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
                  Filtrar
                </Button>
                {temFiltrosAtivos && (
                  <IconButton
                    type="button"
                    aria-label="Limpar Filtros"
                    title="Limpar Filtros"
                    onClick={() => {
                      limparFiltros();
                      setShowMobileFilters(false);
                    }}
                    size="xs"
                    h="36px"
                    w="36px"
                    rounded="sm"
                    bg={swissSurface}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    color={swissFgSecondary}
                    cursor="pointer"
                    _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                  >
                    <Icon icon="lucide:filter-x" width={14} height={14} />
                  </IconButton>
                )}
              </HStack>
            </GridItem>
          </chakra.form>

          <HStack gap={2.5} justify="flex-end" flexShrink={0}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {leitos.length} exibidos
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
              onClick={() => carregarLeitos(paginaAtual)}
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
                _hover={{ bg: swissInkHover }}
                onClick={() => carregarLeitos(paginaAtual)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : leitos.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum leito encontrado"
                description="Não foram encontrados leitos com os critérios selecionados."
                icon={<Icon icon="lucide:bed" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="Nº DO LEITO" field="numero" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="ENFERMARIA" field="setor__nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="TIPO" field="tipo__descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="SITUAÇÃO" field="status__descricao" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {leitos.map((leito) => (
                  <Table.Row
                    key={leito.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="sm" fontWeight="600" fontFamily="mono" color={swissFgPrimary}>
                        {leito.numero}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                      {leito.setor?.nome || '—'}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text fontSize="xs" fontFamily="mono" fontWeight="600" color={swissAccent}>
                        {leito.tipo_leito?.descricao ?? leito.tipo}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      {renderSituacao(leito.status, leito.status_leito?.descricao)}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={3}>
                        <Can permission="leito:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissFgPrimary}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            onClick={() => {
                              setLeitoEditando(leito);
                              setIsLeitoModalOpen(true);
                            }}
                          >
                            Editar
                          </chakra.button>
                        </Can>
                        <Can permission="leito:excluir">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissDanger}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            onClick={() => setLeitoParaExcluir(leito)}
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

      <ConfirmDeleteModal
        isOpen={!!leitoParaExcluir}
        title="Excluir Leito?"
        itemName={`o Leito ${leitoParaExcluir?.numero}`}
        isLoading={isExcluindo}
        onClose={() => setLeitoParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />

      <LeitoFormModal
        leitoParaEditar={leitoEditando}
        isOpen={isLeitoModalOpen}
        onClose={() => {
          setIsLeitoModalOpen(false);
          setLeitoEditando(null);
        }}
        onSuccess={() => carregarLeitos(paginaAtual)}
      />

      <SetorFormModal
        isOpen={isEnfermariaModalOpen}
        onClose={() => setIsEnfermariaModalOpen(false)}
        onSuccess={() => {
          carregarLeitos(paginaAtual);
          carregarEnfermariasParaFiltro();
        }}
      />
    </ProtectedRoute>
  );
}
