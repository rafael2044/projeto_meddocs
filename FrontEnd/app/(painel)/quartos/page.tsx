'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  Spinner,
  Table,
  Text,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { QuartoFormModal, type QuartoCatalogo } from '@/components/leito/QuartoFormModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { catalogoLeitoService } from '@/services/catalogoLeitoService';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 15;

export default function QuartosPage() {
  const [quartos, setQuartos] = useState<QuartoCatalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quartoEditando, setQuartoEditando] = useState<QuartoCatalogo | null>(null);
  const [quartoParaExcluir, setQuartoParaExcluir] = useState<QuartoCatalogo | null>(null);
  const [isExcluindo, setIsExcluindo] = useState(false);

  const temFiltrosAtivos = Boolean(filtroNome || buscaAplicada);

  const carregarQuartos = useCallback(async (pagina: number, nomeFiltro: string) => {
    setLoading(true);
    setErro('');
    try {
      const resposta = await catalogoLeitoService.quartos.listar(
        (pagina - 1) * LIMITE,
        LIMITE,
        nomeFiltro.trim() || undefined
      );
      setQuartos(resposta.dados);
      const ultimaPagina = Math.max(1, resposta.total_paginas);
      setTotalPaginas(ultimaPagina);
      setTotalRegistros(resposta.total);
      if (pagina > ultimaPagina) {
        setPaginaAtual(ultimaPagina);
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar os registros.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregarQuartos(paginaAtual, buscaAplicada);
  }, [paginaAtual, buscaAplicada, carregarQuartos]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setBuscaAplicada(filtroNome);
  };

  const limparFiltros = () => {
    setFiltroNome('');
    setBuscaAplicada('');
    setPaginaAtual(1);
  };

  const confirmarExclusao = async () => {
    if (!quartoParaExcluir || isExcluindo) return;
    setIsExcluindo(true);
    try {
      await catalogoLeitoService.quartos.excluir(quartoParaExcluir.id);
      toast.success('Registro excluído.');
      setQuartoParaExcluir(null);
      await carregarQuartos(paginaAtual, buscaAplicada);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsExcluindo(false);
    }
  };

  return (
    <ProtectedRoute permissions={['quarto:pagina', 'quarto:ler']} matchAll>
      <Flex direction="column" h="calc(100vh - 5.5rem)" minH={0} gap={4} color="fg.primary">
        {/* CABEÇALHO MINIMALISTA */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          align={{ base: 'stretch', sm: 'center' }}
          justify="space-between"
          gap={3}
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
              <Icon icon="lucide:door-open" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Quartos
                </Heading>
                {!loading && !erro && (
                  <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                    {totalRegistros} {totalRegistros === 1 ? 'quarto' : 'quartos'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Gerencie os quartos / enfermarias por setor e identifique os de isolamento
              </Text>
            </Box>
          </Flex>

          <Flex wrap="wrap" align="center" gap={2} justify="flex-end">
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
              onClick={() => void carregarQuartos(paginaAtual, buscaAplicada)}
              disabled={loading}
            >
              {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
            </IconButton>

            <Can permission="quarto:criar">
              <Button
                type="button"
                size="sm"
                colorPalette="brand"
                bg="brand.600"
                color="white"
                h="38px"
                px={4}
                rounded="xl"
                fontSize="xs"
                fontWeight="semibold"
                shadow="xs"
                cursor="pointer"
                _hover={{ bg: 'brand.700' }}
                onClick={() => {
                  setQuartoEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Novo Quarto
              </Button>
            </Can>
          </Flex>
        </Flex>

        {/* CARD PRINCIPAL: TOOLBAR + TABELA */}
        <Flex
          flex="1"
          direction="column"
          minH={0}
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          shadow="xs"
          overflow="hidden"
        >
          <Flex
            as="form"
            onSubmit={handleBusca}
            px={4}
            py={3}
            borderBottomWidth="1px"
            borderColor="border.subtle"
            align="center"
            gap={2}
            flexShrink={0}
          >
            <Box position="relative" flex="1" maxW="md">
              <Box
                position="absolute"
                left={3.5}
                top="50%"
                transform="translateY(-50%)"
                color="fg.muted"
                pointerEvents="none"
                zIndex={1}
                display="flex"
              >
                <Icon icon="lucide:search" width={15} height={15} />
              </Box>
              <Input
                type="text"
                placeholder="Buscar por nome..."
                value={filtroNome}
                onChange={(e) => setFiltroNome(e.target.value)}
                pl={9}
                pr={3.5}
                h="38px"
                fontSize="xs"
                rounded="xl"
                bg="bg.subtle"
                borderColor="border.subtle"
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
              px={4}
              rounded="xl"
              fontSize="xs"
              fontWeight="semibold"
              variant="subtle"
              colorPalette="brand"
              cursor="pointer"
            >
              <Icon icon="lucide:search" width={14} height={14} />
              Buscar
            </Button>
            {temFiltrosAtivos && (
              <IconButton
                type="button"
                aria-label="Limpar Filtros"
                title="Limpar Filtros"
                onClick={limparFiltros}
                variant="outline"
                size="sm"
                h="38px"
                w="38px"
                rounded="xl"
                borderColor="border.subtle"
                color="fg.secondary"
                cursor="pointer"
                _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
              >
                <Icon icon="lucide:filter-x" width={15} height={15} />
              </IconButton>
            )}
          </Flex>

          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={4} />
              </Box>
            ) : erro ? (
              <Flex h="full" direction="column" align="center" justify="center" p={8} textAlign="center">
                <Flex w={12} h={12} rounded="2xl" bg={{ base: 'rose.50', _dark: 'rose.950/40' }} color="rose.500" align="center" justify="center" mb={3}>
                  <Icon icon="lucide:alert-triangle" width={24} height={24} />
                </Flex>
                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                  {erro}
                </Text>
                <Button
                  type="button"
                  onClick={() => void carregarQuartos(paginaAtual, buscaAplicada)}
                  mt={3}
                  size="sm"
                  h="36px"
                  px={4}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  variant="subtle"
                  colorPalette="brand"
                >
                  Tentar novamente
                </Button>
              </Flex>
            ) : quartos.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum quarto encontrado"
                  description="Não há quartos para os filtros selecionados."
                  icon={<Icon icon="lucide:door-open" width={24} height={24} />}
                />
              </Flex>
            ) : (
              <Table.Root size="sm" interactive stickyHeader>
                <Table.Header>
                  <Table.Row bg="bg.subtle" borderBottomWidth="1px" borderColor="border.subtle">
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Nome
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Setor
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Isolamento
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={28}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {quartos.map((quarto) => (
                    <Table.Row key={quarto.id} _hover={{ bg: 'bg.subtle' }} transition="background 0.15s">
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontWeight="semibold" fontSize="xs" color="fg.primary">
                          {quarto.nome}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontSize="xs" fontWeight="medium" color="fg.secondary">
                          {quarto.setor?.nome ?? '—'}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette={quarto.is_isolamento ? 'amber' : 'gray'}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="2xs"
                          fontWeight="semibold"
                        >
                          {quarto.is_isolamento ? 'Sim' : 'Não'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack justify="flex-end" gap={1}>
                          <Can permission="quarto:atualizar">
                            <IconButton
                              type="button"
                              aria-label={`Editar ${quarto.nome}`}
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                              onClick={() => {
                                setQuartoEditando(quarto);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                          </Can>
                          <Can permission="quarto:excluir">
                            <IconButton
                              type="button"
                              aria-label={`Excluir ${quarto.nome}`}
                              title="Excluir"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'rose.600', bg: { base: 'rose.50', _dark: 'rose.950/40' } }}
                              onClick={() => setQuartoParaExcluir(quarto)}
                            >
                              <Icon icon="lucide:trash-2" width={15} height={15} />
                            </IconButton>
                          </Can>
                        </HStack>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            )}
          </Box>

          {!loading && !erro && (
            <Box px={5} py={3} bg="bg.subtle" borderTopWidth="1px" borderColor="border.subtle" flexShrink={0} mt="auto">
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

      <ConfirmDeleteModal
        isOpen={!!quartoParaExcluir}
        title="Excluir Quarto?"
        itemName={quartoParaExcluir?.nome ?? ''}
        isLoading={isExcluindo}
        onClose={() => {
          if (!isExcluindo) setQuartoParaExcluir(null);
        }}
        onConfirm={confirmarExclusao}
      />

      <QuartoFormModal
        isOpen={isModalOpen}
        quartoParaEditar={quartoEditando}
        onClose={() => {
          setIsModalOpen(false);
          setQuartoEditando(null);
        }}
        onSuccess={() => void carregarQuartos(paginaAtual, buscaAplicada)}
      />
    </ProtectedRoute>
  );
}
