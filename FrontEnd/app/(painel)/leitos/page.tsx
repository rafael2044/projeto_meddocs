'use client';

import { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Table,
  Text,
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { SetorFormModal } from '@/components/setor/SetorFormModal';
import { LeitoFormModal } from '@/components/leito/LeitoFormModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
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
          { value: '', label: 'Todas' },
          ...(catalogos?.status.map((item) => ({ value: String(item.id), label: String(item.descricao) })) ?? []),
        ],
      }),
    [catalogos?.status]
  );

  const renderBadgeSituacao = (situacao: string, descricao?: string) => {
    const paletas: Record<string, string> = {
      LIVRE: 'emerald',
      OCUPADO: 'rose',
      'EM_MANUTENÇÃO': 'amber',
      EM_MANUTENCAO: 'amber',
    };

    const labels: Record<string, string> = {
      LIVRE: 'Livre',
      OCUPADO: 'Ocupado',
      'EM_MANUTENÇÃO': 'Em Manutenção',
      EM_MANUTENCAO: 'Em Manutenção',
    };

    return (
      <Badge
        colorPalette={paletas[situacao] || 'gray'}
        variant="subtle"
        rounded="full"
        px={2.5}
        py={0.5}
        fontSize="2xs"
        fontWeight="semibold"
      >
        {descricao || labels[situacao] || situacao.replace('_', ' ')}
      </Badge>
    );
  };

  return (
    <ProtectedRoute permission="leito:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
          justify="space-between"
          gap={3}
          flexShrink={0}
        >
          <Flex align="center" gap={3}>
            <Flex
              w={10}
              h={10}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              align="center"
              justify="center"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:bed" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Gestão de Leitos
                </Heading>
                {!loading && (
                  <Badge
                    colorPalette="brand"
                    variant="subtle"
                    rounded="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    {totalRegistros} {totalRegistros === 1 ? 'leito' : 'leitos'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Gerenciamento completo de leitos, ocupação e enfermarias
              </Text>
            </Box>
          </Flex>

          <Flex wrap="wrap" align="center" gap={2} justify="flex-end">
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              onClick={() => carregarLeitos(paginaAtual)}
              disabled={loading}
            >
              {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
            </IconButton>

            <Can permission="enfermaria:pagina">
              <Button
                type="button"
                size="sm"
                variant="outline"
                h="38px"
                px={3.5}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                borderColor="border.subtle"
                bg="bg.surface"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                onClick={() => setIsEnfermariaModalOpen(true)}
              >
                <Icon icon="material-symbols:meeting-room-outline-rounded" width={15} height={15} />
                Enfermarias
              </Button>
            </Can>

            <Can permission="leito:criar">
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                h="38px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => {
                  setLeitoEditando(null);
                  setIsLeitoModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Novo Leito
              </Button>
            </Can>
          </Flex>
        </Flex>

        {/* CARD PRINCIPAL: FILTROS + TABELA */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          {/* Toggle de Filtros Mobile */}
          <Box display={{ base: 'block', lg: 'none' }} p={3} borderBottomWidth="1px" borderColor="border.subtle">
            <Button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              w="full"
              justifyContent="space-between"
              px={3.5}
              h="38px"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              color="fg.primary"
              variant="outline"
            >
              <HStack gap={2} color={{ base: 'brand.600', _dark: 'brand.400' }}>
                <Icon icon="lucide:filter" width={15} height={15} />
                <Text>{showMobileFilters ? 'Ocultar Filtros' : 'Filtros e Busca'}</Text>
              </HStack>
              <Box display="inline-flex" transition="transform 0.2s" transform={showMobileFilters ? 'rotate(180deg)' : 'rotate(0deg)'}>
                <Icon icon="lucide:chevron-down" width={15} height={15} />
              </Box>
            </Button>
          </Box>

          {/* Barra de Filtros */}
          <chakra.form
            onSubmit={(e) => {
              handleBusca(e);
              setShowMobileFilters(false);
            }}
            display={{ base: showMobileFilters ? 'grid' : 'none', lg: 'grid' }}
            px={4}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(12, 1fr)' }}
            gap={2.5}
            alignItems="end"
            flexShrink={0}
          >
            <GridItem colSpan={{ lg: 3 }}>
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
                  <Icon icon="lucide:search" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  placeholder="Nº do leito (ex: 101-A)"
                  value={filtroNumero}
                  onChange={(e) => setFiltroNumero(e.target.value)}
                  pl={9}
                  pr={3.5}
                  h="38px"
                  fontSize="xs"
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                  }}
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
                  <Select.Trigger h="38px" fontSize="xs" fontWeight="medium" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
                    <Select.ValueText placeholder="Todas as enfermarias" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="260px" overflowY="auto">
                      {enfermariasCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                  <Select.Trigger h="38px" fontSize="xs" fontWeight="medium" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
                    <Select.ValueText placeholder="Todos os tipos" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="260px" overflowY="auto">
                      {tiposCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                  <Select.Trigger h="38px" fontSize="xs" fontWeight="medium" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.primary">
                    <Select.ValueText placeholder="Situação" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxH="260px" overflowY="auto">
                      {statusCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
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
                  flex="1"
                  size="sm"
                  h="38px"
                  px={4}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                  cursor="pointer"
                >
                  <Icon icon="lucide:filter" width={14} height={14} />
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
                    variant="outline"
                    size="sm"
                    h="38px"
                    w="38px"
                    rounded="xl"
                    borderColor="border.subtle"
                    color="fg.secondary"
                    cursor="pointer"
                    _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                  >
                    <Icon icon="lucide:filter-x" width={15} height={15} />
                  </IconButton>
                )}
              </HStack>
            </GridItem>
          </chakra.form>

          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={5} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                  color="rose.500"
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
                  onClick={() => carregarLeitos(paginaAtual)}
                  mt={3}
                  size="sm"
                  h="36px"
                  px={4}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : leitos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum leito encontrado"
                  description="Não foram encontrados leitos com os critérios selecionados."
                  icon={<Icon icon="lucide:bed" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nº do Leito
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Enfermaria
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Tipo
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Situação
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={28}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {leitos.map((leito) => (
                    <Table.Row key={leito.id} _hover={{ bg: 'bg.subtle' }} transition="background 0.15s">
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontWeight="semibold" fontSize="xs" color="fg.primary" fontFamily="mono">
                          {leito.numero}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                          {leito.setor?.nome || '-'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                          {leito.tipo_leito?.descricao ?? leito.tipo}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        {renderBadgeSituacao(leito.status, leito.status_leito?.descricao)}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack justify="flex-end" gap={1}>
                          <Can permission="leito:atualizar">
                            <IconButton
                              type="button"
                              aria-label="Editar Leito"
                              title="Editar Leito"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                              onClick={() => {
                                setLeitoEditando(leito);
                                setIsLeitoModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                          </Can>
                          <Can permission="leito:excluir">
                            <IconButton
                              type="button"
                              aria-label="Excluir Leito"
                              title="Excluir Leito"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                              onClick={() => setLeitoParaExcluir(leito)}
                            >
                              <Icon icon="lucide:trash-2" width={15} height={15} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {/* PAGINAÇÃO */}
          {!loading && !erro && (
            <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0} mt="auto">
              <Pagination
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                totalRegistros={totalRegistros}
                onPageChange={(novaPagina) => setPaginaAtual(novaPagina)}
              />
            </Box>
          )}
        </Flex>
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
