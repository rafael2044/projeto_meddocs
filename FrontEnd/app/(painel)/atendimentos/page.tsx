'use client';

import { useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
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
import { Pagination } from '@/components/Pagination';
import { AtendimentoViewModal } from '@/components/atendimento/AtendimentoViewModal';
import { LaudoAihViewModal } from '@/components/atendimento/LaudoAihViewModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { maskCPF } from '@/utils/masks';
import { useAtendimentos } from './useAtendimentos';
import { SortableColumnHeader } from '@/components/SortableColumnHeader';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { StatusAtendimento } from '@/types/assistencial/atendimento';

type FiltroRapido = 'TODOS' | 'FINALIZADOS' | 'FATURAMENTO_PENDENTE' | 'COM_LAUDO';

export default function ProntuariosPage() {
  const {
    atendimentos,
    loading,
    erro,
    buscaCpf,
    setBuscaCpf,
    buscaNumFicha,
    setBuscaNumFicha,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    isModalOpen,
    setIsModalOpen,
    atendimentoSelecionado,
    setAtendimentoSelecionado,
    isLaudoModalOpen,
    setIsLaudoModalOpen,
    atendimentoParaLaudo,
    setAtendimentoParaLaudo,
    ordering,
    toggleSort,
    handleBusca,
    abrirFichaAtendimento,
    abrirLaudo,
    carregarAtendimentos,
  } = useAtendimentos();

  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');
  const [selecionadoId, setSelecionadoId] = useState<number | null>(null);

  const resumoPagina = useMemo(() => {
    const finalizados = atendimentos.filter(
      (a) =>
        a.status === StatusAtendimento.ATENDIMENTO_FINALIZADO ||
        a.status === StatusAtendimento.FATURAMENTO_FINALIZADO,
    ).length;
    const faturamentoPendente = atendimentos.filter(
      (a) => a.status === StatusAtendimento.FATURAMENTO_PENDENTE,
    ).length;
    const comLaudo = atendimentos.filter((a) => Boolean(a.laudo_aih?.id)).length;
    return { finalizados, faturamentoPendente, comLaudo };
  }, [atendimentos]);

  const atendimentosVisiveis = useMemo(() => {
    if (filtroRapido === 'FINALIZADOS') {
      return atendimentos.filter(
        (a) =>
          a.status === StatusAtendimento.ATENDIMENTO_FINALIZADO ||
          a.status === StatusAtendimento.FATURAMENTO_FINALIZADO,
      );
    }
    if (filtroRapido === 'FATURAMENTO_PENDENTE') {
      return atendimentos.filter((a) => a.status === StatusAtendimento.FATURAMENTO_PENDENTE);
    }
    if (filtroRapido === 'COM_LAUDO') {
      return atendimentos.filter((a) => Boolean(a.laudo_aih?.id));
    }
    return atendimentos;
  }, [atendimentos, filtroRapido]);

  const atendimentoAtivo = useMemo(
    () => atendimentos.find((a) => a.id === selecionadoId) ?? null,
    [atendimentos, selecionadoId],
  );

  const limparFiltros = () => {
    setBuscaCpf('');
    setBuscaNumFicha('');
    setFiltroRapido('TODOS');
    setPaginaAtual(1);
    carregarAtendimentos('', '', 1, ordering);
  };

  const metricas: { id: FiltroRapido; label: string; valor: number; nota: string }[] = [
    { id: 'TODOS', label: '01 / TOTAL', valor: totalRegistros, nota: 'Arquivo clínico' },
    { id: 'FINALIZADOS', label: '02 / FINALIZADOS', valor: resumoPagina.finalizados, nota: 'Nesta página' },
    {
      id: 'FATURAMENTO_PENDENTE',
      label: '03 / FATURAMENTO',
      valor: resumoPagina.faturamentoPendente,
      nota: 'Pendência de conta',
    },
    { id: 'COM_LAUDO', label: '04 / LAUDO AIH', valor: resumoPagina.comLaudo, nota: 'Documento emitido' },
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

  const formatarData = (dataStr?: string) => {
    if (!dataStr) return '—';
    return new Date(dataStr).toLocaleDateString('pt-BR');
  };

  return (
    <ProtectedRoute permission="atendimento:pagina">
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
              ARQUIVO CLÍNICO • MEDDOCS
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
              Atendimentos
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

        {/* Barra de Filtros Minimalista */}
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
            flexDirection={{ base: 'column', sm: 'row' }}
            alignItems={{ base: 'stretch', sm: 'center' }}
            gap={2}
            flex={1}
            maxW="620px"
          >
            <Box position="relative" flex={1}>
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
                <Icon icon="lucide:credit-card" width={14} height={14} />
              </Box>
              <Input
                type="text"
                placeholder="CPF do paciente..."
                value={buscaCpf}
                onChange={(e) => setBuscaCpf(maskCPF(e.target.value))}
                h="36px"
                pl={9}
                pr={buscaCpf ? 8 : 3}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                fontFamily="mono"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              {buscaCpf && (
                <IconButton
                  type="button"
                  aria-label="Limpar CPF"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={() => {
                    setBuscaCpf('');
                    setPaginaAtual(1);
                    carregarAtendimentos('', buscaNumFicha, 1, ordering);
                  }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <Box position="relative" w={{ base: 'full', sm: '180px' }}>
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
                <Icon icon="lucide:hash" width={14} height={14} />
              </Box>
              <Input
                type="text"
                placeholder="Nº da ficha..."
                value={buscaNumFicha}
                onChange={(e) => setBuscaNumFicha(e.target.value)}
                h="36px"
                pl={9}
                pr={buscaNumFicha ? 8 : 3}
                rounded="sm"
                bg={swissSurface}
                borderColor={swissBorder}
                color={swissFgPrimary}
                fontSize="xs"
                fontFamily="mono"
                _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
              />
              {buscaNumFicha && (
                <IconButton
                  type="button"
                  aria-label="Limpar número da ficha"
                  variant="ghost"
                  size="2xs"
                  position="absolute"
                  right={1.5}
                  top="50%"
                  transform="translateY(-50%)"
                  color={swissFgMuted}
                  onClick={() => {
                    setBuscaNumFicha('');
                    setPaginaAtual(1);
                    carregarAtendimentos(buscaCpf, '', 1, ordering);
                  }}
                >
                  <Icon icon="lucide:x" width={13} height={13} />
                </IconButton>
              )}
            </Box>

            <HStack gap={1.5} flexShrink={0}>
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
                <Icon icon="lucide:search" width={13} height={13} />
                Filtrar
              </Button>
              {(buscaCpf || buscaNumFicha || filtroRapido !== 'TODOS') && (
                <Button
                  type="button"
                  size="xs"
                  h="36px"
                  px={3}
                  rounded="sm"
                  bg={swissSurface}
                  borderWidth="1px"
                  borderColor={swissBorder}
                  color={swissFgSecondary}
                  fontWeight="600"
                  cursor="pointer"
                  _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                  onClick={limparFiltros}
                >
                  Limpar
                </Button>
              )}
            </HStack>
          </chakra.form>

          <HStack gap={2.5}>
            <Text fontSize="xs" fontFamily="mono" color={swissFgMuted}>
              {atendimentosVisiveis.length} exibidos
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
              onClick={() => carregarAtendimentos(buscaCpf, buscaNumFicha, paginaAtual, ordering)}
            >
              <Box display="inline-flex" animation={loading ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Faixa Contextual do Atendimento Selecionado */}
        {atendimentoAtivo && (
          <Flex
            px={{ base: 5, md: 7 }}
            py={2.5}
            bg={swissActiveBg}
            borderBottomWidth="1px"
            borderColor={swissBorder}
            justify="space-between"
            align="center"
            flexWrap="wrap"
            gap={3}
            flexShrink={0}
          >
            <HStack gap={3} minW={0}>
              <Box w="3px" h="28px" bg={swissAccent} flexShrink={0} />
              <Box minW={0}>
                <Text fontSize="xs" fontWeight="700" color={swissFgPrimary} truncate>
                  {atendimentoAtivo.paciente?.nome || 'Paciente'}
                </Text>
                <Text fontSize="11px" fontFamily="mono" color={swissFgMuted} truncate>
                  FICHA {atendimentoAtivo.num_ficha || '—'} • {formatarData(atendimentoAtivo.criado_em)} • Dr(a).{' '}
                  {atendimentoAtivo.profissional?.nome || '—'}
                </Text>
              </Box>
            </HStack>

            <HStack gap={1.5} flexWrap="wrap">
              <Button
                type="button"
                size="xs"
                h="30px"
                rounded="sm"
                bg={swissInk}
                color="white"
                cursor="pointer"
                _hover={{ bg: swissInkHover }}
                onClick={() => abrirFichaAtendimento(atendimentoAtivo.id)}
              >
                <Icon icon="lucide:eye" width={13} height={13} />
                Ver Ficha
              </Button>
              {atendimentoAtivo.laudo_aih?.id && <Button
                type="button"
                size="xs"
                h="30px"
                rounded="sm"
                bg={swissSurface}
                borderWidth="1px"
                borderColor={swissBorder}
                color={swissFgPrimary}
                cursor="pointer"
                _hover={{ borderColor: swissBorderStrong }}
                onClick={() => abrirLaudo(atendimentoAtivo.id)}
              >
                <Icon icon="lucide:file-text" width={13} height={13} />
                Laudo AIH · 2ª via
              </Button>}
              <IconButton
                type="button"
                aria-label="Fechar barra"
                size="2xs"
                variant="ghost"
                color={swissFgMuted}
                onClick={() => setSelecionadoId(null)}
              >
                <Icon icon="lucide:x" width={13} height={13} />
              </IconButton>
            </HStack>
          </Flex>
        )}

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full">
          {loading ? (
            <Box p={6}>
              <TableSkeleton rows={8} cols={6} />
            </Box>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                Não foi possível carregar os atendimentos
              </Text>
              <Text fontSize="xs" color={swissFgMuted} mt={1}>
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
                onClick={() => carregarAtendimentos(buscaCpf, buscaNumFicha, paginaAtual, ordering)}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : atendimentosVisiveis.length === 0 ? (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Nenhum atendimento encontrado"
                description="Não há registros clínicos para os critérios informados."
                icon={<Icon icon="lucide:clipboard-list" width={26} height={26} />}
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
                    label="MÉDICO"
                    field="profissional__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="QUEIXA PRINCIPAL"
                    field="queixa_principal"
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
                {atendimentosVisiveis.map((atendimento) => {
                  const nomePaciente = atendimento.paciente?.nome || 'Paciente';
                  const selecionado = selecionadoId === atendimento.id;
                  const isFaturamentoPendente =
                    atendimento.status === StatusAtendimento.FATURAMENTO_PENDENTE;
                  const isCancelada = atendimento.status === StatusAtendimento.CANCELADA;
                  const isFinalizado =
                    atendimento.status === StatusAtendimento.ATENDIMENTO_FINALIZADO ||
                    atendimento.status === StatusAtendimento.FATURAMENTO_FINALIZADO;
                  const possuiLaudo = Boolean(atendimento.laudo_aih?.id);

                  return (
                    <Table.Row
                      key={atendimento.id}
                      onClick={() => setSelecionadoId(selecionado ? null : atendimento.id)}
                      cursor="pointer"
                      bg={selecionado ? swissActiveBg : 'transparent'}
                      borderBottomWidth="1px"
                      borderColor={swissBorder}
                      boxShadow={
                        selecionado
                          ? {
                              base: 'inset 3px 0 0 0 var(--chakra-colors-brand-600)',
                              _dark: 'inset 3px 0 0 0 var(--chakra-colors-brand-400)',
                            }
                          : 'none'
                      }
                      transition="background-color 0.12s ease"
                      _hover={{ bg: selecionado ? swissActiveBg : swissHover }}
                    >
                      <Table.Cell px={4} py={3.5}>
                        <HStack gap={2.5}>
                          <Box
                            w={2}
                            h={2}
                            rounded="full"
                            bg={isCancelada ? 'rose.500' : isFaturamentoPendente ? 'amber.500' : isFinalizado ? 'emerald.500' : swissAccent}
                            flexShrink={0}
                            title={
                              isCancelada ? 'Ficha cancelada' : isFaturamentoPendente
                                ? 'Faturamento pendente'
                                : isFinalizado ? 'Atendimento finalizado' : 'Ficha em andamento'
                            }
                          />
                          <Box>
                            <Text
                              fontSize="xs"
                              fontFamily="mono"
                              fontWeight="700"
                              color={swissFgPrimary}
                              fontVariantNumeric="tabular-nums"
                            >
                              {atendimento.num_ficha || '—'}
                            </Text>
                            {isCancelada && <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={{ base: 'rose.600', _dark: 'rose.400' }}>CANCELADA</Text>}
                            {!isCancelada && !isFinalizado && !isFaturamentoPendente && (
                              <Text fontSize="10px" fontFamily="mono" fontWeight="700" color={swissAccent}>EM ANDAMENTO</Text>
                            )}
                            {possuiLaudo && (
                              <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                color={swissAccent}
                                letterSpacing="0.08em"
                              >
                                LAUDO AIH
                              </Text>
                            )}
                          </Box>
                        </HStack>
                      </Table.Cell>

                      <Table.Cell
                        px={4}
                        py={3.5}
                        fontFamily="mono"
                        fontSize="xs"
                        color={swissFgSecondary}
                        fontVariantNumeric="tabular-nums"
                      >
                        {formatarData(atendimento.criado_em)}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Box minW={0}>
                          <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} truncate>
                            {nomePaciente}
                          </Text>
                          {atendimento.paciente?.cpf && (
                            <Text fontSize="11px" fontFamily="mono" color={swissFgMuted}>
                              {maskCPF(atendimento.paciente.cpf)}
                            </Text>
                          )}
                        </Box>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                        Dr(a). {atendimento.profissional?.nome || '—'}
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5}>
                        <Text
                          fontSize="xs"
                          color={swissFgMuted}
                          truncate
                          maxW="xs"
                          title={atendimento.queixa_principal}
                        >
                          {atendimento.queixa_principal || '—'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={4} py={3.5} textAlign="right" onClick={(e) => e.stopPropagation()}>
                        <HStack justify="flex-end" gap={2.5}>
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
                            onClick={() => abrirFichaAtendimento(atendimento.id)}
                          >
                            Ficha
                          </chakra.button>
                          {possuiLaudo && <chakra.button
                            type="button"
                            fontSize="xs"
                            fontWeight="600"
                            color={swissAccent}
                            bg="transparent"
                            border="none"
                            cursor="pointer"
                            title="Imprimir segunda via do Laudo AIH"
                            _hover={{ color: swissFgPrimary }}
                            onClick={() => abrirLaudo(atendimento.id)}
                          >
                            Laudo AIH · 2ª via
                          </chakra.button>}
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

      {/* Modais */}
      <AtendimentoViewModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setAtendimentoSelecionado(null);
        }}
        atendimento={atendimentoSelecionado}
      />

      {isLaudoModalOpen && atendimentoParaLaudo?.laudo_aih?.id && (
        <LaudoAihViewModal
          isOpen
          laudoId={atendimentoParaLaudo.laudo_aih.id}
          onClose={() => {
            setIsLaudoModalOpen(false);
            setAtendimentoParaLaudo(null);
          }}
        />
      )}
    </ProtectedRoute>
  );
}
