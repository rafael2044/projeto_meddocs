'use client';

import { useState } from 'react';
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
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { Pagination } from '@/components/Pagination';
import { CardSkeleton, EmptyState } from '@/components/Skeleton';
import { FichaExameViewModal } from '@/components/ficha-exame/FichaExameViewModal';
import { useFilaExames } from './useFilaExames';
import { StatusFichaExame } from '@/types/assistencial/fichaExame';

const statusColorPalettes: Record<StatusFichaExame, string> = {
  ABERTA: 'blue',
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
  activeBg: string;
  activeDarkBg?: string;
  activeColor: string;
  activeDarkColor?: string;
}[] = [
  {
    label: 'Todos',
    value: 'TODOS',
    activeBg: 'bg.surface',
    activeColor: 'blue.600',
    activeDarkColor: 'blue.400',
  },
  {
    label: 'Aguardando',
    value: 'ABERTA',
    activeBg: 'blue.600',
    activeColor: 'white',
  },
  {
    label: 'Em Andamento',
    value: 'EM_ANDAMENTO',
    activeBg: 'amber.500',
    activeColor: 'white',
  },
  {
    label: 'Laudo Emitido',
    value: 'LAUDO_EMITIDO',
    activeBg: 'purple.600',
    activeColor: 'white',
  },
];

