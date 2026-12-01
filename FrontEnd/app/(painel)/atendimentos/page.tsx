'use client';

import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Table,
  Text,
  chakra,
} from '@chakra-ui/react';
import { Pagination } from '@/components/Pagination';
import { AtendimentoViewModal } from '@/components/atendimento/AtendimentoViewModal';
import { LaudoAihModal } from '@/components/atendimento/LaudoAihModal';
import { LaudoAihViewModal } from '@/components/atendimento/LaudoAihViewModal';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { maskCPF } from '@/utils/masks';
import { useAtendimentos } from './useAtendimentos';
import { TableSkeleton, EmptyState } from '@/components/Skeleton';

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
    handleBusca,
    abrirFichaAtendimento,
    abrirLaudo,
  } = useAtendimentos();

  const obterIniciais = (nome?: string) => {
    if (!nome) return 'P';
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
  };

  return (
    <ProtectedRoute permission="atendimento:pagina">
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* Cabeçalho */}
        <Flex direction={{ base: 'column', lg: 'row' }} align={{ base: 'stretch', lg: 'center' }} justify="space-between" gap={3} flexShrink={0}>
          <HStack gap={3} align="center">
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
              <Icon icon="lucide:clipboard-list" width={20} height={20} />
            </Flex>
            <Box>
              <HStack gap={2.5} align="center">
                <Heading as="h1" fontSize="xl" fontWeight="bold" letterSpacing="-0.02em" color="fg.primary">
                  Atendimentos
                </Heading>
                {!loading && !erro && (
                  <Badge rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" textTransform="none">
                    {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                  </Badge>
                )}
              </HStack>
              <Text fontSize="xs" color="fg.muted">
                Histórico de atendimentos clínicos realizados e emissão de documentos
              </Text>
            </Box>
          </HStack>
        </Flex>

        {/* Card Principal */}
        <Flex flex={1} minH={0} bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" shadow="xs" direction="column" overflow="hidden">
          {/* Toolbar */}
          <Flex px={{ base: 4, sm: 5 }} py={3.5} borderBottomWidth="1px" borderColor="border.subtle" flexShrink={0}>
            <chakra.form onSubmit={handleBusca} display="flex" flexDirection={{ base: 'column', sm: 'row' }} gap={2} w="full" maxW="xl">
              <Box position="relative" flex={1}>
                <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                  <Icon icon="lucide:credit-card" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  placeholder="CPF do paciente..."
                  value={buscaCpf}
                  onChange={(e) => setBuscaCpf(maskCPF(e.target.value))}
                  h="38px"
                  pl={10}
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  fontSize="sm"
                  fontFamily="mono"
                />
              </Box>
              <Box position="relative" w={{ base: 'full', sm: '180px' }}>
                <Box position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" color="fg.muted" zIndex={1} display="inline-flex">
                  <Icon icon="lucide:hash" width={15} height={15} />
                </Box>
                <Input
                  type="text"
                  placeholder="Nº da ficha..."
                  value={buscaNumFicha}
                  onChange={(e) => setBuscaNumFicha(e.target.value)}
                  h="38px"
                  pl={10}
                  rounded="xl"
                  bg="bg.subtle"
                  borderColor="border.subtle"
                  fontSize="sm"
                />
              </Box>
              <Button type="submit" size="sm" h="38px" px={4} rounded="xl" fontSize="xs" fontWeight="semibold" variant="subtle" colorPalette="brand" cursor="pointer" flexShrink={0}>
                <Icon icon="lucide:search" width={14} height={14} />
                Filtrar
              </Button>
            </chakra.form>
          </Flex>

          {/* Tabela */}
          <Box flex={1} overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={10} cols={6} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Não foi possível carregar os atendimentos
                </Text>
                <Text fontSize="xs" color="fg.muted" mt={1}>
                  {erro}
                </Text>
              </Flex>
            ) : atendimentos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum atendimento encontrado"
                  description="Não há registros clínicos para os critérios informados."
                  icon={<Icon icon="lucide:clipboard-list" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive whiteSpace="nowrap">
                <Table.Header position="sticky" top={0} zIndex={10} bg="bg.subtle">
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nº Ficha
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Data
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Médico
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Queixa Principal
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right">
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {atendimentos.map((atendimento) => {
                    const nomePaciente = atendimento.paciente?.nome || 'Paciente';
                    return (
                      <Table.Row key={atendimento.id} borderBottomWidth="1px" borderColor="border.subtle" _hover={{ bg: 'bg.subtle' }}>
                        <Table.Cell px={5} py={3.5}>
                          <Badge px={2} py={0.5} rounded="md" fontSize="xs" fontWeight="semibold" bg="bg.subtle" color="fg.secondary" borderWidth="1px" borderColor="border.subtle" fontFamily="mono">
                            {atendimento.num_ficha || '—'}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell px={4} py={3.5} fontSize="xs" color="fg.secondary" fontVariantNumeric="tabular-nums">
                          {new Date(atendimento.criado_em).toLocaleDateString('pt-BR')}
                        </Table.Cell>
                        <Table.Cell px={4} py={3.5}>
                          <HStack gap={3}>
                            <Flex
                              w={9}
                              h={9}
                              rounded="xl"
                              bg={{ base: 'brand.50', _dark: 'brand.950/60' }}
                              color={{ base: 'brand.600', _dark: 'brand.300' }}
                              align="center"
                              justify="center"
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {obterIniciais(nomePaciente)}
                            </Flex>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {nomePaciente}
                            </Text>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell px={4} py={3.5} fontSize="xs" color="fg.secondary">
                          Dr(a). {atendimento.profissional?.nome || '—'}
                        </Table.Cell>
                        <Table.Cell px={4} py={3.5}>
                          <Text fontSize="xs" color="fg.muted" truncate maxW="xs" title={atendimento.queixa_principal}>
                            {atendimento.queixa_principal || '—'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right">
                          <HStack justify="flex-end" gap={1.5}>
                            <Button
                              type="button"
                              size="xs"
                              variant="subtle"
                              colorPalette="brand"
                              rounded="lg"
                              px={2.5}
                              fontWeight="semibold"
                              cursor="pointer"
                              onClick={() => abrirFichaAtendimento(atendimento.id)}
                            >
                              <Icon icon="lucide:eye" width={13} height={13} />
                              Ficha
                            </Button>
                            <IconButton
                              type="button"
                              size="xs"
                              variant="ghost"
                              rounded="lg"
                              aria-label="Emitir ou visualizar Laudo AIH"
                              title="Laudo AIH"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'indigo.600', bg: 'bg.subtle' }}
                              onClick={() => abrirLaudo(atendimento.id)}
                            >
                              <Icon icon="lucide:file-text" width={14} height={14} />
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

          {!loading && !erro && (
            <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0}>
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

      {/* Modais */}
      <AtendimentoViewModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setAtendimentoSelecionado(null);
        }}
        atendimento={atendimentoSelecionado}
      />

      {isLaudoModalOpen && atendimentoParaLaudo?.laudo_aih?.id ? (
        <LaudoAihViewModal
          isOpen
          laudoId={atendimentoParaLaudo.laudo_aih.id}
          onClose={() => {
            setIsLaudoModalOpen(false);
            setAtendimentoParaLaudo(null);
          }}
        />
      ) : (
        <LaudoAihModal
          isOpen={isLaudoModalOpen}
          onClose={() => {
            setIsLaudoModalOpen(false);
            setAtendimentoParaLaudo(null);
          }}
          atendimento={atendimentoParaLaudo}
        />
      )}
    </ProtectedRoute>
  );
}
