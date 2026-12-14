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
  Spinner,
  Stack,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import toast from 'react-hot-toast';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Pagination } from '@/components/Pagination';
import { Can } from '@/components/Can';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { FiltroStatusPermissao, usePermissoes } from './usePermissoes';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { Icon } from '@iconify/react';

export default function PermissoesPage() {
  const {
    permissoes,
    loading,
    erro,
    filtroStatus,
    alterarFiltroStatus,
    permissaoParaAlternar,
    setPermissaoParaAlternar,
    isAlternando,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    buscaInput,
    setBuscaInput,
    ordering,
    toggleSort,
    handleBusca,
    confirmarAlternarStatus,
    carregarPermissoes,
  } = usePermissoes();

  const metricas = useMemo(() => {
    const ativas = permissoes.filter((p) => p.ativo !== false).length;
    const inativas = permissoes.filter((p) => p.ativo === false).length;
    return { ativas, inativas };
  }, [permissoes]);

  const limparBusca = () => {
    setBuscaInput('');
    setPaginaAtual(1);
    carregarPermissoes('', 1, filtroStatus);
  };

  const copiarChave = (chave: string) => {
    navigator.clipboard.writeText(chave);
    toast.success(`Chave "${chave}" copiada!`);
  };

  const kpis: { id: FiltroStatusPermissao; label: string; valor: number; nota: string }[] = [
    { id: 'TODAS', label: '01 / TOTAL', valor: totalRegistros, nota: 'Chaves no catálogo' },
    { id: 'ATIVAS', label: '02 / ATIVAS', valor: metricas.ativas, nota: 'Nesta página' },
    { id: 'INATIVAS', label: '03 / INATIVAS', valor: metricas.inativas, nota: 'Bloqueadas globalmente' },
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
    <ProtectedRoute permission="permissao:pagina">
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
              CATÁLOGO DE SEGURANÇA • MEDDOCS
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
              Permissões
            </Heading>
          </Box>

          <Text fontSize="xs" color={swissFgMuted} maxW="sm" textAlign={{ base: 'left', lg: 'right' }}>
            Chaves versionadas no código — ative ou desative globalmente para perfis não-administradores.
          </Text>
        </Flex>

        {/* Faixa de Métricas Clicáveis em Grade 1px */}
        <SimpleGrid columns={{ base: 1, sm: 3 }} borderBottomWidth="1px" borderColor={swissBorder} flexShrink={0}>
          {kpis.map((m, idx) => {
            const active = filtroStatus === m.id;
            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => alterarFiltroStatus(m.id)}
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
                {active && <Box position="absolute" top={0} left={0} right={0} h="2.5px" bg={swissAccent} />}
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
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                placeholder="Buscar por chave (ex: paciente:criar)..."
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
              {permissoes.length} exibidas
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
              onClick={() => carregarPermissoes(buscaInput, paginaAtual, filtroStatus)}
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
              <TableSkeleton rows={10} cols={4} />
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
                onClick={() => carregarPermissoes(buscaInput, paginaAtual, filtroStatus)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : permissoes.length === 0 ? (
            <Flex h="full" align="center" justify="center">
              <EmptyState
                title="Nenhuma permissão encontrada"
                description="Ajuste a busca ou o filtro de status."
                icon={<Icon icon="lucide:key-round" width={24} height={24} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="CHAVE" field="nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="DESCRIÇÃO" field="descricao" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="STATUS" field="ativo" ordering={ordering} onSort={toggleSort} />
                  <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="700" color={swissFgMuted} textAlign="right">
                    AÇÃO
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {permissoes.map((permissao) => {
                  const [modulo] = permissao.nome.split(':');
                  const ativa = permissao.ativo !== false;
                  return (
                    <Table.Row
                      key={permissao.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      opacity={ativa ? 1 : 0.65}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2}>
                          <Text
                            fontFamily="mono"
                            fontSize="xs"
                            fontWeight="600"
                            color={ativa ? swissAccent : swissFgMuted}
                            textDecoration={ativa ? 'none' : 'line-through'}
                          >
                            {permissao.nome}
                          </Text>
                          <IconButton
                            type="button"
                            onClick={() => copiarChave(permissao.nome)}
                            title="Copiar chave"
                            aria-label="Copiar chave"
                            variant="ghost"
                            size="2xs"
                            color={swissFgMuted}
                            _hover={{ color: swissAccent }}
                          >
                            <Icon icon="lucide:copy" width={12} height={12} />
                          </IconButton>
                          {modulo && (
                            <Text
                              display={{ base: 'none', md: 'inline' }}
                              fontSize="10px"
                              fontFamily="mono"
                              textTransform="uppercase"
                              letterSpacing="0.08em"
                              color={swissFgMuted}
                            >
                              • {modulo}
                            </Text>
                          )}
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} color={swissFgSecondary} fontSize="xs" maxW="md" truncate>
                        {permissao.descricao || (
                          <Text as="span" fontStyle="italic" color={swissFgMuted}>
                            Sem descrição
                          </Text>
                        )}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={ativa ? { base: 'emerald.700', _dark: 'emerald.400' } : swissDanger}
                        >
                          {ativa ? 'ATIVA' : 'INATIVA'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <Can permission="permissao:atualizar">
                          <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={ativa ? swissDanger : { base: 'emerald.700', _dark: 'emerald.400' }}
                            textDecoration="underline"
                            textUnderlineOffset="3px"
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            onClick={() => setPermissaoParaAlternar(permissao)}
                          >
                            {ativa ? 'Desativar' : 'Reativar'}
                          </chakra.button>
                        </Can>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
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

      {/* Modal de Confirmação de Ativação/Desativação */}
      {permissaoParaAlternar && (
        <Flex
          position="fixed"
          inset={0}
          zIndex={1000}
          bg="blackAlpha.600"
          backdropFilter="blur(2px)"
          align="center"
          justify="center"
          p={4}
          onClick={() => !isAlternando && setPermissaoParaAlternar(null)}
        >
          <Box
            bg={swissSurface}
            borderWidth="1px"
            borderColor={swissBorder}
            rounded="md"
            shadow="xl"
            maxW="md"
            w="full"
            p={6}
            onClick={(e) => e.stopPropagation()}
          >
            <Stack gap={4}>
              <Flex align="center" gap={3}>
                <Box w="3px" h="36px" bg={permissaoParaAlternar.ativo ? swissDanger : 'emerald.600'} />
                <Box>
                  <Heading as="h2" fontSize="md" fontWeight="bold" color={swissFgPrimary}>
                    {permissaoParaAlternar.ativo ? 'Desativar permissão?' : 'Reativar permissão?'}
                  </Heading>
                  <Text fontSize="xs" fontFamily="mono" color={swissFgMuted} mt={0.5}>
                    {permissaoParaAlternar.nome}
                  </Text>
                </Box>
              </Flex>

              <Text fontSize="sm" color={swissFgSecondary} lineHeight="relaxed">
                {permissaoParaAlternar.ativo
                  ? 'Ao desativar esta permissão, todos os usuários e cargos (exceto ADMINISTRADOR) perderão imediatamente o acesso a esta ação. Os vínculos dos cargos são preservados para quando desejar reativar.'
                  : 'Ao reativar esta permissão, todos os cargos e usuários que já possuíam vínculo voltarão a ter acesso automaticamente.'}
              </Text>

              <HStack justify="flex-end" gap={2} pt={2}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  rounded="sm"
                  borderColor={swissBorder}
                  disabled={isAlternando}
                  onClick={() => setPermissaoParaAlternar(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  rounded="sm"
                  bg={permissaoParaAlternar.ativo ? 'rose.600' : 'emerald.600'}
                  color="white"
                  _hover={{ bg: permissaoParaAlternar.ativo ? 'rose.700' : 'emerald.700' }}
                  disabled={isAlternando}
                  onClick={confirmarAlternarStatus}
                >
                  {isAlternando && <Spinner size="xs" mr={1.5} />}
                  {permissaoParaAlternar.ativo ? 'Desativar' : 'Ativar'}
                </Button>
              </HStack>
            </Stack>
          </Box>
        </Flex>
      )}
    </ProtectedRoute>
  );
}
