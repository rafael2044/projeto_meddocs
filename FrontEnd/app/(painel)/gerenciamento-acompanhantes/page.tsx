'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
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
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { SortableColumnHeader, useTableSort, sortClientRows } from '@/components/SortableColumnHeader';
import { GerenciarAcompanhanteModal } from '@/components/internacao/GerenciarAcompanhanteModal';
import { acompanhanteService } from '@/services/acompanhanteService';
import type { InternacaoAcompanhantes } from '@/types/internacao/internacao';
import type { PaginatedResponse } from '@/types/core/paginacao';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 20;

function GerenciamentoAcompanhantes() {
  const [busca, setBusca] = useState('');
  const [consulta, setConsulta] = useState({ termo: '', pagina: 1 });
  const [resultado, setResultado] = useState<{
    consulta: typeof consulta;
    fichas?: PaginatedResponse<InternacaoAcompanhantes>;
    erro?: string;
  }>();
  const [ficha, setFicha] = useState<InternacaoAcompanhantes>();
  const atual = resultado?.consulta === consulta ? resultado : undefined;
  const { ordering, toggleSort } = useTableSort();
  const fichasOrdenadas = useMemo(
    () => sortClientRows(atual?.fichas?.dados ?? [], ordering),
    [atual?.fichas?.dados, ordering],
  );

  const resumo = useMemo(() => {
    const setores = new Set(fichasOrdenadas.map((f) => f.setor?.nome).filter(Boolean)).size;
    return {
      total: atual?.fichas?.total ?? 0,
      naPagina: fichasOrdenadas.length,
      setores,
    };
  }, [atual?.fichas?.total, fichasOrdenadas]);

  useEffect(() => {
    const controller = new AbortController();
    void acompanhanteService
      .listarInternacoesAtivas(
        consulta.termo,
        (consulta.pagina - 1) * LIMITE,
        LIMITE,
        controller.signal,
      )
      .then((fichas) => {
        if (controller.signal.aborted) return;
        const ultimaPagina = Math.max(1, fichas.total_paginas);
        if (consulta.pagina > ultimaPagina) setConsulta({ ...consulta, pagina: ultimaPagina });
        else setResultado({ consulta, fichas });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResultado({
            consulta,
            erro: getApiErrorMessage(error, 'Não foi possível carregar os pacientes internados.'),
          });
      });
    return () => controller.abort();
  }, [consulta]);

  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setConsulta({ termo: busca.trim(), pagina: 1 });
  }

  const limparBusca = () => {
    setBusca('');
    setConsulta({ termo: '', pagina: 1 });
  };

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

  const metricas = [
    { id: 'total', label: '01 / INTERNADOS', valor: resumo.total, nota: 'Internações ativas' },
    { id: 'pagina', label: '02 / NESTA PÁGINA', valor: resumo.naPagina, nota: 'Fichas exibidas' },
    { id: 'setores', label: '03 / ENFERMARIAS', valor: resumo.setores, nota: 'Setores nesta página' },
  ];

  return (
    <>
      <Flex
        as="section"
        aria-label="Pacientes internados"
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
              INTERNAÇÃO &amp; VISITAS • MEDDOCS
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
              Gerenciamento de Acompanhantes
            </Heading>
          </Box>
        </Flex>

        {/* Faixa de Métricas em Grade 1px */}
        <SimpleGrid
          columns={{ base: 1, sm: 3 }}
          borderBottomWidth="1px"
          borderColor={swissBorder}
          flexShrink={0}
        >
          {metricas.map((m, idx) => (
            <Box
              key={m.id}
              px={{ base: 4, md: 6 }}
              py={3.5}
              borderRightWidth={{ base: '0px', sm: idx < 2 ? '1px' : '0px' }}
              borderBottomWidth={{ base: idx < 2 ? '1px' : '0px', sm: '0px' }}
              borderColor={swissBorder}
            >
              <Text
                fontSize="10px"
                fontFamily="mono"
                fontWeight="700"
                letterSpacing="0.1em"
                color={swissFgMuted}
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
          <chakra.form onSubmit={buscar} display="flex" alignItems="center" gap={2} flex={1} maxW="540px">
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
                type="search"
                aria-label="Paciente ou ficha de internação"
                value={busca}
                maxLength={150}
                placeholder="Buscar por nome do paciente ou número da ficha..."
                onChange={(event) => setBusca(event.target.value)}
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
              {(busca || consulta.termo) && (
                <IconButton
                  type="button"
                  title="Limpar busca"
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
              {fichasOrdenadas.length} exibidos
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
              disabled={!atual}
              cursor="pointer"
              _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
              onClick={() => setConsulta({ ...consulta })}
            >
              <Box display="inline-flex" animation={!atual ? 'spin 1s linear infinite' : undefined}>
                <Icon icon="lucide:refresh-cw" width={14} height={14} />
              </Box>
            </IconButton>
          </HStack>
        </Flex>

        {/* Tabela Editorial */}
        <Box flex={1} minH={0} overflowX="auto" overflowY="auto" w="full" aria-busy={!atual}>
          {!atual ? (
            <Box p={6}>
              <TableSkeleton cols={5} />
            </Box>
          ) : atual.erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
              <Text role="alert" fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                {atual.erro}
              </Text>
              <Button
                type="button"
                size="xs"
                mt={3}
                rounded="sm"
                bg={swissInk}
                color="white"
                _hover={{ bg: swissInkHover }}
                onClick={() => setConsulta({ ...consulta })}
              >
                Tentar novamente
              </Button>
            </Flex>
          ) : atual.fichas?.dados.length ? (
            <Table.Root size="sm" w="full" whiteSpace="nowrap">
              <Table.Header position="sticky" top={0} bg={swissSubtle} zIndex={5}>
                <Table.Row borderBottomWidth="1px" borderColor={swissBorderStrong}>
                  <SortableColumnHeader label="PACIENTE" field="paciente.nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="FICHA" field="num_ficha" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="ENFERMARIA" field="setor.nome" ordering={ordering} onSort={toggleSort} />
                  <SortableColumnHeader label="LEITO" field="leito.numero" ordering={ordering} onSort={toggleSort} />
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
                {fichasOrdenadas.map((item) => (
                  <Table.Row
                    key={item.id}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    transition="background-color 0.12s ease"
                    _hover={{ bg: swissHover }}
                  >
                    <Table.Cell minW={40} px={4} py={3.5}>
                      <HStack gap={2.5}>
                        <Box w={2} h={2} rounded="full" bg={swissAccent} flexShrink={0} />
                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                          {item.paciente.nome}
                        </Text>
                      </HStack>
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5} fontSize="xs" fontFamily="mono" color={swissFgSecondary}>
                      #{item.num_ficha}
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5} fontSize="xs" color={swissFgSecondary}>
                      {item.setor.nome}
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5} fontSize="xs" fontFamily="mono" fontWeight="600" color={swissFgPrimary}>
                      {item.leito.numero}
                    </Table.Cell>
                    <Table.Cell px={4} py={3.5} textAlign="right">
                      <Button
                        type="button"
                        size="xs"
                        h="30px"
                        px={3}
                        rounded="sm"
                        bg="transparent"
                        color={swissFgPrimary}
                        borderWidth="1px"
                        borderColor={swissBorder}
                        fontSize="xs"
                        fontWeight="600"
                        whiteSpace="nowrap"
                        cursor="pointer"
                        _hover={{ borderColor: swissBorderStrong, bg: swissSubtle }}
                        aria-haspopup="dialog"
                        aria-label={`Gerenciar acompanhante de ${item.paciente.nome}, ficha ${item.num_ficha}`}
                        onClick={() => setFicha(item)}
                      >
                        <Icon icon="lucide:users" width={13} height={13} />
                        Acompanhantes
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          ) : (
            <Flex h="full" align="center" justify="center" p={8}>
              <EmptyState
                title="Nenhum paciente internado encontrado"
                description={
                  consulta.termo
                    ? 'Tente outro nome ou número de ficha.'
                    : 'Não há internações ativas na unidade.'
                }
                icon={<Icon icon="lucide:bed-double" width={26} height={26} />}
              />
            </Flex>
          )}
        </Box>

        {/* Paginação Fixa no Rodapé */}
        {atual?.fichas && atual.fichas.total > 0 && (
          <chakra.footer
            px={{ base: 5, md: 7 }}
            py={3}
            bg={swissSubtle}
            borderTopWidth="1px"
            borderColor={swissBorder}
            flexShrink={0}
          >
            <Pagination
              paginaAtual={atual.fichas.pagina_atual}
              totalPaginas={atual.fichas.total_paginas}
              totalRegistros={atual.fichas.total}
              onPageChange={(pagina) => setConsulta({ ...consulta, pagina })}
            />
          </chakra.footer>
        )}
      </Flex>

      {ficha && (
        <GerenciarAcompanhanteModal
          key={ficha.id}
          ficha={ficha}
          fechar={() => setFicha(undefined)}
        />
      )}
    </>
  );
}

export default function GerenciamentoAcompanhantesPage() {
  return (
    <ProtectedRoute permissions={['acompanhante:pagina', 'acompanhante:ler']} matchAll>
      <GerenciamentoAcompanhantes />
    </ProtectedRoute>
  );
}
