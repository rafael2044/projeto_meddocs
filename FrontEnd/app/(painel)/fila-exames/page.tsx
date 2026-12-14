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
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH="0" gap="4" color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', lg: 'row' }}
          align={{ base: 'stretch', lg: 'center' }}
          justify="space-between"
          gap="3"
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
              <Icon icon="ic:baseline-queue-play-next" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap="2.5" wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Fila de Exames
                </Heading>
                {!loading && !erro && (
                  <Badge
                    colorPalette="brand"
                    variant="subtle"
                    rounded="full"
                    px="2.5"
                    py="0.5"
                    fontSize="xs"
                    fontWeight="semibold"
                  >
                    {totalRegistros} {totalRegistros === 1 ? 'ficha' : 'fichas'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                Fichas aguardando realização de exame ou emissão de laudo
              </Text>
            </Box>
          </Flex>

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
                h="38px"
                bg="bg.surface"
                borderColor="border.subtle"
                rounded="xl"
                fontSize="xs"
                fontWeight="medium"
                color="fg.primary"
                _focus={{
                  borderColor: 'brand.500',
                  boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                }}
              />
            </Box>

            {/* Toggle Grid / Lista */}
            <Flex
              align="center"
              bg="bg.subtle"
              p="1"
              rounded="xl"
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
                rounded="lg"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                bg={viewMode === 'grid' ? 'bg.surface' : 'transparent'}
                color={viewMode === 'grid' ? 'brand.600' : 'fg.muted'}
                _dark={{ color: viewMode === 'grid' ? 'brand.400' : 'fg.muted' }}
                shadow={viewMode === 'grid' ? 'xs' : 'none'}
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
                rounded="lg"
                fontSize="xs"
                fontWeight="semibold"
                cursor="pointer"
                bg={viewMode === 'list' ? 'bg.surface' : 'transparent'}
                color={viewMode === 'list' ? 'brand.600' : 'fg.muted'}
                _dark={{ color: viewMode === 'list' ? 'brand.400' : 'fg.muted' }}
                shadow={viewMode === 'list' ? 'xs' : 'none'}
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
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              cursor="pointer"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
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

        {/* FILTROS DE STATUS EM CARDS CLICÁVEIS */}
        <SimpleGrid columns={{ base: 2, sm: 4 }} gap="3" flexShrink={0}>
          {filtros.map((f) => {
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
                rounded="2xl"
                bg="bg.surface"
                borderWidth="1px"
                borderColor={isActive ? 'brand.500' : 'border.subtle'}
                boxShadow={
                  isActive
                    ? '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)'
                    : 'xs'
                }
                cursor="pointer"
                transition="all 0.15s"
                textAlign="left"
                _hover={{ borderColor: isActive ? 'brand.500' : 'border.input' }}
              >
                <HStack gap="2.5" minW="0">
                  <Flex
                    w="7"
                    h="7"
                    rounded="lg"
                    bg={{ base: `${f.palette}.50`, _dark: `${f.palette}.950/60` }}
                    color={{ base: `${f.palette}.600`, _dark: `${f.palette}.400` }}
                    align="center"
                    justify="center"
                    flexShrink={0}
                  >
                    <Icon icon={f.icon} width={15} height={15} />
                  </Flex>
                  <Text fontSize="xs" fontWeight="semibold" color={isActive ? 'fg.primary' : 'fg.secondary'} truncate>
                    {f.label}
                  </Text>
                </HStack>
                {isActive && (
                  <Box w="2" h="2" rounded="full" bg="brand.500" flexShrink={0} />
                )}
              </chakra.button>
            );
          })}
        </SimpleGrid>

        {/* CARD PRINCIPAL DA FILA */}
        <Flex
          flex="1"
          minH="0"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          direction="column"
          overflow="hidden"
        >
          <Box flex="1" overflowY="auto" overflowX="auto">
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
                  rounded="2xl"
                  bg="rose.50"
                  _dark={{ bg: 'rose.950/40' }}
                  color="rose.500"
                  align="center"
                  justify="center"
                  mb="3"
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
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
                      bg="bg.subtle"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="2xl"
                      p="4"
                      position="relative"
                      overflow="hidden"
                      direction="column"
                      justify="space-between"
                      gap="4"
                      transition="all 0.15s"
                      _hover={{
                        borderColor: 'brand.300',
                        bg: 'bg.surface',
                        shadow: 'xs',
                      }}
                    >
                      <Box>
                        <Flex justify="space-between" align="center" mb="3.5" gap="2">
                          <Flex align="center" gap="1.5" wrap="wrap">
                            <Badge
                              colorPalette="brand"
                              variant="subtle"
                              rounded="full"
                              px="2"
                              py="0.5"
                              fontSize="2xs"
                              fontWeight="semibold"
                              display="inline-flex"
                              alignItems="center"
                              gap="1"
                            >
                              <Icon icon="lucide:clock" width={12} height={12} />
                              {horaFormatada}
                            </Badge>
                            <Badge
                              colorPalette={statusColorPalettes[ficha.status]}
                              variant="subtle"
                              rounded="full"
                              px="2.5"
                              py="0.5"
                              fontSize="2xs"
                              fontWeight="semibold"
                            >
                              {statusLabels[ficha.status]}
                            </Badge>
                          </Flex>
                          <Badge
                            colorPalette="gray"
                            variant="subtle"
                            rounded="md"
                            px="2"
                            py="0.5"
                            fontSize="2xs"
                            fontWeight="semibold"
                            fontFamily="mono"
                            flexShrink={0}
                          >
                            #{ficha.num_ficha}
                          </Badge>
                        </Flex>

                        <Flex align="flex-start" gap="3">
                          <Flex
                            w="9"
                            h="9"
                            rounded="xl"
                            bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
                            color={{ base: 'brand.700', _dark: 'brand.300' }}
                            align="center"
                            justify="center"
                            fontWeight="bold"
                            fontSize="xs"
                            flexShrink={0}
                          >
                            {iniciais || 'P'}
                          </Flex>
                          <Box minW="0" flex="1">
                            <Text as="h3" fontSize="sm" fontWeight="semibold" color="fg.primary" truncate title={nomePaciente}>
                              {nomePaciente}
                            </Text>
                            <Text fontSize="xs" fontWeight="medium" color="fg.secondary" mt="0.5" truncate>
                              {ficha.tipo_exame?.nome || '-'} &bull; {ficha.exame?.nome || '-'}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt="0.5" truncate>
                              Dr(a). {ficha.profissional?.nome || '-'}
                            </Text>
                          </Box>
                        </Flex>
                      </Box>

                      <HStack gap="2">
                        <Can permission="ficha_exame:status">
                          {(ficha.status === 'ABERTA' || ficha.status === 'EM_ANDAMENTO' || ficha.status === 'LAUDO_EMITIDO') && (
                            <Button
                              type="button"
                              flex="1"
                              size="sm"
                              colorPalette="brand"
                              bg="brand.600"
                              color="white"
                              h="36px"
                              px="3.5"
                              rounded="xl"
                              fontSize="xs"
                              fontWeight="semibold"
                              shadow="xs"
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
                          h="36px"
                          px="3"
                          rounded="xl"
                          fontSize="xs"
                          fontWeight="semibold"
                          cursor="pointer"
                          _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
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
              <Table.Root size="sm" minW="800px" interactive>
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
                    <Table.ColumnHeader px="5" py="3" fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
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
                        <Table.Cell px="5" py="3.5">
                          <HStack gap="3">
                            <Flex
                              w="9"
                              h="9"
                              bg={{ base: 'brand.100', _dark: 'brand.950/60' }}
                              color={{ base: 'brand.700', _dark: 'brand.300' }}
                              rounded="lg"
                              align="center"
                              justify="center"
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {iniciais || 'P'}
                            </Flex>
                            <Box minW="0">
                              <Text fontWeight="semibold" color="fg.primary" fontSize="xs" truncate>
                                {nomePaciente}
                              </Text>
                              <Text fontSize="2xs" color="fg.muted" mt="0.5" fontFamily="mono">
                                Ficha #{ficha.num_ficha}
                              </Text>
                            </Box>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5">
                          <Flex align="center" gap="2" wrap="wrap">
                            <HStack gap="1" fontSize="xs" fontWeight="medium" color="fg.secondary" fontVariantNumeric="tabular-nums">
                              <Box color={{ base: 'brand.600', _dark: 'brand.400' }} display="inline-flex">
                                <Icon icon="lucide:clock" width={13} height={13} />
                              </Box>
                              <Text>{horaFormatada}</Text>
                            </HStack>
                            <Badge
                              colorPalette={statusColorPalettes[ficha.status]}
                              variant="subtle"
                              rounded="full"
                              px="2.5"
                              py="0.5"
                              fontSize="2xs"
                              fontWeight="semibold"
                            >
                              {statusLabels[ficha.status]}
                            </Badge>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5">
                          <Flex direction="column">
                            <Text fontSize="xs" fontWeight="semibold" color="fg.primary">
                              {ficha.tipo_exame?.nome || '-'} &bull; {ficha.exame?.nome || '-'}
                            </Text>
                            <Text fontSize="2xs" color="fg.muted" mt="0.5">
                              Dr(a). {ficha.profissional?.nome || '-'}
                            </Text>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" textAlign="right">
                          <HStack justify="flex-end" gap="1.5">
                            <Can permission="ficha_exame:status">
                              {(ficha.status === 'ABERTA' || ficha.status === 'EM_ANDAMENTO' || ficha.status === 'LAUDO_EMITIDO') && (
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="subtle"
                                  colorPalette="brand"
                                  rounded="lg"
                                  px="2.5"
                                  fontSize="xs"
                                  fontWeight="semibold"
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
                              variant="ghost"
                              rounded="lg"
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
      </Flex>

      <FichaExameViewModal
        isOpen={!!viewFichaId}
        onClose={() => setViewFichaId(null)}
        fichaId={viewFichaId}
      />
    </ProtectedRoute>
  );
}