export default function FilaExamesPage() {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const {
    fichasFiltradas,
    loading,
    erro,
    filtroTipo, setFiltroTipo,
    filtroData, setFiltroData,
    paginaAtual, setPaginaAtual,
    totalPaginas,
    totalRegistros,
    carregarFila,
    iniciarExame
  } = useFilaExames();

  const [viewFichaId, setViewFichaId] = useState<number | null>(null);

  return (
    <ProtectedRoute permission='ficha_exame:pagina'>
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH="0"
        gap="4"
        color="fg.primary"
      >
        {/* TOPO: TÍTULO + FILTROS */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, sm: 5 }}
          shadow="xs"
          flexShrink={0}
        >
          <Flex
            direction={{ base: 'column', xl: 'row' }}
            align={{ xl: 'center' }}
            justify="space-between"
            gap="4"
          >
            {/* Identidade da página */}
            <Flex align="center" gap="3.5">
              <Flex
                w="12"
                h="12"
                rounded="2xl"
                bg="blue.100"
                _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                align="center"
                justify="center"
                color="blue.600"
                flexShrink={0}
              >
                <Icon icon="ic:baseline-queue-play-next" width={28} height={28} />
              </Flex>
              <Box>
                <Flex align="center" gap="2.5" wrap="wrap">
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Fila de Exames
                  </Heading>
                  {!loading && !erro && (
                    <Badge
                      colorPalette="blue"
                      variant="subtle"
                      rounded="full"
                      px="2.5"
                      py="0.5"
                      fontSize="xs"
                      fontWeight="semibold"
                      display="inline-flex"
                      alignItems="center"
                      gap="1.5"
                    >
                      <Box w="1.5" h="1.5" rounded="full" bg="blue.600" _dark={{ bg: 'blue.400' }} />
                      {totalRegistros} {totalRegistros === 1 ? 'ficha' : 'fichas'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt="0.5">
                  Fichas aguardando realização de exame ou emissão de laudo
                </Text>
              </Box>
            </Flex>

            {/* Controles */}
            <Flex wrap="wrap" align="center" gap="2.5">
              {/* Filtros de Status */}
              <Flex
                wrap="wrap"
                align="center"
                bg="bg.subtle"
                p="1"
                rounded="xl"
                borderWidth="1px"
                borderColor="border.subtle"
                flexShrink={0}
                gap="0.5"
              >
                {filtros.map(f => {
                  const isActive = filtroTipo === f.value;
                  return (
                    <Button
                      type="button"
                      key={f.value}
                      size="xs"
                      variant="ghost"
                      onClick={() => { setFiltroTipo(f.value); setPaginaAtual(1); }}
                      px="3"
                      py="1.5"
                      h="auto"
                      rounded="lg"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg={isActive ? f.activeBg : 'transparent'}
                      color={isActive ? f.activeColor : 'fg.muted'}
                      shadow={isActive ? 'xs' : 'none'}
                      _dark={
                        isActive && f.activeDarkColor
                          ? { color: f.activeDarkColor }
                          : undefined
                      }
                      _hover={{
                        bg: isActive ? f.activeBg : 'bg.muted',
                        color: isActive ? f.activeColor : 'fg.primary',
                      }}
                    >
                      {f.label}
                    </Button>
                  );
                })}
              </Flex>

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
                  py="1.5"
                  h="auto"
                  rounded="lg"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={viewMode === 'grid' ? 'bg.surface' : 'transparent'}
                  color={viewMode === 'grid' ? 'blue.600' : 'fg.muted'}
                  _dark={{ color: viewMode === 'grid' ? 'blue.400' : 'fg.muted' }}
                  shadow={viewMode === 'grid' ? 'xs' : 'none'}
                  title="Visualização em Grade"
                >
                  <Icon icon="lucide:layout-grid" width={16} height={16} />
                  <Box as="span" display={{ base: 'none', sm: 'inline' }}>Cards</Box>
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setViewMode('list')}
                  px="3"
                  py="1.5"
                  h="auto"
                  rounded="lg"
                  fontSize="xs"
                  fontWeight="semibold"
                  bg={viewMode === 'list' ? 'bg.surface' : 'transparent'}
                  color={viewMode === 'list' ? 'blue.600' : 'fg.muted'}
                  _dark={{ color: viewMode === 'list' ? 'blue.400' : 'fg.muted' }}
                  shadow={viewMode === 'list' ? 'xs' : 'none'}
                  title="Visualização em Lista"
                >
                  <Icon icon="lucide:list" width={16} height={16} />
                  <Box as="span" display={{ base: 'none', sm: 'inline' }}>Lista</Box>
                </Button>
              </Flex>

              {/* Filtro Data */}
              <Box position="relative" flex={{ base: '1', sm: 'initial' }}>
                <Box
                  position="absolute"
                  left="3.5"
                  top="50%"
                  transform="translateY(-50%)"
                  color="fg.muted"
                  pointerEvents="none"
                  zIndex="1"
                  display="flex"
                  alignItems="center"
                >
                  <Icon icon="lucide:calendar" width={16} height={16} />
                </Box>
                <Input
                  type="date"
                  value={filtroData}
                  onChange={e => { setFiltroData(e.target.value); setPaginaAtual(1); }}
                  w={{ base: 'full', sm: 'auto' }}
                  pl="10"
                  pr="3.5"
                  py="2"
                  h="auto"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  rounded="xl"
                  fontSize="sm"
                  fontWeight="medium"
                  color="fg.primary"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
                />
              </Box>

              {/* Atualizar */}
              <IconButton
                type="button"
                aria-label="Atualizar lista"
                title="Atualizar lista"
                onClick={() => carregarFila()}
                w="9"
                h="9"
                minW="9"
                bg="bg.subtle"
                color="fg.secondary"
                borderWidth="1px"
                borderColor="border.subtle"
                rounded="xl"
                _hover={{ bg: 'bg.muted' }}
                flexShrink={0}
              >
                <Box
                  display="inline-flex"
                  color={loading ? 'blue.600' : undefined}
                  css={loading ? { animation: 'spin 1s linear infinite' } : undefined}
                >
                  <Icon icon="lucide:refresh-cw" width={16} height={16} />
                </Box>
              </IconButton>
            </Flex>
          </Flex>
        </Box>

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
              <Flex
                h="full"
                direction="column"
                align="center"
                justify="center"
                p="8"
                textAlign="center"
              >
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
                {fichasFiltradas.map((ficha) => {
                  const dataObj = new Date(ficha.data_abertura);
                  const horaFormatada = dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                  const nomePaciente = ficha.paciente?.nome || `Paciente ID: ${ficha.paciente_id}`;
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
                      p="5"
                      position="relative"
                      overflow="hidden"
                      direction="column"
                      justify="space-between"
                      gap="4"
                      shadow="2xs"
                      transition="all 0.15s"
                      _hover={{
                        borderColor: 'blue.300',
                        bg: 'bg.surface',
                      }}
                    >
                      <Box
                        position="absolute"
                        left="0"
                        top="0"
                        bottom="0"
                        w="1"
                        bg="blue.600"
                        _dark={{ bg: 'blue.500' }}
                      />

                      <Box>
                        <Flex justify="space-between" align="flex-start" mb="4" gap="2">
                          <Flex align="center" gap="1.5" wrap="wrap">
                            <Badge
                              colorPalette="blue"
                              variant="subtle"
                              rounded="lg"
                              px="2.5"
                              py="1"
                              fontSize="xs"
                              fontWeight="semibold"
                              display="inline-flex"
                              alignItems="center"
                              gap="1.5"
                            >
                              <Icon icon="lucide:clock" width={14} height={14} />
                              {horaFormatada}
                            </Badge>
                            <Badge
                              colorPalette={statusColorPalettes[ficha.status]}
                              variant="subtle"
                              rounded="lg"
                              px="2.5"
                              py="1"
                              fontSize="xs"
                              fontWeight="medium"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              {statusLabels[ficha.status]}
                            </Badge>
                          </Flex>
                          <Badge
                            colorPalette="slate"
                            variant="subtle"
                            rounded="md"
                            px="2"
                            py="0.5"
                            fontSize="11px"
                            fontWeight="semibold"
                            fontFamily="mono"
                            flexShrink={0}
                          >
                            Ficha #{ficha.num_ficha}
                          </Badge>
                        </Flex>

                        <Flex align="flex-start" gap="3">
                          <Flex
                            w="10"
                            h="10"
                            rounded="xl"
                            bg="blue.100"
                            _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                            align="center"
                            justify="center"
                            color="blue.600"
                            fontWeight="bold"
                            fontSize="xs"
                            flexShrink={0}
                          >
                            {iniciais || 'P'}
                          </Flex>
                          <Box minW="0" flex="1">
                            <Text
                              as="h3"
                              fontSize="sm"
                              fontWeight="semibold"
                              color="fg.primary"
                              truncate
                              title={nomePaciente}
                            >
                              {nomePaciente}
                            </Text>
                            <Text fontSize="xs" fontWeight="medium" color="fg.secondary" mt="1" truncate>
                              {ficha.tipo_exame?.nome || '-'} &bull; {ficha.exame?.nome || '-'}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt="0.5" truncate>
                              Dr(a). {ficha.profissional?.nome || '-'}
                            </Text>
                          </Box>
                        </Flex>
                      </Box>

                      <HStack gap="2">
                        <Can permission='ficha_exame:status'>
                          {(ficha.status === 'ABERTA' || ficha.status === 'EM_ANDAMENTO' || ficha.status === 'LAUDO_EMITIDO') && (
                            <Button
                              type="button"
                              flex="1"
                              colorPalette="blue"
                              rounded="xl"
                              px="4"
                              py="2.5"
                              h="auto"
                              fontSize="xs"
                              fontWeight="semibold"
                              shadow="xs"
                              onClick={() => iniciarExame(ficha)}
                            >
                              <Icon
                                icon={ficha.status === 'LAUDO_EMITIDO' ? 'lucide:check-circle' : 'lucide:play'}
                                width={14}
                                height={14}
                              />
                              {ficha.status === 'ABERTA' ? 'Iniciar Exame' : ficha.status === 'LAUDO_EMITIDO' ? 'Finalizar Ficha' : 'Continuar Exame'}
                            </Button>
                          )}
                        </Can>
                        <Button
                          type="button"
                          variant="outline"
                          bg="bg.surface"
                          color="fg.secondary"
                          borderColor="border.subtle"
                          rounded="xl"
                          px="3.5"
                          py="2.5"
                          h="auto"
                          fontSize="xs"
                          fontWeight="semibold"
                          _hover={{ bg: 'bg.muted' }}
                          onClick={() => setViewFichaId(ficha.id)}
                          title="Ver Ficha"
                        >
                          <Icon icon="lucide:eye" width={16} height={16} />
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
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Horário / Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Exame / Profissional
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3.5" fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {fichasFiltradas.map((ficha) => {
                    const dataObj = new Date(ficha.data_abertura);
                    const horaFormatada = dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                    const nomePaciente = ficha.paciente?.nome || `Paciente ID: ${ficha.paciente_id}`;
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
                          <HStack gap="3.5">
                            <Flex
                              w="10"
                              h="10"
                              bg="blue.100"
                              _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                              rounded="xl"
                              align="center"
                              justify="center"
                              color="blue.600"
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {iniciais || 'P'}
                            </Flex>
                            <Box minW="0">
                              <Text fontWeight="semibold" color="fg.primary" fontSize="sm" truncate>
                                {nomePaciente}
                              </Text>
                              <Text fontSize="xs" color="fg.muted" mt="0.5" fontFamily="mono">
                                Ficha #{ficha.num_ficha}
                              </Text>
                            </Box>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5">
                          <Flex align="center" gap="2.5" wrap="wrap">
                            <HStack gap="1.5" fontSize="sm" fontWeight="medium" color="fg.secondary">
                              <Box color="blue.600" _dark={{ color: 'blue.400' }} display="inline-flex">
                                <Icon icon="lucide:clock" width={14} height={14} />
                              </Box>
                              <Text>{horaFormatada}</Text>
                            </HStack>
                            <Badge
                              colorPalette={statusColorPalettes[ficha.status]}
                              variant="subtle"
                              rounded="md"
                              px="2.5"
                              py="0.5"
                              fontSize="xs"
                              fontWeight="medium"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              {statusLabels[ficha.status]}
                            </Badge>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5">
                          <Flex direction="column">
                            <Text fontSize="sm" fontWeight="medium" color="fg.primary">
                              {ficha.tipo_exame?.nome || '-'} &bull; {ficha.exame?.nome || '-'}
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt="0.5">
                              Dr(a). {ficha.profissional?.nome || '-'}
                            </Text>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" textAlign="right">
                          <HStack justify="flex-end" gap="2">
                            <IconButton
                              type="button"
                              aria-label="Ver Ficha"
                              title="Ver Ficha"
                              size="sm"
                              variant="ghost"
                              color="fg.muted"
                              _hover={{ color: 'blue.600', bg: 'blue.50', _dark: { color: 'blue.400', bg: 'blue.950/40' } }}
                              rounded="lg"
                              onClick={() => setViewFichaId(ficha.id)}
                            >
                              <Icon icon="lucide:eye" width={16} height={16} />
                            </IconButton>
                            <Can permission='ficha_exame:status'>
                              {(ficha.status === 'ABERTA' || ficha.status === 'EM_ANDAMENTO' || ficha.status === 'LAUDO_EMITIDO') && (
                                <Button
                                  type="button"
                                  size="xs"
                                  colorPalette="blue"
                                  rounded="xl"
                                  px="3.5"
                                  py="2"
                                  h="auto"
                                  fontSize="xs"
                                  fontWeight="semibold"
                                  shadow="xs"
                                  onClick={() => iniciarExame(ficha)}
                                >
                                  <Icon
                                    icon={ficha.status === 'LAUDO_EMITIDO' ? 'lucide:check-circle' : 'lucide:play'}
                                    width={14}
                                    height={14}
                                  />
                                  {ficha.status === 'ABERTA' ? 'Iniciar' : ficha.status === 'LAUDO_EMITIDO' ? 'Finalizar' : 'Continuar'}
                                </Button>
                              )}
                            </Can>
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
              py="3.5"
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

      {/* Modal de Visualização/Impressão da Ficha */}
      <FichaExameViewModal
        isOpen={!!viewFichaId}
        onClose={() => setViewFichaId(null)}
        fichaId={viewFichaId}
      />
    </ProtectedRoute>
  );
}
