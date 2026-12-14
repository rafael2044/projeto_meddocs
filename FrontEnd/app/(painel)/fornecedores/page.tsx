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
  Portal,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { InfoModal } from '@/components/InfoModal';
import { FornecedorFormModal } from '@/components/fornecedor/FornecedorFormModal';
import { FornecedorViewModal } from '@/components/fornecedor/FornecedorViewModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { maskCNPJ, maskTelefone } from '@/utils/masks';
import { useFornecedores } from './useFornecedores';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';

const statusCollection = createListCollection({
  items: [
    { value: '', label: 'Status: Todos' },
    { value: 'true', label: 'Status: Ativos' },
    { value: 'false', label: 'Status: Inativos' },
  ],
});

export default function FornecedoresPage() {
  const {
    fornecedores,
    loading,
    erro,
    buscaInput,
    setBuscaInput,
    buscaCNPJ,
    setBuscaCNPJ,
    filtroAtivo,
    setFiltroAtivo,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    ordering,
    toggleSort,
    fornecedorEditando,
    setFornecedorEditando,
    isFormModalOpen,
    setIsFormModalOpen,
    fornecedorParaAlternarStatus,
    setFornecedorParaAlternarStatus,
    fornecedorParaExcluir,
    setFornecedorParaExcluir,
    isAlterandoStatus,
    isExcluindo,
    fornecedorVisualizando,
    isViewModalOpen,
    setIsViewModalOpen,
    handleBusca,
    confirmarAlteracaoStatus,
    confirmarExclusao,
    handleVisualizarFornecedor,
    carregarFornecedores,
  } = useFornecedores();

  const temFiltros = Boolean(buscaInput || buscaCNPJ || filtroAtivo !== 'true');

  const metricas = useMemo(() => {
    const ativos = fornecedores.filter((f) => f.ativo).length;
    const inativos = fornecedores.length - ativos;
    const comEmail = fornecedores.filter((f) => Boolean(f.email)).length;
    return { ativos, inativos, comEmail };
  }, [fornecedores]);

  const kpis = [
    { label: '01 / TOTAL', valor: totalRegistros, nota: 'Empresas cadastradas' },
    { label: '02 / ATIVOS', valor: metricas.ativos, nota: 'Nesta página' },
    { label: '03 / INATIVOS', valor: metricas.inativos, nota: 'Nesta página' },
    { label: '04 / COM E-MAIL', valor: metricas.comEmail, nota: 'Contato preenchido' },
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
    <ProtectedRoute permission="fornecedor:pagina">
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
              CADASTRO DE PARCEIROS • MEDDOCS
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
              Fornecedores
            </Heading>
          </Box>

          <Can permission="fornecedor:criar">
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
                setFornecedorEditando(null);
                setIsFormModalOpen(true);
              }}
            >
              <Icon icon="lucide:plus" width={14} height={14} />
              Novo Fornecedor
            </Button>
          </Can>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid columns={{ base: 2, md: 4 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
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
          <chakra.form
            onSubmit={handleBusca}
            display="flex"
            alignItems="center"
            gap={2}
            flex={1}
            flexWrap="wrap"
            maxW="820px"
          >
            <Box position="relative" flex={1} minW="200px">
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
                placeholder="Filtrar por razão social ou fantasia..."
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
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

            <Box position="relative" w={{ base: 'full', sm: '185px' }}>
              <Box
                position="absolute"
                left={3}
                top="50%"
                transform="translateY(-50%)"
                color={swissFgMuted}
                pointerEvents="none"
                display="inline-flex"
              >
                <Icon icon="lucide:building-2" width={14} height={14} />
              </Box>
              <Input
                type="text"
                placeholder="Filtrar por CNPJ..."
                value={buscaCNPJ}
                onChange={(e) => setBuscaCNPJ(e.target.value)}
                h="36px"
                pl={9}
                pr={3}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                fontFamily="mono"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
            </Box>

            <Select.Root
              collection={statusCollection}
              value={[String(filtroAtivo ?? '')]}
              onValueChange={(details) => {
                setFiltroAtivo(details.value[0] ?? '');
                setPaginaAtual(1);
              }}
              size="sm"
              w={{ base: 'full', sm: '155px' }}
              positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
            >
              <Select.HiddenSelect />
              <Select.Control>
                <Select.Trigger
                  h="36px"
                  fontSize="xs"
                  rounded="sm"
                  bg={swissSurface}
                  borderColor={swissBorder}
                  color={swissFgPrimary}
                  cursor="pointer"
                >
                  <Select.ValueText placeholder="Status: Todos" truncate />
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
                    maxH="260px"
                    overflowY="auto"
                  >
                    {statusCollection.items.map((item) => (
                      <Select.Item
                        key={item.value}
                        item={item}
                        rounded="xs"
                        px={2.5}
                        py={1.5}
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

            {temFiltros && (
              <IconButton
                type="button"
                aria-label="Limpar filtros"
                title="Limpar filtros"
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
                onClick={async () => {
                  setBuscaInput('');
                  setBuscaCNPJ('');
                  setFiltroAtivo('');
                  setPaginaAtual(1);
                  await carregarFornecedores(1, '', '', '');
                }}
              >
                <Icon icon="lucide:filter-x" width={14} height={14} />
              </IconButton>
            )}
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {fornecedores.length} exibidos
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
              onClick={() => carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo)}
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
                onClick={() => carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : fornecedores.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhum fornecedor encontrado"
                description="Tente ajustar seus filtros ou termos de busca."
                icon={<Icon icon="lucide:truck" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="RAZÃO SOCIAL / FANTASIA"
                    field="razao_social"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader label="CNPJ" field="cnpj" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader
                    label="CONTATO COMERCIAL"
                    field="email"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÕES
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {fornecedores.map((fornecedor) => (
                  <Table.Row
                    key={fornecedor.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    opacity={!fornecedor.ativo ? 0.65 : 1}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box
                          w={2}
                          h={2}
                          rounded="full"
                          bg={fornecedor.ativo ? '#10B981' : swissFgMuted}
                          flexShrink={0}
                        />
                        <Box>
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {fornecedor.razao_social}
                          </Text>
                          {fornecedor.nome_fantasia && (
                            <Text fontSize="11px" color={swissFgMuted}>
                              {fornecedor.nome_fantasia}
                            </Text>
                          )}
                        </Box>
                      </HStack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} fontFamily="mono" fontSize="xs" color={swissFgSecondary}>
                      {maskCNPJ(fornecedor.cnpj)}
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Stack gap={0.5}>
                        <Text fontSize="xs" fontFamily="mono" color={swissFgSecondary}>
                          {maskTelefone(fornecedor.telefone || '') || '—'}
                        </Text>
                        <Text fontSize="11px" color={swissFgMuted} textTransform="lowercase">
                          {fornecedor.email || 'Sem e-mail'}
                        </Text>
                      </Stack>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5}>
                      <Text
                        fontSize="xs"
                        fontFamily="mono"
                        fontWeight="600"
                        color={fornecedor.ativo ? { base: 'emerald.700', _dark: 'emerald.400' } : swissFgMuted}
                      >
                        {fornecedor.ativo ? 'Ativo' : 'Inativo'}
                      </Text>
                    </Table.Cell>

                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <HStack justify="flex-end" gap={3}>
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
                          onClick={() => handleVisualizarFornecedor(fornecedor.id)}
                        >
                          Ficha
                        </chakra.button>
                        <Can permission="fornecedor:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissFgMuted}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ color: swissFgPrimary }}
                            onClick={() => {
                              setFornecedorEditando(fornecedor);
                              setIsFormModalOpen(true);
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
                            onClick={() => setFornecedorParaAlternarStatus(fornecedor)}
                          >
                            {fornecedor.ativo ? 'Desativar' : 'Ativar'}
                          </chakra.button>
                        </Can>
                        <Can permission="fornecedor:excluir">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="500"
                            color={swissDanger}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
                            onClick={() => setFornecedorParaExcluir(fornecedor)}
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
              onPageChange={setPaginaAtual}
            />
          </Box>
        )}
      </Flex>

      {/* Modais */}
      <FornecedorFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setFornecedorEditando(null);
        }}
        onSuccess={() => carregarFornecedores(paginaAtual, buscaInput, buscaCNPJ, filtroAtivo)}
        fornecedorParaEditar={fornecedorEditando}
      />

      <FornecedorViewModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        fornecedor={fornecedorVisualizando}
      />

      <InfoModal
        isOpen={!!fornecedorParaAlternarStatus}
        onClose={() => setFornecedorParaAlternarStatus(null)}
        title={fornecedorParaAlternarStatus?.ativo ? 'Desativar Fornecedor?' : 'Reativar Fornecedor?'}
        icon={
          fornecedorParaAlternarStatus?.ativo ? (
            <Box color="red.500">
              <Icon icon="lucide:alert-circle" width={48} height={48} />
            </Box>
          ) : (
            <Box color="green.500">
              <Icon icon="lucide:refresh-cw" width={48} height={48} />
            </Box>
          )
        }
        confirmText={fornecedorParaAlternarStatus?.ativo ? 'Sim, desativar' : 'Sim, ativar'}
        cancelText="Cancelar"
        confirmButtonColor={fornecedorParaAlternarStatus?.ativo ? 'red' : 'emerald'}
        onConfirm={confirmarAlteracaoStatus}
        isLoading={isAlterandoStatus}
      >
        <Text color="fg.secondary">
          Tem certeza que deseja {fornecedorParaAlternarStatus?.ativo ? 'desativar' : 'ativar'} o cadastro de{' '}
          <Text as="strong" color="fg.primary" textTransform="uppercase">
            {fornecedorParaAlternarStatus?.razao_social}
          </Text>
          ?
        </Text>
      </InfoModal>

      <ConfirmDeleteModal
        isOpen={!!fornecedorParaExcluir}
        title="Excluir Fornecedor?"
        itemName={fornecedorParaExcluir?.razao_social || ''}
        isLoading={isExcluindo}
        onClose={() => setFornecedorParaExcluir(null)}
        onConfirm={confirmarExclusao}
      />
    </ProtectedRoute>
  );
}
