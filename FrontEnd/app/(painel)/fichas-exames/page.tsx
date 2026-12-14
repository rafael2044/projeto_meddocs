'use client';

import { useMemo, useState } from 'react';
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
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useFichasExames } from './useFichasExames';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { StatusFichaExame } from '@/types/assistencial/fichaExame';
import { FichaExameViewModal } from '@/components/ficha-exame/FichaExameViewModal';
import { LaudoViewModal } from '@/components/ficha-exame/LaudoViewModal';

type FiltroRapido = 'TODOS' | 'COM_LAUDO' | 'EM_ABERTO' | 'FINALIZADAS';

const statusLabels: Record<StatusFichaExame, string> = {
  ABERTA: 'ABERTA',
  EM_ANDAMENTO: 'EM ANDAMENTO',
  LAUDO_EMITIDO: 'LAUDO EMITIDO',
  FINALIZADA: 'FINALIZADA',
  CANCELADA: 'CANCELADA',
};

const statusTextColors: Record<StatusFichaExame, { base: string; _dark: string }> = {
  ABERTA: { base: 'brand.700', _dark: 'brand.400' },
  EM_ANDAMENTO: { base: 'amber.700', _dark: 'amber.400' },
  LAUDO_EMITIDO: { base: 'purple.700', _dark: 'purple.400' },
  FINALIZADA: { base: 'emerald.700', _dark: 'emerald.400' },
  CANCELADA: { base: 'rose.600', _dark: 'rose.400' },
};

const statusDotColors: Record<StatusFichaExame, string> = {
  ABERTA: 'brand.500',
  EM_ANDAMENTO: 'amber.500',
  LAUDO_EMITIDO: 'purple.500',
  FINALIZADA: '#10B981',
  CANCELADA: 'rose.500',
};

