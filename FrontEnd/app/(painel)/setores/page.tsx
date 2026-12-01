'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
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
  Select,
  Portal,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { Can } from '@/components/Can';
import { InfoModal } from '@/components/InfoModal';
import { Pagination } from '@/components/Pagination';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SetorFormModal } from '@/components/setor/SetorFormModal';
import { EmptyState, TableSkeleton } from '@/components/Skeleton';
import { setorService } from '@/services/setorService';
import type { Setor } from '@/types/estoque/estoque';
import { getApiErrorMessage } from '@/utils/apiError';

const LIMITE = 10;

export default function SetoresPage() {
  const [setores, setSetores] = useState<Setor[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroNome, setFiltroNome] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState('');
  const [aplicados, setAplicados] = useState({ nome: '', ativo: '' });

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalRegistros, setTotalRegistros] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [setorEditando, setSetorEditando] = useState<Setor | null>(null);
  const [setorParaStatus, setSetorParaStatus] = useState<Setor | null>(null);
  const [isAlterandoStatus, setIsAlterandoStatus] = useState(false);

  const temFiltrosAtivos = Boolean(filtroNome || filtroAtivo || aplicados.nome || aplicados.ativo);

  const situacaoCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Situação: Todas' },
          { value: 'true', label: 'Ativos' },
          { value: 'false', label: 'Inativos' },
        ],
      }),
    []
  );

  const carregarSetores = useCallback(async (pagina: number, filtros: { nome: string; ativo: string }) => {
    setLoading(true);
    setErro('');
    try {
      const ativoParam = filtros.ativo === '' ? undefined : filtros.ativo === 'true';
      const resposta = await setorService.lists(
        (pagina - 1) * LIMITE,
        LIMITE,
        filtros.nome.trim() || undefined,
        ativoParam
      );
      setSetores(resposta.dados);
      const ultimaPagina = Math.max(1, resposta.total_paginas);
      setTotalPaginas(ultimaPagina);
      setTotalRegistros(resposta.total);
      if (pagina > ultimaPagina) {
        setPaginaAtual(ultimaPagina);
      }
    } catch (error) {
      setErro(getApiErrorMessage(error, 'Não foi possível carregar a lista de setores.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregarSetores(paginaAtual, aplicados);
  }, [paginaAtual, aplicados, carregarSetores]);

  const handleBusca = (e: FormEvent) => {
    e.preventDefault();
    setPaginaAtual(1);
    setAplicados({ nome: filtroNome, ativo: filtroAtivo });
  };

  const limparFiltros = () => {
    setFiltroNome('');
    setFiltroAtivo('');
    setAplicados({ nome: '', ativo: '' });
    setPaginaAtual(1);
  };

  const confirmarAlteracaoStatus = async () => {
    if (!setorParaStatus || isAlterandoStatus) return;
    setIsAlterandoStatus(true);
    try {
      await setorService.update(setorParaStatus.id, { ativo: !setorParaStatus.ativo });
      toast.success('Situação atualizada.');
      setSetorParaStatus(null);
      await carregarSetores(paginaAtual, aplicados);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setIsAlterandoStatus(false);
    }
  };

  return (
    <ProtectedRoute permission="setor:pagina">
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
              <Icon icon="lucide:building-2" width={20} height={20} />
            </Flex>
            <Box>
              <Flex align="center" gap={2.5} wrap="wrap">
                <Heading as="h1" fontSize={{ base: 'lg', sm: 'xl' }} fontWeight="bold" letterSpacing="tight" color="fg.primary">
                  Gestão de Setores
                </Heading>
                {!loading && !erro && (
                  <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="xs" fontWeight="semibold">
                    {totalRegistros} {totalRegistros === 1 ? 'setor' : 'setores'}
                  </Badge>
                )}
              </Flex>
              <Text fontSize="xs" color="fg.muted" mt={0.5}>
                Cadastro e situação dos setores da unidade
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
              onClick={() => void carregarSetores(paginaAtual, aplicados)}
              disabled={loading}
            >
              {loading ? <Spinner size="xs" /> : <Icon icon="lucide:refresh-cw" width={15} height={15} />}
            </IconButton>

            <Can permission="setor:criar">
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
                  setSetorEditando(null);
                  setIsModalOpen(true);
                }}
              >
                <Icon icon="lucide:plus" width={15} height={15} />
                Novo Setor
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
            direction={{ base: 'column', sm: 'row' }}
            align={{ base: 'stretch', sm: 'center' }}
            justify="space-between"
            gap={2.5}
            flexShrink={0}
          >
            <Flex flex="1" maxW="lg" align="center" gap={2}>
              <Box position="relative" flex="1">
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
                flexShrink={0}
              >
                <Icon icon="lucide:search" width={14} height={14} />
                Buscar
              </Button>
            </Flex>

            <HStack gap={2} justify="flex-end">
              <Select.Root
                collection={situacaoCollection}
                value={[String(filtroAtivo ?? '')]}
                onValueChange={(details) => {
                  const val = details.value[0] ?? '';
                  setFiltroAtivo(val);
                  setPaginaAtual(1);
                  setAplicados({ nome: filtroNome, ativo: val });
                }}
                size="sm"
                positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="36px" px={3} fontSize="xs" fontWeight="semibold" rounded="xl" bg="bg.subtle" borderColor="border.subtle" color="fg.secondary" cursor="pointer">
                    <Select.ValueText placeholder="Situação: Todas" truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={2000}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)">
                      {situacaoCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="xs"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>

              {temFiltrosAtivos && (
                <IconButton
                  type="button"
                  aria-label="Limpar Filtros"
                  title="Limpar Filtros"
                  onClick={limparFiltros}
                  variant="outline"
                  size="sm"
                  h="36px"
                  w="36px"
                  rounded="xl"
                  borderColor="border.subtle"
                  color="fg.secondary"
                  cursor="pointer"
                  _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
                >
                  <Icon icon="lucide:filter-x" width={15} height={15} />
                </IconButton>
              )}
            </HStack>
          </Flex>

          <Box flex="1" overflowX="auto" overflowY="auto" w="full">
            {loading ? (
              <Box p={4}>
                <TableSkeleton rows={8} cols={5} />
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
                  onClick={() => void carregarSetores(paginaAtual, aplicados)}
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
            ) : setores.length === 0 ? (
              <Flex h="full" align="center" justify="center" p={8}>
                <EmptyState
                  title="Nenhum setor encontrado"
                  description="Não foram encontrados setores com os critérios selecionados."
                  icon={<Icon icon="lucide:building-2" width={24} height={24} />}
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
                      Descrição
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                      Atributos
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                      Situação
                    </Table.ColumnHeader>
                    <Table.ColumnHeader px={5} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" w={28}>
                      Ações
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {setores.map((setor) => (
                    <Table.Row key={setor.id} _hover={{ bg: 'bg.subtle' }} transition="background 0.15s">
                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Text fontWeight="semibold" fontSize="xs" color="fg.primary">
                          {setor.nome}
                        </Text>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} fontSize="xs" color="fg.muted">
                        {setor.descricao || '—'}
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <HStack gap={1.5} wrap="wrap">
                          {setor.is_centro_de_custo && (
                            <Badge colorPalette="purple" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                              Centro de Custo
                            </Badge>
                          )}
                          {setor.possui_leitos && (
                            <Badge colorPalette="brand" variant="subtle" rounded="full" px={2.5} py={0.5} fontSize="2xs" fontWeight="semibold">
                              Internação ({setor.total_leitos ?? 0}/{setor.capacidade_leitos || '∞'} leitos)
                            </Badge>
                          )}
                          {!setor.is_centro_de_custo && !setor.possui_leitos && (
                            <Text fontSize="xs" color="fg.muted">
                              Geral
                            </Text>
                          )}
                        </HStack>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} whiteSpace="nowrap">
                        <Badge
                          colorPalette={setor.ativo ? 'emerald' : 'gray'}
                          variant="subtle"
                          rounded="full"
                          px={2.5}
                          py={0.5}
                          fontSize="2xs"
                          fontWeight="semibold"
                        >
                          {setor.ativo ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell px={5} py={3.5} textAlign="right" whiteSpace="nowrap">
                        <HStack justify="flex-end" gap={1}>
                          <Can permission="setor:atualizar">
                            <IconButton
                              type="button"
                              aria-label={`Editar ${setor.nome}`}
                              title="Editar"
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{ color: 'brand.600', bg: 'bg.subtle' }}
                              onClick={() => {
                                setSetorEditando(setor);
                                setIsModalOpen(true);
                              }}
                            >
                              <Icon icon="lucide:pencil" width={15} height={15} />
                            </IconButton>
                            <IconButton
                              type="button"
                              aria-label={`${setor.ativo ? 'Desativar' : 'Ativar'} ${setor.nome}`}
                              title={setor.ativo ? 'Desativar' : 'Ativar'}
                              variant="ghost"
                              size="xs"
                              rounded="lg"
                              color="fg.muted"
                              cursor="pointer"
                              _hover={{
                                color: setor.ativo ? 'amber.600' : 'emerald.600',
                                bg: 'bg.subtle',
                              }}
                              onClick={() => setSetorParaStatus(setor)}
                            >
                              <Icon icon={setor.ativo ? 'lucide:ban' : 'lucide:circle-check'} width={15} height={15} />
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

      <SetorFormModal
        isOpen={isModalOpen}
        somenteFormulario={true}
        setorParaEditar={setorEditando}
        onClose={() => {
          setIsModalOpen(false);
          setSetorEditando(null);
        }}
        onSuccess={() => void carregarSetores(paginaAtual, aplicados)}
      />

      <InfoModal
        isOpen={!!setorParaStatus}
        title={setorParaStatus?.ativo ? 'Desativar setor?' : 'Ativar setor?'}
        onClose={() => {
          if (!isAlterandoStatus) setSetorParaStatus(null);
        }}
        onConfirm={confirmarAlteracaoStatus}
        isLoading={isAlterandoStatus}
        confirmText="Confirmar"
      >
        <Text>{setorParaStatus?.nome}</Text>
      </InfoModal>
    </ProtectedRoute>
  );
}
