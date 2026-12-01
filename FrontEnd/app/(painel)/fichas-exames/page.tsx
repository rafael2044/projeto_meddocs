'use client';

import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useFichasExames } from './useFichasExames';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';
import { StatusFichaExame } from '@/types/assistencial/fichaExame';
import { FichaExameViewModal } from '@/components/ficha-exame/FichaExameViewModal';
import { LaudoViewModal } from '@/components/ficha-exame/LaudoViewModal';

const statusColorPalettes: Record<StatusFichaExame, string> = {
  ABERTA: 'brand',
  EM_ANDAMENTO: 'amber',
  LAUDO_EMITIDO: 'purple',
  FINALIZADA: 'emerald',
  CANCELADA: 'rose',
};

const statusLabels: Record<StatusFichaExame, string> = {
  ABERTA: 'Aberta',
  EM_ANDAMENTO: 'Em Andamento',
  LAUDO_EMITIDO: 'Laudo Emitido',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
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
    handleBusca,
    abrirFicha,
    abrirLaudo,
  } = useFichasExames();

  return (
    <ProtectedRoute permission="ficha_exame:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH="0" gap="4" color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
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
              <Icon icon="lucide:printer" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap="2.5" wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Fichas de Exames e Laudos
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
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt="0.5">
                Consulta histórica e reimpressão de fichas de exames e laudos emitidos
              </Text>
            </Box>
          </Flex>
        </Flex>

        {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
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
          {/* TOOLBAR DE BUSCA */}
          <Flex
            as="form"
            onSubmit={handleBusca}
            px="4"
            py="3"
            borderBottomWidth="1px"
            borderColor="border.subtle"
            direction={{ base: 'column', sm: 'row' }}
            align={{ sm: 'center' }}
            justify="space-between"
            gap="2.5"
            flexShrink={0}
          >
            <Flex direction={{ base: 'column', sm: 'row' }} gap="2" flex="1" maxW={{ sm: '420px' }}>
              <Box position="relative" flex="1">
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
                  <Icon icon="lucide:hash" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  placeholder="Buscar por Nº da Ficha..."
                  value={buscaNumFicha}
                  onChange={(e) => setBuscaNumFicha(e.target.value)}
                  pl="9"
                  pr="3.5"
                  h="38px"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  rounded="xl"
                  fontSize="xs"
                  color="fg.primary"
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'brand.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)',
                  }}
                />
              </Box>
              <Button
                type="submit"
                size="sm"
                h="38px"
                px="4"
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                variant="subtle"
                colorPalette="brand"
                cursor="pointer"
              >
                <Icon icon="lucide:search" width={15} height={15} />
                Buscar
              </Button>
            </Flex>
          </Flex>

          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p="4">
                <TableSkeleton rows={10} cols={6} />
              </Box>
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
                  Não foi possível carregar as fichas de exames
                </Text>
                <Text fontSize="xs" color="fg.muted" mt="1" maxW="md">
                  {erro}
                </Text>
              </Flex>
            ) : fichas.length === 0 ? (
              <Flex h="full" align="center" justify="center" p="8">
                <EmptyState
                  title="Nenhuma ficha encontrada"
                  description="Informe o número da ficha para buscar e imprimir a 2ª via."
                  icon={<Icon icon="lucide:file-search" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" minW="820px" interactive>
                <Table.Header
                  position="sticky"
                  top="0"
                  zIndex="10"
                  bg="bg.subtle"
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                >
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader px="5" py="3" fontSize="xs" fontWeight="semibold" color="fg.muted" w="28">
                      Nº Ficha
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3" fontSize="xs" fontWeight="semibold" color="fg.muted" w="36">
                      Data
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3" fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Exame
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3" fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="center" w="36">
                      Status
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px="5" py="3" fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w="44">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {fichas.map((ficha) => {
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
                          <Badge
                            variant="subtle"
                            colorPalette="gray"
                            rounded="lg"
                            px="2.5"
                            py="0.5"
                            fontSize="xs"
                            fontWeight="semibold"
                            fontFamily="mono"
                          >
                            #{ficha.num_ficha}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" fontSize="xs" fontWeight="medium" color="fg.secondary" fontVariantNumeric="tabular-nums">
                          {new Date(ficha.data_abertura).toLocaleDateString('pt-BR')}
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5">
                          <HStack gap="3">
                            <Flex
                              w="8"
                              h="8"
                              rounded="lg"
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
                            <Text fontWeight="semibold" fontSize="xs" color="fg.primary">
                              {nomePaciente}
                            </Text>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5">
                          <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                            {ficha.tipo_exame?.nome && ficha.exame?.nome
                              ? `${ficha.tipo_exame.nome} — ${ficha.exame.nome}`
                              : ficha.exame?.nome || ficha.tipo_exame?.nome || '-'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" textAlign="center">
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
                        </Table.Cell>
                        <Table.Cell px="5" py="3.5" textAlign="right">
                          <HStack justify="flex-end" gap="1.5">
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
                                variant="subtle"
                                colorPalette="purple"
                                rounded="lg"
                                px="2.5"
                                fontSize="xs"
                                fontWeight="semibold"
                                cursor="pointer"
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