export default function FichasExamesPage() {
  const {
    fichas,
    loading,
    erro,
    buscaNumFicha,
    setBuscaNumFicha,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    isViewModalOpen,
    setIsViewModalOpen,
    fichaSelecionadaId,
    laudoSelecionadoId,
    isLaudoModalOpen,
    setIsLaudoModalOpen,
    ordering,
    toggleSort,
    handleBusca,
    abrirFicha,
    abrirLaudo,
    carregarFichas,
  } = useFichasExames();

  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');

  const limparBusca = () => {
    setBuscaNumFicha('');
    setFiltroRapido('TODOS');
    setPaginaAtual(1);
    carregarFichas('', 1, ordering);
  };

  const resumoPagina = useMemo(() => {
    const comLaudo = fichas.filter((f) => Boolean(f.laudos && f.laudos.length > 0)).length;
    const emAberto = fichas.filter((f) => f.status === 'ABERTA' || f.status === 'EM_ANDAMENTO').length;
    const finalizadas = fichas.filter((f) => f.status === 'FINALIZADA').length;
    return { comLaudo, emAberto, finalizadas };
  }, [fichas]);

  const fichasVisiveis = useMemo(() => {
    if (filtroRapido === 'COM_LAUDO') {
      return fichas.filter((f) => Boolean(f.laudos && f.laudos.length > 0));
    }
    if (filtroRapido === 'EM_ABERTO') {
      return fichas.filter((f) => f.status === 'ABERTA' || f.status === 'EM_ANDAMENTO');
    }
    if (filtroRapido === 'FINALIZADAS') {
      return fichas.filter((f) => f.status === 'FINALIZADA');
    }
    return fichas;
  }, [fichas, filtroRapido]);

  const metricas: { id: FiltroRapido; label: string; valor: number; nota: string }[] = [
    { id: 'TODOS', label: '01 / TOTAL', valor: totalRegistros, nota: 'Histórico geral' },
    { id: 'COM_LAUDO', label: '02 / COM LAUDO', valor: resumoPagina.comLaudo, nota: 'Laudo disponível' },
    { id: 'EM_ABERTO', label: '03 / EM ABERTO', valor: resumoPagina.emAberto, nota: 'Aguardando conclusão' },
    { id: 'FINALIZADAS', label: '04 / FINALIZADAS', valor: resumoPagina.finalizadas, nota: 'Nesta página' },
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
    <ProtectedRoute permission="ficha_exame:pagina">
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
              CONSULTA E REIMPRESSÃO • MEDDOCS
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
              Fichas de Exames e Laudos
            </Heading>
          </Box>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 2, md: 4 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {metricas.map((m, idx) => {
            const active = filtroRapido === m.id;
            return (
              <chakra.button
                key={m.id}
                type="button"
                onClick={() => setFiltroRapido(m.id)}
                textAlign="left"
                px={{ base: 4, md: 6 }}
                py={3.5}
                bg={active ? swissActiveBg : 'transparent'}
                borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0px', md: idx < 3 ? '1px' : '0px' }}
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
                <Icon icon="lucide:hash" width={14} height={14} />
              </Box>
              <Input
                type="text"
                placeholder="Buscar por Nº da Ficha..."
                value={buscaNumFicha}
                onChange={(e) => setBuscaNumFicha(e.target.value)}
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
              {buscaNumFicha && (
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
              Buscar
            </Button>
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {fichasVisiveis.length} exibidos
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
              onClick={() => carregarFichas(buscaNumFicha, paginaAtual, ordering)}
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
              <TableSkeleton rows={10} cols={6} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                Não foi possível carregar as fichas de exames
              </Text>
              <Text fontSize="xs" color={swissFgMuted} mt={1} maxW="md">
                {erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => carregarFichas(buscaNumFicha, paginaAtual, ordering)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : fichasVisiveis.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Nenhuma ficha encontrada"
                description="Informe o número da ficha para buscar ou selecione outro filtro na faixa superior."
                icon={<Icon icon="lucide:file-search" width={26} height={26} />}
              />
            </Flex>
          ) : (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader
                    label="Nº FICHA"
                    field="num_ficha"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="DATA"
                    field="criado_em"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="PACIENTE"
                    field="paciente__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="EXAME"
                    field="exame__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="STATUS"
                    field="status"
                    ordering={ordering}
                    onSort={toggleSort}
                    align="center"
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
                {fichasVisiveis.map((ficha) => {
                  const nomePaciente = ficha.paciente?.nome || `Paciente #${ficha.paciente_id}`;

                  return (
                    <Table.Row
                      key={ficha.id}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      transition="background-color 0.12s ease"
                      _hover={{ bg: swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <Text
                          fontFamily="mono"
                          fontSize="xs"
                          fontWeight="700"
                          color={swissFgPrimary}
                          fontVariantNumeric="tabular-nums"
                        >
                          #{ficha.num_ficha}
                        </Text>
                      </Table.Cell>

                      <Table.Cell
                        px={4}
                        py={3.5}
                        fontFamily="mono"
                        fontSize="xs"
                        color={swissFgSecondary}
                        fontVariantNumeric="tabular-nums"
                      >
                        {new Date(ficha.data_abertura).toLocaleDateString('pt-BR')}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box
                            w={2}
                            h={2}
                            rounded="full"
                            bg={statusDotColors[ficha.status]}
                            flexShrink={0}
                          />
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                            {nomePaciente}
                          </Text>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text fontSize="xs" fontWeight="500" color={swissFgSecondary}>
                          {ficha.tipo_exame?.nome && ficha.exame?.nome
                            ? `${ficha.tipo_exame.nome} — ${ficha.exame.nome}`
                            : ficha.exame?.nome || ficha.tipo_exame?.nome || '—'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="center">
                        <Text
                          fontSize="11px"
                          fontFamily="mono"
                          fontWeight="700"
                          letterSpacing="0.06em"
                          color={statusTextColors[ficha.status]}
                        >
                          {statusLabels[ficha.status]}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right">
                        <HStack justify="flex-end" gap={1.5}>
                          <Button
                            type="button"
                            size="xs"
                            h="30px"
                            px={2.5}
                            rounded="sm"
                            bg={swissSurface}
                            borderWidth="1px"
                            borderColor={swissBorder}
                            color={swissFgPrimary}
                            fontSize="xs"
                            fontWeight="600"
                            cursor="pointer"
                            _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                            onClick={() => abrirFicha(ficha.id)}
                            title="Imprimir Ficha"
                          >
                            <Icon icon="lucide:file-text" width={13} height={13} />
                            Ficha
                          </Button>
                          {ficha.laudos && ficha.laudos.length > 0 && (
                            <Button
                              type="button"
                              size="xs"
                              h="30px"
                              px={2.5}
                              rounded="sm"
                              bg={swissInk}
                              color="white"
                              fontSize="xs"
                              fontWeight="600"
                              cursor="pointer"
                              _hover={{ bg: swissInkHover }}
                              onClick={() => abrirLaudo(ficha.laudos![0].id)}
                              title="Imprimir Laudo"
                            >
                              <Icon icon="lucide:file-check" width={13} height={13} />
                              Laudo
                            </Button>
                          )}
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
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

      <FichaExameViewModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        fichaId={fichaSelecionadaId}
      />

      <LaudoViewModal
        isOpen={isLaudoModalOpen}
        onClose={() => setIsLaudoModalOpen(false)}
        laudoId={laudoSelecionadoId}
      />
    </ProtectedRoute>
  );
}
