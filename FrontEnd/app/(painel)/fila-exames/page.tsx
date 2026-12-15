'use client';

import { useMemo, useState } from 'react';
import {
  Badge,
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
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { CardSkeleton, EmptyState } from '@/components/Skeleton';
import { FichaExameViewModal } from '@/components/ficha-exame/FichaExameViewModal';
import { useFilaExames } from './useFilaExames';
import { StatusFichaExame } from '@/types/assistencial/fichaExame';
import { SortableColumnHeader, sortClientRows, useTableSort } from '@/components/SortableColumnHeader';

const statusColorPalettes: Record<StatusFichaExame, string> = {
  ABERTA: 'brand',
  EM_ANDAMENTO: 'amber',
  LAUDO_EMITIDO: 'purple',
  FINALIZADA: 'emerald',
  CANCELADA: 'rose',
};

const statusLabels: Record<StatusFichaExame, string> = {
  ABERTA: 'Aguardando Exame',
  EM_ANDAMENTO: 'Em Andamento',
  LAUDO_EMITIDO: 'Laudo Emitido',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
};

type FiltroTipo = 'TODOS' | 'ABERTA' | 'EM_ANDAMENTO' | 'LAUDO_EMITIDO';

const filtros: {
  label: string;
  value: FiltroTipo;
  icon: string;
  palette: string;
}[] = [
  { label: 'Todos', value: 'TODOS', icon: 'lucide:layers', palette: 'brand' },
  { label: 'Aguardando', value: 'ABERTA', icon: 'lucide:clock', palette: 'brand' },
  { label: 'Em Andamento', value: 'EM_ANDAMENTO', icon: 'lucide:activity', palette: 'amber' },
  { label: 'Laudo Emitido', value: 'LAUDO_EMITIDO', icon: 'lucide:file-check-2', palette: 'purple' },
];

export default function FilaExamesPage() {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const {
    fichasFiltradas,
    loading,
    erro,
    filtroTipo,
    setFiltroTipo,
    filtroData,
    setFiltroData,
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalRegistros,
    carregarFila,
    iniciarExame,
  } = useFilaExames();

  const [viewFichaId, setViewFichaId] = useState<number | null>(null);
  const { ordering, toggleSort } = useTableSort();
  const fichasOrdenadas = useMemo(
    () => sortClientRows(fichasFiltradas, ordering),
    [fichasFiltradas, ordering],
  );

  return (
    <ProtectedRoute permission="ficha_exame:pagina">
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH="0"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        borderTopWidth="2.5px"
        borderTopColor={{ base: 'brand.600', _dark: 'brand.400' }}
        rounded="md"
        overflow="hidden"
        color="fg.primary"
        style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
      >
        {/* CABEÇALHO EDITORIAL SWISS PRECISION */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap="3"
          px={{ base: 4, sm: 6 }}
          py="4"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.surface"
          flexShrink={0}
        >
          <Box>
            <Text
              fontFamily="mono"
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.18em"
              textTransform="uppercase"
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              mb="0.5"
            >
              DIAGNÓSTICO E EXAMES • MEDDOCS
            </Text>
            <Flex align="center" gap="2.5" wrap="wrap">
              <Heading
                as="h1"
                fontSize={{ base: 'xl', sm: '2xl' }}
                fontWeight="700"
                letterSpacing="-0.02em"
                lineHeight="1.15"
                color="fg.primary"
                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
              >
                Fila de Exames
              </Heading>
              {!loading && !erro && (
                <Badge
                  bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                  color={{ base: 'brand.700', _dark: 'brand.300' }}
                  borderWidth="1px"
                  borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                  rounded="sm"
                  px="2"
                  py="0.5"
                  fontFamily="mono"
                  fontVariantNumeric="tabular-nums"
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                >
                  {totalRegistros} {totalRegistros === 1 ? 'ficha' : 'fichas'}
                </Badge>
              )}
            </Flex>
            <Text fontSize="12px" color="fg.muted" mt="0.5">
              Fichas aguardando realização de exame ou emissão de laudo
            </Text>
          </Box>

          <Flex wrap="wrap" align="center" gap="2">
            {/* Filtro Data */}
            <Box position="relative">
              <Box
                position="absolute"
                left="3"
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                pointerEvents="none"
                zIndex="1"
                display="flex"
                alignItems="center"
              >
                <Icon icon="lucide:calendar" width={14} height={14} />
              </Box>
              <Input
                type="date"
                value={filtroData}
                onChange={(e) => {
                  setFiltroData(e.target.value);
                  setPaginaAtual(1);
                }}
                w="auto"
                pl="9"
                pr="3"
                h="36px"
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="sm"
                fontFamily="mono"
                fontVariantNumeric="tabular-nums"
                fontSize="12px"
                fontWeight="600"
                color="fg.primary"
                _focus={{
                  borderColor: 'brand.600',
                  outline: 'none',
                }}
              />
            </Box>

            {/* Toggle Grid / Lista */}
            <Flex
              align="center"
              bg="bg.subtle"
              p="0.5"
              rounded="sm"
              borderWidth="1px"
              borderColor="border.subtle"
              flexShrink={0}
              gap="0.5"
            >
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => setViewMode('grid')}
                px="3"
                h="30px"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                cursor="pointer"
                bg={viewMode === 'grid' ? 'bg.surface' : 'transparent'}
                color={viewMode === 'grid' ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.muted'}
                borderWidth="1px"
                borderColor={viewMode === 'grid' ? 'border.subtle' : 'transparent'}
                title="Visualização em Grade"
              >
                <Icon icon="lucide:layout-grid" width={14} height={14} />
                <Box as="span" display={{ base: 'none', sm: 'inline' }}>Cards</Box>
              </Button>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => setViewMode('list')}
                px="3"
                h="30px"
                rounded="sm"
                fontSize="12px"
                fontWeight="600"
                cursor="pointer"
                bg={viewMode === 'list' ? 'bg.surface' : 'transparent'}
                color={viewMode === 'list' ? { base: 'brand.700', _dark: 'brand.300' } : 'fg.muted'}
                borderWidth="1px"
                borderColor={viewMode === 'list' ? 'border.subtle' : 'transparent'}
                title="Visualização em Lista"
              >
                <Icon icon="lucide:list" width={14} height={14} />
                <Box as="span" display={{ base: 'none', sm: 'inline' }}>Lista</Box>
              </Button>
            </Flex>

            {/* Atualizar */}
            <IconButton
              type="button"
              aria-label="Atualizar lista"
              title="Atualizar lista"
              variant="outline"
              size="sm"
              h="36px"
              w="36px"
              rounded="sm"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
              onClick={() => carregarFila()}
            >
              <Box
                display="inline-flex"
                color={loading ? 'brand.600' : undefined}
                css={loading ? { animation: 'spin 1s linear infinite' } : undefined}
              >
                <Icon icon="lucide:refresh-cw" width={15} height={15} />
              </Box>
            </IconButton>
          </Flex>
        </Flex>

        {/* FAIXA DE FILTROS DE STATUS (DIVISÓRIA 1PX) */}
        <SimpleGrid
          columns={{ base: 2, sm: 4 }}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg="bg.subtle"
          flexShrink={0}
        >
          {filtros.map((f, idx) => {
            const isActive = filtroTipo === f.value;
            return (
              <chakra.button
                key={f.value}
                type="button"
                onClick={() => {
                  setFiltroTipo(f.value);
                  setPaginaAtual(1);
                }}
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                gap="2.5"
                px="4"
                py="3"
                bg={isActive ? { base: 'brand.50/80', _dark: 'brand.950/35' } : 'transparent'}
                borderRightWidth={{ base: idx % 2 === 0 ? '1px' : '0', sm: idx < filtros.length - 1 ? '1px' : '0' }}
                borderBottomWidth={{ base: idx < 2 ? '1px' : '0', sm: '0' }}
                borderColor="border.subtle"
                position="relative"
                cursor="pointer"
                transition="background-color 0.15s"
                textAlign="left"
                _hover={{ bg: isActive ? { base: 'brand.50/80', _dark: 'brand.950/35' } : 'bg.surface' }}
              >
                {isActive && (
                  <Box
                    position="absolute"
                    bottom="0"
                    left="0"
                    right="0"
                    h="2px"
                    bg={{ base: 'brand.600', _dark: 'brand.400' }}
                  />
                )}
                <HStack gap="2.5" minW="0">
                  <Text
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    color={isActive ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                  >
                    0{idx + 1}
                  </Text>
                  <Box color={{ base: `${f.palette}.600`, _dark: `${f.palette}.400` }} flexShrink={0}>
                    <Icon icon={f.icon} width={14} height={14} />
                  </Box>
                  <Text
                    fontFamily="mono"
                    fontSize="11px"
                    fontWeight="700"
                    letterSpacing="0.06em"
                    textTransform="uppercase"
                    color={isActive ? 'fg.primary' : 'fg.secondary'}
                    truncate
                  >
                    {f.label}
                  </Text>
                </HStack>
                {isActive && (
                  <Box w="1.5" h="1.5" rounded="full" bg={{ base: 'brand.600', _dark: 'brand.400' }} flexShrink={0} />
                )}
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* CONTEÚDO DA FILA */}
        <Box flex="1" minH="0" overflowY="auto" overflowX="auto" bg="bg.canvas">
          {loading ? (
            <SimpleGrid p="5" columns={{ base: 1, sm: 2, lg: 3 }} gap="4">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </SimpleGrid>
          ) : erro ? (
            <Flex h="full" direction="column" align="center" justify="center" p="8" textAlign="center">
              <Flex
                w="12"
                h="12"
                rounded="sm"
                bg={{ base: 'rose.50', _dark: 'rose.950/40' }}
                borderWidth="1px"
                borderColor={{ base: 'rose.200', _dark: 'rose.800' }}
                color={{ base: 'rose.600', _dark: 'rose.400' }}
                align="center"
                justify="center"
                mb="3"
              >
                <Icon icon="lucide:alert-triangle" width={22} height={22} />
              </Flex>
              <Text fontSize="sm" fontWeight="600" color="fg.primary">
                Não foi possível carregar a fila de exames
              </Text>
              <Text fontSize="xs" color="fg.muted" mt="1" maxW="md">
                {erro}
              </Text>
            </Flex>
          ) : fichasFiltradas.length === 0 ? (
            <Flex h="full" align="center" justify="center" p="8">
              <EmptyState
                title="Nenhuma ficha na fila"
                description="Não há fichas de exame aguardando para os filtros selecionados."
                icon={<Icon icon="healthicons:radiology-outline" width={28} height={28} />}
              />
            </Flex>
          ) : viewMode === 'grid' ? (
            <SimpleGrid p="5" columns={{ base: 1, sm: 2, lg: 3 }} gap="4">
              {fichasOrdenadas.map((ficha) => {
                const dataObj = new Date(ficha.data_abertura);
                const horaFormatada = dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const nomePaciente = ficha.paciente?.nome || `Paciente #${ficha.paciente_id}`;
                const iniciais = nomePaciente
                  .trim()
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p: string) => p[0]?.toUpperCase())
                  .join('');

                return (
                  <Flex
                    key={ficha.id}
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    rounded="sm"
                    p="4"
                    position="relative"
                    overflow="hidden"
                    direction="column"
                    justify="space-between"
                    gap="4"
                    transition="border-color 0.15s"
                    _hover={{
                      borderColor: 'border.strong',
                    }}
                  >
                    <Box>
                      <Flex justify="space-between" align="center" mb="3.5" gap="2">
                        <Flex align="center" gap="1.5" wrap="wrap">
                          <Badge
                            colorPalette="brand"
                            variant="subtle"
                            rounded="sm"
                            px="2"
                            py="0.5"
                            fontFamily="mono"
                            fontVariantNumeric="tabular-nums"
                            fontSize="10px"
                            fontWeight="700"
                            display="inline-flex"
                            alignItems="center"
                            gap="1"
                          >
                            <Icon icon="lucide:clock" width={11} height={11} />
                            {horaFormatada}
                          </Badge>
                          <Badge
                            colorPalette={statusColorPalettes[ficha.status]}
                            variant="subtle"
                            rounded="sm"
                            px="2"
                            py="0.5"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            letterSpacing="0.04em"
                            textTransform="uppercase"
                          >
                            {statusLabels[ficha.status]}
                          </Badge>
                        </Flex>
                        <Badge
                          bg="bg.subtle"
                          borderWidth="1px"
                          borderColor="border.subtle"
                          color="fg.secondary"
                          rounded="sm"
                          px="2"
                          py="0.5"
                          fontSize="10px"
                          fontWeight="700"
                          fontFamily="mono"
                          fontVariantNumeric="tabular-nums"
                          flexShrink={0}
                        >
                          #{ficha.num_ficha}
                        </Badge>
                      </Flex>

                      <Flex align="flex-start" gap="3">
                        <Flex
                          w="9"
                          h="9"
                          rounded="sm"
                          bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                          borderWidth="1px"
                          borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                          color={{ base: 'brand.700', _dark: 'brand.300' }}
                          align="center"
                          justify="center"
                          fontFamily="mono"
                          fontWeight="700"
                          fontSize="12px"
                          flexShrink={0}
                        >
                          {iniciais || 'P'}
                        </Flex>
                        <Box minW="0" flex="1">
                          <Text as="h3" fontSize="13px" fontWeight="700" color="fg.primary" truncate title={nomePaciente}>
                            {nomePaciente}
                          </Text>
                          <Text fontSize="12px" fontWeight="500" color="fg.secondary" mt="0.5" truncate>
                            {ficha.tipo_exame?.nome || '-'} &bull; {ficha.exame?.nome || '-'}
                          </Text>
                          <Text fontSize="11px" color="fg.muted" mt="0.5" truncate>
                            Dr(a). {ficha.profissional?.nome || '-'}
                          </Text>
                        </Box>
                      </Flex>
                    </Box>

                    <HStack gap="2" pt="3" borderTopWidth="1px" borderColor="border.subtle">
                      <Can permission="ficha_exame:status">
                        {(ficha.status === 'ABERTA' || ficha.status === 'EM_ANDAMENTO' || ficha.status === 'LAUDO_EMITIDO') && (
                          <Button
                            type="button"
                            flex="1"
                            size="sm"
                            colorPalette="brand"
                            bg="brand.600"
                            color="white"
                            h="34px"
                            px="3.5"
                            rounded="sm"
                            fontSize="12px"
                            fontWeight="600"
                            cursor="pointer"
                            _hover={{ bg: 'brand.700' }}
                            onClick={() => iniciarExame(ficha)}
                          >
                            <Icon
                              icon={ficha.status === 'LAUDO_EMITIDO' ? 'lucide:check-circle' : 'lucide:play'}
                              width={14}
                              height={14}
                            />
                            {ficha.status === 'ABERTA'
                              ? 'Iniciar Exame'
                              : ficha.status === 'LAUDO_EMITIDO'
                                ? 'Finalizar Ficha'
                                : 'Continuar Exame'}
                          </Button>
                        )}
                      </Can>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        bg="bg.surface"
                        color="fg.secondary"
                        borderColor="border.subtle"
                        h="34px"
                        px="3"
                        rounded="sm"
                        fontSize="12px"
                        fontWeight="600"
                        cursor="pointer"
                        _hover={{ bg: 'bg.subtle', borderColor: 'border.strong', color: 'fg.primary' }}
                        onClick={() => setViewFichaId(ficha.id)}
                        title="Ver Ficha"
                      >
                        <Icon icon="lucide:eye" width={14} height={14} />
                        Ficha
                      </Button>
                    </HStack>
                  </Flex>
                );
              })}
            </SimpleGrid>
          ) : (
            /* VIEW EM LISTA (TABELA) */
            <Table.Root size="sm" minW="800px" interactive bg="bg.surface">
              <Table.Header
                position="sticky"
                top="0"
                zIndex="10"
                bg="bg.subtle"
                borderBottomWidth="1px"
                borderColor="border.subtle"
              >
                <Table.Row bg="transparent">
                  <SortableColumnHeader
                    label="Paciente"
                    field="paciente__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="Horário / Status"
                    field="data_abertura"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <SortableColumnHeader
                    label="Exame / Profissional"
                    field="exame__nome"
                    ordering={ordering}
                    onSort={toggleSort}
                  />
                  <Table.ColumnHeader
                    px="5"
                    py="3"
                    fontFamily="mono"
                    fontSize="10px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                    textAlign="right"
                  >
                    Ações
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {fichasOrdenadas.map((ficha) => {
                  const dataObj = new Date(ficha.data_abertura);
                  const horaFormatada = dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                  const nomePaciente = ficha.paciente?.nome || `Paciente #${ficha.paciente_id}`;
                  const iniciais = nomePaciente
                    .trim()
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p: string) => p[0]?.toUpperCase())
                    .join('');

                  return (
                    <Table.Row
                      key={ficha.id}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                      _hover={{ bg: 'bg.subtle' }}
                      transition="background 0.15s"
                    >
                      <Table.Cell px="5" py="3">
                        <HStack gap="3">
                          <Flex
                            w="8"
                            h="8"
                            bg={{ base: 'brand.50', _dark: 'brand.950/50' }}
                            borderWidth="1px"
                            borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                            color={{ base: 'brand.700', _dark: 'brand.300' }}
                            rounded="sm"
                            align="center"
                            justify="center"
                            fontFamily="mono"
                            fontWeight="700"
                            fontSize="11px"
                            flexShrink={0}
                          >
                            {iniciais || 'P'}
                          </Flex>
                          <Box minW="0">
                            <Text fontWeight="600" color="fg.primary" fontSize="13px" truncate>
                              {nomePaciente}
                            </Text>
                            <Text fontSize="10px" color="fg.muted" mt="0.5" fontFamily="mono" fontVariantNumeric="tabular-nums">
                              FICHA #{ficha.num_ficha}
                            </Text>
                          </Box>
                        </HStack>
                      </Table.Cell>
                      <Table.Cell px="5" py="3">
                        <Flex align="center" gap="2" wrap="wrap">
                          <HStack gap="1" fontFamily="mono" fontSize="12px" fontWeight="600" color="fg.secondary" fontVariantNumeric="tabular-nums">
                            <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                              <Icon icon="lucide:clock" width={13} height={13} />
                            </Box>
                            <Text>{horaFormatada}</Text>
                          </HStack>
                          <Badge
                            colorPalette={statusColorPalettes[ficha.status]}
                            variant="subtle"
                            rounded="sm"
                            px="2"
                            py="0.5"
                            fontFamily="mono"
                            fontSize="10px"
                            fontWeight="700"
                            letterSpacing="0.04em"
                            textTransform="uppercase"
                          >
                            {statusLabels[ficha.status]}
                          </Badge>
                        </Flex>
                      </Table.Cell>
                      <Table.Cell px="5" py="3">
                        <Flex direction="column">
                          <Text fontSize="12px" fontWeight="600" color="fg.primary">
                            {ficha.tipo_exame?.nome || '-'} &bull; {ficha.exame?.nome || '-'}
                          </Text>
                          <Text fontSize="11px" color="fg.muted" mt="0.5">
                            Dr(a). {ficha.profissional?.nome || '-'}
                          </Text>
                        </Flex>
                      </Table.Cell>
                      <Table.Cell px="5" py="3" textAlign="right">
                        <HStack justify="flex-end" gap="1.5">
                          <Can permission="ficha_exame:status">
                            {(ficha.status === 'ABERTA' || ficha.status === 'EM_ANDAMENTO' || ficha.status === 'LAUDO_EMITIDO') && (
                              <Button
                                type="button"
                                size="xs"
                                h="30px"
                                variant="subtle"
                                colorPalette="brand"
                                rounded="sm"
                                px="2.5"
                                fontSize="11px"
                                fontWeight="600"
                                cursor="pointer"
                                onClick={() => iniciarExame(ficha)}
                              >
                                <Icon
                                  icon={ficha.status === 'LAUDO_EMITIDO' ? 'lucide:check-circle' : 'lucide:play'}
                                  width={13}
                                  height={13}
                                />
                                {ficha.status === 'ABERTA'
                                  ? 'Iniciar'
                                  : ficha.status === 'LAUDO_EMITIDO'
                                    ? 'Finalizar'
                                    : 'Continuar'}
                              </Button>
                            )}
                          </Can>
                          <IconButton
                            type="button"
                            aria-label="Ver Ficha"
                            title="Ver Ficha"
                            size="xs"
                            h="30px"
                            w="30px"
                            variant="ghost"
                            rounded="sm"
                            color="fg.muted"
                            cursor="pointer"
                            _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                            onClick={() => setViewFichaId(ficha.id)}
                          >
                            <Icon icon="lucide:eye" width={15} height={15} />
                          </IconButton>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          )}
        </Box>

        {/* PAGINAÇÃO */}
        {!loading && !erro && (
          <Box
            px="5"
            py="3"
            bg="bg.subtle"
            borderTopWidth="1px"
            borderColor="border.subtle"
            flexShrink={0}
            mt="auto"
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
        isOpen={!!viewFichaId}
        onClose={() => setViewFichaId(null)}
        fichaId={viewFichaId}
      />
    </ProtectedRoute>
  );
}
