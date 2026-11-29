'use client';

import { Icon } from '@iconify/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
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
    abrirLaudo
  } = useAtendimentos();

  return (
    <ProtectedRoute permission='atendimento:pagina'>
      <Flex
        direction="column"
        h="calc(100vh - 5.5rem)"
        minH={0}
        gap={4}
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
            direction={{ base: 'column', lg: 'row' }}
            align={{ lg: 'center' }}
            justify="space-between"
            gap={4}
          >
            <Flex align="center" gap={3.5}>
              <Flex
                w={12}
                h={12}
                rounded="2xl"
                bg="blue.100"
                color="blue.600"
                _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                align="center"
                justify="center"
                flexShrink={0}
              >
                <Icon icon="uil:books" width={28} height={28} />
              </Flex>
              <Box>
                <Flex align="center" gap={2.5} wrap="wrap">
                  <Heading
                    as="h1"
                    fontSize="xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    color="fg.primary"
                  >
                    Atendimentos
                  </Heading>
                  {!loading && !erro && (
                    <Badge
                      display="inline-flex"
                      alignItems="center"
                      gap={1.5}
                      px={2.5}
                      py={0.5}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="semibold"
                      bg="blue.100"
                      color="blue.600"
                      _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                    >
                      <Box
                        as="span"
                        w={1.5}
                        h={1.5}
                        rounded="full"
                        bg="blue.600"
                        _dark={{ bg: 'blue.400' }}
                      />
                      {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" mt={0.5}>
                  Histórico de atendimentos clínicos realizados e emissão de documentos
                </Text>
              </Box>
            </Flex>

            <chakra.form
              onSubmit={handleBusca}
              display="flex"
              flexDirection={{ base: 'column', sm: 'row' }}
              gap={2.5}
              w={{ base: 'full', lg: 'auto' }}
            >
              <Box position="relative" w={{ base: 'full', sm: 56 }}>
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:credit-card" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="CPF do paciente..."
                  value={buscaCpf}
                  onChange={(e) => setBuscaCpf(maskCPF(e.target.value))}
                  w="full"
                  pl={10}
                  pr={3.5}
                  py={2.5}
                  h="auto"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  fontSize="sm"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
                />
              </Box>
              <Box position="relative" w={{ base: 'full', sm: 44 }}>
                <Box
                  position="absolute"
                  left={3.5}
                  top="50%"
                  transform="translateY(-50%)"
                  pointerEvents="none"
                  color="fg.muted"
                  zIndex={1}
                >
                  <Icon icon="lucide:hash" width={16} height={16} />
                </Box>
                <Input
                  type="text"
                  placeholder="Nº da Ficha..."
                  value={buscaNumFicha}
                  onChange={(e) => setBuscaNumFicha(e.target.value)}
                  w="full"
                  pl={10}
                  pr={3.5}
                  py={2.5}
                  h="auto"
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  rounded="xl"
                  fontSize="sm"
                  color="fg.primary"
                  _placeholder={{ color: 'fg.muted' }}
                  _focus={{
                    bg: 'bg.surface',
                    borderColor: 'blue.500',
                    boxShadow: '0 0 0 2px color-mix(in srgb, var(--chakra-colors-brand-500) 20%, transparent)',
                  }}
                />
              </Box>
              <Button
                type="submit"
                px={4}
                py={2.5}
                h="auto"
                colorPalette="blue"
                bg="blue.600"
                _hover={{ bg: 'blue.700' }}
                color="white"
                fontSize="sm"
                fontWeight="semibold"
                rounded="xl"
                gap={2}
                shadow="xs"
              >
                <Icon icon="lucide:search" width={16} height={16} />
                Filtrar
              </Button>
            </chakra.form>
          </Flex>
        </Box>

        {/* CARD DA TABELA */}
        <Flex
          flex={1}
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          direction="column"
          overflow="hidden"
        >
          <Box flex={1} overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={10} cols={6} />
              </Box>
            ) : erro ? (
              <Flex
                h="full"
                direction="column"
                align="center"
                justify="center"
                p={8}
                textAlign="center"
              >
                <Flex
                  w={12}
                  h={12}
                  rounded="2xl"
                  bg="rose.50"
                  _dark={{ bg: 'rose.950/40' }}
                  color="rose.500"
                  align="center"
                  justify="center"
                  mb={3}
                >
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  Não foi possível carregar os atendimentos
                </Text>
                <Text fontSize="xs" color="fg.muted" mt={1} maxW="md">
                  {erro}
                </Text>
              </Flex>
            ) : atendimentos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum atendimento encontrado"
                  description="Não há registros clínicos para os critérios de busca selecionados."
                  icon={<Icon icon="lucide:clipboard-list" width={28} height={28} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" minW="820px">
                <Table.Header
                  position="sticky"
                  top={0}
                  zIndex={10}
                  bg="bg.subtle"
                  backdropFilter="blur(4px)"
                >
                  <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={28}>
                      Nº Ficha
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" w={36}>
                      Data
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Paciente
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Médico
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Queixa Principal
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3.5} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={32}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {atendimentos.map((atendimento) => {
                    const nomePaciente = atendimento.paciente?.nome || `ID: ${atendimento.paciente_id}`;
                    const iniciais = nomePaciente
                      .trim()
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p: string) => p[0]?.toUpperCase())
                      .join('');

                    return (
                      <Table.Row
                        key={atendimento.id}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        transition="background-color 0.2s"
                        _hover={{ bg: 'bg.subtle' }}
                      >
                        <Table.Cell px={5} py={3.5}>
                          <Badge
                            px={2.5}
                            py={1}
                            rounded="lg"
                            fontSize="xs"
                            fontWeight="semibold"
                            bg="bg.muted"
                            color="fg.secondary"
                            fontFamily="mono"
                          >
                            #{atendimento.num_ficha || atendimento.id}
                          </Badge>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="sm" fontWeight="medium" color="fg.secondary">
                          {new Date(atendimento.criado_em).toLocaleDateString('pt-BR')}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          <Flex align="center" gap={3}>
                            <Flex
                              w={9}
                              h={9}
                              rounded="xl"
                              bg="blue.100"
                              color="blue.600"
                              _dark={{ bg: 'blue.900/30', color: 'blue.400' }}
                              align="center"
                              justify="center"
                              fontWeight="bold"
                              fontSize="xs"
                              flexShrink={0}
                            >
                              {iniciais || 'P'}
                            </Flex>
                            <Text fontWeight="semibold" fontSize="sm" color="fg.primary">
                              {nomePaciente}
                            </Text>
                          </Flex>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} fontSize="sm" fontWeight="medium" color="fg.secondary">
                          Dr(a). {atendimento.profissional?.nome || '-'}
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5}>
                          <Text fontSize="xs" color="fg.muted" truncate maxW="xs" title={atendimento.queixa_principal}>
                            {atendimento.queixa_principal || '-'}
                          </Text>
                        </Table.Cell>
                        <Table.Cell px={5} py={3.5} textAlign="right">
                          <Flex display="inline-flex" align="center" justify="flex-end" gap={1}>
                            <IconButton
                              type="button"
                              aria-label="Ver Documento Completo"
                              title="Ver Documento Completo"
                              variant="ghost"
                              size="sm"
                              w={8}
                              h={8}
                              minW={8}
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: 'blue.600',
                                bg: 'blue.50',
                              }}
                              _dark={{
                                _hover: {
                                  color: 'blue.400',
                                  bg: 'blue.950/40',
                                },
                              }}
                              onClick={() => abrirFichaAtendimento(atendimento.id)}
                            >
                              <Icon icon="lucide:eye" width={16} height={16} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label="Emitir / Imprimir Laudo AIH"
                              title="Emitir / Imprimir Laudo AIH"
                              variant="ghost"
                              size="sm"
                              w={8}
                              h={8}
                              minW={8}
                              rounded="lg"
                              color="fg.muted"
                              _hover={{
                                color: 'rose.600',
                                bg: 'rose.50',
                              }}
                              _dark={{
                                _hover: {
                                  color: 'rose.400',
                                  bg: 'rose.950/40',
                                },
                              }}
                              onClick={() => abrirLaudo(atendimento.id)}
                            >
                              <Icon icon="lucide:file-text" width={16} height={16} />
                            </IconButton>
                          </Flex>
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
              px={5}
              py={3.5}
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

      {/* --- MODAIS --- */}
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
